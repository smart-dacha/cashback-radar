// js/app-2.js — ЧАСТЬ 1 из 3
Object.assign(App, {
  selectedCardsMonth: null,
  optimizerBankLimits: {},
  userCheckedOffers: new Set(),

  cleanCatName(name) {
    return String(name || '').replace(/^\d+(?:[.,]\d+)?\s*%\s*/, '').trim();
  },

  getOfferKey(bankId, category) {
    return `${bankId}::${this.cleanCatName(category).toLowerCase()}`;
  },

  syncBankAndCategorySelectors(selectId, datalistId, customInputId) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const rules = Storage.getBankRules();
    const prevVal = sel.value;

    sel.innerHTML = Object.entries(rules)
      .map(([id, b]) => `<option value="${id}">${b.name}</option>`)
      .join('') + `<option value="__custom__">+ Свой банк...</option>`;

    if (prevVal && (rules[prevVal] || prevVal === '__custom__')) {
      sel.value = prevVal;
    }

    const updateDatalistAndCustom = () => {
      let customInp = document.getElementById(customInputId);
      if (sel.value === '__custom__') {
        if (!customInp) {
          customInp = document.createElement('input');
          customInp.id = customInputId;
          customInp.type = 'text';
          customInp.placeholder = 'Название своего банка';
          customInp.required = true;
          customInp.style.cssText = 'width:100%; margin-top:6px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:10px; font-size:13px;';
          sel.parentNode.insertBefore(customInp, sel.nextSibling);
        }
        customInp.style.display = 'block';
      } else if (customInp) {
        customInp.style.display = 'none';
        customInp.required = false;
      }

      let dl = document.getElementById(datalistId);
      if (!dl) {
        dl = document.createElement('datalist');
        dl.id = datalistId;
        document.body.appendChild(dl);
      }
      const catsSet = new Set();
      Object.values(rules).forEach(b => {
        Object.keys(b.categories || {}).forEach(c => catsSet.add(this.cleanCatName(c)));
      });
      Storage.getAllStoredCategories().forEach(c => catsSet.add(this.cleanCatName(c.category)));
      dl.innerHTML = [...catsSet].filter(Boolean).sort().map(c => `<option value="${c}">`).join('');
    };

    sel.onchange = updateDatalistAndCustom;
    updateDatalistAndCustom();
  },

  resolveSelectedBankId(selectId, customInputId) {
    const sel = document.getElementById(selectId);
    if (!sel) return 'tbank';
    if (sel.value === '__custom__') {
      const customInp = document.getElementById(customInputId);
      const newBankId = Storage.addCustomBank(customInp ? customInp.value : '');
      if (customInp) customInp.value = '';
      sel.value = newBankId;
      return newBankId;
    }
    return sel.value;
  },

  getEditingMonth() {
    if (!this.selectedCardsMonth) {
      this.selectedCardsMonth = Storage.getCurrentMonthKey();
    }
    return this.selectedCardsMonth;
  },

  setEditingMonth(monthKey) {
    this.selectedCardsMonth = monthKey;
    this.renderCardsTab();
    this.renderOptimizerTab(false);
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

    this.syncBankAndCategorySelectors('add-cat-bank', 'cards-cat-datalist', 'add-cat-custom-bank');
    const addCatInput = document.getElementById('add-cat-name');
    if (addCatInput) addCatInput.setAttribute('list', 'cards-cat-datalist');

    const monthButtonsHtml = sortedMonths.map(mKey => `
      <button onclick="App.setEditingMonth('${mKey}')" style="flex:1; padding:8px 6px; font-size:12px; border-radius:10px; white-space:nowrap; background:${activeMonth === mKey ? '#2563eb' : '#f1f5f9'} !important; color:${activeMonth === mKey ? '#fff' : '#475569'} !important;">
        ${Storage.formatMonthName(mKey)}
      </button>
    `).join('');

    monthBar.innerHTML = [
      `<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:12px; background:#fff; padding:8px; border-radius:14px; border:1px solid #e2e8f0; overflow-x:auto;">`,
      `<div style="display:flex; gap:6px; flex:1;">${monthButtonsHtml}</div>`,
      items.length > 0 ? `<button onclick="App.clearSelectedMonth()" style="background:#fef2f2 !important; color:#dc2626 !important; border:1px solid #fecaca !important; padding:8px 10px; font-size:11px; border-radius:10px; white-space:nowrap;">Очистить всё</button>` : '',
      `</div>`
    ].join('');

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
      const rows = bankItems.map(item => [
        `<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-top:1px solid #f1f5f9;">`,
        `<div style="display:flex; align-items:center; gap:10px;">`,
        `<span style="background:${bank.color}; color:${bank.textColor}; padding:4px 8px; border-radius:8px; font-weight:800; font-size:12px; min-width:42px; text-align:center;">${item.percent}%</span>`,
        `<div>`,
        `<div style="font-weight:600; font-size:13px; color:#0f172a;">${this.cleanCatName(item.category)}</div>`,
        item.note ? `<div style="font-size:11px; color:#d97706; font-weight:600;">⚠ ${item.note}</div>` : '',
        item.limit > 0 ? `<div style="font-size:11px; color:#64748b;">Лимит: ${item.limit} ₽</div>` : '',
        `</div></div>`,
        `<div style="display:flex; gap:6px;">`,
        `<button onclick="App.promptCategoryLimit('${item.id}')">Лимит</button>`,
        `<button onclick="App.removeActiveCategory('${item.id}')" class="text-red-500">✕</button>`,
        `</div></div>`
      ].join('')).join('');

      return [
        `<div style="display:block; background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:12px 14px; margin-bottom:10px;">`,
        `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">`,
        `<div style="display:flex; align-items:center; gap:8px;">`,
        `<span style="width:10px; height:10px; border-radius:50%; background:${bank.color}; display:inline-block;"></span>`,
        `<span style="font-weight:800; font-size:14px; color:#0f172a;">${bank.name}${cardTitle ? ` • ${cardTitle}` : ''}</span>`,
        `</div>`,
        `<button onclick="App.clearBankInMonth('${bankId}')" style="background:none !important; border:none !important; color:#94a3b8 !important; font-size:11px; padding:2px 6px !important;">Очистить банк</button>`,
        `</div>${rows}</div>`
      ].join('');
    }).join('');
  },
  // === СТЫК 2: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2 ===
  // js/app-2.js — ЧАСТЬ 2 из 3
  clearSelectedMonth() {
    const m = this.getEditingMonth();
    if (confirm(`Удалить все категории за ${Storage.formatMonthName(m)}?`)) {
      Storage.clearMonth(m);
      this.renderCardsTab();
      this.renderCashierTab();
      this.renderOptimizerTab(false);
    }
  },

  clearBankInMonth(bankId) {
    const m = this.getEditingMonth();
    Storage.clearBankMonth(bankId, m);
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab(false);
  },

  removeActiveCategory(id) {
    Storage.removeActiveCategory(id);
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab(false);
  },

  promptCategoryLimit(id) {
    const items = Storage.getAllStoredCategories();
    const item = items.find(i => i.id === id);
    if (!item) return;
    const val = prompt(`Месячный лимит кэшбэка в рублях для «${this.cleanCatName(item.category)}» (0 — без лимита):`, item.limit || 0);
    if (val !== null) {
      item.limit = Math.max(0, Number(val) || 0);
      Storage.saveActiveCategories(items);
      this.renderCardsTab();
    }
  },

  handleAddActiveCategory(e) {
    e.preventDefault();
    const bankId = this.resolveSelectedBankId('add-cat-bank', 'add-cat-custom-bank');
    const category = this.cleanCatName(document.getElementById('add-cat-name').value);
    const percent = parseFloat(document.getElementById('add-cat-percent').value);
    if (!category || !percent) return;

    Storage.addActiveCategory(bankId, category, percent, 0, this.getEditingMonth());
    e.target.reset();
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab(false);
  },

  async handleScreenshotUpload(inputEl, mode) {
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const statusEl = document.getElementById(mode === 'active' ? 'cards-ai-status' : 'opt-ai-status');
    const targetMonth = this.getEditingMonth();
    let totalActive = 0, totalOffers = 0, lastMonth = targetMonth, lastErr = '';

    for (let i = 0; i < files.length; i++) {
      statusEl.textContent = `Анализ ${i + 1} из ${files.length}...`;
      try {
        const parsed = await AIVision.analyzeScreenshot(files[i], mode);
        const fMonth = parsed.month || targetMonth;
        lastMonth = fMonth;

        const cleaned = parsed.items.map(it => ({ ...it, category: this.cleanCatName(it.category) }));
        const sel = cleaned.filter(it => it.selected);
        const unsel = cleaned.filter(it => !it.selected);

        if (parsed.remainingSlots > 0) {
          this.optimizerBankLimits[parsed.bankId] = parsed.remainingSlots;
        }

        if (sel.length > 0) {
          Storage.replaceBankMonthCategories(parsed.bankId, fMonth, sel);
          this.selectedCardsMonth = fMonth;
          totalActive += sel.length;
        }

        unsel.forEach(item => {
          const exists = this.optimizerOffers.some(o => o.bankId === parsed.bankId && o.category.toLowerCase() === item.category.toLowerCase());
          if (!exists) {
            this.optimizerOffers.push({ bankId: parsed.bankId, category: item.category, percent: item.percent, note: item.note || '', limit: item.limit || 0, month: fMonth });
            totalOffers++;
          }
        });
      } catch (err) {
        lastErr = err.message;
      }
    }

    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab(true);

    if (mode === 'active') {
      const p = [];
      if (totalActive > 0) p.push(`Активных: ${totalActive} (${Storage.formatMonthName(lastMonth)})`);
      if (totalOffers > 0) p.push(`невыбранных (${totalOffers} шт.) перенесено в «Выбор»`);
      statusEl.textContent = p.length > 0 ? p.join('; ') + '.' : `Ошибка: ${lastErr || 'не распознано'}`;
    } else {
      statusEl.textContent = (totalOffers > 0 || totalActive > 0) ? 'Варианты загружены и рассчитаны!' : 'Скрины учтены.';
    }
    inputEl.value = '';
  },
  // === СТЫК 3: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 3 ===
  // js/app-2.js — ЧАСТЬ 3 из 3
  renderOptimizerTab(autoSelect = false) {
    const poolEl = document.getElementById('opt-offers-pool');
    const rules = Storage.getBankRules();

    this.syncBankAndCategorySelectors('opt-bank', 'opt-cat-datalist', 'opt-custom-bank');
    const optCatInput = document.getElementById('opt-cat');
    if (optCatInput) optCatInput.setAttribute('list', 'opt-cat-datalist');

    const targetMonth = this.getEditingMonth();
    const existingCats = Storage.getCategoriesForMonth(targetMonth);
    const defLim = parseInt(document.getElementById('opt-limit')?.value, 10) || 4;

    const byBank = {};
    existingCats.forEach(c => (byBank[c.bankId] = byBank[c.bankId] || []).push(c));
    const banks = new Set([...Object.keys(byBank), ...this.optimizerOffers.map(o => o.bankId)]);

    const summaryHtml = [...banks].map(bId => {
      const bank = rules[bId] || { name: bId, color: '#6B7280' };
      const chosen = byBank[bId] || [];
      const hasOffers = this.optimizerOffers.some(o => o.bankId === bId);
      const names = chosen.map(c => `${this.cleanCatName(c.category)} ${c.percent}%`).join(', ');
      if (!hasOffers) {
        return `<div style="font-size:12px;padding:6px 10px;background:#f8fafc;border-left:3px solid ${bank.color};border-radius:6px;margin-bottom:6px;"><b>${bank.name}:</b> выбрано <b>${chosen.length} кат.</b> (${names}) — учтены</div>`;
      }
      const left = this.optimizerBankLimits[bId] ?? defLim;
      return `<div style="font-size:12px;padding:6px 10px;background:#f8fafc;border-left:3px solid ${bank.color};border-radius:6px;margin-bottom:6px;"><b>${bank.name}:</b> ${chosen.length ? `уже выбрано (${names}). ` : ''}<span style="color:#16a34a;font-weight:700;">Осталось выбрать: ${left}</span></div>`;
    }).join('');

    poolEl.innerHTML = summaryHtml ? `<div style="width:100%;margin-bottom:4px;">${summaryHtml}</div>` : '';
    this.runOptimization(autoSelect);
  },

  addOptimizerOffer(e) {
    e.preventDefault();
    const bankId = this.resolveSelectedBankId('opt-bank', 'opt-custom-bank');
    const category = this.cleanCatName(document.getElementById('opt-cat').value);
    const percent = parseFloat(document.getElementById('opt-percent').value);
    if (!category || !percent) return;
    if (!this.optimizerOffers.some(o => o.bankId === bankId && o.category.toLowerCase() === category.toLowerCase())) {
      this.optimizerOffers.push({ bankId, category, percent, month: this.getEditingMonth() });
    }
    e.target.reset();
    this.renderOptimizerTab(true);
  },

  removeOfferByKey(bankId, category) {
    const target = this.cleanCatName(category).toLowerCase();
    this.userCheckedOffers.delete(`${bankId}::${target}`);
    this.optimizerOffers = this.optimizerOffers.filter(
      o => !(o.bankId === bankId && this.cleanCatName(o.category).toLowerCase() === target)
    );
    this.renderOptimizerTab(false);
  },

  toggleOfferCheck(bankId, category) {
    const key = this.getOfferKey(bankId, category);
    if (this.userCheckedOffers.has(key)) {
      this.userCheckedOffers.delete(key);
    } else {
      const defLim = parseInt(document.getElementById('opt-limit')?.value, 10) || 4;
      const leftToPick = this.optimizerBankLimits[bankId] ?? defLim;
      const curChecked = this.optimizerOffers.filter(o => o.bankId === bankId && this.userCheckedOffers.has(this.getOfferKey(o.bankId, o.category))).length;
      if (curChecked >= leftToPick) return;
      this.userCheckedOffers.add(key);
    }
    this.runOptimization(false);
  },

  toggleBankAllChecks(bankId, selectBest) {
    const bankOffers = this.optimizerOffers.filter(o => o.bankId === bankId);
    bankOffers.forEach(o => this.userCheckedOffers.delete(this.getOfferKey(o.bankId, o.category)));

    if (selectBest) {
      const defLim = parseInt(document.getElementById('opt-limit')?.value, 10) || 4;
      const targetMonth = this.getEditingMonth();
      const existingCats = Storage.getCategoriesForMonth(targetMonth);
      const evaluated = Matcher.evaluateOffersWithExisting(this.optimizerOffers, existingCats, defLim, this.optimizerBankLimits);
      evaluated.forEach(item => {
        if (item.bankId === bankId && item.status === 'recommended') {
          this.userCheckedOffers.add(this.getOfferKey(item.bankId, item.category));
        }
      });
    }
    this.runOptimization(false);
  },

  runOptimization(autoSelect = false) {
    const defLim = parseInt(document.getElementById('opt-limit')?.value, 10) || 4;
    const targetMonth = this.getEditingMonth();
    const existingCats = Storage.getCategoriesForMonth(targetMonth);
    const evaluated = Matcher.evaluateOffersWithExisting(this.optimizerOffers, existingCats, defLim, this.optimizerBankLimits);
    const rules = Storage.getBankRules();
    const resEl = document.getElementById('opt-result');

    if (evaluated.length === 0) {
      resEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:13px;padding:16px;">Загрузите скриншоты с вариантами выше</div>';
      return;
    }

    if (autoSelect) {
      this.userCheckedOffers.clear();
      evaluated.forEach(i => { if (i.status === 'recommended') this.userCheckedOffers.add(this.getOfferKey(i.bankId, i.category)); });
    }

    const byBank = {};
    evaluated.forEach(i => (byBank[i.bankId] = byBank[i.bankId] || []).push(i));

    const cardsHtml = Object.entries(byBank).map(([bankId, list]) => {
      const bank = rules[bankId] || { name: bankId, color: '#333' };
      const leftToPick = this.optimizerBankLimits[bankId] ?? defLim;
      const checkedCnt = list.filter(i => this.userCheckedOffers.has(this.getOfferKey(i.bankId, i.category))).length;
      const isMax = checkedCnt >= leftToPick;

      const toggleBtnHtml = checkedCnt > 0
        ? `<button type="button" onclick="App.toggleBankAllChecks('${bankId}', false)" style="background:#f1f5f9!important;color:#475569!important;border:1px solid #cbd5e1!important;font-size:11px;padding:3px 8px!important;border-radius:8px;font-weight:600;">Снять все</button>`
        : `<button type="button" onclick="App.toggleBankAllChecks('${bankId}', true)" style="background:#eff6ff!important;color:#2563eb!important;border:1px solid #bfdbfe!important;font-size:11px;padding:3px 8px!important;border-radius:8px;font-weight:600;">Выбрать лучшие</button>`;

      const rows = list.map(i => {
        const key = this.getOfferKey(i.bankId, i.category);
        const isChecked = this.userCheckedOffers.has(key);
        const isDisabled = !isChecked && isMax;
        const badgeColor = i.status === 'recommended' ? '#16a34a' : (i.status === 'duplicate' ? '#d97706' : '#94a3b8');
        const safeCat = this.cleanCatName(i.category).replace(/'/g, "\\'");
        return `<div style="padding:8px 0;border-top:1px solid #f1f5f9;opacity:${isDisabled ? '0.55' : '1'};"><div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;"><label style="display:flex;align-items:center;gap:8px;font-weight:${isChecked ? '700' : '500'};cursor:${isDisabled ? 'not-allowed' : 'pointer'};flex:1;"><input type="checkbox" ${isChecked ? 'checked' : ''} ${isDisabled ? 'disabled' : ''} onchange="App.toggleOfferCheck('${i.bankId}','${safeCat}')" style="width:16px;height:16px;accent-color:#16a34a;"/>${this.cleanCatName(i.category)}</label><div style="display:flex;align-items:center;gap:8px;"><span style="font-weight:800;color:${isChecked ? '#16a34a' : '#475569'};">${i.percent}%</span><button type="button" onclick="App.removeOfferByKey('${i.bankId}','${safeCat}')" style="background:none!important;border:none!important;color:#cbd5e1!important;font-size:12px;padding:0 2px!important;">✕</button></div></div><div style="font-size:11px;color:${badgeColor};font-weight:600;margin-top:2px;padding-left:24px;">${i.comment}</div></div>`;
      }).join('');

      return `<div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><span style="font-weight:800;font-size:15px;color:${bank.color};">${bank.name}</span>${toggleBtnHtml}</div><div style="font-size:11px;color:#475569;background:#f1f5f9;padding:6px 8px;border-radius:8px;margin-bottom:8px;">Отмечено сейчас: <b>${checkedCnt} из ${leftToPick}</b></div><div>${rows}</div></div>`;
    }).join('');

    const checkedList = evaluated.filter(e => this.userCheckedOffers.has(this.getOfferKey(e.bankId, e.category)));
    const applyBtn = checkedList.length > 0 ? `<button type="button" onclick="App.applyOptimizedSelection()" class="btn-green w-full" style="margin-top:12px;margin-bottom:80px;">Добавить выбранные (${checkedList.length} шт.) в «Мои карты»</button>` : '';

    resEl.innerHTML = cardsHtml + applyBtn;
    this.lastOptimizedSelection = checkedList;
  },

  applyOptimizedSelection() {
    if (!this.lastOptimizedSelection || this.lastOptimizedSelection.length === 0) return;
    const targetMonth = this.getEditingMonth();
    this.lastOptimizedSelection.forEach(s => Storage.addActiveCategory(s.bankId, this.cleanCatName(s.category), s.percent, s.limit || 0, targetMonth, s.note || ''));
    this.optimizerOffers = this.optimizerOffers.filter(o => !this.userCheckedOffers.has(this.getOfferKey(o.bankId, o.category)));
    this.userCheckedOffers.clear();
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab(false);
    App.switchTab('cards');
  }
});
