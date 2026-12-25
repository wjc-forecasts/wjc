// WJC 2027 site: page logic. Model maths are in engine.js.
import { makeEngine, foldLog, priceDecimal, formatOdds, powerMargin, marginExponent } from './engine.js';
import { firebaseConfig, DB_ROOT } from './config.js';
import { flag } from './flags.js';
import { downloadXlsx } from './xlsx.js';

const FB_VER = '10.12.2';
const N_SIM = 20000;
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ------------------------------------------------------------------ text
const TXT = {
  en: {
    title: 'World Juniors 2027', sub: 'Win probabilities and fair odds from our own rating model. They update after every final score, and during a game after every goal.',
    subBook: 'Book\u2019s thoughts: the same updates, but starting from ratings fitted to one bookmaker\u2019s pre-tournament prices (margin removed).',
    vOurs: 'Our model', vBook: 'Book\u2019s thoughts',
    nudgeUp: 'Raise starting rating by 0.05', nudgeDown: 'Lower starting rating by 0.05', nudgeReset: 'reset',
    adjTip: 'Manual change to this team\u2019s starting rating in Book\u2019s thoughts, in goals; all markets follow and keep their margin.',
    chNoteBook: 'Book\u2019s thoughts view: starting ratings fitted to one bookmaker\u2019s pre-tournament winner and game prices with the margin removed; after each result they move by our rule, so this is not the bookmaker\u2019s own live line.',
    decimal: 'Decimal', american: 'American', margin: 'Match margin', goldNow: 'gold now {x} %', marginStart: 'Margin at start', marginNow: 'now {x} %', local: 'Local mode: results are saved in this browser only',
    shared: 'Shared live', offline: 'Reconnecting…', signin: 'Sign in to edit', signout: 'Sign out', readonly: 'View only',
    times: 'Times are in your time zone', games: 'games', final: 'Final', live: 'Live', scheduled: '',
    groupA: 'Group A', groupB: 'Group B', relegation: 'Relegation game', qf: 'Quarter-final', sf: 'Semi-final',
    bronze: 'Bronze medal game', finalG: 'Final', timeTbd: 'time set after the groups',
    win: 'Winner incl. OT and shootout', reg: 'After 60 minutes', draw: 'Draw', odds: 'odds',
    hcap: 'Handicap, incl. OT', total: 'Total goals, incl. OT', over: 'Over', under: 'Under',
    before: 'Before the game', likely: 'Most likely', startLive: 'Start live', enterFinal: 'Final score & scorers…', editFinal: 'Edit score & scorers…',
    reopen: 'Reopen', reset: 'Reset game', confirmReset: 'Remove every goal and the result of this game? You can still undo it.',
    minute: 'Minute', ot: 'OT', so: 'SO', otWon: 'overtime', regWon: 'regulation',
    standings: 'Standings', standNote: 'IIHF rules: points 3-2-1-0; ties by head-to-head points, goal difference and goals, then results against the best team outside the tie, then seeding.',
    withLive: 'Count live games as they stand now', gp: 'GP', w: 'W', otw: 'OTW', otl: 'OTL', l: 'L', goals: 'Goals', pts: 'Pts',
    gwTitle: 'Group winner', group: 'Group',
    tsTitle: 'Top goalscorer', player: 'Player', goalsSoFar: 'Goals',
    tsNoteBook: 'Book\u2019s thoughts: each player\u2019s share of his team\u2019s goals is fitted to one bookmaker\u2019s top-scorer prices, for the whole tournament and for each team where given (margins removed); unlisted players share the rest by club scoring. Goals entered with a scorer count; the team\u2019s expected goals in its remaining games come from this view. Dead heat shared. The margin typed in is for the start of the tournament; it shrinks by itself as players and teams drop out.',
    tsNoteOurs: 'Our model: each player\u2019s share of his team\u2019s goals comes only from his club scoring this season and the strength of his league; no bookmaker prices. Goals entered with a scorer count; the team\u2019s expected goals in its remaining games come from our model. Dead heat shared. The margin typed in is for the start of the tournament; it shrinks by itself as players and teams drop out.',
    ttTitle: 'Top goalscorer by team', fwdShort: 'forward', defShort: 'defence',
    u18Tip: 'Under 18 at the start of the tournament (26 December 2026)', u18Turns: 'turns 18 on {d}', xl: 'Excel', xlAll: 'Excel · all tables', xlWait: 'Still computing, try again in a moment.',
    fsTitle: 'Goalscorers', fsHint: 'One line per goal. Enter the score first or press + goal.', fsPick: 'who scored?', fsOther: 'Other player (not listed)', fsAdd: '+ goal', fsDel: 'Remove this scorer',
    fsCount: '{a} of {b} named', fsNone: 'no goals', fsOver: '{a} scorers for {b} goals: remove {c}', fsSO: 'The shootout goal has no scorer.', errSc: 'More scorers than goals: remove the extra ones or correct the score.',
    scMissing: '{n} without a scorer', scNone: 'Scorers not entered', scAll: 'All scorers entered',
    whoScored: 'Who scored?', otherScorer: 'Other / not sure', forwards: 'Forwards', defence: 'Defence',
    chances: 'Tournament chances', chNote: `{n} simulated tournaments with every result entered so far. A live game continues from its current score and minute. The margin is spread the way bookmakers do it (power method): favourites get little of it, long shots a lot. The margin typed in is for the start of the tournament: with 20 %, the implied probabilities of every column then add up to the fair total plus 20 points. It shrinks by itself as teams drop out.`,
    rating: 'Rating', first: '1st in group', QF: 'Quarter-final', SF: 'Semi-final', finalC: 'Final', gold: 'Gold', medal: 'Medal', relegated: 'Relegated',
    computing: 'computing…', history: 'Changes', histNote: 'Every change is saved for both editors; undo takes back the newest one.',
    undo: 'Undo', undoLast: 'Undo last change', close: 'Close', nothing: 'No changes yet.', you: 'you', other: 'other editor',
    hLive: 'Started', hGoal: 'Goal', hUngoal: 'Removed goal', hFinal: 'Final', hReopen: 'Reopened', hReset: 'Reset',
    save: 'Save final', cancel: 'Cancel', decided: 'Decided in', errReg: 'A game decided in regulation cannot end level.',
    errOt: 'After overtime or a shootout the winner leads by exactly one goal (the shootout counts as one goal).',
    errNum: 'Enter both scores.', errWrite: 'Not saved: this account cannot edit.', orphan: 'A result is entered here, but the teams are not known yet: enter the missing earlier results.',
    about: 'How it works',
    about1: 'Each team has a strength rating in goals, with an uncertainty. Before a game the difference of the two ratings gives the chances of a regulation win, a draw after 60 minutes and the overtime winner. After each final score both ratings move toward the regulation goal difference (a game that went to overtime counts as level), so the next games and the tournament chances change.',
    about2: 'During a game the chances come from a goal model: each team scores at a steady rate set by the ratings, so the current score and the time left give the chances of every final result.',
    about2b: 'Handicap and total come from the same goal model and include overtime; a shootout win counts as one goal. The goal model gives more level scores after 60 minutes than independent scoring would, as the data show; even so, in 2018–2026 it predicted about a quarter of a goal per game too few, so its totals lean low.',
    about3: 'Tested on 509 games of 2010–2026, each predicted only from earlier days: log loss 0.454, against 0.693 for a coin flip (lower is better). The model is a little too sure about big favourites: at 95% they won 93% of the time, at 75% they won 68%. Ratings use only scores; line-ups are not in the model.',
    about4: 'Odds are the model\u2019s own prices: 1 / probability, then shortened by the margin you choose (one margin for games, another for tournament chances, each added in proportion to every outcome of a market). They are shown for interest, not as betting advice; no profit is claimed.',
    about4b: 'Book\u2019s thoughts (a switch at the top): the same model and the same updates after each result, but the starting ratings are fitted so that our link and simulation match one bookmaker\u2019s pre-tournament winner and game prices, margin removed by the power method. It shows how the tables would move from the bookmaker\u2019s starting view; it does not follow the bookmaker\u2019s later prices. Signed-in editors can nudge a team\u2019s starting rating with the − / + buttons next to it (0.05 goals a step); every market follows, keeps its margin, and the nudge is shared and carries through later results. Bookmaker prices never enter our own model.',
    about5: 'Data: game results from Wikipedia (CC BY-SA 4.0). Schedule from the tournament page as of 25 December 2026.',
  },
};

