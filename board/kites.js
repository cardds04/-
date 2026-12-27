/* 추세판 — 12-25 사장님
   11시 「추세선을 올려놓은 게시물 옆에 그래프로 · 아래에는 대기하고 있는 영상들 · 왼쪽은 롱폼 게시됨 추세선 / 숏폼 추세선 / 하단 대기 영상」
   12시 「슬라이드쇼처럼 이어 봐 — 현재 올린 것 · 다음에 올릴 것 · 그다음 · 그다음. 현재 거는 활성화된 느낌, 올린 거는 왼쪽으로, 안 올린 건 오른쪽에 대기(비활성화).
          다음 거는 대기 중인지 올릴 예정인지 적어 주고, 하단에 정보 표시(제목·해시태그) — 클릭하면 정보가 바뀌게, 다음 것들 미리 볼 수 있게」
        「올리는 이유와 올리지 않고 있는 이유도 적어 주면 좋겠어」 「한 줄에 하나씩 보여 줘 · 내리면서 차근차근 보게」 「너무 작다 더 크게」
   채널마다(한 줄에 한 채널) 롱폼 줄·숏폼 줄: 올린 편(왼쪽) → 현재(굵은 테) → 대기(오른쪽 · 흐림) 띠, 그 아래 올리는/안 올리는 까닭, 누른 편의 정보(제목·해시태그·추세선).
   자료 = app_state board_ds_kites(10분마다) · board_ds_kitewait(대기 영상 표지 · 바뀔 때만) — 제작맥 ~/tools/kite_board.py 가 올림. 이 파일은 읽기만 한다. */
