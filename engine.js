// WJC 2027 site engine: the frozen B2 rating model, the in-game model, IIHF standings and the bracket
// simulation. No DOM; the same file runs in the browser and in node tests.
//
// B2 (u20/model.py): each team has a strength m (goals) with variance P. A game's predicted difference
// mu = m1 - m2 + host*(h1 - h2); z = mu / sqrt(sigma_obs^2 + P1 + P2); regulation outcomes by an ordered
// logit with cuts +-c; P(win | tied after 60) = logistic(b z). After a final, a Kalman step moves both
// ratings toward the capped regulation goal difference (0 if the game went past 60 minutes).
// In-game model (tools/ingame_model.py): regulation goals are Poisson with rate per 60 minutes
// exp(alpha + beta d + gamma d^2) for team 1 and exp(alpha - beta d + gamma d^2) for team 2, d = mu.

export const lg = (x) => 1 / (1 + Math.exp(-x));

export function makeEngine(M) {
  const P = M.params, IG = M.ingame, T = M.teams;
  const s2 = P.sigma_obs ** 2;
  const seed = Object.fromEntries(Object.entries(T).map(([k, t]) => [k, t.seed]));
  const GROUPS = { A: [], B: [] };
  for (const [k, t] of Object.entries(T)) GROUPS[t.group].push(k);
  for (const g of Object.values(GROUPS)) g.sort((a, b) => seed[a] - seed[b]);
  const games = [...M.games].sort((a, b) => (a.utc < b.utc ? -1 : a.utc > b.utc ? 1 : a.id < b.id ? -1 : 1));
  const prelim = games.filter((g) => g.stage === 'prelim');
  const ko = games.filter((g) => g.stage !== 'prelim');
  const host = (t) => T[t].host;

  function outcome(z) {
    const rw1 = lg(P.a * z - P.c), rw2 = lg(-P.a * z - P.c);
    const tie = Math.max(1e-9, 1 - rw1 - rw2);
    const wTie = lg(P.b * z);
    return { rw1, tie, rw2, win1: rw1 + tie * wTie, wTie };
  }

  function pregame(r, t1, t2) {
    const a = r[t1], b = r[t2];
    const mu = a.m - b.m + P.host * (host(t1) - host(t2));
    const z = mu / Math.sqrt(s2 + a.P + b.P);
    return { ...outcome(z), z, mu };
  }

  function kalman(r, t1, t2, regGd) {
    const a = r[t1], b = r[t2];
    const mu = a.m - b.m + P.host * (host(t1) - host(t2));
    const obs = Math.min(Math.max(regGd, -P.cap), P.cap);
    const S = s2 + a.P + b.P, innov = obs - mu;
    const ka = a.P / S, kb = b.P / S;
    r[t1] = { m: a.m + ka * innov, P: a.P - a.P * ka };
    r[t2] = { m: b.m - kb * innov, P: b.P - b.P * kb };
  }

  const rates = (d) => [Math.exp(IG.alpha + IG.beta * d + IG.gamma * d * d),
                        Math.exp(IG.alpha - IG.beta * d + IG.gamma * d * d)];

  function pmf(lam, kmax) {
    const out = new Array(kmax).fill(0);
    let p = Math.exp(-lam);
    for (let k = 0; k < kmax; k++) { out[k] = p; p *= lam / (k + 1); }
    return out;
  }

  // goal model (tools/ingame_g2.py, G2a): final regulation scores P(x, y) ~ Pois(x; l1) Pois(y; l2) (1 + theta [x = y]).
  // From minute t at s1:s2 the remaining goals use rates times r = (60 - t)/60 and the factor (1 + theta r [level]).
  const THETA = IG.theta || 0;
  const KMAX = 22;
  function remaining(mu, t, s1, s2) {
    const [l1, l2] = rates(mu), r = Math.max(0, (60 - t) / 60);
    const a = pmf(l1 * r, KMAX), b = pmf(l2 * r, KMAX);
    const J = [];
    let tot = 0;
    for (let i = 0; i < KMAX; i++) {
      const row = new Array(KMAX);
      for (let j = 0; j < KMAX; j++) {
        const q = a[i] * b[j] * (s1 + i === s2 + j ? 1 + THETA * r : 1);
        row[j] = q; tot += q;
      }
      J.push(row);
    }
    for (const row of J) for (let j = 0; j < KMAX; j++) row[j] /= tot;
    return J;
  }

  // raw goal model: P(regulation win 1), P(level after 60), P(regulation win 2) from minute t at s1:s2
  function liveRaw(mu, t, s1, s2) {
    const J = remaining(mu, t, s1, s2);
    let w1 = 0, tie = 0, w2 = 0;
    for (let i = 0; i < KMAX; i++) for (let j = 0; j < KMAX; j++) {
      const d = s1 + i - (s2 + j);
      if (d > 0) w1 += J[i][j]; else if (d < 0) w2 += J[i][j]; else tie += J[i][j];
    }
    return { rw1: w1, tie, rw2: w2 };
  }

  // final-score markets (overtime included; a game level after 60 gets one goal, to team 1 with P = wTie):
  // margin[k] = P(team 1 minus team 2 = k), total[n] = P(total goals = n)
  function scoreMarkets(pre, t = 0, s1 = 0, s2 = 0) {
    const margin = {}, total = {};
    const add = (o, k, q) => { o[k] = (o[k] || 0) + q; };
    if (t >= 60) {
      if (s1 !== s2) { add(margin, s1 - s2, 1); add(total, s1 + s2, 1); }
      else { add(margin, 1, pre.wTie); add(margin, -1, 1 - pre.wTie); add(total, s1 + s2 + 1, 1); }
      return { margin, total };
    }
    const J = remaining(pre.mu, t, s1, s2);
    for (let i = 0; i < KMAX; i++) for (let j = 0; j < KMAX; j++) {
      const q = J[i][j], x = s1 + i, y = s2 + j;
      if (x !== y) { add(margin, x - y, q); add(total, x + y, q); }
      else { add(margin, 1, q * pre.wTie); add(margin, -1, q * (1 - pre.wTie)); add(total, x + y + 1, q); }
    }
    return { margin, total };
  }
  const pOver = (dist, line) => Object.entries(dist).reduce((s, [k, q]) => s + (+k > line ? q : 0), 0);

  // shown in-game probabilities (pre = pregame result of this game). At minute 0 the goal model and B2
  // differ slightly (about 0.006 on average); the gap is added back in proportion to the time left, so
  // starting a game does not move the numbers and the correction is gone at 60 minutes.
  function live(pre, t, s1, s2) {
    if (t >= 60) {
      if (s1 !== s2) return { rw1: s1 > s2 ? 1 : 0, tie: 0, rw2: s1 < s2 ? 1 : 0, win1: s1 > s2 ? 1 : 0, ot: false };
      return { rw1: 0, tie: 1, rw2: 0, win1: pre.wTie, ot: true };
    }
    const raw = liveRaw(pre.mu, t, s1, s2), base = liveRaw(pre.mu, 0, 0, 0), f = (60 - t) / 60;
    let w1 = Math.max(0, raw.rw1 + (pre.rw1 - base.rw1) * f);
    let tie = Math.max(0, raw.tie + (pre.tie - base.tie) * f);
    let w2 = Math.max(0, raw.rw2 + (pre.rw2 - base.rw2) * f);
    const tot = w1 + tie + w2;
    w1 /= tot; tie /= tot; w2 /= tot;
    return { rw1: w1, tie, rw2: w2, win1: w1 + tie * pre.wTie, ot: false };
  }

  // ------------------------------------------------------------------ standings (IIHF event code 2027)
  function tally(teams, res) {
    const t = {};
    for (const x of teams) t[x] = { team: x, gp: 0, w: 0, otw: 0, otl: 0, l: 0, gf: 0, ga: 0, pts: 0, pend: 0 };
    for (const r of res) {
      const a = t[r.t1], b = t[r.t2];
      if (!a || !b) continue;
      a.gp++; b.gp++;
      a.gf += r.g1; a.ga += r.g2; b.gf += r.g2; b.ga += r.g1;
      if (r.g1 === r.g2) { a.pts += 1; b.pts += 1; a.pend++; b.pend++; continue; }   // live game level now
      const [w, l] = r.g1 > r.g2 ? [a, b] : [b, a];
      if (r.dec === 'OT' || r.dec === 'SO') { w.otw++; l.otl++; w.pts += 2; l.pts += 1; }
      else { w.w++; l.l++; w.pts += 3; }
    }
    return t;
  }

  function partition(block, key) {
    const ks = block.map((x) => [x, key(x)]);
    ks.sort((p, q) => { for (let i = 0; i < p[1].length; i++) if (p[1][i] !== q[1][i]) return q[1][i] - p[1][i]; return 0; });
    const parts = [];
    for (const [x, k] of ks) {
      const last = parts[parts.length - 1];
      if (last && last.k.every((v, i) => v === k[i])) last.items.push(x); else parts.push({ k, items: [x] });
    }
    return parts.map((p) => p.items);
  }

  function breakTie(block, res, full, all) {
    if (block.length === 1) return block;
    const inside = res.filter((r) => block.includes(r.t1) && block.includes(r.t2));
    const mini = tally(block, inside);
    const parts = partition(block, (x) => [mini[x].pts, mini[x].gf - mini[x].ga, mini[x].gf]);
    if (parts.length > 1) return parts.flatMap((p) => breakTie(p, res, full, all));
    const outside = all.filter((x) => !block.includes(x)).sort((x, y) => full[y].pts - full[x].pts || seed[x] - seed[y]);
    for (const o of outside) {
      const vs = res.filter((r) => (r.t1 === o && block.includes(r.t2)) || (r.t2 === o && block.includes(r.t1)));
      const mt = tally([...block, o], vs);
      const p2 = partition(block, (x) => [mt[x].pts, mt[x].gf - mt[x].ga, mt[x].gf]);
      if (p2.length > 1) return p2.flatMap((p) => breakTie(p, res, full, all));
    }
    return [...block].sort((x, y) => seed[x] - seed[y]);
  }

  function rankGroup(teams, res) {
    const full = tally(teams, res);
    const blocks = partition(teams, (x) => [full[x].pts]);
    return blocks.flatMap((b) => breakTie(b, res, full, teams)).map((x) => full[x]);
  }

  // ------------------------------------------------------------------ bracket
  // resultOf(game, t1, t2) -> {g1, g2, dec} or null. Returns teams, results and winners of every game it
  // can resolve, and the group orders once both groups are complete.
  function tournament(resultOf) {
    const out = { teams: {}, res: {}, win: {}, lose: {}, orders: null, groupsDone: false };
    const gres = { A: [], B: [] };
    let done = true;
    for (const g of prelim) {
      out.teams[g.id] = [g.t1, g.t2];
      const r = resultOf(g, g.t1, g.t2);
      if (r) { gres[g.group].push({ t1: g.t1, t2: g.t2, ...r }); out.res[g.id] = r; } else done = false;
    }
    out.gres = gres;
    if (!done) return out;
    out.groupsDone = true;
    const oA = rankGroup(GROUPS.A, gres.A), oB = rankGroup(GROUPS.B, gres.B);
    out.orders = { A: oA, B: oB };
    const slot = {}, info = {};
    oA.forEach((r, i) => { slot[`${i + 1}A`] = r.team; info[r.team] = [i + 1, r.pts, r.gf - r.ga, r.gf]; });
    oB.forEach((r, i) => { slot[`${i + 1}B`] = r.team; info[r.team] = [i + 1, r.pts, r.gf - r.ga, r.gf]; });
    const qfWin = [];
    let qfDone = 0;
    for (const g of ko) {
      if (g.stage === 'sf' && !slot.SF1) {
        if (qfDone < 4) return out;
        const s = [...qfWin].sort((x, y) => info[x][0] - info[y][0] || info[y][1] - info[x][1] ||
          info[y][2] - info[x][2] || info[y][3] - info[x][3] || seed[x] - seed[y]);
        [slot.SF1, slot.SF2, slot.SF3, slot.SF4] = s;
      }
      const t1 = slot[g.slot1], t2 = slot[g.slot2];
      if (!t1 || !t2) continue;
      out.teams[g.id] = [t1, t2];
      const r = resultOf(g, t1, t2);
      if (!r) continue;
      out.res[g.id] = r;
      const [w, l] = r.g1 > r.g2 ? [t1, t2] : [t2, t1];
      out.win[g.id] = w; out.lose[g.id] = l;
      if (g.stage === 'qf') { qfWin.push(w); qfDone++; }
      if (g.stage === 'sf') { const k = g.slot1 === 'SF1' ? 1 : 2; slot[`WSF${k}`] = w; slot[`LSF${k}`] = l; }
    }
    return out;
  }

  // ------------------------------------------------------------------ the actual state
  // gs: game id -> {status: 'scheduled'|'live'|'final', goals: [{t, min}], g1, g2, dec}; clock: id -> minute
  function evaluate(gs, clock) {
    const st = (id) => gs[id] || { status: 'scheduled', goals: [] };
    const finalOf = (g) => { const s = st(g.id); return s.status === 'final' ? { g1: s.g1, g2: s.g2, dec: s.dec } : null; };
    const act = tournament(finalOf);
    const r = Object.fromEntries(Object.entries(T).map(([k, t]) => [k, { m: t.m, P: t.P }]));
    const rows = [];
    for (const g of games) {
      const s = st(g.id), tm = act.teams[g.id];
      const row = { g, status: s.status, t1: tm ? tm[0] : null, t2: tm ? tm[1] : null };
      if (tm) {
        row.before = { [tm[0]]: { ...r[tm[0]] }, [tm[1]]: { ...r[tm[1]] } };
        row.pre = pregame(r, tm[0], tm[1]);
        if (s.status === 'final') {
          row.g1 = s.g1; row.g2 = s.g2; row.dec = s.dec;
          kalman(r, tm[0], tm[1], s.dec === 'REG' ? s.g1 - s.g2 : 0);
        } else if (s.status === 'live') {
          row.goals = s.goals || [];
          row.s1 = row.goals.filter((x) => x.t === 1).length;
          row.s2 = row.goals.filter((x) => x.t === 2).length;
          row.minute = clock[g.id] ?? 0;
          row.live = live(row.pre, row.minute, row.s1, row.s2);
          row.mk = scoreMarkets(row.pre, row.minute, row.s1, row.s2);
        } else {
          row.mk = scoreMarkets(row.pre);
        }
      } else if (s.status !== 'scheduled') {
        row.orphan = true;     // a result for a knockout game whose teams are not known yet
      }
      rows.push(row);
    }
    const nowOf = (g) => {
      const f = finalOf(g);
      if (f) return f;
      const row = rows.find((x) => x.g.id === g.id);
      return row && row.status === 'live' ? { g1: row.s1, g2: row.s2, dec: 'REG', live: true } : null;
    };
    const gresNow = { A: [], B: [] };
    for (const g of prelim) { const x = nowOf(g); if (x) gresNow[g.group].push({ t1: g.t1, t2: g.t2, ...x }); }
    const tables = { A: rankGroup(GROUPS.A, act.gres.A), B: rankGroup(GROUPS.B, act.gres.B) };
    const tablesNow = { A: rankGroup(GROUPS.A, gresNow.A), B: rankGroup(GROUPS.B, gresNow.B) };
    return { rows, ratings: r, act, tables, tablesNow, anyLive: rows.some((x) => x.status === 'live') };
  }

  // ------------------------------------------------------------------ simulation
  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // players (optional): {list: [{id, team, share}], scored: {id: goals}, field: F} -> also returns topScorer
  // {id: chance, _field: chance of an unlisted player}, dead heat shared. The rest of each team's share goes to F
  // equal unlisted players (default 8), who also compete; not for teams in players.fullTeams. New goals of a team in a run are given to its players by their shares (the rest to others);
  // the extra goal of a game won after regulation is a real goal with chance P_OT_GOAL, else a shootout.
  function simulate(ev, n = 20000, seedValue = 2027, players = null) {
    const rng = mulberry32(seedValue);
    const normal = () => { let u = 0; while (u === 0) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
    const pois = (lam) => { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= rng(); } while (p > L); return k - 1; };
    const teams = Object.keys(T);
    const byId = Object.fromEntries(ev.rows.map((x) => [x.g.id, x]));
    const keys = ['first', 'QF', 'SF', 'final', 'gold', 'silver', 'bronze', 'medal', 'relegated'];
    const C = Object.fromEntries(teams.map((t) => [t, Object.fromEntries(keys.map((k) => [k, 0]))]));
    const pairs = {};
    const s = {};
    const P_OT_GOAL = 0.6;
    const newG = {};
    const PL = players && players.list && players.list.length ? players.list : null;
    const byTeam = {}, topS = {};
    if (PL) for (const q of PL) { (byTeam[q.team] ||= []).push(q); topS[q.id] = 0; }
    const FIELD = PL ? (players.field ?? 8) : 0;
    if (PL) topS._field = 0;
    const topT = {};
    if (PL) for (const t of Object.keys(byTeam)) topT[t] = {};
    const FULL = new Set((players && players.fullTeams) || []);   // teams whose whole roster is listed: no unlisted players
    const credit = (t1, t2, r, b1, b2) => {      // goals scored in this run on top of the b1:b2 already entered
      let x = r.g1, y = r.g2;
      if (r.dec !== 'REG') { if (x > y) x -= 1; else y -= 1; if (rng() < P_OT_GOAL) { if (r.g1 > r.g2) x += 1; else y += 1; } }
      newG[t1] += Math.max(0, x - b1); newG[t2] += Math.max(0, y - b2);
    };

    function scoreGiven(l1, l2, want) {          // want: 1 team1 wins, 2 team2 wins, 0 level
      for (let i = 0; i < 400; i++) {
        const x = pois(l1), y = pois(l2);
        if ((want === 1 && x > y) || (want === 2 && y > x) || (want === 0 && x === y)) return [x, y];
      }
      return want === 1 ? [1, 0] : want === 2 ? [0, 1] : [1, 1];
    }

    function fresh(t1, t2) {
      const d = s[t1] - s[t2] + P.host * (host(t1) - host(t2)), z = d / P.sigma_obs;
      const rw1 = lg(P.a * z - P.c), rw2 = lg(-P.a * z - P.c), u = rng();
      const [l1, l2] = rates(d);
      if (u < rw1) { const [x, y] = scoreGiven(l1, l2, 1); return { g1: x, g2: y, dec: 'REG' }; }
      if (u < rw1 + rw2) { const [x, y] = scoreGiven(l1, l2, 2); return { g1: x, g2: y, dec: 'REG' }; }
      const [x] = scoreGiven(l1, l2, 0);
      return rng() < lg(P.b * z) ? { g1: x + 1, g2: x, dec: 'OT' } : { g1: x, g2: x + 1, dec: 'OT' };
    }

    function rest(row) {                          // finish a live game from its current score and minute
      const [l1, l2] = rates(row.pre.mu), f = Math.max(0, (60 - row.minute) / 60);
      let x = row.s1, y = row.s2;
      if (row.minute < 60) {
        for (let k = 0; k < 200; k++) {
          x = row.s1 + pois(l1 * f); y = row.s2 + pois(l2 * f);
          if (x === y || rng() * (1 + THETA * f) < 1) break;
        }
      }
      if (x !== y) return { g1: x, g2: y, dec: 'REG' };
      return rng() < row.pre.wTie ? { g1: x + 1, g2: y, dec: 'OT' } : { g1: x, g2: y + 1, dec: 'OT' };
    }

    const resultOf = (g, t1, t2) => {
      const row = byId[g.id];
      if (row && row.t1 === t1 && row.t2 === t2) {
        if (row.status === 'final') return { g1: row.g1, g2: row.g2, dec: row.dec };
        if (row.status === 'live') { const r = rest(row); if (PL) credit(t1, t2, r, row.s1, row.s2); return r; }
      }
      const r = fresh(t1, t2);
      if (PL) credit(t1, t2, r, 0, 0);
      return r;
    };

    for (let it = 0; it < n; it++) {
      for (const t of teams) { s[t] = ev.ratings[t].m + Math.sqrt(ev.ratings[t].P) * normal(); newG[t] = 0; }
      const o = tournament(resultOf);
      if (PL) {
        const goals = {};
        for (const q of PL) goals[q.id] = (players.scored && players.scored[q.id]) || 0;
        let best = -1, lead = [];
        const see = (id, v) => { if (v > best) { best = v; lead = [id]; } else if (v === best) lead.push(id); };
        for (const t of teams) {
          const list = byTeam[t] || [], rest = Math.max(0, 1 - list.reduce((a, q) => a + q.share, 0));
          const fg = new Array(FULL.has(t) ? 0 : FIELD).fill(0);
          for (let k = 0; k < (newG[t] || 0); k++) {
            let u = rng(), hit = false;
            for (const q of list) { if (u < q.share) { goals[q.id]++; hit = true; break; } u -= q.share; }
            if (!hit && fg.length && rest > 0) fg[Math.min(fg.length - 1, Math.floor((u / rest) * fg.length))]++;
          }
          for (const v of fg) see('_field', v);
          if (list.length) {                         // this team's own top scorer, dead heat shared
            let tb = -1, tl = [];
            const tsee = (id, v) => { if (v > tb) { tb = v; tl = [id]; } else if (v === tb) tl.push(id); };
            for (const q of list) tsee(q.id, goals[q.id]);
            for (const v of fg) tsee('_field', v);
            for (const id of tl) topT[t][id] = (topT[t][id] || 0) + 1 / tl.length;
          }
        }
        for (const q of PL) see(q.id, goals[q.id]);
        for (const id of lead) topS[id] += 1 / lead.length;
      }
      C[o.orders.A[0].team].first++; C[o.orders.B[0].team].first++;
      for (const g of ko) {
        const [a, b] = o.teams[g.id];
        const key = `${g.id}:${a}-${b}`;
        pairs[key] = (pairs[key] || 0) + 1;
        if (g.stage === 'qf') { C[a].QF++; C[b].QF++; }
        if (g.stage === 'sf') { C[a].SF++; C[b].SF++; }
        if (g.stage === 'relegation') C[o.lose[g.id]].relegated++;
        if (g.stage === 'bronze') { C[o.win[g.id]].bronze++; C[o.win[g.id]].medal++; }
        if (g.stage === 'final') {
          C[a].final++; C[b].final++;
          C[o.win[g.id]].gold++; C[o.lose[g.id]].silver++;
          C[a].medal++; C[b].medal++;
        }
      }
    }
    for (const t of teams) for (const k of keys) C[t][k] /= n;
    const top = {};
    for (const [key, c] of Object.entries(pairs)) {
      const [id, pr] = key.split(':');
      (top[id] ||= []).push([pr, c / n]);
    }
    for (const id of Object.keys(top)) top[id].sort((x, y) => y[1] - x[1]);
    if (PL) for (const id of Object.keys(topS)) topS[id] /= n;
    if (PL) for (const t of Object.keys(topT)) for (const id of Object.keys(topT[t])) topT[t][id] /= n;
    return { chances: C, pairs: top, n, topScorer: PL ? topS : null, teamTop: PL ? topT : null };
  }

  return { games, prelim, ko, GROUPS, seed, outcome, pregame, kalman, live, liveRaw, scoreMarkets, pOver, rates, rankGroup, tally,
           tournament, evaluate, simulate };
}