// ------------------------------------------------------------------ state
const pref = {
  lang: 'en-GB',
  odds: localStorage.getItem('wjc.odds') || 'decimal',
  margin: Math.min(30, Math.max(0, +(localStorage.getItem('wjc.margin.v2') ?? 7))),
  marginOut: Math.min(60, Math.max(0, +(localStorage.getItem('wjc.marginOut.v2') ?? 20))),
  marginTs: Math.min(100, Math.max(0, +(localStorage.getItem('wjc.marginTs') ?? 35))),       // top goalscorer of the tournament
  marginTt: Math.min(100, Math.max(0, +(localStorage.getItem('wjc.marginTt') ?? 25))),       // top goalscorer of each team
  withLive: localStorage.getItem('wjc.withLive') !== '0',
  view: localStorage.getItem('wjc.view.v2') === 'ours' ? 'ours' : 'book',          // Book's thoughts by default
  tsTeam: localStorage.getItem('wjc.tsTeam') || null,
  lines: (() => { try { return JSON.parse(localStorage.getItem('wjc.lines')) || {}; } catch { return {}; } })(),
  day: null,
};
const t = (k) => TXT.en[k] ?? k;

let PLAYERS = null, PNAME = {};
let M, E, EO = null, EB = null, MB = null, LOG = {}, CLOCK = {}, NUDGE = {}, nudgeKey = '{}', GS = {}, IDS = [], EV = null, SIM = null, simSeq = 0, simTimer = null;
let store = null, user = null, connected = true, worker = null;
const gameById = {};

