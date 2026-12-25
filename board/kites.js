/* 추세판 — 12-25 사장님 「추세선을 올려놓은 게시물 옆에 그래프로 · 아래에는 대기하고 있는 영상들 · 왼쪽은 롱폼 게시됨 추세선 / 숏폼 추세선 / 하단 대기 영상」
   채널마다 롱폼 줄·숏폼 줄: 올려놓은 편과 그 옆 추세선(올린 뒤 시간 → 조회수), 그 줄이 열렸는지(다음 편을 올리는지), 아래에는 기다리는 영상.
   자료 = app_state board_ds_kites(10분마다) · board_ds_kitewait(대기 영상 표지) — 제작맥 ~/tools/kite_board.py 가 올림. 이 파일은 읽기만 한다. */
(() => {
const host = document.querySelector('#kite-board'); if (!host) return
const root = host.attachShadow({ mode: 'open' })
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const num = n => Number(n || 0).toLocaleString('ko-KR')
const short = n => n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + '만' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + '천' : String(Math.round(n))
const KN = { L: '롱폼', S: '숏폼' }
let data = null, thumbs = {}, pick = {}, group = localStorage.getItem('kite_group') || '전체', open = localStorage.getItem('kite_open') !== '0'

const css = `
:host{display:block;margin:0 0 20px;font-family:var(--font-anthropic-sans,-apple-system,"Apple SD Gothic Neo",sans-serif);color:var(--color-fg,#1f1e1d)}
*{box-sizing:border-box}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 10px}
h2{margin:0;font-size:17px;font-weight:600}
.sub{font-size:12px;color:var(--color-fg-muted,#73726c)}
.chips{display:flex;gap:6px;margin-left:auto}
button{font:inherit;cursor:pointer}
.chip{border:1px solid var(--color-border-line,rgba(31,30,29,.13));background:#fff;border-radius:999px;padding:4px 11px;font-size:12px;color:var(--color-text-secondary,#5e5d59)}
.chip[aria-pressed=true]{background:#1f1e1d;color:#fff;border-color:#1f1e1d}
.fold{border:0;background:none;padding:0 2px;font-size:12px;color:var(--color-fg-muted,#73726c);text-decoration:underline}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,430px),1fr));gap:12px}
.ch{background:var(--color-panel,#fff);border:1px solid var(--color-border-line,rgba(31,30,29,.13));border-radius:10px;padding:12px 12px 10px;min-width:0}
.ch>header{display:flex;align-items:baseline;gap:8px;margin:0 0 6px}
.ch>header b{font-size:15px}
.tag{font-size:11px;color:var(--color-fg-muted,#73726c);border:1px solid var(--color-border-line,rgba(31,30,29,.13));border-radius:4px;padding:0 5px}
.track{display:grid;grid-template-columns:34px minmax(0,1fr);gap:8px;padding:9px 0 8px;border-top:1px solid var(--cds-chart-grid,#e8e6dc)}
.lab{font-size:12.5px;font-weight:700;padding-top:1px}
.lab small{display:block;font-weight:400;font-size:10px;color:var(--color-fg-muted,#73726c);margin-top:2px;white-space:nowrap;letter-spacing:-.3px}
.row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:10px;align-items:start}
.post{display:flex;gap:8px;min-width:0;text-decoration:none;color:inherit}
.post img{flex:none;width:72px;height:41px;object-fit:cover;border-radius:5px;background:#eceae2}
.post img.v{width:36px;height:64px}
.post .t{font-size:12.5px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all}
.post .m{font-size:11.5px;color:var(--color-fg-muted,#73726c);margin-top:2px;font-variant-numeric:tabular-nums}
.post .m b{color:var(--color-fg,#1f1e1d);font-weight:600}
.none{font-size:12px;color:var(--color-fg-muted,#73726c);padding:4px 0}
.chart{position:relative;min-width:0}
svg{display:block;width:100%;height:auto;overflow:visible;max-width:330px}
.st{font-size:11.5px;margin:0 0 2px;display:flex;gap:5px;align-items:center;font-variant-numeric:tabular-nums;color:var(--color-text-secondary,#5e5d59);white-space:nowrap}
.st i{font-style:normal;font-weight:700}
.st.up i{color:var(--color-ok,#2f7d4f)} .st.flat i{color:var(--color-warn,#b26b00)} .st.pre i{color:#8a8880}
.tip{position:absolute;pointer-events:none;top:16px;background:#1f1e1d;color:#fff;font-size:11px;padding:3px 7px;border-radius:5px;white-space:nowrap;transform:translateX(-50%);display:none;z-index:2;font-variant-numeric:tabular-nums}
.gate{margin-top:6px;font-size:12px;line-height:1.45;border-radius:6px;padding:4px 8px;background:#f4f3ee;color:var(--color-text-secondary,#5e5d59);word-break:keep-all}
.gate b{font-weight:600;color:var(--color-fg,#1f1e1d)}
.gate span{color:var(--color-fg-muted,#73726c)}
.gate.open{background:#e8f3ec}.gate.open b{color:var(--color-ok,#2f7d4f)}
.gate.wait{background:#fbf1df}.gate.wait b{color:var(--color-warn,#b26b00)}
.more{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.more button{border:1px solid var(--color-border-line,rgba(31,30,29,.13));background:#fff;border-radius:5px;padding:2px 6px;font-size:11px;color:var(--color-text-secondary,#5e5d59);font-variant-numeric:tabular-nums}
.more button[aria-pressed=true]{border-color:#1f1e1d;color:#1f1e1d;font-weight:600}
.more span{font-size:11px;color:var(--color-fg-muted,#73726c);align-self:center}
.waitbox{display:grid;grid-template-columns:34px minmax(0,1fr);gap:8px;border-top:1px solid var(--cds-chart-grid,#e8e6dc);padding-top:8px}
.wcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 14px}
.wl{font-size:11.5px;color:var(--color-fg-muted,#73726c);margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wl b{color:var(--color-fg,#1f1e1d);font-weight:600}
.ws{display:flex;gap:5px;align-items:flex-end;overflow-x:auto;scrollbar-width:none}
.w{flex:none;position:relative;width:64px;height:36px;border-radius:4px;overflow:hidden;background:#eceae2}
.w.s{width:34px;height:60px}
.w img{width:100%;height:100%;object-fit:cover;display:block}
.w .n{position:absolute;left:2px;top:2px;background:rgba(31,30,29,.78);color:#fff;border-radius:3px;font-size:9.5px;padding:0 3px;line-height:14px}
.w.first{outline:2px solid #1f1e1d;outline-offset:-2px}
.w.rest{display:flex;align-items:center;justify-content:center;background:none;border:1px dashed var(--color-border-line,rgba(31,30,29,.25));font-size:11px;color:var(--color-text-secondary,#5e5d59);width:40px}
.err{font-size:12px;color:var(--color-fg-muted,#73726c)}
@media (max-width:540px){.row{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:8px}.post{flex-direction:column;gap:4px}.post img{width:64px;height:36px}.post img.v{width:30px;height:53px}.post .t{font-size:12px;-webkit-line-clamp:3}.track,.waitbox{grid-template-columns:32px minmax(0,1fr);gap:6px}.chips{margin-left:0}.wcols{grid-template-columns:minmax(0,1fr)}.ch{padding:10px 9px 9px}.st{white-space:normal}}
`

function chart(p, cap, key, narrow) {
  const pts = (p.pts || []).map(([m, v]) => [m / 60, v])
  if (pts.length < 2) return '<div class="none">추세 기록이 아직 없습니다</div>'
  const W = narrow ? 172 : 260, H = narrow ? 74 : 78, L = 4, R = narrow ? 30 : 34, T = 7, B = 15
  const xmax = Math.max(cap, pts[pts.length - 1][0]) * 1.02, ymax = Math.max(10, ...pts.map(q => q[1])) * 1.12
  const x = h => L + (W - L - R) * h / xmax, y = v => T + (H - T - B) * (1 - v / ymax)
  const up = p.s === '오르는 중', pre = !p.s || p.s === '판정 전' || p.s === '기록만'
  const ink = up ? 'var(--color-ok,#2f7d4f)' : pre ? '#8a8880' : 'var(--color-warn,#b26b00)'
  const line = pts.map(([h, v], i) => (i ? 'L' : 'M') + x(h).toFixed(1) + ' ' + y(v).toFixed(1)).join('')
  const lastH = pts[pts.length - 1][0], tail = pts.filter(([h]) => h >= lastH - 3)
  const tailLine = tail.length > 1 ? tail.map(([h, v], i) => (i ? 'L' : 'M') + x(h).toFixed(1) + ' ' + y(v).toFixed(1)).join('') : ''
  const [eh, ev] = pts[pts.length - 1]
  const ticks = [0, 24, 48, 72].filter(h => h <= xmax)
  return `<svg viewBox="0 0 ${W} ${H}" data-chart="${esc(key)}" role="img" aria-label="올린 뒤 시간에 따른 조회수 추세선">
<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--cds-chart-axis,#8a8880)" stroke-width="1"/>
${ticks.map(h => `<line x1="${x(h)}" x2="${x(h)}" y1="${y(0)}" y2="${y(0) + 3}" stroke="var(--cds-chart-axis,#8a8880)"/><text x="${x(h)}" y="${H - 2}" font-size="9" text-anchor="${h ? 'middle' : 'start'}" fill="var(--color-fg-muted,#73726c)">${h ? h / 24 + '일' : '올림'}</text>`).join('')}
${cap <= xmax ? `<line x1="${x(cap)}" x2="${x(cap)}" y1="${T}" y2="${y(0)}" stroke="var(--cds-chart-reference,#b0aea5)" stroke-dasharray="3 3"/>` : ''}
<path d="${line}L${x(eh).toFixed(1)} ${y(0)}L${x(pts[0][0]).toFixed(1)} ${y(0)}Z" fill="${ink}" opacity=".09"/>
<path d="${line}" fill="none" stroke="${ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity="${tailLine ? .55 : 1}"/>
${tailLine ? `<path d="${tailLine}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
<circle cx="${x(eh)}" cy="${y(ev)}" r="4" fill="${ink}" stroke="#fff" stroke-width="2"/>
<text x="${x(eh) + 7}" y="${Math.max(T + 4, y(ev) + 3)}" font-size="10" font-weight="600" fill="var(--color-fg,#1f1e1d)">${short(ev)}</text>
<line class="cross" y1="${T}" y2="${y(0)}" stroke="#1f1e1d" stroke-width="1" opacity=".35" style="display:none"/>
<rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent" data-hit='${JSON.stringify({ L, R, W, xmax })}'/>
</svg><div class="tip"></div>`
}

function status(p, narrow) {
  const g = p.g != null ? ` · ${narrow ? '' : '3시간 '}+${num(p.g)}` : '', a = p.a != null ? ` · ${p.a}도` : ''
  if (p.s === '오르는 중') return `<div class="st up" title="지난 3시간 동안 늘어난 조회수 · 추세선 각도"><i>▲</i>오르는 중${g}${a}</div>`
  if (p.s === '멈춤') return `<div class="st flat" title="지난 3시간 동안 늘어난 조회수 · 추세선 각도"><i>■</i>꺾임${g}${a}</div>`
  return `<div class="st pre"><i>…</i>${p.s === '기록만' ? '지난 기록' : narrow ? '판정 전' : '판정 전(3시간 지켜보는 중)'}</div>`
}

function track(c, kind, cap, narrow) {
  const t = c[kind]; if (!t) return ''
  const key = c.key + '|' + kind, list = t.posted || [], cur = list.find(p => p.id === pick[key]) || list[0]
  const g = t.gate || {}, word = { open: '열림', wait: '기다림', done: '오늘 올림', empty: '쉼' }[g.st] || ''
  const img = cur ? `<img class="${kind === 'S' ? 'v' : ''}" loading="lazy" src="https://i.ytimg.com/vi/${esc(cur.id)}/mqdefault.jpg" alt="">` : ''
  const more = list.length > 1 ? `<div class="more"><span>2일 안 된 편</span>${list.map(p => `<button data-pick="${esc(key)}" data-id="${esc(p.id)}" aria-pressed="${p === cur}" title="${esc(p.title)}">${p.s === '오르는 중' ? '▲' : p.s === '멈춤' ? '■' : '…'} ${esc(p.at.slice(0, 5))} ${short(p.views)}</button>`).join('')}</div>` : ''
  const avg = t.avg7 ? ` <span>· 이 줄 7일 평균 ${num(t.avg7[0])}회${t.daily ? '(하루 1편 줄)' : ''}</span>` : ''
  return `<section class="track"><div class="lab">${KN[kind]}<small>${cur ? '올린 편' : ''}</small></div><div>
<div class="row">${cur ? `<a class="post" href="https://youtu.be/${esc(cur.id)}" target="_blank" rel="noopener">${img}<div><div class="t">${esc(cur.title || '(제목 없음)')}</div><div class="m">${esc(cur.at)} · <b>${num(cur.views)}회</b></div></div></a>` : '<div class="none">올려놓은 편이 없습니다</div>'}
<div class="chart">${cur ? status(cur, narrow) + chart(cur, cap, key, narrow) : ''}</div></div>${more}
<div class="gate ${esc(g.st || '')}"><b>${word}</b>${g.text ? ' — ' + esc(g.text) : ''}${g.until ? ` <span>· 늦어도 ${esc(g.until)} 에는 열림(2일 한도)</span>` : ''}${avg}</div></div></section>`
}

function waiting(c) {
  const cols = ['L', 'S'].map(kind => {
    const t = c[kind]; if (!t) return ''
    const w = t.wait || [], n1 = w[0]
    const cells = w.slice(0, 4).map((x, i) => `<div class="w ${kind === 'S' ? 's' : ''} ${i ? '' : 'first'}" title="${esc((i ? i + 1 + '번째 · ' : '다음 차례 · ') + x.title)}">${thumbs[x.id] ? `<img loading="lazy" src="${thumbs[x.id]}" alt="">` : ''}<span class="n">${i ? i + 1 : '다음'}</span></div>`).join('')
    const rest = t.wait_n > 4 ? `<div class="w ${kind === 'S' ? 's' : ''} rest">+${t.wait_n - 4}</div>` : ''
    return `<div><div class="wl" title="${esc(n1 ? n1.title : '')}">${KN[kind]} <b>${t.wait_n}편</b>${n1 ? ' · 다음: ' + esc(n1.title) : ''}</div><div class="ws">${cells || '<div class="none">기다리는 영상이 없습니다</div>'}${rest}</div></div>`
  }).join('')
  return `<footer class="waitbox"><div class="lab">대기</div><div class="wcols">${cols}</div></footer>`
}

function render() {
  if (!data) return
  const narrow = host.clientWidth < 500
  const groups = ['전체', ...new Set(data.channels.map(c => c.group))], cs = data.channels.filter(c => group === '전체' || c.group === group)
  const at = (data.updated_at || '').slice(11, 16), openN = data.channels.reduce((n, c) => n + ['L', 'S'].filter(k => c[k]?.gate?.st === 'open').length, 0), waitN = data.channels.reduce((n, c) => n + ['L', 'S'].filter(k => c[k]?.gate?.st === 'wait').length, 0)
  root.innerHTML = `<style>${css}</style><div class="top"><h2>추세판</h2><span class="sub">줄마다 한 편씩 · 앞 편이 꺾이거나 올린 지 ${data.cap / 24}일이 지나면 다음 편 · 열린 줄 ${openN} · 기다리는 줄 ${waitN} · ${esc(at)} 기준</span>
<button class="fold" data-fold>${open ? '접기' : '펼치기'}</button><div class="chips">${open ? groups.map(g => `<button class="chip" data-group="${esc(g)}" aria-pressed="${g === group}">${esc(g)}</button>`).join('') : ''}</div></div>
${open ? `<div class="grid">${cs.map(c => `<article class="ch"><header><b>${esc(c.name)}</b><span class="tag">${esc(c.group)}</span></header>${track(c, 'L', data.cap, narrow)}${track(c, 'S', data.cap, narrow)}${waiting(c)}</article>`).join('')}</div>` : ''}`
}

root.addEventListener('click', e => {
  const g = e.target.closest('[data-group]'), p = e.target.closest('[data-pick]'), f = e.target.closest('[data-fold]')
  if (g) { group = g.dataset.group; localStorage.setItem('kite_group', group); render() }
  if (p) { pick[p.dataset.pick] = p.dataset.id; render() }
  if (f) { open = !open; localStorage.setItem('kite_open', open ? '1' : '0'); render() }
})
function hover(e) {
  const hit = e.target.closest?.('[data-hit]'); const all = root.querySelectorAll('.tip,.cross'); if (!hit) { all.forEach(n => n.style.display = 'none'); return }
  const svg = hit.ownerSVGElement, box = svg.getBoundingClientRect(), { L, R, W, xmax } = JSON.parse(hit.dataset.hit)
  const [ck, kind] = svg.dataset.chart.split('|'), c = data.channels.find(c => c.key === ck), list = c?.[kind]?.posted || [], cur = list.find(p => p.id === pick[svg.dataset.chart]) || list[0]
  if (!cur) return
  const px = (e.clientX - box.left) / box.width * W, h = Math.max(0, Math.min(xmax, (px - L) / (W - L - R) * xmax)), pts = cur.pts
  let best = pts[0]; for (const q of pts) if (Math.abs(q[0] / 60 - h) < Math.abs(best[0] / 60 - h)) best = q
  const bx = L + (W - L - R) * (best[0] / 60) / xmax, cross = svg.querySelector('.cross'), tip = svg.parentNode.querySelector('.tip')
  cross.setAttribute('x1', bx); cross.setAttribute('x2', bx); cross.style.display = ''
  const hh = best[0] / 60; tip.textContent = `올린 뒤 ${hh < 1 ? Math.round(best[0]) + '분' : hh < 48 ? hh.toFixed(hh < 10 ? 1 : 0) + '시간' : (hh / 24).toFixed(1) + '일'} · ${num(best[1])}회`
  tip.style.left = Math.max(60, Math.min(box.width - 60, bx / W * box.width)) + 'px'; tip.style.display = 'block'
}
root.addEventListener('pointermove', hover); root.addEventListener('pointerdown', hover); root.addEventListener('pointerleave', () => root.querySelectorAll('.tip,.cross').forEach(n => n.style.display = 'none'), true)

async function load() {
  const token = localStorage.getItem('gb_admin_token'); if (!token) return
  try {
    const r = await fetch('/api/board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get', names: ['kites', 'kitewait'], token }) })
    if (!r.ok) return
    const j = await r.json(); if (!j.ok || !j.data?.kites?.channels) return
    data = j.data.kites; thumbs = j.data.kitewait?.thumbs || thumbs; render()
  } catch (e) { if (!data) root.innerHTML = `<style>${css}</style><div class="err">추세판을 불러오지 못했습니다.</div>` }
}
load(); setInterval(load, 180000)
let rw = host.clientWidth < 500; new ResizeObserver(() => { const n = host.clientWidth < 500; if (n !== rw) { rw = n; render() } }).observe(host)
document.addEventListener('visibilitychange', () => { if (!document.hidden) load() })
window.addEventListener('storage', e => { if (e.key === 'gb_admin_token') load() })
let tries = 0; const first = setInterval(() => { if (data || ++tries > 40) return clearInterval(first); load() }, 3000)
})()
