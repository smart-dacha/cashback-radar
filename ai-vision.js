// js/ai-vision.js
const AIVision = {
  // Конвертация загруженного файла в Base64
  fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  // Универсальный запрос к OpenAI-совместимому Vision API (OpenRouter, VseGPT, Yandex/GigaChat прокси и др.)
  async analyzeScreenshot(file, mode = 'active') {
    const settings = Storage.getApiSettings();
    if (!settings.apiKey || !settings.endpoint) {
      throw new Error('Не настроен API-ключ или Endpoint в разделе Настройки');
    }

    const base64Image = await this.fileToBase64(file);

    const promptText = mode === 'active'
      ? `Ты финансовый парсер. На скриншоте экран приложения российского банка с категориями кэшбэка.
Верни ТОЛЬКО валидный JSON без markdown-обертки:
{
  "bankId": "tbank | alfa | sber | ozon | yandex | vtb",
  "items": [
    {"category": "Название категории", "percent": 5}
  ]
}`
      : `Ты финансовый парсер. На скриншоте экран ВЫБОРА категорий кэшбэка в начале месяца (предложенные варианты).
Распознай банк и ВСЕ предложенные категории с процентами. Верни ТОЛЬКО валидный JSON без markdown-обертки:
{
  "bankId": "tbank | alfa | sber | ozon | yandex | vtb",
  "items": [
    {"category": "Название категории", "percent": 5}
  ]
}`;

    const response = await fetch(settings.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: promptText },
              { type: 'image_url', image_url: { url: base64Image } }
            ]
          }
        ],
        temperature: 0.1
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Ошибка API (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawContent = data.choices[0].message.content.trim();
    const cleanJson = rawContent.replace(/^```json/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleanJson);
  },

  // Парсинг текстовых правил МСС-кодов банка (например, скопированных из PDF тарифов)
  async parseBankRulesText(bankId, rawText) {
    const settings = Storage.getApiSettings();
    if (!settings.apiKey || !settings.endpoint) {
      // Фолбэк без нейросети: простой регулярный парсер если пользователь вставил текст вида "Развлечения: 7832, 7922"
      return this.fallbackRegexRulesParser(rawText);
    }

    const prompt = `Извлеки из текста правила соответствия категорий кэшбэка и 4-значных МСС-кодов для банка.
Верни ТОЛЬКО валидный JSON формата:
{
  "Название категории 1": ["5411", "5499"],
  "Название категории 2": ["5814"]
}
Текст правил:
${rawText}`;

    const response = await fetch(settings.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1
      })
    });

    if (!response.ok) throw new Error('Ошибка распознавания правил');
    const data = await response.json();
    const rawContent = data.choices[0].message.content.trim();
    const cleanJson = rawContent.replace(/^```json/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleanJson);
  },

  // Локальный парсер без ИИ (работает офлайн и бесплатно)
  fallbackRegexRulesParser(text) {
    const result = {};
    const lines = text.split('\n');
    lines.forEach(line => {
      const mccs = line.match(/\b\d{4}\b/g);
      if (mccs && mccs.length > 0) {
        const catName = line.split(/[:—–-]/)[0].replace(/\b\d{4}\b/g, '').trim();
        if (catName.length > 2) {
          result[catName] = [...new Set(mccs)];
        }
      }
    });
    return result;
  }
};