const team = (c) => (c ? M.teams[c].en : '');
const pct = (p) => (p == null ? '—' : p >= 0.995 && p < 1 ? '>99%' : p > 0 && p < 0.005 ? '<1%' : `${Math.round(p * 100)}%`);
const price = (p) => formatOdds(priceDecimal(p, pref.margin / 100), pref.odds);
const priceQ = (q) => formatOdds(q > 0 && q < 1 ? 1 / q : null, pref.odds);
// U18 badge: under 18 on the first day of the tournament, 26 December 2026; it stays for the whole tournament
const isU18 = (pl) => !!(pl && pl.u18);
const u18 = (pl) => (isU18(pl) ? ` <span class="u18" title="${t('u18Tip')}${pl.turns18 ? `; ${t('u18Turns').replace('{d}', fmtDay(pl.turns18, true))}` : ''}">U18</span>` : '');
// implied probabilities for every outright cell, power method per column over the whole field (per group for
// 'first'); before the tournament every column adds up to its fair total + margin, later to less (see shrinkQ)
function impliedOut(C, cols) {
  const m = pref.marginOut / 100, Q = Object.fromEntries(Object.keys(C).map((k) => [k, {}]));
  const base = baseView() && baseView().out;
  const field = (c, keys) => {
    const q = shrinkQ(keys.map((k) => C[k][c]), base && keys.map((k) => base[k][c]), m);
    keys.forEach((k, i) => { Q[k][c] = q[i]; });
  };
  for (const c of cols) {
    if (c !== 'first') field(c, Object.keys(C));
    else for (const g of new Set(Object.values(M.teams).map((x) => x.group))) field(c, Object.keys(C).filter((k) => M.teams[k].group === g));
  }
  return Q;
}
// Outrights and scorer markets: the margin typed in is the one at the start of the tournament. It fixes a power exponent per market from
// the pre-tournament chances (data/scorer_base.json); with the exponent kept, the total margin shrinks as teams and players drop out.
let BASE = null;
const baseView = () => BASE && BASE[pref.view === 'book' ? 'book' : 'ours'];
function shrinkQ(ps, base, m) {
  if (!base) return powerMargin(ps, m, ps.reduce((a, p) => a + p, 0) + m);
  const e = Math.max(marginExponent(base, m), marginExponent(ps, m));      // never more than the margin typed in
  return ps.map((p) => (p > 0 ? p ** e : 0));
}
const scorerQ = (ps, m, tm = null) => { const v = baseView(); return shrinkQ(ps, v && (tm ? v.team[tm] : v.top), m); };
const nowMargin = (ps, q) => Math.round(100 * (q.reduce((a, x) => a + x, 0) - ps.reduce((a, x) => a + x, 0)));
const signed = (x) => (x >= 0 ? `+${x.toFixed(2)}` : `−${(-x).toFixed(2)}`);
const fmtTime = (iso) => new Intl.DateTimeFormat(pref.lang, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const fmtDay = (d, long) => new Intl.DateTimeFormat(pref.lang, { weekday: 'short', day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
const period = (m) => (m < 20 ? 1 : m < 40 ? 2 : m < 60 ? 3 : 'OT');

// ------------------------------------------------------------------ stores
function newLocalId() { return Date.now().toString(36).padStart(10, '0') + Math.random().toString(36).slice(2, 6); }

function localStore() {
  const key = 'wjc2027.log.v1';
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || { log: {}, clock: {} }; } catch { return { log: {}, clock: {} }; } };
  const pull = () => { const d = read(); LOG = d.log || {}; CLOCK = d.clock || {}; NUDGE = d.nudge || {}; dataIn = true; onData(); };
  const change = (f) => { const d = read(); d.nudge = d.nudge || {}; f(d); localStorage.setItem(key, JSON.stringify(d)); LOG = d.log; CLOCK = d.clock; NUDGE = d.nudge; onData(); };
  addEventListener('storage', (e) => { if (e.key === key) pull(); });
  setTimeout(pull, 0);
  return {
    mode: 'local', canEdit: () => true, me: 'me',
    add: async (e) => change((d) => { d.log[newLocalId()] = { ...e, ts: Date.now(), by: 'me' }; }),
    remove: async (id) => change((d) => { delete d.log[id]; }),
    clock: async (g, m) => change((d) => { d.clock[g] = m; }),
    nudge: async (k, v) => change((d) => { if (v) d.nudge[k] = v; else delete d.nudge[k]; }),
  };
}

async function firebaseStore() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}`;
  const [{ initializeApp }, db, au] = await Promise.all([
    import(`${base}/firebase-app.js`), import(`${base}/firebase-database.js`), import(`${base}/firebase-auth.js`)]);
  const app = initializeApp(firebaseConfig);
  const d = db.getDatabase(app), auth = au.getAuth(app);
  const s = {
    mode: 'shared', canEdit: () => !!user, me: null,
    add: async (e) => { const r = db.push(db.ref(d, `${DB_ROOT}/log`)); await db.set(r, { ...e, ts: db.serverTimestamp(), by: s.me }); },
    remove: (id) => db.remove(db.ref(d, `${DB_ROOT}/log/${id}`)),
    clock: (g, m) => db.set(db.ref(d, `${DB_ROOT}/clock/${g}`), m),
    nudge: (k, v) => db.set(db.ref(d, `${DB_ROOT}/nudge/${k}`), v || null),
    signIn: () => au.signInWithPopup(auth, new au.GoogleAuthProvider()),
    signInPw: (email, pw) => au.signInWithEmailAndPassword(auth, email, pw),
    signOut: () => au.signOut(auth),
  };
  au.onAuthStateChanged(auth, (u) => { user = u; s.me = u ? u.uid.slice(0, 8) : null; renderAll(); });
  db.onValue(db.ref(d, DB_ROOT), (snap) => { const v = snap.val() || {}; LOG = v.log || {}; CLOCK = v.clock || {}; NUDGE = v.nudge || {}; dataIn = true; onData(); });
  db.onValue(db.ref(d, '.info/connected'), (snap) => { connected = !!snap.val(); renderTop(); });
  return s;
}

async function act(f) {
  try { await f(); } catch (err) { console.error(err); toast(t('errWrite')); }
}

// ------------------------------------------------------------------ compute
// Book's thoughts: the editors' manual nudges to the starting ratings (goals), shared like the log; not undoable
function applyNudges() {
  const key = JSON.stringify(Object.entries(NUDGE).filter(([, v]) => v).sort());
  if (key === nudgeKey || !MB) return;
  nudgeKey = key;
  const MBn = { ...MB, teams: Object.fromEntries(Object.entries(MB.teams).map(([k, v]) => [k, { ...v, m: v.m + (+NUDGE[k] || 0) }])) };
  EB = makeEngine(MBn);
  if (pref.view === 'book') E = EB;
  if (worker) worker.postMessage({ type: 'init', M, MB: MBn });
}

function onData() {
  applyNudges();
  ({ st: GS, ids: IDS } = foldLog(LOG));
  if (undoSeen === null && dataIn) undoSeen = IDS.at(-1) ?? '';
  EV = E.evaluate(GS, CLOCK);
  if (!pref.day) pref.day = defaultDay();
  renderAll();
  clearTimeout(simTimer);
  simTimer = setTimeout(runSim, 80);
}

function runSim() {
  const id = ++simSeq;
  SIM = SIM ? { ...SIM, stale: true } : null;
  renderChances();
  const players = playersArg();
  if (worker) worker.postMessage({ type: 'run', id, view: pref.view, gs: GS, clock: CLOCK, n: N_SIM, players });
  else setTimeout(() => { if (id === simSeq) { SIM = E.simulate(EV, N_SIM, 2027, players); renderChances(); renderGamesIfTbd(); } }, 0);
}

// goals per player from the entered goals that name a scorer
function scoredByPlayer() {
  const out = {};
  for (const g of Object.values(GS)) for (const x of g.goals || []) if (x.p && PNAME[x.p]) out[x.p] = (out[x.p] || 0) + 1;
  return out;
}
// two separate share sets: 'share' (fitted to bookmaker prices) for Book's thoughts, 'own' (club scoring only) for Our model
function playersArg() { return PLAYERS ? { list: PLAYERS.players.map(({ id, team, share, own }) => ({ id, team, share: pref.view === 'book' ? share : own ?? share })), scored: scoredByPlayer(), fullTeams: PLAYERS.fullTeams || [] } : null; }

function days() { return [...new Set(M.games.map((g) => g.date))].sort(); }
function defaultDay() {
  const open = EV.rows.find((r) => r.status !== 'final');
  return open ? open.g.date : days().at(-1);
}

// ------------------------------------------------------------------ rendering
function renderAll() { renderTop(); renderDays(); renderGames(); renderTables(); renderChances(); renderHistory(); renderUndo(); }

function renderTop() {
  document.title = t('title');
  $('#title').textContent = t('title');
  $('#sub').textContent = pref.view === 'book' ? t('subBook') : t('sub');
  $('#view').innerHTML = viewSeg();
  document.body.classList.toggle('book', pref.view === 'book');
  $('#oddsfmt').innerHTML = ['decimal', 'american'].map((o) => `<button data-act="odds" data-v="${o}" aria-pressed="${pref.odds === o}">${t(o)}</button>`).join('');
  $('#mlabel').textContent = t('margin');
  const mi = $('#margin');
  if (document.activeElement !== mi) mi.value = pref.margin;
  let sync;
  if (!store) sync = '';
  else if (store.mode === 'local') sync = `<span class="badge">${t('local')}</span>`;
  else {
    sync = `<span class="badge ${connected ? 'on' : ''}">${connected ? t('shared') : t('offline')}</span>`;
    sync += user ? ` <span class="badge">${esc(user.displayName || user.email || '')}</span> <button class="link" data-act="signout">${t('signout')}</button>`
      : ` <button class="pill" data-act="signin">${t('signin')}</button>`;
  }
  $('#sync').innerHTML = sync;
  $('#tz').textContent = `${t('times')} (${Intl.DateTimeFormat().resolvedOptions().timeZone}).`;
}

function viewSeg() {
  if (!EB) return '';
  return ['ours', 'book'].map((v) => `<button data-act="view" data-v="${v}" aria-pressed="${pref.view === v}">${t(v === 'ours' ? 'vOurs' : 'vBook')}</button>`).join('');
}

function renderDays() {
  $('#days').innerHTML = days().map((d) => {
    const rows = EV.rows.filter((r) => r.g.date === d);
    const nf = rows.filter((r) => r.status === 'final').length, nl = rows.filter((r) => r.status === 'live').length;
    const info = nl ? `<span class="dot"></span>${t('live')}` : `${nf}/${rows.length}`;
    return `<button data-act="day" data-v="${d}" aria-pressed="${pref.day === d}"><b>${fmtDay(d)}</b><small>${info}</small></button>`;
  }).join('');
}

function stageLabel(g) {
  if (g.stage === 'prelim') return `${t(g.group === 'A' ? 'groupA' : 'groupB')} · ${g.venue}`;
  return `${t(g.stage === 'final' ? 'finalG' : g.stage)} · ${g.venue}`;
}

// ---- handicap and total: lines are x.5 values; h is team 1's handicap (negative = team 1 gives goals)
const fmtH = (h) => (h > 0 ? `+${h}` : `−${-h}`);
function autoLines(r) {
  const mk = E.scoreMarkets(r.pre);                 // from the pre-game state, so lines do not jump during a game
  const fav1 = r.pre.win1 >= 0.5;
  let h = fav1 ? -1.5 : 1.5, best = 9;
  for (let k = 1.5; k <= 7.5; k += 1) {
    const q = fav1 ? E.pOver(mk.margin, k) : 1 - E.pOver(mk.margin, -k);
    if (Math.abs(q - 0.5) < best) { best = Math.abs(q - 0.5); h = fav1 ? -k : k; }
  }
  let tl = 6.5; best = 9;
  for (let n = 3.5; n <= 11.5; n += 1) { const q = E.pOver(mk.total, n); if (Math.abs(q - 0.5) < best) { best = Math.abs(q - 0.5); tl = n; } }
  return { h, t: tl };
}
function linesFor(r) { return { ...autoLines(r), ...(pref.lines[r.g.id] || {}) }; }
function moveLine(g, k, d) {
  const r = EV.rows.find((x) => x.g.id === g);
  const cur = linesFor(r);
  let v = cur[k] + d;
  if (k === 'h') { if (Math.abs(v) < 1) v += d; v = Math.max(-7.5, Math.min(7.5, v)); }
  else v = Math.max(0.5, Math.min(14.5, v));
  pref.lines[g] = { ...(pref.lines[g] || {}), [k]: v };
  localStorage.setItem('wjc.lines', JSON.stringify(pref.lines));
  renderGames();
}
function lineCtl(g, k, label) {
  return `<td class="ln"><button data-act="line" data-g="${g}" data-k="${k}" data-d="-1" aria-label="lower line">‹</button><span>${label}</span><button data-act="line" data-g="${g}" data-k="${k}" data-d="1" aria-label="raise line">›</button></td>`;
}
function scoreRows(r) {
  const L = linesFor(r), mk = r.mk;
  const ph1 = E.pOver(mk.margin, -L.h), po = E.pOver(mk.total, L.t);
  const cell = (p, q, lab) => `<td><b class="o">${priceQ(q)}</b><small>${lab} · ${pct(p)}</small></td>`;
  const qh = mq([ph1, 1 - ph1]), qt = mq([po, 1 - po]);
  return `<tr><th>${t('hcap')}</th>${cell(ph1, qh[0], `${r.t1} ${fmtH(L.h)}`)}${lineCtl(r.g.id, 'h', fmtH(L.h))}${cell(1 - ph1, qh[1], `${r.t2} ${fmtH(-L.h)}`)}</tr>
    <tr><th>${t('total')}</th>${cell(po, qt[0], `${t('over')} ${L.t}`)}${lineCtl(r.g.id, 't', L.t)}${cell(1 - po, qt[1], `${t('under')} ${L.t}`)}</tr>`;
}

// match markets: the margin is spread over the outcomes by the power method, as for the chances
const mq = (ps) => powerMargin(ps, pref.margin / 100);
function oddsCell(p, q) { return `<td><b class="o">${priceQ(q)}</b><small>${pct(p)}</small></td>`; }

function gameCard(r) {
  const g = r.g, ed = store && store.canEdit();
  const known = r.t1 && r.t2;
  const when = g.time_tbd ? `<span>${t('timeTbd')}</span>` : `<span>${fmtTime(g.utc)}</span>`;
  const badge = r.status === 'live' ? `<span class="tag live"><span class="dot"></span>${t('live')}</span>`
    : r.status === 'final' ? `<span class="tag">${t('final')}${r.dec !== 'REG' ? ` · ${t(r.dec === 'OT' ? 'ot' : 'so')}` : ''}</span>` : '';
  const head = `<div class="gh">${when}<span>${stageLabel(g)}</span>${badge}</div>`;
  if (!known) {
    const likely = SIM && SIM.pairs[g.id] ? SIM.pairs[g.id].slice(0, 2).map(([pr, p]) => {
      const [a, b] = pr.split('-');
      return `<span class="nw">${flag(a)} ${a} – ${b} ${flag(b)}</span> ${pct(p)}`;
    }).join(' · ') : t('computing');
    return `<article class="game tbd">${head}<div class="teams"><div class="tm"><b>${g.slot1}</b></div><div class="sc">–</div><div class="tm r"><b>${g.slot2}</b></div></div>
      <p class="likely">${t('likely')}: ${likely}</p>${r.orphan ? `<p class="warn">${t('orphan')}</p>` : ''}</article>`;
  }
  const rt = (c) => `${signed(r.before[c].m)} ± ${Math.sqrt(r.before[c].P).toFixed(2)}`;
  let score = '<span class="vs">–</span>', sub = '';
  if (r.status === 'final') { score = `${r.g1}<i>:</i>${r.g2}`; sub = r.dec === 'REG' ? '' : t(r.dec === 'OT' ? 'ot' : 'so'); }
  if (r.status === 'live') { score = `${r.s1}<i>:</i>${r.s2}`; sub = `${t('minute')} ${r.minute}${period(r.minute) === 'OT' ? ` · ${t('ot')}` : ` · P${period(r.minute)}`}`; }
  const P = r.status === 'live' ? r.live : r.pre;
  const teams = `<div class="teams"><div class="tm"><b>${flag(r.t1)}<span>${esc(team(r.t1))}</span></b><small>${r.t1} · ${rt(r.t1)}</small></div>
    <div class="sc">${score}<small>${sub}</small></div>
    <div class="tm r"><b><span>${esc(team(r.t2))}</span>${flag(r.t2)}</b><small>${r.t2} · ${rt(r.t2)}</small></div></div>`;
  let body = '';
  if (r.status === 'final') {
    body = `<p class="pre">${t('before')}: ${r.t1} ${pct(r.pre.win1)} · ${r.t2} ${pct(1 - r.pre.win1)}</p>`;
  } else {
    const showReg = !(r.status === 'live' && r.live.ot);
    body = `<div class="split" aria-hidden="true"><i style="width:${(P.win1 * 100).toFixed(1)}%"></i></div>
      <table class="mk"><thead><tr><th></th><th>${r.t1}</th><th>${showReg ? t('draw') : ''}</th><th>${r.t2}</th></tr></thead><tbody>
      ${(() => { const w = mq([P.win1, 1 - P.win1]), x = mq([P.rw1, P.tie, P.rw2]);
        return `<tr><th>${t('win')}</th>${oddsCell(P.win1, w[0])}<td></td>${oddsCell(1 - P.win1, w[1])}</tr>
      ${showReg ? `<tr><th>${t('reg')}</th>${oddsCell(P.rw1, x[0])}${oddsCell(P.tie, x[1])}${oddsCell(P.rw2, x[2])}</tr>` : ''}`; })()}
      ${scoreRows(r)}
      </tbody></table>
      ${r.status === 'live' ? `<p class="pre">${t('before')}: ${r.t1} ${pct(r.pre.win1)} · ${r.t2} ${pct(1 - r.pre.win1)}</p>` : ''}`;
  }
  let goals = '';
  if (r.status === 'live' && r.goals.length) {
    goals = `<ol class="goals">${[...r.goals].sort((a, b) => (a.min ?? 99) - (b.min ?? 99)).map((x) => `<li>${x.min != null ? `${x.min}′ ` : ''}${x.t === 1 ? r.t1 : r.t2}${x.p && PNAME[x.p] ? ` ${esc(PNAME[x.p].name)}` : ''}${ed ? ` <button class="x" data-act="ungoal" data-g="${g.id}" data-goal="${x.id}" aria-label="remove">×</button>` : ''}</li>`).join('')}</ol>`;
  }
  if (r.status === 'final') goals = finalScorers(r, ed);
  let ctl = '';
  if (ed) {
    if (r.status === 'scheduled') ctl = `<div class="eb"><button class="pill" data-act="live" data-g="${g.id}">${t('startLive')}</button><button class="pill" data-act="finaldlg" data-g="${g.id}">${t('enterFinal')}</button></div>`;
    if (r.status === 'live') {
      const m = r.minute;
      ctl = `<div class="lc"><button class="goal" data-act="goal" data-g="${g.id}" data-t="1">+1 ${r.t1}</button>
        <div class="clock"><label>${t('minute')}</label><div><button data-act="min" data-g="${g.id}" data-d="-1" aria-label="-1">−</button>
        <input type="number" inputmode="numeric" min="0" max="85" value="${m}" data-key="min-${g.id}" data-act="minset" data-g="${g.id}">
        <button data-act="min" data-g="${g.id}" data-d="1" aria-label="+1">+</button></div>
        <div class="qp">${[[0, 'P1'], [20, 'P2'], [40, 'P3'], [60, t('ot')]].map(([v, l]) => `<button data-act="minto" data-g="${g.id}" data-v="${v}" aria-pressed="${period(m) === period(v)}">${l}</button>`).join('')}</div></div>
        <button class="goal" data-act="goal" data-g="${g.id}" data-t="2">+1 ${r.t2}</button></div>
        <div class="eb"><button class="pill solid" data-act="finaldlg" data-g="${g.id}">${t('enterFinal')}</button><button class="link" data-act="reset" data-g="${g.id}">${t('reset')}</button></div>`;
    }
    if (r.status === 'final') ctl = `<div class="eb"><button class="pill" data-act="finaldlg" data-g="${g.id}">${t('editFinal')}</button><button class="link" data-act="reopen" data-g="${g.id}">${t('reopen')}</button><button class="link" data-act="reset" data-g="${g.id}">${t('reset')}</button></div>`;
  }
  return `<article class="game ${r.status}" data-g="${g.id}">${head}${teams}${body}${goals}${ctl}</article>`;
}

// goals that need a scorer: the shootout winner's extra goal has none
const goalsToName = (own, other, dec) => (own >= 0 ? own - (dec === 'SO' && own > other ? 1 : 0) : 0);

// scorers on a finished game's card: one line per team, players with their goals, and what is still missing
function finalScorers(r, ed) {
  if (!PLAYERS) return '';
  const gl = (GS[r.g.id] && GS[r.g.id].goals) || [], named = gl.filter((x) => x.p);
  if (!named.length && !ed) return '';
  const line = (side) => {
    const tm = side === 1 ? r.t1 : r.t2, need = side === 1 ? goalsToName(r.g1, r.g2, r.dec) : goalsToName(r.g2, r.g1, r.dec);
    if (!need) return { html: '', miss: 0 };
    const c = {}; for (const x of named) if (x.t === side) c[x.p] = (c[x.p] || 0) + 1;
    const miss = need - Object.values(c).reduce((a, x) => a + x, 0);
    const who = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${esc(PNAME[p] ? PNAME[p].name : t('fsOther'))}${n > 1 ? ` <b>×${n}</b>` : ''}`);
    if (miss > 0) who.push(`<em>${t('scMissing').replace('{n}', miss)}</em>`);
    return { html: `<li>${flag(tm)}<span>${who.join(', ')}</span></li>`, miss };
  };
  const a = line(1), b = line(2);
  if (!a.html && !b.html) return '';
  if (!named.length) return `<p class="scst miss">${t('scNone')}</p>`;
  return `<ul class="fsl">${a.html}${b.html}</ul>${a.miss <= 0 && b.miss <= 0 ? `<p class="scst ok">✓ ${t('scAll')}</p>` : ''}`;
}

