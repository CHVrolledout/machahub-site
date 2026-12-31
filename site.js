/* What the green strip on the first page says for a given number of people: the number, the next round goal and how full the bar is.
   One plain function, so the page and its test use the same rules (growth.test.mjs). Agreed with Hima, 27 Dec 2026.
   Anything missing or odd gives null: then the page doesn't mention it at all. */
(function (root) {
  var GOALS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000], BAR_FROM = 30;
  function n(x) { return Number(x).toLocaleString('en-IN'); }

  function growth(people) {
    if (typeof people !== 'number' || !isFinite(people) || people < 1) return null;
    people = Math.floor(people);
    var i = 0;
    while (i < GOALS.length && GOALS[i] <= people) i++;
    var goal = GOALS[i] || null, passed = GOALS[i - 1] || null, bar = people >= BAR_FROM && goal;
    return {
      people: people,
      number: n(people),
      passed: passed !== null && people * 10 < passed * 11 ? 'We passed ' + n(passed) + '!' : '',
      goal: bar ? n(goal) : null,
      share: bar ? people / goal : null
    };
  }

  var api = { growth: growth, GOALS: GOALS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.machaGrowth = api;
})(this);
/* What the three pages do besides standing there: small movements, the numbers and switches from the server, and counting.
   pages.mjs puts growth.js in front of it. Without this file, or without an answer, every page is whole. */
