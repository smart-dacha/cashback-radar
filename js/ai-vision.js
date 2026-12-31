// js/ai-vision.js
const AIVision = {
  GIGACHAT_PROXY_URL: 'https://' + 'functions.yandexcloud.net/d4eplorss3n84187u11j',

  async analyzeScreenshot(file, mode) {
    // 1. Онлайн-режим: прямая отправка сжатого скриншота в GigaChat-2 Vision
    if (navigator.onLine) {
      try {
        const base64 = await this.fileToBase64(file);
        const response = await fetch(this.GIGACHAT_PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: 'image/jpeg',
            mode: mode
          })
        });

        const ans = await response.text();
        console.log('Ответ GigaChat Vision:', response.status, ans);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${ans}`);
        }

        const data = JSON.parse(ans);
        if (data && Array.isArray(data.items) && data.items.length > 0) {
          return {
            bankId: data.bankId || 'tbank',
            items: data.items.map(i => ({
              category: String(i.category).trim(),
              percent: Number(i.percent) || 1
            }))
          };
        }
      } catch (e) {
        console.warn('GigaChat Vision недоступен, переключаюсь на офлайн-OCR:', e.message);
      }
    }

    // 2. Офлайн-режим: усиленный локальный OCR прямо в браузере
    return await this.fallbackLocalOCR(file);
  },

  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 800;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82).split(',')[1]);
      };
      img.onerror = reject;
      img.src = url;
    });
  },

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

    const worker = await Tesseract.createWorker('rus+eng');
    const ret = await worker.recognize(file);
    await worker.terminate();
    const text = ret.data.text || '';

    const lower = text.toLowerCase();
    let bankId = 'tbank';
    if (lower.includes('альфа') || lower.includes('alfa') || lower.includes('выбранные категории на месяц')) bankId = 'alfa';
    else if (lower.includes('сбер') || lower.includes('спасибо')) bankId = 'sber';
    else if (lower.includes('озон') || lower.includes('ozon') || lower.includes('0zon') || lower.includes('кэшбэк рублями на карту')) bankId = 'ozon';
    else if (lower.includes('яндекс') || lower.includes('пэй')) bankId = 'yandex';
    else if (lower.includes('втб')) bankId = 'vtb';

    const cleanNoise = (str) => str
      .replace(/выбрано/gi, '')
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
      if (cat.length >= 3 && cat.length <= 35 && pct >= 2 && pct <= 50 && !seen.has(key)) {
        seen.add(key);
        items.push({ category: cat, percent: pct });
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].replace(/^[^А-Яа-яЁёA-Za-z0-9]+/, '').trim();

      let m = line.match(/^([А-Яа-яЁёA-Za-z\s\-]{3,35})\s+(\d{1,2}(?:[.,]\d)?)\s*%/) ||
              line.match(/(\d{1,2}(?:[.,]\d)?)\s*%\s+([А-Яа-яЁёA-Za-z\s\-]{3,40})/);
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

    if (items.length === 0) throw new Error('Не удалось прочитать категории со скриншота.');
    return { bankId, items };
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
  }
};