function renderGames() {
  const box = $('#games');
  const a = document.activeElement, key = a && a.dataset ? a.dataset.key : null;
  box.innerHTML = EV.rows.filter((r) => r.g.date === pref.day).map(gameCard).join('');
  if (key) { const el = box.querySelector(`[data-key="${key}"]`); if (el) el.focus(); }
}

// the simulation only changes the 'most likely' line of knockout games whose teams are not known yet
function renderGamesIfTbd() {
  if (EV.rows.some((r) => r.g.date === pref.day && !(r.t1 && r.t2))) renderGames();
}

function table(group) {
  const now = pref.withLive && EV.anyLive;
  const rows = (now ? EV.tablesNow : EV.tables)[group];
  const live = new Set(EV.rows.filter((r) => r.status === 'live' && r.g.group === group).flatMap((r) => [r.t1, r.t2]));
  return `<div class="tw"><h3>${t(group === 'A' ? 'groupA' : 'groupB')}</h3><table class="st"><thead><tr><th>#</th><th>Team</th>
    <th>${t('gp')}</th><th>${t('w')}</th><th>${t('otw')}</th><th>${t('otl')}</th><th>${t('l')}</th><th>${t('goals')}</th><th>${t('pts')}</th></tr></thead><tbody>
    ${rows.map((x, i) => `<tr class="${i < 4 ? 'q' : 'rel'}"><td>${i + 1}</td><td><b class="tn">${flag(x.team)}${esc(team(x.team))}</b>${now && live.has(x.team) ? ' <span class="dot"></span>' : ''}</td>
      <td>${x.gp}</td><td>${x.w}</td><td>${x.otw}</td><td>${x.otl}</td><td>${x.l}</td><td>${x.gf}:${x.ga}</td><td><b>${x.pts}</b></td></tr>`).join('')}
    </tbody></table></div>`;
}

