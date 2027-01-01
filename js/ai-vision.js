// js/ai-vision.js — ЧАСТЬ 1 из 2
const AIVision = {
  GIGACHAT_PROXY_URL: 'https://' + 'functions.yandexcloud.net/d4eplorss3n84187u11j',
  lastErrorDetails: '',

  async analyzeScreenshot(file, mode) {
    this.lastErrorDetails = '';
    if (!navigator.onLine) {
      return await this.fallbackLocalOCR(file);
    }

    const base64 = await this.fileToBase64(file);

    for (let attempt = 1; attempt <= 2; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 28000);

      try {
        const response = await fetch(this.GIGACHAT_PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: 'image/jpeg',
            mode: mode
          })
        });

        clearTimeout(timeoutId);
        const ans = await response.text();
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const jsonMatch = ans.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          throw new Error('Ответ ИИ не содержит JSON');
        }

        const data = JSON.parse(jsonMatch[0]);
        if (data && Array.isArray(data.items) && data.items.length > 0) {
          const normalizedBankId = (data.bankId === 'tcs' || !data.bankId) ? 'tbank' : data.bankId;
          return {
            bankId: normalizedBankId,
            cardName: data.cardName || '',
            month: data.month || null,
            remainingSlots: Number(data.remainingSlots ?? data.slotsLimit) || 0,
            items: data.items.map(i => ({
              category: String(i.category).trim(),
              percent: Number(i.percent) || 1,
              selected: i.selected !== false,
              limit: Number(i.limit) || 0,
              note: i.note ? String(i.note).trim() : '',
              cardName: data.cardName ? String(data.cardName).trim() : ''
            }))
          };
        }
        throw new Error('Пустой список категорий');
      } catch (e) {
        clearTimeout(timeoutId);
        this.lastErrorDetails = e.name === 'AbortError' ? 'Таймаут сети (28с)' : e.message;
        if (attempt === 1) {
          await new Promise(r => setTimeout(r, 600));
        }
      }
    }

    throw new Error(`Не удалось распознать (${this.lastErrorDetails})`);
  },

  async fileToBase64(file) {
    const maxW = 800;

    // Быстрый аппаратный путь для Android / современных браузеров
    if (window.createImageBitmap) {
      try {
        const bitmap = await createImageBitmap(file);
        const scale = bitmap.width > maxW ? maxW / bitmap.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        canvas.width = 0;
        canvas.height = 0;
        return dataUrl.split(',')[1];
      } catch (err) {
        console.warn('createImageBitmap fallback:', err);
      }
    }

    // Резервный путь через FileReader
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          canvas.width = 0;
          canvas.height = 0;
          resolve(dataUrl.split(',')[1]);
        };
        img.onerror = () => reject(new Error('Ошибка чтения фото'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('Ошибка файла'));
      reader.readAsDataURL(file);
    });
  },

  prepareContrastImage(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 800;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  },
  // === СТЫК: СРАЗУ НИЖЕ ИДЁТ ЧАСТЬ 2 ===

  // js/ai-vision.js — ЧАСТЬ 2 из 2
  async fallbackLocalOCR(file) {
    if (!window.Tesseract) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://' + 'cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
        s.onload = resolve;
        s.onerror = () => reject(new Error('Нет интернета для офлайн-OCR'));
        document.body.appendChild(s);
      });
    }

    const processedImg = await this.prepareContrastImage(file);
    const worker = await Tesseract.createWorker('rus+eng');
    const ret = await worker.recognize(processedImg);
    await worker.terminate();
    if (processedImg && processedImg.width) {
      processedImg.width = 0;
      processedImg.height = 0;
    }
    const text = ret.data.text || '';

    const lower = text.toLowerCase();
    let bankId = 'tbank';
    if (lower.includes('альфа') || lower.includes('alfa') || lower.includes('выбранные категории')) bankId = 'alfa';
    else if (lower.includes('сбер') || lower.includes('спасибо') || lower.includes('ваши категории в') || lower.includes('выберите 4 категории')) bankId = 'sber';
    else if (lower.includes('озон') || lower.includes('ozon') || lower.includes('0zon')) bankId = 'ozon';
    else if (lower.includes('яндекс') || lower.includes('пэй')) bankId = 'yandex';
    else if (lower.includes('втб') || lower.includes('мультибонус') || lower.includes('кэшбэк в категориях')) bankId = 'vtb';

    let detectedMonth = null;
    const monthsMap = { 'январ': 1, 'феврал': 2, 'март': 3, 'апрел': 4, 'ма': 5, 'июн': 6, 'июл': 7, 'август': 8, 'сентябр': 9, 'октябр': 10, 'ноябр': 11, 'декабр': 12 };
    for (const [stem, mNum] of Object.entries(monthsMap)) {
      if (lower.includes(`на ${stem}`) || lower.includes(`в ${stem}`) || lower.includes(`${stem}ь`) || lower.includes(`${stem}е`)) {
        const now = new Date();
        let year = now.getFullYear();
        if (mNum < now.getMonth() + 1) year += 1;
        detectedMonth = `${year}-${String(mNum).padStart(2, '0')}`;
        break;
      }
    }

    const cleanNoise = (str) => str
      .replace(/перейти|выбрано|готово|подробнее/gi, '')
      .replace(/\s+(м|ам|ум|ом|им|в|и|с)$/i, '')
      .replace(/[^А-Яа-яЁёA-Za-z\s\-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const items = [];
    const seen = new Set();
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

    const addIfValid = (rawCat, rawPct) => {
      const cat = cleanNoise(rawCat);
      const pct = parseFloat(String(rawPct).replace(',', '.'));
      const key = cat.toLowerCase();
      if (cat.length >= 3 && cat.length <= 45 && pct >= 1 && pct <= 50 && !seen.has(key)) {
        seen.add(key);
        items.push({ category: cat, percent: pct, selected: true, limit: 0, note: '', cardName: '' });
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].replace(/^[^А-Яа-яЁёA-Za-z0-9]+/, '').trim();
      let m = line.match(/^([А-Яа-яЁёA-Za-z\s\-]{3,35})\s+(\d{1,2}(?:[.,]\d)?)\s*%/) ||
              line.match(/(\d{1,2}(?:[.,]\d)?)\s*%\s+([А-Яа-яЁёA-Za-z\s\-]{3,45})/);
      if (m) {
        const isNumFirst = /^\d/.test(m[1]);
        addIfValid(isNumFirst ? m[2] : m[1], isNumFirst ? m[1] : m[2]);
        continue;
      }
      const pctOnly = line.match(/^(\d{1,2}(?:[.,]\d)?)\s*%/);
      if (pctOnly && lines[i + 1]) {
        addIfValid(lines[i + 1], pctOnly[1]);
        i++;
      }
    }

    if (items.length === 0) {
      throw new Error(`Не удалось прочитать (${this.lastErrorDetails || 'пустой текст'})`);
    }
    return { bankId, month: detectedMonth, remainingSlots: 0, items };
  },

  async parseBankRulesText(bankId, rawText) {
    const result = {};
    const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const mccs = line.match(/\b\d{4}\b/g);
      if (mccs && mccs.length > 0) {
        const catName = line.replace(/\b\d{4}\b/g, '').replace(/[:\-–,;()]/g, ' ').replace(/\s+/g, ' ').trim();
        if (catName.length >= 2) {
          result[catName] = [...new Set(mccs)];
        }
      }
    }
    return result;
  },

  async getUserCity() {
    if (this._cachedCity) return this._cachedCity;

    try {
      const resp = await fetch('https://' + 'ipwho.is/?lang=ru');
      const data = await resp.json();
      if (data && data.success !== false && data.city) {
        this._cachedCity = data.region ? `${data.city} (${data.region})` : data.city;
        return this._cachedCity;
      }
    } catch (e) {}

    try {
      const resp2 = await fetch('https://' + 'ipapi.co/json/');
      const data2 = await resp2.json();
      if (data2 && data2.city) {
        this._cachedCity = data2.region ? `${data2.city} (${data2.region})` : data2.city;
        return this._cachedCity;
      }
    } catch (e) {}

    return '';
  },

  async suggestShopDetails(shopName) {
    const city = await this.getUserCity();
    const response = await fetch(this.GIGACHAT_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'shop_lookup', shopName, city })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const ans = await response.text();
    const jsonMatch = ans.match(/\{[\s\S]*\}/);
    const data = JSON.parse(jsonMatch ? jsonMatch[0] : ans);
    return {
      mcc: String(data.mcc || '').replace(/\D/g, '').slice(0, 4),
      category: String(data.category || '').trim(),
      aliases: String(data.aliases || '').trim()
    };
  },

  async analyzeReceiptsScreenshot(file) {
    const base64 = await this.fileToBase64(file);
    const response = await fetch(this.GIGACHAT_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'receipts', imageBase64: base64, mimeType: 'image/jpeg' })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const ans = await response.text();
    const jsonMatch = ans.match(/\{[\s\S]*\}/);
    const data = JSON.parse(jsonMatch ? jsonMatch[0] : ans);
    return Array.isArray(data.shops) ? data.shops : [];
  }
};
