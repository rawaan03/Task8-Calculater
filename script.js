// آلة حاسبة تفاعلية - JavaScript
(function () {
  'use strict';

  var displayEl = document.getElementById('display');
  var buttonsEl = document.querySelector('.buttons');

  var MAX_DIGITS = 12;     // أقصى عدد أرقام يمكن إدخاله
  var current = '0';       // الرقم المعروض حالياً (نص)
  var previous = null;     // الرقم الأول قبل الضغط على العملية
  var operator = null;     // العملية المنتظرة: + - * / %
  var waiting = false;     // true بعد الضغط على عملية: أول رقم جديد يبدأ رقماً جديداً
  var justEvaluated = false; // true بعد الضغط على "="
  var error = false;       // true عند حدوث خطأ (مثل القسمة على صفر)

  var ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';   // لتعمل لوحة المفاتيح العربية أيضاً

  /* ---------- العرض ---------- */
  function updateDisplay() {
    displayEl.textContent = error ? 'خطأ' : current;
    displayEl.classList.toggle('small', !error && current.length > 9);

    // إبراز العملية المنتظرة
    var ops = buttonsEl.querySelectorAll('[data-operator]');
    for (var i = 0; i < ops.length; i++) {
      var isActive = !error && waiting && ops[i].dataset.operator === operator;
      ops[i].classList.toggle('active', isActive);
    }
  }

  /* ---------- الحساب ---------- */
  function calculate(a, b, op) {
    var result;
    switch (op) {
      case '+': result = a + b; break;
      case '-': result = a - b; break;
      case '*': result = a * b; break;
      case '/': if (b === 0) return null; result = a / b; break;
      case '%': if (b === 0) return null; result = a % b; break;
      default: return null;
    }
    if (!isFinite(result)) return null;
    // لإصلاح مشكلة الكسور العشرية: 0.1 + 0.2 = 0.30000000000000004
    return parseFloat(result.toPrecision(12));
  }

  function format(n) {
    if (Math.abs(n) >= 1e12 || (n !== 0 && Math.abs(n) < 1e-9)) {
      return n.toExponential(6).replace(/\.?0+e/, 'e');
    }
    return String(n);
  }

  function setError() {
    error = true;
    previous = null;
    operator = null;
    waiting = false;
    justEvaluated = false;
    updateDisplay();
  }

  /* ---------- الأوامر ---------- */
  function clearAll() {
    current = '0';
    previous = null;
    operator = null;
    waiting = false;
    justEvaluated = false;
    error = false;
    updateDisplay();
  }

  function appendNumber(d) {
    if (error) clearAll();

    if (waiting || justEvaluated) {   // رقم جديد يبدأ من الصفر
      current = '0';
      waiting = false;
      justEvaluated = false;
    }

    if (d === '.') {
      if (current.indexOf('.') !== -1) return;   // فاصلة واحدة فقط
      current += '.';
    } else if (current === '0') {
      current = d;                                // لا أصفار زائدة في البداية
    } else {
      if (current.replace(/[-.]/g, '').length >= MAX_DIGITS) return;
      current += d;
    }
    updateDisplay();
  }

  function chooseOperator(op) {
    if (error) return;

    if (operator && !waiting) {       // عملية متسلسلة: 5 + 3 + ... تحسب 5 + 3 أولاً
      var r = calculate(parseFloat(previous), parseFloat(current), operator);
      if (r === null) { setError(); return; }
      current = format(r);
    }

    previous = current;
    operator = op;                    // الضغط على عملية ثانية يستبدل الأولى
    waiting = true;
    justEvaluated = false;
    updateDisplay();
  }

  function equals() {
    if (error || !operator || waiting) return;

    var r = calculate(parseFloat(previous), parseFloat(current), operator);
    if (r === null) { setError(); return; }

    current = format(r);
    previous = null;
    operator = null;
    justEvaluated = true;
    updateDisplay();
  }

  function deleteLast() {
    if (error) { clearAll(); return; }
    if (waiting || justEvaluated) return;

    if (current.length > 1 && !(current.length === 2 && current[0] === '-')) {
      current = current.slice(0, -1);
    } else {
      current = '0';
    }
    updateDisplay();
  }

  /* ---------- أزرار الشاشة ---------- */
  buttonsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn || btn.disabled) return;

    if (btn.dataset.number !== undefined) {
      appendNumber(btn.dataset.number);
    } else if (btn.dataset.operator !== undefined) {
      chooseOperator(btn.dataset.operator);
    } else if (btn.dataset.action === 'clear') {
      clearAll();
    } else if (btn.dataset.action === 'delete') {
      deleteLast();
    } else if (btn.dataset.action === 'equals') {
      equals();
    }
  });

  /* ---------- اختصارات لوحة المفاتيح ---------- */
  // يبحث عن الزر المقابل ليومض عند الضغط على المفتاح
  function flash(selector) {
    var btn = buttonsEl.querySelector(selector);
    if (!btn) return;
    btn.classList.add('pressed');
    setTimeout(function () { btn.classList.remove('pressed'); }, 120);
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;   // لا نتدخل في اختصارات المتصفح
    var k = e.key;
    var arabicIndex = ARABIC_DIGITS.indexOf(k);
    if (arabicIndex !== -1) k = String(arabicIndex);

    if (/^[0-9]$/.test(k)) {
      appendNumber(k);
      flash('[data-number="' + k + '"]');
    } else if (k === '.' || k === ',' || k === '٫') {
      appendNumber('.');
      flash('[data-number="."]');
    } else if (k === '+' || k === '-' || k === '*' || k === '/' || k === '%') {
      chooseOperator(k);
      flash('[data-operator="' + k + '"]');
    } else if (k === 'Enter' || k === '=') {
      equals();
      flash('[data-action="equals"]');
    } else if (k === 'Escape') {
      clearAll();
      flash('[data-action="clear"]');
    } else if (k === 'Backspace') {
      deleteLast();
      flash('[data-action="delete"]');
    } else {
      return;
    }
    e.preventDefault();   // يمنع بحث "/" السريع في فايرفوكس وتكرار Enter على الزر المحدد
  });

  updateDisplay();
})();