// ------------------------------------------------------------------ the shared action log
// Each entry: {a: 'live'|'goal'|'ungoal'|'final'|'reopen'|'reset', g: game id, ...}. Entry ids sort in time
// order. The game states are the fold of the log, so undo is removing the newest entry.
// A 'final' entry may carry sc, the full scorer list of the game as a JSON string [[side, player id | '', minute | null], ...]
// (a string, because the database drops empty lists); it replaces the goals entered live. '' = goal without a named scorer.
function parseScorers(id, sc) {
  try { return JSON.parse(sc).map(([t, p, min], i) => ({ id: `${id}:${i}`, t, ...(min != null ? { min } : {}), ...(p ? { p } : {}) })); } catch { return null; }
}
export function foldLog(log) {
  const st = {};
  const ids = Object.keys(log || {}).sort();
  for (const id of ids) {
    const e = log[id];
    if (!e || !e.g) continue;
    const g = (st[e.g] ||= { status: 'scheduled', goals: [] });
    switch (e.a) {
      case 'live': if (g.status === 'scheduled') g.status = 'live'; break;
      case 'goal':
        if (g.status === 'final') break;
        g.goals = [...g.goals, { id, t: e.t, min: e.min, ...(e.p ? { p: e.p } : {}) }];
        g.status = 'live';
        break;
      case 'ungoal': g.goals = g.goals.filter((x) => x.id !== e.goal); break;
      case 'final':
        Object.assign(g, { status: 'final', g1: e.g1, g2: e.g2, dec: e.dec });
        if (typeof e.sc === 'string') g.goals = parseScorers(id, e.sc) || g.goals;
        break;
      case 'reopen': if (g.status === 'final') { g.status = 'live'; delete g.g1; delete g.g2; delete g.dec; } break;
      case 'reset': st[e.g] = { status: 'scheduled', goals: [] }; break;
      default: break;
    }
  }
  return { st, ids };
}