(() => {
const host = document.querySelector('#kite-board'); if (!host) return
const root = host.attachShadow({ mode: 'open' })
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const num = n => Number(n || 0).toLocaleString('ko-KR')
const short = n => n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + '만' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + '천' : String(Math.round(n))
const dur = s => { s = Math.round(Number(s) || 0); return s ? (s >= 60 ? Math.floor(s / 60) + '분' : '') + (s % 60 ? (s >= 60 ? ' ' : '') + s % 60 + '초' : '') : '' }
const KN = { L: '롱폼', S: '숏폼' }, SHOWN = 6
let live = null, liveAt = '', flash = ''      // 🆕12-25 게시현황판에서 방금 읽은 칸(영상 → 날짜·시각·상태) — 대기 편의 시각·순서는 이것을 따른다
let data = null, thumbs = {}, thumbRev = '', sel = {}, group = localStorage.getItem('kite_group') || '전체', open = localStorage.getItem('kite_open') !== '0'

const css = `
:host{display:block;margin:0 0 28px;font-family:var(--font-anthropic-sans,-apple-system,"Apple SD Gothic Neo",sans-serif);color:var(--color-fg,#1f1e1d);font-size:15px}
*{box-sizing:border-box}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 0 14px}
h2{margin:0;font-size:25px;font-weight:700}
.sub{font-size:14.5px;color:var(--color-fg-muted,#73726c)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
button{font:inherit;cursor:pointer}
.chip{border:1px solid var(--color-border-line,rgba(31,30,29,.2));background:#fff;border-radius:999px;padding:7px 17px;font-size:15.5px;font-weight:600;color:var(--color-text-secondary,#5e5d59)}
.chip[aria-pressed=true]{background:#1f1e1d;color:#fff;border-color:#1f1e1d}
.chip.money{border-color:#e2b54f;color:#6b4a00;background:#fff8e1}
.chip.money::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:#c9951a;margin-right:7px;vertical-align:0}
.chip.money[aria-pressed=true]{background:linear-gradient(110deg,#ffe58f,#ffc02e);color:#4a3300;border-color:#e0a012;box-shadow:0 0 0 3px rgba(255,197,61,.4),0 0 16px rgba(255,186,30,.85)}
.chip.money[aria-pressed=true]::before{background:#fff;box-shadow:0 0 7px 2px #fff}
.fold{border:0;background:none;padding:0 2px;font-size:14.5px;color:var(--color-fg-muted,#73726c);text-decoration:underline}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 14px;font-size:14px;color:var(--color-text-secondary,#5e5d59)}
.legend i{display:inline-block;width:22px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:6px;background:#cfcdc4}
.legend i.c{background:#fff;box-shadow:0 0 0 3px var(--color-ok,#2f7d4f)}.legend i.g{background:#fff;outline:2px dashed var(--color-ok,#2f7d4f);outline-offset:1px}.legend i.w{opacity:.5}
.grid{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
.ch{container:card/inline-size;background:var(--color-panel,#fff);border:1px solid var(--color-border-line,rgba(31,30,29,.13));border-radius:14px;padding:18px 20px 6px;min-width:0}
.ch>header{display:flex;align-items:center;gap:10px;margin:0 0 12px}
.ch>header b{font-size:23px}
.tag{font-size:13.5px;font-weight:600;color:var(--color-fg-muted,#73726c);background:none;border:1px solid var(--color-border-line,rgba(31,30,29,.2));border-radius:7px;padding:3px 9px;white-space:nowrap}
.tag.money{border-color:transparent;background:linear-gradient(110deg,#ffe58f,#ffc02e);color:#5a3d00;font-weight:800;box-shadow:inset 0 0 0 1px #e2b54f,0 0 12px rgba(255,190,40,.75)}
.track{display:grid;grid-template-columns:64px minmax(0,1fr);gap:14px;padding:16px 0 18px;border-top:1px solid var(--cds-chart-grid,#e8e6dc)}
.lab{font-size:18.5px;font-weight:700;padding-top:10px}
.lab small{display:block;font-weight:400;font-size:13px;color:var(--color-fg-muted,#73726c);margin-top:5px;line-height:1.4}
.body{min-width:0}
.strip{position:relative;display:flex;align-items:center;gap:12px;overflow-x:auto;padding:10px 6px 20px;scroll-snap-type:x proximity;scrollbar-width:thin}
.tile{position:relative;flex:none;width:208px;height:117px;border-radius:11px;background:#eceae2;border:0;padding:0;cursor:pointer;scroll-snap-align:center;color:inherit}
.tile.v{width:104px;height:185px}
.tile img{width:100%;height:100%;object-fit:cover;display:block;border-radius:11px}
.tile .bd,.tile .bv{position:absolute;left:6px;background:rgba(31,30,29,.84);color:#fff;border-radius:6px;font-size:13px;font-weight:700;padding:2px 8px;line-height:19px;white-space:nowrap;font-variant-numeric:tabular-nums}
.tile .bd{top:6px}.tile .bv{bottom:6px}
.tile.posted{opacity:.9}
.tile.cur{opacity:1;width:240px;height:135px;--ring:#8a8880;box-shadow:0 0 0 5px var(--ring),0 8px 22px rgba(31,30,29,.3);margin:0 6px}
.tile.v.cur{width:120px;height:213px}
.tile.cur.up{--ring:var(--color-ok,#2f7d4f)}.tile.cur.flat{--ring:var(--color-warn,#b26b00)}
.tile .bd.now{background:var(--ring);font-size:14px;padding:3px 10px}
.tile.wait img{filter:grayscale(1);opacity:.45}
.tile.wait.go img{filter:none;opacity:.95}
.tile.wait.go{outline:3px dashed var(--color-ok,#2f7d4f);outline-offset:3px}
.tile .bd.go{background:var(--color-ok,#2f7d4f)}.tile .bd.hold{background:#6f6e68}
.tile[aria-pressed=true]:not(.cur){outline:3px solid #1f1e1d;outline-offset:3px}
.tile[aria-pressed=true]::after{content:"";position:absolute;left:50%;bottom:-19px;transform:translateX(-50%);border:9px solid transparent;border-top-color:#1f1e1d}
.tile .noimg{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:22px 8px 6px;font-size:12.5px;line-height:1.35;color:var(--color-text-secondary,#5e5d59);text-align:center;word-break:keep-all;overflow:hidden}
.sep{flex:none;color:#8a8880;font-size:20px;padding:0 2px}
.tile.rest{display:flex;align-items:center;justify-content:center;background:none;border:1px dashed var(--color-border-line,rgba(31,30,29,.3));font-size:15.5px;font-weight:600;color:var(--color-text-secondary,#5e5d59);width:76px;cursor:default;text-align:center;line-height:1.35}
.gate{margin-top:6px;font-size:15.5px;line-height:1.55;border-radius:10px;padding:10px 14px;background:#f4f3ee;color:var(--color-text-secondary,#5e5d59);word-break:keep-all}
.gate b{display:inline-block;font-weight:700;color:#fff;background:#6f6e68;border-radius:6px;padding:0 9px;margin-right:8px}
.gate u{text-decoration:none;font-weight:700;color:var(--color-fg,#1f1e1d)}
.gate .why{display:block;margin-top:4px;color:var(--color-fg,#1f1e1d)}
.gate .avg{display:block;margin-top:3px;font-size:14px;color:var(--color-fg-muted,#73726c)}
.gate.open{background:#e8f3ec}.gate.open b{background:var(--color-ok,#2f7d4f)}
.gate.wait{background:#fbf1df}.gate.wait b{background:var(--color-warn,#b26b00)}
.info{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1.15fr);gap:18px;align-items:start;margin-top:12px;background:#faf9f5;border:1px solid var(--color-border-line,rgba(31,30,29,.13));border-radius:12px;padding:16px}
.info.w{grid-template-columns:auto minmax(0,1fr)}
.cover{display:block;width:240px;height:135px;border-radius:10px;overflow:hidden;background:#eceae2}
.cover.v{width:112px;height:199px}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
.goto{margin-top:10px;font:inherit;font-size:14px;font-weight:700;color:#132941;background:#fff;border:1px solid #c9d3e0;border-radius:8px;padding:6px 12px;cursor:pointer}.goto:hover{background:#f2f7ff}.ch.flash{outline:3px solid #f59e0b;outline-offset:4px;border-radius:10px}
.kick{display:inline-block;font-size:14px;font-weight:700;color:#fff;background:#6f6e68;border-radius:6px;padding:1px 9px;margin-bottom:8px}
.kick.now{background:#1f1e1d}.kick.go{background:var(--color-ok,#2f7d4f)}
.t{font-size:19px;line-height:1.42;font-weight:600;word-break:keep-all}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.tags span{font-size:14px;color:var(--color-text-secondary,#5e5d59);background:#efeee8;border-radius:6px;padding:2px 9px}
.d{font-size:15px;line-height:1.55;color:var(--color-text-secondary,#5e5d59);margin-top:10px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all}
.m{font-size:15px;color:var(--color-fg-muted,#73726c);margin-top:10px;line-height:1.55;font-variant-numeric:tabular-nums;word-break:keep-all}
.m b{color:var(--color-fg,#1f1e1d);font-weight:700;font-size:21px;margin-right:6px;white-space:nowrap}
.m .why{color:var(--color-fg,#1f1e1d)}
.st{display:inline-flex;gap:5px;align-items:center;font-weight:700;color:var(--color-text-secondary,#5e5d59);white-space:nowrap}
.st i{font-style:normal}
.st.up i{color:var(--color-ok,#2f7d4f)}.st.flat i{color:var(--color-warn,#b26b00)}.st.pre i{color:#8a8880}
.none{font-size:14.5px;color:var(--color-fg-muted,#73726c);padding:6px 0}
.chart{position:relative;min-width:0}
.plot{position:relative}
svg{display:block;max-width:100%;height:auto;overflow:visible}
.tip{position:absolute;pointer-events:none;top:16px;background:#1f1e1d;color:#fff;font-size:13.5px;padding:5px 9px;border-radius:6px;white-space:nowrap;transform:translateX(-50%);display:none;z-index:2;font-variant-numeric:tabular-nums}
.gate .eta{display:block;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(31,30,29,.2);color:var(--color-fg,#1f1e1d)}
.gate .eta u{background:#fff;border-radius:5px;padding:0 6px}
.tile.wait.soon img{filter:grayscale(.5);opacity:.75}
.tile.wait.soon{outline:3px dashed var(--color-warn,#b26b00);outline-offset:3px}
.tile .bd.soon,.kick.soon{background:var(--color-warn,#b26b00)}
.legend i.s{background:#fff;outline:2px dashed var(--color-warn,#b26b00);outline-offset:1px}
.memo{margin:0 0 14px;border-radius:12px;background:#f3f6fb;border:1px solid #d5deec;border-left:5px solid #3d6aa8;padding:13px 16px 12px}
.memo .mh{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}
.memo .mh b{font-size:16px}
.memo .mh span{font-size:13.5px;color:var(--color-fg-muted,#73726c)}
.memo dl{margin:0;display:grid;grid-template-columns:112px minmax(0,1fr);gap:7px 12px}
.memo dt{font-size:14px;font-weight:700;color:#2f558c;padding-top:2px;line-height:1.45;word-break:keep-all}
.memo dt.boss{color:#8a5a00}
.memo.all dl{grid-template-columns:132px minmax(0,1fr)}
.memo dd{margin:0;font-size:15.5px;line-height:1.6;word-break:keep-all}
.memo.all{margin:0 0 18px;background:#eef3fa}
.err{font-size:14.5px;color:var(--color-fg-muted,#73726c)}
.gate .pl{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin-top:5px;font-size:14.5px;color:var(--color-fg,#1f1e1d)}
.gate .pl em{font-style:normal;font-weight:700;min-width:46px}
.gate .plh{margin-top:8px;padding-top:7px;border-top:1px dashed rgba(31,30,29,.2)}
.pi{background:#fff;border-radius:6px;padding:1px 8px;font-variant-numeric:tabular-nums;white-space:nowrap}
.pi.dn,.pi.mu{background:transparent;color:var(--color-fg-muted,#73726c);padding:1px 2px}
.pi.ing{outline:1.5px solid var(--color-ok,#2f7d4f)}.pi.hd{outline:1.5px solid var(--color-warn,#b26b00)}
.hours{grid-column:1/-1;border-top:1px dashed rgba(31,30,29,.18);padding-top:13px;min-width:0}
.hours .hh{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin-bottom:8px;font-size:15px;color:var(--color-text-secondary,#5e5d59);word-break:keep-all}
.hours .hh b{font-size:16.5px;color:var(--color-fg,#1f1e1d)}
.vd{display:inline-flex;gap:5px;align-items:baseline;font-weight:700;color:var(--color-fg,#1f1e1d);min-width:0;word-break:keep-all}
.vd i{font-style:normal}.vd.up i{color:var(--color-ok,#2f7d4f)}.vd.dn i{color:#d98a2b}.vd.eq i{color:#8a8880}
.hgrid{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}
.hbar{position:relative;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;padding-bottom:3px}
.hbar svg{max-width:none;height:auto;flex:none}
.hleg{display:flex;flex-wrap:wrap;gap:3px 14px;font-size:13.5px;color:var(--color-fg-muted,#73726c);margin-top:5px}
.hleg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.htab{max-height:248px;overflow:auto;border-radius:9px;border:1px solid rgba(31,30,29,.12);background:#fff}
.htab table{width:100%;border-collapse:collapse;font-size:14.5px;font-variant-numeric:tabular-nums}
.htab th{position:sticky;top:0;background:#f4f3ee;text-align:right;font-weight:700;padding:6px 10px;font-size:13.5px;color:var(--color-text-secondary,#5e5d59);white-space:nowrap}
.htab td{padding:5px 10px;text-align:right;border-top:1px solid rgba(31,30,29,.07);white-space:nowrap}
.htab th:first-child,.htab td:first-child{text-align:left}
.htab tr.now td{font-weight:700;background:#f6f5ef}
.htab td i{font-style:normal;margin-right:3px}.htab td i.up{color:var(--color-ok,#2f7d4f)}.htab td i.dn{color:#d98a2b}
.htab td.mu{color:var(--color-fg-muted,#73726c)}
@container card (max-width:760px){.hgrid{grid-template-columns:minmax(0,1fr)}}
@container card (max-width:1100px){
.tile{width:168px;height:94px}.tile.v{width:84px;height:149px}.tile.cur{width:196px;height:110px}.tile.v.cur{width:98px;height:174px}
.cover{width:208px;height:117px}.cover.v{width:99px;height:176px}
.info{grid-template-columns:auto minmax(0,1fr)}.info .chart{grid-column:1/-1}
}
@container card (max-width:520px){
.track{grid-template-columns:minmax(0,1fr);gap:6px}
.lab{display:flex;align-items:baseline;gap:8px;font-size:18px;padding-top:0}.lab small{display:inline;margin:0}
.tile{width:140px;height:79px}.tile.v{width:76px;height:135px}.tile.cur{width:160px;height:90px;margin:0 4px}.tile.v.cur{width:88px;height:156px}
.info,.info.w{grid-template-columns:minmax(0,1fr);padding:13px;gap:10px}.info .cover{display:none}.t{font-size:17.5px}
.memo dl{grid-template-columns:minmax(0,1fr);gap:2px}.memo dt{margin-top:7px}
}
@media (max-width:560px){.memo.all dl{grid-template-columns:minmax(0,1fr);gap:2px}.memo.all dt{margin-top:7px}h2{font-size:22px}.sub{font-size:13.5px}.chips{margin-left:0}.chip{font-size:14.5px;padding:6px 14px}.ch{padding:14px 13px 2px}.ch>header b{font-size:20px}}
:host{font:14px/1.5 var(--font-anthropic-sans);font-variant-numeric:tabular-nums;letter-spacing:-.02em;--cds-chart-grid:#e7edf4;--color-text-secondary:#516782;--color-fg-muted:#61748c;--color-warn:#b56213}
:host([hidden]){display:none!important}
.top{align-items:center;gap:10px 14px;margin-bottom:12px}
h2{font-size:22px;letter-spacing:-.04em}
.sub{font-size:13px}.sub time{font-weight:700;color:#2256c9}
.fold,.chip,.chip.money,select{font:600 13px/1.5 var(--font-anthropic-sans);background:white;color:#405675;border:1px solid var(--rule);border-radius:8px;padding:7px 12px;box-shadow:none;text-decoration:none}
.chips{gap:5px;margin-left:0}.chip.money:before{display:none}
.chip[aria-pressed=true],.chip.money[aria-pressed=true]{background:var(--blue);color:white;border-color:var(--blue);box-shadow:none}
.fold:hover,.chip:not([aria-pressed=true]):hover{background:#eef4ff}
.tools{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:12px}.tools select{min-width:145px}
[data-fold]{margin-left:auto}button:focus-visible,select:focus-visible{outline:3px solid #749cff;outline-offset:2px}
.legend{font-size:13px;gap:6px 18px}.legend i{height:10px;width:15px}
.ch>header b{font-size:19px}.ch{padding:18px 22px;scroll-margin-top:94px;border-color:var(--rule)}
.tag,.tag.money{background:#eaf1ff;color:#2457bc;padding:3px 9px;border:0;font-size:12px;box-shadow:none;border-radius:6px}
.tag.money{background:#dff5ed;color:#08704d}
.lab{font-size:16px}.gate{background:#f1f5fb;font-size:14px}.info{border-color:var(--rule);background:#f9fbff}.info .t{font-size:18px}
.tile.cur{box-shadow:0 0 0 3px var(--ring),0 4px 10px #1f3f7a18}.kick,.tile .bd,.tile .bv{border-radius:6px}
.htab th{background:#edf2f9}.htab tr.now td{background:#f0f5ff;color:#2450ae}
@container card (min-width:1000px){.hgrid{grid-template-columns:minmax(0,1.3fr) minmax(402px,1fr)}}
@media(max-width:760px){.ch{padding:12px}.top{gap:6px}.top .sub{order:4;width:100%;line-height:1.5}.fold,.chip,.chip.money,select{font-size:12px;padding:6px 8px}.ch>header b,h2{font-size:18px}.legend{font-size:12px}.htab td,.htab th{font-size:12px;padding:5px 6px}.ch .info{padding:10px}.tags,.t{overflow-wrap:anywhere}.chips{gap:4px}.hleg{font-size:12px}}
`

function chart(p, cap, key, W, H, base) {
  const pts = (p.pts || []).map(([m, v]) => [m / 60, v])
  if (pts.length < 2) return '<div class="none">추세 기록이 아직 없습니다</div>'
  const L = 6, R = 58, T = 12, B = 25
  const xmax = Math.max(cap, pts[pts.length - 1][0]) * 1.02, ymax = Math.max(10, ...pts.map(q => q[1])) * 1.12
  const x = h => L + (W - L - R) * h / xmax, y = v => T + (H - T - B) * (1 - v / ymax)
  const up = p.s === '오르는 중', pre = !p.s || p.s === '판정 전' || p.s === '기록만'
  const ink = up ? 'var(--color-ok,#2f7d4f)' : pre ? '#8a8880' : 'var(--color-warn,#b26b00)'
  const line = pts.map(([h, v], i) => (i ? 'L' : 'M') + x(h).toFixed(1) + ' ' + y(v).toFixed(1)).join('')
  const lastH = pts[pts.length - 1][0], tail = pts.filter(([h]) => h >= lastH - 3)
  const tailLine = tail.length > 1 ? tail.map(([h, v], i) => (i ? 'L' : 'M') + x(h).toFixed(1) + ' ' + y(v).toFixed(1)).join('') : ''
  const [eh, ev] = pts[pts.length - 1]
  const ticks = [0, 24, 48, 72, 96].filter(h => h <= xmax)
  const bl = base && base <= ymax && y(0) - y(base) >= 18 ? `<line x1="${L}" x2="${W - R}" y1="${y(base)}" y2="${y(base)}" stroke="var(--cds-chart-axis,#8a8880)" stroke-width="1.2" stroke-dasharray="2 5"/><text x="${W - R - 4}" y="${y(base) + 15}" font-size="12.5" text-anchor="end" fill="var(--color-fg-muted,#73726c)">시험선 ${short(base)} — 여기까지 계정 버프</text>` : ''      // 12-25 사장님 「어디까지가 계정 버프고 어디까지가 재미 버프인지」 → 그 줄에서 시험만 받고 끝난 편의 가운데값
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" data-chart="${esc(key)}" role="img" aria-label="올린 뒤 시간에 따른 조회수 추세선">
<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--cds-chart-axis,#8a8880)" stroke-width="1.2"/>
${ticks.map(h => `<line x1="${x(h)}" x2="${x(h)}" y1="${y(0)}" y2="${y(0) + 5}" stroke="var(--cds-chart-axis,#8a8880)" stroke-width="1.2"/><text x="${x(h)}" y="${H - 4}" font-size="13" text-anchor="${h ? 'middle' : 'start'}" fill="var(--color-fg-muted,#73726c)">${h ? h / 24 + '일' : '올림'}</text>`).join('')}
${cap <= xmax ? `<line x1="${x(cap)}" x2="${x(cap)}" y1="${T}" y2="${y(0)}" stroke="var(--cds-chart-reference,#b0aea5)" stroke-width="1.2" stroke-dasharray="4 4"/>` : ''}${bl}
<path d="${line}L${x(eh).toFixed(1)} ${y(0)}L${x(pts[0][0]).toFixed(1)} ${y(0)}Z" fill="${ink}" opacity=".1"/>
<path d="${line}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" opacity="${tailLine ? .55 : 1}"/>
${tailLine ? `<path d="${tailLine}" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
<circle cx="${x(eh)}" cy="${y(ev)}" r="5.5" fill="${ink}" stroke="#fff" stroke-width="2.5"/>
<text x="${x(eh) + 10}" y="${Math.max(T + 6, y(ev) + 5)}" font-size="15" font-weight="700" fill="var(--color-fg,#1f1e1d)">${short(ev)}</text>
<line class="cross" y1="${T}" y2="${y(0)}" stroke="#1f1e1d" stroke-width="1" opacity=".35" style="display:none"/>
<rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent" data-hit='${JSON.stringify({ L, R, W, xmax })}'/>
</svg><div class="tip"></div>`
}

const gly = p => p.s === '오르는 중' ? '▲' : p.s === '멈춤' ? '■' : '…'
const tagrow = a => a && a.length ? `<div class="tags">${a.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''

const kst = ms => new Date(ms + 9 * 3600e3)
const hOf = ms => kst(ms).getUTCHours(), p2 = n => String(n).padStart(2, '0')
const mdOf = ms => { const d = kst(ms); return p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) }
const hmOf = ms => { const d = kst(ms); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) }

function hoursOf(p) {      // 정시마다 { t: 그 정시, v: 그때까지 조회수, d: 그 앞 1시간 동안 오른 수 } + 지금(덜 찬 시간) — 12-25 사장님 「1시간 단위로 … 시간별로 적어 줄 수 있어? 그래프로도」
  const h = p.hr; if (!h || !h.v || !h.v.length) return null
  const rows = h.v.map((v, i) => ({ t: (h.t + i * 3600) * 1000, v, d: i && v != null && h.v[i - 1] != null ? v - h.v[i - 1] : null }))
  const last = rows[rows.length - 1], nt = ((h.now || [])[0] || 0) * 1000, nv = (h.now || [])[1]
  const part = nt && last.v != null && nt - last.t >= 5 * 60000 ? { t: nt, v: nv, d: nv - last.v, min: Math.round((nt - last.t) / 60000), part: true } : null
  return { rows, part }
}
function verdict(H) {      // 시간당 증가가 커지는 중인지 줄어드는 중인지 — 최근 3시간 평균과 그 앞 3시간 평균을 견줌(+ 어제 같은 시간대)
  const r = H.rows.filter(x => x.d != null); if (r.length < 4) return null
  const n = Math.min(3, Math.floor(r.length / 2)), avg = a => a.reduce((x, y) => x + y.d, 0) / a.length
  const a = avg(r.slice(-n)), b = avg(r.slice(-2 * n, -n)), t1 = r[r.length - 1].t
  const yy = H.rows.filter(x => x.d != null && x.t <= t1 - 24 * 3600e3 && x.t > t1 - 24 * 3600e3 - n * 3600e3)
  const l3 = r.slice(-3).map(x => x.d), run = l3.length < 3 ? '' : l3[2] < l3[1] && l3[1] < l3[0] ? 'dn' : l3[2] > l3[1] && l3[1] > l3[0] ? 'up' : ''      // 최근 2시간 연속으로 줄었나·늘었나(꺾이는 낌새)
  return { dir: a > b * 1.15 + 1 ? 'up' : a < b * 0.85 - 1 ? 'dn' : 'eq', a: Math.round(a), b: Math.round(b), n, y: yy.length === n ? Math.round(avg(yy)) : null, run, l3 }
}
function hoursBlock(p, key) {
  const H = hoursOf(p); if (!H || H.rows.length + (H.part ? 1 : 0) < 2) return ''
  const V = verdict(H)
  const word = !V ? '<span class="vd eq"><i>…</i>기록이 4시간 넘게 쌓이면 판정</span>' : V.dir === 'up' ? '<span class="vd up"><i>▲</i>시간당 증가가 커지는 중</span>' : V.dir === 'dn' ? '<span class="vd dn"><i>▼</i>시간당 증가가 줄어드는 중</span>' : '<span class="vd eq"><i>■</i>시간당 증가가 비슷하게 이어짐</span>'
  const turn = !V || !V.run || V.run === V.dir ? '' : `<span class="vd ${V.run}"><i>${V.run === 'dn' ? '▼' : '▲'}</i>다만 최근 2시간은 연속으로 ${V.run === 'dn' ? '조금씩 줄어듦' : '다시 늘어남'}(+${V.l3.map(num).join(' → +')})</span>`
  const sub = V ? `최근 ${V.n}시간 평균 +${num(V.a)}/시간 · 그 앞 ${V.n}시간 +${num(V.b)}/시간${V.y != null ? ` · 어제 같은 시간대 +${num(V.y)}/시간` : ''}` : ''
  const z = p.z && p.z.th != null ? p.z : null
  const zz = !z ? '' : z.ok ? `<span class="vd up"><i>●</i>추세선이 0 근처(시간당 +${num(Math.round(z.th))} 아래) — 다음 편을 올릴 수 있음</span>` : `<span class="vd dn"><i>○</i>추세선 +${num(Math.round(z.m || 0))}/시간 — +${num(Math.round(z.th))} 아래로 내려오면 다음 편</span>`
  const all = H.part ? [...H.rows, H.part] : H.rows, out = []
  for (let i = all.length - 1; i >= 0; i--) {
    const r = all[i], prev = all[i - 1], day = i === all.length - 1 || mdOf(r.t) !== mdOf(all[i + 1].t) ? mdOf(r.t) + ' ' : ''
    const ch = r.part || r.d == null || !prev || prev.d == null ? '' : r.d > prev.d ? `<i class="up">▲</i>${num(r.d - prev.d)}` : r.d < prev.d ? `<i class="dn">▼</i>${num(prev.d - r.d)}` : '같음'
    out.push(`<tr${r.part ? ' class="now"' : ''}><td>${r.part ? '지금 ' + hmOf(r.t) : `<span class="mu">${day}</span>${p2(hOf(r.t))}:00`}</td><td>${r.v == null ? '<span class="mu">기록 없음</span>' : num(r.v) + '회'}</td><td>${r.d == null ? '<span class="mu">—</span>' : '+' + num(r.d) + (r.part ? ` <span class="mu">(${r.min}분째)</span>` : '')}</td><td${ch ? '' : ' class="mu"'}>${ch || '—'}</td></tr>`)
  }
  return `<div class="hours"><div class="hh"><b>1시간 단위 조회수</b>${word}${turn}${zz}<span>${sub}</span></div>
<div class="hgrid"><div><div class="hbar" data-hbar="${esc(key)}" data-id="${esc(p.id)}"></div><div class="hleg"><span><i style="background:#1f1e1d;opacity:.78;width:20px;height:4px;border-radius:2px;vertical-align:3px"></i>굵은 선 = 최근 3시간 평균(추세) · 끝의 ▲▼ = 바로 앞 시간보다 올랐나 내렸나</span><span><i style="background:var(--color-ok,#2f7d4f);border-radius:50%"></i>앞 시간보다 더 오름</span><span><i style="background:#d98a2b;border-radius:50%"></i>앞 시간보다 덜 오름</span><span><i style="background:#fff;border:2px solid #8a8880;border-radius:50%;box-sizing:border-box"></i>지금 속도(덜 찬 시간)</span><span><i style="background:rgba(31,30,29,.09)"></i>밤 10시~아침 8시(원래 덜 오름)</span><span>점 위 숫자 = 그 1시간 동안 오른 조회수 · 아래 = 시각(14시 = 14~15시 사이)</span><span>← 옆으로 밀면 앞 시간</span>${z ? '<span><i style="background:none;border-top:2px dashed #b26b00;width:20px;height:0;border-radius:0;vertical-align:4px"></i>주황 점선 = 0 근처 기준</span>' : ''}</div></div>
<div class="htab"><table><thead><tr><th>시각</th><th>그때 조회수</th><th>앞 1시간 동안</th><th>증가 폭 변화</th></tr></thead><tbody>${out.join('')}</tbody></table></div></div></div>`
}
function hbars(p, W, Hh) {      // 선그래프: 점 하나 = 그 1시간 동안 오른 조회수(선으로 이음) · 굵은 선 = 최근 3시간 평균(추세) · 점 색 = 앞 시간보다 더 올랐나(초록) 덜 올랐나(주황)
  // 🆕12-25 사장님 「막대 말고 선그래프로, 추세도」「시간이 0 3 6 9 이렇게 되어 있는데 시간별로 다 적어 줘」「오른 숫자도 시간과 시간 사이별로 그래프에 적어 줘」
  //   → 한 시간에 칸 하나(너비 고정)로 그려 칸마다 시각과 오른 수를 적는다. 칸이 화면보다 많으면 옆으로 밀어 본다(처음엔 가장 최근 쪽이 보임).
  const H = hoursOf(p); if (!H) return ''
  let pts = H.rows.slice(1).map((r, i) => ({ t: r.t, d: r.d, v: r.v, prev: H.rows[i].d }))
  if (H.part) pts.push({ t: H.part.t, d: H.part.d, v: H.part.v, part: true, min: H.part.min, prev: null })
  pts = pts.slice(-48); if (!pts.length) return '<div class="none">아직 1시간이 안 지났습니다</div>'
  const L = 10, R = W < 420 ? 66 : 78, T = 30, B = 27, PW = W < 420 ? 36 : 42
  const n = pts.length, Wt = Math.max(W, Math.ceil(L + R + n * PW)), bw = (Wt - L - R) / n, cx = i => L + bw * (i + .5)
  const rate = b => b.d == null ? null : b.part ? (b.min >= 15 ? b.d * 60 / b.min : null) : b.d      // 덜 찬 시간은 「지금 속도로 1시간이면」으로 고쳐 그린다(15분 넘게 쌓였을 때만 — 몇 분치는 들쭉날쭉해서 뺌)
  const done = pts.filter(b => !b.part && b.d != null), lastD = done[done.length - 1], maxD = done.reduce((m, b) => !m || b.d > m.d ? b : m, null)
  const ma = new Map(); done.forEach((b, i) => { const w = done.slice(Math.max(0, i - 2), i + 1); ma.set(b, w.reduce((s, x) => s + x.d, 0) / w.length) })      // 추세 = 최근 3시간 평균(앞쪽은 있는 만큼)
  const ymax = Math.max(4, ...pts.map(b => rate(b) || 0)) * 1.24, y = v => T + (Hh - T - B) * (1 - Math.max(0, v) / ymax), y0 = y(0)
  const start = b => b.part ? b.t - b.min * 60000 : b.t - 3600e3, night = b => { const h = hOf(start(b)); return h >= 22 || h < 8 }
  const lab = d => d >= 10000 ? short(d) : num(d), halo = 'stroke="var(--kite-card,#faf9f5)" stroke-width="3.2" paint-order="stroke"'
  let bg = '', raw = '', tr = '', dash = '', dots = '', labs = '', hits = '', pen = false, tpen = false, lastXY = null, nowY = null
  pts.forEach((b, i) => {
    const sh = hOf(start(b)), X = cx(i), x0 = L + bw * i, r = rate(b)
    if (night(b)) bg += `<rect x="${x0.toFixed(1)}" y="${T - 8}" width="${bw.toFixed(1)}" height="${(y0 - T + 8).toFixed(1)}" fill="rgba(31,30,29,.055)"/>`
    if (sh === 0 && !b.part) bg += `<line x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="${T - 8}" y2="${y0}" stroke="var(--cds-chart-reference,#b0aea5)" stroke-width="1.2" stroke-dasharray="4 4"/><text x="${(x0 + 4).toFixed(1)}" y="${T - 14}" font-size="12.5" fill="var(--color-fg-muted,#73726c)">${mdOf(start(b))}</text>`
    if (!b.part) bg += `<text x="${X.toFixed(1)}" y="${Hh - 8}" font-size="12.5" text-anchor="middle" fill="${sh % 3 === 0 ? 'var(--color-fg,#1f1e1d)' : 'var(--color-fg-muted,#73726c)'}"${sh % 3 === 0 ? ' font-weight="700"' : ''}>${sh}시</text>`      // 매 시간 다 적음(0·3·6…은 굵게) — 14시 = 14시~15시 사이
    if (!b.part) {
      if (b.d == null) { pen = false; tpen = false } else {
        const Y = y(b.d), ink = b.prev == null || b.d === b.prev ? '#8a8880' : b.d > b.prev ? 'var(--color-ok,#2f7d4f)' : '#d98a2b'
        raw += (pen ? 'L' : 'M') + X.toFixed(1) + ' ' + Y.toFixed(1); pen = true; lastXY = [X, Y]
        tr += (tpen ? 'L' : 'M') + X.toFixed(1) + ' ' + y(ma.get(b)).toFixed(1); tpen = true
        dots += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="4.2" fill="${ink}" stroke="#fff" stroke-width="1.6"/>`
        const pv = pts[i - 1], nx = pts[i + 1], pd = pv && !pv.part ? pv.d : null, nd = nx ? rate(nx) : null
        const under = pd != null && nd != null && pd > b.d && nd > b.d && y0 - Y > 24      // 골짜기(앞뒤가 다 높음)는 숫자를 점 아래에 — 올라가는 선과 겹치지 않게
        const key = b === lastD || b === maxD
        labs += `<text x="${X.toFixed(1)}" y="${(under ? Y + 17 : Math.max(13, Y - 9)).toFixed(1)}" font-size="${key ? 12.5 : 11.5}"${key ? ' font-weight="700"' : ''} text-anchor="middle" fill="var(--color-fg,#1f1e1d)" ${halo}>+${lab(b.d)}</text>`      // 그 1시간 동안 오른 수(칸마다)
      }
    } else if (r != null) {      // 지금(덜 찬 시간): 빈 점 + 점선
      const Y = y(r); if (lastXY) dash = `<path d="M${lastXY[0].toFixed(1)} ${lastXY[1].toFixed(1)}L${X.toFixed(1)} ${Y.toFixed(1)}" fill="none" stroke="#8a8880" stroke-width="2" stroke-dasharray="3 4"/>`
      dots += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="4.2" fill="#fff" stroke="#8a8880" stroke-width="2"/>`
      nowY = Math.max(13, Y - 10)
      labs += `<text x="${X.toFixed(1)}" y="${nowY.toFixed(1)}" font-size="11.5" text-anchor="middle" fill="var(--color-fg-muted,#73726c)" ${halo}>지금 +${lab(Math.round(r))}</text>`
      bg += `<text x="${X.toFixed(1)}" y="${Hh - 8}" font-size="12" text-anchor="middle" fill="var(--color-fg-muted,#73726c)">지금</text>`
    }
    const tip = b.d == null ? `${mdOf(start(b))} ${sh}시~ · 기록 없음` : b.part ? `지금 ${hmOf(b.t)} · ${b.min}분 동안 +${num(b.d)}${r != null ? ` (1시간으로 치면 +${num(Math.round(r))})` : ''} · ${num(b.v)}회` : `${mdOf(start(b))} ${sh}~${(sh + 1) % 24}시 · +${num(b.d)} · ${num(b.v)}회 도달 · 3시간 평균 +${num(Math.round(ma.get(b)))}`
    hits += `<rect x="${x0.toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${Hh}" fill="transparent" data-tip="${esc(tip)}"/>`
  })
  let zl = '', zly = null      // 비수익화 숏폼 줄의 「0 근처」 기준선(굵은 선이 이 아래로 내려오면 다음 편) — 12-25 사장님 「추세선이 거의 제로에 근접하면 다음 걸 올려 버릴까」「비수익화 계정은 그렇게 가자」
  if (p.z && p.z.th != null) {
    const zy = y(p.z.th)
    if (zy > T + 8 && y0 - zy >= 5) { zly = zy + 4; zl = `<line x1="${L}" x2="${Wt - R}" y1="${zy.toFixed(1)}" y2="${zy.toFixed(1)}" stroke="#b26b00" stroke-width="1.4" stroke-dasharray="5 4" opacity=".85"/><text x="${Wt - R + 6}" y="${zly.toFixed(1)}" font-size="12" font-weight="700" fill="#8a5300">0 근처 +${short(Math.round(p.z.th))}</text>` }
  }
  let tlab = ''
  if (done.length >= 2) {      // 추세선 끝에 방향과 값
    const e = ma.get(lastD), pv = ma.get(done[done.length - 2]), dir = e > pv * 1.05 + 1 ? 'up' : e < pv * 0.95 - 1 ? 'dn' : 'eq'      // 끝의 ▲▼ = 굵은 선의 마지막 한 칸이 향하는 쪽(눈에 보이는 그대로 · 5% 안쪽은 ■)
    const ink = dir === 'up' ? 'var(--color-ok,#2f7d4f)' : dir === 'dn' ? '#d98a2b' : '#8a8880'
    let ty = Math.min(y0 - 20, Math.max(T + 4, y(e) + 5))
    if (zly != null && ty + 16 > zly - 14) ty = Math.max(T + 4, zly - 32)      // 「0 근처」 글자와 겹치면 그 위로
    tlab = `<text x="${Wt - R + 6}" y="${ty.toFixed(1)}" font-size="13.5" font-weight="700" fill="var(--color-fg,#1f1e1d)"><tspan fill="${ink}">${dir === 'up' ? '▲' : dir === 'dn' ? '▼' : '■'}</tspan> 추세</text><text x="${Wt - R + 6}" y="${(ty + 16).toFixed(1)}" font-size="12.5" fill="var(--color-fg-muted,#73726c)">+${short(Math.round(e))}/시간</text>`
  }
  return `<svg viewBox="0 0 ${Wt} ${Hh}" width="${Wt}" height="${Hh}" style="display:block" role="img" aria-label="1시간마다 오른 조회수 선그래프와 최근 3시간 평균 추세선">${bg}${zl}<line x1="${L}" x2="${Wt - R}" y1="${y0}" y2="${y0}" stroke="var(--cds-chart-axis,#8a8880)" stroke-width="1.2"/>
${tr ? `<path d="${tr}" fill="none" stroke="var(--color-fg,#1f1e1d)" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" opacity=".78"/>` : ''}
${raw ? `<path d="${raw}" fill="none" stroke="#8a8880" stroke-width="2" stroke-linejoin="round"/>` : ''}${dash}${dots}${labs}${tlab}${hits}</svg>`
}

function seq(c, kind) {      // 한 줄의 차례: 올린 편(오래된 것 → 최근) · 현재(가장 최근에 올린 편) · 대기(다음 → 그다음)
  const t = c[kind]; if (!t) return null
  const posted = [...(t.posted || [])].sort((a, b) => b.age - a.age)
  return { t, posted, cur: posted[posted.length - 1] || null, wait: linked(t.wait || [], t.trend) }
}
function linked(list, trend) {      // 🆕12-25 사장님 「추세가 들어간 게시판은 게시현황판과 연동되어 있게」 — 대기 편의 날짜·시각·상태·순서는 게시현황판(방금 읽은 판)을 그대로 따른다
  if (!live) return list
  const DAY = ['', '내일 ', '모레 ']
  const out = list.map((w, i) => {
    const z = live.get(w.id); if (!z) return { ...w, _o: [9, '', i] }
    if (z.st === '게시 성공') return null      // 방금 올라간 편 — 다음 추세판 갱신 때 「올린 편」으로 넘어감
    const tw = trend && z.d === 0 && z.st === '대기'      // 추세를 보고 기다리는 편은 시각 대신 「추세반영대기」(12-26 사장님)
    return { ...w, day: z.md, time: tw ? '' : z.time, when: tw ? '추세반영대기' : DAY[z.d] + z.time, st: z.st === '대기' || z.st === '보류' ? z.st : w.st, going: w.going || z.st === '진행 중', _o: [z.d, z.time, i] }
  }).filter(Boolean)
  return out.sort((a, b) => a._o[0] - b._o[0] || (a._o[1] < b._o[1] ? -1 : a._o[1] > b._o[1] ? 1 : a._o[2] - b._o[2]))
}
function setLive(qd) {      // 게시현황판과 같은 자료(오늘·내일·모레 판)에서 영상마다 칸을 찾는다
  const q0 = qd && qd.queue; if (!q0 || !q0.slots || !q0.day) return
  const docs = [q0, qd.queue_next, qd.queue_after].map((q, d) => q && q.slots && q.day === new Date(Date.parse(q0.day) + 864e5 * d).toISOString().slice(0, 10) ? q : null)
  const gone = new Set(); for (const q of docs) if (q) for (const [id, t] of Object.entries(q.transfers || {})) gone.add(t.from + '|' + id)      // 다른 날로 옮긴 편의 옛 칸은 비운 것으로 본다(현황판 화면과 같게)
  const m = new Map()
  docs.forEach((q, d) => { if (q) for (const [a, z] of Object.entries(q.slots)) if (scope.managed(z.key) && z.id && !gone.has(q.day + '|' + z.id) && !m.has(z.id)) m.set(z.id, { d, md: q.day.slice(5), time: z.time || '', st: z.state || '', addr: a }) })
  live = m; liveAt = new Date().toTimeString().slice(0, 5)
}
function chosen(key, s) {
  const id = sel[key] || ''
  const ok = id.startsWith('p:') ? s.posted.some(p => 'p:' + p.id === id) : s.wait.some(w => 'w:' + w.id === id)
  if (!ok) sel[key] = s.cur ? 'p:' + s.cur.id : s.wait[0] ? 'w:' + s.wait[0].id : ''
  return sel[key]
}

function tiles(kind, s, key, id) {
  const g = s.t.gate || {}, v = kind === 'S' ? ' v' : '', ready = g.st === 'open', soon = !ready && g.eta_kind === 'est'
  const pt = s.posted.map(p => {
    const isCur = p === s.cur, cls = p.s === '오르는 중' ? ' up' : p.s === '멈춤' ? ' flat' : ''
    return `<button class="tile posted${v}${isCur ? ' cur' + cls : ''}" data-sel="${esc(key)}" data-id="p:${esc(p.id)}" aria-pressed="${id === 'p:' + p.id}" title="${esc(p.title)}"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(p.id)}/mqdefault.jpg" alt=""><span class="bd${isCur ? ' now' : ''}">${isCur ? '현재' : esc(p.at.slice(0, 5))}</span><span class="bv">${gly(p)} ${short(p.views)}</span></button>`
  }).join('')
  const wt = s.wait.slice(0, SHOWN).map((w, i) => {
    const first = i === 0, held = w.st === '보류', go = first && !held && (ready || w.going), sn = first && !go && !held && soon, lab = held ? '보류' : first ? (w.going ? '올리는 중' : ready ? '올릴 예정' : sn ? '예정(예상)' : '대기 중') : (i + 1) + '번째'
    const at = go && !w.going ? (g.time || w.time || '') : sn ? g.eta + '쯤' : w.going || held ? '' : (w.when || '')      // 대기 카드마다 올릴 시각(계획) — 12-25 사장님 「언제 올리는지 시간 계획도 적어 줘」
    return `<button class="tile wait${v}${go ? ' go' : sn ? ' soon' : ''}" data-sel="${esc(key)}" data-id="w:${esc(w.id)}" aria-pressed="${id === 'w:' + w.id}" title="${esc(w.title)}">${thumbs[w.id] ? `<img loading="lazy" src="${thumbs[w.id]}" alt="">` : `<span class="noimg">${esc(w.title)}</span>`}<span class="bd${first ? (go ? ' go' : sn ? ' soon' : ' hold') : ''}">${lab}</span>${at ? `<span class="bv">${esc(at)}</span>` : ''}</button>`
  }).join('')
  const rest = s.t.wait_n > SHOWN ? `<span class="tile rest${v}">+${s.t.wait_n - SHOWN}편<br>대기</span>` : ''
  const none = s.wait.length ? '' : `<span class="tile rest${v}">대기<br>없음</span>`
  return `${pt || `<span class="tile rest${v}">올린 편<br>없음</span>`}<span class="sep" aria-hidden="true">▶</span>${wt}${rest}${none}`
}