function renderTables() {
  $('#stTitle').textContent = t('standings');
  $('#stNote').textContent = t('standNote');
  $('#withLive').innerHTML = EV.anyLive ? `<label class="chk"><input type="checkbox" data-act="withlive" ${pref.withLive ? 'checked' : ''}> ${t('withLive')}</label>` : '';
  $('#tables').innerHTML = table('A') + table('B');
}

function nudgeCtl(k) {
  const v = +NUDGE[k] || 0, edit = store && store.canEdit();
  if (!edit && !v) return '';
  const tag = v ? `<i class="adj" title="${t('adjTip')}">adj ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}</i>` : '';
  if (!edit) return `<div class="nd">${tag}</div>`;
  return `<div class="nd"><button data-act="nudge" data-k="${k}" data-d="-0.05" aria-label="${t('nudgeDown')}">−</button><button data-act="nudge" data-k="${k}" data-d="0.05" aria-label="${t('nudgeUp')}">+</button>${tag}${v ? `<button class="link" data-act="nudge" data-k="${k}" data-d="0">${t('nudgeReset')}</button>` : ''}</div>`;
}

function goalClick(g, side) {
  const row = EV.rows.find((r) => r.g.id === g), tm = side === 1 ? row.t1 : row.t2;
  const list = PLAYERS ? PLAYERS.players.filter((q) => q.team === tm) : [];
  if (!list.length) { act(() => store.add({ a: 'goal', g, t: side, min: CLOCK[g] ?? 0 })); return; }
  const d = $('#sdlg');
  d.dataset.g = g; d.dataset.t = side;
  $('#sdlgT').innerHTML = `${flag(tm)} ${t('whoScored')} · ${esc(team(tm))} ${CLOCK[g] ?? 0}′`;
  const sur = (n) => n.split(' ').slice(1).join(' ') || n;
  const grp = (pos, lab) => { const g = list.filter((q) => (q.pos || 'F') === pos).sort((x, y) => sur(x.name).localeCompare(sur(y.name)));
    return g.length ? `<p class="sg">${lab}</p>${g.map((q) => `<button type="button" class="pill" data-act="scorer" data-p="${q.id}">${esc(q.name)}${u18(q)}</button>`).join('')}` : ''; };
  $('#slist').innerHTML = grp('F', t('forwards')) + grp('D', t('defence'))
    + `<p class="sg"></p><button type="button" class="pill other" data-act="scorer" data-p="">${t('otherScorer')}</button>`;
  d.showModal();
}

function scorerMargin(k, ps, q) {                         // the field next to the title, and the margin in force now
  const el = $(`#margin${k}`);
  if (document.activeElement !== el) el.value = pref[`margin${k}`];
  $(`#now${k}`).textContent = SIM.stale ? '' : t('marginNow').replace('{x}', nowMargin(ps, q));
}

function renderScorers(C) {
  const box = $('#tsBox');
  const xb = document.querySelector('.xl[data-v="ts"]'), xt = document.querySelector('.xl[data-v="tt"]');
  xb.hidden = xt.hidden = !(PLAYERS && SIM && SIM.topScorer);
  for (const el of document.querySelectorAll('.smg')) { el.hidden = xb.hidden; el.querySelector('span').textContent = t('marginStart'); }
  if (!PLAYERS || !SIM || !SIM.topScorer) { box.innerHTML = ''; $('#tsTitle').textContent = ''; $('#tsNote').textContent = ''; return; }
  $('#tsTitle').textContent = t('tsTitle');
  $('#tsNote').textContent = t(pref.view === 'book' ? 'tsNoteBook' : 'tsNoteOurs');
  const T = SIM.topScorer, sc = scoredByPlayer(), ids = PLAYERS.players.map((q) => q.id);
  const ps = ids.map((id) => T[id] || 0), q = scorerQ(ps, pref.marginTs / 100);
  scorerMargin('Ts', ps, q);
  const rows = ids.map((id, i) => ({ id, p: ps[i], q: q[i] })).sort((x, y) => y.p - x.p || (sc[y.id] || 0) - (sc[x.id] || 0)).slice(0, 60);
  box.innerHTML = `<table class="gw ts ${SIM.stale ? 'stale' : ''}"><thead><tr><th>${t('player')}</th><th>${t('goalsSoFar')}</th><th></th></tr></thead><tbody>${rows.map((r) => { const pl = PNAME[r.id];
    return `<tr><td><div class="tn">${flag(pl.team)}<div><b>${esc(pl.name)}</b>${u18(pl)}<small>${pl.team}</small></div></div></td><td class="gs">${sc[r.id] || 0}</td>
      <td>${r.p >= 0.001 && r.p < 1 ? `<b class="o">${priceQ(r.q)}</b>` : '<b class="o none">—</b>'}<small>${pct(r.p)}</small></td></tr>`; }).join('')}</tbody></table>`;
  renderTeamScorers();
}

// each team's own top scorer (tabs by team); margin spread within the team's market like the other outrights
function renderTeamScorers() {
  const box = $('#ttBox');
  if (!PLAYERS || !SIM || !SIM.teamTop) { box.innerHTML = ''; $('#ttTitle').textContent = ''; return; }
  $('#ttTitle').textContent = t('ttTitle');
  const teams = Object.keys(SIM.teamTop).sort((x, y) => M.teams[x].group.localeCompare(M.teams[y].group) || M.teams[x].seed - M.teams[y].seed);
  if (!teams.includes(pref.tsTeam)) pref.tsTeam = teams[0];
  const T = SIM.teamTop[pref.tsTeam], sc = scoredByPlayer();
  const ids = PLAYERS.players.filter((q) => q.team === pref.tsTeam).map((q) => q.id), ps = ids.map((id) => T[id] || 0);   // the whole squad
  const q = scorerQ(ps, pref.marginTt / 100, pref.tsTeam);
  scorerMargin('Tt', ps, q);
  const rows = ids.map((id, i) => ({ id, p: ps[i], q: q[i] })).sort((x, y) => y.p - x.p || (sc[y.id] || 0) - (sc[x.id] || 0));
  const tabs = `<div class="seg lite tt">${teams.map((k) => `<button data-act="tsteam" data-v="${k}" aria-pressed="${k === pref.tsTeam}">${flag(k)} ${k}</button>`).join('')}</div>`;
  box.innerHTML = tabs + `<table class="gw ts ${SIM.stale ? 'stale' : ''}"><thead><tr><th>${t('player')}</th><th>${t('goalsSoFar')}</th><th></th></tr></thead><tbody>${rows.map((r) => { const pl = PNAME[r.id];
    return `<tr><td><b>${esc(pl.name)}</b>${u18(pl)}<small>${pl.pos === 'D' ? t('defShort') : t('fwdShort')}</small></td><td class="gs">${sc[r.id] || 0}</td>
      <td>${r.p >= 0.001 && r.p < 1 ? `<b class="o">${priceQ(r.q)}</b>` : '<b class="o none">—</b>'}<small>${pct(r.p)}</small></td></tr>`; }).join('')}</tbody></table>`;
}

const OUT_COLS = ['gold', 'final', 'medal', 'SF', 'QF', 'first', 'relegated'];
const outHead = () => ({ first: t('first'), QF: t('QF'), SF: t('SF'), final: t('finalC'), gold: t('gold'), medal: t('medal'), relegated: t('relegated') });

