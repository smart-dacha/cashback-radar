// js/storage.js
const Storage = {
  KEYS: {
    ACTIVE_CATS: 'cbr_active_categories_v2',
    CUSTOM_SHOPS: 'cbr_custom_shops_v1',
    FAVORITE_SHOPS: 'cbr_favorite_shops_v1',
    CUSTOM_BANK_RULES: 'cbr_custom_bank_rules_v1',
    API_SETTINGS: 'cbr_api_settings_v1'
  },

  init() {
    this.getAllStoredCategories();
  },

  getShops() {
    return this.getAllShops();
  },

  getCurrentMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  },

  getNextMonthKey() {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  },

  formatMonthName(monthKey) {
    const [y, m] = monthKey.split('-').map(Number);
    const names = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    const capNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    return `${capNames[m - 1] || names[m - 1]} ${y}`;
  },

  getAllStoredCategories() {
    const raw = localStorage.getItem(this.KEYS.ACTIVE_CATS);
    let list = raw ? JSON.parse(raw) : [];
    const curMonth = this.getCurrentMonthKey();

    const fresh = list.filter(c => (c.month || curMonth) >= curMonth);
    if (fresh.length !== list.length) {
      this.saveActiveCategories(fresh);
    }
    return fresh;
  },

  getActiveCategories() {
    const curMonth = this.getCurrentMonthKey();
    return this.getAllStoredCategories().filter(c => (c.month || curMonth) === curMonth);
  },

  getCategoriesForMonth(monthKey) {
    return this.getAllStoredCategories().filter(c => (c.month || this.getCurrentMonthKey()) === monthKey);
  },

  saveActiveCategories(list) {
    localStorage.setItem(this.KEYS.ACTIVE_CATS, JSON.stringify(list));
  },

  addActiveCategory(bankId, category, percent, limit = 0, monthKey = null, note = '', cardName = '') {
    const targetMonth = monthKey || this.getCurrentMonthKey();
    const list = this.getAllStoredCategories();
    const existingIdx = list.findIndex(c => c.bankId === bankId && (c.month || this.getCurrentMonthKey()) === targetMonth && c.category.toLowerCase() === category.toLowerCase());
    const entry = {
      id: existingIdx >= 0 ? list[existingIdx].id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      bankId,
      category: category.trim(),
      percent: Number(percent),
      limit: Number(limit) || 0,
      note: note || '',
      cardName: cardName || '',
      month: targetMonth
    };
    if (existingIdx >= 0) list[existingIdx] = entry;
    else list.push(entry);
    this.saveActiveCategories(list);
  },

  replaceBankMonthCategories(bankId, monthKey, newItems) {
    const targetMonth = monthKey || this.getCurrentMonthKey();
    let list = this.getAllStoredCategories();
    list = list.filter(c => !(c.bankId === bankId && (c.month || this.getCurrentMonthKey()) === targetMonth));
    newItems.forEach(item => {
      list.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        bankId,
        category: String(item.category).trim(),
        percent: Number(item.percent) || 1,
        limit: Number(item.limit) || 0,
        note: item.note || '',
        cardName: item.cardName || '',
        month: targetMonth
      });
    });
    this.saveActiveCategories(list);
  },

  removeActiveCategory(id) {
    const list = this.getAllStoredCategories().filter(c => c.id !== id);
    this.saveActiveCategories(list);
  },

  clearBankMonth(bankId, monthKey) {
    const list = this.getAllStoredCategories().filter(c => !(c.bankId === bankId && (c.month || this.getCurrentMonthKey()) === monthKey));
    this.saveActiveCategories(list);
  },

  clearMonth(monthKey) {
    const list = this.getAllStoredCategories().filter(c => (c.month || this.getCurrentMonthKey()) !== monthKey);
    this.saveActiveCategories(list);
  },

  getAllShops() {
    const raw = localStorage.getItem(this.KEYS.CUSTOM_SHOPS);
    const custom = raw ? JSON.parse(raw) : [];
    const customMap = new Map(custom.map(s => [s.id, s]));
    const merged = DEFAULT_SHOPS.map(s => customMap.has(s.id) ? customMap.get(s.id) : s);
    custom.forEach(s => {
      if (!DEFAULT_SHOPS.some(d => d.id === s.id)) merged.push(s);
    });
    return merged;
  },

  saveCustomShop(shop) {
    const raw = localStorage.getItem(this.KEYS.CUSTOM_SHOPS);
    const custom = raw ? JSON.parse(raw) : [];
    const idx = custom.findIndex(s => s.id === shop.id);
    if (idx >= 0) custom[idx] = shop;
    else custom.push(shop);
    localStorage.setItem(this.KEYS.CUSTOM_SHOPS, JSON.stringify(custom));
  },

  deleteCustomShop(shopId) {
    const raw = localStorage.getItem(this.KEYS.CUSTOM_SHOPS);
    const custom = raw ? JSON.parse(raw) : [];
    localStorage.setItem(this.KEYS.CUSTOM_SHOPS, JSON.stringify(custom.filter(s => s.id !== shopId)));
  },

  getFavoriteIds() {
    const raw = localStorage.getItem(this.KEYS.FAVORITE_SHOPS);
    return raw ? JSON.parse(raw) : DEFAULT_SHOPS.filter(s => s.favorite).map(s => s.id);
  },

  toggleFavorite(shopId) {
    const favs = new Set(this.getFavoriteIds());
    if (favs.has(shopId)) favs.delete(shopId);
    else favs.add(shopId);
    localStorage.setItem(this.KEYS.FAVORITE_SHOPS, JSON.stringify([...favs]));
  },

  getBankRules() {
    const raw = localStorage.getItem(this.KEYS.CUSTOM_BANK_RULES);
    const custom = raw ? JSON.parse(raw) : {};
    const merged = JSON.parse(JSON.stringify(DEFAULT_BANK_RULES));
    for (const [bankId, bankData] of Object.entries(custom)) {
      if (!merged[bankId]) merged[bankId] = bankData;
      else Object.assign(merged[bankId].categories, bankData.categories);
    }
    return merged;
  },

  saveBankCategoryRule(bankId, categoryName, mccArray) {
    const raw = localStorage.getItem(this.KEYS.CUSTOM_BANK_RULES);
    const custom = raw ? JSON.parse(raw) : {};
    if (!custom[bankId]) {
      const base = DEFAULT_BANK_RULES[bankId] || { name: bankId, color: '#333', textColor: '#FFF', categories: {} };
      custom[bankId] = { name: base.name, color: base.color, textColor: base.textColor, categories: {} };
    }
    custom[bankId].categories[categoryName] = mccArray;
    localStorage.setItem(this.KEYS.CUSTOM_BANK_RULES, JSON.stringify(custom));
  },

  addCustomBank(name) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return 'tbank';
    const bankId = 'custom_' + Date.now().toString(36);
    const raw = localStorage.getItem(this.KEYS.CUSTOM_BANK_RULES);
    const custom = raw ? JSON.parse(raw) : {};
    custom[bankId] = {
      name: cleanName,
      color: '#4F46E5',
      textColor: '#FFFFFF',
      categories: { 'Все покупки': [] }
    };
    localStorage.setItem(this.KEYS.CUSTOM_BANK_RULES, JSON.stringify(custom));
    return bankId;
  },

  
  getApiSettings() {
    const raw = localStorage.getItem(this.KEYS.API_SETTINGS);
    return raw ? JSON.parse(raw) : { endpoint: '', apiKey: '', model: 'gpt-4o-mini' };
  },

  saveApiSettings(settings) {
    localStorage.setItem(this.KEYS.API_SETTINGS, JSON.stringify(settings));
  }
};