function reason(t) {      // 올리는 까닭 / 안 올리는 까닭
  const g = t.gate || {}, n = (t.wait || []).length
  const b = t.base
  const avg = (t.avg7 ? `<span class="avg">이 줄 7일 평균 ${num(t.avg7[0])}회${t.daily ? ' · 하루 1편 줄(추세를 기다리지 않음)' : ''}</span>` : '')
    + (b ? `<span class="avg">계정 버프(시험만 받고 끝난 편) 약 ${num(b.test)}회 · 최근 2주 ${b.n}편 중 2천 넘은 편 ${b.passn}편${b.passmed ? `(가운데값 ${num(b.passmed)}회)` : ''}${b.none ? ` · 시험도 못 받은 편 ${b.none}편` : ''}</span>` : '')
  const eta = !g.eta ? '' : g.eta_kind === 'est'
    ? `<span class="eta">예상 — <u>${esc(g.eta)}쯤</u> 다음 편을 올릴 듯 · ${esc(g.eta_note || '')} · 추세가 다시 살아나면 미뤄지고, 꺾인 것이 확인돼야 올립니다</span>`
    : `<span class="eta">예상 — 아직 못 잡음 · ${esc(g.eta_note || '')}${g.eta_min ? ` · 빠르면 ${esc(g.eta_min)}(내일 아침 판정 뒤)` : ''} · 늦어도 <u>${esc(g.eta)}</u> 에는 열림(2일 한도)</span>`
  const plan = (t.plan || []).length ? `<span class="avg plh">시간 계획 — ${t.old ? '「앞 편 뒤 3시간」을 지키므로 앞 편이 늦게 올라가면 뒤 편도 그만큼 밀립니다' : '앞 편의 추세가 꺾여야 올라가므로 시각은 미뤄질 수 있습니다'}</span>` + t.plan.map(d => `<span class="avg pl"><em>${esc(d.day)}</em>${d.items.length ? d.items.map(([tm, st]) => `<span class="pi${st === '올림' ? ' dn' : st === '보류' ? ' hd' : st ? ' ing' : ''}">${esc(tm)}${st ? ' ' + esc(st) : ''}</span>`).join('') : '<span class="pi mu">올릴 편 없음</span>'}${d.empty ? `<span class="pi mu">빈칸 ${d.empty}</span>` : ''}</span>`).join('') : ''
  if (g.st === 'open') return `<div class="gate open"><b>올림</b>${g.time ? `다음 편을 <u>${esc(g.time)}</u> 에 올림` : esc(g.say || g.text || '')}<span class="why">올리는 까닭 — ${esc(g.why || '앞 편이 꺾였거나 올린 지 2일이 지남')}</span>${avg}${plan}</div>`
  if (g.st === 'wait' || g.st === 'done') return `<div class="gate wait"><b>${g.st === 'done' ? '오늘 올림' : '안 올림'}</b>${n ? '다음 편은 대기 중' : '대기 영상 없음'}<span class="why">안 올리는 까닭 — ${esc(g.why || g.text || '')}${g.until && !g.eta ? ` · 늦어도 ${esc(g.until)} 에는 열림(2일 한도)` : ''}</span>${eta}${avg}${plan}</div>`
  return `<div class="gate"><b>쉼</b>${esc(g.text || '')}${avg}${plan}</div>`
}

