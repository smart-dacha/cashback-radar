// js/app-3.js
Object.assign(App, {
  renderShopsTab() {
    const list = document.getElementById('shops-manage-list');
    const filter = (document.getElementById('shop-filter-input')?.value || '').toLowerCase();
    const shops = Storage.getShops().filter(s =>
      s.name.toLowerCase().includes(filter) || s.mcc.includes(filter)
    );

    list.innerHTML = shops.map(shop => `
      <div class="p-3 bg-white rounded-xl border border-gray-100 flex items-center justify-between">
        <div>
          <div class="font-bold text-sm text-gray-800">${shop.name}</div>
         <div class="text-xs text-gray-500">${Matcher.guessCategoryName(shop.mcc)} (<span class="font-mono font-bold text-blue-600">${shop.mcc}</span>)</div>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="App.toggleShopFavorite('${shop.id}')" class="text-lg ${shop.favorite ? 'text-amber-400' : 'text-gray-300'}">★</button>
          <button onclick="App.editShopMccPrompt('${shop.id}')" class="text-xs px-2 py-1 bg-gray-100 rounded text-gray-700">МСС</button>
          <button onclick="Storage.deleteShop('${shop.id}'); App.renderShopsTab(); App.renderCashierTab();" class="text-xs text-red-500 px-1">✕</button>
        </div>
      </div>`).join('');
  },

  handleAddShop(e) {
    e.preventDefault();
    const name = document.getElementById('new-shop-name').value.trim();
    const mcc = document.getElementById('new-shop-mcc').value.trim();
    const aliasesRaw = document.getElementById('new-shop-aliases').value.trim();
    if (!name || !/^\d{4}$/.test(mcc)) {
      alert('Укажите название и 4-значный МСС-код');
      return;
    }
    const aliases = aliasesRaw ? aliasesRaw.split(',').map(a => a.trim().toLowerCase()) : [];
    Storage.upsertShop({ name, mcc, aliases, favorite: true });
    document.getElementById('new-shop-name').value = '';
    document.getElementById('new-shop-mcc').value = '';
    document.getElementById('new-shop-aliases').value = '';
    this.renderShopsTab();
    this.renderCashierTab();
  },

  editShopMccPrompt(shopId) {
    const shop = Storage.getShops().find(s => s.id === shopId);
    if (!shop) return;
    const newMcc = prompt(`Новый 4-значный МСС для «${shop.name}»:`, shop.mcc);
    if (newMcc && /^\d{4}$/.test(newMcc.trim())) {
      Storage.upsertShop({ ...shop, mcc: newMcc.trim() });
      this.renderShopsTab();
      this.renderCashierTab();
    }
  },

  toggleShopFavorite(shopId) {
    const shop = Storage.getShops().find(s => s.id === shopId);
    if (!shop) return;
    Storage.upsertShop({ ...shop, favorite: !shop.favorite });
    this.renderShopsTab();
    this.renderCashierTab();
  },

  renderRulesTab() {
    const rules = Storage.getBankRules();
    const bankSelect = document.getElementById('rules-bank-select');
    if (!bankSelect.value) {
      bankSelect.innerHTML = Object.values(rules).map(b => `<option value="${b.id}">${b.name}</option>`).join('');
    }

    const selectedBankId = bankSelect.value;
    const bank = rules[selectedBankId];
    const container = document.getElementById('bank-rules-categories');
    if (!bank) return;

    container.innerHTML = Object.entries(bank.categories).map(([catName, mccs]) => `
      <div class="p-3 bg-white rounded-xl border border-gray-100">
        <div class="flex justify-between items-center">
          <span class="font-bold text-sm text-gray-800">${catName}</span>
          <button onclick="App.editBankCategoryMcc('${selectedBankId}', '${catName.replace(/'/g, "\\'")}')"
            class="text-xs text-blue-600 font-semibold">Изменить МСС</button>
        </div>
        <div class="mt-1.5 flex flex-wrap gap-1">
          ${mccs.map(m => `<span class="px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded text-[11px] font-mono">${m}</span>`).join('')}
        </div>
      </div>`).join('');

    const api = Storage.getApiSettings();
    document.getElementById('api-endpoint').value = api.endpoint || '';
    document.getElementById('api-key').value = api.apiKey || '';
    document.getElementById('api-model').value = api.model || '';
  },

  editBankCategoryMcc(bankId, catName) {
    const rules = Storage.getBankRules();
    const current = (rules[bankId]?.categories[catName] || []).join(', ');
    const updated = prompt(`МСС-коды для «${catName}» через запятую:`, current);
    if (updated !== null) {
      const arr = updated.split(',').map(x => x.trim()).filter(x => /^\d{4}$/.test(x));
      Storage.updateBankCategoryMcc(bankId, catName, arr);
      this.renderRulesTab();
    }
  },

  addNewBankCategoryRule(e) {
    e.preventDefault();
    const bankId = document.getElementById('rules-bank-select').value;
    const catName = document.getElementById('new-rule-cat').value.trim();
    const mccsRaw = document.getElementById('new-rule-mccs').value.trim();
    if (!catName || !mccsRaw) return;
    const arr = mccsRaw.split(',').map(x => x.trim()).filter(x => /^\d{4}$/.test(x));
    Storage.updateBankCategoryMcc(bankId, catName, arr);
    document.getElementById('new-rule-cat').value = '';
    document.getElementById('new-rule-mccs').value = '';
    this.renderRulesTab();
  },

  async importBulkBankRules() {
    const bankId = document.getElementById('rules-bank-select').value;
    const rawText = document.getElementById('bulk-rules-text').value.trim();
    if (!rawText) return;
    try {
      const parsedMap = await AIVision.parseBankRulesText(bankId, rawText);
      const count = Object.keys(parsedMap).length;
      if (count === 0) return alert('Не найдены связки «Категория + МСС».');
      Object.entries(parsedMap).forEach(([cat, mccs]) => Storage.updateBankCategoryMcc(bankId, cat, mccs));
      document.getElementById('bulk-rules-text').value = '';
      this.renderRulesTab();
      alert(`Загружено категорий: ${count}`);
    } catch (err) {
      alert('Ошибка: ' + err.message);
    }
  },

  saveApiSettings(e) {
    e.preventDefault();
    Storage.saveApiSettings({
      endpoint: document.getElementById('api-endpoint').value.trim(),
      apiKey: document.getElementById('api-key').value.trim(),
      model: document.getElementById('api-model').value.trim()
    });
    alert('Настройки API сохранены!');
  }
});

document.addEventListener('DOMContentLoaded', () => App.init());
