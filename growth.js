/* What the "Where we are" part of the main page says for a given number of people: the heading, the goal and how full the
   bar is. One plain function, so the page and its test use the same rules (growth.test.mjs). Agreed with Hima, 27 Dec 2026.
   Also what the moving words say (wants), from the server's answer, worked out once a night (site_today, 20261230000100_site_today.sql).
   Anything missing or odd gives null or an empty list: then the page doesn't mention it at all. */
(function (root) {
  var GOALS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000];
  var BAR_FROM = 30, LAKH = 100000;
  function n(x) { return Number(x).toLocaleString('en-IN'); }

  function growth(people) {
    if (typeof people !== 'number' || !isFinite(people) || people < 1) return null;
    people = Math.floor(people);
    var i = 0;
    while (i < GOALS.length && GOALS[i] <= people) i++;
    var goal = GOALS[i] || null, passed = GOALS[i - 1] || null;
    var just = passed !== null && people * 10 < passed * 11;
    var stage = people < 1000 ? 'start' : people < LAKH ? 'growing' : 'big';
    var line = stage === 'big' ? 'Come and find your mate.' : 'Be one of our first ' + n(goal) + '.';
    return {
      people: people,
      number: n(people),
      word: people === 1 ? 'person has joined so far' : 'people have joined so far',
      heading: { start: "We're just getting started", growing: "We're growing, one person at a time", big: 'You made this happen' }[stage],
      lead: { start: "MachaHub is new and small, and we'd rather show you than pretend.",
        growing: 'Every person who joins gives everyone more people to meet.',
        big: 'It started with a handful of people in Bengaluru.' }[stage],
      passed: just ? 'We passed ' + n(passed) + '!' : '',
      line: line,
      goal: people >= BAR_FROM && goal ? n(goal) : null,
      share: people >= BAR_FROM && goal ? people / goal : null
    };
  }

  /** The line of cities: only names the server gave (10 or more people each), and "a few other cities" only when there are. */
  function places(cities, others) {
    var c = (Array.isArray(cities) ? cities : []).filter(function (x) { return typeof x === 'string' && x; }).slice(0, 3);
    if (!c.length) return '';
    var last = others === true ? 'a few other cities' : c.length > 1 ? c.pop() : '';
    return 'We have people in ' + c.join(', ') + (last ? ' and ' + last : '') + '.';
  }

  /* key: [after "People here want to", after "Into"]. An activity that isn't here (an admin added it) uses its own name. */
  var SAY = {
    badminton: ['play badminton', 'badminton'], table_tennis: ['play table tennis', 'table tennis'], tennis: ['play tennis', 'tennis'], pickleball: ['play pickleball', 'pickleball'],
    swimming: ['go swimming', 'swimming'], chess: ['play chess', 'chess'], carrom: ['play carrom', 'carrom'], snooker_pool: ['play snooker or pool', 'snooker or pool'],
    bowling: ['go bowling', 'bowling'], squash: ['play squash', 'squash'], skating: ['go skating', 'skating'], golf: ['play golf', 'golf'], martial_arts: ['train in martial arts', 'martial arts'],
    walking: ['go for walks', 'long walks'], gym: ['go to the gym', 'the gym'], running: ['go running', 'running'], cycling: ['go cycling', 'cycling'], yoga: ['do yoga', 'yoga'],
    dance: ['go dancing', 'dancing'], trekking: ['go trekking', 'trekking'], climbing: ['go climbing', 'climbing'], movies: ['watch a movie', 'movies'], cafes: ['try a new café', 'cafés'],
    food_walks: ['go on food walks', 'food walks'], concerts: ['go to concerts', 'concerts'], standup: ['watch stand-up', 'stand-up'], board_games: ['play board games', 'board games'],
    gaming: ['play video games', 'gaming'], theatre: ['watch a play', 'theatre'], museums: ['visit museums', 'museums and art'], photo_walks: ['go on photo walks', 'photo walks'],
    football: ['play football', 'football'], basketball: ['play basketball', 'basketball'], volleyball: ['play volleyball', 'volleyball'], cricket: ['play cricket', 'cricket'], box_cricket: ['play box cricket', 'box cricket']
  };

  // The pictures there are (growth-art.mjs). Anything else gets two people talking.
  var PICS = ['badminton', 'food_walks', 'movies', 'chess', 'cafes', 'cycling', 'trekking', 'cricket', 'football', 'basketball', 'volleyball', 'gym', 'tennis', 'squash', 'table_tennis', 'pickleball',
    'swimming', 'golf', 'bowling', 'snooker_pool', 'board_games', 'gaming', 'concerts', 'standup', 'photo_walks', 'flatmate'];
  function picture(key) { var k = { box_cricket: 'cricket', climbing: 'trekking' }[key] || key; return PICS.indexOf(k) < 0 ? 'any' : k; }

  /** The moving words, in order: the most picked, then a rarer one, then the next most picked, with "find a flatmate" second
      among what people want. Two kinds:
        real   people on MachaHub want this now (the server only names what five or more picked), with where people are
        not    an invitation that says nothing about who is here
      india: Flatmate is open to everyone in all of India (the flatmate_india switch), not only in Bengaluru.
      Each is { real, head, big, foot, art }. */
  function wants(t, india) {
    if (!t || typeof t !== 'object') return [];
    var known = function (list) { return (Array.isArray(list) ? list : []).filter(function (a) { return a && typeof a.key === 'string' && typeof a.name === 'string' && a.name.trim(); }); };
    var say = function (a, i) { return Object.prototype.hasOwnProperty.call(SAY, a.key) ? SAY[a.key][i] : i ? a.name.trim() : 'find people for ' + a.name.trim(); };
    var where = places(t.cities, t.other_cities);
    var real = known(t.picked).map(function (a) { return { art: picture(a.key), real: true, head: 'People here want to', big: say(a, 0), foot: where }; });
    var open = known(t.more).map(function (a) { return { art: picture(a.key), real: false, head: 'Into', big: say(a, 1) + '?', foot: 'Find your people.' }; });
    if (t.flatmate === true) real.splice(1, 0, { art: 'flatmate', real: true, head: 'People here want to', big: 'find a flatmate', foot: india ? where : 'in Bengaluru' });
    else if (real.length || open.length) open.splice(1, 0, { art: 'flatmate', real: false, head: 'Looking for', big: 'a flatmate?', foot: india ? 'Find your mate, anywhere in India.' : 'Find your mate in Bengaluru.' });
    var out = [];
    for (var i = 0; i < Math.max(real.length, open.length); i++) { if (real[i]) out.push(real[i]); if (open[i]) out.push(open[i]); }
    return out;
  }

  var api = { growth: growth, places: places, wants: wants, SAY: SAY, PICS: PICS, GOALS: GOALS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.machaGrowth = api;
})(this);