function info(kind, s, key, id) {
  const v = kind === 'S' ? ' v' : '', g = s.t.gate || {}, ready = g.st === 'open'
  if (id.startsWith('p:')) {
    const p = s.posted.find(x => 'p:' + x.id === id); if (!p) return ''
    const isCur = p === s.cur
    const st = p.s === '오르는 중' ? '<span class="st up"><i>▲</i>오르는 중</span>' : p.s === '멈춤' ? '<span class="st flat"><i>■</i>꺾임</span>' : `<span class="st pre"><i>…</i>${p.s === '기록만' ? '지난 기록' : '판정 전(3시간 지켜보는 중)'}</span>`
    const tb = s.t.base, more = (p.g != null ? ` · 지난 3시간 +${num(p.g)}` : '') + (p.a != null ? ` · 각도 ${p.a}도` : '') + (p.sec ? ` · 길이 ${dur(p.sec)}` : '') + (tb && tb.test ? (p.views >= tb.test * 1.5 ? ` · 시험선(${num(tb.test)}회)의 ${(p.views / tb.test).toFixed(1)}배` : p.views >= tb.test * 0.6 ? ' · 시험선 언저리(계정 버프만 받은 크기)' : ' · 시험선에 못 미침') : '')
    return `<div class="info"><a class="cover${v}" href="https://youtu.be/${esc(p.id)}" target="_blank" rel="noopener" title="유튜브에서 열기"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(p.id)}/mqdefault.jpg" alt=""></a>
<div class="txt"><span class="kick${isCur ? ' now' : ''}">${isCur ? '현재 올려놓은 편' : '앞서 올린 편'} · ${esc(p.at)} 올림</span><div class="t">${esc(p.title || '(제목 없음)')}</div>${tagrow(p.tags)}<div class="m"><b>${num(p.views)}회</b>${st}${more}</div></div>
<div class="chart"><div class="plot" data-plot="${esc(key)}" data-id="${esc(p.id)}"></div></div>${hoursBlock(p, key)}</div>`
  }
  const i = s.wait.findIndex(x => 'w:' + x.id === id), w = s.wait[i]; if (!w) return ''
  const go = i === 0 && (ready || w.going), at = g.time || w.time || ''
  const sn = i === 0 && !go && g.eta_kind === 'est'
  const kick = i === 0 ? (w.going ? '다음 차례 · 지금 올리는 중' : ready ? `다음 차례 · 올릴 예정${at ? ' ' + esc(at) : ''}` : sn ? `다음 차례 · 예정 ${esc(g.eta)}쯤(예상 · 추세가 살아나면 미뤄짐)` : w.st === '보류' ? '다음 차례 · 보류' : w.when === '추세반영대기' ? '다음 차례 · 추세반영대기' : '다음 차례 · 대기 중' + (w.when ? ' · ' + esc(w.when) + ' 예정' : '')) : `대기 ${i + 1}번째${w.when ? ' · ' + esc(w.when) + (w.when === '추세반영대기' ? '' : ' 예정') : ''}`
  const why = i === 0 ? (go ? `올리는 까닭 — ${esc(g.why || '')}` : `안 올리는 까닭 — ${esc(g.why || g.text || '')}${g.eta ? (g.eta_kind === 'est' ? ` · 예상 ${esc(g.eta)}쯤` : ` · 늦어도 ${esc(g.eta)} 에는 열림(2일 한도)`) : g.until ? ` · 늦어도 ${esc(g.until)} 에는 열림(2일 한도)` : ''}`) : s.t.old ? `앞 차례 ${i}편이 먼저 올라갑니다(숏폼은 3시간 간격 · 하루 4편까지)` : `안 올리는 까닭 — 줄마다 한 편씩이라 앞 차례 ${i}편이 먼저 올라가야 함`
  return `<div class="info w"><div class="cover${v}">${thumbs[w.id] ? `<img loading="lazy" src="${thumbs[w.id]}" alt="">` : ''}</div>
<div class="txt"><span class="kick${go ? ' go' : sn ? ' soon' : ''}">${kick}</span><div class="t">${esc(w.title || '(제목 없음)')}</div>${tagrow(w.tags)}${w.desc ? `<div class="d">${esc(w.desc)}</div>` : ''}<div class="m">${w.sec ? `길이 ${dur(w.sec)} · ` : ''}<span class="why">${why}</span></div><button type="button" class="goto" data-goto="${esc(w.id)}" data-gk="${esc(key.split('|')[0])}">게시현황판에서 이 칸 보기 →</button></div></div>`
}

