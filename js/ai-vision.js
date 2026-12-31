// js/ai-vision.js
const AIVision = {
  GIGACHAT_PROXY_URL: 'https://' + 'functions.yandexcloud.net/d4eplorss3n84187u11j',

  async analyzeScreenshot(file, mode) {
    let gigaError = '';
    if (navigator.onLine) {
      try {
        const base64 = await this.fileToBase64(file);
        const response = await fetch(this.GIGACHAT_PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: file.type || 'image/jpeg',
            mode: mode
          })
        });

        const rawText = await response.text();
        console.log('Ответ GigaChat:', response.status, rawText);

        if (response.ok) {
          const data = JSON.parse(rawText);
          if (data && Array.isArray(data.items) && data.items.length > 0) {
            return {
              bankId: data.bankId || 'tbank',
              items: data.items.map(i => ({
                category: String(i.category).trim(),
                percent: Number(i.percent) || 1
              }))
            };
          }
        } else {
          gigaError = ` (GigaChat ${response.status}: ${rawText})`;
        }
      } catch (e) {
        console.warn('GigaChat ошибка:', e);
        gigaError = ` (${e.message})`;
      }
    }

    // Резервный офлайн-режим: локальный OCR прямо в браузере
    try {
      return await this.fallbackLocalOCR(file);
    } catch (ocrErr) {
      throw new Error(ocrErr.message + gigaError);
    }
  },

   fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 1024;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8).split(',')[1]);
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

    const worker = await Tesseract.createWorker('rus');
    const ret = await worker.recognize(file);
    await worker.terminate();

    return this.parseRawOcrText(ret.data.text || '');
  },

    parseRawOcrText(text) {
    const lower = text.toLowerCase();
    let bankId = 'tbank';
    if (lower.includes('альфа') || lower.includes('alfa')) bankId = 'alfa';
    else if (lower.includes('сбер') || lower.includes('спасибо')) bankId = 'sber';
    else if (lower.includes('озон') || lower.includes('ozon')) bankId = 'ozon';
    else if (lower.includes('яндекс') || lower.includes('пэй')) bankId = 'yandex';
    else if (lower.includes('втб')) bankId = 'vtb';

    const items = [];
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // 1. В одной строке: "Супермаркеты 5%" или "5% Супермаркеты"
      let m = line.match(/^([А-Яа-яЁёA-Za-z\s\-]{3,35})\s+(\d{1,2}(?:[.,]\d)?)\s*%/) ||
              line.match(/(\d{1,2}(?:[.,]\d)?)\s*%\s+([А-Яа-яЁёA-Za-z\s\-]{3,35})/);
      if (m) {
        const isNumFirst = /^\d/.test(m[1]);
        items.push({
          category: (isNumFirst ? m[2] : m[1]).trim(),
          percent: parseFloat((isNumFirst ? m[1] : m[2]).replace(',', '.'))
        });
        continue;
      }
      // 2. Процент на отдельной строке ("7%"), а категория на следующей ("Продукты")
      const pctOnly = line.match(/^(\d{1,2}(?:[.,]\d)?)\s*%$/);
      if (pctOnly && lines[i + 1]) {
        const nextLine = lines[i + 1].replace(/[^А-Яа-яЁёA-Za-z\s\-]/g, '').trim();
        if (nextLine.length >= 3 && nextLine.length <= 35) {
          items.push({ category: nextLine, percent: parseFloat(pctOnly[1].replace(',', '.')) });
          i++;
        }
      }
    }

    if (items.length === 0) {
      throw new Error('Не удалось прочитать категории со скриншота.');
    }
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
