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

    // Группируем категории по банкам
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

  removeActiveCategory(id) {
    Storage.removeActiveCategory(id);
    this.renderCardsTab();
    this.renderCashierTab();
  },

  promptCategoryLimit(id) {
    const items = Storage.getActiveCategories();
    const item = items.find(i => i.id === id);
    if (!item) return;
    const val = prompt(`Месячный лимит кэшбэка в рублях для «${item.category}» (0 — без лимита):`, item.limit || 0);
    if (val !== null) {
      item.limit = Math.max(0, Number(val) || 0);
      Storage.saveActiveCategories(items);
      this.renderCardsTab();
    }
  },

  handleAddActiveCategory(e) {
    e.preventDefault();
    const bankId = document.getElementById('add-cat-bank').value;
    const category = document.getElementById('add-cat-name').value.trim();
    const percent = parseFloat(document.getElementById('add-cat-percent').value);
    if (!category || !percent) return;

    Storage.addActiveCategory(bankId, category, percent);
    e.target.reset();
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

  // --- ВКЛАДКА 3: ОПТИМИЗАТОР ВЫБОРА ---
  renderOptimizerTab() {
    const poolEl = document.getElementById('opt-offers-pool');
    const rules = Storage.getBankRules();
    poolEl.innerHTML = this.optimizerOffers.map((off, idx) => {
      const bank = rules[off.bankId] || { name: off.bankId, color: '#6B7280', textColor: '#FFF' };
      return `
        <span style="display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:99px; font-size:12px; font-weight:700; background:${bank.color}; color:${bank.textColor};">
          ${bank.name}: ${off.category} ${off.percent}%
          <button onclick="App.removeOptimizerOffer(${idx})" style="background:none !important; border:none !important; color:inherit !important; padding:0 2px !important; font-weight:800;">✕</button>
        </span>
      `;
    }).join('');
  },

  addOptimizerOffer(e) {
    e.preventDefault();
    const bankId = document.getElementById('opt-bank').value;
    const category = document.getElementById('opt-cat').value.trim();
    const percent = parseFloat(document.getElementById('opt-percent').value);
    if (!category || !percent) return;

    this.optimizerOffers.push({ bankId, category, percent });
    e.target.reset();
    this.renderOptimizerTab();
  },

  removeOptimizerOffer(idx) {
    this.optimizerOffers.splice(idx, 1);
    this.renderOptimizerTab();
  },

  runOptimization() {
    const limit = parseInt(document.getElementById('opt-limit').value, 10) || 4;
    const selected = Matcher.optimizeMonthSelection(this.optimizerOffers, limit);
    const rules = Storage.getBankRules();
    const resEl = document.getElementById('opt-result');

    if (selected.length === 0) {
      resEl.innerHTML = '<div style="text-align:center; color:#94a3b8; font-size:13px; padding:16px;">Добавьте варианты категорий из банков выше</div>';
      return;
    }

    const byBank = {};
    selected.forEach(s => {
      if (!byBank[s.bankId]) byBank[s.bankId] = [];
      byBank[s.bankId].push(s);
    });

    resEl.innerHTML = Object.entries(byBank).map(([bankId, list]) => {
      const bank = rules[bankId] || { name: bankId, color: '#333', textColor: '#FFF' };
      return `
        <div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:14px; margin-bottom:10px;">
          <div style="font-weight:800; font-size:14px; color:${bank.color}; margin-bottom:8px;">${bank.name}</div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${list.map(i => `<div style="display:flex; justify-content:space-between; font-size:13px;"><span>✓ ${i.category}</span><span style="font-weight:800;">${i.percent}%</span></div>`).join('')}
          </div>
        </div>
      `;
    }).join('') + `
      <button onclick="App.applyOptimizedSelection()" class="btn-green w-full" style="margin-top:8px;">Применить этот набор в «Мои карты»</button>
    `;
    this.lastOptimizedSelection = selected;
  },

  applyOptimizedSelection() {
    if (!this.lastOptimizedSelection) return;
    this.lastOptimizedSelection.forEach(s => Storage.addActiveCategory(s.bankId, s.category, s.percent));
    alert('Оптимальные категории добавлены в «Мои карты»!');
    this.renderCardsTab();
    this.renderCashierTab();
  }
});
