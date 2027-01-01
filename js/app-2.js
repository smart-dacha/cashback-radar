// js/app-2.js
Object.assign(App, {
  selectedCardsMonth: null,
  optimizerBankLimits: {},

  getEditingMonth() {
    if (!this.selectedCardsMonth) {
      this.selectedCardsMonth = Storage.getCurrentMonthKey();
    }
    return this.selectedCardsMonth;
  },

  setEditingMonth(monthKey) {
    this.selectedCardsMonth = monthKey;
    this.renderCardsTab();
  },

  renderCardsTab() {
    const listEl = document.getElementById('active-categories-list');
    const curMonth = Storage.getCurrentMonthKey();
    const nextMonth = Storage.getNextMonthKey();
    const activeMonth = this.getEditingMonth();

    let monthBar = document.getElementById('cards-month-bar');
    if (!monthBar) {
      monthBar = document.createElement('div');
      monthBar.id = 'cards-month-bar';
      listEl.parentNode.insertBefore(monthBar, listEl);
    }

    const allCats = Storage.getAllStoredCategories();
    const monthsSet = new Set([curMonth, nextMonth, activeMonth, ...allCats.map(c => c.month).filter(Boolean)]);
    const sortedMonths = [...monthsSet].sort();

    const items = Storage.getCategoriesForMonth(activeMonth);
    const rules = Storage.getBankRules();

    const monthButtonsHtml = sortedMonths.map(mKey => `
      <button onclick="App.setEditingMonth('${mKey}')" style="flex:1; padding:8px 6px; font-size:12px; border-radius:10px; white-space:nowrap; background:${activeMonth === mKey ? '#2563eb' : '#f1f5f9'} !important; color:${activeMonth === mKey ? '#fff' : '#475569'} !important;">
        ${Storage.formatMonthName(mKey)}
      </button>
    `).join('');

    monthBar.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:12px; background:#fff; padding:8px; border-radius:14px; border:1px solid #e2e8f0; overflow-x:auto;">
        <div style="display:flex; gap:6px; flex:1;">
          ${monthButtonsHtml}
        </div>
        ${items.length > 0 ? `<button onclick="App.clearSelectedMonth()" style="background:#fef2f2 !important; color:#dc2626 !important; border:1px solid #fecaca !important; padding:8px 10px; font-size:11px; border-radius:10px; white-space:nowrap;">Очистить всё</button>` : ''}
      </div>
    `;

    if (items.length === 0) {
      listEl.innerHTML = `<div style="text-align:center; color:#94a3b8; font-size:13px; padding:24px; background:#fff; border-radius:16px;">На ${Storage.formatMonthName(activeMonth)} пока не выбрано ни одной категории</div>`;
      return;
    }

    const grouped = {};
    items.forEach(item => {
      if (!grouped[item.bankId]) grouped[item.bankId] = [];
      grouped[item.bankId].push(item);
    });

    listEl.innerHTML = Object.entries(grouped).map(([bankId, bankItems]) => {
      const bank = rules[bankId] || { name: bankId, color: '#6B7280', textColor: '#FFF' };
      const cardTitle = bankItems.find(i => i.cardName)?.cardName;
      const rows = bankItems.map(item => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-top:1px solid #f1f5f9;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span style="background:${bank.color}; color:${bank.textColor}; padding:4px 8px; border-radius:8px; font-weight:800; font-size:12px; min-width:42px; text-align:center;">
              ${item.percent}%
            </span>
            <div>
              <div style="font-weight:600; font-size:13px; color:#0f172a;">${item.category}</div>
              ${item.note ? `<div style="font-size:11px; color:#d97706; font-weight:600;">⚠ ${item.note}</div>` : ''}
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
              <span style="font-weight:800; font-size:14px; color:#0f172a;">${bank.name}${cardTitle ? ` • ${cardTitle}` : ''}</span>
            </div>
            <button onclick="App.clearBankInMonth('${bankId}')" style="background:none !important; border:none !important; color:#94a3b8 !important; font-size:11px; padding:2px 6px !important;">Очистить банк</button>
          </div>
          ${rows}
        </div>
      `;
    }).join('');
  },

  clearSelectedMonth() {
    const m = this.getEditingMonth();
    if (confirm(`Удалить все категории за ${Storage.formatMonthName(m)}?`)) {
      Storage.clearMonth(m);
      this.renderCardsTab();
      this.renderCashierTab();
    }
  },

  clearBankInMonth(bankId) {
    const m = this.getEditingMonth();
    Storage.clearBankMonth(bankId, m);
    this.renderCardsTab();
    this.renderCashierTab();
  },

  removeActiveCategory(id) {
    Storage.removeActiveCategory(id);
    this.renderCardsTab();
    this.renderCashierTab();
  },

  promptCategoryLimit(id) {
    const items = Storage.getAllStoredCategories();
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

    Storage.addActiveCategory(bankId, category, percent, 0, this.getEditingMonth());
    e.target.reset();
    this.renderCardsTab();
    this.renderCashierTab();
  },

  async handleScreenshotUpload(inputEl, mode) {
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const statusEl = document.getElementById(mode === 'active' ? 'cards-ai-status' : 'opt-ai-status');
    const targetMonth = this.getEditingMonth();
    let totalAdded = 0;
    let lastMonth = targetMonth;
    let movedToOptimizer = false;
    let lastError = '';

    for (let i = 0; i < files.length; i++) {
      statusEl.textContent = `Анализ скриншота ${i + 1} из ${files.length}...`;
      try {
        const parsed = await AIVision.analyzeScreenshot(files[i], mode);
        const fileMonth = parsed.month || targetMonth;
        lastMonth = fileMonth;

        if (parsed.slotsLimit > 0) {
          this.optimizerBankLimits[parsed.bankId] = parsed.slotsLimit;
        }

        if (mode === 'active') {
          const selectedItems = parsed.items.filter(it => it.selected);
          const unselectedItems = parsed.items.filter(it => !it.selected);

          // Если загрузили экран выбора, где ни одна повышенная категория ещё не отмечена
          if (selectedItems.length === 0 || (unselectedItems.length > 0 && selectedItems.every(s => s.percent <= 1))) {
            parsed.items.forEach(item => {
              const exists = this.optimizerOffers.some(o => o.bankId === parsed.bankId && o.category.toLowerCase() === item.category.toLowerCase());
              if (!exists) {
                this.optimizerOffers.push({ bankId: parsed.bankId, category: item.category, percent: item.percent });
                totalAdded++;
              }
            });
            movedToOptimizer = true;
          } else {
            Storage.replaceBankMonthCategories(parsed.bankId, fileMonth, selectedItems);
            this.selectedCardsMonth = fileMonth;
            totalAdded += selectedItems.length;
          }
        } else {
          parsed.items.forEach(item => {
            const exists = this.optimizerOffers.some(o => o.bankId === parsed.bankId && o.category.toLowerCase() === item.category.toLowerCase());
            if (!exists) {
              this.optimizerOffers.push({ bankId: parsed.bankId, category: item.category, percent: item.percent });
              totalAdded++;
            }
          });
        }
      } catch (err) {
        lastError = err.message;
        console.warn(`Ошибка файла ${files[i].name}:`, err);
      }
    }

    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab();

    if (movedToOptimizer) {
      App.switchTab('optimizer');
      document.getElementById('opt-ai-status').textContent = `Найдены невыбранные предложения (${totalAdded} кат.) — перенесли во вкладку «Выбор»!`;
    } else {
      statusEl.textContent = totalAdded > 0
        ? `Готово! Добавлено/обновлено категорий: ${totalAdded} (${Storage.formatMonthName(lastMonth)})`
        : `Ошибка чтения: ${lastError || 'не удалось распознать текст'}`;
    }
    inputEl.value = '';
  },

  renderOptimizerTab() {
    const poolEl = document.getElementById('opt-offers-pool');
    const rules = Storage.getBankRules();

    const limitsHint = Object.entries(this.optimizerBankLimits)
      .map(([bId, lim]) => `${(rules[bId] ? rules[bId].name : bId)}: макс. ${lim}`)
      .join(', ');

    const chips = this.optimizerOffers.map((off, idx) => {
      const bank = rules[off.bankId] || { name: off.bankId, color: '#6B7280', textColor: '#FFF' };
      return [
        `<span style="display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:99px; font-size:12px; font-weight:700; background:${bank.color}; color:${bank.textColor};">`,
        `${bank.name}: ${off.category} ${off.percent}%`,
        `<button onclick="App.removeOptimizerOffer(${idx})" style="background:none !important; border:none !important; color:inherit !important; padding:0 2px !important; font-weight:800;">✕</button>`,
        `</span>`
      ].join('');
    }).join('');

    const hintHtml = limitsHint
      ? `<div style="width:100%; font-size:11px; color:#2563eb; font-weight:700; margin-bottom:6px;">Лимиты со скринов: ${limitsHint}</div>`
      : '';

    poolEl.innerHTML = hintHtml + chips;
  },

  addOptimizerOffer(e) {
    e.preventDefault();
    const bankId = document.getElementById('opt-bank').value;
    const category = document.getElementById('opt-cat').value.trim();
    const percent = parseFloat(document.getElementById('opt-percent').value);
    if (!category || !percent) return;

    const exists = this.optimizerOffers.some(o => o.bankId === bankId && o.category.toLowerCase() === category.toLowerCase());
    if (!exists) {
      this.optimizerOffers.push({ bankId, category, percent });
    }
    e.target.reset();
    this.renderOptimizerTab();
  },

  removeOptimizerOffer(idx) {
    this.optimizerOffers.splice(idx, 1);
    this.renderOptimizerTab();
  },

  runOptimization() {
    const defaultLimit = parseInt(document.getElementById('opt-limit').value, 10) || 4;
    const selected = Matcher.optimizeMonthSelection(this.optimizerOffers, defaultLimit, this.optimizerBankLimits);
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

    const cardsHtml = Object.entries(byBank).map(([bankId, list]) => {
      const bank = rules[bankId] || { name: bankId, color: '#333', textColor: '#FFF' };
      const lim = this.optimizerBankLimits[bankId] || defaultLimit;
      const rows = list.map(i => `<div style="display:flex; justify-content:space-between; font-size:13px;"><span>✓ ${i.category}</span><span style="font-weight:800;">${i.percent}%</span></div>`).join('');
      return [
        `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:14px; margin-bottom:10px;">`,
        `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">`,
        `<span style="font-weight:800; font-size:14px; color:${bank.color};">${bank.name}</span>`,
        `<span style="font-size:11px; color:#64748b;">выбрано ${list.length} из ${lim}</span>`,
        `</div>`,
        `<div style="display:flex; flex-direction:column; gap:6px;">${rows}</div>`,
        `</div>`
      ].join('');
    }).join('');

    resEl.innerHTML = cardsHtml + `<button onclick="App.applyOptimizedSelection()" class="btn-green w-full" style="margin-top:8px;">Применить этот набор в «Мои карты»</button>`;
    this.lastOptimizedSelection = selected;
  },

  applyOptimizedSelection() {
    if (!this.lastOptimizedSelection) return;
    const targetMonth = this.getEditingMonth();
    const byBank = {};
    this.lastOptimizedSelection.forEach(s => {
      if (!byBank[s.bankId]) byBank[s.bankId] = [];
      byBank[s.bankId].push(s);
    });
    Object.entries(byBank).forEach(([bankId, items]) => {
      Storage.replaceBankMonthCategories(bankId, targetMonth, items);
    });
    alert(`Оптимальные категории применены на ${Storage.formatMonthName(targetMonth)}!`);
    this.renderCardsTab();
    this.renderCashierTab();
  }
});
