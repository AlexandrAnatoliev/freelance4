/**
 * captcha.js — клиентская капча.
 *
 * Файл подключается к двум страницам (page1.html и page2.html).
 * Содержит два независимых модуля (IIFE):
 *   1. initCaptchaPage — генерация и проверка примера (работает на page1).
 *   2. initResultPage  — приём и отображение результата (работает на page2).
 *
 * Каждый модуль в самом начале проверяет, есть ли на странице его DOM-элементы,
 * и молча выходит, если страница «не его». Так один файл обслуживает обе страницы
 * без риска упасть на отсутствующих элементах.
 *
 * ВАЖНО: капча клиентская — ответ хранится в JS и виден в DevTools.
 */

/* ============================================================================
 *  МОДУЛЬ 1. Страница капчи (page1.html)
 * ========================================================================== */
(function () {
  // работает на странице с капчей
  const form = document.getElementById('form');
  if(!form) return;

  const WORDS = ['ноль','один','два','три','четыре','пять',
                 'шесть','семь','восемь','девять','десять'];

  const qEl  = document.getElementById('quest');
  const aEl  = document.getElementById('answer');
  const mEl  = document.getElementById('msg');
  const rBtn = document.getElementById('refresh');
  const sBtn = document.getElementById('submitBtn');
  const flag = document.getElementById('captchaFlag');

  let correct = null;
  let fails = 0;
  let passed = false;

  /**
   * Возвращает криптографически стойкое случайное целое в диапазоне [min, max).
   *
   * @param {number} min — нижняя граница (включительно)
   * @param {number} max — верхняя граница (не включая)
   * @returns {number} случайное целое число
   */
  function rnd(min, max) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return min + (buf[0] % (max - min));
  }

  /**
   * Создаёт новый пример и полностью сбрасывает состояние формы:
   * очищает поле и сообщение, разблокирует элементы, запоминает ответ.
   */
  function make() {
    let a = rnd(1, 11);
    let b = rnd(1, 11);
    const op = rnd(0, 2) === 0 ? '+' : '-';
    if (op === '-' && a < b) [a, b] = [b, a];
    const question = `${WORDS[a]} ${op} ${b}`;
    const answer   = op === '+' ? a + b : a - b;

    qEl.textContent = `🤔 Сколько будет: ${question}?`;
    aEl.value = '';
    aEl.disabled = false;
    rBtn.disabled = false;
    sBtn.disabled = false;
    aEl.classList.remove('error');
    mEl.textContent = '';
    flag.value = '';
    correct = answer;
    passed = false;
  }

  // обработчик "другая капча"
  rBtn.addEventListener('click', () => {
    fails = 0;
    make();
  });

  // обработчик "проверить"
  form.addEventListener('submit', (e) => {
    // Если капча уже пройдена — пусть форма уходит на page2.html
    if (passed) return;

    e.preventDefault();

    // валидация ввода
    const val = aEl.value.trim();
    if (!/^-?\d+$/.test(val)) {
      mEl.textContent = 'Введите ответ цифрой';
      aEl.classList.add('error');
      return;
    }

    // правильный ответ
    if (parseInt(val, 10) === correct) {
      mEl.textContent = '✅ Верно! Переходим…';
      aEl.classList.remove('error');
      passed = true;
      fails = 0;
      flag.value = 'ok';

      // блокируем, чтобы не было повторной отправки/правок
      aEl.disabled = true;
      rBtn.disabled = true;
      sBtn.disabled = true;

      // даём увидеть «✅ Верно!» и отправляем форму на page2.html
      setTimeout(() => form.submit(), 600);
    } else {
      fails++;
      aEl.classList.add('error');
      mEl.textContent = fails >= 3
        ? 'Слишком много попыток, обновите капчу'
        : 'Неверный ответ, попробуйте снова';
      if (fails >= 3) { aEl.disabled = true; rBtn.disabled = true; }
      setTimeout(make, 800);
    }
  });

  make();
})();

/* ============================================================================
 *  МОДУЛЬ 2. Страница результата (page2.html)
 * ========================================================================== */
(function () {
  // работает на странице на которую переходит капча
  const el      = document.getElementById('result');
  if(!el) return;

  const params  = new URLSearchParams(location.search);
  const captcha = params.get('captcha');
  const answer  = params.get('answer');

  // Без отметки captcha=ok — возвращаем на страницу с капчей
  if (captcha !== 'ok') {
    location.replace('page1.html');
    return;
  }

  el.textContent = answer
    ? `Ваш ответ: ${answer}. Добро пожаловать!`
    : 'Добро пожаловать!';
})();
