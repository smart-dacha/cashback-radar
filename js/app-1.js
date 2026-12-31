// js/app-1.js
const App = {
  currentTab: 'cashier',
  optimizerOffers: [],

  init() {
    Storage.init();
    this.bindNavigation();
    this.renderCashierTab();
    this.renderCardsTab();
    this.renderOptimizerTab();
    this.renderShopsTab();
    this.renderRulesTab();
  },

  bindNavigation() {
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });
  },

  switchTab(tabName) {
    this.currentTab = tabName;
    document.querySelectorAll('.tab-section').forEach(sec => sec.classList.add('hidden'));
    const activeSec = document.getElementById(`tab-${tabName}`);
    if (activeSec) activeSec.classList.remove('hidden');

    document.querySelectorAll('[data-tab]').forEach(btn => {
      if (btn.getAttribute('data-tab') === tabName) {
        btn.classList.add('text-blue-600', 'font-bold');
        btn.classList.remove('text-gray-500');
      } else {
        btn.classList.remove('text-blue-600', 'font-bold');
        btn.classList.add('text-gray-500');
      }
    });

    if (tabName === 'cashier') this.renderCashierTab();
    if (tabName === 'cards') this.renderCardsTab();
    if (tabName === 'shops') this.renderShopsTab();
    if (tabName === 'rules') this.renderRulesTab();
  },

  renderCashierTab() {
    const favContainer = document.getElementById('favorite-shops-grid');
    const shops = Storage.getShops().filter(s => s.favorite);
    
    let alertBanner = document.getElementById('month-update-banner');
    if (!alertBanner) {
      alertBanner = document.createElement('div');
      alertBanner.id = 'month-update-banner';
      favContainer.parentNode.insertBefore(alertBanner, favContainer);
    }
    if (Storage.getActiveCategories().length === 0) {
      alertBanner.innerHTML = `
        <div style="background:#fef3c7; border:1px solid #f59e0b; color:#92400e; border-radius:14px; padding:12px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
          <div style="font-size:12px; line-height:1.4;">
            <b>Актуализируйте категории!</b><br>На ${Storage.formatMonthName(Storage.getCurrentMonthKey())} ещё не выбраны карты.
          </div>
          <button onclick="App.switchTab('cards')" style="background:#d97706 !important; color:#fff !important; font-size:12px; padding:8px 12px; white-space:nowrap;">Загрузить</button>
        </div>
      `;
    } else {
      alertBanner.innerHTML = '';
    }

    favContainer.innerHTML = shops.map(shop => {
      const res = Matcher.findBestCards(shop.name);
      const best = res.matches[0];
      const badge = best
        ? `<span class="px-2 py-0.5 rounded text-xs font-bold" style="background:${best.color};color:${best.textColor}">${best.bankName} ${best.percent}%</span>`
        : `<span class="px-2 py-0.5 rounded text-xs bg-gray-200 text-gray-600">Базовый 1%</span>`;

      return `
        <button onclick="App.triggerCashierQuery('${shop.name.replace(/'/g, "\\'")}')"
          class="p-3 bg-white rounded-xl shadow-sm border border-gray-100 text-left flex flex-col justify-between active:scale-95 transition">
          <div class="font-semibold text-gray-800 text-sm truncate w-full">${shop.name}</div>
          <div class="mt-2 flex items-center justify-between w-full">
            ${badge}
           <span class="text-[10px] text-gray-400">${best ? best.category : Matcher.guessCategoryName(shop.mcc)} (${shop.mcc})</span>
          </div>
        </button>
      `;
    }).join('');
  },

  triggerCashierQuery(queryText) {
    const input = document.getElementById('cashier-search-input');
    input.value = queryText;
    const result = Matcher.findBestCards(queryText);
    const resultBox = document.getElementById('cashier-result-card');

    if (!result.shop) {
      resultBox.style.backgroundColor = '#F3F4F6';
      resultBox.style.color = '#1F2937';
      resultBox.innerHTML = `
        <div class="text-center py-4">
          <div class="text-lg font-bold">Магазин «${queryText}» не найден</div>
          <p class="text-sm opacity-75 mt-1">Добавьте его во вкладке «Магазины» с нужным МСС-кодом.</p>
        </div>
      `;
      resultBox.classList.remove('hidden');
      return;
    }

    if (result.matches.length === 0) {
      resultBox.style.backgroundColor = '#1E293B';
      resultBox.style.color = '#FFFFFF';
      resultBox.innerHTML = `
        <div class="text-center py-4">
          <div class="text-xs uppercase opacity-75">${result.shop.name} • MCC ${result.shop.mcc}</div>
          <div class="text-2xl font-extrabold mt-1">Повышенного кэшбэка нет</div>
          <div class="text-sm opacity-80 mt-1">Платите картой с базовым кэшбэком</div>
        </div>
      `;
      resultBox.classList.remove('hidden');
      return;
    }

    const best = result.matches[0];
    const others = result.matches.slice(1);

    resultBox.style.backgroundColor = best.color;
    resultBox.style.color = best.textColor;
    resultBox.innerHTML = `
      <div class="py-2">
        <div class="flex justify-between items-center text-xs uppercase opacity-80">
          <span>${result.shop.name} (MCC ${best.mcc})</span>
          <span>${best.category}</span>
        </div>
        <div class="mt-2 flex items-baseline justify-between">
               <div class="text-2xl font-extrabold tracking-tight my-1">${best.bankName}${best.cardName ? ` • ${best.cardName}` : ''}</div>
      <div class="text-sm opacity-90">Категория: <b>${best.category}</b></div>
      ${best.note ? `<div style="margin-top:8px; padding:6px 10px; border-radius:8px; background:rgba(0,0,0,0.18); font-size:12px; font-weight:700;">⚠ ${best.note}</div>` : ''}
        </div>
        ${others.length > 0 ? `
          <div class="mt-3 pt-2 border-t border-black/15 text-xs flex flex-wrap gap-2">
            <span class="opacity-75">Запасные:</span>
            ${others.map(o => `<span class="font-semibold">${o.bankName} (${o.percent}%)</span>`).join(' • ')}
          </div>
        ` : ''}
      </div>
    `;
    resultBox.classList.remove('hidden');
  },

  startVoiceCashier() {
    const btn = document.getElementById('voice-btn');
    const status = document.getElementById('voice-status');
    btn.classList.add('animate-pulse', 'ring-4', 'ring-red-300');
    status.textContent = 'Слушаю... Назовите магазин';

    VoiceSearch.start(
      (text) => {
        status.textContent = `Распознано: «${text}»`;
        this.triggerCashierQuery(text);
      },
      (err) => { status.textContent = `Ошибка: ${err}`; },
      () => { btn.classList.remove('animate-pulse', 'ring-4', 'ring-red-300'); }
    );
  }
};