// fair or margined odds from a probability
export function priceDecimal(p, margin) {
  const q = p * (1 + margin);
  if (!(q > 0) || q >= 1) return null;
  return 1 / q;
}

// Margin spread the way bookmakers usually price outrights (power method): implied q_i = p_i^e with one exponent
// e <= 1 per market, chosen so that the implied probabilities add up to the target (default (1 + margin) x fair total). Favourites get
// little margin, long shots a lot. Falls back to a flat margin when that total cannot be reached.
export function powerMargin(ps, margin, target = null) {
  const S = ps.reduce((a, p) => a + p, 0);
  if (target == null) target = S * (1 + margin);
  const flat = ps.map((p) => p * (target / S));
  if (!(margin > 0) || !(S > 0)) return ps.slice();
  const f = (e) => ps.reduce((a, p) => a + (p > 0 ? p ** e : 0), 0);
  if (f(0.02) < target) return flat;
  let lo = 0.02, hi = 1;
  for (let i = 0; i < 60; i++) { const e = (lo + hi) / 2; if (f(e) > target) lo = e; else hi = e; }
  const e = (lo + hi) / 2;
  return ps.map((p) => (p > 0 ? p ** e : 0));
}

// The power exponent that gives this margin on these chances (0 < e <= 1).
export function marginExponent(ps, margin) {
  const v = ps.filter((p) => p > 0), target = v.reduce((a, p) => a + p, 0) + margin;
  if (!(margin > 0) || !v.length) return 1;
  let lo = 0.02, hi = 1;
  for (let i = 0; i < 60; i++) { const e = (lo + hi) / 2; if (v.reduce((a, p) => a + p ** e, 0) > target) lo = e; else hi = e; }
  return (lo + hi) / 2;
}

export function formatOdds(dec, style) {
  if (dec == null) return '—';
  if (style === 'american') {
    if (dec >= 2) return `+${Math.round((dec - 1) * 100)}`;
    return `−${Math.round(100 / (dec - 1))}`;
  }
  return dec >= 100 ? dec.toFixed(0) : dec >= 10 ? dec.toFixed(1) : dec.toFixed(2);
}
