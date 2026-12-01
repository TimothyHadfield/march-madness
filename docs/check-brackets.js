// Compares the bracket JSON with docs/wikipedia-winners.json (winning seeds read from each
// year's Wikipedia page, 2026-12-01) and checks the bracket logic. Run: node docs/check-brackets.js
const d = require('../ncaa_bracket_seeds_1985_2025.json').tournaments, src = require('./wikipedia-winners.json');
const M = [[1,16],[8,9],[5,12],[4,13],[6,11],[3,14],[7,10],[2,15]];
let bad = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
for (const y of Object.keys(src)) {
  const t = d[y];
  ok(t, y + ' missing'); if (!t) continue;
  for (const r of Object.keys(src[y])) {
    const g = t[r]; ok(g, `${y} ${r} missing`); if (!g) continue;
    const ours = [...g.r64_winners, ...g.r32_winners, ...g.s16_winners, g.e8_winner].join(' ');
    ok(ours === src[y][r], `${y} ${r}: ours ${ours} / source ${src[y][r]}`);
    g.r64_winners.forEach((w, i) => ok(M[i].includes(w), `${y} ${r} r64 ${i}`));
    [[g.r64_winners, g.r32_winners], [g.r32_winners, g.s16_winners], [g.s16_winners, [g.e8_winner]]].forEach(([a, b], k) =>
      b.forEach((w, i) => ok(a.slice(2 * i, 2 * i + 2).includes(w), `${y} ${r} round ${k + 2} game ${i}`)));
  }
  const key = p => p.seed + ' ' + p.region, champs = t.regions.map(r => t[r].e8_winner + ' ' + r).sort().join();
  ok(t.f4.flatMap(m => m.matchup.map(key)).sort().join() === champs, y + ' Final Four teams are the region winners');
  ok(t.f4.map(m => key(m.winner)).sort().join() === t.championship.matchup.map(key).sort().join(), y + ' finalists');
  ok(t.championship.matchup.map(key).includes(key(t.championship.winner)), y + ' champion');
}
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
