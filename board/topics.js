/* 채널 주제표 — 12-26 20시 사장님 「우리 채널별 배치표 … 하도 자주 바꾸니까 주제를 기억이 안 나」 「게시현황판에 한눈에 볼 수 있게 만들어 봐」
   한 줄 = 한 채널 · 롱폼 주제 | 숏폼 주제 · 그 아래 최근 올린 편과 다음 편. 줄을 누르면 설명·편 제목·바뀐 기록.
   자료 = app_state board_ds_topics(제작맥 ~/tools/topic_board.py) + board_ds_kites(추세판과 같은 것 · 올린 편/대기 편). 읽기만 한다. */
(() => {
const host = document.querySelector('#topic-board'); if (!host) return
const root = host.attachShadow({ mode: 'open' })
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const num = n => n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '만' : Number(n || 0).toLocaleString('ko-KR')
const G = { money: '수익화', test: '시험 채널', etc: '비수익화' }, KN = { L: '롱폼', S: '숏폼' }
const ST = { 확정: ['ok', '확정'], 시험: ['try', '시험 중'], 정할것: ['todo', '정할 것'], 안함: ['off', '안 함'] }
let T = null, K = {}, schedule = null, open = new Set()
let selectedPC = "all"
const css = `
:host{display:block;margin:0 0 28px;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#14263a}
*{box-sizing:border-box}
.top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;margin:0 0 12px}
h2{margin:0;font-size:25px;font-weight:700}
.sub{font-size:15px;color:#5b6b80}.sub b{color:#a3480b}
.tb{border:1px solid #cfd8e3;border-radius:12px;overflow:hidden;background:#fff}
.hd,.row{display:grid;grid-template-columns:200px minmax(0,1fr) minmax(0,1fr);width:100%}
.hd{background:#132941;color:#fff;font-size:15px;font-weight:700}.hd span{padding:8px 16px}
.gr{padding:3px 16px;font-size:13.5px;font-weight:700;background:#eef2f7;color:#40536b;border-top:1px solid #cfd8e3}
.machine{display:flex;align-items:baseline;gap:2px 12px;flex-wrap:wrap;padding:8px 15px;border-left:4px solid currentColor}
.machine b{font-size:16px}.machine span{margin-left:auto;font-size:14px}
.pc1{background:#e3efff;color:#174d90}.pc2{background:#def4ef;color:#115d53}.office{background:#fff0d8;color:#82460a}
.nm small,.nm strong{display:block;font-size:13px;line-height:1.4;margin-top:2px;font-weight:500;color:#69778a}
.nm strong{font-weight:700;color:#154d97;word-break:normal}
.row{border:0;border-top:1px solid #e1e7ee;background:#fff;font:inherit;color:inherit;text-align:left;padding:0;cursor:pointer}
.row:hover{background:#f7f9fc}
em{font-style:normal;font-size:13px;color:#97400a;background:#ffe3cf;border-radius:5px;padding:1px 6px;margin-left:4px}
.row>span{padding:5px 16px 6px;min-width:0}.row>span+span{border-left:1px solid #e1e7ee}
.nm{font-size:18px;font-weight:700;align-self:center;word-break:keep-all}
.t{display:flex;align-items:center;gap:4px 7px;flex-wrap:wrap}
.rate{font-size:14px;line-height:1.35;font-weight:700;white-space:nowrap;color:#144c90;margin-left:auto}
.rate.pause{color:#687588}
.plan{display:flex;gap:2px 9px;flex-wrap:wrap;font-size:14px;color:#40536b;margin:3px 0 1px;font-variant-numeric:tabular-nums}
.plan strong{color:#15589e}.plan .done{color:#166534}.plan small{font-size:inherit;color:#687588}
.t b{font-size:19px;line-height:1.25;font-weight:700;word-break:keep-all}
.st{flex:none;font-size:13px;font-weight:700;padding:2px 9px;border-radius:6px;white-space:nowrap}
.st.ok{background:#dff3e6;color:#17613a}.st.try{background:#dfeafd;color:#1d4c96}.st.todo{background:#ffe3cf;color:#97400a}.st.off{background:#e9ecf0;color:#566274}
.todo b,.off b{color:#66758a}
.n{display:block;margin-top:1px;font-size:14.5px;color:#5b6b80;font-variant-numeric:tabular-nums}.n i{font-style:normal;font-weight:700;color:#14263a}
.k{display:none}
.more{display:grid;grid-template-columns:200px minmax(0,1fr) minmax(0,1fr);background:#f7f9fc;border-top:1px dashed #cfd8e3;font-size:15.5px;line-height:1.55}
.more>div{padding:12px 16px;min-width:0}.more p{margin:0 0 8px;word-break:keep-all}.more h4{margin:10px 0 2px;font-size:14px;color:#5b6b80}
.more ul{margin:0;padding:0;list-style:none}.more li{padding:2px 0;word-break:keep-all}.more time{color:#5b6b80;margin-right:7px;font-variant-numeric:tabular-nums}
.ighead{margin-top:24px}.igline{display:grid;grid-template-columns:minmax(158px,1fr) minmax(180px,1.4fr) 1fr;align-items:center;gap:8px;padding:11px 16px;font-size:16px;line-height:1.4}
.igslots{display:flex;gap:4px 12px;flex-wrap:wrap}.igslot{font-size:14px;white-space:nowrap}.igslot a{color:#147243;font-weight:750}.igslot .check{color:#ae4415}.igslot .waiting{color:#1c57ad}
.igline+.igline{border-top:1px solid #e1e7ee}.igline time{font-variant-numeric:tabular-nums;font-weight:700;color:#185746}.igline small{font-size:14px;color:#516784}
@media(max-width:760px){.igline{grid-template-columns:1fr;gap:2px}.igline time{font-size:17px}}
.err{padding:20px;font-size:16px}
@media (max-width:760px){.hd{display:none}.row,.more{grid-template-columns:minmax(0,1fr)}.row>span{padding:4px 14px}.row>span+span,.more>div{border-left:0}.nm{padding-top:12px!important;align-self:auto}.row>span:last-child{padding-bottom:12px}
.k{display:inline;font-size:14px;font-weight:700;color:#5b6b80;flex:none}.t b{font-size:18px}.more>div:first-child{display:none}.more>div{padding:8px 14px 12px}}
:host{font:15px/1.45 var(--font-anthropic-sans);color:var(--color-fg);letter-spacing:-.025em;font-variant-numeric:tabular-nums}
:host(:not([data-platform="ig"])) .ighead,:host(:not([data-platform="ig"])) .ighead+.tb,:host([data-platform="ig"]) .top:not(.ighead),:host([data-platform="ig"]) .tb:not(.ighead+.tb){display:none}
.top,.ighead{margin:0 0 15px;gap:8px 14px;align-items:center}
h2{font-size:22px;line-height:1.4;letter-spacing:-.045em}.sub{font-size:13px;color:#5c6e88}.sub b{font-weight:600;color:#955008}
.pc-filters{margin-left:auto;display:flex;gap:3px;padding:3px;background:#e8edf5;border-radius:10px}
.pc-filters button{font:inherit;line-height:1.4;font-size:14px;font-weight:650;cursor:pointer;color:#4d617c;padding:6px 16px;background:transparent;border:0;border-radius:7px}
.pc-filters [aria-pressed=true]{background:#fff;box-shadow:0 1px 4px #18274818;color:#234fc9}
.tb{border:1px solid var(--rule);border-radius:14px;overflow:clip}
.hd,.row,.more{grid-template-columns:minmax(185px,21%) minmax(0,32%) minmax(0,1fr)}
.hd{font-size:14px;color:#415671;background:#edf1f7;position:sticky;top:70px;z-index:2;border-bottom:1px solid var(--rule)}
.hd span{padding:12px 21px}.gr{border:0;background:#f0f4fa;padding:12px 20px;color:#405776}
.gr.machine{padding:9px 20px;align-items:center;display:flex;gap:8px;border:0;border-top:1px solid var(--rule)}
.machine::before{content:"";border-radius:3px;width:4px;height:17px;background:currentColor}
.pc1{background:#ecf3ff;color:#214faa}.pc2{background:#e4f5f1;color:#06695f}.office{background:#fff4e2;color:#92530a}
.machine b{font-size:15px}.machine span{font-size:13px;font-weight:650}
.row{align-items:stretch;color:#172842;border-color:#e9edf3}
.row>span{padding:11px 20px;display:flex;flex-direction:column;justify-content:center}
.row>span+span{border-color:#ebeff6}.row .nm{align-self:stretch;font-size:16px;position:relative;padding-right:32px}
.nm small{font-size:12px}.nm strong{font-size:12px}.nm:after{content:'';position:absolute;right:16px;top:calc(50% - 5px);width:6px;height:6px;border-right:1.7px solid #8497b0;border-bottom:1.7px solid #8497b0;transform:rotate(45deg)}
.toggle{align-self:flex-start;font:inherit;letter-spacing:inherit;text-align:left;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.row:has(.toggle[aria-expanded=true]) .nm:after{transform:rotate(225deg)}
.row:has(.toggle[aria-expanded=true]),.more{background:#f5f8ff}
.meta{display:flex;align-items:center;gap:9px;margin-top:2px}.meta small{margin:0}
.yt{display:inline-flex;align-items:center;gap:3px;padding:4px 5px;margin:-4px -5px -4px 0;color:#2452be;font-size:12px;line-height:1.4;font-weight:650;white-space:nowrap;text-decoration:none;border-radius:5px}
.yt:hover{background:#e8efff;text-decoration:underline;text-underline-offset:2px}
.toggle:focus-visible,.yt:focus-visible{outline:2px solid #3279f7;outline-offset:2px}
.t b{font-size:16px}.rate{font-size:13px;color:#2b53b6}.rate.pause{color:#718099}
.n,.plan,.more,.igline small{font-size:13px;line-height:1.5}.n{color:#61728a;margin-top:3px}.n i{color:#33455f}.plan{margin-top:5px;gap:4px 12px}.plan strong,.plan .done{font-weight:700}.plan strong{color:#234ca8}
.st,.igslot strong,.igslot a{font-size:12px;font-weight:650;line-height:1.6;padding:1px 7px;border-radius:5px}
.igslot a{text-decoration:none}.igslot a,.st.ok{color:#067457;background:#e0f6ed}.st.todo,.igslot .check{color:#9e4d0b;background:#fff1dd}.st.try,.igslot .waiting{color:#2452be;background:#e9f0ff}
.igline{padding:17px 20px;grid-template-columns:23% 30% minmax(0,1fr);font-size:15px}
.igline time{color:#1f3251;font-size:15px}.igslots{gap:9px 20px}.igslot{display:inline-flex;align-items:center;gap:7px}
.igline:hover{background:#f8faff}
@media(max-width:1080px){.row>span{padding:10px 13px}.hd span{padding:10px 13px}.igline{grid-template-columns:22% 28% 1fr}.sub{max-width:360px}}
@media(max-width:940px){.hd{top:60px}.pc-filters button{padding:6px 11px}}
@media(max-width:880px){.hd{top:92px}}
@media(max-width:760px){
 .pc-filters{width:100%}.pc-filters button{flex:1;padding:7px 3px;font-size:13px}.top{margin-bottom:12px}.sub{font-size:12px}h2{font-size:19px}
 .row,.more,.igline{grid-template-columns:1fr}.machine span{font-size:12px}.gr.machine{padding:9px 12px}.machine b{font-size:14px}
 .row .nm{flex-direction:row;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:6px 9px;font-size:17px}
 .toggle{align-self:center}.meta{margin-top:0}.yt{padding:7px 6px;margin:-7px -6px -7px 0;font-size:13px}
 .row>span{padding:4px 13px}.row>span+span{border-left:0}.k{font-size:12px}.t b,.igline time{font-size:15px}.row>.todo .n:only-child{display:none}.n,.rate,.plan,.more,.igline small{font-size:12px}
 .igline{padding:13px 14px;gap:5px}.igslots{display:grid;grid-template-columns:1fr;margin-top:6px}.igslot{display:flex;gap:12px}.igslot strong,.igslot a{margin-left:auto}
}
`
const scope = window.channelScope
function line(c, k) {
  if (!scope.managed(c.key) || c[k].state === '안함') return {}
  const history = K[c.key]?.[k] || {}
  // 대기 순서는 현황판, 조회수는 추세판에서 읽는다. 시간 칸과 추세 예상 시각을 구분한다.
  if (!igToday?.slots) return history
  const boards = [igToday]
  if (Date.parse(nextBoard?.day) - Date.parse(igToday.day) === 86400000) boards.push(nextBoard)
  if (Date.parse(afterBoard?.day) - Date.parse(igToday.day) === 172800000) boards.push(afterBoard)
  const wait = scope.lineQueue(boards,c.key,KN[k]).filter(z=>['대기','예약','예약 완료','진행 중'].includes(z.st))
  return {...history, wait}
}
const saved = (c, k) => (c.archive || []).filter(x => x.kind === KN[k] || x.kind === k)
const day = s => String(s || '').replace(/^(\d\d-\d\d).*/, '$1').replace(/^내일.*/, '내일').replace(/^\d\d:\d\d$/, '오늘')
// 편성 횟수와 당일 실제 배정을 구분한다. 주제가 바뀐 뒤에는 이전 기준을 표시하지 않는다.
const rate = z => z.cadence?.topic === z.name ? z.cadence : null
function daily(c, k) {
  if (!schedule || !scope.active) return ''
  const z = c[k], seen = new Set(), counts = new Map(), labels = ['게시 성공', '예약', '대기', '진행 중']
  let old = 0
  for (const s of schedule.slots) {
    if (s.key !== c.key || s.kind !== KN[k] || !labels.includes(s.state) || seen.has(s.id)) continue
    seen.add(s.id)
    const minute = Date.parse(schedule.day + 'T' + s.at + '+09:00') / 60000
    if (s.state === '게시 성공' && minute < Math.floor(z.from / 60)) { old++; continue }
    counts.set(s.state, (counts.get(s.state) || 0) + 1)
  }
  if (!seen.size && ['안함', '정할것'].includes(z.state)) return ''
  const d = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10)
  const when = d === schedule.day ? '오늘' : esc(schedule.day.slice(5))
  const breakdown = labels.filter(a => counts.has(a)).map(a => a === '게시 성공' ? `<span class="done">공개 ${counts.get(a)}</span>` : `<span>${a} ${counts.get(a)}</span>`).join('')
  return `<span class="plan"><strong>${when} 편성 ${seen.size - old}편</strong>${breakdown}${old ? `<small>이전 주제 ${old}편 별도</small>` : ''}</span>`
}
function cell(c, k) {
  const z = c[k], [cls, lab] = ST[z.state] || ['off', z.state], l = line(c, k), p = (l.posted || []).filter(x => x.live !== false).sort((a, b) => b.pub - a.pub)[0], w = (l.wait || [])[0], bits = []
  const r = scope.active && rate(z)
  if (!scope.active) {
    const count = saved(c, k).length
    return `<span class="${cls}"><span class="t"><span class="k">${KN[k]}</span><b>${esc(z.name)}</b>${count ? `<span class="rate pause">보관 ${count}편</span>` : ''}</span><span class="n"></span></span>`
  }
  if (p && z.state !== '정할것') bits.push(p.pub < (z.from || 0) ? '이 주제로 올린 편 아직 없음' : `${esc(day(p.at))} 올린 편 <i>${num(p.views)}회</i>`)      // 옛 주제로 올린 편의 조회수를 새 주제 아래 보이지 않는다
  if (w) bits.push(`다음 편 <i>${esc(w.when)}</i>`); else if (z.state !== '안함') bits.push('다음 편 없음')
  return `<span class="${cls}"><span class="t"><span class="k">${KN[k]}</span><b>${esc(z.name)}</b>${z.state === '안함' ? '' : `<span class="st ${cls}">${lab}</span>`}${r ? `<span class="rate${/보류|미정|^0편/.test(r.label) ? ' pause' : ''}" title="${esc(r.note)}">${esc(r.label)}</span>` : ''}</span>${daily(c, k)}<span class="n">${bits.join(' · ')}</span></span>`
}
function detail(c, k) {
  const z = c[k], l = line(c, k), P = (l.posted || []).filter(x => x.live !== false).sort((a, b) => b.pub - a.pub).slice(0, 3), W = (l.wait || []).slice(0, 4)
  const r = scope.active && rate(z)
  const items = scope.active ? [] : saved(c, k)
  const archive = items.length ? `<h4>보관한 영상 · 이전 일정</h4><ul>${items.map(x => `<li><time>${esc(x.day)} ${esc(x.time)}</time> ${esc(x.title)}</li>`).join('')}</ul>` : ''
  return `<div><p><b>${KN[k]}${scope.active ? '' : ' · 기존 설명'}</b> ${esc(z.desc)}</p>${archive}${r ? `<p><b>${esc(r.label)}</b> · ${esc(r.note)}</p>` : ''}${W.length ? `<h4>다음에 올라갈 편</h4><ul>${W.map(x => `<li><time>${esc(x.when)}</time>${esc(x.title)}</li>`).join('')}</ul>` : ''}${P.length ? `<h4>최근에 올린 편</h4><ul>${P.map(x => `<li><time>${esc(day(x.at))}</time>${esc(x.title)} <b>${num(x.views)}회</b>${x.pub < (z.from || 0) ? ' <em>옛 주제</em>' : ''}</li>`).join('')}</ul>` : ''}${(z.log || []).length ? `<h4>주제가 바뀐 기록</h4><ul>${z.log.map(([d, t]) => `<li><time>${esc(d)}</time>${esc(t)}</li>`).join('')}</ul>` : ''}</div>`
}
let igToday = null, nextBoard = null, afterBoard = null
const machines = { '1': ['1번 PC','pc1'], '2': ['2번 PC · 제작맥','pc2'], '사무실': ['사무실 PC','office'], '?': ['담당 확인 필요','pending'] }
function dailyTotal(rows) {
  if (!scope.active) return ' · 게시 중단'
  if (T.experiment?.mode === 'trend28') return ' · 쇼츠는 채널별 추세에 따라 게시'
  const counts = { L: 0, S: 0 }
  for (const {c} of rows) {
    let known = false
    for (const k of ['L', 'S']) {
      if (c[k].state === '안함') continue
      const n = rate(c[k])?.label?.match(/하루\s*(\d+)편/)?.[1]
      if (n === undefined) continue
      counts[k] += Number(n)
      known = true
    }
    if (!known) return ''
  }
  const { L, S } = counts
  return L && S ? ` · 하루 ${L + S}편 · 롱폼 ${L}편 · 숏폼 ${S}편` : ` · ${L ? '롱폼' : '숏폼'} 하루 ${L + S}편`
}
function channelLink(c) {
  if (!/^UC[\w-]{22}$/.test(c.channelId)) return ''
  const label = esc(c.name) + ' 유튜브 채널 열기 (새 탭)'
  return `<a class="yt" href="https://www.youtube.com/channel/${c.channelId}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}">유튜브 <span aria-hidden="true">↗</span></a>`
}
function machineRows() {
  const byKey = q => new Map((q?.channels || []).map(c => [c.key, c.pc === '히든' ? '2' : String(c.pc || '?')]))
  const today = byKey(igToday), next = Date.parse(nextBoard?.day) - Date.parse(igToday?.day) === 86400000 ? byKey(nextBoard) : new Map()
  const name = k => machines[k]?.[0].split(' · ')[0] || '담당 확인 필요'
  const groups = new Map(Object.keys(machines).map(k => [k, []]))
  for (const c of T.channels) {
    if (!scope.visible(c.key)) continue
    const now = today.get(c.key), planned = scope.active ? next.get(c.key) || now : now || next.get(c.key)
    const handoff = scope.active && now && now !== planned ? '<strong>오늘 ' + name(now) + ' → ' + esc(nextBoard.day.slice(5).replace('-', '/')) + '부터 ' + name(planned) + '</strong>' : ''
    groups.get(groups.has(planned) ? planned : '?').push({c, handoff})
  }
  return [...groups].map(([pc, rows]) => {
    if (!rows.length || (selectedPC !== 'all' && pc !== selectedPC)) return ''
    const total = dailyTotal(rows)
    const [label, cls] = machines[pc]
    return `<div class="gr machine ${cls}"><b>${label}</b><span>${rows.length}개 채널${total}</span></div>` + rows.map(({c, handoff}) => {
      const o = open.has(c.key)
      return `<div class="row" data-key="${esc(c.key)}"><span class="nm">
        <button type="button" class="toggle" aria-expanded="${o}">${esc(c.name)}</button>
        <span class="meta"><small>${G[c.group] || ''}</small>${channelLink(c)}</span>${handoff}
      </span>${cell(c, 'L')}${cell(c, 'S')}</div>${o ? `<div class="more"><div></div>${detail(c, 'L')}${detail(c, 'S')}</div>` : ''}`
    }).join('')
  }).join('') || '<div class="gr">이 PC에 배정된 채널이 없습니다.</div>'
}
function instagramSlots(a) {
  const slots = igToday?.instagram?.[a.key]
  if (a.paused) return '보류'
  if (!slots?.length) return '<small>배정 확인 필요</small>'
  return slots.map(v => {
    const done = v.state === '게시 성공' && /^https:\/\/www\.instagram\.com\/(?:p|reels?)\/[a-zA-Z0-9_-]+\/?$/.test(v.url)
    const state = done ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(v.url) + '">공개 ↗</a>' : '<strong class="' + (v.state === '대기' ? 'waiting' : 'check') + '">' + esc(v.state) + '</strong>'
    return '<span class="igslot"><time>' + esc(v.time) + '</time> <small>' + (v.serial ? '#' + esc(v.serial) : '미배정') + '</small> ' + state + '</span>'
  }).join('')
}
function instagramPlan() {
  const rows = T.instagram || []
  if (!rows.length) return ''
  const count = rows.reduce((n, a) => n + (a.paused ? 0 : Number(a.limit)), 0)
  return `<div class="top ighead"><h2>인스타그램</h2><span class="sub">${rows.length}개 계정 · 하루 ${count}편 · 한국 시간</span></div>
  <div class="tb"><div class="gr">${esc(igToday?.day || "")} · 1번 PC · 같은 계정 최소 4시간 간격</div>${rows.map(a => `<div class="igline"><b>@${esc(a.account)}</b><span>${esc(a.subject)} <small>· 하루 ${Number(a.limit)}편</small></span><div class="igslots">${instagramSlots(a)}</div></div>`).join('')}</div>`
}
function render() {
  const todo = scope.active && T.channels.filter(c => scope.managed(c.key)).reduce((n, c) => n + (c.L.state === '정할것') + (c.S.state === '정할것'), 0)
  root.innerHTML = `<style>${css}</style><div class="top"><h2>채널 주제표</h2><span class="sub">${todo ? `<b>주제를 정할 자리 ${todo}곳</b> · ` : ''}${scope.active ? '채널을 눌러 상세 보기' : '채널을 눌러 보관 영상과 변경 기록 보기'}</span>
<div class="pc-filters" role="group" aria-label="게시 PC 필터">${[['all','전체'], ...Object.entries(machines).filter(([k]) => k!=='?').map(([k,[n]])=>[k,n.split(' · ')[0]])].map(([value,n])=>`<button type="button" data-pc="${value}" aria-pressed="${selectedPC===value}">${n}</button>`).join('')}</div></div>
<div class="tb"><div class="hd"><span>채널</span><span>롱폼 주제${scope.active ? ' · 게시 주기' : ' · 보관 영상'}</span><span>숏폼 주제${scope.active ? ' · 게시 주기' : ' · 보관 영상'}</span></div>${machineRows()}</div>${instagramPlan()}`
}
root.addEventListener('click', e => { const pc=e.target.closest('[data-pc]')
  if(pc){ selectedPC=pc.dataset.pc;render();root.querySelector('[data-pc="'+selectedPC+'"]')?.focus({preventScroll:true});return }
  const b = e.target.closest('.row')
  if (!b || e.target.closest('a')) return
  const k = b.dataset.key
  open.has(k) ? open.delete(k) : open.add(k)
  render()
  root.querySelector(`.row[data-key="${CSS.escape(k)}"] .toggle`)?.focus({preventScroll:true})
})
document.addEventListener('board-day-slots', e => {
  if (!e.detail?.day || !Array.isArray(e.detail.slots)) return
  schedule = e.detail
  if (T) root.querySelectorAll('.row').forEach(row => {
    const c = T.channels.find(x => x.key === row.dataset.key)
    if (!c) return
    for (const [i, k] of ['L', 'S'].entries()) {
      const node = row.children[i + 1]
      node.querySelector('.plan')?.remove()
      node.querySelector('.n').insertAdjacentHTML('beforebegin', daily(c, k))
    }
  })
})
async function load() {
  const token = localStorage.getItem('gb_admin_token'); if (!token) return
  try {
    const r = await fetch('/api/board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get', names: scope.active ? ['topics', 'kites', 'queue', 'queue_next', 'queue_after'] : ['topics', 'queue', 'queue_next'], token }) }), j = await r.json()
    if (!j.ok || !j.data?.topics?.channels) throw 0
    igToday = j.data.queue; nextBoard = j.data.queue_next; afterBoard = j.data.queue_after; T = j.data.topics
    if(igToday?.instagram){
      const entries=T.instagram.flatMap(a=>(igToday.instagram[a.key]||[]).map(v=>({channel:'@'+a.account,time:v.time,state:v.state,title:(v.serial?'#'+v.serial+' · ':'')+a.subject})))
      document.dispatchEvent(new CustomEvent('board-overview',{detail:{platform:'ig',total:T.instagram.length,day:igToday.day,entries}}))
    }
    scope.sync(T.channels)
    if (j.data.kites) K = Object.fromEntries(j.data.kites.channels.filter(c => scope.managed(c.key)).map(c => [c.key, c]))
    render()
  } catch (e) { if (!T) root.innerHTML = `<style>${css}</style><div class="err">채널 주제표를 불러오지 못했습니다. 새로고침을 눌러 주세요.</div>` }
}
document.addEventListener('board-scope', () => {
  selectedPC='all'
  if (T) render()
  if (host.dataset.platform === 'topic') load()
})
document.addEventListener('board-refresh',load)
load(); setInterval(() => { if (!document.hidden && !host.hidden) load() }, 180000)
document.addEventListener('board-tab', e => { if (['topic','ig'].includes(e.detail)) load() })
})()
