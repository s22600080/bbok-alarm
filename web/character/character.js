'use strict';
/* 앱의 PartsRenderer.kt와 같은 순서와 자리로 그린다. 링크 모양은 앱의 Share.kt와 같다: #c=(Parts JSON을 base64url로) */
const START = { shape: 'round', color: '#C6B2E7', color2: '#FFFFFF', accent: '#F2A65A', pattern: 'none', eyes: 'dot', mouth: 'smile', cheeks: 'blush', face: 'none', neck: 'none', fx: 'none', ears: 'none', top: 'dot', wings: 'none', sticker: 'none', stkx: 92, stky: 48, stks: 1, stkr: 0 };
const $ = id => document.getElementById(id), COLORS = ['color', 'color2', 'accent'], CATS = Object.keys(PPYOK.svg), LIMIT = { stkx: [0, 120], stky: [0, 120], stks: [0.4, 2.5], stkr: [-180, 180] };

/* 모르는 값은 버리고 기본값을 쓴다. 링크는 누구나 만들 수 있으므로 여기서만 받아들인다 */
function clean(p) {
  const o = { ...START }; if (!p || typeof p !== 'object') return o;
  for (const c of CATS) if (typeof p[c] === 'string' && Object.hasOwn(PPYOK.svg[c], p[c])) o[c] = p[c];
  for (const c of COLORS) { const v = p[c]; if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) o[c] = v.toUpperCase(); else if (Number.isInteger(v)) o[c] = '#' + (v & 0xffffff).toString(16).padStart(6, '0').toUpperCase(); }
  for (const [k, [a, b]] of Object.entries(LIMIT)) if (Number.isFinite(p[k])) o[k] = Math.min(b, Math.max(a, p[k]));
  return o;
}
function svg(p, box = '-8 -14 136 136') {
  const g = PPYOK.geo[p.shape], part = (c, t = '') => p[c] === 'none' ? '' : `<g${t ? ` transform="${t}"` : ''}>${PPYOK.svg[c][p[c]].replace(/\{\{(color2?|accent)\}\}/g, (_, k) => p[k])}</g>`;
  return `<svg viewBox="${box}" aria-hidden="true">` + part('wings', `translate(${g[5]} 0)`) + part('wings', `translate(${120 - g[5]} 0) scale(-1 1)`) + part('ears', `translate(${60 * (1 - g[2])} ${g[1]}) scale(${g[2]} 1)`)
    + ['shape', 'pattern', 'cheeks', 'eyes', 'mouth', 'face'].map(c => part(c)).join('') + part('neck', `translate(${60 * (1 - g[4])} ${g[3]}) scale(${g[4]} 1)`) + part('top', `translate(0 ${g[0] - 30})`) + part('fx')
    + part('sticker', `translate(${p.stkx} ${p.stky}) rotate(${p.stkr}) scale(${p.stks})`) + '</svg>';
}
const pack = p => btoa(JSON.stringify({ ...p, ...Object.fromEntries(COLORS.map(c => [c, parseInt('FF' + p[c].slice(1), 16) | 0])) })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function unpack(text) { const m = /[#&]c=([\w-]{8,4000})/.exec(text); if (!m) return null; try { return clean(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))); } catch { return null; } }

const TABS = [['모양', ['shape', 'pattern', 'wings']], ['얼굴', ['eyes', 'mouth', 'cheeks', 'face']], ['머리', ['ears', 'top']], ['꾸미기', ['neck', 'fx']], ['색', []], ['스티커', ['sticker']]];
const TITLE = { shape: '몸 모양', pattern: '무늬', wings: '날개', eyes: '눈', mouth: '입', cheeks: '볼', face: '얼굴 꾸밈', ears: '귀', top: '머리 위', neck: '목 꾸밈', fx: '분위기', sticker: '스티커' };
const CROP = { eyes: '32 48 56 44', mouth: '32 56 56 44', cheeks: '24 48 72 56', face: '28 44 64 52', ears: '8 -4 104 82', top: '8 -10 104 82', neck: '20 74 80 46', sticker: '70 26 44 44' };
const load = () => { try { return clean(JSON.parse(localStorage.getItem('ppyok-character'))); } catch { return { ...START }; } };
let me = load(), tab = 0, past = []; const say = t => { $('say').textContent = t; };
const btn = (html, label, on, f) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-pressed', on); if (label) b.append(label); b.onclick = f; return b; };
function set(next, keep) { if (!keep) { past.push(me); past = past.slice(-50); } me = clean(next); try { localStorage.setItem('ppyok-character', JSON.stringify(me)); } catch { /* 저장소를 못 쓰면 이번만 쓴다 */ } draw(); }
function look() { $('show').innerHTML = svg(me); $('undo').disabled = !past.length; }
function draw() {
  look(); const same = p => JSON.stringify(clean(p)) === JSON.stringify(me);
  $('ready').replaceChildren(...PPYOK.ready.map(([n, p]) => btn(svg(clean(p)), n, same(p), () => { set(p); say(`${n}로 바꿨어요.`); })));
  $('tabs').replaceChildren(...TABS.map(([n], i) => btn('', n, i === tab, () => { tab = i; draw(); $('tabs').children[i].focus(); })));
  const box = $('opts'), title = t => Object.assign(document.createElement('h2'), { textContent: t }); box.replaceChildren();
  for (const c of TABS[tab][1]) { const g = document.createElement('div'); g.className = 'grid'; g.append(...PPYOK.options[c].map(o => btn(svg({ ...me, [c]: o, ...(c === 'sticker' ? { stkx: 92, stky: 48, stks: 1, stkr: 0 } : {}) }, CROP[c]), PPYOK.names[c][o], me[c] === o, () => set({ ...me, [c]: o })))); box.append(title(TITLE[c]), g); }
  if (tab === 4) for (const [c, n] of [['color', '몸'], ['color2', '무늬'], ['accent', '꾸밈']]) {
    const s = document.createElement('div'); s.className = 'sw'; s.append(...PPYOK.swatches.map(([v, name]) => { const b = btn('', '', me[c] === v.toUpperCase(), () => set({ ...me, [c]: v })); b.style.background = v; b.setAttribute('aria-label', `${n} ${name}`); return b; }));
    const i = Object.assign(document.createElement('input'), { type: 'color', value: me[c].toLowerCase() }); i.setAttribute('aria-label', `${n} 색 직접 고르기`); i.onchange = () => set({ ...me, [c]: i.value }); s.append(i); box.append(title(n), s);
  }
  if (tab === 5 && me.sticker !== 'none') for (const [k, n] of [['stkx', '왼쪽·오른쪽'], ['stky', '위·아래'], ['stks', '크기'], ['stkr', '기울기']]) {
    const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'range', min: LIMIT[k][0], max: LIMIT[k][1], step: k === 'stks' ? 0.05 : 1, value: me[k] }); let was = null; i.oninput = () => { was ??= me; me = clean({ ...me, [k]: +i.value }); look(); }; i.onchange = () => { if (was) past.push(was); was = null; set(me, true); }; l.append(n, i); box.append(l);
  }
}
const pick = a => a[Math.floor(Math.random() * a.length)];
$('mix').onclick = () => { const p = { ...START }; for (const c of ['shape', 'eyes', 'mouth', 'cheeks']) p[c] = pick(PPYOK.options[c]); for (const c of ['pattern', 'neck', 'fx', 'ears', 'top']) if (Math.random() < 0.5) p[c] = pick(PPYOK.options[c]); else p[c] = 'none'; if (Math.random() < 0.25) p.face = pick(PPYOK.options.face); if (Math.random() < 0.33) p.wings = pick(PPYOK.options.wings); for (const c of COLORS) p[c] = pick(PPYOK.swatches)[0]; set(p); say('섞었어요.'); };
$('undo').onclick = () => { const p = past.pop(); if (p) { set(p, true); say('되돌렸어요.'); } };
const url = () => `${location.origin}/character/#c=${pack(me)}`, phone = /Android/i.test(navigator.userAgent);
$('how').textContent = phone ? '앱이 열리면 바꿀지 물어봐요. 앱을 먼저 설치해야 해요.' : '컴퓨터에서는 링크를 복사해 내 폰으로 보내고, 폰에서 열어 앱으로 보내기를 눌러 주세요.'; $('send').hidden = !phone;
$('send').onclick = () => { location.href = `intent://bbok-alarm.vercel.app/character/#c=${pack(me)}#Intent;scheme=https;package=kr.bbok.ppyok;end`; };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(url()); say('링크를 복사했어요.'); } catch { $('got').value = url(); $('got').closest('details').open = true; $('got').select(); say('아래 칸의 링크를 복사해 주세요.'); } };
const take = text => { const p = unpack(text); if (p) { set(p); say('캐릭터를 가져왔어요.'); } else say('캐릭터 링크를 읽지 못했어요. 끝까지 복사됐는지 봐 주세요.'); };
$('open').onclick = () => take($('got').value);
const hash = () => { if (location.hash.includes('c=')) { const h = location.hash; history.replaceState(null, '', location.pathname); take(h); } };
addEventListener('hashchange', hash); draw(); hash();