function memo(m, title) {      // Claude 코멘트 — 12-25 21시 사장님 「게시현황판에 클로드코멘트 다없애버려」 → 아무것도 그리지 않는다
  return ''
  if (!m) return ''
  const rows = m.rows || [['지금 보이는 것', m.see], ['가설과 맞는 점', m.fit], ['다른 점', m.diff], ...(m.more || []), ['이렇게 해 보면', m.next]]      // rows = 제목·글 묶음을 자유롭게(전체 코멘트) · more = 채널 코멘트에 덧붙이는 줄(사장님 생각 · 가르는 법)
  return `<div class="memo${title ? ' all' : ''}"><div class="mh"><b>${title || 'Claude 코멘트'}</b><span>${esc(m.at || '')} 기준 · 확정이 아닌 분석입니다</span></div><dl>${rows.filter(r => r && r[1]).map(([l, t]) => `<dt${/사장님/.test(l) ? ' class="boss"' : ''}>${esc(l)}</dt><dd>${esc(t)}</dd>`).join('')}</dl></div>`
}

function track(c, kind) {
  const s = seq(c, kind); if (!s) return ''
  const key = c.key + '|' + kind, id = chosen(key, s)
  return `<section class="track"><div class="lab">${KN[kind]}<small>올린 편 ${s.posted.length}<br>대기 ${s.t.wait_n}</small></div><div class="body">
<div class="strip" data-strip="${esc(key)}">${tiles(kind, s, key, id)}</div>
${reason(s.t)}${info(kind, s, key, id)}</div></section>`
}

