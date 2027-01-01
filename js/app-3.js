// js/app-3.js — ЧАСТЬ 1 из 2
Object.assign(App, {
  editingShopId: null,

  getShopFormFields() {
    const form = document.querySelector('#tab-shops form');
    if (!form) return {};
    const inputs = Array.from(form.querySelectorAll('input')).filter(
      el => el.type !== 'file' && el.id !== 'shop-category-custom'
    );
    return {
      form,
      nameInp: inputs[0] || null,
      mccInp: inputs[1] || null,
      aliasesInp: inputs[2] || null
    };
  },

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
    const { form, nameInp, mccInp } = this.getShopFormFields();
    if (!form) return;

    // Перехватываем отправку формы, чтобы страница не перезагружалась
    form.onsubmit = (e) => this.handleSaveShop(e);

    // Привязываем живой поиск ко всем полям поиска внутри вкладки «Магазины»
    document.querySelectorAll('#tab-shops input').forEach(inp => {
      if (!form.contains(inp) && inp.type !== 'file') {
        inp.id = 'shops-search-live';
        inp.oninput = () => this.renderShopsTab();
      }
    });

    if (!document.getElementById('shops-receipt-import-bar')) {
      const bar = document.createElement('div');
      bar.id = 'shops-receipt-import-bar';
      bar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;';
      bar.innerHTML = [
        `<span style="font-size:13px; font-weight:700; color:#334155;">Новый магазин или импорт</span>`,
        `<label style="display:inline-flex; align-items:center; gap:4px; background:#eff6ff; color:#2563eb; border:1px solid #bfdbfe; padding:6px 10px; border-radius:10px; font-size:12px; font-weight:700; cursor:pointer;">`,
        `📸 Из выписки`,
        `<input type="file" accept="image/*" multiple class="hidden" onchange="App.handleReceiptShopsUpload(this)" />`,
        `</label>`
      ].join('');
      form.parentNode.insertBefore(bar, form);

      const statusDiv = document.createElement('div');
      statusDiv.id = 'shops-ai-status';
      statusDiv.style.cssText = 'font-size:12px; color:#2563eb; font-weight:600; margin-bottom:8px;';
      form.parentNode.insertBefore(statusDiv, form);
    }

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
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) form.insertBefore(catInp, submitBtn);
        else form.appendChild(catInp);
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
    const { nameInp, mccInp, aliasesInp } = this.getShopFormFields();
    const catInp = document.getElementById('shop-category-custom');
    const statusEl = document.getElementById('shops-ai-status');

    const name = nameInp ? nameInp.value.trim() : '';
    if (!name) {
      alert('Сначала введите название магазина, затем нажмите «✨ ИИ»');
      return;
    }

    if (statusEl) statusEl.textContent = `ИИ определяет категорию для «${name}»...`;
    try {
      const res = await AIVision.suggestShopDetails(name);
      if (res.mcc && mccInp) mccInp.value = res.mcc;
      if (res.category && catInp) catInp.value = res.category;
      if (aliasesInp) aliasesInp.value = res.aliases || name.toLowerCase();
      if (statusEl) statusEl.textContent = `Предложено: ${res.category} (МСС ${res.mcc}). Проверьте и нажмите «Сохранить».`;
    } catch (e) {
      if (statusEl) statusEl.textContent = `Не удалось определить автоматически (${e.message}). Выберите из списка.`;
    }
  },
  // === СТЫК: СРАЗУ НИЖЕ ВСТАВИТЬ ЧАСТЬ 2 ===
  // js/app-3.js — ЧАСТЬ 2 из 2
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
    const listEl = document.getElementById('shops-list') || document.getElementById('custom-shops-list') || document.querySelector('#tab-shops .space-y-2, #tab-shops #shops-container');
    if (!listEl) return;

    const searchInp = document.getElementById('shops-search-live') || document.getElementById('shops-search');
    const query = (searchInp ? searchInp.value : '').trim().toLowerCase();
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
        `<button type="button" onclick="App.toggleShopFavorite('${shop.id}')" style="font-size:16px; color:${isFav ? '#F59E0B' : '#CBD5E1'};">★</button>`,
        `<button type="button" onclick="App.editShopDetails('${shop.id}')" class="text-xs bg-slate-100 px-2 py-1 rounded-lg font-bold text-slate-600">✎ Изм.</button>`,
        `<button type="button" onclick="App.deleteShopItem('${shop.id}')" class="text-red-500 font-bold px-2">✕</button>`,
        `</div></div>`
      ].join('');
    }).join('');
  },

  handleSaveShop(e) {
    if (e) e.preventDefault();
    const { form, nameInp, mccInp, aliasesInp } = this.getShopFormFields();
    const name = nameInp ? nameInp.value.trim() : '';
    const rawMcc = mccInp ? mccInp.value.trim() : '';
    const mcc = (rawMcc.match(/\d{4}/) || [''])[0];
    const customCat = (document.getElementById('shop-category-custom')?.value || '').trim();
    const aliasesRaw = aliasesInp ? aliasesInp.value : '';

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
    if (form) form.reset();
    const catInp = document.getElementById('shop-category-custom');
    if (catInp) catInp.value = '';
    const statusEl = document.getElementById('shops-ai-status');
    if (statusEl) statusEl.textContent = `Магазин «${name}» сохранён в базу!`;
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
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
    const { form, nameInp, mccInp, aliasesInp } = this.getShopFormFields();
    if (nameInp) nameInp.value = shop.name;
    if (mccInp) mccInp.value = shop.mcc;
    const catInp = document.getElementById('shop-category-custom');
    if (catInp) catInp.value = shop.category || Matcher.guessCategoryName(shop.mcc);
    if (aliasesInp) aliasesInp.value = (shop.aliases || []).join(', ');

    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
    if (submitBtn) submitBtn.textContent = 'Сохранить изменения';
    if (form) form.scrollIntoView({ behavior: 'smooth' });
  },

  deleteShopItem(shopId) {
    if (!confirm('Удалить этот магазин из списка?')) return;
    Storage.deleteCustomShop(shopId);
    this.renderShopsTab();
    this.renderCashierTab();
  },

  renderRulesTab() {
    const bankSelect = document.getElementById('rules-bank-select') || document.querySelector('#tab-rules select');
    const rules = Storage.getBankRules();
    if (bankSelect && bankSelect.options.length === 0) {
      bankSelect.innerHTML = Object.entries(rules).map(([id, b]) => `<option value="${id}">${b.name}</option>`).join('');
      bankSelect.onchange = () => this.renderRulesTab();
    }
    const bankId = bankSelect ? bankSelect.value : 'tbank';
    const bank = rules[bankId];
    const listEl = document.getElementById('bank-rules-list') || document.querySelector('#tab-rules .space-y-2');
    if (!bank || !listEl) return;

    listEl.innerHTML = Object.entries(bank.categories).map(([cat, mccs]) => [
      `<div class="bg-white p-3 rounded-xl border border-slate-200">`,
      `<div class="font-bold text-slate-800 text-sm mb-1">${cat}</div>`,
      `<div class="flex flex-wrap gap-1">`,
      mccs.map(code => `<span class="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">${code}</span>`).join(''),
      `</div></div>`
    ].join('')).join('');
  },

  async handleImportBankRules() {
    const bankSelect = document.getElementById('rules-bank-select') || document.querySelector('#tab-rules select');
    const bankId = bankSelect ? bankSelect.value : 'tbank';
    const rawText = (document.getElementById('rules-import-text') || document.querySelector('#tab-rules textarea'))?.value.trim();
    if (!rawText) return;

    const parsed = await AIVision.parseBankRulesText(bankId, rawText);
    const entries = Object.entries(parsed);
    if (entries.length === 0) {
      alert('Не удалось найти МСС-коды в тексте.');
      return;
    }

    entries.forEach(([catName, mccs]) => Storage.saveBankCategoryRule(bankId, catName, mccs));
    const ta = document.getElementById('rules-import-text') || document.querySelector('#tab-rules textarea');
    if (ta) ta.value = '';
    alert(`Обновлено категорий для банка: ${entries.length}`);
    this.renderRulesTab();
    this.renderCashierTab();
  }
});
