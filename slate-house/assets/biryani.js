/* Biryani by Priyanka: menu steppers, the order builder (WhatsApp message) and the cooking sequence. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var data;
  try { data = JSON.parse($('b-data').textContent); } catch (err) { return; }

  /* ---------- cooking sequence: the step in the middle of the screen picks the layers ---------- */
  var fig = $('b-fig'), cap = $('b-figcap'), steps = document.querySelectorAll('.b-step');
  function show(n) {
    fig.setAttribute('data-step', n);
    cap.textContent = data.steps[n] || '';
    steps.forEach(function (s) { s.classList.toggle('on', +s.getAttribute('data-step') === n); });
  }
  if (fig && 'IntersectionObserver' in window) {
    var stepWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) show(+en.target.getAttribute('data-step')); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { stepWatch.observe(s); });
    show(0);
  } else if (fig) { fig.setAttribute('data-step', 3); }

  /* ---------- order builder ---------- */
  var KEY = 'biryani-by-priyanka-order';
  var fWhen = $('b-when'), fName = $('b-name'), fHow = $('b-how-get'), fSpice = $('b-spice'), fAddr = $('b-addr'), addrWrap = $('b-addr-wrap'), fNote = $('b-note');
  var lines = $('b-lines'), total = $('b-total'), msg = $('b-msg'), wa = $('b-wa'), problem = $('b-problem'), copied = $('b-copied'), earliestTxt = $('b-earliest');
  var bar = $('b-bar'), barTxt = $('b-bar-txt');
  var cart = {};
  var inr = function (n) { return '₹' + n.toLocaleString('en-IN'); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var local = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  var nice = function (d) { return d.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
  function earliest() {
    var d = new Date(Date.now() + data.lead * 3600000);
    d.setSeconds(0, 0);
    var m = d.getMinutes(); if (m % 15) d.setMinutes(m + 15 - (m % 15));
    return d;
  }
  function parseLocal(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
  }

  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (err) { saved = {}; }
  var qtys = document.querySelectorAll('.b-qty');
  qtys.forEach(function (q) {
    var key = q.getAttribute('data-key');
    cart[key] = { name: q.getAttribute('data-name'), size: q.getAttribute('data-size'), price: +q.getAttribute('data-price'), qty: 0, el: q };
    var n = saved.cart && +saved.cart[key];
    if (n > 0 && n < 21) cart[key].qty = n;
    q.querySelector('.b-plus').addEventListener('click', function () { bump(key, 1); });
    q.querySelector('.b-minus').addEventListener('click', function () { bump(key, -1); });
  });
  if (saved.name) fName.value = saved.name;
  if (saved.how) fHow.value = saved.how;
  if (saved.spice) fSpice.value = saved.spice;
  if (saved.address) fAddr.value = saved.address;
  var first = earliest();
  fWhen.min = local(first);
  var savedWhen = parseLocal(saved.when);
  fWhen.value = savedWhen && savedWhen >= first ? saved.when : local(first);

  function bump(key, d) {
    var it = cart[key];
    it.qty = Math.max(0, Math.min(20, it.qty + d));
    it.el.closest('.b-item').classList.add('b-pop');
    setTimeout(function () { it.el.closest('.b-item').classList.remove('b-pop'); }, 260);
    build();
  }

  function build() {
    var chosen = Object.keys(cart).map(function (k) { return cart[k]; }).filter(function (it) { return it.qty > 0; });
    var sum = 0, count = 0;
    qtys.forEach(function (q) {
      var it = cart[q.getAttribute('data-key')];
      q.querySelector('output').textContent = it.qty;
      q.classList.toggle('has', it.qty > 0);
      q.querySelector('.b-minus').disabled = it.qty === 0;
    });
    lines.innerHTML = '';
    chosen.forEach(function (it) {
      sum += it.qty * it.price; count += it.qty;
      var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
      a.textContent = it.qty + ' × ' + it.name + ', ' + it.size.toLowerCase();
      b.textContent = inr(it.qty * it.price);
      li.appendChild(a); li.appendChild(b); lines.appendChild(li);
    });

    var first = earliest(), when = parseLocal(fWhen.value), delivery = fHow.value === 'delivery';
    fWhen.min = local(first);
    addrWrap.hidden = !delivery;
    earliestTxt.textContent = 'The earliest it can be ready is ' + nice(first) + '.';
    var issue = '';
    if (!count) issue = 'Add at least one dish from the menu.';
    else if (!when) issue = 'Choose when you want to eat.';
    else if (when < first) issue = 'Priyanka needs ' + data.lead + ' hours. The earliest time is ' + nice(first) + '.';
    else if (delivery && !fAddr.value.trim()) issue = 'Add the delivery address.';
    problem.textContent = issue; problem.hidden = !issue;

    total.innerHTML = '';
    var tb = document.createElement('b'), ts = document.createElement('span');
    tb.textContent = inr(sum); ts.className = 'mono';
    ts.textContent = count ? count + ' item' + (count === 1 ? '' : 's') + ' · confirmed on WhatsApp' : 'Nothing added yet';
    total.appendChild(tb); total.appendChild(ts);

    var m = ['Hello Priyanka,', '', "I'd like to order:"];
    chosen.forEach(function (it) { m.push('- ' + it.qty + ' × ' + it.name + ' (' + it.size.toLowerCase() + '), ' + inr(it.qty * it.price)); });
    if (!chosen.length) m.push('- (nothing chosen yet)');
    m.push('Total: ' + inr(sum), '');
    if (when) m.push('For: ' + nice(when));
    m.push((delivery ? 'Delivery to: ' + (fAddr.value.trim() || '(address)') : 'I will pick it up'), 'Spice: ' + fSpice.value);
    if (fNote.value.trim()) m.push('Note: ' + fNote.value.trim());
    m.push('', 'Thank you' + (fName.value.trim() ? ',' : ''));
    if (fName.value.trim()) m.push(fName.value.trim());
    msg.value = m.join('\n');
    wa.href = 'https://wa.me/' + data.whatsapp + '?text=' + encodeURIComponent(msg.value);
    wa.classList.toggle('is-off', !!issue);
    copied.textContent = '';

    barTxt.textContent = count + ' item' + (count === 1 ? '' : 's') + ' · ' + inr(sum);
    bar.hidden = !count;

    var keep = {};
    chosen.forEach(function (it) { keep[Object.keys(cart).filter(function (k) { return cart[k] === it; })[0]] = it.qty; });
    try { localStorage.setItem(KEY, JSON.stringify({ cart: keep, when: fWhen.value, name: fName.value.trim(), how: fHow.value, spice: fSpice.value, address: fAddr.value.trim() })); } catch (err) { /* storage is optional */ }
  }

  [fWhen, fName, fHow, fSpice, fAddr, fNote].forEach(function (el) { el.addEventListener('input', build); el.addEventListener('change', build); });
  wa.addEventListener('click', function (ev) { if (wa.classList.contains('is-off')) { ev.preventDefault(); problem.scrollIntoView({ block: 'center' }); } });
  $('b-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var fallback = function () { msg.focus(); msg.select(); copied.textContent = 'Selected. Copy it from the box'; };
    try { navigator.clipboard.writeText(msg.value).then(function () { copied.textContent = 'Copied'; }, fallback); } catch (err) { fallback(); }
  });

  // the bar steps aside while the order itself is on screen
  if ('IntersectionObserver' in window) {
    var orderWatch = new IntersectionObserver(function (en) { document.body.classList.toggle('b-at-order', en[0].isIntersecting); });
    orderWatch.observe($('order'));
  }
  build();
})();