// ---------- Excel export: the same numbers as the tables, decimal odds, probabilities as numbers ----------
const r2 = (x) => Math.round(x * 100) / 100, r4 = (x) => Math.round(x * 1e4) / 1e4;
const xlP = (p) => ({ v: r4(p), s: 'pct' });
const xlO = (p, q) => [{ v: p > 0 && p < 1 ? r2(1 / p) : null, s: 'odds' }, { v: q > 0 && q < 1 && p > 0 && p < 1 ? r2(1 / q) : null, s: 'odds' }];
const H = (...xs) => xs.map((v) => ({ v, s: 'h' }));
function xlTop(title, margin = null) {
  return [[{ v: `World Juniors 2027 · ${title}`, s: 'b' }], [`View: ${pref.view === 'book' ? "Book's thoughts" : 'Our model'}`],
    [`Margin: ${margin ?? pref.marginOut} % at the start of the tournament, shrinking as teams and players drop out} (power method). Fair = 1 / probability; Odds = with margin.`],
    [`Exported ${new Date().toLocaleString('en-GB')}; ${N_SIM.toLocaleString('en-GB')} simulated tournaments; results and goals entered so far are included.`], []];
}
function xlChances() {
  const C = SIM.chances, Q = impliedOut(C, OUT_COLS), head = outHead();
  const order = Object.keys(C).sort((a, b) => C[b].gold - C[a].gold || C[b].medal - C[a].medal || C[b].SF - C[a].SF || C[a].relegated - C[b].relegated);
  const top = xlTop(t('chances'));
  return { name: 'Tournament', freeze: top.length + 1, cols: [16, 6, 6, 8, 6, ...OUT_COLS.flatMap(() => [9, 8, 8])],
    rows: [...top, H('Team', 'Code', 'Group', 'Rating', '±', ...OUT_COLS.flatMap((c) => [`${head[c]} %`, `${head[c]} fair`, `${head[c]} odds`])),
      ...order.map((k) => [team(k), k, M.teams[k].group, { v: r2(EV.ratings[k].m), s: 'odds' }, { v: r2(Math.sqrt(EV.ratings[k].P)), s: 'odds' },
        ...OUT_COLS.flatMap((c) => [xlP(C[k][c]), ...xlO(C[k][c], Q[k][c])])])] };
}
function xlGroupWinner() {
  const C = SIM.chances, Q = impliedOut(C, OUT_COLS), top = xlTop(t('gwTitle'));
  const ks = Object.keys(C).sort((a, b) => M.teams[a].group.localeCompare(M.teams[b].group) || C[b].first - C[a].first);
  return { name: 'Group winner', freeze: top.length + 1, cols: [7, 16, 6, 9, 8, 8],
    rows: [...top, H('Group', 'Team', 'Code', 'Win %', 'Fair', 'Odds'), ...ks.map((k) => [M.teams[k].group, team(k), k, xlP(C[k].first), ...xlO(C[k].first, Q[k].first)])] };
}
const plCols = (pl, sc) => [pl.name, pl.team, pl.pos === 'D' ? 'D' : 'F', pl.born ?? null, isU18(pl) ? 'U18' : null, sc[pl.id] || 0];
function xlTopScorer() {
  const T = SIM.topScorer, sc = scoredByPlayer(), ids = PLAYERS.players.map((q) => q.id);
  const ps = ids.map((id) => T[id] || 0), q = scorerQ(ps, pref.marginTs / 100);
  const rows = ids.map((id, i) => ({ id, p: ps[i], q: q[i] })).filter((r) => r.p > 0 || sc[r.id]).sort((x, y) => y.p - x.p || (sc[y.id] || 0) - (sc[x.id] || 0));
  const top = xlTop(t('tsTitle'), pref.marginTs);
  return { name: 'Top goalscorer', freeze: top.length + 1, cols: [6, 28, 6, 5, 6, 5, 7, 9, 8, 8],
    rows: [...top, H('Rank', 'Player', 'Team', 'Pos', 'Born', 'U18', 'Goals', 'Win %', 'Fair', 'Odds'),
      ...rows.map((r, i) => [i + 1, ...plCols(PNAME[r.id], sc), xlP(r.p), ...xlO(r.p, r.q)])] };
}
function xlTeamScorers() {
  const sc = scoredByPlayer(), top = xlTop(t('ttTitle'), pref.marginTt), out = [];
  const teams = Object.keys(SIM.teamTop).sort((x, y) => M.teams[x].group.localeCompare(M.teams[y].group) || M.teams[x].seed - M.teams[y].seed);
  for (const k of teams) {
    const T = SIM.teamTop[k], ids = PLAYERS.players.filter((x) => x.team === k).map((x) => x.id), ps = ids.map((id) => T[id] || 0);
    const q = scorerQ(ps, pref.marginTt / 100, k);
    ids.map((id, i) => ({ id, p: ps[i], q: q[i] })).sort((x, y) => y.p - x.p)
      .forEach((r, i) => out.push([i + 1, ...plCols(PNAME[r.id], sc), xlP(r.p), ...xlO(r.p, r.q)]));
  }
  return { name: 'Top scorer by team', freeze: top.length + 1, cols: [6, 28, 6, 5, 6, 5, 7, 9, 8, 8],
    rows: [...top, H('Rank', 'Player', 'Team', 'Pos', 'Born', 'U18', 'Goals', 'Win %', 'Fair', 'Odds'), ...out] };
}
function exportXlsx(kind) {
  if (!SIM || (kind !== 'ch' && kind !== 'gw' && (!PLAYERS || !SIM.topScorer))) { alert(t('xlWait')); return; }
  const make = { ch: xlChances, gw: xlGroupWinner, ts: xlTopScorer, tt: xlTeamScorers };
  const list = kind === 'all' ? ['ch', 'gw', ...(PLAYERS && SIM.topScorer ? ['ts', 'tt'] : [])] : [kind];
  const d = new Date(), z = (x) => String(x).padStart(2, '0');
  const stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
  const name = { ch: 'tournament', gw: 'group-winner', ts: 'top-goalscorer', tt: 'top-goalscorer-by-team', all: 'outrights' }[kind];
  downloadXlsx(`wjc2027-${name}-${pref.view === 'book' ? 'book' : 'model'}-${stamp}.xlsx`, list.map((k) => make[k]()));
}

function renderChances() {
  $('#chTitle').textContent = t('chances');
  $('#chNote').textContent = t('chNote').replace('{n}', N_SIM.toLocaleString(pref.lang)) + (pref.view === 'book' ? ` ${t('chNoteBook')}` : '');
  $('#view2').innerHTML = viewSeg();
  $('#mlabelOut').textContent = t('marginStart');
  const mo = $('#marginOut');
  if (document.activeElement !== mo) mo.value = pref.marginOut;
  const box = $('#chances');
  if (!SIM) { box.innerHTML = `<p class="mut">${t('computing')}</p>`; return; }
  const cols = OUT_COLS, head = outHead();
  const C = SIM.chances, Q = impliedOut(C, cols);
  $('#nowOut').textContent = SIM.stale ? '' : t('goldNow').replace('{x}', nowMargin(Object.values(C).map((c) => c.gold), Object.values(Q).map((q) => q.gold)));
  const order = Object.keys(C).sort((a, b) => C[b].gold - C[a].gold || C[b].medal - C[a].medal || C[b].SF - C[a].SF || C[a].relegated - C[b].relegated);
  box.innerHTML = `<table class="ch ${SIM.stale ? 'stale' : ''}"><thead><tr><th>Team</th><th>${t('rating')}</th>${cols.map((c) => `<th>${head[c]}</th>`).join('')}</tr></thead><tbody>
    ${order.map((k) => `<tr><td><div class="tn">${flag(k)}<div><b>${esc(team(k))}</b><small>${k} · ${M.teams[k].group}</small></div></div></td>
      <td>${pref.view === 'book' ? nudgeCtl(k) : ''}${signed(EV.ratings[k].m)}<small>± ${Math.sqrt(EV.ratings[k].P).toFixed(2)}</small></td>
      ${cols.map((c) => `<td class="${C[k][c] === 1 ? 'sure' : ''}">${C[k][c] >= 0.001 && C[k][c] < 1 ? `<b class="o">${priceQ(Q[k][c])}</b>` : '<b class="o none">—</b>'}<small>${pct(C[k][c])}</small></td>`).join('')}</tr>`).join('')}
    </tbody></table>`;
  // Group winner market: same numbers as the 'first in group' column, one list per group, margin spread per group
  $('#gwTitle').textContent = t('gwTitle');
  for (const b of document.querySelectorAll('button.xl')) b.textContent = b.dataset.v === 'all' ? t('xlAll') : t('xl');
  const groups = [...new Set(Object.values(M.teams).map((x) => x.group))].sort();
  $('#gwin').innerHTML = groups.map((g) => {
    const ks = Object.keys(C).filter((k) => M.teams[k].group === g).sort((a, b) => C[b].first - C[a].first || M.teams[a].seed - M.teams[b].seed);
    return `<table class="gw ${SIM.stale ? 'stale' : ''}"><caption>${t('group')} ${g}</caption><tbody>${ks.map((k) => `<tr><td><div class="tn">${flag(k)}<div><b>${esc(team(k))}</b></div></div></td>
      <td>${C[k].first > 0 && C[k].first < 1 ? `<b class="o">${priceQ(Q[k].first)}</b>` : '<b class="o none">—</b>'}<small>${pct(C[k].first)}</small></td></tr>`).join('')}</tbody></table>`;
  }).join('');
  renderScorers(C);
}

const scCount = (e) => { try { const L = JSON.parse(e.sc); return L.length ? ` · ${t('fsCount').replace('{a}', L.filter((x) => x[1]).length).replace('{b}', L.length)}` : ''; } catch { return ''; } };

