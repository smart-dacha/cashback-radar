// js/app-3.js — ЧАСТЬ 1
Object.assign(App, {
  editingShopId: null,

  getKnownMccOptions() {
    const rules = Storage.getBankRules();
    const map = new Map();
    Object.values(rules).forEach(bank => {
      Object.entries(bank.categories || {}).forEach(([catName, codes]) => {
        const cleanCat = catName.replace(/^\d+(?:[.,]\d+)?\s*%\s*/, '').trim();
        (codes || []).forEach(mcc => {
          if (!map.has(mcc)) map.set(mcc, cleanCat);
        });
      });
    });
    Storage.getAllShops().forEach(s => {
      if (s.mcc && !map.has(s.mcc)) {
        map.set(s.mcc, s.category || Matcher.guessCategoryName(s.mcc));
      }
    });
    return [...map.entries()]
      .map(([mcc, category]) => ({ mcc, category }))
      .sort((a, b) => a.category.localeCompare(b.category));
  },

  ensureShopFormEnhancements() {
    const form = document.querySelector('#tab-shops form');
    if (!form) return;

    const card = form.closest('.card');
    if (card && !document.getElementById('shops-receipt-import-bar')) {
      const titleEl = card.querySelector('h2, .font-bold');
      if (titleEl) {
        const bar = document.createElement('div');
        bar.id = 'shops-receipt-import-bar';
        bar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;';
        titleEl.parentNode.insertBefore(bar, titleEl);
        bar.appendChild(titleEl);
        titleEl.style.margin = '0';

        const btnWrap = document.createElement('div');
        btnWrap.innerHTML = [
          `<label style="display:inline-flex; align-items:center; gap:4px; background:#eff6ff; color:#2563eb; border:1px solid #bfdbfe; padding:6px 10px; border-radius:10px; font-size:12px; font-weight:700; cursor:pointer;">`,
          `📸 Из выписки`,
          `<input type="file" accept="image/*" multiple class="hidden" onchange="App.handleReceiptShopsUpload(this)" />`,
          `</label>`
        ].join('');
        bar.appendChild(btnWrap);

        const statusDiv = document.createElement('div');
        statusDiv.id = 'shops-ai-status';
        statusDiv.style.cssText = 'font-size:12px; color:#2563eb; font-weight:600; margin-bottom:8px;';
        form.parentNode.insertBefore(statusDiv, form);

      }
    }

    const nameInp = document.getElementById('shop-name');
    if (nameInp && !document.getElementById('btn-ai-shop-suggest')) {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex; gap:6px; align-items:center; width:100%;';
      nameInp.parentNode.insertBefore(wrap, nameInp);
      wrap.appendChild(nameInp);
      nameInp.style.flex = '1';

      const aiBtn = document.createElement('button');
      aiBtn.id = 'btn-ai-shop-suggest';
      aiBtn.type = 'button';
      aiBtn.textContent = '✨ ИИ';
      aiBtn.title = 'Определить категорию и МСС по названию';
      aiBtn.style.cssText = 'background:#f5f3ff !important; color:#7c3aed !important; border:1px solid #ddd6fe !important; padding:8px 10px; border-radius:10px; font-size:12px; font-weight:800; white-space:nowrap;';
      aiBtn.onclick = () => this.suggestShopByAI();
      wrap.appendChild(aiBtn);
    }

    const mccInp = document.getElementById('shop-mcc');
    if (mccInp) {
      let dl = document.getElementById('shops-mcc-datalist');
      if (!dl) {
        dl = document.createElement('datalist');
        dl.id = 'shops-mcc-datalist';
        document.body.appendChild(dl);
      }
      const opts = this.getKnownMccOptions();
      dl.innerHTML = opts.map(o => `<option value="${o.mcc} — ${o.category}">`).join('');
      mccInp.setAttribute('list', 'shops-mcc-datalist');
      mccInp.placeholder = 'Категория или МСС (5411)';

      let catInp = document.getElementById('shop-category-custom');
      if (!catInp) {
        catInp = document.createElement('input');
        catInp.id = 'shop-category-custom';
        catInp.type = 'text';
        catInp.placeholder = 'Название категории (авто или вручную)';
        catInp.style.cssText = 'width:100%; margin-top:6px; padding:8px 10px; border:1px solid #cbd5e1; border-radius:10px; font-size:13px;';
        mccInp.parentNode.appendChild(catInp);
      }

      mccInp.oninput = () => {
        const val = mccInp.value.trim();
        const match = val.match(/^(\d{4})\s*[—\-]\s*(.+)$/);
        if (match) {
          mccInp.value = match[1];
          catInp.value = match[2].trim();
        } else if (/^\d{4}$/.test(val) && !catInp.value) {
          catInp.value = Matcher.guessCategoryName(val);
        }
      };
    }
  },

  async suggestShopByAI() {
    const nameInp = document.getElementById('shop-name');
    const mccInp = document.getElementById('shop-mcc');
    const catInp = document.getElementById('shop-category-custom');
    const aliasesInp = document.getElementById('shop-aliases');
    const statusEl = document.getElementById('shops-ai-status');

    const name = nameInp?.value.trim();
    if (!name) {
      alert('Сначала введите название магазина, затем нажмите «✨ ИИ»');
      return;
    }

    if (statusEl) statusEl.textContent = `ИИ определяет категорию для «${name}»...`;
    try {
      const res = await AIVision.suggestShopDetails(name);
      if (res.mcc && mccInp) mccInp.value = res.mcc;
      if (res.category && catInp) catInp.value = res.category;
      if (res.aliases && aliasesInp && !aliasesInp.value.trim()) aliasesInp.value = res.aliases;
      if (statusEl) statusEl.textContent = `Предложено: ${res.category} (МСС ${res.mcc}). Проверьте и нажмите «Сохранить».`;
    } catch (e) {
      if (statusEl) statusEl.textContent = `Не удалось определить автоматически (${e.message}). Выберите из списка.`;
    }
  },
  // === СТЫК: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2 ===
  // js/app-3.js — ЧАСТЬ 2
  async handleReceiptShopsUpload(inputEl) {
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;
    const statusEl = document.getElementById('shops-ai-status');
    let addedCount = 0;

    for (let i = 0; i < files.length; i++) {
      if (statusEl) statusEl.textContent = `Читаем выписку ${i + 1} из ${files.length}...`;
      try {
        const foundShops = await AIVision.analyzeReceiptsScreenshot(files[i]);
        const existing = Storage.getAllShops();
        foundShops.forEach(s => {
          const cleanName = String(s.name || '').trim();
          const cleanMcc = String(s.mcc || '').replace(/\D/g, '').slice(0, 4);
          if (cleanName && cleanMcc.length === 4) {
            const exists = existing.some(e => e.name.toLowerCase() === cleanName.toLowerCase());
            if (!exists) {
              Storage.saveCustomShop({
                id: 'rec_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                name: cleanName,
                mcc: cleanMcc,
                category: String(s.category || Matcher.guessCategoryName(cleanMcc)).trim(),
                aliases: [cleanName.toLowerCase()],
                favorite: false
              });
              addedCount++;
            }
          }
        });
      } catch (err) {
        console.warn('Ошибка чтения выписки:', err);
      }
    }

    if (statusEl) {
      statusEl.textContent = addedCount > 0
        ? `Готово! Добавлено новых магазинов из выписки: ${addedCount}`
        : 'Новых магазинов не найдено (или они уже есть в базе).';
    }
    inputEl.value = '';
    this.renderShopsTab();
    this.renderCashierTab();
  },

  renderShopsTab() {
    this.ensureShopFormEnhancements();
    const listEl = document.getElementById('shops-list');
    const query = (document.getElementById('shops-search')?.value || '').trim().toLowerCase();
    const favIds = new Set(Storage.getFavoriteIds());

    let shops = Storage.getAllShops();
    if (query) {
      shops = shops.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.mcc.includes(query) ||
        (s.category || '').toLowerCase().includes(query) ||
        (s.aliases && s.aliases.some(a => a.toLowerCase().includes(query)))
      );
    }

    listEl.innerHTML = shops.map(shop => {
      const isFav = favIds.has(shop.id);
      const catLabel = shop.category || Matcher.guessCategoryName(shop.mcc);
      return [
        `<div class="bg-white p-3 rounded-xl border border-slate-200 flex justify-between items-center">`,
        `<div>`,
        `<div class="font-bold text-slate-800">${shop.name}</div>`,
        `<div class="text-xs text-slate-500">${catLabel} (МСС <b>${shop.mcc}</b>)</div>`,
        `</div>`,
        `<div class="flex items-center gap-2">`,
        `<button onclick="App.toggleShopFavorite('${shop.id}')" style="font-size:16px; color:${isFav ? '#F59E0B' : '#CBD5E1'};">★</button>`,
        `<button onclick="App.editShopDetails('${shop.id}')" class="text-xs bg-slate-100 px-2 py-1 rounded-lg font-bold text-slate-600">✎ Изм.</button>`,
        `<button onclick="App.deleteShopItem('${shop.id}')" class="text-red-500 font-bold px-2">✕</button>`,
        `</div></div>`
      ].join('');
    }).join('');
  },

  handleSaveShop(e) {
    e.preventDefault();
    const name = document.getElementById('shop-name').value.trim();
    const rawMcc = document.getElementById('shop-mcc').value.trim();
    const mcc = (rawMcc.match(/\d{4}/) || [''])[0];
    const customCat = (document.getElementById('shop-category-custom')?.value || '').trim();
    const aliasesRaw = document.getElementById('shop-aliases').value;

    if (!name || mcc.length !== 4) {
      alert('Укажите название магазина и 4-значный МСС-код (выберите из списка или впишите вручную)');
      return;
    }

    const aliases = aliasesRaw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (!aliases.includes(name.toLowerCase())) aliases.unshift(name.toLowerCase());

    Storage.saveCustomShop({
      id: this.editingShopId || ('shop_' + Date.now().toString(36)),
      name,
      mcc,
      category: customCat || Matcher.guessCategoryName(mcc),
      aliases,
      favorite: true
    });

    this.editingShopId = null;
    e.target.reset();
    if (document.getElementById('shop-category-custom')) document.getElementById('shop-category-custom').value = '';
    const submitBtn = e.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Сохранить магазин';

    this.renderShopsTab();
    this.renderCashierTab();
  },

  toggleShopFavorite(shopId) {
    Storage.toggleFavorite(shopId);
    this.renderShopsTab();
    this.renderCashierTab();
  },

  editShopDetails(shopId) {
    const shop = Storage.getAllShops().find(s => s.id === shopId);
    if (!shop) return;

    this.editingShopId = shop.id;
    document.getElementById('shop-name').value = shop.name;
    document.getElementById('shop-mcc').value = shop.mcc;
    if (document.getElementById('shop-category-custom')) {
      document.getElementById('shop-category-custom').value = shop.category || Matcher.guessCategoryName(shop.mcc);
    }
    document.getElementById('shop-aliases').value = (shop.aliases || []).join(', ');

    const form = document.querySelector('#tab-shops form');
    const submitBtn = form?.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Сохранить изменения';
    form?.scrollIntoView({ behavior: 'smooth' });
  },

  deleteShopItem(shopId) {
    if (!confirm('Удалить этот магазин из списка?')) return;
    Storage.deleteCustomShop(shopId);
    this.renderShopsTab();
    this.renderCashierTab();
  },

  renderRulesTab() {
    const bankId = document.getElementById('rules-bank-select').value;
    const rules = Storage.getBankRules();
    const bank = rules[bankId];
    const listEl = document.getElementById('bank-rules-list');

    if (!bank) return;

    listEl.innerHTML = Object.entries(bank.categories).map(([cat, mccs]) => [
      `<div class="bg-white p-3 rounded-xl border border-slate-200">`,
      `<div class="font-bold text-slate-800 text-sm mb-1">${cat}</div>`,
      `<div class="flex flex-wrap gap-1">`,
      mccs.map(code => `<span class="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">${code}</span>`).join(''),
      `</div></div>`
    ].join('')).join('');
  },

  async handleImportBankRules() {
    const bankId = document.getElementById('rules-bank-select').value;
    const rawText = document.getElementById('rules-import-text').value.trim();
    if (!rawText) return;

    const parsed = await AIVision.parseBankRulesText(bankId, rawText);
    const entries = Object.entries(parsed);
    if (entries.length === 0) {
      alert('Не удалось найти МСС-коды в тексте. Укажите строки вида: Категория: 5411, 5499');
      return;
    }

    entries.forEach(([catName, mccs]) => {
      Storage.saveBankCategoryRule(bankId, catName, mccs);
    });

    document.getElementById('rules-import-text').value = '';
    alert(`Обновлено категорий для банка: ${entries.length}`);
    this.renderRulesTab();
    this.renderCashierTab();
  }
});
