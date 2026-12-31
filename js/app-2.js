// js/app-2.js
Object.assign(App, {
  renderCardsTab() {
    const listContainer = document.getElementById('active-categories-list');
    const bankSelect = document.getElementById('add-cat-bank');
    const rules = Storage.getBankRules();
    const active = Storage.getActiveCategories();

    bankSelect.innerHTML = Object.values(rules)
      .map(b => `<option value="${b.id}">${b.name}</option>`).join('');

    if (active.length === 0) {
      listContainer.innerHTML = `<div class="text-center text-gray-400 py-6 text-sm">Пока не выбрано ни одной категории</div>`;
      return;
    }

    listContainer.innerHTML = active.map(item => {
      const bank = rules[item.bankId] || { name: item.bankId, color: '#666', textColor: '#fff' };
      return `
        <div class="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm border ${item.exhausted ? 'opacity-50' : ''}">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm"
              style="background:${bank.color};color:${bank.textColor}">${item.percent}%</span>
            <div>
              <div class="font-bold text-gray-800 text-sm">${item.category}</div>
              <div class="text-xs text-gray-500">${bank.name} ${item.exhausted ? '• Лимит' : ''}</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="Storage.toggleExhausted('${item.bankId}', '${item.category.replace(/'/g, "\\'")}'); App.renderCardsTab(); App.renderCashierTab();"
              class="text-xs px-2 py-1 rounded border">${item.exhausted ? 'Вернуть' : 'Лимит'}</button>
            <button onclick="Storage.removeActiveCategory('${item.bankId}', '${item.category.replace(/'/g, "\\'")}'); App.renderCardsTab(); App.renderCashierTab();"
              class="text-red-500 px-2 py-1 text-sm font-bold">✕</button>
          </div>
        </div>`;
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
