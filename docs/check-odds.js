// Simulator math and year-bracket tooltips, run on the real script. Run: node docs/check-odds.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/g).pop().replace(/<\/?script>/g, '');
const els = {};
const el = () => { const h = {}; return { style: { setProperty() {} }, classList: { add() {}, toggle() {}, remove() {} }, dataset: {}, children: [], h, appendChild(c) { this.children.push(c); }, append(...c) { this.children.push(...c); }, addEventListener(k, f) { h[k] = f; }, querySelector: el, querySelectorAll: () => [], getBoundingClientRect: () => ({}) }; };
const ctx = vm.createContext({ console, Math, setTimeout() {}, requestAnimationFrame() {}, fetch: () => new Promise(() => {}), Chart: function () { return { update() {}, data: { datasets: [] } }; }, ChartDataLabels: {},
  window: { addEventListener() {}, innerWidth: 1400, innerHeight: 900 }, innerWidth: 1400, innerHeight: 900,
  document: { getElementById: id => els[id] ??= el(), createElement: el, addEventListener() {}, querySelectorAll: () => [], querySelector: el } });
// functions only: leave out the two start-up lines at the end of the script
vm.runInContext(js.split("compSkills();initCharts();")[0], ctx);
const run = s => vm.runInContext(s, ctx);
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
run('updWpC=()=>{};updUdC=()=>{}');
for (const e of [0, 1.5, 3, 5]) for (const c of [0, 0.5, 1]) {
  run(`getExp=()=>${e};getCurve=()=>${c};compSkills();calcTheoretical()`);
  const sk = run('skills.slice()'), wp = run('winProbs.slice()'), SO = run('SO');
  ok(Math.abs(wp.reduce((a, b) => a + b) - 1) < 1e-9, `title odds sum to 1 (e=${e})`);
  // independent Monte Carlo of the whole 64-team bracket: champion seed and number of upsets
  const N = 40000, champ = Array(16).fill(0); let ups = 0;
  for (let k = 0; k < N; k++) {
    let a = [...SO, ...SO, ...SO, ...SO];
    while (a.length > 1) a = a.filter((_, i) => i % 2 === 0).map((x, i) => { const y = a[2 * i + 1], w = Math.random() * (sk[x - 1] + sk[y - 1]) < sk[x - 1] ? x : y; if (sk[w - 1] < sk[(w === x ? y : x) - 1]) ups++; return w; });
    champ[a[0] - 1]++;
  }
  champ.forEach((v, i) => ok(Math.abs(v / N - wp[i]) < 0.013, `champion odds seed ${i + 1} e=${e} c=${c}: ${wp[i]} vs ${v / N}`));
  const mean = run('upsetDist').reduce((s, d) => s + d.x * d.y / 100, 0);
  ok(Math.abs(mean - ups / N) < 0.35, `mean upsets ${mean} vs ${ups / N}`);
  // every pick independent of seed at e=0, so a perfect bracket is exactly 1 in 2^63
  if (e === 0) ok(Math.abs(parseFloat(els.po.textContent) / (100 / 2 ** 63) - 1) < 1e-3, 'perfect bracket at 50/50');
}
// The year bracket's tooltip must show the real historical rate, not a made-up model number.
run(`histData=${fs.readFileSync(path.join(__dirname, '../ncaa_bracket_seeds_1985_2025.json'))};
  histYears=Object.keys(histData.tournaments).map(Number);selectedYears=new Set(histYears);`);
let seen = null;
run('mkTM=()=>document.createElement("div")');
try { run(`updateHistCharts`); } catch (e) {}
try { run('renderBracketInto(buildHistBracket(2025),"histBc",false)'); } catch (e) { console.log('render', e.message); }
const walk = x => { if (x?.className === 'mu' && !seen) seen = x; (x?.children || []).forEach(walk); };
walk(els.histBc);
if (!seen) seen = run('mkMU(buildHistBracket(2025).regions[0].rounds[0][0])');
let html1 = ''; try { seen.h.mouseenter({ clientX: 1, clientY: 1 }); } catch (e) { console.log('tip', e.message); }
html1 = els.tip?.innerHTML || '';
ok(/Historical Win Rate/.test(html1), 'year bracket tooltip is the historical rate: ' + html1.replace(/<[^>]+>/g, ' ').slice(0, 80));
ok(/9[5-9]\.\d%/.test(html1), '1 v 16 tooltip is 95-99%: ' + html1.replace(/<[^>]+>/g, ' ').slice(0, 120));
els.tip.style.display = 'block'; try { run('renderBracketInto(buildHistBracket(1997),"histBc",false)'); } catch (e) {} // fake page: drawing the lines may stop early
ok(els.tip.style.display === 'none', 'drawing another year hides the old tooltip');
console.log(`${n} checks, ${bad} failed`);
process.exit(bad ? 1 : 0);
