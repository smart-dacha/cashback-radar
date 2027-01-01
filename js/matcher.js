// js/matcher.js
const Matcher = {
  // Поиск лучших карт под запрос (название магазина или 4-значный МСС)
  findBestCards(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return { shop: null, matches: [] };

    const shops = Storage.getAllShops();
    const rules = Storage.getBankRules();
    const activeCats = Storage.getActiveCategories();

    let matchedShop = null;
    let targetMcc = null;

    // 1. Если введены 4 цифры — это прямой МСС-код
    if (/^\d{4}$/.test(q)) {
      targetMcc = q;
      matchedShop = shops.find(s => s.mcc === q) || {
        id: 'mcc_' + q,
        name: `МСС ${q}`,
        mcc: q,
        aliases: []
      };
    } else {
      // 2. Ищем по названию или синонимам магазина
      matchedShop = shops.find(s =>
        s.name.toLowerCase().includes(q) ||
        (s.aliases && s.aliases.some(a => a.toLowerCase().includes(q)))
      );
      if (matchedShop) {
        targetMcc = matchedShop.mcc;
      }
    }

    if (!targetMcc) {
      return { shop: null, matches: [] };
    }

    // 3. Проверяем по индивидуальным правилам КАЖДОГО банка + базовые категории "Все покупки"
    const matches = [];

    activeCats.forEach(active => {
      const bank = rules[active.bankId];
      if (!bank) return;

      const bankMccList = bank.categories[active.category] || [];
      const isAllPurchases = active.category.toLowerCase().includes('все покупки');

      if (bankMccList.includes(targetMcc) || isAllPurchases) {
        matches.push({
          bankId: active.bankId,
          bankName: bank.name,
          color: bank.color,
          textColor: bank.textColor,
          category: active.category,
          percent: active.percent,
          limit: active.limit,
          note: active.note || '',
          cardName: active.cardName || '',
          mcc: targetMcc
        });
      }
    });

    // Сортируем от большего процента к меньшему
    matches.sort((a, b) => b.percent - a.percent);

    return { shop: matchedShop, matches };
  },

  // Оптимизатор выбора в начале месяца (учитывает индивидуальный лимит слотов на каждый банк и исключает пересечения МСС)
  optimizeMonthSelection(offers, defaultLimitPerBank = 4, bankLimitsMap = {}) {
    const rules = Storage.getBankRules();
    const enriched = offers.map(off => {
      const bank = rules[off.bankId];
      const mccs = (bank && bank.categories[off.category]) ? bank.categories[off.category] : [];
      return { ...off, mccs };
    });

    // Сортируем предложения от максимального процента к меньшему
    enriched.sort((a, b) => b.percent - a.percent);

    const selected = [];
    const bankCounts = {};
    const coveredMccs = new Set();

    for (const item of enriched) {
      const limitForThisBank = bankLimitsMap[item.bankId] || defaultLimitPerBank;
      const count = bankCounts[item.bankId] || 0;
      if (count >= limitForThisBank) continue;

      if (item.mccs.length === 0) {
        selected.push(item);
        bankCounts[item.bankId] = count + 1;
        continue;
      }

      const newMccs = item.mccs.filter(m => !coveredMccs.has(m));
      if (newMccs.length > 0) {
        selected.push(item);
        bankCounts[item.bankId] = count + 1;
        newMccs.forEach(m => coveredMccs.add(m));
      }
    }

    return selected;
  },

  // Определение названия категории по МСС-коду из справочника банков
  guessCategoryName(mcc) {
    const rules = Storage.getBankRules();
    for (const bank of Object.values(rules)) {
      for (const [cat, codes] of Object.entries(bank.categories || {})) {
        if (codes.includes(String(mcc))) return cat;
      }
    }
    return 'Разное';
  }
};
