// js/matcher.js
const Matcher = {
  // Поиск лучшей карты для конкретного магазина или 4-значного МСС-кода
  findBestCards(query) {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return { shop: null, matches: [] };

    const shops = Storage.getShops();
    const rules = Storage.getBankRules();
    const activeCats = Storage.getActiveCategories().filter(c => !c.exhausted);

    let targetMcc = null;
    let matchedShop = null;

    // 1. Проверяем, не ввел ли пользователь напрямую 4 цифры МСС
    if (/^\d{4}$/.test(cleanQuery)) {
      targetMcc = cleanQuery;
      matchedShop = { name: `МСС-код ${cleanQuery}`, mcc: cleanQuery };
    } else {
      // 2. Ищем по названию магазина и синонимам
      matchedShop = shops.find(s => 
        s.name.toLowerCase().includes(cleanQuery) || 
        (s.aliases && s.aliases.some(a => a.toLowerCase().includes(cleanQuery)))
      );
      if (matchedShop) {
        targetMcc = matchedShop.mcc;
      }
    }

    if (!targetMcc) {
      return { shop: null, matches: [] };
    }

    // 3. Проверяем по индивидуальным правилам КАЖДОГО банка, куда попадает этот МСС
    const matches = [];

    activeCats.forEach(active => {
      const bank = rules[active.bankId];
      if (!bank) return;

      const bankMccList = bank.categories[active.category] || [];
      if (bankMccList.includes(targetMcc)) {
                matches.push({
          bankId: cat.bankId,
          bankName: bank.name,
          color: bank.color,
          textColor: bank.textColor,
          category: cat.category,
          percent: cat.percent,
          limit: cat.limit,
          note: active.note || '',
          cardName: active.cardName || '',
          mcc: shop.mcc
        });
      }
    });

    // Сортируем от большего процента к меньшему
    matches.sort((a, b) => b.percent - a.percent);

    return { shop: matchedShop, matches };
  },

  // Киллер-фича №1: Оптимизатор выбора в начале месяца
  // На вход: массив предложений из банков [{ bankId, category, percent }, ...]
  // limitPerBank: сколько категорий можно выбрать в каждом банке (по умолчанию 4)
  optimizeMonthSelection(offers, limitPerBank = 4) {
    const rules = Storage.getBankRules();
    
    // Обогащаем каждое предложение списком МСС-кодов этого банка
    const enriched = offers.map((offer, idx) => {
      const bank = rules[offer.bankId];
      const mccs = (bank && bank.categories[offer.category]) ? bank.categories[offer.category] : [];
      return { ...offer, id: idx, mccs };
    });

    // Сортируем все предложения по убыванию процента
    enriched.sort((a, b) => b.percent - a.percent);

    const selected = [];
    const bankCounts = {};
    const coveredMccs = new Map(); // mcc -> максимальный уже взятый процент

    for (const item of enriched) {
      const currentCount = bankCounts[item.bankId] || 0;
      if (currentCount >= limitPerBank) continue;

      // Проверяем, дает ли эта категория прирост по сравнению с уже выбранными в других банках
      let givesNewValue = false;
      if (item.mccs.length === 0) {
        // Если МСС не известны (уникальная категория), берем если процент >= 5
        givesNewValue = item.percent >= 5;
      } else {
        for (const mcc of item.mccs) {
          const prevBest = coveredMccs.get(mcc) || 0;
          if (item.percent > prevBest) {
            givesNewValue = true;
            break;
          }
        }
      }

      if (givesNewValue) {
        selected.push(item);
        bankCounts[item.bankId] = currentCount + 1;
        item.mccs.forEach(mcc => {
          const prev = coveredMccs.get(mcc) || 0;
          if (item.percent > prev) coveredMccs.set(mcc, item.percent);
        });
      }
    }

    return selected;
  },guessCategoryName(mcc) {
  const rules = Storage.getBankRules();
  for (const bank of Object.values(rules)) {
    for (const [cat, codes] of Object.entries(bank.categories || {})) {
      if (codes.includes(String(mcc))) return cat;
    }
  }
  return 'Разное';
}
};
