// The hidden arcade: snake and 2048, built the first time somebody finds it.
import './arcade.css';
type P = { x: number; y: number };
const TEXT = {
  en: { title: 'You found the arcade', close: 'Close', snake: 'Snake', about: 'What is this?', help: 'You are a drop of water. Eat the microplastics, and mind your own tail.', keys: 'Arrow keys or WASD. On a phone, swipe.', start: 'Start', again: 'Again', over: 'Game over', score: 'Score', best: 'Best', slide: 'Push the tiles together until one says 2048.', win: '2048. Well done.', stuck: 'No moves left', fresh: 'New game', p1: 'Two ways in: ↑ ↑ ↓ ↓ ← → ← → B A on any page, or five quick presses on the seal at the top of the home page.', p2: 'Your best scores stay in this browser and go nowhere else.' },
  zh: { title: '你找到街机了', close: '关闭', snake: '贪吃蛇', about: '这是什么', help: '你是一滴水，去吃微塑料，小心别咬到自己。', keys: '方向键或 WASD，手机上滑动。', start: '开始', again: '再来', over: '结束了', score: '得分', best: '最高', slide: '把数字推到一起，凑出 2048。', win: '2048，厉害。', stuck: '走不动了', fresh: '重开', p1: '进来有两种办法：在任意页面按 ↑ ↑ ↓ ↓ ← → ← → B A，或者在首页连按五下顶上的印章。', p2: '最高分只存在你自己的浏览器里。' }
};
const best = (k: string, v?: number) => { try { if (v !== undefined) localStorage.setItem(k, String(v)); return Number(localStorage.getItem(k) ?? 0); } catch { return v ?? 0; } };
let box: HTMLDialogElement | null = null;

export function openArcade(lang: 'en' | 'zh') { (box ??= build(TEXT[lang])).showModal(); }

