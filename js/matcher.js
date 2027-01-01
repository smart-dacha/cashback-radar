// js/matcher.js — ЧАСТЬ 1 из 2
const Matcher = {
  // Определяет, привязана ли категория только к внутреннему сервису/приложению банка (не для обычной кассы)
  isServiceRestricted(categoryName, note = '') {
    const text = `${categoryName || ''} ${note || ''}`.toLowerCase();
    const markers = [
      'в городе',
      'в втб онлайн',
      'живи с втб',
      'яндекс лавк',
      'яндекс ед',
      'яндекс такс',
      'яндекс заправк',
      'яндекс афиш',
      'деливери',
      'путешествиях',
      'только онлайн',
      'онлайн-покупк',
      'по qr',
      'через qr'
    ];
    return markers.some(m => text.includes(m));
  },

  // Умный поиск МСС-кодов категории с учётом синонимов и правил всех банков
  getCategoryMccs(bank, categoryName) {
    const norm = String(categoryName || '').toLowerCase().replace(/[^а-яёa-z0-9\s]/g, '').trim();
    if (!norm) return [];

    const synonyms = {
      'спортивные товары': 'спорттовары',
      'одежда и обувь': 'одежда',
      'медицинские услуги': 'здоровье',
      'электроника и бытовая техника': 'техника',
      'связь интернет и тв': 'связь и телеком',
      'подарки и творчество': 'развлечения',
      'афиши в городе': 'развлечения',
      'супермаркеты в городе': 'супермаркеты',
      'топливо в городе': 'топливо',
      'искусство': 'развлечения',
      'еда и доставка': 'фастфуд',
      'яндекс лавка': 'супермаркеты',
      'яндекс такси': 'такси',
      'яндекс заправки': 'топливо'
    };
    const mapped = synonyms[norm] || norm;

    const searchInCategories = (catsObj) => {
      if (!catsObj) return null;
      if (catsObj[categoryName]) return catsObj[categoryName];
      for (const [key, codes] of Object.entries(catsObj)) {
        const kNorm = key.toLowerCase().replace(/[^а-яёa-z0-9\s]/g, '').trim();
        if (kNorm === norm || kNorm === mapped || kNorm.includes(mapped) || mapped.includes(kNorm)) {
          return codes;
        }
      }
      return null;
    };

    const direct = searchInCategories(bank?.categories);
    if (direct && direct.length > 0) return direct;

    const allRules = Storage.getBankRules();
    for (const otherBank of Object.values(allRules)) {
      const fallback = searchInCategories(otherBank?.categories);
      if (fallback && fallback.length > 0) return fallback;
    }
    return [];
  },

  // Поиск лучших карт под запрос (название магазина или 4-значный МСС)
  findBestCards(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return { shop: null, matches: [] };

    const shops = Storage.getAllShops();
    const rules = Storage.getBankRules();
    const activeCats = Storage.getActiveCategories();

    let matchedShop = null;
    let targetMcc = null;

    if (/^\d{4}$/.test(q)) {
      targetMcc = q;
      matchedShop = shops.find(s => s.mcc === q) || {
        id: 'mcc_' + q,
        name: `МСС ${q}`,
        mcc: q,
        aliases: []
      };
    } else {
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

    const matches = [];

    activeCats.forEach(active => {
      const bank = rules[active.bankId];
      if (!bank) return;

      const bankMccList = this.getCategoryMccs(bank, active.category);
      const isAllPurchases = active.category.toLowerCase().includes('все покупки');

      if (bankMccList.includes(targetMcc) || isAllPurchases) {
        const isServiceOnly = this.isServiceRestricted(active.category, active.note);
        let noteText = active.note || '';
        if (isServiceOnly && !noteText) {
          noteText = 'Только при заказе внутри сервиса банка (не на обычной кассе)';
        }

        matches.push({
          bankId: active.bankId,
          bankName: bank.name,
          color: bank.color,
          textColor: bank.textColor,
          category: active.category,
          percent: active.percent,
          limit: active.limit,
          note: noteText,
          cardName: active.cardName || '',
          isServiceOnly,
          mcc: targetMcc
        });
      }
    });

    // На кассе обычные карты для терминала всегда выше сервисных; внутри группы — по убыванию процента
    matches.sort((a, b) => {
      if (a.isServiceOnly !== b.isServiceOnly) {
        return a.isServiceOnly ? 1 : -1;
      }
      return b.percent - a.percent;
    });

    return { shop: matchedShop, matches };
  },
  // === СТЫК: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2 ===
  // js/matcher.js — ЧАСТЬ 2 из 2
  evaluateOffersWithExisting(offers, existingActiveCats, defaultLimitPerBank = 4, bankLimitsMap = {}) {
    const rules = Storage.getBankRules();

    // 1. Фиксируем уже выбранные ОФЛАЙН-категории и занятые ими МСС из «Моих карт»
    const fixedMccs = new Map();
    const existingCountByBank = {};

    existingActiveCats.forEach(act => {
      existingCountByBank[act.bankId] = (existingCountByBank[act.bankId] || 0) + 1;

      // Сервисные категории (Яндекс Лавка, ВТБ Онлайн, Город) не перекрывают обычную оплату картой на кассе
      if (this.isServiceRestricted(act.category, act.note)) return;

      const bank = rules[act.bankId] || { name: act.bankId };
      const mccs = this.getCategoryMccs(bank, act.category);
      mccs.forEach(m => {
        const prev = fixedMccs.get(m);
        if (!prev || act.percent > prev.percent || (act.percent === prev.percent && (act.limit || 0) > (prev.limit || 0))) {
          fixedMccs.set(m, {
            bankId: act.bankId,
            bankName: bank.name,
            category: act.category,
            percent: act.percent,
            limit: act.limit || 0
          });
        }
      });
    });

    // 2. Обогащаем невыбранные предложения и сортируем по выгоде
    const enriched = offers.map((off, index) => {
      const bank = rules[off.bankId] || { name: off.bankId };
      const mccs = this.getCategoryMccs(bank, off.category);
      const limitForBank = bankLimitsMap[off.bankId] || defaultLimitPerBank;
      const freeSlots = Math.max(0, limitForBank - (existingCountByBank[off.bankId] || 0));
      const isService = this.isServiceRestricted(off.category, off.note);
      return { ...off, origIndex: index, mccs, freeSlots, isService };
    });

    enriched.sort((a, b) => {
      if (b.percent !== a.percent) return b.percent - a.percent;
      if ((b.limit || 0) !== (a.limit || 0)) return (b.limit || 0) - (a.limit || 0);
      return b.freeSlots - a.freeSlots;
    });

    const pickedOffersMccs = new Map();
    const addedCountByBank = {};
    const evaluated = [];

    for (const item of enriched) {
      const bank = rules[item.bankId] || { name: item.bankId };
      const limitForBank = bankLimitsMap[item.bankId] || defaultLimitPerBank;
      const alreadyUsed = existingCountByBank[item.bankId] || 0;
      const newlyPicked = addedCountByBank[item.bankId] || 0;
      const remainingSlots = Math.max(0, limitForBank - alreadyUsed);

      const sameInBank = existingActiveCats.find(
        act => act.bankId === item.bankId && act.category.toLowerCase() === item.category.toLowerCase()
      );
      if (sameInBank) {
        evaluated.push({
          ...item,
          status: 'already_picked',
          comment: 'Уже выбрано в этом банке'
        });
        continue;
      }

      // Проверяем пересечение МСС с уже выбранными офлайн-категориями (только если текущий вариант тоже офлайн)
      let fixedConflict = null;
      if (!item.isService) {
        for (const m of item.mccs) {
          if (fixedMccs.has(m)) {
            const c = fixedMccs.get(m);
            if (!fixedConflict || c.percent > fixedConflict.percent) fixedConflict = c;
          }
        }
      }

      if (fixedConflict) {
        const isStrictlyBetter = item.percent > fixedConflict.percent ||
          (item.percent === fixedConflict.percent && (item.limit || 0) > (fixedConflict.limit || 0) && fixedConflict.limit > 0);

        if (!isStrictlyBetter) {
          const limNote = (item.percent === fixedConflict.percent && item.limit > 0) ? `, лимит ${item.limit} ₽` : '';
          evaluated.push({
            ...item,
            status: 'duplicate',
            comment: `Повтор с уже выбранным: ${fixedConflict.bankName} (${fixedConflict.category} ${fixedConflict.percent}%${limNote})`
          });
          continue;
        }
      }

      // Проверяем пересечение МСС с более выгодным невыбранным офлайн-вариантом из другого банка
      let offerConflict = null;
      if (!item.isService) {
        for (const m of item.mccs) {
          if (pickedOffersMccs.has(m)) {
            const c = pickedOffersMccs.get(m);
            if (c.bankId !== item.bankId) {
              if (!offerConflict || c.percent > offerConflict.percent) offerConflict = c;
            }
          }
        }
      }

      if (offerConflict) {
        const samePct = offerConflict.percent === item.percent;
        const reason = samePct
          ? `равный процент, но лучше выбрать в ${offerConflict.bankName}`
          : `ниже, чем в ${offerConflict.bankName} (${offerConflict.percent}%)`;
        evaluated.push({
          ...item,
          status: 'duplicate',
          comment: `Повтор среди вариантов с ${offerConflict.bankName} (${offerConflict.category} ${offerConflict.percent}%) — ${reason}`
        });
        continue;
      }

      if (newlyPicked >= remainingSlots) {
        evaluated.push({
          ...item,
          status: 'over_limit',
          comment: remainingSlots === 0
            ? `Лимит слотов банка заполнен (${alreadyUsed} из ${limitForBank})`
            : `Сверх лимита слотов (оставалось: ${remainingSlots})`
        });
        continue;
      }

      addedCountByBank[item.bankId] = newlyPicked + 1;

      if (!item.isService) {
        item.mccs.forEach(m => {
          pickedOffersMccs.set(m, {
            bankId: item.bankId,
            bankName: bank.name,
            category: item.category,
            percent: item.percent,
            limit: item.limit || 0
          });
        });
      }

      const beatenOffers = item.isService ? [] : enriched.filter(other =>
        !other.isService &&
        other.bankId !== item.bankId &&
        other.mccs.some(m => item.mccs.includes(m)) &&
        (item.percent > other.percent || (item.percent === other.percent && (item.limit || 0) > (other.limit || 0)))
      );

      let comment = item.isService ? 'Рекомендовано (внутри сервиса банка)' : 'Рекомендовано';
      if (fixedConflict) {
        comment = `Рекомендовано (выгоднее выбранного в ${fixedConflict.bankName} ${fixedConflict.percent}%)`;
      } else if (beatenOffers.length > 0) {
        const b = beatenOffers[0];
        const bName = (rules[b.bankId] || { name: b.bankId }).name;
        comment = `Рекомендовано (выгоднее, чем в ${bName} ${b.percent}%)`;
      }

      evaluated.push({
        ...item,
        status: 'recommended',
        comment
      });
    }

    return evaluated;
  },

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
