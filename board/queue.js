(()=>{
const host=document.querySelector('#publish-grid'),root=host.attachShadow({mode:'open'})
const el=x=>root.querySelector(x),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ko-KR')+'원':'미집계',norm=t=>String(t).replace(/\s/g,'')
let q,moves=[],drag='',filter='',busy=false,last=0,version=0
root.innerHTML=`<style>
:host{display:block;margin:12px 0 28px;color:#1a304a;font:13px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.3px}
*{box-sizing:border-box}header,nav,footer section,article,.film,.summary{display:flex;align-items:center;gap:8px}
header{background:#132941;color:white;padding:10px 14px;border-radius:12px 12px 0 0;flex-wrap:wrap}strong{font-size:18px}small{font-size:11px;color:#60728a}header small{color:#bfd0e3}button,input,select{font:inherit;border:1px solid #dce3ed;border-radius:6px;background:white;padding:5px 9px;color:inherit}button{cursor:pointer;font-weight:650}button:disabled{opacity:.58;cursor:default}header button{color:#172a42}#save{background:#3279f7;color:white;border-color:#3279f7}.end{margin-left:auto}
nav,.summary{background:white;padding:8px 12px;flex-wrap:wrap}nav button{border:0;background:#eff3f9}.on{color:white;background:#244974}#note{color:#ac400b}.summary{border-bottom:1px solid #e4eaf3;gap:16px}.summary b{color:#12674b;font-size:17px}
main{overflow:auto;border:1px solid #dce3ed;background:white;border-radius:0 0 10px 10px}
.row{display:grid;grid-template-columns:183px minmax(168px,1.15fr) repeat(5,minmax(145px,1fr));min-width:1080px;border-top:1px solid #e6ebf1}
.row:first-child{background:#eff4fa;color:#576d84;border:0;font-weight:700}
.row>div{padding:5px 7px;border-left:1px solid #e6ebf1;min-width:0;display:grid;gap:3px;align-content:center}
.row>div:first-child{position:sticky;left:0;background:#f6f9fd;z-index:1;border-left:0}.row>div:nth-child(2){background:#f4f8ff}
.row b{display:flex;justify-content:space-between;align-items:center}.row b span{font-size:11px}.yes,.ok{color:#087a54}.bad{color:#c2312a}.wait{color:#225dc5}.muted{color:#748397}
[data-target]{min-width:0}.film{min-width:0;gap:5px;border-radius:5px;background:#fff;line-height:1.35}.film[draggable=true]{cursor:grab}.film img,.no{width:34px;height:39px;object-fit:cover;border-radius:4px;flex:none}.no{background:#edf1f6;color:#62728a;font-size:10px;text-align:center;padding-top:5px}.film div{min-width:0;flex:1}.film b{font-size:12px}.film p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:1px 0 0;font-size:12px}.film em{font:700 10px sans-serif;background:#dcf6eb;color:#087856;padding:1px 3px;border-radius:3px}.film a:hover{text-decoration:underline}.film>a{display:flex}.film a{color:inherit;text-decoration:none}.over{outline:2px solid #3282fe;outline-offset:-2px}.empty{color:#aab4c1;text-align:center}.money{display:flex;justify-content:space-between;gap:6px;font-size:11px}
footer{position:fixed;bottom:0;left:0;right:0;background:white;box-shadow:0 -5px 24px #12294718;z-index:90;padding:8px max(12px,calc(50vw - 620px)) 10px;border-top:1px solid #c9d5e6}
footer section{flex-wrap:wrap}article{overflow:auto;margin-top:6px;min-height:48px}article .film b{font-size:11px}article .film{flex:0 0 206px;padding:4px;border:1px solid #dce3ed}input{width:128px}table{border-collapse:collapse;width:100%;background:white}td,th{text-align:right;padding:6px 12px;border-bottom:1px solid #e6ebf1}th:first-child,td:first-child{text-align:left}th,tfoot{background:#eef4fa;font-weight:bold}
@media(max-width:680px){footer small{display:none}.row{grid-template-columns:135px 170px repeat(5,148px)}.row b{font-size:12px}footer section{gap:3px}footer input{width:85px}footer select{max-width:96px}.summary{gap:6px}td,th{padding:5px;font-size:11px}}
.store{min-width:1080px;display:grid;grid-template-columns:183px minmax(168px,1.15fr) repeat(5,minmax(145px,1fr));background:#f7f9fc;border-top:1px dashed #dde5ef;font-size:11px;color:#526886}
.store>div{padding:3px 7px;display:flex;align-items:center;gap:6px;overflow:auto;border-left:1px solid #e6ebf1}
.store>div:first-child{position:sticky;left:0;background:#edf3fa;color:#245182;font-weight:bold;z-index:1}
.store>div:last-child{grid-column:2/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:5px;overflow:visible;min-width:0}.store .film{padding:2px;min-width:0}.store .film b{font-size:11px}.store .film b span{color:#365d93}.store .film img{width:27px;height:31px}
.del{font-size:10px;padding:1px 3px;line-height:14px;color:#aa2c33;background:#fff3f3;border:0;white-space:nowrap}.del:hover{background:#ae2626;color:white}
.film b{gap:2px}.film b>span{white-space:nowrap}.film:has(.del) b{font-size:11px}
#trashlog{font-size:12px;color:#9c3434;background:#fff6f2;padding:5px 12px}#trashlog:empty{display:none}
@media(max-width:680px){.store{grid-template-columns:135px 170px repeat(5,148px)}}
main{overflow:visible;border:0;background:#edf2f8;padding:1px 0}
.row,.store{min-width:0;border:1px solid #cfdae9;background:white}
.row{grid-template-columns:repeat(6,minmax(0,1fr));border-radius:12px 12px 0 0;gap:8px;padding:0 10px 10px;margin-top:14px}
.row:first-child,.row>div:has(>.empty){display:none}
.row>div,.row>div:nth-child(2){padding:0;border:none;background:transparent;align-content:start;gap:8px}
.row>div:first-child{position:static;grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;background:#f7faff;border-bottom:1px solid #e0e7f0;margin:0 -10px 2px;padding:10px 14px;border-radius:12px 12px 0 0}
.row>div:first-child>b{font-size:18px;gap:14px}.row>div:first-child>b span{font-size:13px;color:#456687}
.money{align-items:center;font-size:14px;gap:16px}.money b{font-size:16px}
.row>div:has(>[data-target]:nth-child(2)){display:contents}
.store{grid-template-columns:1fr;border-radius:0 0 12px 12px;border-top:1px dashed #cad7e7;background:#f6f9fc;padding:8px 10px 10px;font-size:14px;gap:7px}
.store>div:first-child{position:static;background:none;border:0;padding:0 3px}
.store>div:last-child{grid-column:1;grid-template-columns:repeat(6,minmax(0,1fr));align-items:start;gap:8px;border:0;padding:0}
.store:has(>.no-stock){display:flex;align-items:center;padding:8px 10px;color:#728196}.store .no-stock{display:block!important}
.row .film,.store .film,article .film{display:flex;align-items:center;border-radius:8px;border:1px solid #dce4ee;gap:8px;padding:7px;min-height:118px;color:#172f49}
.film img,.store .film img,.film .no{width:60px;height:102px;border-radius:6px;object-fit:cover;display:grid;place-items:center;font-size:13px;line-height:1.5}
.film.wide img{height:76px;object-fit:contain;background:#edf2f9;width:86px}
.film.wide{flex-direction:column;gap:5px}.film.wide>a,.film.wide>div{width:100%}.film.wide img{width:100%;height:92px;object-fit:contain}
.film b,.film:has(.del) b,.store .film b,.row .film b span,article .film b{display:flex;gap:4px 6px;align-items:center;flex-wrap:wrap;font-size:13px;justify-content:flex-start}
.film p{white-space:normal;font-size:14px;font-weight:650;margin:5px 0;line-height:1.35;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow-wrap:anywhere}
.film .actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.film em,.del{display:inline-block;padding:4px 6px;font-size:12px;line-height:16px;border-radius:5px}
footer{padding-top:12px;padding-bottom:max(12px,env(safe-area-inset-bottom));box-shadow:0 -6px 22px #12294722}
#count{font-size:17px}footer select,footer input{font-size:14px;padding:7px}footer small{font-size:13px}
article{margin-top:10px;gap:10px;align-items:stretch;scroll-snap-type:x proximity;padding-bottom:4px}
article .film,article .film.wide{flex:0 0 298px;flex-direction:row;scroll-snap-align:start;padding:9px;gap:11px}
article .film img,article .film .no{width:85px;height:136px}article .film.wide>a{width:132px}article .film.wide img{height:100px;width:132px}
article .film p{font-size:16px;margin:7px 0;-webkit-line-clamp:2}article .film b,article .film:has(.del) b{font-size:14px}article .film em,article .del{font-size:14px;padding:5px 9px}
@media(max-width:1170px){.row,.store>div:last-child{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:860px){.row,.store>div:last-child{grid-template-columns:repeat(3,minmax(0,1fr))}footer small{display:none}}
@media(max-width:650px){.row,.store>div:last-child{grid-template-columns:repeat(2,minmax(0,1fr))}.row .film,.store .film{padding:4px;gap:4px}.row .film img,.store .film img,.row .no{width:48px;height:86px}main .film.wide img{width:100%;height:80px}.film p{font-size:13px}#count{font-size:14px}footer select,footer input{font-size:12px;padding:5px;max-width:80px}}
@media(max-height:700px),(max-width:650px){article .film img,article .film .no{height:98px;width:62px}article .film{flex-basis:270px}article .film p{-webkit-line-clamp:2;font-size:14px}footer{padding-top:6px;padding-bottom:6px}article{margin-top:5px}}
.hour{display:flex;align-items:center;justify-content:space-between;width:100%;font-size:18px;color:#134f9c;background:#eaf3ff;border:1px dashed #91b6e4;padding:7px 9px;margin-bottom:4px}
.hour span{font-size:12px}.hour:disabled{color:#62738a;background:#f5f7fa;opacity:1;border:1px solid #e9edf2}
.row .eligible .hour, .eligible.over .hour{background:#cefae7;border-color:#128153;color:#065d46}
.row .eligible.over .hour{color:white;background:#087057}
.film.selected{outline:3px solid #2474f0;outline-offset:-3px}
.pick,#commit{background:#1863bc;color:white;border:none;padding:5px 7px;font-size:12px}
#commit{font-size:14px}#note{font-size:13px}footer>section{flex-wrap:wrap}
.addTime{background:#145ac1;color:white;border:0;font-size:14px;padding:7px 12px}
.money{flex-wrap:wrap}.custom .hour{background:#f3eeff;color:#583695;border-color:#a18ae4}
.removeTime{font-size:12px;color:#7a4354;border:none;padding:3px}
.dropHere{display:grid;place-content:center;min-height:113px;border:1px dashed #adbfd6;border-radius:8px;color:#506784;background:#f7faff;font-weight:650}
.eligible .dropHere{background:#effff9;color:#105942;border-color:#128153}
dialog{width:min(380px,94vw);border:0;border-radius:16px;color:#183657;padding:22px;box-shadow:0 15px 70px #0b1f4944}
dialog::backdrop{background:#102a4666}dialog form{display:grid;gap:14px}dialog label[hidden]{display:none}dialog label{display:grid;gap:6px;font-weight:650}
dialog input,dialog select{width:100%;font-size:17px;padding:10px}dialog small{font-size:13px;line-height:1.55}
dialog .buttons{display:flex;justify-content:flex-end;gap:8px}dialog #warning{color:#b13d20;font-size:13px}
</style>
<header><strong>게시 대기열</strong><small id="day"></small><button class="end" id="reload">새로고침</button><button id="save" disabled>시간 배치 저장</button></header>
<div class="summary"></div><div id="accounts" hidden></div><nav></nav><div id="trashlog"></div><main></main>
<footer data-target="held"><section><b id="count">보류 재고</b><select id="source"><option value="">전체 채널</option></select><select id="kind"><option value="">전체 형식</option><option>롱폼</option><option>숏폼</option></select><input placeholder="제목·번호 검색"><small>재고를 시간에 끌어 놓거나 ‘배치’ 후 시간을 누르세요.</small><span class="end" id="note" role="status"></span><button hidden id="cancel">취소</button><button hidden id="commit">시간 배치 저장</button></section><article></article></footer>
<dialog><form><strong></strong><small id="dateHint"></small><label>게시 시간<input type="time" required step="60" name="clock"></label><label>영상 형식<select name="format"><option>숏폼</option><option>롱폼</option></select></label><small id="warning" role="alert"></small><div class="buttons"><button type="button" id="dismiss">취소</button><button class="addTime">＋ 시간 추가</button></div></form></dialog>`
new ResizeObserver(()=>{document.getElementById('dash-root').style.paddingBottom=(el('footer').offsetHeight+30)+'px'}).observe(el('footer'))
const note=t=>el('#note').textContent=t
async function api(body){
 const r=await fetch('/api/board',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,token:localStorage.getItem('gb_admin_token')})})
 const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'현황판 오류');return j
}
function finances(){
 const records=window.dash.data('revenue').data||[], y=window.dash.data('ypp').data||[]
 const latest=new Map()
 for(const r of records)if(r.uc&&r.ok!==false&&(!latest.has(r.uc)||r.read_at>latest.get(r.uc).read_at))latest.set(r.uc,r)
 const data=[...latest.values()],month=data.map(r=>r.month).sort().pop(),day=data.map(r=>r.last_day).sort().pop()
 const valid=data.filter(r=>r.month===month&&Number.isFinite(r.month_total)),daily=data.filter(r=>r.last_day===day&&Number.isFinite(r.last_day_amount))
 const sum=(arr,key)=>arr.length?won(arr.reduce((n,r)=>n+r[key],0)):'미집계'
 const total=sum(valid,'month_total'),today=sum(daily,'last_day_amount')
 const accounts=q.channels.map(c=>{
  const row=y.filter(r=>r.key===c.key).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]
  const rev=data.find(r=>norm(r.channel)===norm(c.name))
  return {...c,status:row?.status||'미확인',at:row?.day,month:rev?.month===month?rev?.month_total:null,daily:rev?.last_day===day?rev?.last_day_amount:null}
 })
 el('.summary').innerHTML=`<span>${esc(month||'이번 달')} 총 예상 수익　<b>${total}</b></span><span>${esc(day||'최근 집계일')} 하루　<b>${today}</b></span><small>승인 ${accounts.filter(c=>c.status==='파트너 승인됨').length}개 · 금액 집계 ${valid.length}개</small><button class="end">계정별 수익 ▾</button>`
 el('.summary button').onclick=()=>el('#accounts').hidden=!el('#accounts').hidden
 el('#accounts').innerHTML='<table><thead><tr><th>유튜브 계정</th><th>수익화 상태</th><th>확인일</th><th>월 누적</th><th>최근 하루</th></tr></thead><tbody>'+accounts.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.status)}</td><td>${esc(c.at||'—')}</td><td>${won(c.month)}</td><td>${won(c.daily)}</td></tr>`).join('')+`</tbody><tfoot><tr><td colspan="3">집계 계정 합계</td><td>${total}</td><td>${today}</td></tr></tfoot></table>`
 return accounts
}
function film(id,z){
 const stock=q.reserve?.[id],x=q.items[id]||stock,task=q.trash?.[id],state=task?.state||z?.state||(stock?'재고':'보류'),can=!task&&!x?.locked&&(!z||['대기','미준비','배정 확인'].includes(state))
 const name=q.channels.find(c=>c.key===x?.origin)?.name||x?.origin
 const color=state==='게시 성공'?'ok':state==='대기'?'wait':state==='미준비'?'muted':'bad'
 const t=stock?x.day.slice(5).replace('-','/'):z?(z.actual||''):name+' · '+x.kind
 const info=[x?.title,z?'예정 '+z.time:x?.number,z?.actual&&'공개 '+z.actual,!x?.thumb&&'썸네일 미준비'].filter(Boolean).join(' · ')
 const keys=x?.box
 const valid=k=>typeof k==='string'&&/^[a-zA-Z0-9_=-]{8,180}$/.test(k)
 const folder=state!=='게시 성공'&&valid(keys?.dir)?'https://mybox.naver.com/main/web/my?resourceKey='+encodeURIComponent(keys.dir):''
 const video=folder&&valid(keys.file)?'https://mybox.naver.com/main/web/my/viewer?resourceKey='+encodeURIComponent(keys.dir)+'&fileResourceKey='+encodeURIComponent(keys.file):folder
 const url=/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(z?.url)?z.url:video
 const link=(url,html,desc)=>url?'<a draggable="false" target="_blank" rel="noopener noreferrer" title="'+esc(desc)+'" href="'+esc(url)+'">'+html+'</a>':html
 const thumb=`${x?.thumb?.startsWith('data:image/jpeg;base64,')?'<img draggable="false" alt="" src="'+esc(x.thumb)+'">':x?'<span class="no">썸네일<br>미준비</span>':''}`
 const title=esc(x?.title||z?.number||'비어 있음')
 const label=(video?'MYBOX · ':'YouTube · ')+info
 const icon=folder?link(folder,'<em>MY</em>','MYBOX '+esc(keys.label||'재고')+' 폴더 열기'):''
 const del=keys?.file&&!task&&!x.locked&&(!z||['대기','배정 확인'].includes(state))?'<button class="del" data-remove="'+esc(id)+'" title="MYBOX 휴지통으로 이동">삭제</button>':''
 return `<section class="film ${x?.kind==='롱폼'||z?.kind==='롱폼'?'wide':''}" draggable="${!!x&&can}" data-id="${esc(id)}" title="${esc(info)}">${link(url,thumb,label)}<div><b>${esc(t)}<span class="${color}">${esc(stock&&!task?x.kind:state)}</span>${''}</b><p>${link(url,title+(url?' ↗':''),label)}</p><div class="actions">${!z&&can?'<button class="pick" data-pick="'+esc(id)+'">배치</button>':''}${icon}${del}</div></div></section>`
}
function shelf(){
 const used=new Set(Object.values(q.slots).map(z=>z.id)),f=el('#source').value,g=el('#kind').value,s=el('input').value
 const all=Object.entries(q.items).filter(([id])=>!used.has(id))
 const rows=all.filter(([,x])=>(!f||x.origin===f)&&(!g||x.kind===g)&&(x.title+' '+x.number).includes(s))
 el('#count').textContent='보류 재고 '+rows.length+(rows.length===all.length?'':' / '+all.length)
 el('article').innerHTML=rows.map(([id])=>film(id)).join('')||'표시할 재고가 없습니다.'
}
function render(){
 el('#trashlog').textContent=Object.values(q.trash||{}).filter(v=>v.state!=='삭제 완료').map(v=>v.title+' · '+v.state).join('　')
 const list=Object.values(q.slots),counts=['','게시 성공','대기','미준비','실패','미확정','배정 확인','진행 중','예약']
 el('#day').textContent=q.day+'　'+q.channels.length+'채널 · '+list.length+'편'
 el('#commit').hidden=!moves.length;el('#save').disabled=!moves.length||busy
 el('nav').innerHTML=counts.map(f=>[f,list.filter(z=>!f||z.state===f).length]).filter(([f,n])=>n||f===filter||f==='실패').map(([f,n])=>`<button data-filter="${f}" class="${filter===f?'on':''}">${f||'전체'} ${n}</button>`).join('')+'<small class="end">MY 폴더 · 제목은 영상 열기 · 성공은 실제 시각</small>'
 el('main').innerHTML='<div class="row"><div>채널 / 월 예상 수익</div><div>롱폼 · 가로</div>'+[1,2,3,4,5].map(i=>'<div>숏폼 '+i+(i<3?' · 세로':'')+'</div>').join('')+'</div>'+finances().map(c=>{
  const ss=Object.entries(q.slots).filter(([,z])=>z.key===c.key)
  if(filter&&!ss.some(([,z])=>z.state===filter||z.custom&&moves.length))return ''
  const clock=(a,z)=>`<button class="hour" data-hour="${esc(a)}" ${['대기','미준비','배정 확인'].includes(z.state)?'':'disabled'}>${esc(z.time)} <span>${esc(z.kind)}${!z.id?' ＋':''}</span></button>`
  const cells=ss.sort(([,a],[,b])=>a.time.localeCompare(b.time)||a.kind.localeCompare(b.kind,'ko')).map(([a,z])=>
   `<div><div class="${z.custom?'custom':''}" data-target="${esc(a)}">${clock(a,z)}${z.id?film(z.id,z):'<div class="dropHere">재고를 여기에 놓기</div>'}</div>${z.custom&&!z.id&&z.state==='미준비'?'<button class="removeTime" data-minus="'+esc(a)+'">− 시간 삭제</button>':''}</div>`).join('')
  const reserve=Object.entries(q.reserve||{}).filter(([,x])=>x.origin===c.key)
  reserve.sort(([,a],[,b])=>a.day.localeCompare(b.day)||a.title.localeCompare(b.title,'ko')||a.kind.localeCompare(b.kind,'ko'))
  const stockRow=`<div class="store"><div>재고　${reserve.length}편</div><div class="${reserve.length?'':'no-stock'}">${reserve.map(([id])=>film(id)).join('')||'없음'}</div></div>`
  return `<div class="row"><div><b>${esc(c.name)}<span>오늘 게시　${ss.filter(([,z])=>z.state==='게시 성공').length}/${ss.length}</span></b><div class="money"><span class="${c.status==='파트너 승인됨'?'yes':'muted'}">${c.pc}번 · ${esc(c.status.replace('파트너 승인됨','수익화 승인'))}</span><b>${won(c.month)}</b><button class="addTime" data-plus="${esc(c.key)}">＋ 시간 추가</button></div></div>${cells}</div>${stockRow}`
 }).join('')
 shelf()
}
const modal=el('dialog'),form=el('dialog form')
el('#dismiss').onclick=()=>modal.close()
function editTime(op){
 if(busy||moves.length>=100)throw Error('먼저 저장해 주세요.')
 const id=moveVideo.timeSlot(q,...op)
 moves.push(op);version++;render()
 if(drag)choose(drag)
 else note(op[3]+(op[0]==='@add'?' 시간 추가 · 재고 배치 후 저장':' 시간 삭제 · 저장 필요'))
 return id
}
root.addEventListener('click',e=>{
 const {plus,minus}=e.target.dataset
 if(busy)return
 if(minus){
  const z=q.slots[minus]
  try{editTime(['@remove',z.key,z.kind,z.time])}catch(err){note(err.message)}
 }
 if(!plus)return
 version++
 const pair=plus==='life_geureochi'
 form.dataset.key=plus
 el('dialog strong').textContent=q.channels.find(c=>c.key===plus).name+' · 시간 추가'
 el('#dateHint').textContent=q.day+' 오늘만 · 한국 시간'+(pair?' · 가로와 세로가 함께 추가됩니다.':'')+' 게시 간격과 보류 조건은 유지됩니다.'
 form.elements.format.disabled=pair
 form.elements.format.parentElement.hidden=pair
 form.elements.format.value=(q.items[drag]||q.reserve?.[drag])?.kind||'숏폼'
 form.elements.clock.value=''
 el('#warning').textContent=''
 modal.showModal();form.elements.clock.focus()
})
form.onsubmit=e=>{
 e.preventDefault()
 const time=form.elements.clock.value
 const now=new Date(Date.now()+32400000).toISOString()
 if(q.day!==now.slice(0,10)||time<=now.slice(11,16)){el('#warning').textContent='오늘 현재 시각 이후로 선택해 주세요.';return}
 try{
  const id=editTime(['@add',form.dataset.key,form.elements.format.value,time])
  modal.close()
  root.querySelector('[data-hour="'+CSS.escape(id)+'"]').scrollIntoView({block:'center'})
 }catch(err){el('#warning').textContent=err.message}
}
async function load(force=false){
 if(modal.open)return
 if(busy||drag||!localStorage.getItem('gb_admin_token')||!document.querySelector('#login').hidden)return
 if(moves.length&&(!force||!confirm('저장하지 않은 배치를 취소할까요?')))return
 const v=++version
 try{
  const j=await api({action:'get',names:['queue']})
  if(v!==version||drag||!force&&moves.length)return
  q=j.data.queue;if(!q)throw Error('오늘 편성을 기다리는 중입니다.')
  moves=[];last=Date.now()
  if(el('#source').options.length===1)for(const c of q.channels)el('#source').add(new Option(c.name,c.key))
  render();note('')
 }catch(e){note(e.message)}
}
root.addEventListener('click',async e=>{
 const id=e.target.dataset.remove
 if(!id||busy||drag)return
 if(moves.length){note('순서를 먼저 저장해 주세요.');return}
 const x=q.items[id]||q.reserve?.[id]
 if(!x?.box?.file||!confirm('〈'+x.title+'〉을 재고에서 삭제할까요?\nMYBOX '+x.box.label+'의 영상과 연결된 썸네일이 있으면 함께 휴지통으로 옮깁니다.\n다음 현황판 동기화 때 처리됩니다.'))return
 busy=true;version++
 try{
  const j=await api({action:'queue_trash',rev:q.rev,id,file:x.box.file})
  q.rev=j.rev;q.trash??={};q.trash[id]={title:x.title,state:'삭제 대기'}
  const slot=Object.values(q.slots).find(v=>v.id===id);if(slot)slot.state='삭제 대기'
  render();note('삭제 요청 저장 완료')
 }catch(err){note(err.message)}finally{busy=false}
})
el('nav').onclick=e=>{if(e.target.dataset.filter!==undefined){filter=e.target.dataset.filter;render();if(drag)choose(drag)}}
el('#reload').onclick=()=>load(true)
el('#commit').onclick=el('#save').onclick=async()=>{
 if(busy||!moves.length)return;reset()
 busy=true;version++;el('#save').disabled=true
 try{const j=await api({action:'queue_save',rev:q.rev,moves});q.rev=j.rev;moves=[];el('#commit').hidden=true;note('시간 배치 저장 완료')}catch(e){note(e.message)}finally{busy=false;el('#save').disabled=!moves.length}
}
for(const n of root.querySelectorAll('footer select,footer input'))n.oninput=shelf
const clear=()=>root.querySelectorAll('.over').forEach(e=>e.classList.remove('over'))
function reset(){
 drag='';clear();el('#cancel').hidden=true
 root.querySelectorAll('.eligible,.selected').forEach(n=>n.classList.remove('eligible','selected'))
}
function choose(id){
 reset();drag=id;version++
 let count=0
 for(const n of root.querySelectorAll('[data-target]')){
  try{moveVideo(q,id,n.dataset.target,true);n.classList.add('eligible');count++}catch{}
 }
 if(!count){reset();note('현재 화면에 배치 가능한 시간이 없습니다.');return}
 el('#cancel').hidden=false
 root.querySelector('.film[data-id="'+CSS.escape(id)+'"]')?.classList.add('selected')
 note('〈'+(q.items[id]||q.reserve[id]).title+'〉 초록색 칸 선택 · 기존 영상은 교환 또는 보류')
}
function place(t){
 if(!drag||!t)return
 const id=drag;reset()
 try{
  moveVideo(q,id,t);moves.push([id,t]);version++;render()
  note((q.slots[t]?.time||'보류')+' · 변경 '+moves.length+'건 · 저장 필요')
 }catch(err){note(err.message)}
}
el('#cancel').onclick=()=>{reset();note('')}
root.addEventListener('click',e=>{
 if(busy)return
 const id=e.target.dataset.pick,t=e.target.closest('[data-hour]')?.dataset.hour
 if(id)choose(id)
 else if(t&&drag)place(t)
 else if(t)note('재고의 배치 버튼을 누른 후 시간을 선택하세요.')
})
root.addEventListener('dragstart',e=>{
 const card=e.target.closest('.film[draggable="true"]')
 if(busy||!card)return e.preventDefault()
 choose(card.dataset.id)
 if(!drag)return e.preventDefault()
 e.dataTransfer.setData('text/plain',drag)
})
root.addEventListener('dragover',e=>{
 const t=e.target.closest('[data-target]')
 if(drag){clear();if(t?.classList.contains('eligible')){e.preventDefault();t.classList.add('over')}}
})
root.addEventListener('dragend',()=>{if(drag){reset();note('')}})
root.addEventListener('drop',e=>{
 const t=e.target.closest('[data-target]')
 if(!drag||!t)return
 e.preventDefault();place(t.dataset.target)
})
window.dash.onData(()=>{if(!last)load();else if(q&&!drag&&!moves.length)render()})
document.querySelector('#site-reload').addEventListener('click',()=>load(true))
setInterval(()=>{if(!document.hidden)load()},60000);load()
})()