function mount(keep) {
  root.querySelectorAll('.strip').forEach(st => {      // 띠는 「현재」가 가운데 오게(올린 편은 왼쪽 · 대기는 오른쪽). 보던 자리가 있으면 그대로
    if (keep && keep[st.dataset.strip] != null) { st.scrollLeft = keep[st.dataset.strip]; return }
    const el = st.querySelector('.cur') || st.querySelector('.tile.wait')
    if (el) st.scrollLeft = Math.max(0, el.offsetLeft - (st.clientWidth - el.offsetWidth) / 2)
  })
  root.querySelectorAll('[data-plot]').forEach(el => {      // 그래프는 자리가 잡힌 뒤 그 칸 너비 그대로 그린다(글자가 줄어들지 않게)
    const p = posted(el.dataset.plot, el.dataset.id); if (!p) return
    const W = Math.max(210, Math.floor(el.clientWidth))
    const [ck, kd] = el.dataset.plot.split('|'), tb = data.channels.find(c => c.key === ck)?.[kd]?.base
    el.innerHTML = chart(p, data.cap, el.dataset.plot, W, W < 320 ? 132 : W < 700 ? 158 : 176, tb && tb.test)
  })
  root.querySelectorAll('[data-hbar]').forEach(el => {      // 시간당 증가 선그래프도 그 칸 너비 그대로
    const p = posted(el.dataset.hbar, el.dataset.id); if (!p) return
    const W = Math.max(240, Math.floor(el.clientWidth)), hk = el.dataset.hbar + '|' + el.dataset.id
    el.innerHTML = hbars(p, W, W < 420 ? 196 : 226) + '<div class="tip"></div>'
    el.scrollLeft = hkeep[hk] != null ? hkeep[hk] : el.scrollWidth      // 처음엔 가장 최근 쪽 · 사장님이 옆으로 밀어 둔 자리는 다시 그려도 그대로
  })
}
let hkeep = {}
function posted(key, id) {
  const [ck, kind] = key.split('|'), c = data.channels.find(c => c.key === ck)
  return (c?.[kind]?.posted || []).find(p => p.id === id)
}

