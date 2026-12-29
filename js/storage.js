// js/storage.js
const Storage = {
  KEYS: {
    BANK_RULES: 'cb_bank_rules_v1',
    SHOPS: 'cb_shops_v1',
    ACTIVE_CATEGORIES: 'cb_active_cats_v1',
    API_SETTINGS: 'cb_api_settings_v1'
  },

  init() {
    if (!localStorage.getItem(this.KEYS.BANK_RULES)) {
      localStorage.setItem(this.KEYS.BANK_RULES, JSON.stringify(DEFAULT_BANK_RULES));
    }
    if (!localStorage.getItem(this.KEYS.SHOPS)) {
      localStorage.setItem(this.KEYS.SHOPS, JSON.stringify(DEFAULT_SHOPS));
    }
    if (!localStorage.getItem(this.KEYS.ACTIVE_CATEGORIES)) {
      // Пример стартовых данных, чтобы приложение сразу работало при открытии
      const initialActive = [
        { bankId: 'tbank', category: 'Супермаркеты', percent: 5, exhausted: false },
        { bankId: 'tbank', category: 'Фастфуд', percent: 7, exhausted: false },
        { bankId: 'alfa', category: 'Кафе и рестораны', percent: 5, exhausted: false },
        { bankId: 'alfa', category: 'АЗС', percent: 7, exhausted: false },
        { bankId: 'sber', category: 'Аптеки', percent: 5, exhausted: false }
      ];
      localStorage.setItem(this.KEYS.ACTIVE_CATEGORIES, JSON.stringify(initialActive));
    }
  },

  // --- Правила банков (МСС -> Категория) ---
  getBankRules() {
    return JSON.parse(localStorage.getItem(this.KEYS.BANK_RULES) || '{}');
  },

  saveBankRules(rules) {
    localStorage.setItem(this.KEYS.BANK_RULES, JSON.stringify(rules));
  },

  updateBankCategoryMcc(bankId, categoryName, mccArray) {
    const rules = this.getBankRules();
    if (!rules[bankId]) return;
    rules[bankId].categories[categoryName] = mccArray.map(m => m.trim()).filter(Boolean);
    this.saveBankRules(rules);
  },

  addCustomBank(id, name, color, textColor = '#FFFFFF') {
    const rules = this.getBankRules();
    rules[id] = { id, name, color, textColor, categories: {} };
    this.saveBankRules(rules);
  },

  // --- Магазины ---
  getShops() {
    return JSON.parse(localStorage.getItem(this.KEYS.SHOPS) || '[]');
  },

  saveShops(shops) {
    localStorage.setItem(this.KEYS.SHOPS, JSON.stringify(shops));
  },

  upsertShop(shopObj) {
    const shops = this.getShops();
    const idx = shops.findIndex(s => s.id === shopObj.id);
    if (idx >= 0) {
      shops[idx] = { ...shops[idx], ...shopObj };
    } else {
      shops.unshift({
        id: 'shop_' + Date.now(),
        aliases: [],
        favorite: true,
        ...shopObj
      });
    }
    this.saveShops(shops);
    return shops;
  },

  deleteShop(id) {
    const shops = this.getShops().filter(s => s.id !== id);
    this.saveShops(shops);
  },

  // --- Выбранные категории на месяц ---
  getActiveCategories() {
    return JSON.parse(localStorage.getItem(this.KEYS.ACTIVE_CATEGORIES) || '[]');
  },

  saveActiveCategories(list) {
    localStorage.setItem(this.KEYS.ACTIVE_CATEGORIES, JSON.stringify(list));
  },

  addActiveCategory(bankId, category, percent) {
    const list = this.getActiveCategories();
    const existingIdx = list.findIndex(item => item.bankId === bankId && item.category === category);
    if (existingIdx >= 0) {
      list[existingIdx].percent = Number(percent);
      list[existingIdx].exhausted = false;
    } else {
      list.push({ bankId, category, percent: Number(percent), exhausted: false });
    }
    this.saveActiveCategories(list);
  },

  removeActiveCategory(bankId, category) {
    const list = this.getActiveCategories().filter(
      item => !(item.bankId === bankId && item.category === category)
    );
    this.saveActiveCategories(list);
  },

  toggleExhausted(bankId, category) {
    const list = this.getActiveCategories().map(item => {
      if (item.bankId === bankId && item.category === category) {
        return { ...item, exhausted: !item.exhausted };
      }
      return item;
    });
    this.saveActiveCategories(list);
  },

  // --- Настройки ИИ ---
  getApiSettings() {
    return JSON.parse(localStorage.getItem(this.KEYS.API_SETTINGS) || '{"provider":"openai_compat","endpoint":"","apiKey":"","model":""}');
  },

  saveApiSettings(settings) {
    localStorage.setItem(this.KEYS.API_SETTINGS, JSON.stringify(settings));
  }
};