(function () {
  var $ = function (s) { return document.querySelector(s); }, all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var move = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Once, when enough of it is in view or it has been passed (the margin: a jump to the end shows everything). Nothing already on the screen is hidden, and without a script nothing is.
  function arrive(el, cls, part) {
    if (!move || el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add(cls);
    var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting || e[0].boundingClientRect.top < 0) { el.classList.remove(cls); o.disconnect(); } }, { threshold: part, rootMargin: '99999px 0px 0px' });
    o.observe(el);
  }
  // The bar's line, only once the page has moved. On the first page also the subtitle, once the large one is under the
  // bar; a few pixels of tolerance, so stopping right at the edge doesn't make it flicker.
  var bar = $('header'), big = $('.line') && $('.first h1 > span:nth-of-type(2)'), titled = false;
  function moved() {
    bar.classList.toggle('moved', scrollY > 2);
    if (!big) return;
    var under = bar.getBoundingClientRect().bottom - big.getBoundingClientRect().bottom;
    if (titled ? under < -4 : under > 1) bar.classList.toggle('titled', titled = !titled);
  }
  addEventListener('scroll', moved, { passive: true }); addEventListener('resize', moved); moved();
  all('.piece').forEach(function (e) { arrive(e, 'out', .45); }); all('.rise').forEach(function (e) { arrive(e, 'out', .2); });

  // Something new above `below` pushes it down. So it waits until `below` is under the edge of the screen: then nobody sees anything
  // move. A wide or tall window where it is on the screen from the start gets it at once, as long as nobody has scrolled yet.
  function quietly(below, show) {
    function now() {
      if (below.getBoundingClientRect().top < innerHeight && !(scrollY < 3 && innerWidth >= 640)) return;
      removeEventListener('scroll', now); removeEventListener('resize', now); show();
    }
    addEventListener('scroll', now, { passive: true }); addEventListener('resize', now); now();
  }

  // How many people have joined: site_today, counted every hour. Missing, odd or older than two days (then the server gives nothing):
  // the green strip isn't there.
  function people(answer) {
    var g = window.machaGrowth.growth(answer && answer.people);
    if (!g) return;
    var said = $('.count span');
    $('.count b').textContent = g.number;
    if (g.people === 1) said.textContent = said.getAttribute('data-one');
    $('.passed').textContent = g.passed; // the page's own words come first; the other line shows only if both fit
    $('.road').hidden = $('.goal').hidden = g.share === null;
    if (g.share !== null) { $('.goal').textContent = g.goal; $('.track > div').style.width = $('.mark').style.width = g.share * 100 + '%'; }
    // Read as one sentence, and never while it counts.
    $('.joined').setAttribute('aria-label', g.number + ' ' + said.textContent + (g.goal ? ', on the way to ' + g.goal : '') + '. ' + (g.passed ? g.passed + ' ' : '') + $('.nx').textContent + ' Open MachaHub');
    quietly($('.steps ol'), function () { $('#today').hidden = false; moment(g, $('.joined'), $('.count b')); });
  }
  // Once, when 60 % of it can be seen: count up from nine tenths, fill, then the tag and the flag (below.css).
  function moment(g, card, b) {
    var r = card.getBoundingClientRect(), fill = $('.track > div'), from = Math.floor(g.people * .9);
    if (!move || r.top + r.height * .6 < innerHeight) return;
    var write = function (n) { b.textContent = Math.round(n).toLocaleString('en-IN'); };
    // As wide as the real number the whole time, so nothing beside it moves.
    var hold = function () { b.style.width = ''; write(g.people); b.style.width = b.getBoundingClientRect().width + 'px'; };
    var over = false, end = function () { over = true; b.style.width = fill.style.transform = ''; write(g.people); };
    card.classList.add('wait'); write(from); fill.style.transform = 'translateX(-100%)';
    var o = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      o.disconnect(); hold(); write(from); card.classList.add('run'); card.classList.remove('wait');
      var t0 = performance.now();
      requestAnimationFrame(function step(t) {
        if (over) return;
        var p = Math.min(1, Math.max(0, (t - t0) / 800)), left = Math.pow(1 - p, 3); // one clock for the number and the bar
        write(from + (g.people - from) * (1 - left)); fill.style.transform = 'translateX(' + -100 * left + '%)';
        if (p < 1) requestAnimationFrame(step); else end();
      });
      // The true numbers in any case, also when a busy or hidden browser holds the movement up.
      setTimeout(end, 850); setTimeout(function () { card.classList.remove('run'); }, 1900);
    }, { threshold: .6, rootMargin: '99999px 0px 0px' });
    o.observe(card);
  }

  // The app is on the app. address of whatever domain serves this page; on this computer, the local web app (npm run serve:web).
  var h = location.hostname, local = h === 'localhost' || h === '127.0.0.1', base = local ? 'http://localhost:8090' : 'https://app.' + h.replace(/^www\./, '');
  all('a[href^="https://app.machahub.org/"]').forEach(function (a) { a.href = base + a.getAttribute('href').slice(24); });
  $('#year').textContent = new Date().getFullYear();

  // The key is the public one the app uses too.
  function call(name, body) {
    return fetch('https://cyxrknyqvjzouklcuixc.supabase.co/rest/v1/rpc/' + name, {
      method: 'POST', headers: { apikey: 'sb_publishable_ub7sqUi5kg_K6yOfuz7PqQ_tLf438Fd', 'Content-Type': 'application/json' },
      body: JSON.stringify(body), keepalive: true
    });
  }
  function ask(name, then) { call(name, {}).then(function (r) { return r.ok ? r.json() : null; }).then(then).catch(function () {}); }
  if ($('#today')) {
    ask('site_today', people);
    // Travel mate and Co-founder appear when an admin launches them (docs/mate-launch-contract.md), with no new deploy. No answer: the page
    // doesn't name them.
    ask('my_open_mates', function (rows) {
      var cards = all('[data-mate]').filter(function (c) { return (rows || []).some(function (m) { return m.mate === c.getAttribute('data-mate'); }); });
      if (cards.length) quietly($('#today').hidden ? $('.steps ol') : $('#today'), function () {
        cards.forEach(function (c) { var i = c.querySelector('img'); i.src = i.getAttribute('data-src'); c.hidden = false; });
      });
    });
  }
  // PG roommates, once an admin switched it on for everyone: its words show, and the ones they replace go. Switched off again, or no
  // answer: the page reads as before. Search results and shared links can't change by themselves: see build.sh.
  ask('launched_features', function (rows) {
    (rows || []).forEach(function (f) {
      all('[data-feature="' + f.feature + '"]').forEach(function (e) { e.hidden = false; });
      all('[data-without="' + f.feature + '"]').forEach(function (e) { e.hidden = true; });
      // "New" beside it on the card, for four weeks from the day it was switched on. It goes by itself.
      var age = Date.now() - Date.parse(f.launched_at);
      if (age < 28 * 864e5) all('[data-fresh="' + f.feature + '"]').forEach(function (e) { e.hidden = false; });
    });
  });

  // Counting visits and presses, as daily totals (docs/product-numbers.md): "someone came from Google", "someone pressed Find
  // a flatmate". No cookie, nothing kept in the browser, nothing about the visitor sent. It runs after the page is ready, and if it
  // fails nothing happens. Not on this computer, and not for robots, including our own tests.
  function count(what, from) { try { call('site_visit', from ? { p_what: what, p_from: from } : { p_what: what }).catch(function () {}); } catch (e) {} }
  function cameFrom() {
    var tag = (/[?&]utm_source=([a-z]+)/i.exec(location.search) || [])[1], host = '';
    try { host = new URL(document.referrer).hostname; } catch (e) {}
    var said = (tag || host).toLowerCase(), known = { instagram: /instagram/, whatsapp: /whatsapp|^wa\.me$/, facebook: /facebook|(^|\.)fb\./, youtube: /youtube|youtu\.be/,
      linkedin: /linkedin|lnkd\.in/, x: /^(x|twitter)$|(^|\.)(x|twitter)\.com$|^t\.co$/, reddit: /reddit/, google: /(^|\.)google(\.|$)|googlequicksearchbox/,
      search: /(^|\.)(bing|duckduckgo|yahoo|ecosia|brave)\./, app: /^app\.machahub\.org$/ };
    for (var k in known) if (known[k].test(said)) return k;
    if (/Instagram/.test(navigator.userAgent)) return 'instagram';  // its own browser doesn't always say
    return said ? 'other' : 'direct';
  }
  if (!local && !navigator.webdriver && !/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(navigator.userAgent)) {
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}, own = false;
    try { own = new URL(document.referrer).hostname === h; } catch (e) {}
    // A reload, the back button, or going from one of our pages to another is the same visit.
    if (!own && nav.type !== 'reload' && nav.type !== 'back_forward') {
      var visit = function () { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', visit); count('visit', cameFrom()); } };
      var ready = function () { setTimeout(function () { document.addEventListener('visibilitychange', visit); visit(); }, 500); };
      if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-count]');
      if (a) count(a.getAttribute('data-count'));
    });
  }
})();