const scope = window.channelScope
function render(fresh) {
  if (!scope.active || !data) return
  const keep = {}; if (!fresh) root.querySelectorAll('.strip').forEach(s => keep[s.dataset.strip] = s.scrollLeft)
  hkeep = {}; root.querySelectorAll('[data-hbar]').forEach(e => { if (e.scrollWidth - e.clientWidth - e.scrollLeft > 6) hkeep[e.dataset.hbar + '|' + e.dataset.id] = e.scrollLeft })
  // Only filter the view. Preserve both formats in the payload used by the publishing board.
  const shorts = data.channels.filter(c => scope.managed(c.key) && c.S)
  const groups = ['전체', ...new Set(shorts.map(c => c.group))]
  if (!groups.includes(group)) group = '전체'
  const cs = shorts.filter(c => group === '전체' || c.group === group)
  const at = (data.updated_at || '').slice(11, 16)
  const openN = cs.filter(c => c.S.gate?.st === 'open').length
  const waitN = cs.filter(c => c.S.gate?.st === 'wait').length
  const money = g => g === '수익화' ? ' money' : ''
  root.innerHTML = `<style>${css}</style><div class="top"><h2>숏폼 추세판</h2><span class="sub">조회수 실측 <time>${esc((data.updated_at||'').slice(5,10).replace('-','/'))} ${esc(at)}</time> · ${cs.length}개 채널 · 게시 가능 ${openN} · 대기 ${waitN}</span>
<button class="fold" data-fold>${open ? '접기' : '펼치기'}</button><button class="fold" data-jump>게시 일정 보기</button></div>
<div class="tools">${open?`<select data-find aria-label="추세 채널로 이동"><option value="">채널 이동</option>${cs.map(c=>`<option value="${esc(c.key)}">${esc(c.name)}</option>`).join('')}</select>`:''}<div class="chips">${open ? groups.map(g => `<button class="chip${money(g)}" data-group="${esc(g)}" aria-pressed="${g === group}">${esc(g)}</button>`).join('') : ''}</div></div>
${open ? `<div class="legend"><span><i></i>왼쪽 = 올린 편</span><span><i class="c"></i>굵은 테 = 현재(가장 최근에 올린 편)</span><span><i class="g"></i>점선 테 = 올릴 예정</span><span><i class="s"></i>주황 점선 = 예상 시각이 잡힌 편</span><span><i class="w"></i>흐린 것 = 대기</span><span>누르면 아래 정보가 바뀝니다</span>${live ? `<span>대기 편의 시각·순서 = 게시현황판 그대로(${esc(liveAt)} 에 읽음)</span>` : ''}</div>
${memo(data.memo, 'Claude 코멘트 — 전체 채널을 같이 보면')}<div class="grid">${cs.map(c => `<article class="ch${c.key === flash ? ' flash' : ''}" data-ch="${esc(c.key)}"><header><b>${esc(c.name)}</b><button class="tag${money(c.group)}" data-group="${esc(c.group)}" data-toggle="1" title="${esc(c.group)} 채널만 보기(다시 누르면 전체)">${esc(c.group)}</button></header>${memo(c.memo)}${track(c, 'S')}</article>`).join('')}</div>` : ''}`
  mount(fresh ? null : keep)
}

