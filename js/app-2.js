// js/app-2.js — ЧАСТЬ 1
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

  getEditingMonth() {
    if (!this.selectedCardsMonth) {
      this.selectedCardsMonth = Storage.getCurrentMonthKey();
    }
    return this.selectedCardsMonth;
  },

  setEditingMonth(monthKey) {
    this.selectedCardsMonth = monthKey;
    this.renderCardsTab();
    this.renderOptimizerTab();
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

  clearSelectedMonth() {
    const m = this.getEditingMonth();
    if (confirm(`Удалить все категории за ${Storage.formatMonthName(m)}?`)) {
      Storage.clearMonth(m);
      this.renderCardsTab();
      this.renderCashierTab();
      this.renderOptimizerTab();
    }
  },

  clearBankInMonth(bankId) {
    const m = this.getEditingMonth();
    Storage.clearBankMonth(bankId, m);
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab();
  },

  removeActiveCategory(id) {
    Storage.removeActiveCategory(id);
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab();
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
    const bankId = document.getElementById('add-cat-bank').value;
    const category = this.cleanCatName(document.getElementById('add-cat-name').value);
    const percent = parseFloat(document.getElementById('add-cat-percent').value);
    if (!category || !percent) return;

    Storage.addActiveCategory(bankId, category, percent, 0, this.getEditingMonth());
    e.target.reset();
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab();
  },
  // === СТЫК: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2А ===
  // js/app-2.js — ЧАСТЬ 2А
  async handleScreenshotUpload(inputEl, mode) {
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;

    const statusEl = document.getElementById(mode === 'active' ? 'cards-ai-status' : 'opt-ai-status');
    const targetMonth = this.getEditingMonth();
    const rules = Storage.getBankRules();
    let totalAdded = 0;
    let lastMonth = targetMonth;
    const skippedUnselectedBanks = [];
    let lastError = '';

    for (let i = 0; i < files.length; i++) {
      statusEl.textContent = `Анализ скриншота ${i + 1} из ${files.length}...`;
      try {
        const parsed = await AIVision.analyzeScreenshot(files[i], mode);
        const fileMonth = parsed.month || targetMonth;
        lastMonth = fileMonth;

        const cleanedItems = parsed.items.map(it => ({
          ...it,
          category: this.cleanCatName(it.category)
        }));

        const selectedOnly = cleanedItems.filter(it => it.selected);
        const unselectedOnly = cleanedItems.filter(it => !it.selected);

        // Если это экран выбора (есть невыбранные пункты) и указан лимит N (например, 3 у Т-Банка),
        // а часть пунктов (например, "1% Все покупки") уже отмечена галочкой — общий лимит = N + отмеченные
        if (parsed.slotsLimit > 0) {
          const alreadyCheckedCount = unselectedOnly.length > 0 ? selectedOnly.length : 0;
          this.optimizerBankLimits[parsed.bankId] = (parsed.slotsLimit <= alreadyCheckedCount)
            ? parsed.slotsLimit + alreadyCheckedCount
            : (unselectedOnly.length > 0 && alreadyCheckedCount > 0 && parsed.bankId === 'tbank'
                ? parsed.slotsLimit + alreadyCheckedCount
                : parsed.slotsLimit);
        }

        if (mode === 'active') {
          if (selectedOnly.length > 0) {
            Storage.replaceBankMonthCategories(parsed.bankId, fileMonth, selectedOnly);
            this.selectedCardsMonth = fileMonth;
            totalAdded += selectedOnly.length;
          } else {
            const bName = rules[parsed.bankId]?.name || parsed.bankId;
            if (!skippedUnselectedBanks.includes(bName)) skippedUnselectedBanks.push(bName);
          }
        } else {
          // Вкладка «Выбор»:
          // 1) Если на скрине все пункты уже выбраны (как ВТБ/Альфа) — сохраняем их в «Мои карты» как базу для защиты от дублей
          if (selectedOnly.length > 0) {
            const existingInBank = Storage.getCategoriesForMonth(fileMonth).filter(c => c.bankId === parsed.bankId);
            if (existingInBank.length === 0) {
              Storage.replaceBankMonthCategories(parsed.bankId, fileMonth, selectedOnly);
            }
          }

          // 2) В пул выбора добавляем ТОЛЬКО невыбранные варианты (чтобы ВТБ и Альфа не дублировались снизу)
          const itemsForPool = unselectedOnly.length > 0 ? unselectedOnly : [];
          itemsForPool.forEach(item => {
            const exists = this.optimizerOffers.some(
              o => o.bankId === parsed.bankId && o.category.toLowerCase() === item.category.toLowerCase()
            );
            if (!exists) {
              this.optimizerOffers.push({
                bankId: parsed.bankId,
                category: item.category,
                percent: item.percent,
                note: item.note || '',
                limit: item.limit || 0,
                month: fileMonth
              });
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
    this.renderOptimizerTab(true);

    if (mode === 'active') {
      let msg = totalAdded > 0 ? `Добавлено выбранных категорий: ${totalAdded} (${Storage.formatMonthName(lastMonth)}). ` : '';
      if (skippedUnselectedBanks.length > 0) {
        msg += `В ${skippedUnselectedBanks.join(', ')} категории ещё не выбраны — загрузите их во вкладку «Выбор».`;
      }
      statusEl.textContent = msg || `Ошибка: ${lastError || 'не удалось прочитать'}`;
    } else {
      statusEl.textContent = totalAdded > 0
        ? `Готово! Варианты загружены и рассчитаны автоматически.`
        : `Скриншоты учтены в расчёте.`;
    }
    inputEl.value = '';
  },
  // === СТЫК 2Б: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2Б ===
  // js/app-2.js — ЧАСТЬ 2Б
  renderOptimizerTab(autoSelectRecommended = false) {
    const poolEl = document.getElementById('opt-offers-pool');
    const rules = Storage.getBankRules();
    const targetMonth = this.getEditingMonth();
    const existingCats = Storage.getCategoriesForMonth(targetMonth);
    const defaultLimit = parseInt(document.getElementById('opt-limit')?.value, 10) || 4;

    const existingByBank = {};
    existingCats.forEach(c => {
      if (!existingByBank[c.bankId]) existingByBank[c.bankId] = [];
      existingByBank[c.bankId].push(c);
    });

    const allRelevantBanks = new Set([
      ...Object.keys(existingByBank),
      ...this.optimizerOffers.map(o => o.bankId)
    ]);

    let summaryHtml = '';
    if (allRelevantBanks.size > 0) {
      const bankSummaries = [...allRelevantBanks].map(bId => {
        const bank = rules[bId] || { name: bId, color: '#6B7280' };
        const chosen = existingByBank[bId] || [];
        const hasOffers = this.optimizerOffers.some(o => o.bankId === bId);
        const chosenNames = chosen.map(c => `${this.cleanCatName(c.category)} ${c.percent}%`).join(', ');

        if (!hasOffers) {
          return [
            `<div style="font-size:12px; padding:6px 10px; background:#f8fafc; border-left:3px solid ${bank.color}; border-radius:6px; margin-bottom:6px;">`,
            `<b>${bank.name}:</b> выбрано <b>${chosen.length} кат.</b> (${chosenNames}) — <span style="color:#64748b;">учтены от дублей</span>`,
            `</div>`
          ].join('');
        }

        const lim = this.optimizerBankLimits[bId] || defaultLimit;
        const left = Math.max(0, lim - chosen.length);
        return [
          `<div style="font-size:12px; padding:6px 10px; background:#f8fafc; border-left:3px solid ${bank.color}; border-radius:6px; margin-bottom:6px;">`,
          `<b>${bank.name}:</b> `,
          chosen.length > 0 ? `уже выбрано <b>${chosen.length} из ${lim}</b> (${chosenNames}). ` : `пока ничего не выбрано. `,
          left > 0 ? `<span style="color:#16a34a; font-weight:700;">Осталось выбрать: ${left}</span>` : `<span style="color:#64748b;">Слоты заполнены</span>`,
          `</div>`
        ].join('');
      }).join('');

      summaryHtml = `<div style="width:100%; margin-bottom:8px;"><div style="font-size:11px; font-weight:700; color:#64748b; margin-bottom:4px;">Учитываем уже выбранное на ${Storage.formatMonthName(targetMonth)}:</div>${bankSummaries}</div>`;
    }

    const chips = this.optimizerOffers.map((off, idx) => {
      const bank = rules[off.bankId] || { name: off.bankId, color: '#6B7280', textColor: '#FFF' };
      return [
        `<span style="display:inline-flex; align-items:center; gap:6px; padding:4px 10px; border-radius:99px; font-size:12px; font-weight:700; background:${bank.color}; color:${bank.textColor};">`,
        `${bank.name}: ${this.cleanCatName(off.category)} ${off.percent}%`,
        `<button onclick="App.removeOptimizerOffer(${idx})" style="background:none !important; border:none !important; color:inherit !important; padding:0 2px !important; font-weight:800;">✕</button>`,
        `</span>`
      ].join('');
    }).join('');

    poolEl.innerHTML = summaryHtml + chips;
    this.runOptimization(autoSelectRecommended);
  },

  addOptimizerOffer(e) {
    e.preventDefault();
    const bankId = document.getElementById('opt-bank').value;
    const category = this.cleanCatName(document.getElementById('opt-cat').value);
    const percent = parseFloat(document.getElementById('opt-percent').value);
    if (!category || !percent) return;

    const exists = this.optimizerOffers.some(o => o.bankId === bankId && o.category.toLowerCase() === category.toLowerCase());
    if (!exists) {
      this.optimizerOffers.push({ bankId, category, percent, month: this.getEditingMonth() });
      this.userCheckedOffers.add(this.getOfferKey(bankId, category));
    }
    e.target.reset();
    this.renderOptimizerTab(false);
  },

  removeOptimizerOffer(idx) {
    const removed = this.optimizerOffers[idx];
    if (removed) {
      this.userCheckedOffers.delete(this.getOfferKey(removed.bankId, removed.category));
    }
    this.optimizerOffers.splice(idx, 1);
    this.renderOptimizerTab(false);
  },

  toggleOfferCheck(bankId, category) {
    const key = this.getOfferKey(bankId, category);
    if (this.userCheckedOffers.has(key)) {
      this.userCheckedOffers.delete(key);
    } else {
      this.userCheckedOffers.add(key);
    }
    this.runOptimization(false);
  },

  runOptimization(autoSelectRecommended = false) {
    const defaultLimit = parseInt(document.getElementById('opt-limit')?.value, 10) || 4;
    const targetMonth = this.getEditingMonth();
    const existingCats = Storage.getCategoriesForMonth(targetMonth);
    const evaluated = Matcher.evaluateOffersWithExisting(this.optimizerOffers, existingCats, defaultLimit, this.optimizerBankLimits);
    const rules = Storage.getBankRules();
    const resEl = document.getElementById('opt-result');

    if (evaluated.length === 0) {
      resEl.innerHTML = '<div style="text-align:center; color:#94a3b8; font-size:13px; padding:16px;">Загрузите скриншоты с вариантами категорий выше — расчёт появится автоматически</div>';
      return;
    }

    if (autoSelectRecommended) {
      this.userCheckedOffers.clear();
      evaluated.forEach(item => {
        if (item.status === 'recommended') {
          this.userCheckedOffers.add(this.getOfferKey(item.bankId, item.category));
        }
      });
    }

    const byBank = {};
    evaluated.forEach(item => {
      if (!byBank[item.bankId]) byBank[item.bankId] = [];
      byBank[item.bankId].push(item);
    });

    const cardsHtml = Object.entries(byBank).map(([bankId, list]) => {
      const bank = rules[bankId] || { name: bankId, color: '#333', textColor: '#FFF' };
      const existingInBank = existingCats.filter(c => c.bankId === bankId);
      const lim = this.optimizerBankLimits[bankId] || defaultLimit;
      const leftToPick = Math.max(0, lim - existingInBank.length);
      const checkedInBankCount = list.filter(i => this.userCheckedOffers.has(this.getOfferKey(i.bankId, i.category))).length;

      const alreadyHtml = existingInBank.length > 0
        ? `<div style="font-size:11px; color:#475569; background:#f1f5f9; padding:6px 8px; border-radius:8px; margin-bottom:8px;">Уже выбрано: <b>${existingInBank.map(c => `${this.cleanCatName(c.category)} ${c.percent}%`).join(', ')}</b>. Отмечено сейчас: <b>${checkedInBankCount} из ${leftToPick}</b></div>`
        : `<div style="font-size:11px; color:#475569; background:#f1f5f9; padding:6px 8px; border-radius:8px; margin-bottom:8px;">Отмечено сейчас: <b>${checkedInBankCount} из ${leftToPick}</b></div>`;

      const rows = list.map(i => {
        const key = this.getOfferKey(i.bankId, i.category);
        const isChecked = this.userCheckedOffers.has(key);
        const isRec = i.status === 'recommended';
        const isDup = i.status === 'duplicate';
        const badgeColor = isRec ? '#16a34a' : (isDup ? '#d97706' : '#94a3b8');
        const safeCat = this.cleanCatName(i.category).replace(/'/g, "\\'");
        return [
          `<label style="display:block; padding:8px 0; border-top:1px solid #f1f5f9; cursor:pointer;">`,
          `<div style="display:flex; justify-content:space-between; align-items:center; font-size:13px;">`,
          `<span style="display:flex; align-items:center; gap:8px; font-weight:${isChecked ? '700' : '500'}; color:#0f172a;">`,
          `<input type="checkbox" ${isChecked ? 'checked' : ''} onchange="App.toggleOfferCheck('${i.bankId}', '${safeCat}')" style="width:16px; height:16px; accent-color:#16a34a;" />`,
          `${this.cleanCatName(i.category)}`,
          `</span>`,
          `<span style="font-weight:800; color:${isChecked ? '#16a34a' : '#475569'};">${i.percent}%</span>`,
          `</div>`,
          `<div style="font-size:11px; color:${badgeColor}; font-weight:600; margin-top:2px; padding-left:24px;">${i.comment}</div>`,
          `</label>`
        ].join('');
      }).join('');

      return [
        `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:14px; margin-bottom:10px;">`,
        `<div style="font-weight:800; font-size:15px; color:${bank.color}; margin-bottom:6px;">${bank.name}</div>`,
        alreadyHtml,
        `<div>${rows}</div>`,
        `</div>`
      ].join('');
    }).join('');

    const checkedOffersList = evaluated.filter(e => this.userCheckedOffers.has(this.getOfferKey(e.bankId, e.category)));
    const applyBtn = checkedOffersList.length > 0
      ? `<button onclick="App.applyOptimizedSelection()" class="btn-green w-full" style="margin-top:8px;">Добавить выбранные (${checkedOffersList.length} шт.) в «Мои карты»</button>`
      : '';

    resEl.innerHTML = cardsHtml + applyBtn;
    this.lastOptimizedSelection = checkedOffersList;
  },

  applyOptimizedSelection() {
    if (!this.lastOptimizedSelection || this.lastOptimizedSelection.length === 0) return;
    const targetMonth = this.getEditingMonth();
    this.lastOptimizedSelection.forEach(s => {
      Storage.addActiveCategory(s.bankId, this.cleanCatName(s.category), s.percent, s.limit || 0, targetMonth, s.note || '');
    });
    // Убираем добавленные категории из пула невыбранных предложений
    this.optimizerOffers = this.optimizerOffers.filter(
      o => !this.userCheckedOffers.has(this.getOfferKey(o.bankId, o.category))
    );
    this.userCheckedOffers.clear();
    alert(`Выбранные категории (${this.lastOptimizedSelection.length} шт.) добавлены в «Мои карты» на ${Storage.formatMonthName(targetMonth)}!`);
    this.renderCardsTab();
    this.renderCashierTab();
    this.renderOptimizerTab(false);
  }
});