function label(id) {
  const e = LOG[id], g = gameById[e.g];
  if (!g) return '';
  const row = EV.rows.find((r) => r.g.id === e.g);
  const A = row.t1 || g.slot1, B = row.t2 || g.slot2;
  const m = `${A}–${B}`;
  switch (e.a) {
    case 'live': return `${t('hLive')}: ${m}`;
    case 'goal': return `${t('hGoal')} ${e.t === 1 ? A : B}${e.p && PNAME[e.p] ? ` (${PNAME[e.p].name})` : ''}, ${e.min}′ · ${m}`;
    case 'ungoal': return `${t('hUngoal')} · ${m}`;
    case 'final': return `${t('hFinal')}: ${A} ${e.g1}:${e.g2} ${B}${e.dec !== 'REG' ? ` ${t(e.dec === 'OT' ? 'ot' : 'so')}` : ''}${scCount(e)}`;
    case 'reopen': return `${t('hReopen')}: ${m}`;
    case 'reset': return `${t('hReset')}: ${m}`;
    default: return '';
  }
}

const ago = (ts) => (typeof ts === 'number' ? new Intl.DateTimeFormat(pref.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(ts)) : '');
const who = (e) => (store && store.mode === 'shared' ? (e.by && e.by === store.me ? t('you') : t('other')) : '');

function renderHistory() {
  $('#hTitle').textContent = t('history');
  $('#hNote').textContent = t('histNote');
  const ids = [...IDS].reverse().slice(0, 60);
  $('#hist').innerHTML = ids.length ? `<ol>${ids.map((id, i) => `<li><span>${esc(label(id))}${i === 0 && store && store.canEdit() ? ` <button class="link" data-act="undo" data-id="${id}">${t('undoLast')}</button>` : ''}</span><small>${ago(LOG[id].ts)}${who(LOG[id]) ? ` · ${who(LOG[id])}` : ''}</small></li>`).join('')}</ol>` : `<p class="mut">${t('nothing')}</p>`;
}

// the bar at the bottom shows a new change for a few seconds; after that Undo stays next to the newest line of 'Changes'
const UNDO_MS = 8000;
let undoSeen = null, undoShown = null, undoTimer = null, dataIn = false;      // changes already there when the page opens are not announced
function hideUndo() { undoShown = null; clearTimeout(undoTimer); $('#undo').hidden = true; }
function renderUndo() {
  const bar = $('#undo'), id = IDS.at(-1) ?? '';
  if (undoSeen !== null && id > undoSeen) { undoShown = id; clearTimeout(undoTimer); undoTimer = setTimeout(hideUndo, UNDO_MS); }
  if (undoSeen !== null) undoSeen = id;
  if (!(store && store.canEdit()) || !id || undoShown !== id) { hideUndo(); return; }
  bar.hidden = false;
  bar.innerHTML = `<span>${esc(label(id))}</span><button class="pill solid" data-act="undo" data-id="${id}">${t('undo')}</button><button class="x" data-act="undohide" aria-label="${t('close')}" title="${t('close')}">×</button>`;
}

function renderAbout() {
  $('#aTitle').textContent = t('about');
  $('#about').innerHTML = ['about1', 'about2', 'about2b', 'about3', 'about4', 'about4b', 'about5'].map((k) => `<p>${esc(t(k))}</p>`).join('');
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}

// ------------------------------------------------------------------ final-score dialog
let dlgGame = null;
// scorer lines of the final-score window: FS[side] = [{p, min}], p '' = not named yet, 'other' = not in the squad list
let FS = { 1: [], 2: [] };
const fsDec = () => $('#dlg').querySelector('input[name=dec]:checked')?.value || 'REG';
function fsNeed(side) {
  const g1 = parseInt($('#f1').value, 10), g2 = parseInt($('#f2').value, 10);
  return Math.min(40, side === 1 ? goalsToName(g1, g2, fsDec()) : goalsToName(g2, g1, fsDec()));
}
function renderFS() {
  const box = $('#fsc');
  if (!PLAYERS || !dlgGame) { box.innerHTML = ''; return; }
  const key = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
  const sur = (n) => n.split(' ').slice(1).join(' ') || n;
  const col = (side) => {
    const tm = side === 1 ? dlgGame.t1 : dlgGame.t2, need = fsNeed(side), L = FS[side];
    while (L.length < need) L.push({ p: '' });
    while (L.length > need) { const i = L.findLastIndex((x) => !x.p); if (i < 0) break; L.splice(i, 1); }
    const named = L.filter((x) => x.p).length, over = L.length - need;
    const list = PLAYERS.players.filter((q) => q.team === tm).sort((x, y) => sur(x.name).localeCompare(sur(y.name)));
    const opts = (p) => { const o = (pos, lab) => `<optgroup label="${lab}">${list.filter((q) => (q.pos || 'F') === pos).map((q) => `<option value="${q.id}"${q.id === p ? ' selected' : ''}>${esc(q.name)}${isU18(q) ? ' · U18' : ''}</option>`).join('')}</optgroup>`;
      return `<option value="">— ${t('fsPick')} —</option>${o('F', t('forwards'))}${o('D', t('defence'))}<option value="other"${p === 'other' ? ' selected' : ''}>${t('fsOther')}</option>`; };
    const st = over > 0 ? `<em class="bad">${t('fsOver').replace('{a}', L.length).replace('{b}', need).replace('{c}', over)}</em>`
      : need ? `<em class="${named === need ? 'ok' : 'miss'}">${named === need ? '✓ ' : ''}${t('fsCount').replace('{a}', named).replace('{b}', need)}</em>` : `<em>${t('fsNone')}</em>`;
    return `<div><p class="fst">${flag(tm)} <b>${tm}</b> ${st}</p>${L.map((x, i) => `<div class="fsr ${x.p ? 'on' : ''} ${i >= need ? 'bad' : ''}"><i>${i + 1}</i>
      <select data-side="${side}" data-i="${i}" data-key="fs-${side}-${i}" aria-label="${tm} ${i + 1}: ${t('fsPick')}">${opts(x.p)}</select>
      ${x.min != null ? `<small>${x.min}′</small>` : ''}<button type="button" class="x" data-act="fsdel" data-side="${side}" data-i="${i}" aria-label="${t('fsDel')}" title="${t('fsDel')}" ${x.p ? '' : 'disabled'}>×</button></div>`).join('')}
      <button type="button" class="link" data-act="fsadd" data-side="${side}">${t('fsAdd')}</button></div>`;
  };
  const so = fsDec() === 'SO' && fsNeed(1) + fsNeed(2) >= 0;
  box.innerHTML = `<p class="fsh"><b>${t('fsTitle')}</b> <span>${so ? t('fsSO') : t('fsHint')}</span></p><div class="fsg">${col(1)}${col(2)}</div>`;
  if (key) { const el = box.querySelector(`[data-key="${key}"]`); if (el) el.focus(); }
}

function openFinal(id) {
  const r = EV.rows.find((x) => x.g.id === id);
  dlgGame = r;
  const d = $('#dlg');
  $('#dlgT').textContent = `${team(r.t1)} – ${team(r.t2)}`;
  $('#l1').textContent = r.t1; $('#l2').textContent = r.t2;
  const s1 = r.status === 'final' ? r.g1 : r.status === 'live' ? r.s1 : '';
  const s2 = r.status === 'final' ? r.g2 : r.status === 'live' ? r.s2 : '';
  $('#f1').value = s1; $('#f2').value = s2;
  const dec = r.status === 'final' ? r.dec : r.status === 'live' && r.minute >= 60 ? 'OT' : 'REG';
  d.querySelectorAll('input[name=dec]').forEach((x) => { x.checked = x.value === dec; });
  $('#decL').textContent = t('decided');
  $('#dREG').textContent = t('regWon'); $('#dOT').textContent = t('otWon'); $('#dSO').textContent = 'shootout';
  $('#fok').textContent = t('save'); $('#fcancel').textContent = t('cancel');
  $('#ferr').textContent = '';
  const gl = (GS[id] && GS[id].goals) || [];
  for (const side of [1, 2]) FS[side] = gl.filter((x) => x.t === side).sort((a, b) => (a.min ?? 99) - (b.min ?? 99)).map((x) => ({ p: x.p || '', min: x.min }));
  renderFS();
  d.showModal();
  $('#f1').focus();
}