root.addEventListener('click', e => {
  const g = e.target.closest('[data-group]'), p = e.target.closest('[data-sel]'), f = e.target.closest('[data-fold]')
  const go = e.target.closest('[data-goto]')
  if (go) { window.boardTab?.('grid'); document.dispatchEvent(new CustomEvent('board-jump', { detail: { id: go.dataset.goto, key: go.dataset.gk } })); return }      // 추세판의 대기 편 → 게시현황판의 그 칸
  if (e.target.closest('[data-jump]')) { window.boardTab?.('grid'); document.querySelector('#board-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }
  if (g) { group = g.dataset.toggle && group === g.dataset.group ? '전체' : g.dataset.group; localStorage.setItem('kite_group', group); render(true) }
  if (p) { sel[p.dataset.sel] = p.dataset.id; render() }
  if (f) { open = !open; localStorage.setItem('kite_open', open ? '1' : '0'); render(true) }
})
function hover(e) {
  const hit = e.target.closest?.('[data-hit]'); const all = root.querySelectorAll('.tip,.cross'), bt = e.target.closest?.('[data-tip]')
  if (bt) {      // 시간당 증가 선그래프
    all.forEach(n => n.style.display = 'none'); const box = bt.closest('.hbar'), tip = box?.querySelector('.tip'); if (!tip) return
    const r = box.getBoundingClientRect(), br = bt.getBoundingClientRect(); tip.textContent = bt.dataset.tip; tip.style.top = '0px'
    tip.style.left = (box.scrollLeft + Math.max(96, Math.min(r.width - 96, br.left + br.width / 2 - r.left))) + 'px'; tip.style.display = 'block'; return
  }
  if (!hit) { all.forEach(n => n.style.display = 'none'); return }
  const svg = hit.ownerSVGElement, box = svg.getBoundingClientRect(), { L, R, W, xmax } = JSON.parse(hit.dataset.hit)
  const cur = posted(svg.dataset.chart, svg.parentNode.dataset.id)
  if (!cur) return
  const px = (e.clientX - box.left) / box.width * W, h = Math.max(0, Math.min(xmax, (px - L) / (W - L - R) * xmax)), pts = cur.pts
  let best = pts[0]; for (const q of pts) if (Math.abs(q[0] / 60 - h) < Math.abs(best[0] / 60 - h)) best = q
  const bx = L + (W - L - R) * (best[0] / 60) / xmax, cross = svg.querySelector('.cross'), tip = svg.parentNode.querySelector('.tip')
  cross.setAttribute('x1', bx); cross.setAttribute('x2', bx); cross.style.display = ''
  const hh = best[0] / 60; tip.textContent = `올린 뒤 ${hh < 1 ? Math.round(best[0]) + '분' : hh < 48 ? hh.toFixed(hh < 10 ? 1 : 0) + '시간' : (hh / 24).toFixed(1) + '일'} · ${num(best[1])}회`
  tip.style.left = Math.max(60, Math.min(box.width - 60, bx / W * box.width)) + 'px'; tip.style.display = 'block'
}
root.addEventListener('pointermove', hover); root.addEventListener('pointerdown', hover); root.addEventListener('pointerleave', () => root.querySelectorAll('.tip,.cross').forEach(n => n.style.display = 'none'), true)

async function get(names, token) {
  const r = await fetch('/api/board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get', names, token }) })
  if (!r.ok) return null
  const j = await r.json(); return j.ok ? j.data : null
}
async function load() {
  if (!scope.active) return
  const token = localStorage.getItem('gb_admin_token'); if (!token) return
  try {
    const first = !data, [d, qd] = await Promise.all([get(first ? ['kites', 'kitewait'] : ['kites'], token), get(['queue', 'queue_next', 'queue_after'], token).catch(() => null)])
    if (!scope.active) return
    if (qd) setLive(qd)
    if (!d?.kites?.channels) return
    const rev = d.kites.thumbs_rev || ''
    if (d.kitewait?.thumbs) { thumbs = d.kitewait.thumbs; thumbRev = rev }
    else if (rev !== thumbRev) { const w = await get(['kitewait'], token); if (w?.kitewait?.thumbs) { thumbs = w.kitewait.thumbs; thumbRev = rev } }      // 표지는 바뀌었을 때만 다시 받는다
    if (!scope.active) return
    const channels = d.kites.channels.filter(c => scope.managed(c.key))
    // Do not surface an old all-channel comment alongside a managed-only snapshot.
    data = { ...d.kites, channels, memo: channels.length === d.kites.channels.length ? d.kites.memo : '' }
    render(first)
    window.trendHold = Object.fromEntries(data.channels.flatMap(c => [['L', '롱폼'], ['S', '숏폼']].filter(([k]) => c[k]?.trend).map(([, n]) => [c.key + '|' + n, 1]))); document.dispatchEvent(new Event('trend-hold'))      // 게시현황판(queue.js)도 시각 대신 「추세반영대기」
  } catch (e) { if (scope.active && !data) root.innerHTML = `<style>${css}</style><div class="err">추세판을 불러오지 못했습니다.</div>` }
}
root.addEventListener('change',e=>{
  if(!e.target.matches('[data-find]')||!e.target.value)return
  root.querySelector('article.ch[data-ch="'+CSS.escape(e.target.value)+'"]')?.scrollIntoView({block:'start'})
  e.target.value=''
})
document.addEventListener('board-scope', () => {
  if (!scope.active) { root.replaceChildren(); return }
  render(true)
  load()
})
document.addEventListener('board-refresh',load)
load(); setInterval(load, 180000)
let rw = Math.round(host.clientWidth), rt = 0; new ResizeObserver(() => { const n = Math.round(host.clientWidth); if (Math.abs(n - rw) > 6) { rw = n; clearTimeout(rt); rt = setTimeout(() => render(true), 120) } }).observe(host)
document.addEventListener('visibilitychange', () => { if (!document.hidden) load() })
document.addEventListener('board-tab', e => { if (e.detail === 'kite') load() })      // 추세판 탭을 열 때마다 현황판을 다시 읽어 맞춘다
document.addEventListener('kite-jump', e => {      // 게시현황판의 채널 → 추세판의 그 채널
  const k = e.detail && e.detail.key; if (!scope.active || !data || !scope.managed(k)) return
  if (group !== '전체') { group = '전체'; localStorage.setItem('kite_group', group) }
  if (!open) { open = true; localStorage.setItem('kite_open', '1') }
  flash = k; render(true)      // 테두리 표시는 다시 그려도 남게 상태로 들고 있다가 잠시 뒤 끈다
  setTimeout(() => root.querySelector('article.ch[data-ch="' + CSS.escape(k) + '"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 320)
  setTimeout(() => { flash = ''; root.querySelectorAll('article.ch.flash').forEach(a => a.classList.remove('flash')) }, 3200)
})
window.addEventListener('storage', e => { if (e.key === 'gb_admin_token') load() })
let tries = 0; const first = setInterval(() => { if (data || ++tries > 40) return clearInterval(first); load() }, 3000)
})()
