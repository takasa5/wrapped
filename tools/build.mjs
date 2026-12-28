// 使い方: node tools/build.mjs <年> <データのフォルダ> <出力の html>
//   例: node tools/build.mjs 2026 data/2026 index.html
// データのフォルダに置くもの（data/ はコミットしない）: sleep.js, swarm.json, lives.json, photo.jpg。形は CLAUDE.md
import { readFileSync, writeFileSync } from "node:fs";
const [year, dir, out] = process.argv.slice(2);
if (!year || !dir || !out) throw new Error("使い方: node tools/build.mjs <年> <データのフォルダ> <出力の html>");
const sleepPath = `${dir}/sleep.js`, swarmPath = `${dir}/swarm.json`, livesPath = `${dir}/lives.json`;
const films = JSON.parse(readFileSync(`${dir}/films.json`, "utf8"));   // [{ date: "MM.DD", title, score, image }]（Filmarks のマーク）
const books = JSON.parse(readFileSync(`${dir}/books.json`, "utf8"));   // [{ date: "MM.DD", title, author, image }]（ブクログの読み終わった本）
const extra = JSON.parse(readFileSync(`${dir}/extra.json`, "utf8"));   // { zoo: { visits: [["MM.DD", 場所], ...], photos: [[ファイル名, 動物, 場所, 手書きの英字], ...] }, baking: { count, items: [["MM.DD", ファイル名, 手書きの英字], ...] } }
const zooPlaces = [...new Set(extra.zoo.visits.map(([, p]) => p))];
const best = films.reduce((a, c) => (c.score > a.score ? c : a));
const rest = films.filter((f) => f !== best);
const w = {}; new Function("window", readFileSync(sleepPath, "utf8"))(w);
const S = w.SLEEP, st = Date.parse(S.start);
const all = S.nights.map((n, i) => ({ d: new Date(st + i * 864e5).toISOString().slice(0, 10), n })).filter((r) => r.d.startsWith(year));
const rec = all.slice(all.findIndex((r) => r.n));
const has = rec.filter((r) => r.n);
const longest = has.reduce((a, c) => (c.n[2] > a.n[2] ? c : a));
const shortest = has.reduce((a, c) => (c.n[2] < a.n[2] ? c : a));
const avg = Math.round(has.reduce((s, r) => s + r.n[2], 0) / has.length);
const sw = JSON.parse(readFileSync(swarmPath, "utf8"));
const photo = readFileSync(`${dir}/photo.jpg`).toString("base64");
const font = readFileSync(new URL("./JetBrainsMono-latin.woff2", import.meta.url)).toString("base64");
const pen = readFileSync(new URL("./Caveat-latin.woff2", import.meta.url)).toString("base64");   // ポラロイドの手書き（Caveat、OFL）
const { lives, top } = JSON.parse(readFileSync(livesPath, "utf8"));   // lives: [["MM.DD", 公演名, 会場], ...]、top: [[アーティスト, 回数], ...]

