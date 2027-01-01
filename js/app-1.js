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

    const voiceBtn = document.getElementById('voice-btn') || document.querySelector('#tab-cashier button');
    if (voiceBtn && typeof Voice !== 'undefined') {
      voiceBtn.addEventListener('click', (e) => {
        if (voiceBtn.closest('#favorite-shops-grid')) return;
        e.preventDefault();
        Voice.start((text) => {
          const { searchInput: inp } = this.getCashierElements();
          if (inp) inp.value = text;
          this.triggerCashierQuery(text);
        });
      });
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
  // === СТЫК: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2 ===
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
        `<div style="background:#fef3c7; border:1px solid #f59e0b; color:#92400e; border-radius:14px; padding:12px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">`,
        `<div style="font-size:12px; line-height:1.4;"><b>Актуализируйте категории!</b><br>На ${Storage.formatMonthName(Storage.getCurrentMonthKey())} ещё не выбраны карты.</div>`,
        `<button onclick="App.switchTab('cards')" style="background:#d97706 !important; color:#fff !important; font-size:12px; padding:8px 12px; border-radius:10px; white-space:nowrap;">Загрузить</button>`,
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
        ? `<span style="background:${best.color}; color:${best.textColor}; font-size:11px; font-weight:800; padding:2px 7px; border-radius:8px;">${best.percent}% ${best.bankName}</span>`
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
      resContainer.innerHTML = `<div class="bg-white p-4 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">Магазин «${q}» не найден. Введите 4 цифры МСС или добавьте его во вкладке «Магазины».</div>`;
      return;
    }

    const validMatches = matches.filter(m => m.percent > 0);

    if (validMatches.length === 0) {
      resContainer.innerHTML = [
        `<div class="bg-slate-800 text-white p-5 rounded-3xl shadow-lg">`,
        `<div class="text-xs opacity-75 uppercase tracking-wider">${shop.name} • МСС ${shop.mcc} (${Matcher.guessCategoryName(shop.mcc)})</div>`,
        `<div class="text-xl font-extrabold my-1">Нет подходящих категорий (> 0%)</div>`,
        `<div class="text-sm opacity-80">Добавьте карты во вкладке «Мои карты» или категорию «Все покупки».</div>`,
        `</div>`
      ].join('');
      return;
    }

    const best = validMatches[0];
    const others = validMatches.slice(1);

    const othersHtml = others.length > 0 ? [
      `<div style="margin-top:14px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.22);">`,
      `<div style="font-size:11px; font-weight:700; opacity:0.9; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;">Все остальные варианты (${others.length}):</div>`,
      others.map(m => [
        `<div style="background:rgba(255,255,255,0.15); border-radius:10px; padding:8px 10px; margin-bottom:6px;">`,
        `<div style="display:flex; justify-content:space-between; align-items:center; font-size:13px;">`,
        `<span><b>${m.bankName}</b>${m.cardName ? ` • ${m.cardName}` : ''} — ${m.category}</span>`,
        `<b style="font-size:15px;">${m.percent}%</b>`,
        `</div>`,
        m.note ? `<div style="font-size:11px; opacity:0.9; margin-top:2px;">⚠ ${m.note}</div>` : '',
        `</div>`
      ].join('')).join(''),
      `</div>`
    ].join('') : '';

    resContainer.innerHTML = [
      `<div style="background:${best.color}; color:${best.textColor};" class="p-5 rounded-3xl shadow-lg">`,
      `<div class="flex justify-between items-start">`,
      `<div class="text-xs opacity-85 font-semibold">${shop.name} • МСС ${shop.mcc} (${Matcher.guessCategoryName(shop.mcc)})</div>`,
      `<div class="text-3xl font-black">${best.percent}%</div>`,
      `</div>`,
      `<div class="text-2xl font-extrabold tracking-tight my-1">${best.bankName}${best.cardName ? ` • ${best.cardName}` : ''}</div>`,
      `<div class="text-sm opacity-90">Категория: <b>${best.category}</b>${best.limit > 0 ? ` (лимит ${best.limit} ₽)` : ''}</div>`,
      best.note ? `<div style="margin-top:8px; padding:6px 10px; border-radius:8px; background:rgba(0,0,0,0.18); font-size:12px; font-weight:700;">⚠ ${best.note}</div>` : '',
      othersHtml,
      `</div>`
    ].join('');
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}
