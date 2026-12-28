// Win rates between factions, played on every map from both sides. node test/balance.js [seeds] [level] [map or 'all'] [only matches with this race]
const { execFile } = require('child_process'), os = require('os'), path = require('path');
const [seeds = '4', level = 'normal', where = 'all', race] = process.argv.slice(2), F = Object.keys(require('./load.js').FACTIONS), jobs = [], res = {}, maps = {}, only = where !== 'all' && where;
for (let a = 0; a < F.length; a++) for (let b = a + 1; b < F.length; b++) if (!race || F[a] === race || F[b] === race) for (const map of (only ? [only] : Object.keys(require('./load.js').MAPS))) for (let s = 1; s <= +seeds; s++) for (const flip of [0, 1]) jobs.push({ map, s, p: flip ? [F[b], F[a]] : [F[a], F[b]], key: F[a] + ' v ' + F[b], a: F[a] });
const next = () => {
  const j = jobs.shift(); if (!j) return;
  execFile('node', [path.join(__dirname, 'match.js'), j.map, level, level, j.s, ...j.p], (e, out) => {
    const m = /winner (\S+) ([\d.]+) min/.exec(out), r = res[j.key] = res[j.key] || { wins: 0, losses: 0, none: 0, min: 0, n: 0 }, q = maps[j.map] = maps[j.map] || [];
    if (!m) console.log('FAILED', j, String(e).slice(0, 600)); else { r.n++; r.min += +m[2]; q.push([+m[2], j.key, m[1] === 'null' ? '-' : j.p[+m[1]]]); if (m[1] === 'null' || m[1] === '-1') r.none++; else if (j.p[+m[1]] === j.a) r.wins++; else r.losses++; }
    if (jobs.length) next(); else if (Object.values(res).reduce((n, q) => n + q.n, 0) === total) for (const [k, q] of Object.entries(res)) console.log(k.padEnd(20), `first won ${q.wins}, second won ${q.losses}, unfinished ${q.none}, average ${(q.min / q.n).toFixed(1)} min`), Object.keys(maps).length && show();
  });
};
const show = () => { for (const [k, l] of Object.entries(maps)) { const t = l.map((x) => x[0]).sort((a, b) => a - b); console.log(k.padEnd(8), `median ${t[t.length >> 1]} min, longest ${t.at(-1)},`, F.map((f) => `${f} won ${l.filter((x) => x[2] === f).length}`).join(', ')); delete maps[k]; } };
const total = jobs.length;
for (let i = 0; i < Math.max(2, os.cpus().length - 2); i++) next();