const H = (m) => [Math.floor(m / 60), m % 60];
const clock = (m) => { m = ((m % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
const dot = (d) => `${Number(d.slice(5, 7))}.${Number(d.slice(8))}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// 睡眠の帯
const bar = (hi, cls) => rec.map((r) => {
  if (!r.n) return `<i style="--h:0"></i>`;
  return `<i style="--h:${(r.n[2] / 540).toFixed(3)}"${r === hi ? ` class="${cls}"` : ""}></i>`;
}).join("");
const [lh, lm] = H(longest.n[2]), [sh, sm] = H(shortest.n[2]);

const slides = [
`<section class="s intro">
  <div class="stripe"></div>
  <p class="kick">MY ROOM — YEAR IN REVIEW</p>
  <h1>${year.slice(0, 2)}<br>${year.slice(2)}</h1>
  <p class="foot">${year}年のまとめ</p>
  <a class="src" href="https://takasa5.github.io/my_room/" target="_blank" rel="noopener">my room ↗</a>
</section>`,
`<section class="s home">
  <p class="kick">01 / 家から出なかった日</p>
  <div class="donut" style="--p:${(sw.homeDays / sw.homeFlags.length * 100).toFixed(2)}">
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="38"/><circle class="nb" cx="50" cy="50" r="38" pathLength="100" style="--q:${(sw.nearDays / sw.homeFlags.length * 100).toFixed(2)}"/><circle class="fg" cx="50" cy="50" r="38" pathLength="100"/></svg>
    <div class="c"><b>${sw.homeDays}</b><span>/ ${sw.homeFlags.length} DAYS</span></div>
    <em>${Math.round(sw.homeDays / sw.homeFlags.length * 100)}%</em>
  </div>
  <dl class="legend"><div><i class="a"></i><dt>家</dt><dd>${sw.homeDays}<small>days</small></dd></div><div><i class="n"></i><dt>家から${sw.nearKm}km以内</dt><dd>${sw.nearDays}<small>days</small></dd></div><div><i class="b"></i><dt>遠出</dt><dd>${sw.homeFlags.length - sw.homeDays - sw.nearDays}<small>days</small></dd></div></dl>
  <p class="line">いちばん長い籠城は <b>${sw.streak.from} → ${sw.streak.to}</b>、<span style="white-space:nowrap">${sw.streak.days} 日間。</span></p>
  <a class="src" href="https://takasa5.github.io/my_room/?item=window" target="_blank" rel="noopener">my room / window ↗</a>
</section>`,
`<section class="s far">
  <p class="kick">02 / 一番遠くまで</p>
  <figure class="photo"><img src="data:image/jpeg;base64,${photo}" alt="${esc(sw.far.name)}"><figcaption>HOME → ${esc(sw.far.name)}</figcaption></figure>
  <div class="mega">${sw.far.km}<span>KM</span></div>
  <p class="line"><b>${dot(sw.far.date)}</b> ${esc(sw.far.place)}・${esc(sw.far.name)}。${sw.far.note ? `<br>${esc(sw.far.note)}` : ""}</p>
  <p class="note">家からの直線距離</p>
  <a class="src" href="https://takasa5.github.io/my_room/?item=window" target="_blank" rel="noopener">my room / window ↗</a>
</section>`,
`<section class="s deep">
  <p class="kick">03 / 一番寝た夜</p>
  <div class="moon"></div>
  <div class="hm"><span>${lh}</span><small>h</small><span>${lm}</span><small>m</small></div>
  <p class="line"><b>${dot(longest.d)}</b> の夜。${clock(longest.n[0])} に落ちて ${clock(longest.n[1])} に目が覚めた。</p>
  <div class="bars">${bar(longest, "on")}</div>
  <p class="note">平均 ${Math.floor(avg / 60)}h${avg % 60}m ／ 記録は ${dot(rec[0].d)} から ${has.length} 晩</p>
  <a class="src" href="https://takasa5.github.io/my_room/?item=clock" target="_blank" rel="noopener">my room / clock ↗</a>
</section>`,
`<section class="s awake">
  <p class="kick">04 / 寝られなかった夜</p>
  <div class="rays"></div><div class="sun"></div>
  <div class="hm"><span>${sh}</span><small>h</small><span>${sm}</span><small>m</small></div>
  <p class="big-line">朝 ${clock(shortest.n[0])} に<br>やっと寝た。</p>
  <p class="line"><b>${dot(shortest.d)}</b> の夜。起きたのは ${clock(shortest.n[1])}。</p>
  <div class="bars">${bar(shortest, "on")}</div>
  <a class="src" href="https://takasa5.github.io/my_room/?item=clock" target="_blank" rel="noopener">my room / clock ↗</a>
</section>`,
`<section class="s live">
  <p class="kick">05 / ライブ</p>
  <div class="head"><div class="mega">${lives.length}<span>SHOWS</span></div>
  <ol class="top">${top.map(([a, n], i) => `<li><em>${i + 1}</em><span>${esc(a)}</span><b>×${n}</b></li>`).join("")}</ol></div>
  <p class="line">同じバンドに通い詰めた。</p>
  <ul class="tix" style="--rows:${lives.length}">${lives.map(([d, t, v], i) => `<li><time>${d}</time><span class="t">${esc(t)}</span><small>${esc(v)}</small><em>${String(i + 1).padStart(2, "0")}</em></li>`).join("")}</ul>
  <a class="src" href="https://takasa5.github.io/my_room/?item=audio" target="_blank" rel="noopener">my room / audio ↗</a>
</section>`,
`<section class="s film">
  <p class="kick">06 / 映画</p>
  <div class="mega">${films.length}<span>FILMS</span></div>
  <figure class="best"><img src="${esc(best.image)}" alt="${esc(best.title)}" referrerpolicy="no-referrer"><figcaption><b>BEST ★${best.score.toFixed(1)}</b><span>${esc(best.title)}</span><small>${best.date}</small></figcaption></figure>
  <div class="reel"><div class="track" style="--n:${rest.length}">${[...rest, ...rest].map((f) => `<div class="pf"><img src="${esc(f.image)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span>★${f.score.toFixed(1)}</span></div>`).join("")}</div></div>
  <a class="src" href="https://takasa5.github.io/my_room/?item=poster" target="_blank" rel="noopener">my room / poster ↗</a>
</section>`,
`<section class="s book">
  <p class="kick">07 / 本</p>
  <div class="mega">${books.length}<span>BOOKS</span></div>
  <ul class="shelf" style="--rows:${Math.ceil(books.length / 3)}">${books.map((b, i) => `<li style="--r:${[-3, 2, -1, 3, -2, 1][i % 6]}deg"><img src="${esc(b.image)}" alt="" referrerpolicy="no-referrer"><time>${b.date}</time><span>${esc(b.title)}</span></li>`).join("")}</ul>
  <a class="src" href="https://takasa5.github.io/my_room/?item=books" target="_blank" rel="noopener">my room / books ↗</a>
</section>`,
`<section class="s zoo">
  <p class="kick">08 / 動物園</p>
  <div class="zh"><div class="mega">${extra.zoo.visits.length}<span>VISITS</span></div><p class="sub">${zooPlaces.length}<small>か所</small></p></div>
  <p class="line">お気に入りの動物を発見！</p>
  <div class="pola">${(extra.zoo.photos || []).map(([f, animal, place, label]) => `<figure><span class="ph"><img src="data:image/jpeg;base64,${readFileSync(`${dir}/${f}`).toString("base64")}" alt="${esc(`${animal}（${place}）`)}"></span><figcaption>${esc(label || place)}</figcaption></figure>`).join("")}</div>
  <ul class="zl">${zooPlaces.map((p) => { const ds = extra.zoo.visits.filter(([, q]) => q === p).map(([d]) => d); return `<li><span>${esc(p)}</span><b>${"🐾".repeat(ds.length)}</b><time>${ds.join(" / ")}</time></li>`; }).join("")}</ul>
  <a class="src" href="https://takasa5.github.io/my_room/?item=window" target="_blank" rel="noopener">my room / window ↗</a>
</section>`,
`<section class="s bake">
  <p class="kick">09 / ベイキング</p>
  <div class="pan${(extra.baking.items || []).length > 6 ? " wide" : ""}">${(extra.baking.items || []).map(([d, f, label], k) => `<figure style="--d:${k * .15}s"><span><img src="data:image/jpeg;base64,${readFileSync(`${dir}/${f}`).toString("base64")}" alt="${esc(label)}"></span><figcaption>${esc(label)}<b>${d.replace(/^0/, "").replace(/\.0/, ".")}</b></figcaption></figure>`).join("")}</div>
  <div class="mega">${extra.baking.count}<span>TIMES BAKED</span></div>
  <p class="line">新しい趣味。</p>
</section>`,
`<section class="s sum">
  <p class="kick">${year} — SUMMARY</p>
  <div class="tiles">
    <div class="t1"><small>家にいた日</small><b>${sw.homeDays}</b><i>days</i></div>
    <div class="t2"><small>一番遠く</small><b>${sw.far.km}</b><i>km</i></div>
    <div class="t3"><small>一番寝た夜</small><b>${lh}:${String(lm).padStart(2, "0")}</b><i>${dot(longest.d)}</i></div>
    <div class="t4"><small>寝られなかった夜</small><b>${sh}:${String(sm).padStart(2, "0")}</b><i>${dot(shortest.d)}</i></div>
    <div class="t5"><small>ライブ</small><b>${lives.length}</b><i>shows</i></div>
    <div class="t6"><small>映画</small><b>${films.length}</b><i>films</i></div>
    <div class="t7"><small>本</small><b>${books.length}</b><i>books</i></div>
    <div class="t8"><small>動物園</small><b>${extra.zoo.visits.length}</b><i>visits</i></div>
    <div class="t9"><small>ベイキング</small><b>${extra.baking.count}</b><i>times</i></div>
  </div>
  <p class="foot">see you in ${Number(year) + 1}.</p>
  <a class="src" href="https://takasa5.github.io/my_room/" target="_blank" rel="noopener">my room ↗</a>
</section>`,
];

const html = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${year} wrapped</title>
<style>
@font-face { font-family: "JB"; font-weight: 100 800; src: url(data:font/woff2;base64,${font}) format("woff2"); }
@font-face { font-family: "Pen"; font-weight: 400 700; src: url(data:font/woff2;base64,${pen}) format("woff2"); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { height: 100%; background: #0b0b0d; overflow: hidden; }
body { display: grid; place-items: center; font-family: "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif; -webkit-font-smoothing: antialiased; user-select: none; }
.story { position: relative; width: min(100vw, calc(100dvh * 9 / 16)); height: min(100dvh, calc(100vw * 16 / 9)); overflow: hidden; border-radius: 14px; container-type: size; }
@media (max-width: 600px) { .story { border-radius: 0; } }
.bar { position: absolute; z-index: 5; top: 2.2cqh; left: 4cqw; right: 4cqw; display: flex; gap: 1cqw; }
.bar i { position: relative; flex: 1; height: 3px; border-radius: 2px; background: rgba(255,255,255,.3); cursor: pointer; }
.bar i::before { content: ""; position: absolute; inset: -1.8cqh -.5cqw; }
.bar i b { border-radius: 2px; }
.bar i:hover { background: rgba(255,255,255,.55); }
.bar i b { display: block; height: 100%; width: 0; background: #fff; }
.bar i.done b { width: 100%; }
.bar i.now b { animation: fill var(--dur) linear forwards; }
.story.paused *, .story.paused *::after { animation-play-state: paused !important; }
#pp { position: absolute; z-index: 8; top: 4.2cqh; right: 3cqw; width: 9cqw; height: 9cqw; border: 0; border-radius: 50%; background: rgba(0,0,0,.28); color: #fff; font: 700 3.2cqw "JB", monospace; letter-spacing: -.1em; cursor: pointer; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
#pp:focus-visible { outline: 2px solid #fff; }
.nav button { -webkit-touch-callout: none; -webkit-user-select: none; touch-action: manipulation; }
@keyframes fill { to { width: 100%; } }
.s { position: absolute; inset: 0; padding: 9cqh 7cqw 7cqh; display: flex; flex-direction: column; opacity: 0; pointer-events: none; }
.s.on { opacity: 1; pointer-events: auto; }
.s.on > * { animation: rise .7s cubic-bezier(.2,.9,.2,1) both; }
.s.on > *:nth-child(2) { animation-delay: .08s } .s.on > *:nth-child(3) { animation-delay: .18s }
.s.on > *:nth-child(4) { animation-delay: .3s } .s.on > *:nth-child(5) { animation-delay: .42s } .s.on > *:nth-child(6) { animation-delay: .54s }
@keyframes rise { from { opacity: 0; transform: translateY(4cqh); } }
.kick { font-family: "JB", monospace; font-size: 3.3cqw; letter-spacing: .18em; font-weight: 700; }
.mega { font-family: "JB", monospace; font-weight: 800; font-size: 46cqw; line-height: .82; letter-spacing: -.06em; margin: 4cqh 0 2cqh -1.5cqw; }
.mega span { display: block; font-size: 7cqw; letter-spacing: .3em; margin: 1.5cqh 0 0 2cqw; font-weight: 700; }
.line { font-size: 4.3cqw; line-height: 1.6; font-weight: 600; margin-top: auto; }
.line b { font-family: "JB", monospace; font-weight: 800; }
.note { font-size: 2.8cqw; opacity: .65; margin-top: 1.4cqh; }
.foot { margin-top: auto; font-size: 4.6cqw; font-weight: 700; line-height: 1.5; }

/* intro */
.intro { background: #ff5a1f; color: #120a06; }
.intro h1 { font-family: "JB", monospace; font-weight: 800; font-size: 64cqw; line-height: .78; letter-spacing: -.08em; margin: 7cqh 0 0 -3cqw; }
.intro .stripe { position: absolute; inset: -20% -40% auto auto; width: 70%; height: 160%; background: repeating-linear-gradient(90deg, #120a06 0 2.2cqw, transparent 2.2cqw 4.4cqw); transform: rotate(18deg); opacity: .9; }
.intro .kick, .intro h1 { position: relative; }
.intro .foot { position: relative; background: #ff5a1f; padding: 2cqh 3cqw 0 0; margin-right: 6cqw; font-size: 4.2cqw; }
.intro .stripe { height: 120%; }

/* home */
.home { background: #3b1cff; color: #e9ff3b; }
.donut { position: relative; width: 74cqw; aspect-ratio: 1; margin: 3cqh auto 0; }
.donut svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
.donut circle { fill: none; stroke-width: 20; }
.donut .bg { stroke: rgba(255,255,255,.14); }
.donut .fg { stroke: #e9ff3b; stroke-dasharray: var(--p) 100; stroke-dashoffset: 0; }
.donut .nb { stroke: #b9a6ff; stroke-dasharray: var(--q) 100; stroke-dashoffset: calc(var(--p) * -1); }
.s.on .donut .nb { animation: sweep2 1.2s cubic-bezier(.2,.9,.2,1) 1.1s both; }
@keyframes sweep2 { from { stroke-dasharray: 0 100; } }
.s.on .donut .fg { animation: sweep 1.4s cubic-bezier(.2,.9,.2,1) .25s both; }
@keyframes sweep { from { stroke-dasharray: 0 100; } }
.donut .c { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; }
.donut .c b { font: 800 22cqw/0.9 "JB", monospace; letter-spacing: -.06em; color: #e9ff3b; }
.donut .c span { font: 700 3.4cqw "JB", monospace; letter-spacing: .2em; color: #fff; margin-top: 1.4cqh; }
.donut em { position: absolute; right: -3cqw; top: -1cqh; font: 800 9cqw "JB", monospace; font-style: normal; background: #e9ff3b; color: #3b1cff; padding: .1em .35em; transform: rotate(8deg); }
.legend { margin-top: 3cqh; display: grid; gap: 1cqh; }
.legend div { display: grid; grid-template-columns: 3.4cqw 1fr auto; align-items: center; gap: 2.4cqw; padding-bottom: 1cqh; border-bottom: 1px solid rgba(255,255,255,.18); }
.legend i { width: 3.4cqw; height: 3.4cqw; border-radius: 50%; }
.legend .a { background: #e9ff3b; } .legend .n { background: #b9a6ff; } .legend .b { background: rgba(255,255,255,.3); }
.legend dt { font-size: 3.8cqw; font-weight: 700; color: #fff; }
.legend dd { font: 800 5cqw "JB", monospace; color: #e9ff3b; text-align: right; }
.legend small { font: 700 2.8cqw "JB", monospace; color: #b9a6ff; margin-left: 1.2cqw; letter-spacing: .06em; }
.home .line { color: #fff; padding-top: 2cqh; } .home .line b { color: #e9ff3b; }
.home .note { color: #fff; }

/* far */
.far { background: #c6ff00; color: #0a0a0a; }
.photo { position: absolute; left: 0; right: 0; top: 0; height: 56cqh; margin: 0; clip-path: polygon(0 0, 100% 0, 100% 82%, 0 100%); }
.photo img { width: 100%; height: 100%; object-fit: cover; object-position: 55% 60%; display: block; filter: saturate(1.15) contrast(1.05); }
.photo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.45) 0, transparent 22%); }
.photo figcaption { position: absolute; left: 5cqw; bottom: 6cqh; z-index: 1; font: 800 3.2cqw "JB", "Hiragino Sans", monospace; letter-spacing: .12em; background: #0a0a0a; color: #c6ff00; padding: .4em .7em; transform: rotate(-4deg); }
.far .kick { position: relative; z-index: 1; color: #fff; }
.far .mega { font-size: 44cqw; margin-top: auto; position: relative; }
.far .line { margin-top: 1.5cqh; }

/* deep sleep */
.deep { background: radial-gradient(120% 80% at 80% 10%, #1d2a6b 0, #070a1f 60%); color: #dfe6ff; }
.deep .moon { position: absolute; right: -14cqw; top: 5cqh; width: 46cqw; aspect-ratio: 1; border-radius: 50%; background: #ffd84a; box-shadow: -10cqw 3cqw 0 0 #070a1f inset; opacity: .95; }
.hm { font-family: "JB", monospace; font-weight: 800; line-height: .85; margin-top: 18cqh; position: relative; }
.hm span { font-size: 36cqw; letter-spacing: -.06em; }
.hm small { font-size: 8cqw; margin: 0 3cqw 0 1.5cqw; font-weight: 700; }
.deep .hm { color: #fff; margin-top: 30cqh; }
.bars { display: flex; align-items: flex-end; gap: 1px; height: 11cqh; margin-top: 3cqh; }
.bars i { flex: 1; height: calc(var(--h) * 100%); background: currentColor; opacity: .28; }
.bars i.on { opacity: 1; flex: 0 0 3px; position: relative; }
.bars i.on::after { content: ""; position: absolute; left: 50%; top: -2.4cqh; width: 1.6cqh; height: 1.6cqh; margin-left: -.8cqh; border-radius: 50%; background: currentColor; }
.deep .bars { color: #ffd84a; }

/* awake */
.awake { background: linear-gradient(180deg, #ff8a3d 0, #ff2d6f 55%, #ff2d6f 100%); color: #14000a; }
.awake .sun { position: absolute; right: -14cqw; top: 5cqh; width: 46cqw; aspect-ratio: 1; border-radius: 50%; background: #fff4c2; box-shadow: 0 0 0 3cqw rgba(255,244,194,.35), 0 0 0 7cqw rgba(255,244,194,.15); }
.awake .rays { position: absolute; right: -14cqw; top: 5cqh; width: 46cqw; aspect-ratio: 1; transform: scale(2.6); background: repeating-conic-gradient(rgba(255,244,194,.22) 0 6deg, transparent 6deg 18deg); border-radius: 50%; -webkit-mask: radial-gradient(closest-side, transparent 40%, #000 42%, transparent 100%); mask: radial-gradient(closest-side, transparent 40%, #000 42%, transparent 100%); }
.s.on .rays { animation: spin 40s linear infinite; }
@keyframes spin { to { transform: scale(2.6) rotate(360deg); } }
.awake .hm { margin-top: 30cqh; color: #fff; text-shadow: 1.2cqw 1.2cqw 0 #14000a; }
.awake .big-line { font-size: 9cqw; font-weight: 900; line-height: 1.15; margin-top: 3cqh; letter-spacing: -.02em; }
.awake .bars { color: #14000a; }

/* live */
.live { background: #0a0a0a; color: #fff; padding-bottom: 6cqh; }
.live .head { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 4cqw; margin-top: 2cqh; }
.live .mega { color: #ff3df2; font-size: 30cqw; margin: 0 0 0 -1cqw; }
.live .mega span { font-size: 4.4cqw; margin: 1cqh 0 0 1cqw; }
.live .top { list-style: none; border-top: 2px solid #fff; margin-bottom: 1cqh; }
.live .top li { display: grid; grid-template-columns: 5cqw 1fr auto; gap: 1cqw; align-items: baseline; padding: .9cqh 0; border-bottom: 2px solid #fff; font-size: 3.6cqw; font-weight: 800; }
.live .top span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.live .top em { font-family: "JB", monospace; font-style: normal; color: #ff3df2; }
.live .top b { font-family: "JB", monospace; color: #ff3df2; }

.tix { list-style: none; flex: 1; min-height: 0; margin-top: 2.5cqh; display: grid; grid-template-columns: 1fr; grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); gap: .9cqh; }
.tix li { position: relative; min-height: 0; overflow: hidden; background: #ff3df2; color: #0a0a0a; display: grid; grid-template-columns: 17% 1fr; grid-template-rows: 1fr auto auto 1fr; column-gap: 3cqw; padding: 0 4cqw 0 0;
  -webkit-mask: radial-gradient(circle at 0 50%, transparent 1.4cqw, #000 1.5cqw) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 1.4cqw, #000 1.5cqw) right / 51% 100% no-repeat;
          mask: radial-gradient(circle at 0 50%, transparent 1.4cqw, #000 1.5cqw) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 1.4cqw, #000 1.5cqw) right / 51% 100% no-repeat; }
.tix time { grid-column: 1; grid-row: 1 / -1; display: grid; place-items: center; font: 800 min(4cqw, 2.4cqh)/1 "JB", monospace; letter-spacing: -.03em; border-right: 2px dashed rgba(10,10,10,.45); padding-left: 1.8cqw; }
.tix .t, .tix small { grid-column: 2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tix .t { grid-row: 2; font-size: min(3.2cqw, 1.9cqh); font-weight: 800; line-height: 1.35; }
.tix small { grid-row: 3; font-size: min(2.5cqw, 1.5cqh); opacity: .7; line-height: 1.35; }
.tix em { display: none; }
.live .src { background: #0a0a0a; }
/* film */
.film { background: radial-gradient(130% 70% at 50% 0, #4a0a12 0, #12030a 65%); color: #fff; padding-bottom: 6cqh; }
.film .mega { color: #ffcc33; font-size: 24cqw; margin: 2cqh 0 0 -1cqw; }
.film .mega span { font-size: 4cqw; }
.best { position: relative; margin: 1cqh 0 0 2cqw; width: 48cqw; flex: 0 0 auto; transform: rotate(-3deg); }
.best img { width: 100%; aspect-ratio: 300 / 420; object-fit: cover; display: block; box-shadow: 0 2cqw 6cqw rgba(0,0,0,.6), 0 0 0 1.2cqw #fff; background: #2a0d12; }
.best figcaption { position: absolute; left: 46cqw; top: 4cqh; width: 36cqw; transform: rotate(5deg); }
.best b { display: inline-block; font: 800 4.4cqw "JB", monospace; background: #ffcc33; color: #12030a; padding: .2em .45em; }
.best span { display: block; margin-top: 1.4cqh; font-size: 4.4cqw; font-weight: 900; line-height: 1.25; text-shadow: 0 .4cqw 1.6cqw #000; }
.best small { display: block; margin-top: .6cqh; font: 700 3cqw "JB", monospace; color: #ffcc33; }
.reel { margin: auto -7cqw 0; overflow: hidden; padding: 1.4cqh 0; background: #000; border-block: 1.2cqw dashed #2a0d12; }
.track { display: flex; gap: 2.4cqw; width: max-content; }
.s.on .track { animation: reel calc(var(--n) * 2.6s) linear infinite; }
@keyframes reel { to { transform: translateX(-50%); } }
.pf { position: relative; width: 19cqw; flex: 0 0 auto; }
.pf img { width: 100%; aspect-ratio: 300 / 420; object-fit: cover; display: block; background: #2a0d12; }
.pf span { position: absolute; right: 0; bottom: 0; font: 800 2.6cqw "JB", monospace; background: rgba(0,0,0,.78); color: #ffcc33; padding: .15em .35em; }
.film .src { background: #12030a; }

/* book */
.book { background: #efe6d2; color: #1f3a2e; padding-bottom: 6cqh; }
.book .mega { font-size: 22cqw; margin: 2cqh 0 2cqh -1cqw; }
.book .mega span { font-size: 4.4cqw; }
.shelf { list-style: none; flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); gap: 2.4cqh 4cqw; }
.shelf li { min-height: 0; display: flex; flex-direction: column; align-items: center; text-align: center; transform: rotate(var(--r)); }
.shelf img { flex: 1; min-height: 0; width: 100%; object-fit: contain; filter: drop-shadow(0 1cqw 1.4cqw rgba(31,58,46,.4)); }
.shelf time { font: 800 2.8cqw "JB", monospace; margin-top: .8cqh; }
.shelf span { font-size: 2.5cqw; font-weight: 700; line-height: 1.3; max-width: 100%; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

/* zoo */
.zoo { background: #0f5132; color: #f6efd9; padding-bottom: 6cqh; }
.zh { display: flex; align-items: baseline; justify-content: space-between; margin-top: .5cqh; }
.zoo .mega { color: #ffb347; font-size: 17cqw; margin: 0; display: flex; align-items: baseline; }
.zoo .mega span { display: inline; font-size: 6cqw; margin: 0 0 0 2cqw; letter-spacing: .25em; }
.zoo .sub { font: 800 9cqw/1 "JB", "Hiragino Sans", monospace; }
.zoo .sub small { font-size: 4.4cqw; margin-left: 1cqw; }
.pola { position: relative; flex: 1; margin: 1.5cqh -3cqw 1cqh; }
.pola figure { position: absolute; width: 35cqw; padding: 2cqw 2cqw 8cqw; border-radius: .4cqw;
  background: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .22 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"), linear-gradient(160deg, #fbf9f2 0%, #f1ecdf 55%, #e9e3d3 100%);
  box-shadow: 0 .2cqw .3cqw rgba(0,0,0,.25), 0 2.4cqw 4cqw -1.2cqw rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.6), inset 0 -.6cqw 1.2cqw rgba(120,100,60,.12);
  opacity: 0; transform: translateY(3cqh) rotate(var(--r)); transition: opacity .5s, transform .6s cubic-bezier(.2,1.4,.4,1); }
.pola .ph { position: relative; display: block; overflow: hidden; background: #1d1a16; box-shadow: inset 0 0 0 1px rgba(0,0,0,.25); }
.pola img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; filter: sepia(.22) saturate(.82) contrast(1.06) brightness(1.04) hue-rotate(-6deg); }
.pola .ph::after { content: ""; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(120% 120% at 50% 45%, transparent 55%, rgba(30,20,10,.38) 100%), linear-gradient(125deg, rgba(255,200,140,.22), transparent 40%, transparent 70%, rgba(80,140,170,.14));
  mix-blend-mode: multiply; }
.pola .ph::before { content: ""; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.14) 45%, transparent 60%); }
.pola figure::before { content: ""; position: absolute; z-index: 2; top: -1.6cqw; left: 50%; width: 15cqw; height: 4.4cqw; margin-left: -7.5cqw;
  background: linear-gradient(rgba(255,252,240,.62), rgba(240,232,210,.55)); box-shadow: 0 .2cqw .4cqw rgba(0,0,0,.12);
  transform: rotate(var(--t, -4deg)); clip-path: polygon(2% 0, 98% 4%, 100% 30%, 97% 62%, 100% 100%, 3% 96%, 0 70%, 3% 35%); }
.pola figcaption { position: absolute; left: 2cqw; right: 2cqw; bottom: 0; height: 8cqw; display: flex; align-items: center; justify-content: center;
  font: 500 5cqw/1 "Pen", cursive; color: #26324a; opacity: .88; white-space: nowrap; transform: rotate(-1.5deg); }
.pola figure:nth-child(1) { --r: -5deg; --t: 6deg; left: 5cqw; top: 0; }
.pola figure:nth-child(2) { --r: 4deg; --t: -8deg; right: 5cqw; top: 0; }
.pola figure:nth-child(3) { --r: 3deg; left: 8cqw; bottom: 0; }
.pola figure:nth-child(3)::before, .pola figure:nth-child(4)::before { display: none; }
.pola figure:nth-child(4) { --r: -6deg; right: 6cqw; bottom: 0; }
.s.on .pola figure { opacity: 1; transform: rotate(var(--r)); }
.s.on .pola figure:nth-child(2) { transition-delay: .25s; }
.s.on .pola figure:nth-child(3) { transition-delay: .5s; }
.s.on .pola figure:nth-child(4) { transition-delay: .75s; }
.zl { list-style: none; border-top: 2px solid #f6efd9; }
.zl li { display: grid; grid-template-columns: 1fr auto auto; align-items: baseline; column-gap: 2.5cqw; padding: .5cqh 0; border-bottom: 1px solid rgba(246,239,217,.5); }
.zl span { font-size: 3.6cqw; font-weight: 800; white-space: nowrap; }
.zl b { font-size: 3cqw; letter-spacing: .05em; text-align: right; }
.zl time { font: 700 2.8cqw "JB", monospace; color: #ffb347; text-align: right; min-width: 25cqw; }

/* bake */
.bake { background: #f3c77a; color: #5a2d0c; }
.pan { margin: 5cqh -3cqw 0; padding: 4.5cqw 3.5cqw 3cqw; border-radius: 3cqw; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3cqw 2.5cqw;
  background: radial-gradient(130% 90% at 30% 20%, #fbf6ea, #efe5cf); box-shadow: 0 0 0 2.2cqw #9aa0a6, 0 0 0 2.6cqw #6f757b, 0 3cqw 5cqw rgba(90,45,12,.35); transform: rotate(-1.5deg); }
.pan figure { display: flex; flex-direction: column; align-items: center; opacity: 0; }
.pan span { display: block; width: 100%; aspect-ratio: 1; border-radius: 50%; overflow: hidden; box-shadow: 0 1cqw 1.6cqw rgba(90,45,12,.35), inset 0 0 0 .6cqw rgba(255,255,255,.35); }
.pan img { display: block; width: 100%; height: 100%; object-fit: cover; }
.pan figcaption { margin-top: 1cqh; font: 600 4.2cqw/1 "Pen", cursive; color: #5a2d0c; white-space: nowrap; }
.pan figcaption { display: flex; flex-direction: column; align-items: center; gap: .3cqh; }
.pan figcaption b { font-weight: 500; color: #b5651d; }
.pan.wide { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2.5cqw 2cqw; padding: 4cqw 3cqw 2.5cqw; }
.pan.wide figcaption { font-size: 3.7cqw; }
.s.on .pan figure { animation: puff .9s cubic-bezier(.2,1.6,.4,1) both; animation-delay: calc(.3s + var(--d)); }
@keyframes puff { from { transform: scale(.4); opacity: 0; } to { opacity: 1; } }
.bake .mega { margin-top: auto; font-size: 38cqw; }
.live .line { margin-top: 1.5cqh; flex: none; }
.zoo .line { margin-top: .8cqh; flex: none; }
.bake .line { margin-top: 2cqh; }
.bake .mega span { font-size: 5cqw; letter-spacing: .2em; }

/* summary */
.sum { background: #f4f1ea; color: #0a0a0a; }
.tiles { display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(0, 1fr); gap: 2cqw; margin-top: 3cqh; flex: 1; min-height: 0; }
.tiles > div { padding: 3cqw; display: flex; flex-direction: column; border-radius: 2cqw; }
.tiles small { font-size: 3cqw; font-weight: 700; }
.tiles b { font-family: "JB", monospace; font-size: min(13cqw, 6.4cqh); line-height: 1; margin-top: auto; letter-spacing: -.05em; }
.tiles i { font-family: "JB", monospace; font-style: normal; font-size: 3cqw; font-weight: 700; }
.t1 { background: #3b1cff; color: #e9ff3b; } .t2 { background: #c6ff00; }
.t3 { background: #070a1f; color: #ffd84a; } .t4 { background: #ff2d6f; }
.t5 { background: #0a0a0a; color: #ff3df2; grid-column: 1 / -1; }
.t8 { background: #0f5132; color: #ffb347; } .t9 { background: #f3c77a; color: #5a2d0c; }
.t6 { background: #1a0508; color: #ffcc33; } .t7 { background: #e9dfc8; color: #1f3a2e; }

.src { position: absolute; z-index: 7; right: 4cqw; bottom: 2.2cqh; font: 700 2.5cqw "JB", "Hiragino Sans", monospace; letter-spacing: .06em; color: inherit; opacity: .75; text-decoration: none; border-bottom: 1px solid currentColor; padding-bottom: .1em; }
.src:hover { opacity: 1; }
.intro .src { background: #ff5a1f; opacity: 1; padding: .2em .4em; }
.s.on > .src { animation: none; }
.nav { position: absolute; inset: 0; z-index: 4; display: grid; grid-template-columns: 1fr 2fr; }
.nav button { background: none; border: 0; cursor: pointer; }
.hint { position: absolute; z-index: 6; bottom: 2cqh; left: 4cqw; text-align: left; font: 600 2.4cqw "JB", monospace; letter-spacing: .2em; color: rgba(0,0,0,.45); pointer-events: none; transition: opacity .4s; }
</style></head><body>
<div class="story" id="story">
  <div class="bar">${slides.map((_, k) => `<i role="button" tabindex="0" aria-label="${k + 1} 枚目へ"><b></b></i>`).join("")}</div>
  ${slides.join("\n")}
  <div class="nav"><button aria-label="前へ" id="prev"></button><button aria-label="次へ" id="next"></button></div>
  <button id="pp" aria-label="一時停止">❚❚</button>
  <div class="hint" id="hint">TAP →</div>
</div>
<script>
const story = document.getElementById("story"), pp = document.getElementById("pp");
const ss = [...story.querySelectorAll(".s")], bars = [...story.querySelectorAll(".bar i")];
const DUR = 6500; let i = 0, t, left = DUR, started = 0, paused = false;
story.style.setProperty("--dur", DUR + "ms");
const last = () => i === ss.length - 1;
function arm() { clearTimeout(t); started = Date.now(); if (!last()) t = setTimeout(() => show(i + 1), left); }
function show(n) {
  i = Math.max(0, Math.min(ss.length - 1, n));
  ss.forEach((s, k) => s.classList.toggle("on", k === i));
  bars.forEach((b, k) => { b.className = k < i ? "done" : k === i ? "now" : ""; const x = b.firstChild; x.style.animation = "none"; x.offsetWidth; x.style.animation = ""; });
  left = DUR; clearTimeout(t);
  if (last()) bars[i].className = "done"; else if (!paused) arm();
  if (i > 0) document.getElementById("hint").style.opacity = 0;
}
// 一時停止: 右上のボタン・スペースキーで切り替え、長押しのあいだも止める
function setPaused(p) {
  if (p === paused) return;
  paused = p; story.classList.toggle("paused", p);
  pp.textContent = p ? "▶" : "❚❚"; pp.setAttribute("aria-label", p ? "再生" : "一時停止");
  if (p) { clearTimeout(t); left = Math.max(0, left - (Date.now() - started)); } else arm();
}
bars.forEach((b, k) => { b.addEventListener("click", () => show(k)); b.addEventListener("keydown", (e) => { if (e.key === "Enter") show(k); }); });
pp.onclick = (e) => { e.stopPropagation(); setPaused(!paused); };
let holdT, held = false, holdWas = false;
for (const id of ["prev", "next"]) {
  const el = document.getElementById(id);
  el.addEventListener("pointerdown", () => { held = false; holdWas = paused; holdT = setTimeout(() => { held = true; setPaused(true); }, 220); });
  el.addEventListener("pointerup", () => { clearTimeout(holdT); if (held && !holdWas) setPaused(false); });
  el.addEventListener("pointerleave", () => { clearTimeout(holdT); if (held && !holdWas) setPaused(false); held = false; });
  el.addEventListener("click", () => { if (held) { held = false; return; } show(i + (id === "next" ? 1 : -1)); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}
addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") show(i + 1);
  if (e.key === "ArrowLeft") show(i - 1);
  if (e.key === " ") { e.preventDefault(); setPaused(!paused); }
});
show(Number(new URLSearchParams(location.search).get("s")) || 0);
</script>
</body></html>`;
writeFileSync(out, html);
console.log("wrote", out, html.length);