function build(t: (typeof TEXT)['en']) {
  const d = document.createElement('dialog');
  d.className = 'arcade'; d.setAttribute('aria-label', t.title);
  d.innerHTML = `
  <div class="arcade-top"><h2>${t.title}</h2><button type="button" class="btn" data-x>${t.close}</button></div>
  <div class="choices"><button type="button" class="choice" data-tab="snake" aria-pressed="true">${t.snake}</button><button type="button" class="choice" data-tab="tiles" aria-pressed="false">2048</button><button type="button" class="choice" data-tab="about" aria-pressed="false">${t.about}</button></div>
  <section data-pane="snake"><p class="small">${t.help} ${t.keys}</p><p class="meta">${t.score} <b data-s>0</b> · ${t.best} <b data-sb>0</b></p>
    <div class="arcade-field"><canvas width="400" height="400"></canvas><div class="arcade-over" data-so><p class="serif" data-sm></p><button type="button" class="btn solid" data-go>${t.start}</button></div></div></section>
  <section data-pane="tiles" hidden><p class="small">${t.slide} ${t.keys}</p><p class="meta">${t.score} <b data-t>0</b> · ${t.best} <b data-tb>0</b></p>
    <div class="arcade-field"><div class="arcade-grid" data-grid></div><div class="arcade-over" data-to hidden><p class="serif" data-tm></p><button type="button" class="btn solid" data-new>${t.again}</button></div></div></section>
  <section data-pane="about" hidden><p>${t.p1}</p><p>${t.p2}</p></section>`;
  document.body.append(d);
  const $ = <T extends HTMLElement>(s: string) => d.querySelector<T>(s)!;
  let tab = 'snake';
  $('[data-x]').onclick = () => d.close();
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab!;
    d.querySelectorAll<HTMLElement>('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    d.querySelectorAll<HTMLElement>('[data-pane]').forEach((x) => (x.hidden = x.dataset.pane !== tab));
  }));

  // ---- snake ----
  const N = 20, C = 20, cv = $<HTMLCanvasElement>('canvas'), g = cv.getContext('2d')!;
  let body: P[] = [], dir: P = { x: 1, y: 0 }, next = dir, food: P = { x: 14, y: 10 }, score = 0, timer = 0;
  $('[data-sb]').textContent = String(best('snake-best'));
  const place = () => { do food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; while (body.some((s) => s.x === food.x && s.y === food.y)); };
  const draw = () => {
    g.fillStyle = '#efebe2'; g.fillRect(0, 0, 400, 400);
    g.fillStyle = '#bd3620'; g.beginPath(); g.arc(food.x * C + C / 2, food.y * C + C / 2, C * 0.28, 0, 7); g.fill();
    body.forEach((s, i) => { g.fillStyle = `rgba(47,94,90,${1 - (i / body.length) * 0.55})`; g.beginPath(); g.roundRect(s.x * C + 1.5, s.y * C + 1.5, C - 3, C - 3, 6); g.fill(); });
  };
  const reset = () => { body = [{ x: 5, y: 10 }, { x: 4, y: 10 }, { x: 3, y: 10 }]; dir = next = { x: 1, y: 0 }; score = 0; $('[data-s]').textContent = '0'; place(); draw(); };
  const lose = () => {
    clearInterval(timer); timer = 0;
    if (score > best('snake-best')) $('[data-sb]').textContent = String(best('snake-best', score));
    $('[data-sm]').textContent = t.over; $('[data-go]').textContent = t.again; $('[data-so]').hidden = false;
  };
  const tick = () => {
    dir = next;
    const h = { x: body[0].x + dir.x, y: body[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || body.some((s) => s.x === h.x && s.y === h.y)) return lose();
    body.unshift(h);
    if (h.x === food.x && h.y === food.y) { $('[data-s]').textContent = String((score += 10)); place(); } else body.pop();
    draw();
  };
  $('[data-go]').onclick = () => { reset(); $('[data-so]').hidden = true; clearInterval(timer); timer = window.setInterval(tick, 110); };
  d.addEventListener('close', () => { if (timer) lose(); });
  reset();

  // ---- 2048 ----
  let cells: number[] = [], total = 0, won = false;
  $('[data-tb]').textContent = String(best('n2048-best'));
  const spawn = () => { const free = cells.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (free.length) cells[free[Math.floor(Math.random() * free.length)]] = Math.random() < 0.9 ? 2 : 4; };
  const paint = () => {
    $('[data-grid]').innerHTML = cells.map((v) => `<i data-v="${v}">${v || ''}</i>`).join('');
    $('[data-t]').textContent = String(total);
    if (total > best('n2048-best')) $('[data-tb]').textContent = String(best('n2048-best', total));
  };
  const fresh = () => { cells = Array(16).fill(0); total = 0; won = false; spawn(); spawn(); paint(); $('[data-to]').hidden = true; };
  const say = (m: string) => { $('[data-tm]').textContent = m; $('[data-to]').hidden = false; };
  const push = (v: P) => {
    let moved = false, made = false;
    for (let i = 0; i < 4; i++) {
      const at = Array.from({ length: 4 }, (_, j) => (v.x ? i * 4 + (v.x > 0 ? 3 - j : j) : (v.y > 0 ? 3 - j : j) * 4 + i));
      const line = at.map((k) => cells[k]).filter(Boolean), out: number[] = [];
      while (line.length) { const a = line.shift()!; if (line[0] === a) { line.shift(); out.push(a * 2); total += a * 2; if (a === 1024 && !won) won = made = true; } else out.push(a); }
      at.forEach((k, j) => { const n = out[j] ?? 0; if (cells[k] !== n) moved = true; cells[k] = n; });
    }
    if (!moved) return;
    spawn(); paint();
    if (made) say(t.win);
    else if (cells.every((c, k) => c && c !== (k % 4 < 3 ? cells[k + 1] : 0) && c !== cells[k + 4])) say(t.stuck);
  };
  $('[data-new]').onclick = fresh;
  fresh();

  const KEYS: Record<string, P> = { ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 } };
  const steer = (v: P) => { if (tab === 'snake') { if (v.x !== -dir.x || v.y !== -dir.y) next = v; } else if (tab === 'tiles' && $('[data-to]').hidden) push(v); };
  d.addEventListener('keydown', (e) => { const v = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (v && tab !== 'about') { e.preventDefault(); steer(v); } });
  let from: P | null = null;
  d.querySelectorAll<HTMLElement>('.arcade-field').forEach((f) => {
    f.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
    f.addEventListener('pointerup', (e) => { if (!from) return; const x = e.clientX - from.x, y = e.clientY - from.y; from = null; if (Math.max(Math.abs(x), Math.abs(y)) > 20) steer(Math.abs(x) > Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) }); });
  });
  return d;
}
