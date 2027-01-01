// js/app-1.js — ЧАСТЬ 1 из 2
const App = {
  optimizerOffers: [],

  getCashierElements() {
    const tab = document.getElementById('tab-cashier');
    const searchInput = document.getElementById('cashier-search') ||
      (tab ? tab.querySelector('input[type="text"], input[type="search"], input:not([type])') : null);

    let resContainer = document.getElementById('cashier-result');
    if (!resContainer && tab) {
      const favGrid = document.getElementById('favorite-shops-grid');
      resContainer = document.createElement('div');
      resContainer.id = 'cashier-result';
      resContainer.style.marginBottom = '14px';
      if (favGrid && favGrid.parentNode) {
        favGrid.parentNode.insertBefore(resContainer, favGrid.parentNode.firstChild);
      } else {
        tab.insertBefore(resContainer, tab.firstChild);
      }
    }
    return { tab, searchInput, resContainer };
  },

  getVoiceButton() {
    return document.getElementById('voice-btn') ||
      Array.from(document.querySelectorAll('#tab-cashier button')).find(
        b => !b.closest('#favorite-shops-grid') && !b.closest('#month-update-banner') && !b.closest('#cashier-result')
      );
  },

  init() {
    if (this._initialized) return;
    this._initialized = true;

    if (Storage && Storage.init) Storage.init();

    document.querySelectorAll('.nav-btn, nav button').forEach(btn => {
      const tab = btn.dataset.tab || (btn.getAttribute('onclick') || '').match(/'([^']+)'/)?.[1];
      if (tab) {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          this.switchTab(tab);
        });
      }
    });

    const { searchInput } = this.getCashierElements();
    if (searchInput) {
      searchInput.addEventListener('input', (e) => this.triggerCashierQuery(e.target.value));
      searchInput.addEventListener('keyup', (e) => this.triggerCashierQuery(e.target.value));
    }

    const voiceBtn = this.getVoiceButton();
    if (voiceBtn) {
      const nextP = voiceBtn.parentNode.querySelector('p, div, span');
      if (nextP && nextP !== voiceBtn && !nextP.id) nextP.id = 'voice-status-text';

      voiceBtn.onclick = (e) => {
        e.preventDefault();
        if (typeof Voice === 'undefined') {
          alert('Модуль голосового ввода не загружен');
          return;
        }
        Voice.start((text) => {
          const { searchInput: inp } = this.getCashierElements();
          if (inp) inp.value = text;
          this.triggerCashierQuery(text);
        });
      };
    }

    this.switchTab('cashier');
  },

  switchTab(tabName) {
    const allTabs = ['cashier', 'cards', 'optimizer', 'shops', 'rules'];
    allTabs.forEach(name => {
      const el = document.getElementById('tab-' + name);
      if (el) {
        el.style.display = (name === tabName) ? 'block' : 'none';
        el.classList.toggle('hidden', name !== tabName);
      }
    });

    document.querySelectorAll('.nav-btn, nav button').forEach(btn => {
      const btnTab = btn.dataset.tab || (btn.getAttribute('onclick') || '').match(/'([^']+)'/)?.[1];
      const isActive = btnTab === tabName;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('text-blue-600', isActive);
      btn.classList.toggle('font-bold', isActive);
      btn.classList.toggle('text-slate-500', !isActive);
      btn.style.color = isActive ? '#2563eb' : '#64748b';
    });

    if (tabName === 'cashier' && this.renderCashierTab) this.renderCashierTab();
    if (tabName === 'cards' && this.renderCardsTab) this.renderCardsTab();
    if (tabName === 'optimizer' && this.renderOptimizerTab) this.renderOptimizerTab(false);
    if (tabName === 'shops' && this.renderShopsTab) this.renderShopsTab();
    if (tabName === 'rules' && this.renderRulesTab) this.renderRulesTab();
  },
  // === СТЫК: СРАЗУ НИЖЕ ИДЁТ ЧАСТЬ 2 ===
    // js/app-1.js — ЧАСТЬ 2 из 2
  renderCashierTab() {
    const favContainer = document.getElementById('favorite-shops-grid');
    if (!favContainer) return;

    let alertBanner = document.getElementById('month-update-banner');
    if (!alertBanner) {
      alertBanner = document.createElement('div');
      alertBanner.id = 'month-update-banner';
      favContainer.parentNode.insertBefore(alertBanner, favContainer);
    }

    const activeCats = Storage.getActiveCategories();
    if (activeCats.length === 0) {
      alertBanner.innerHTML = [
        `<div style="background:#fffbeb; border:1px solid #fde68a; color:#92400e; border-radius:14px; padding:12px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">`,
        `<div style="font-size:12px; line-height:1.4;"><b>Актуализируйте категории!</b><br>На ${Storage.formatMonthName(Storage.getCurrentMonthKey())} ещё не выбраны карты.</div>`,
        `<button onclick="App.switchTab('cards')" style="background:#f59e0b !important; color:#fff !important; font-size:12px; padding:8px 12px; border-radius:10px; white-space:nowrap;">Загрузить</button>`,
        `</div>`
      ].join('');
    } else {
      alertBanner.innerHTML = '';
    }

    const shops = Storage.getAllShops().filter(s => Storage.getFavoriteIds().includes(s.id));
    favContainer.innerHTML = shops.map(shop => {
      const { matches } = Matcher.findBestCards(shop.name);
      const best = matches[0];
      const badgeHtml = best
        ? `<span style="display:inline-flex; align-items:center; gap:5px; background:#f8fafc; border:1px solid #e2e8f0; color:#1e293b; font-size:11px; font-weight:700; padding:3px 8px; border-radius:8px;"><span style="width:7px; height:7px; border-radius:50%; background:${best.color};"></span>${best.percent}% ${best.bankName}</span>`
        : `<span style="font-size:11px; color:#94a3b8;">МСС ${shop.mcc}</span>`;

      return [
        `<button type="button" onclick="App.selectFavoriteShop('${shop.name.replace(/'/g, "\\'")}')" class="bg-white p-3 rounded-2xl border border-slate-200 text-left flex flex-col justify-between gap-2 shadow-sm">`,
        `<div class="font-bold text-slate-800 text-sm">${shop.name}</div>`,
        `<div>${badgeHtml}</div>`,
        `</button>`
      ].join('');
    }).join('');
  },

  selectFavoriteShop(name) {
    const { searchInput } = this.getCashierElements();
    if (searchInput) searchInput.value = name;
    this.triggerCashierQuery(name);
  },

  triggerCashierQuery(query) {
    const { resContainer } = this.getCashierElements();
    if (!resContainer) return;

    const q = String(query || '').trim();
    if (!q) {
      resContainer.innerHTML = '';
      return;
    }

    const { shop, matches } = Matcher.findBestCards(q);
    if (!shop) {
      const safeName = q.replace(/'/g, "\\'");
      resContainer.innerHTML = [
        `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:20px; padding:16px; text-align:center;">`,
        `<div style="font-size:14px; font-weight:700; color:#0f172a; margin-bottom:4px;">Магазин «${q}» не найден</div>`,
        `<div style="font-size:12px; color:#64748b; margin-bottom:12px;">Определить категорию через ИИ или добавить вручную?</div>`,
        `<div style="display:flex; gap:8px; justify-content:center;">`,
        `<button type="button" onclick="App.quickAddShopByAI('${safeName}')" style="background:#7c3aed !important; color:#fff !important; border:none !important; padding:8px 14px; border-radius:10px; font-size:12px; font-weight:700;">✨ Найти через ИИ</button>`,
        `<button type="button" onclick="App.openShopFormWithName('${safeName}')" style="background:#f1f5f9 !important; color:#334155 !important; border:1px solid #cbd5e1 !important; padding:8px 14px; border-radius:10px; font-size:12px; font-weight:700;">+ Вручную</button>`,
        `</div>`,
        `</div>`
      ].join('');
      return;
    }

    const validMatches = matches.filter(m => m.percent > 0);
    const headerSub = shop.isCategory
      ? shop.name
      : `${shop.name} • МСС ${shop.mcc} (${Matcher.guessCategoryName(shop.mcc)})`;

    if (validMatches.length === 0) {
      resContainer.innerHTML = [
        `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:20px; padding:16px;">`,
        `<div style="font-size:11px; color:#64748b; font-weight:600;">${headerSub}</div>`,
        `<div style="font-size:17px; font-weight:800; color:#0f172a; margin:4px 0;">Нет подходящих категорий (> 0%)</div>`,
        `<div style="font-size:12px; color:#64748b;">Добавьте карты во вкладке «Мои карты» или категорию «Все покупки».</div>`,
        `</div>`
      ].join('');
      return;
    }

    const best = validMatches[0];
    const others = validMatches.slice(1);

    const othersHtml = others.length > 0 ? [
      `<div style="margin-top:12px; padding-top:10px; border-top:1px solid #f1f5f9;">`,
      `<div style="font-size:11px; font-weight:700; color:#64748b; margin-bottom:6px;">Все остальные варианты (${others.length}):</div>`,
      others.map(m => [
        `<div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:3px solid ${m.color}; border-radius:10px; padding:8px 10px; margin-bottom:6px;">`,
        `<div style="display:flex; justify-content:space-between; align-items:center; font-size:13px; color:#0f172a;">`,
        `<span><b>${m.bankName}</b>${m.cardName ? ` • ${m.cardName}` : ''} <span style="color:#64748b;">— ${m.category}</span></span>`,
        `<b style="font-size:14px; color:#0f172a;">${m.percent}%</b>`,
        `</div>`,
        m.note ? `<div style="font-size:11px; color:#d97706; font-weight:600; margin-top:2px;">⚠ ${m.note}</div>` : '',
        `</div>`
      ].join('')).join(''),
      `</div>`
    ].join('') : '';

    resContainer.innerHTML = [
      `<div style="background:#fff; border:1px solid #e2e8f0; border-top:5px solid ${best.color}; border-radius:20px; padding:16px; box-shadow:0 4px 14px rgba(15,23,42,0.06);">`,
      `<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">`,
      `<div>`,
      `<div style="font-size:11px; color:#64748b; font-weight:600;">${headerSub}</div>`,
      `<div style="font-size:21px; font-weight:900; color:#0f172a; margin:2px 0;">${best.bankName}${best.cardName ? ` • ${best.cardName}` : ''}</div>`,
      `<div style="font-size:13px; color:#334155;">Категория: <b>${best.category}</b>${best.limit > 0 ? ` <span style="color:#64748b;">(лимит ${best.limit} ₽)</span>` : ''}</div>`,
      `</div>`,
      `<div style="background:${best.color}; color:${best.textColor}; font-size:22px; font-weight:900; padding:6px 12px; border-radius:14px; white-space:nowrap;">${best.percent}%</div>`,
      `</div>`,
      best.note ? `<div style="margin-top:8px; padding:6px 10px; border-radius:8px; background:#fffbeb; border:1px solid #fde68a; color:#92400e; font-size:12px; font-weight:600;">⚠ ${best.note}</div>` : '',
      othersHtml,
      `</div>`
    ].join('');
  },

  async quickAddShopByAI(shopName) {
    const { resContainer } = this.getCashierElements();
    if (resContainer) {
      resContainer.innerHTML = `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:20px; padding:16px; text-align:center; font-size:13px; color:#7c3aed; font-weight:600;">✨ ИИ определяет МСС-код для «${shopName}»...</div>`;
    }
    try {
      const res = await AIVision.suggestShopDetails(shopName);
      if (!res.mcc || res.mcc.length !== 4) throw new Error('МСС не определён');

      const aliases = (res.aliases || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
      if (!aliases.includes(shopName.toLowerCase())) aliases.unshift(shopName.toLowerCase());

      Storage.saveCustomShop({
        id: 'ai_' + Date.now().toString(36),
        name: shopName,
        mcc: res.mcc,
        category: res.category || Matcher.guessCategoryName(res.mcc),
        aliases,
        favorite: true
      });

      this.renderCashierTab();
      this.triggerCashierQuery(shopName);
    } catch (e) {
      this.openShopFormWithName(shopName);
    }
  },

  openShopFormWithName(shopName) {
    this.switchTab('shops');
    setTimeout(() => {
      const { nameInp } = this.getShopFormFields ? this.getShopFormFields() : {};
      if (nameInp) {
        nameInp.value = shopName;
        nameInp.focus();
      }
    }, 50);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}


