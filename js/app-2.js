// js/app-2.js
Object.assign(App, {
    renderCardsTab() {
    const listEl = document.getElementById('active-categories-list');
    const items = Storage.getActiveCategories();
    const rules = Storage.getBankRules();

    if (items.length === 0) {
      listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; font-size:13px; padding:24px;">Пока не выбрано ни одной категории</div>';
      return;
    }

    // Группируем по банкам
    const grouped = {};
    items.forEach(item => {
      if (!grouped[item.bankId]) grouped[item.bankId] = [];
      grouped[item.bankId].push(item);
    });

    listEl.innerHTML = Object.entries(grouped).map(([bankId, bankItems]) => {
      const bank = rules[bankId] || { name: bankId, color: '#6B7280', textColor: '#FFF' };
      const rows = bankItems.map(item => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-top:1px solid #f1f5f9;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="background:${bank.color}; color:${bank.textColor}; padding:4px 8px; border-radius:8px; font-weight:800; font-size:12px; min-width:42px; text-align:center;">
              ${item.percent}%
            </span>
            <div>
              <div style="font-weight:600; font-size:13px; color:#0f172a;">${item.category}</div>
              ${item.limit > 0 ? `<div style="font-size:11px; color:#64748b;">Лимит: ${item.limit} ₽</div>` : ''}
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button onclick="App.promptCategoryLimit('${item.id}')">Лимит</button>
            <button onclick="App.removeActiveCategory('${item.id}')" class="text-red-500">✕</button>
          </div>
        </div>
      `).join('');

      return `
        <div style="display:block; background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:12px 14px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="width:10px; height:10px; border-radius:50%; background:${bank.color}; display:inline-block;"></span>
              <span style="font-weight:800; font-size:14px; color:#0f172a;">${bank.name}</span>
            </div>
            <span style="font-size:11px; color:#64748b;">${bankItems.length} кат.</span>
          </div>
          ${rows}
        </div>
      `;
    }).join('');
  },


  handleAddActiveCategory(e) {
    e.preventDefault();
    const bankId = document.getElementById('add-cat-bank').value;
    const category = document.getElementById('add-cat-name').value.trim();
    const percent = document.getElementById('add-cat-percent').value;
    if (!category || !percent) return;
    Storage.addActiveCategory(bankId, category, percent);
    document.getElementById('add-cat-name').value = '';
    this.renderCardsTab();
    this.renderCashierTab();
  },

  async handleScreenshotUpload(inputEl, mode) {
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const statusEl = document.getElementById(mode === 'active' ? 'cards-ai-status' : 'opt-ai-status');
    let totalAdded = 0;

    for (let i = 0; i < files.length; i++) {
      statusEl.textContent = `Анализ скриншота ${i + 1} из ${files.length}...`;
      try {
        const parsed = await AIVision.analyzeScreenshot(files[i], mode);
        if (mode === 'active') {
          parsed.items.forEach(item => Storage.addActiveCategory(parsed.bankId, item.category, item.percent));
          this.renderCardsTab();
          this.renderCashierTab();
        } else {
          parsed.items.forEach(item => this.optimizerOffers.push({
            bankId: parsed.bankId,
            category: item.category,
            percent: item.percent
          }));
          this.renderOptimizerTab();
        }
        totalAdded += parsed.items.length;
      } catch (err) {
        console.warn(`Ошибка файла ${files[i].name}:`, err);
      }
    }

    statusEl.textContent = totalAdded > 0
      ? `Готово! Распознано категорий: ${totalAdded} (из ${files.length} фото)`
      : 'Не удалось прочитать категории. Попробуйте более чёткие скриншоты.';
    inputEl.value = '';
  },


  renderOptimizerTab() {
    const bankSelect = document.getElementById('opt-bank');
    const rules = Storage.getBankRules();
    bankSelect.innerHTML = Object.values(rules).map(b => `<option value="${b.id}">${b.name}</option>`).join('');

    const poolEl = document.getElementById('opt-offers-pool');
    if (this.optimizerOffers.length === 0) {
      poolEl.innerHTML = `<div class="text-xs text-gray-400">Добавьте предложенные банками категории для расчета.</div>`;
      return;
    }

    poolEl.innerHTML = this.optimizerOffers.map((o, idx) => {
      const bank = rules[o.bankId] || { name: o.bankId };
      return `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
          <b>${bank.name}</b>: ${o.category} (${o.percent}%)
          <button onclick="App.optimizerOffers.splice(${idx}, 1); App.renderOptimizerTab();" class="text-red-500 ml-1">×</button>
        </span>`;
    }).join('');
  },

  addOptimizerOffer(e) {
    e.preventDefault();
    const bankId = document.getElementById('opt-bank').value;
    const category = document.getElementById('opt-cat').value.trim();
    const percent = Number(document.getElementById('opt-percent').value);
    if (!category || !percent) return;
    this.optimizerOffers.push({ bankId, category, percent });
    document.getElementById('opt-cat').value = '';
    this.renderOptimizerTab();
  },

  runOptimization() {
    const limit = Number(document.getElementById('opt-limit').value) || 4;
    const bestCombo = Matcher.optimizeMonthSelection(this.optimizerOffers, limit);
    const rules = Storage.getBankRules();
    const resEl = document.getElementById('opt-result');

    if (bestCombo.length === 0) {
      resEl.innerHTML = `<div class="text-sm text-gray-500">Нет данных для расчета.</div>`;
      return;
    }

    resEl.innerHTML = `
      <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
        <div class="font-bold text-emerald-900 text-sm mb-2">Оптимальный выбор без пересечения МСС:</div>
        <div class="space-y-1.5">
          ${bestCombo.map(item => {
            const bank = rules[item.bankId] || { name: item.bankId, color: '#333' };
            return `<div class="flex justify-between items-center text-xs bg-white p-2 rounded-lg shadow-sm">
              <span><b style="color:${bank.color === '#FFDD2D' ? '#B45309' : bank.color}">${bank.name}</b> — ${item.category}</span>
              <span class="font-bold">${item.percent}%</span>
            </div>`;
          }).join('')}
        </div>
        <button onclick="App.applyOptimizedSelection()" class="mt-3 w-full py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold">
          Применить этот набор
        </button>
      </div>`;
  },

  applyOptimizedSelection() {
    const limit = Number(document.getElementById('opt-limit').value) || 4;
    Matcher.optimizeMonthSelection(this.optimizerOffers, limit)
      .forEach(item => Storage.addActiveCategory(item.bankId, item.category, item.percent));
    alert('Категории сохранены!');
    this.switchTab('cards');
  }
});