function saveFinal(ev) {
  ev.preventDefault();
  const g1 = parseInt($('#f1').value, 10), g2 = parseInt($('#f2').value, 10);
  const dec = $('#dlg').querySelector('input[name=dec]:checked').value;
  if (!(g1 >= 0 && g2 >= 0)) { $('#ferr').textContent = t('errNum'); return; }
  if (dec === 'REG' && g1 === g2) { $('#ferr').textContent = t('errReg'); return; }
  if (dec !== 'REG' && Math.abs(g1 - g2) !== 1) { $('#ferr').textContent = t('errOt'); return; }
  renderFS();
  if (PLAYERS && [1, 2].some((s) => FS[s].length > fsNeed(s))) { $('#ferr').textContent = t('errSc'); return; }
  const sc = PLAYERS ? { sc: JSON.stringify([1, 2].flatMap((s) => FS[s].map((x) => [s, x.p || '', x.min ?? null]))) } : {};
  $('#dlg').close();
  act(() => store.add({ a: 'final', g: dlgGame.g.id, g1, g2, dec, ...sc }));
}

// ------------------------------------------------------------------ events
function setScorerMargin(el) {
  pref[el.id] = Math.min(100, Math.max(0, +el.value || 0));
  localStorage.setItem(`wjc.${el.id}`, pref[el.id]);
  if (SIM) renderScorers(SIM.chances);
}

function setMinute(g, v) {
  const m = Math.max(0, Math.min(85, Math.round(v)));
  act(() => store.clock(g, m));
}

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (!b || b.tagName === 'INPUT') return;
  const a = b.dataset.act, g = b.dataset.g;
  switch (a) {
    case 'view': if (EB) { pref.view = b.dataset.v; localStorage.setItem('wjc.view.v2', pref.view); E = pref.view === 'book' ? EB : EO; SIM = null; onData(); } break;
    case 'odds': pref.odds = b.dataset.v; localStorage.setItem('wjc.odds', pref.odds); renderAll(); break;
    case 'day': pref.day = b.dataset.v; renderDays(); renderGames(); break;
    case 'signin': $('#lerr').textContent = ''; $('#ldlg').showModal(); break;
    case 'signout': act(() => store.signOut()); break;
    case 'live': act(() => store.add({ a: 'live', g })); break;
    case 'goal': goalClick(g, +b.dataset.t); break;
    case 'scorer': { const d = $('#sdlg'); const p = b.dataset.p; d.close(); act(() => store.add({ a: 'goal', g: d.dataset.g, t: +d.dataset.t, min: CLOCK[d.dataset.g] ?? 0, ...(p ? { p } : {}) })); break; }
    case 'ungoal': act(() => store.add({ a: 'ungoal', g, goal: b.dataset.goal })); break;
    case 'min': setMinute(g, (CLOCK[g] ?? 0) + +b.dataset.d); break;
    case 'minto': setMinute(g, +b.dataset.v); break;
    case 'line': moveLine(g, b.dataset.k, +b.dataset.d); break;
    case 'xlsx': exportXlsx(b.dataset.v); break;
    case 'tsteam': pref.tsTeam = b.dataset.v; localStorage.setItem('wjc.tsTeam', pref.tsTeam); renderTeamScorers(); break;
    case 'nudge': { const k = b.dataset.k, d = +b.dataset.d; const v = d ? Math.round(((+NUDGE[k] || 0) + d) * 100) / 100 : 0; act(() => store.nudge(k, Math.abs(v) < 1e-9 ? 0 : Math.max(-3, Math.min(3, v)))); break; }
    case 'finaldlg': openFinal(g); break;
    case 'fsdel': { const L = FS[b.dataset.side]; L[+b.dataset.i] = { ...L[+b.dataset.i], p: '' }; $('#ferr').textContent = ''; renderFS(); break; }
    case 'fsadd': { const f = $(b.dataset.side === '1' ? '#f1' : '#f2'), o = $(b.dataset.side === '1' ? '#f2' : '#f1'); f.value = Math.min(40, (parseInt(f.value, 10) || 0) + 1); if (o.value === '') o.value = 0; renderFS(); break; }
    case 'reopen': act(() => store.add({ a: 'reopen', g })); break;
    case 'reset': if (confirm(t('confirmReset'))) act(() => store.add({ a: 'reset', g })); break;
    case 'undohide': hideUndo(); break;
    case 'undo': act(() => store.remove(b.dataset.id)); break;
    default: break;
  }
});

// margins: saved and applied while typing, not only when the field loses focus
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if ((el.id === 'marginTs' || el.id === 'marginTt') && el.value !== '' && Number.isFinite(+el.value)) { setScorerMargin(el); return; }
  if ((el.id !== 'margin' && el.id !== 'marginOut') || el.value === '' || !Number.isFinite(+el.value)) return;
  if (el.id === 'margin') { pref.margin = Math.min(30, Math.max(0, +el.value)); localStorage.setItem('wjc.margin.v2', pref.margin); renderGames(); }
  else { pref.marginOut = Math.min(60, Math.max(0, +el.value)); localStorage.setItem('wjc.marginOut.v2', pref.marginOut); renderChances(); }
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.dataset.act === 'minset') setMinute(el.dataset.g, +el.value || 0);
  if (el.dataset.act === 'withlive') { pref.withLive = el.checked; localStorage.setItem('wjc.withLive', el.checked ? '1' : '0'); renderTables(); }
  if (el.id === 'margin') {
    pref.margin = Math.min(30, Math.max(0, +el.value || 0));
    el.value = pref.margin;
    localStorage.setItem('wjc.margin.v2', pref.margin);
    renderGames();
  }
  if (el.id === 'marginTs' || el.id === 'marginTt') { setScorerMargin(el); el.value = pref[el.id]; }
  if (el.id === 'marginOut') {
    pref.marginOut = Math.min(60, Math.max(0, +el.value || 0));
    el.value = pref.marginOut;
    localStorage.setItem('wjc.marginOut.v2', pref.marginOut);
    renderChances();
  }
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.act === 'minset') ev.target.blur();
});

// ------------------------------------------------------------------ start
async function main() {
  M = await (await fetch('data/model.json', { cache: 'no-cache' })).json();
  EO = makeEngine(M);
  try {
    const b = await fetch('data/book.json', { cache: 'no-cache' });
    if (b.ok) { const bj = await b.json(); MB = { ...M, teams: Object.fromEntries(Object.entries(M.teams).map(([k, v]) => [k, { ...v, ...bj.teams[k] }])) }; EB = makeEngine(MB); }
  } catch { EB = null; }
  try {
    const pr = await fetch('data/players.json', { cache: 'no-cache' });
    if (pr.ok) { PLAYERS = await pr.json(); for (const q of PLAYERS.players) PNAME[q.id] = q; }
  } catch { PLAYERS = null; }
  try { const br = await fetch('data/scorer_base.json', { cache: 'no-cache' }); if (br.ok) BASE = await br.json(); } catch { BASE = null; }
  if (!EB) pref.view = 'ours';
  E = pref.view === 'book' ? EB : EO;
  for (const g of M.games) gameById[g.id] = g;
  EV = E.evaluate({}, {});
  pref.day = null;
  try {
    worker = new Worker(new URL('./sim-worker.js', import.meta.url), { type: 'module' });
    worker.postMessage({ type: 'init', M, MB });
    worker.onmessage = (e) => { if (e.data.id === simSeq) { SIM = e.data; renderChances(); renderGamesIfTbd(); } };
    worker.onerror = () => { worker = null; runSim(); };
  } catch { worker = null; }
  $('#dlgform').addEventListener('submit', saveFinal);
  $('#dlgform').addEventListener('input', (ev) => { const x = ev.target; $('#ferr').textContent = '';
    if (x.tagName === 'SELECT') FS[x.dataset.side][+x.dataset.i].p = x.value;
    renderFS(); });
  $('#fcancel').addEventListener('click', () => $('#dlg').close());
  $('#lcancel').addEventListener('click', () => $('#ldlg').close());
  $('#lgoogle').addEventListener('click', async () => {
    try { await store.signIn(); $('#ldlg').close(); } catch (err) { console.error(err); $('#lerr').textContent = 'Google sign-in failed.'; }
  });
  $('#lform').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#lerr').textContent = '';
    try { await store.signInPw($('#lemail').value.trim(), $('#lpass').value); $('#lpass').value = ''; $('#ldlg').close(); }
    catch (err) { console.error(err.code); $('#lerr').textContent = 'Wrong login or password.'; }
  });
  renderAbout();
  if (firebaseConfig && !new URLSearchParams(location.search).has('local')) {  // ?local = private test mode
    try { store = await firebaseStore(); } catch (err) { console.error(err); store = localStore(); toast('Firebase: offline, local mode'); }
  } else store = localStore();
  onData();
}
main();
