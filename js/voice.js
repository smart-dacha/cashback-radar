// js/voice.js
const Voice = {
  recognition: null,
  isListening: false,

  isSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  },

  start(onResultCallback, onStatusCallback) {
    const setStatus = (msg) => {
      if (onStatusCallback) onStatusCallback(msg);
      const hintEl = document.getElementById('voice-status-text');
      if (hintEl) hintEl.textContent = msg;
    };

    if (!this.isSupported()) {
      setStatus('Голосовой ввод не поддерживается этим браузером');
      alert('Ваш браузер не поддерживает голосовой ввод (используйте Chrome, Яндекс.Браузер или Safari).');
      return;
    }

    if (this.isListening && this.recognition) {
      this.recognition.stop();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRec();
    this.recognition.lang = 'ru-RU';
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      this.isListening = true;
      const btn = App.getVoiceButton ? App.getVoiceButton() : document.getElementById('voice-btn');
      if (btn) btn.style.background = '#ef4444';
      setStatus('Слушаю... Назовите магазин или категорию');
    };

    this.recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const clean = transcript.replace(/[.!?]+$/, '').trim();
      if (clean && onResultCallback) {
        onResultCallback(clean);
      }
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      const btn = App.getVoiceButton ? App.getVoiceButton() : document.getElementById('voice-btn');
      if (btn) btn.style.background = '';
      if (event.error === 'not-allowed') {
        setStatus('Доступ к микрофону запрещён в настройках браузера');
      } else if (event.error === 'no-speech') {
        setStatus('Речь не распознана. Нажмите на микрофон и попробуйте снова');
      } else {
        setStatus(`Ошибка микрофона: ${event.error}`);
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      const btn = App.getVoiceButton ? App.getVoiceButton() : document.getElementById('voice-btn');
      if (btn) btn.style.background = '';
      const hintEl = document.getElementById('voice-status-text');
      if (hintEl && hintEl.textContent.startsWith('Слушаю')) {
        hintEl.textContent = 'Нажмите и скажите название магазина';
      }
    };

    try {
      this.recognition.start();
    } catch (e) {
      setStatus('Не удалось запустить микрофон');
    }
  }
};
