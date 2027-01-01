(()=>{
const host=document.querySelector('#publish-grid'),root=host.attachShadow({mode:'open'})
const el=x=>root.querySelector(x),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),won=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ko-KR')+'원':'미집계',norm=t=>String(t).replace(/\s/g,'')
let days=[],dragDay=-1,q,moves=[],drag='',filter='',busy=false,last=0,version=0
const channelGroup=window.channelScope
const managed=c=>channelGroup.managed(c.key)&&c.managed!==false
const labels=['오늘','내일','모레']
function hourLabel(day,z,d){
 if(!z.id||z.state!=='대기'||!channelGroup.managed(z.key))return esc(z.time)
 const slot=channelGroup.slotTime(day.day,z,day.day,day),gate=channelGroup.gate(day,z.key,z.kind)
 const note=slot.check?'추세를 다시 확인할 시각':slot.estimated?'추세에 따라 변경':'기준 시각 · 변경 가능'
 const hint=d===0?[gate.reason,gate.info].filter(Boolean).join(' · '):'앞선 영상의 추세에 따라 공개 시각이 바뀝니다.'
 return '<span class="slotClock">'+esc(slot.label)+'</span><b class="trendwait" title="'+esc(hint)+'">'+esc(note)+'</b>'
}
function laneSummary(day,key){
 return ['롱폼','숏폼'].filter(kind=>day.trend28?.[key+':'+kind]).map(kind=>{
  const gate=channelGroup.gate(day,key,kind)
  return '<div class="trendDecision" data-mode="'+gate.state+'"><b>'+kind+' · '+esc(gate.label)+'</b><span>'+esc(gate.reason)+'</span><small>'+esc(gate.info)+'</small></div>'
 }).join('')
}
const mark=(d,op)=>{moves.push({d,op});version++}
root.innerHTML=`<style>
:host{display:block;margin:12px 0 28px;color:#1a304a;font:13px -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.3px}
*{box-sizing:border-box}header,nav,footer section,article,.film,.summary{display:flex;align-items:center;gap:8px}
header{background:#132941;color:white;padding:10px 14px;border-radius:12px 12px 0 0;flex-wrap:wrap}strong{font-size:18px}small{font-size:11px;color:#60728a}header small{color:#bfd0e3}button,input,select{font:inherit;border:1px solid #dce3ed;border-radius:6px;background:white;padding:5px 9px;color:inherit}button{cursor:pointer;font-weight:650}button:disabled{opacity:.58;cursor:default}header button{color:#172a42}#save{background:#3279f7;color:white;border-color:#3279f7}.end{margin-left:auto}
nav,.summary{background:white;padding:8px 12px;flex-wrap:wrap}nav button{border:0;background:#eff3f9}.on{color:white;background:#244974}#note{color:#ac400b}.summary{border-bottom:1px solid #e4eaf3;gap:16px}.summary b{color:#12674b;font-size:17px}
main{overflow:auto;border:1px solid #dce3ed;background:white;border-radius:0 0 10px 10px}
.row{display:grid;grid-template-columns:183px minmax(168px,1.15fr) repeat(5,minmax(145px,1fr));min-width:1080px;border-top:1px solid #e6ebf1}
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
@media(max-width:680px){.store{grid-template-columns:135px 170px repeat(5,148px)}}
main{overflow:visible;border:0;background:#edf2f8;padding:1px 0}
.row,.store{min-width:0;border:1px solid #cfdae9;background:white}
.row{grid-template-columns:repeat(6,minmax(0,1fr));border-radius:12px 12px 0 0;gap:8px;padding:0 10px 10px;margin-top:14px}
.row>div:has(>.empty){display:none}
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
.hour span{font-size:12px}.hour:has(.trendwait){flex-wrap:wrap;gap:2px}.hour .slotClock{font-size:14px}.hour .trendwait{order:1;width:100%;font-size:12px;color:#79500d;text-align:left}.hour:disabled{color:#62738a;background:#f5f7fa;opacity:1;border:1px solid #e9edf2}
main .row>div.trendDecision{display:flex;grid-column:1/-1;flex-wrap:wrap;align-items:baseline;gap:3px 10px;padding:4px 10px;border-left:3px solid #bf8127;border-radius:3px;background:#fff8e9;line-height:1.5;font-size:13px;word-break:keep-all}
main .row>div.trendDecision[data-mode=open]{background:#eaf7f1;border-color:#148465}
main .row>div.trendDecision[data-mode=unknown]{background:#f2f5fa;border-color:#94a3b8}
.trendDecision small{margin-left:auto;font-size:12px}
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
main .row>div.daybar{grid-column:1/-1;display:flex;align-items:center;background:#f0f6ff;color:#224d7c;border-radius:7px;padding:5px 9px;flex-wrap:wrap;font-weight:700}
main .row.todayOnly{border-radius:12px;border-bottom:1px solid #cfdae9;margin-bottom:14px}
main .row>.futureToggle{grid-column:1/-1;display:flex;align-items:center;gap:12px;min-height:34px;padding:5px 0;border:0;background:transparent;color:#315a86;font-size:13px;line-height:1.4;white-space:nowrap}
.futureToggle::before,.futureToggle::after{content:"";flex:1;height:1px;background:#dce6f2}
.futureToggle span{display:inline-flex;align-items:center;gap:8px}
.futureToggle span::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.futureToggle[aria-expanded=true] span::after{transform:translateY(2px) rotate(225deg)}
main .row>.futureToggle:hover{background:#f2f7ff;color:#164fa2}
main .row>.futureToggle:focus-visible{outline:2px solid #3279f7;outline-offset:1px}
@media(pointer:coarse){main .row>.futureToggle{min-height:44px}}
main .newSlot{width:100%;min-height:66px;align-self:stretch;border:1px dashed #9ab3ce;background:#f6faff;color:#44658b;font-size:13px;white-space:normal}
main .newSlot.eligible{background:#e2f8eb;border-color:#269864;color:#10683f}
main .newSlot.over{background:#b5f1cf;outline:3px solid #119465}
main .row>div.unplaced{grid-column:1/-1;background:#fff7e5;border-radius:8px;padding:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:#865419}
main .unplaced .film{width:185px}
main .daybar .addTime{margin-left:auto;font-size:13px;padding:5px 9px}
.daybar small{font-size:13px}.hour:not(:disabled):hover{border-color:#3465c4;background:#dbedff}
#batchOpen{background:#e1f3ff;color:#103c68}
#batch{width:min(470px,94vw)}#batch fieldset{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border:1px solid #cedaea;border-radius:10px;padding:12px}
#batch fieldset label{flex:1;min-width:100px}#batch label.check{display:flex;align-items:center;flex:0 0 100%}
#batch input[type=checkbox]{width:18px;height:18px}#result{white-space:pre-line;max-height:150px;overflow:auto;background:#f0f6fe;padding:10px;border-radius:7px;color:#163e68}
main .store.later{display:flex;align-items:center;gap:14px;padding:8px 12px}
main .later>div:first-child{flex:none;font-size:13px;color:#224d7c;white-space:nowrap}
main .later>div:last-child{display:flex;overflow-x:auto;min-width:0;flex-wrap:nowrap;gap:8px;align-items:center;color:#687e95;font-size:13px}
main .later .film,main .later .film.wide{flex:none;flex-direction:row;min-height:0;max-width:none;padding:4px 8px}
main .later .film img,main .later .film.wide img,main .later .film .no{width:32px;height:36px;font-size:9px}
main .later .film>div,main .later .film.wide>div{display:flex;gap:8px;width:auto;align-items:center}
main .later .film.wide>a{width:auto}main .later .film p{display:block;white-space:nowrap;max-width:200px;margin:0;text-overflow:ellipsis;font-size:13px}
main .later .film .actions,main .later .film b{flex-wrap:nowrap;white-space:nowrap}
main .row>div.channelHead:first-child{width:calc((100% + 20px)/3);min-width:min(100%,345px);border-radius:10px 5px 10px 0;background:var(--wash);color:var(--ink);border:0;border-left:5px solid var(--accent);padding:9px 12px;gap:5px;margin-right:0}
.channelHead .money{gap:8px;font-size:12px}.channelHead .money b{font-size:14px}.channelHead .money span{color:inherit}
.channelHead>b{letter-spacing:-.6px}.channelHead .toKite{margin-left:auto;font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;opacity:.85}.channelHead .toKite:hover{opacity:1;background:rgba(255,255,255,.5)}
#expandHeld{background:#e8f1ff;color:#124f9e;border-color:#b3cff5}
footer.expanded{box-shadow:0 -12px 36px #14223d33;border-top:3px solid #3262a0;max-height:88dvh;overflow:auto}
footer.expanded>section small{display:none}
#multiBar:not([hidden]){display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-top:9px}
#multiBar label{display:flex;align-items:center;gap:6px;font-weight:650}
footer input[type=checkbox]{width:20px;height:20px;accent-color:#185dba;cursor:pointer;flex:none;margin:0}
#onlyChecked[aria-pressed=true]{background:#deecff;color:#164886}
.danger{background:#b92730;color:#fff;border:0;padding:8px 13px}
.expanded article{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:9px;max-height:59dvh;overscroll-behavior:contain;align-content:start;scroll-snap-type:none;padding:3px}
.heldCard{position:relative;min-width:0}
.heldCard .tick{position:absolute;top:8px;left:8px;z-index:2;box-shadow:0 0 0 2px white;border-radius:4px}
.heldCard:has(:checked) .film{background:#ebf3ff;border-color:#2469c5;box-shadow:0 0 0 1px #2469c5}
.heldCard .film,.heldCard .film.wide{height:100%;padding:7px 6px 7px 34px;gap:7px;min-height:114px;flex-wrap:nowrap}
.heldCard .film img,.heldCard .film .no,.heldCard .film.wide img,.heldCard .film.wide>a{width:64px;height:100px;object-fit:contain;background:#eef3f9}
.heldCard .film.wide>a{flex:none}
.heldCard .film b,.heldCard .film:has(.del) b{font-size:12px}
.heldCard .film p{font-size:14px;margin:4px 0;-webkit-line-clamp:3}
.heldCard .del{display:none}.heldCard .film em{padding:3px 5px;font-size:12px}
#reviewHeld{width:min(540px,94vw)}#reviewHeld ol{max-height:40vh;overflow:auto;background:#f3f6fa;padding:12px 16px 12px 38px;line-height:1.8}
#reviewHeld [role=alert]{color:#a12d1f;margin:8px 0}
@media(max-width:620px){
 .expanded article{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-height:52dvh}
 .heldCard .film,.heldCard .film.wide{flex-direction:column;align-items:stretch;padding:6px}
 .heldCard .film img,.heldCard .film .no,.heldCard .film.wide img,.heldCard .film.wide>a{width:100%;height:94px}
 .heldCard .film p{font-size:13px}#multiBar{font-size:12px}
}
main{container-type:inline-size}
@container (min-width:1060px){.row{grid-template-columns:repeat(6,minmax(0,1fr))}}
@container (min-width:890px) and (max-width:1059px){.row{grid-template-columns:repeat(5,minmax(0,1fr))}}
@container (min-width:700px) and (max-width:889px){.row{grid-template-columns:repeat(4,minmax(0,1fr))}}
@container (min-width:505px) and (max-width:699px){.row{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container (max-width:504px){.row{grid-template-columns:repeat(2,minmax(0,1fr))}}
footer,footer.expanded{position:fixed;inset:0 0 0 auto;height:100dvh;max-height:none;width:var(--held-width);padding:14px 12px max(10px,env(safe-area-inset-bottom));background:#f5f8fc;border:0;border-left:1px solid #c9d6e6;box-shadow:-5px 0 18px #132b4910;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain}
footer>section{gap:7px;flex:none}
footer>section small{display:none}
footer #count{color:#173a62;font-weight:800;flex:1;white-space:nowrap;font-size:16px}
#expandHeld{font-size:12px;padding:6px}
footer #source,footer #kind,footer input[type=search]{min-width:0;max-width:none;border-color:#cbd9e8;padding:8px;background:white;font-size:13px}
footer #source{flex:1 1 52%}footer #kind{flex:1 1 30%}footer input[type=search]{flex:1 1 100%}
footer article,footer.expanded article{margin:12px 0 0;overflow-y:auto;overflow-x:hidden;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;scroll-snap-type:none;gap:8px;min-height:100px;max-height:none;overscroll-behavior:contain;flex:1;padding:2px}
footer.expanded article{grid-template-columns:repeat(2,minmax(0,1fr))}
footer:not(.expanded) article .film{min-width:0;flex-wrap:nowrap;gap:9px;padding:8px;min-height:116px}
footer:not(.expanded) article .film img,footer:not(.expanded) article .film .no{width:72px;height:110px}
footer:not(.expanded) article .film.wide>a,footer:not(.expanded) article .film.wide img{width:100px;flex:none;object-fit:contain}
footer:not(.expanded) article .film>div{min-width:0}
footer:not(.expanded) article .film p{font-size:15px}
footer:not(.expanded) article .film b{font-size:13px}
#drawer,#shut{display:none}
#notice{position:sticky;top:4px;z-index:12;display:flex;align-items:center;gap:6px;background:#fff8ea;box-shadow:0 2px 8px #25385515;padding:7px 10px;border-radius:8px}
#notice:has(#note:empty):has(#cancel[hidden]):has(#commit[hidden]){display:none}
#notice #note{margin:0 auto 0 0;overflow-wrap:anywhere}
#notice button{flex:none}
@media(max-width:940px){
 footer,footer.expanded{width:min(96vw,550px);box-shadow:-6px 0 30px #152d4940}
 footer:not(.opened){display:none}
 #drawer{display:block;position:fixed;right:0;top:43%;z-index:85;writing-mode:vertical-rl;background:#173e69;color:white;padding:12px 6px;border:0;border-radius:9px 0 0 9px}
 #shut{display:block;padding:6px 8px}
 #notice{flex-wrap:wrap}
}
@media(max-width:400px){footer #count{font-size:14px}#expandHeld{font-size:11px}}
footer #groupMode,footer #dateSort{min-width:0;max-width:none;flex:1 1 42%;font-size:13px;background:#fff;padding:7px}
footer article,footer.expanded article{grid-template-columns:minmax(0,1fr)}
.shelfGroup{min-width:0;border-radius:9px;border:1px solid #d4e0ee;background:white}
.shelfGroup summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;padding:10px;gap:6px;background:#edf4fc;border-radius:8px;color:#1e426c}
.shelfGroup summary::-webkit-details-marker{display:none}
.shelfGroup summary b{display:block;font-size:15px;overflow-wrap:anywhere}
.shelfGroup summary small{display:block;font-size:12px;margin-top:4px;color:#4f6988}
.shelfGroup summary:after{content:'＋';font-weight:800;font-size:16px}
.shelfGroup[open] summary:after{content:'−'}
.shelfGroup summary time{margin-left:auto;font-size:12px;white-space:nowrap}
.shelfGrid{display:grid;min-width:0;gap:7px;padding:5px;grid-template-columns:minmax(0,1fr)}
.expanded .shelfGrid{grid-template-columns:repeat(2,minmax(0,1fr))}
footer .film .archiveInfo{display:block;color:#436789;font-size:12px;line-height:1.35;margin:3px 0;overflow-wrap:anywhere}
footer .shelfGroup .film b{font-size:12px}
footer .shelfGroup .film .actions{gap:4px}
footer .shelfGroup .film .actions button,footer .shelfGroup .film .actions em{padding:4px 6px;font-size:12px}
footer .shelfGroup .film p{font-size:14px}
.shelfGroup.single summary{background:#e1f4ec;color:#13604b}
#groupTools{display:flex;align-items:center;width:100%;gap:5px;font-size:12px;color:#58708b}
#groupTools span{margin-right:auto}#groupTools button{font-size:12px;padding:4px 6px}
[data-state="게시 성공"],nav [data-filter="게시 성공"]{--inkStatus:#09613c;--solidStatus:#08764a;--tintStatus:#dcf7e9;--edgeStatus:#7ccd9f;--cardStatus:#f0fcf5}
[data-state="실패"],nav [data-filter="실패"]{--inkStatus:#a11221;--solidStatus:#bc2031;--tintStatus:#ffe3e5;--edgeStatus:#f598a1;--cardStatus:#fff3f3}
main .row :is([data-state="게시 성공"],[data-state="실패"]) .hour,
nav :is([data-filter="게시 성공"],[data-filter="실패"]){color:var(--inkStatus);background:var(--tintStatus);border:1px solid var(--edgeStatus)}
main .row :is([data-state="게시 성공"],[data-state="실패"]) :is(.film,.dropHere){background:var(--cardStatus);border:1px solid var(--edgeStatus)}
main .row :is([data-state="게시 성공"],[data-state="실패"]) .film b span,
nav :is([data-filter="게시 성공"],[data-filter="실패"]).on{background:var(--solidStatus);color:white;border-color:var(--solidStatus)}
.row .film b span:is(.ok,.bad,.check){border-radius:5px;padding:3px 6px;font-weight:750}
.row .film b span.check,nav [data-filter="미확정"]:not(.on){color:#8a5000;background:#fff0ce}
button.setTrash{color:#a12531;border:1px solid #e9bcc2;background:white;font-size:11px;padding:4px;white-space:nowrap;flex:none}
.shelfGroup summary{gap:5px;padding:9px 7px}
#history{width:min(720px,96vw)}
#history header{gap:8px;padding:9px}
#historyList{max-height:60dvh;overflow:auto}
#historyList section{display:grid;gap:4px;border-bottom:1px solid #dce3ef;padding:12px 2px}
#historyList b{overflow-wrap:anywhere}
#historyList small{font-size:13px}
#historyList .done{color:#09613c}
#historyList .pending{color:#8a5000}
#historyList .error{color:#a11221}
#historyFilter{width:auto;font-size:14px;margin:10px 0}
#reviewHeld strong{line-height:1.5}
#groupTools{flex-wrap:wrap;justify-content:space-between}#groupTools #trashAll{background:#fff2f2;font-weight:700}#groupTools button{white-space:nowrap}
.shelfGroup summary[draggable=true]{cursor:grab}
#bin{position:sticky;bottom:0;z-index:5;flex:none;margin-top:10px;display:flex;align-items:center;justify-content:center;gap:10px;min-height:66px;border:2px dashed #df9b9f;color:#982d38;background:#fff5f5;border-radius:12px;padding:8px;cursor:pointer}
#bin b{display:block;font-size:16px}#bin small{display:block;font-size:12px;margin-top:3px}
#bin.ready{background:#ffe4e4;border-color:#c6323e}
#bin.hot{background:#ae2032;color:white;border-color:#8f1f31;border-style:solid}
@media(max-width:940px){footer:not(.opened):has(#bin.ready){display:block;inset:auto 8px 8px auto;height:auto;padding:0;border:0;width:min(300px,90vw)}footer:not(.opened):has(#bin.ready)>:not(#bin){display:none}#bin.ready{margin:0}}


.summary{gap:12px}.revDays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;flex:1;min-width:0}
.revDay{padding:7px 10px;border-radius:9px;background:#f2f8f6;border:1px solid #daeae4;font-variant-numeric:tabular-nums}
.revDay .stamp{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;gap:3px}
.revDay em{font:inherit;font-size:11px;color:#116044}.revDay.forecast{background:#fff8ed;border-color:#f4e2c1}
.revDay.forecast em,.revDay.forecast b{color:#915000}
.revDay.missing{background:#f6f8fb;border-color:#e7ebf1}.revDay.missing em,.revDay.missing b{color:#586a83}
.revDay b,.revDay small,#accounts small{display:block;white-space:nowrap}
.revDay b{line-height:1.45}.revDay small,#accounts small{font-weight:500;color:#526680}
#accounts{overflow:auto;max-width:100%}#accounts table{min-width:1230px;font-variant-numeric:tabular-nums}
#accounts td:nth-last-child(-n+9),#accounts th:nth-last-child(-n+9){text-align:right;white-space:nowrap}

:host{display:block;font:14px/1.4 var(--font-anthropic-sans);color:var(--color-fg);font-variant-numeric:tabular-nums;letter-spacing:-.02em;container:queue / inline-size}
:host([hidden]){display:none!important}
button,input,select,.shelfGroup{border-radius:8px;border-color:var(--rule)}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #749cff;outline-offset:2px}
button:not(:disabled):hover{filter:brightness(.96)}
header{background:transparent;color:var(--color-fg);padding:0 0 14px}
header strong{font-size:22px;letter-spacing:-.045em}header small{font-size:13px;color:#5c6e88}
header button,header select,.summary button{padding:8px 12px;font-size:13px}
#save,#commit,.addTime,.pick{background:var(--blue);border-color:var(--blue)}#batchOpen,#expandHeld{background:#eef3ff;color:#224fb8;border-color:#d9e4fe}
.summary{border:1px solid var(--rule);border-radius:14px;padding:14px 16px;gap:14px;font-size:14px}
.revMonths{display:flex;gap:14px;white-space:nowrap}
.revMonths span+span{padding-left:14px;border-left:1px solid var(--rule)}
.revMonths b{display:block;font-size:21px}.summary>small{line-height:1.55;font-size:12px}
.revDay{padding:7px 11px;border:0}.revDay .stamp{align-items:center}
nav{padding:14px 0 0;background:none;gap:6px}
nav button{background:#fff;border:1px solid var(--rule);font-size:13px;padding:7px 12px}
nav button.on{background:var(--blue);border-color:var(--blue)}nav small{font-size:12px}nav [data-filter="보류"]{color:#8f530e;background:#fff3dd}nav [data-filter="보류"].on{color:white;background:#945312}
main{background:none}main .row,main .row.todayOnly{border-color:var(--rule)}
main .row>div.channelHead:first-child{border-radius:12px 0 12px 0;padding:10px 13px;min-width:min(100%,372px);gap:6px}
.channelHead .money{gap:7px}.channelHead .money span{font-size:12px}
.channelHead .toKite{font-size:12px;padding:3px 7px}
main .row>div.daybar{color:#394e6d;background:#f1f4f9;padding:5px 8px 5px 12px}main .row>div.daybar>b{font-size:14px}
.hour{font-size:16px}.hour:not(:disabled){border-style:solid;border-color:#dbe5fe;background:#eff5ff;color:#2354c6}.custom .hour:not(:disabled){border-color:#dfdcff;background:#f4f1ff;color:#5941bb}
main .row .film{border-color:var(--rule)}.row .film b span{font-size:12px}.film p{font-weight:650}
main .row>div.unplaced{background:#fff8ed}.row .unplaced .film{max-width:100%;min-width:0}
main .newSlot:not(.over,.eligible),.dropHere:not(.eligible){background:#f8fafd;border-color:#cdd7e7;color:#62748e}
#notice{top:78px}.row{scroll-margin-top:90px}
footer,footer.expanded{background:white;border-left:1px solid var(--rule);box-shadow:none}
footer #count{font-size:17px;color:var(--color-fg)}
footer #groupMode,footer #dateSort,footer #source,footer #kind,footer input[type=search]{border-color:var(--rule);padding:9px}
footer .shelfGroup{border-radius:10px}#bin{background:#fff8f8;border-color:#e4b1b9}
@container queue (max-width:1600px){
 .revDays{order:4;flex-basis:100%}
}
@container queue (max-width:1060px){
 .revDays{gap:5px}.revDay{padding:7px}
 .revDay small{white-space:normal;overflow-wrap:anywhere}
}
@container queue (min-width:571px) and (max-width:880px){
 .revDays{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@container queue (max-width:570px){
 .revDays{grid-template-columns:1fr;gap:4px}
 .revDay{display:grid;grid-template-columns:96px minmax(0,1fr) 128px;align-items:center;gap:8px;padding:5px 10px}
 .revDay b,.revDay small{text-align:right}
}
@container queue (max-width:960px){
 .summary{gap:8px;padding:11px}
 nav .end{display:none}.revDay b{font-size:15px}
}
@container queue (max-width:800px){#notice{top:94px}header small{flex:1}header strong{font-size:20px}header{gap:6px}header button,header select{padding:7px;font-size:13px}header #day{flex-basis:60%}header .end{margin-left:0}}
@container queue (max-width:570px){
 .summary>small{display:none}.revMonths,.summary button{font-size:12px}.revMonths b{font-size:17px}
 .revMonths{gap:8px}.revMonths span+span{padding-left:8px}.summary button{padding:7px}
 .revDay{grid-template-columns:90px minmax(0,1fr) 105px;gap:4px;padding:6px}.revDay b{font-size:13px}.revDay small{font-size:11px}
}
@container queue (max-width:350px){
 .revDay{grid-template-columns:96px 1fr}.revDay small{grid-column:2}
 #day{font-size:12px}#reload{display:none}header select,header button{padding:7px 6px;font-size:12px}header select{max-width:32%}
 nav button{padding:6px 9px;font-size:12px}main .row{gap:6px}
 .row .film:not(.wide) img,.row .film .no{width:42px;height:76px}.row .film p{font-size:13px;word-break:break-all}.row .film{min-height:90px}.row .film .actions{gap:2px}
 .row .film b,.row .film b span{font-size:11px}.hour{font-size:14px;padding:5px}.hour span,.daybar small{font-size:11px}main .daybar .addTime{font-size:11px}
 #drawer{top:auto;bottom:14px;right:12px;writing-mode:horizontal-tb;padding:11px 16px;border-radius:24px;box-shadow:0 4px 14px #16305936}
}
/* Archive rows contain no drop targets, action buttons, or editable slots. */
:host([data-archive])>:not(style):not(#inactive-view),:host(:not([data-archive]))>#inactive-view{display:none!important}
#inactive-view{color:#182841}
#inactive-view h2{margin:0 0 14px;font-size:22px;line-height:1.4;display:flex;align-items:center;gap:12px}
#inactive-view h2 small{font-weight:500;font-size:13px}
#inactive-view .saved{background:#fff;border:1px solid var(--rule);overflow:clip;border-radius:14px}
#inactive-view .record{display:grid;grid-template-columns:minmax(178px,21%) minmax(0,1fr) minmax(0,1fr);align-items:start;font-size:14px;line-height:1.55}
#inactive-view .record+.record{border-top:1px solid var(--rule)}
#inactive-view .record>div{padding:14px 20px;min-width:0}
#inactive-view .head{color:#465977;background:#edf1f7;font-size:14px;font-weight:700}
#inactive-view .head>div{padding-block:11px}
#inactive-view .who>b{font-size:17px;letter-spacing:-.04em}
#inactive-view small{display:block;font-size:13px}
#inactive-view ul{list-style:none;margin:0;padding:0;display:grid;gap:9px;overflow-wrap:anywhere}
#inactive-view li b{font-size:13px;color:#445f84;font-weight:650;margin-right:7px;white-space:nowrap}
#inactive-view li a{color:#2362be;text-underline-offset:3px}
#inactive-view li i{display:inline-block;padding:1px 6px;font-size:12px;background:#edf2f9;color:#536681;font-weight:650;font-style:normal;border-radius:6px;margin-right:6px}
#inactive-view li i.success{background:#e3f8ed;color:#09764d}
#inactive-view h3{display:none}
@media(max-width:760px){
 #inactive-view .head{display:none}
 #inactive-view .record{grid-template-columns:1fr;padding-bottom:10px}
 #inactive-view .record>div{padding:6px 14px}
 #inactive-view .who{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#eef3fa;margin-bottom:5px}
 #inactive-view .who small{margin-left:auto}
 #inactive-view h3{display:block;font-size:13px;margin:0 0 4px;color:#526783}
 #inactive-view ul{gap:5px}
}
</style>
<section id="inactive-view" aria-label="비관리채널 보관함"></section>
<header><strong>게시 일정</strong><small id="day"></small><select class="end" id="jump" aria-label="게시 일정 채널로 이동"><option value="">채널 이동</option></select><button id="reload">새로고침</button><button id="batchOpen">전체 시간 재조정</button><button id="save" disabled>시간 배치 저장</button></header>
<div class="summary"></div><div id="accounts" hidden></div><nav></nav><div id="notice"><span class="end" id="note" role="status"></span><button hidden id="cancel">취소</button><button hidden id="commit">시간 배치 저장</button></div><main></main><button id="drawer" aria-expanded="false">보류 재고</button>
<footer data-target="held"><section><b id="count">보류 재고</b><button id="expandHeld" aria-expanded="false">▦ 모아보기 · 선택 삭제</button><button id="shut" aria-label="보류 재고 닫기">닫기</button><select id="source"><option value="">전체 관리채널</option></select><select id="kind"><option value="">전체 형식</option><option>롱폼</option><option>숏폼</option></select><select id="groupMode" aria-label="보류 재고 묶기"><option value="series">시리즈별</option><option value="date">날짜별</option></select><select id="dateSort" aria-label="MYBOX 영상 생성일 순서"><option value="desc">최신순</option><option value="asc">오래된순</option></select><input type="search" placeholder="시리즈·제목·번호 검색"><div id="groupTools"><button id="trashAll" class="setTrash">전체 삭제</button><button id="openAll">모두 펼치기</button><button id="closeAll">접기</button><button id="showHistory">삭제 리스트</button></div><small>재고를 시간에 끌어 놓거나 ‘배치’ 후 시간을 누르세요.</small></section><div id="multiBar" hidden><label><input type="checkbox" id="checkPage"> <span id="matchCount"></span></label><button id="onlyChecked" aria-pressed="false">선택만 보기</button><button id="uncheck">전체 해제</button><button class="end danger" id="bulkRemove" disabled>선택 삭제</button></div><article></article><button id="bin" type="button" title="삭제 리스트 보기"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg><span><b>휴지통</b><small>영상이나 시리즈를 여기로 끌어 놓으세요</small></span></button></footer>
<dialog><form><strong></strong><small id="dateHint"></small><label>게시 시간<input type="time" required step="60" name="clock"></label><label>영상 형식<select name="format"><option>숏폼</option><option>롱폼</option></select></label><small id="warning" role="alert"></small><div class="buttons"><button type="button" id="dismiss">취소</button><button class="addTime">＋ 시간 추가</button></div></form></dialog>
<dialog id="batch"><form><strong>전체 시간 재조정</strong><select name="range" aria-label="적용 날짜"><option value="all">오늘 · 내일 · 모레</option><option value="0">오늘</option><option value="1">내일</option><option value="2">모레</option></select>
${['숏폼','롱폼'].map((k,i)=>`<fieldset><label class="check"><input type="checkbox" name="on${i}" checked>${k}</label><label>시작 시각<input name="at${i}" type="time" value="${i?'06:00':'08:00'}"></label><label>간격 (시간)<input name="gap${i}" type="number" step="0.5" min="0.5" max="24" value="${i?12:2}"></label></fieldset>`).join('')}
<small>채널별 남은 칸을 시간순으로 재배치합니다. 트로트는 두 형식을 함께 옮기며 둘 다 선택하면 롱폼 기준입니다. 지난 시각·고정 칸은 건너뜁니다.</small><div id="result" role="status"></div><div class="buttons"><button id="closeBatch" type="button">취소</button><button class="addTime">일괄 적용</button></div></form></dialog>
<dialog id="history"><header><strong>삭제 리스트</strong><button class="end" id="closeHistory">닫기</button></header><select id="historyFilter"><option value="">전체</option><option>삭제 대기</option><option>삭제 완료</option><option>삭제 확인 필요</option></select><div id="historyList"></div></dialog>
<dialog id="reviewHeld"><strong></strong><p>아래 보류 영상과 연결된 썸네일을 MYBOX 휴지통으로 옮깁니다. 다른 채널에서 선택한 영상도 목록에 포함됩니다.</p><ol></ol><div role="alert"></div><div class="buttons"><button id="keepHeld">취소</button><button id="confirmHeld" class="danger">휴지통으로 이동</button></div></dialog>`
const smallScreen=matchMedia('(max-width:940px)')
function layoutHeld(){
 const page=document.getElementById('dash-root')
 const width=el('footer').classList.contains('expanded')?'clamp(525px,39vw,700px)':'clamp(316px,23vw,380px)'
 host.style.setProperty('--held-width',width)
 page.style.setProperty('--held-width',width)
}
function showHeld(open){
 el('footer').classList.toggle('opened',open)
 el('#drawer').setAttribute('aria-expanded',open)
}
el('#drawer').onclick=()=>showHeld(true)
el('#shut').onclick=()=>showHeld(false)
smallScreen.addEventListener('change',()=>{showHeld(false);layoutHeld()})
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.querySelector('dialog[open]'))showHeld(false)})
layoutHeld()
const note=t=>el('#note').textContent=t
async function api(body){
 if(!channelGroup.active&&body.action!=='get')throw Error('비관리채널은 읽기 전용입니다.')
 const r=await fetch('/api/board',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,token:localStorage.getItem('gb_admin_token')})})
 const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'현황판 오류');return j
}

// The board day uses Korea time. Calendar arithmetic stays independent of the browser timezone.
function incomeDates(day){
 const end=Date.parse(day+'T00:00:00Z')
 return Array.from({length:7},(_,i)=>new Date(end-(i+1)*86400000).toISOString().slice(0,10))
}
function incomeDay(rows,date){
 let value=0,old=0,known=0,settled=0,history=0
 for(const row of rows){
  const amount=row.daily?.find(d=>d.date===date)?.amount ?? (row.last_day===date?row.last_day_amount:null)
  const est=row.est_days?.find(d=>d.date===date)?.est
  if(Number.isFinite(amount)){
   value+=amount;settled++;known++
   const past=row.est_hist?.[date]
   if(Number.isFinite(past)){old+=past;history++}
  }else if(Number.isFinite(est)){value+=est;known++}
 }
 const full=known>0&&known===rows.length
 return {value:known?value:null,old:full&&history===known?old:null,
   label:!known?'미집계':!full?'일부 집계':!settled?'예상':settled===known?'확정':'일부 예상'}
}
function incomeMarkup(rows,date,card){
 const {value,old,label}=incomeDay(rows,date)
 const prev=label==='확정'?'<small>'+(old==null?'당시 예상 기록 없음':'당시 예상 '+won(old))+'</small>':''
 if(!card)return '<td>'+won(value)+(value==null?'':'<small>'+label+'</small>')+prev+'</td>'
 const cls=label==='확정'?'':value==null?'missing':'forecast'
 return '<div class="revDay '+cls+'"><div class="stamp">'+date.slice(5).replace('-','/')+'<em>'+label+'</em></div><b>'+ (value==null?'—':won(value))+'</b>'+prev+'</div>'
}
function monthAmount(row,month){
 if(row?.month===month&&Number.isFinite(row.month_total))return row.month_total
 if(row?.prev_month===month&&Number.isFinite(row.prev_month_total))return row.prev_month_total
 return Number.isFinite(row?.months?.[month])?row.months[month]:null
}
function finances(){
 const records=window.dash.data('revenue').data||[], y=window.dash.data('ypp').data||[]
 const latest=new Map()
 for(const r of records)if(r.uc&&r.ok!==false&&(!latest.has(r.uc)||r.read_at>latest.get(r.uc).read_at))latest.set(r.uc,r)
 const shown=q.channels.filter(managed)
 const data=[...latest.values()].filter(r=>shown.some(c=>norm(r.channel)===norm(c.name)))
 const dates=incomeDates(q.day)
 const month=q.day.slice(0,7)
 const previous=new Date(Date.parse(month+'-01T00:00:00Z')-86400000).toISOString().slice(0,7)
 const months=[month,previous].map(key=>{
  const amounts=data.map(r=>monthAmount(r,key)).filter(Number.isFinite)
  const sum=amounts.length?won(amounts.reduce((a,b)=>a+b,0)):'미집계'
  const partial=amounts.length>0&&amounts.length<data.length
  return {key,count:amounts.length,total:sum,partial}
 })
 const accounts=shown.map(c=>{
  const row=y.filter(r=>r.key===c.key).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0]
  const rev=data.find(r=>norm(r.channel)===norm(c.name))
  return {...c,status:row?.status||'미확인',at:row?.day,month:monthAmount(rev,month),revenue:rev}
 })
 const expanded=!el('#accounts').hidden
 const monthCards=months.map(m=>`<span>${esc(m.key)} ${m.partial?'일부 집계':'총 예상 수익'}<b>${m.total}</b></span>`).join('')
 el('.summary').innerHTML=`<div class="revMonths" title="월별 합계에는 유튜브가 아직 집계하지 않은 날짜의 일별 예상치는 포함되지 않습니다.">${monthCards}</div><div class="revDays" title="확정은 유튜브 일별 집계 기준이며 최종 정산액과 다를 수 있습니다.">${dates.map(d=>incomeMarkup(data,d,true)).join('')}</div><small>파트너 승인 기록 ${accounts.filter(c=>c.status==='파트너 승인됨').length}개 · 수익 집계 ${months[0].count}개</small><button class="end" aria-expanded="${expanded}">계정별 수익 ${expanded?'▴':'▾'}</button>`
 el('.summary button').onclick=e=>{
  const box=el('#accounts');box.hidden=!box.hidden
  e.currentTarget.setAttribute('aria-expanded',String(!box.hidden))
  e.currentTarget.textContent='계정별 수익 '+(box.hidden?'▾':'▴')
 }
 const dailyCells=rows=>dates.map(d=>incomeMarkup(rows,d,false)).join('')
 const monthHeaders=months.map(m=>`<th>${esc(m.key)} 누적</th>`).join('')
 const monthTotals=months.map(m=>`<td>${m.total}${m.partial?'<small>일부 집계</small>':''}</td>`).join('')
 el('#accounts').innerHTML='<table><thead><tr><th>유튜브 계정</th><th>파트너 승인 기록</th><th>확인일</th>'+monthHeaders+dates.map(d=>'<th>'+d.slice(5).replace('-','/')+'</th>').join('')+'</tr></thead><tbody>'+accounts.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.status)}</td><td>${esc(c.at||'—')}</td><td>${won(c.month)}</td><td>${won(monthAmount(c.revenue,previous))}</td>${dailyCells(c.revenue?[c.revenue]:[])}</tr>`).join('')+`</tbody><tfoot><tr><td colspan="3">집계 계정 합계</td>${monthTotals}${dailyCells(data)}</tr></tfoot></table>`
 return accounts
}
function film(id,z,q=days[0]){
 if(trashed(id))return z?'<div class="dropHere">시간 칸 정리 중</div>':''
 const stock=!z&&!q.items[id]&&q.reserve?.[id],x=q.items[id]||stock,task=q.trash?.[id],state=task?.state||z?.state||(stock?'재고':'보류'),can=!task&&!x?.locked&&(!z||['대기','미준비','배정 확인'].includes(state))
 const name=q.channels.find(c=>c.key===x?.origin)?.name||x?.origin
 const color=state==='게시 성공'?'ok':state==='대기'?'wait':state==='실패'?'bad':state==='미확정'||state==='배정 확인'?'check':state==='예약'||state==='진행 중'?'wait':'muted'
 const t=stock?(stock.day?.slice(5).replace('-','/')||'날짜 미정')+(x.time?' '+x.time:''):z?(z.actual||''):name+' · '+x.kind
 const info=[x?.title,z&&!z.actual?channelGroup.slotTime(q.day,z,q.day,q).label:x?.number,z?.actual&&'공개 '+z.actual,!x?.thumb&&'썸네일 미준비'].filter(Boolean).join(' · ')
 const keys=x?.box
 const valid=k=>typeof k==='string'&&/^[a-zA-Z0-9_=-]{8,180}$/.test(k)
 const folder=state!=='게시 성공'&&valid(keys?.dir)?'https://mybox.naver.com/main/web/my?resourceKey='+encodeURIComponent(keys.dir):''
 const video=folder&&valid(keys.file)?'https://mybox.naver.com/main/web/my/viewer?resourceKey='+encodeURIComponent(keys.dir)+'&fileResourceKey='+encodeURIComponent(keys.file):folder
 const url=/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(z?.url)?z.url:video
 const link=(url,html,desc)=>url?'<a draggable="false" target="_blank" rel="noopener noreferrer" title="'+esc(desc)+'" href="'+esc(url)+'">'+html+'</a>':html
 const thumb=`${x?.thumb?.startsWith('data:image/jpeg;base64,')?'<img draggable="false" alt="" src="'+esc(x.thumb)+'">':x?'<span class="no">썸네일<br>미준비</span>':''}`
 const archiveInfo=!z&&!stock?'<span class="archiveInfo">'+esc([x.added?.slice(5,16).replace('T',' ').replace('-','/')||'날짜 미확인',el('#groupMode').value==='date'?x.series:'',x.edition,x.clip?'#'+x.clip:''].filter(Boolean).join(' · '))+'</span>':''
 const title=esc(x?.title||z?.number||'비어 있음')
 const label=(video?'MYBOX · ':'YouTube · ')+info
 const icon=folder?link(folder,'<em>MY</em>','MYBOX '+esc(keys.label||'재고')+' 폴더 열기'):''
 const del=(q===days[0]||days[0].reserve?.[id]?.box?.file===keys?.file)&&keys?.file&&!task&&!x.locked&&(!z||['대기','배정 확인'].includes(state))?'<button class="del" data-remove="'+esc(id)+'" title="MYBOX 휴지통으로 이동">삭제</button>':''
 return `<section class="film ${x?.kind==='롱폼'||z?.kind==='롱폼'?'wide':''}" draggable="${!!x&&can}" data-id="${esc(id)}" ${!z&&q!==days[0]?'data-day="'+days.indexOf(q)+'"':''} title="${esc(info)}">${link(url,thumb,label)}<div><b>${esc(t)}<span class="${color}">${esc(stock&&!task?x.kind:state)}</span></b>${archiveInfo}<p>${link(url,title+(url?' ↗':''),label)}</p><div class="actions">${!z&&can?'<button class="pick" data-pick="'+esc(id)+'">배치</button>':''}${icon}${del}</div></div></section>`
}
const selected=new Map(),review=el('#reviewHeld')
let allHeld=[],shownHeld=new Set(),expanded=false,only=false,matching=[],reviewItems=[],sets=new Map()
function selectable(id,x){
 if(!channelGroup.active||!channelGroup.managed(x.origin)||x.inactive27)return false
 return /^h[a-f0-9]{24}$/.test(id)&&x.archive&&x.box?.label==='보류'&&x.box.file&&x.box.dir&&!x.locked&&!days.some(b=>b.trash?.[id])
}
function bulkState(){
 const n=selected.size,k=matching.filter(id=>selected.has(id)).length
 el('#matchCount').textContent='검색 결과 '+matching.length+'편 전체 선택'
 const all=el('#checkPage')
 all.checked=k>0&&k===matching.length;all.indeterminate=k>0&&k<matching.length;all.disabled=!matching.length
 el('#onlyChecked').setAttribute('aria-pressed',only)
 el('#onlyChecked').textContent=only?'모두 보기':'선택만 보기'
 el('#uncheck').disabled=!n
 el('#bulkRemove').disabled=!n||busy
 el('#bulkRemove').textContent='선택 삭제 ('+n+'편)'
}
function trashed(id){return !!id&&days.some(b=>b.trash?.[id])}
function shelf(){
 const used=new Set(Object.values(q.slots).map(z=>z.id)),f=el('#source').value,g=el('#kind').value,s=el('input').value
 const assigned=new Set(days.flatMap(b=>Object.values(b.slots).map(z=>z.id)))
 const all=days.flatMap((day,d)=>Object.entries(day.items).filter(([id,x])=>channelGroup.managed(x.origin)&&!x.inactive27&&!trashed(id)&&!assigned.has(id)&&(!d||!x.archive&&x.ready)&&!days.some(b=>b.transfers?.[id]&&b!==day)).map(([id,x])=>[id,x,d]))
 sets=new Map()
 allHeld=[]
 for(const [id,x] of all){
  if(!selectable(id,x))continue
  allHeld.push({id,file:x.box.file,dir:x.box.dir})
  if(!x.series||x.series==='연결 확인 필요')continue
  if(!sets.has(x.series))sets.set(x.series,[])
  sets.get(x.series).push({id,file:x.box.file,dir:x.box.dir})
 }
 el('#trashAll').disabled=!allHeld.length||busy
 el('#trashAll').title='관리채널 보류 재고 중 삭제 가능 '+allHeld.length+'편'
 const available=new Map(all.map(([id,x])=>[id,x]))
 for(const [id,v] of selected){
  const x=available.get(id)
  if(!x||!selectable(id,x)||x.box.file!==v.file||x.box.dir!==v.dir)selected.delete(id)
 }
 const rows=all.filter(([,x])=>(!f||x.origin===f)&&(!g||x.kind===g)&&norm([x.series,x.edition,x.title,x.number].join(' ')).includes(norm(s)))
 el('#count').textContent='보류 재고 '+rows.length+(rows.length===all.length?'':' / '+all.length)
 matching=rows.filter(([id,x])=>selectable(id,x)).map(([id])=>id)
 const visible=only?all.filter(([id])=>selected.has(id)):rows
 shownHeld=new Set(visible.map(([id])=>id))
 if(only)matching=visible.map(([id])=>id)
 const list=el('article'),pos=list.scrollTop
 const byDate=el('#groupMode').value==='date',dir=el('#dateSort').value==='desc'?-1:1
 const compare=([,a],[,b])=>Number(!a.added)-Number(!b.added)||dir*(a.added||'').localeCompare(b.added||'')||String(a.number).localeCompare(String(b.number))
 const groups=new Map()
 for(const row of visible.sort(compare)){
  const x=row[1],title=byDate?x.added?.slice(0,10)||'날짜 미확인':x.series||'연결 확인 필요'
  if(!groups.has(title))groups.set(title,[])
  groups.get(title).push(row)
 }
 const prev=new Map([...list.querySelectorAll('details')].map(v=>[v.dataset.group,v.open]))
 const renderCard=([id,x,d])=>{
  const card=film(id,null,days[d])
  if(!expanded)return card
  const box=selectable(id,x)?'<input class="tick" type="checkbox" aria-label="'+esc(x.title)+' 선택" data-check="'+id+'" '+(selected.has(id)?'checked':'')+'>':''
  return '<div class="heldCard">'+box+card+'</div>'
 }
 list.innerHTML=[...groups].map(([title,items],i)=>{
  const long=items.filter(([,x])=>x.kind==='롱폼').length,short=items.length-long
  const count=[long?'롱폼 '+long:'',short?'숏폼 '+short:''].filter(Boolean).join(' + ')
  const stamp=byDate?'':items[0][1].added?.slice(5,10).replace('-','/')||''
  const key=(byDate?'d':'s')+title
  const open=prev.get(key)??(only||!!s||byDate||groups.size===1)
  if(!byDate&&!['단독','연결 확인 필요'].includes(title))items.sort((a,b)=>Number(b[1].kind==='롱폼')-Number(a[1].kind==='롱폼')||compare(a,b))
  return `<details class="shelfGroup ${title==='단독'?'single':''}" data-group="${esc(key)}" ${open?'open':''}><summary ${!byDate&&sets.has(title)?'draggable="true" data-bundle="'+esc(title)+'" title="휴지통으로 끌어 묶음 삭제"':''}><div><b>${esc(title)}</b><small>${count}</small></div><time>${esc(stamp)}</time>${!byDate&&sets.has(title)?'<button class="setTrash" data-set="'+esc(title)+'">'+(title==='단독'?'전체 삭제':'세트 삭제')+'</button>':''}</summary><div class="shelfGrid">${items.map(renderCard).join('')}</div></details>`
 }).join('')||'표시할 재고가 없습니다.'
 list.scrollTop=pos;bulkState()
}
const colors=['#e1edff #173f85 #3571ce','#d6f3e9 #105143 #128265','#ffebce #7d410e #c36b14','#f2e5ff #5e2a89 #924ac7','#ffe3e7 #892838 #d44962','#cef3fa #13596f #1795ad','#f9e1f4 #832265 #b84691','#e7f1ce #3c5518 #789f2b','#e4e5ff #333885 #6060c6','#f8e6da #70391c #aa5b38']
function pendingEntry({origin,title,series,edition,number,kind}){
 return {origin,title,series,edition,number,kind,state:'삭제 대기',at:new Date().toISOString()}
}
function historyList(){
 const f=el('#historyFilter').value
 const time=v=>v?new Date(Date.parse(v)+32400000).toISOString().slice(0,16).replace('T',' '):'—'
 const rows=Object.values(q.trash||{}).filter(v=>channelGroup.managed(v.origin)&&(!f||v.state===f)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))
 el('#history strong').textContent='삭제 리스트 · '+rows.length+'편'
 el('#historyList').innerHTML=rows.map(v=>{
  const cls=v.state==='삭제 완료'?'done':v.state==='삭제 대기'?'pending':'error'
  const info=[q.channels.find(c=>c.key===v.origin)?.name,v.series,v.kind,v.edition,v.number].filter(Boolean).join(' · ')
  return '<section><b class="'+cls+'">'+esc(v.state)+'</b><small>'+esc(info)+'</small><b>'+esc(v.title)+'</b><small>요청 '+time(v.at)+(v.doneAt?' · 휴지통 이동 '+time(v.doneAt):'')+'</small></section>'
 }).join('')||'<p>해당 삭제 기록이 없습니다.</p>'
}
el('#showHistory').onclick=()=>{historyList();el('#history').showModal()}
el('#closeHistory').onclick=()=>el('#history').close()
el('#historyFilter').onchange=historyList
const futureChannels=new Set()
let visibleDay=''
el('main').addEventListener('click',e=>{
 const btn=e.target.closest('[data-future]')
 if(!btn||busy)return
 const key=btn.dataset.future
 if(futureChannels.has(key))futureChannels.delete(key)
 else futureChannels.add(key)
 render()
 if(drag)choose(drag)
 root.querySelector('[data-future="'+CSS.escape(key)+'"]')?.focus({preventScroll:true})
})
function renderArchive(){
 const channels=q.channels.filter(c=>!channelGroup.managed(c.key))
 const pc=c=>c.pc==='사무실'?'사무실 PC':c.pc==='히든'?'2번 PC':c.pc?esc(c.pc)+'번 PC':'담당 확인 필요'
 const rows=channels.map(c=>{
  const info=channelGroup.metadata(c.key)
  const items=info?.archive||days.flatMap(day=>Object.values(day.items).filter(x=>x.origin===c.key&&x.inactive27).map(x=>({...x,day:x.previousDay27})))
  const history=Object.values(q.slots).filter(z=>z.key===c.key&&(z.id||z.url||z.title)).sort((a,b)=>a.time.localeCompare(b.time))
  const kind=k=>k==='S'?'숏폼':k==='L'?'롱폼':esc(k)
  const saved=items.map(x=>`<li><b>${esc(x.day?.slice(5).replace('-','/'))} ${esc(x.time)}</b><i>${kind(x.kind)}</i>${esc(x.title)}</li>`).join('')
  const records=history.map(z=>{
   const title=esc(q.items[z.id]?.title||z.title||z.kind)
   const success=z.state==='게시 성공'&&z.visibility!=='비공개'
   const link=success&&/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//.test(z.url)
   return `<li><b>${esc(z.actual||z.time)}</b><i class="${success?'success':''}">${esc(z.visibility==='비공개'?'비공개':z.state)}</i>${link?`<a href="${esc(z.url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`:title}</li>`
  }).join('')
  const list=(label,html)=>`<div><h3>${label}</h3>${html?`<ul>${html}</ul>`:'<small>없음</small>'}</div>`
  return `<div class="record" data-channel="${esc(c.key)}"><div class="who"><b>${esc(c.name)}</b><small>${pc(c)} · 보관 ${items.length}편</small></div>${list('게시 기록',records)}${list('보관한 영상 · 이전 일정',saved)}</div>`
 }).join('')
 el('#inactive-view').innerHTML=`<h2>비관리채널 보관함 <small>${channels.length}개 채널</small></h2><div class="saved"><div class="record head"><div>채널</div><div>${esc(q.day.slice(5).replace('-','/'))} 게시 기록</div><div>보관한 영상 · 이전 일정</div></div>${rows}</div>`
}
document.addEventListener('board-channeldata',()=>{if(q&&!channelGroup.active)renderArchive()})
document.addEventListener('board-scope',()=>{
 host.toggleAttribute('data-archive',!channelGroup.active)
 if(!channelGroup.active){
  reset();showHeld(false)
  if(expanded)toggleHeld(false)
  el('main').replaceChildren()
 }
 if(q)render()
})
function render(){
 if(!channelGroup.active){renderArchive();return}
 el('#inactive-view').replaceChildren()
 if(visibleDay!==q.day){visibleDay=q.day;futureChannels.clear()}
 if(el('#history').open)historyList()
 const shown=q.channels.filter(managed),jump=el('#jump')
 jump.innerHTML='<option value="">채널 이동</option>'+shown.map(c=>'<option value="'+esc(c.key)+'">'+esc(c.name)+'</option>').join('')
 const list=days.flatMap((day,d)=>Object.values(day.slots).filter(z=>channelGroup.managed(z.key)&&(!d||futureChannels.has(String(z.key))))),counts=['','게시 성공','대기','미준비','실패','미확정','배정 확인','진행 중','예약','보류']
 el('#day').textContent=q.day+(futureChannels.size?' · 펼친 일정 포함':' · 오늘')+' · '+shown.length+'채널 · '+list.length+'칸'
 el('#commit').hidden=!moves.length;el('#save').disabled=!moves.length||busy
 el('nav').innerHTML=counts.map(f=>[f,list.filter(z=>!f||z.state===f).length]).filter(([f,n])=>n||f===filter||f==='실패').map(([f,n])=>`<button data-filter="${f}" class="${filter===f?'on':''}">${f||'전체'} ${n}</button>`).join('')+'<small class="end">이후 일정의 영상을 앞 날짜의 시간 칸으로 드래그한 뒤 저장하세요.</small>'
 el('main').innerHTML=finances().map(c=>{
  const expandedDays=futureChannels.has(String(c.key))
  const toggleLabel=expandedDays?'이후 일정 접기':'이후 일정 펼치기'
  const toggle=`<button type="button" class="futureToggle" data-future="${esc(c.key)}" aria-expanded="${expandedDays}" aria-label="${esc(c.name)} ${toggleLabel}"><span>${toggleLabel}</span></button>`
  const rows=(expandedDays?days:days.slice(0,1)).map((day,d)=>{
  const free=Object.entries(day.items).filter(([i,x])=>x.origin===c.key&&!x.archive&&!trashed(i)&&(x.ready||day.transfers?.[i]?.to===day.day)&&!days.some(b=>b!==day&&b.transfers?.[i]||Object.values(b.slots).some(z=>z.id===i)))
  const unplaced=free.length?`<div class="unplaced"><b>시간 미배정 · ${free.length}편</b>${free.map(([i])=>film(i,null,day)).join('')}</div>`:''
   const ss=Object.entries(day.slots).filter(([,z])=>z.key===c.key).sort(([,a],[,b])=>a.time.localeCompare(b.time)||a.kind.localeCompare(b.kind,'ko'))
   const bar=`<div class="daybar"><b>${labels[d]}　${day.day.slice(5).replace('-','/')}</b><small>게시 ${ss.filter(([,z])=>z.state==='게시 성공').length}/${ss.length} · 대기 ${ss.filter(([,z])=>z.state==='대기').length}</small><button class="addTime" data-day="${d}" data-plus="${esc(c.key)}">＋ 시간 추가</button></div>`
   const blank=`<button class="newSlot" data-day="${d}" data-new="${esc(c.key)}" data-target="@new">＋ 빈칸에 놓아 새 일정</button>`
   return bar+(d===0?laneSummary(day,c.key):'')+ss.map(([a,z])=>`<div data-day="${d}"><div class="${z.custom?'custom':''}" data-state="${esc(z.state)}" data-target="${esc(a)}"><button class="hour" data-hour="${esc(a)}" ${moveVideo.editable(day,z)?'':'disabled'}>${hourLabel(day,z,d)}<span>${esc(z.kind)} ${moveVideo.editable(day,z)?'✎':''}</span></button>${z.id?film(z.id,z,day):'<div class="dropHere">'+(moveVideo.editable(day,z)?'재고를 여기에 놓기':esc(z.state))+'</div>'}</div>${z.custom&&!z.id&&z.state==='미준비'?'<button class="removeTime" data-minus="'+esc(a)+'">− 시간 삭제</button>':''}</div>`).join('')+blank+unplaced+(d===0?toggle:'')
  }).join('')
  if(filter&&!list.some(z=>z.key===c.key&&z.state===filter))return ''
  const cutoff=new Date(Date.parse(q.day)+3*86400000).toISOString().slice(0,10)
  const reserve=Object.entries(q.reserve||{}).filter(([id,x])=>!trashed(id)&&x.origin===c.key&&x.day>=cutoff&&!days.some(b=>b.transfers?.[id]||Object.values(b.slots).some(z=>z.id===id)))
  reserve.sort(([,a],[,b])=>a.day.localeCompare(b.day)||(a.time||'').localeCompare(b.time||'')||(a.order||0)-(b.order||0)||a.title.localeCompare(b.title,'ko')||a.kind.localeCompare(b.kind,'ko'))
  const stockRow=!expandedDays?'':`<div class="store later"><div title="${cutoff}부터">4일 이후 · ${reserve.length}편</div><div>${reserve.map(([id])=>film(id)).join('')||'없음'}</div></div>`
  const [wash,ink,accent]=colors[q.channels.findIndex(v=>v.key===c.key)%colors.length].split(' ')
  return `<div data-channel="${esc(c.key)}" class="row ${expandedDays?'':'todayOnly'}"><div class="channelHead" style="--wash:${wash};--ink:${ink};--accent:${accent}"><b>${esc(c.name)}</b><div class="money"><span class="${c.status==='파트너 승인됨'?'yes':'muted'}">${c.pc==='사무실'?'사무실 PC':c.pc==='히든'?'2번 PC':esc(c.pc)+'번 PC'} · ${esc(c.status==='파트너 승인됨'?'파트너 승인 기록 '+(c.at||'').slice(5):c.status)}</span><b>${won(c.month)}</b><button type="button" class="toKite" data-kite="${esc(c.key)}" title="이 채널의 추세판 보기">추세 ↗</button></div></div>${rows}</div>${stockRow}`
 }).join('')
 shelf()
}
const modal=el('dialog'),form=el('dialog form')
el('#dismiss').onclick=()=>modal.close()
const batch=el('#batch'),bf=el('#batch form')
function editTime(d,op){
 if(busy||moves.length>=100)throw Error('먼저 저장해 주세요.')
 const day=days[d],edit=op[0]==='@times'
 const id=edit?Object.keys(op[1])[0]:moveVideo.timeSlot(day,...op)
 if(edit)moveVideo.retime(day,op[1])
 mark(d,op);render()
 if(drag)choose(drag)
 else note(labels[d]+' · '+(edit?'시각 수정':op[0]==='@add'?'시간 추가':'시간 삭제')+' · 저장 필요')
 return id
}
let pendingSlot=null
modal.addEventListener('close',()=>{pendingSlot=null})
function openTime(d,channel,id,incoming=null){
 pendingSlot=incoming
 version++
 const day=days[d],z=day.slots[id],key=z?.key||channel,pair=key==='life_geureochi'
 form.dataset.key=key;form.dataset.day=d;form.dataset.id=id||''
 el('dialog strong').textContent=day.channels.find(c=>c.key===key).name+(z?' · 시간 수정':' · 시간 추가')
 el('#dateHint').textContent=labels[d]+' '+day.day+' · 한국 시간'+(pair?' · 가로와 세로 동시 배치':'')+' · 저장한 시각대로 게시'
 form.elements.format.disabled=pair||!!z||!!incoming
 form.elements.format.parentElement.hidden=pair
 const scheduled=Object.values(day.slots).find(v=>v.key===key&&!v.custom)?.kind
 form.elements.format.value=z?.kind||(q.items[drag]||q.reserve?.[drag])?.kind||scheduled||(key==='gajok'?'롱폼':'숏폼')
 if(incoming){
  form.elements.format.value=incoming.item.kind
  el('#dateHint').textContent+=' · 〈'+incoming.item.title+'〉'
 }
 form.elements.clock.value=z?.time||''
 form.querySelector('.addTime').textContent=z?'시간 수정':'＋ 시간 추가'
 el('#warning').textContent=''
 modal.showModal();form.elements.clock.focus()
}
root.addEventListener('click',e=>{
 const {plus,minus}=e.target.dataset
 if(busy)return
 const d=dayOf(e.target)
 if(minus){
  const z=days[d].slots[minus]
  try{editTime(d,['@remove',z.key,z.kind,z.time])}catch(err){note(err.message)}
 }
 const key=e.target.dataset.new
 if(key){if(drag)place(e.target);else openTime(d,key)}
 if(plus)openTime(d,plus)
})
form.onsubmit=e=>{
 e.preventDefault()
 const time=form.elements.clock.value,{key,id}=form.dataset,d=Number(form.dataset.day)
 if(days[d].day+'T'+time<=new Date(Date.now()+32400000).toISOString().slice(0,16)){el('#warning').textContent='현재 시각 이후로 선택해 주세요.';return}
 try{
  if(pendingSlot){
   if(busy||moves.length>98)throw Error('변경 내역을 먼저 저장해 주세요.')
   const uid=pendingSlot.uid,day=days[d]
   const op=['@add',key,pendingSlot.item.kind,time]
   const copy={...day,slots:structuredClone(day.slots),items:{...day.items},reserve:{...day.reserve},transfers:{...day.transfers}}
   const first=moveVideo.timeSlot(copy,...op)
   const a=Object.keys(copy.slots).find(k=>!day.slots[k]&&copy.slots[k].kind===op[2])||first
   moveVideo(copy,uid,a)
   Object.assign(day,copy);mark(d,op);mark(d,[uid,a]);clearSource(day)
   pendingSlot=null;modal.close();render()
   note(labels[d]+' '+time+' 새 일정 추가 · 저장 필요')
   return
  }
  const a=editTime(d,id?['@times',{[id]:time}]:['@add',key,form.elements.format.value,time])
  modal.close()
  root.querySelector('[data-day="'+d+'"] [data-hour="'+CSS.escape(a)+'"]')?.scrollIntoView({block:'center'})
 }catch(err){el('#warning').textContent=err.message}
}
function previewBatch(){
 const f=bf.elements,ops=[],now=new Date(Date.now()+32400000).toISOString(),lines=[]
 try{
  if(!f.on0.checked&&!f.on1.checked)throw Error('형식을 선택해 주세요.')
  for(const [d,day] of days.entries()){
   if(f.range.value!=='all'&&Number(f.range.value)!==d)continue
   const changes={}
   let locked=0,kept=0
   for(const c of day.channels.filter(managed))for(const [i,kind] of ['숏폼','롱폼'].entries()){
    const mix=c.key==='life_geureochi'
    if(!f['on'+i].checked||mix&&i===0&&f.on1.checked)continue
    const gap=Number(f['gap'+i].value)*60,start=f['at'+i].value
    if(!start||gap<30||!Number.isInteger(gap))throw Error('시작 시각과 간격을 확인해 주세요.')
    let minute=+start.slice(0,2)*60+Number(start.slice(3))
    const group=Object.entries(day.slots).filter(([,z])=>z.key===c.key&&z.kind===kind).sort((a,b)=>a[1].time.localeCompare(b[1].time))
    const fixed=z=>!moveVideo.editable(day,z)||mix&&Object.values(day.slots).some(s=>s.key===z.key&&s.index===z.index&&!moveVideo.editable(day,s))
    for(const [a,z] of group){
     if(fixed(z)){locked+=mix?2:1;continue}
     let time
     while(minute<1440){
      time=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0')
      minute+=gap
      if(day.day+'T'+time>now.slice(0,16)&&!group.some(([,s])=>fixed(s)&&s.time===time))break
      time=null
     }
     if(!time){kept+=mix?2:1;continue}
     if(time!==z.time)changes[a]=time
    }
   }
   const trial={...day,slots:structuredClone(day.slots)}
   const count=moveVideo.retime(trial,changes)
   if(count)ops.push({d,op:['@times',changes]})
   lines.push(labels[d]+' · 변경 '+count+'칸 · 고정 '+locked+'칸 · 시간 부족 '+kept+'칸')
  }
  if(!lines.length)throw Error('해당 날짜의 편성 자료를 기다리고 있습니다.')
  el('#result').textContent=lines.join('\n')+'\n적용 후 시간 배치 저장을 눌러 주세요.'
  bf.querySelector('.addTime').disabled=!ops.length
  return ops
 }catch(err){el('#result').textContent=err.message;bf.querySelector('.addTime').disabled=true;return []}
}
el('#batchOpen').onclick=()=>{if(!busy&&q){reset();version++;previewBatch();batch.showModal()}}
el('#closeBatch').onclick=()=>batch.close()
bf.oninput=previewBatch
bf.onsubmit=e=>{
 e.preventDefault()
 const ops=previewBatch()
 if(!ops.length)return
 for(const {d,op} of ops){moveVideo.retime(days[d],op[1]);mark(d,op)}
 batch.close();render();note('일괄 적용 · 시간 배치 저장 필요')
}
async function load(force=false){
 if(modal.open||batch.open||review.open)return
 if(busy||drag||disposal||!localStorage.getItem('gb_admin_token')||!document.querySelector('#login').hidden)return
 if(moves.length&&(!force||!confirm('저장하지 않은 배치를 취소할까요?')))return
 const v=++version
 try{
  const replies=await Promise.all(['queue','queue_next','queue_after'].map(async name=>(await api({action:'get',names:[name]})).data[name]))
  if(v!==version||modal.open||disposal||review.open||drag||!force&&moves.length)return
  if(!replies[0])throw Error('오늘 편성을 기다리는 중입니다.')
  q=replies[0];days=replies.filter((v,d)=>v&&v.day===new Date(Date.parse(q.day)+86400000*d).toISOString().slice(0,10))
  if(days[1]!==replies[1])days=[q]
  for(let d=0;d<days.length;d++)for(const [id,t] of Object.entries(days[d].transfers||{})){
   for(const day of days)if(t.from===day.day)for(const z of Object.values(day.slots))if(z.id===id&&moveVideo.editable(day,z)){z.id=null;z.state='미준비'}
  }
  for(const b of days.slice(1))for(const z of Object.values(b.slots))if(q.trash?.[z.id])z.state=q.trash[z.id].state
  moves=[];last=Date.now()
  // 주제표에는 방금 읽은 당일 배정만 전달한다. 임시 이동과 빈칸, 파일 정보는 제외한다.
  const slots=Object.values(q.slots||{}).filter(z=>z.id).map(({id,key,kind,state,actual,time})=>({id,key,kind,state,at:actual||time}))
  document.dispatchEvent(new CustomEvent('board-day-slots',{detail:{day:q.day,slots}}))
  document.dispatchEvent(new CustomEvent('board-overview',{detail:{day:q.day,platform:'yt',keys:q.channels.map(c=>c.key),entries:Object.values(q.slots||{}).map(z=>({key:z.key,channel:q.channels.find(c=>c.key===z.key)?.name||z.key,time:channelGroup.slotTime(q.day,z,q.day,q).label,sort:channelGroup.slotTime(q.day,z,q.day,q).sort,state:z.state,title:q.items[z.id]?.title||z.number||z.kind}))}}))
  const source=el('#source'),prior=source.value
  source.replaceChildren(new Option('전체 관리채널',''),...q.channels.filter(managed).map(c=>new Option(c.name,c.key)))
  if([...source.options].some(o=>o.value===prior))source.value=prior
  render();note(days.length===3?'':'일부 날짜의 편성 자료를 기다리는 중입니다.')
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
  q.rev=j.rev;q.trash??={};q.trash[id]=pendingEntry(x)
  for(const b of days){const slot=Object.values(b.slots).find(v=>v.id===id);if(slot)slot.state='삭제 대기'}
  render();note('삭제 요청 저장 완료')
 }catch(err){note(err.message)}finally{busy=false}
})
el('nav').onclick=e=>{if(e.target.dataset.filter!==undefined){filter=e.target.dataset.filter;render();if(drag)choose(drag)}}
el('#reload').onclick=()=>load(true)
el('#jump').onchange=e=>{
 const k=e.target.value;if(!k)return
 if(filter){filter='';render()}
 root.querySelector('[data-channel="'+CSS.escape(k)+'"]')?.scrollIntoView({block:'start'})
 e.target.value=''
}
document.addEventListener('board-jump',()=>{if(filter&&q){filter='';render()}})
el('#commit').onclick=el('#save').onclick=async()=>{
 if(busy||!moves.length)return;reset()
 busy=true;version++;el('#save').disabled=true
 let saved=0
 try{
  for(const [d,day] of days.entries()){
   const ops=moves.filter(m=>m.d===d).map(m=>m.op)
   if(!ops.length)continue
   const j=await api({action:'queue_save',rev:day.rev,offset:d,moves:ops})
   day.rev=j.rev;moves=moves.filter(m=>m.d!==d);saved++
  }
  el('#commit').hidden=true;note('시간 배치 저장 완료')
 }catch(e){note((saved?saved+'일 저장됨 · 나머지 미저장 · ':'')+e.message)}finally{busy=false;el('#save').disabled=!moves.length}
}
for(const n of root.querySelectorAll('footer select,footer input[type=search]'))n.oninput=()=>{only=false;el('article').replaceChildren();shelf();el('article').scrollTop=0}
for(const btn of ['openAll','closeAll'])el('#'+btn).onclick=()=>{
 for(const g of root.querySelectorAll('article details'))g.open=btn==='openAll'
 el('article').scrollTop=0
}
function toggleHeld(open){
 expanded=open;only=false
 el('footer').classList.toggle('expanded',open);layoutHeld()
 el('#expandHeld').setAttribute('aria-expanded',open)
 el('#expandHeld').textContent=open?'▾ 접기':'▦ 모아보기 · 선택 삭제'
 el('#multiBar').hidden=!open
 if(!open)selected.clear()
 shelf();el('article').scrollTop=0
}
el('#expandHeld').onclick=()=>toggleHeld(!expanded)
function selectHeld(id,on){
 const x=q.items[id]
 if(!on)selected.delete(id)
 else if(x&&selectable(id,x))selected.set(id,{id,file:x.box.file,dir:x.box.dir})
}
el('article').onchange=e=>{
 const id=e.target.dataset.check
 if(!id)return
 selectHeld(id,e.target.checked)
 if(only)shelf();else bulkState()
}
el('#checkPage').onchange=e=>{for(const id of matching)selectHeld(id,e.target.checked);shelf()}
el('#uncheck').onclick=()=>{selected.clear();only=false;shelf()}
el('#onlyChecked').onclick=()=>{only=!only;el('article').replaceChildren();shelf();el('article').scrollTop=0}
el('#keepHeld').onclick=()=>review.close()
el('#bulkRemove').onclick=()=>reviewDeletion([...selected.values()])
el('article').addEventListener('click',e=>{
 const name=e.target.dataset.set
 if(!name)return
 e.preventDefault()
 reviewDeletion(sets.get(name)||[],name)
})
el('#trashAll').onclick=()=>reviewDeletion(allHeld,null,true)
function reviewDeletion(entries,name,whole=false){
 if(!entries.length||busy)return
 reviewItems=entries
 const n=entries.length,long=entries.filter(v=>q.items[v.id].kind==='롱폼').length
 if(moves.length){showHeld(false);note('시간 배치를 먼저 저장해 주세요.');return}
 version++
 const hidden=entries.filter(({id})=>!shownHeld.has(id)).length
 const scope=whole?'관리채널 보류 재고':name==='단독'?'단독 보류 영상 전체':name?'〈'+name+'〉 세트':'선택한 보류 영상'
 el('#reviewHeld strong').textContent=scope+' '+n+'편을 삭제할까요?'
 el('#reviewHeld p').textContent='롱폼 '+long+'편 · 숏폼 '+(n-long)+'편. '+(hidden?'현재 필터 밖의 '+hidden+'편도 포함됩니다. ':'')+(whole||name?'편성된 영상과 잠긴 재고는 제외합니다. ':'')+'아래 영상과 연결된 썸네일만 MYBOX 휴지통으로 이동합니다.'
 el('#reviewHeld ol').innerHTML=entries.map(({id})=>{
  const x=q.items[id]
  return '<li>'+esc(q.channels.find(c=>c.key===x.origin)?.name||x.origin)+' · '+esc(x.kind)+' · '+esc([x.series,x.edition,x.number].filter(Boolean).join(' · '))+'　<b>'+esc(x.title)+'</b></li>'
 }).join('')
 el('#reviewHeld [role=alert]').textContent=''
 el('#reviewHeld ol').scrollTop=0;el('#confirmHeld').textContent=n+'편 휴지통으로 이동'
 review.showModal();el('#keepHeld').focus()
}
review.oncancel=e=>{if(busy)e.preventDefault()}
el('#confirmHeld').onclick=async()=>{
 if(busy||!reviewItems.length||!review.open)return
 busy=true;version++
 const held=reviewItems
 el('#confirmHeld').disabled=el('#keepHeld').disabled=true
 try{
  const j=await api({action:'queue_trash',rev:q.rev,held})
  q.rev=j.rev;q.trash??={}
  for(const {id} of held)q.trash[id]=pendingEntry(q.items[id])
  for(const {id} of held)selected.delete(id);only=false;review.close();showHeld(false);render()
  note(held.length+'편 삭제 요청 완료 · MYBOX 처리 대기')
 }catch(err){el('#reviewHeld [role=alert]').textContent=err.message}
 finally{busy=false;el('#confirmHeld').disabled=el('#keepHeld').disabled=false;bulkState()}
}

const bin=el('#bin'),binHint=bin.querySelector('small'),binDefault=binHint.textContent
let disposal=null
bin.onclick=()=>{if(!drag&&!busy)el('#showHistory').click()}
function clearBin(){
 disposal=null;bin.classList.remove('ready','hot');binHint.textContent=binDefault
}
const clear=()=>root.querySelectorAll('.over').forEach(e=>e.classList.remove('over'))
function reset(){
 clearBin();drag='';dragDay=-1;clear();el('#cancel').hidden=true
 root.querySelectorAll('.eligible,.selected').forEach(n=>n.classList.remove('eligible','selected'))
}
const dayOf=n=>Number(n.closest('[data-day]')?.dataset.day??-1)
function dest(n){return dayOf(n)<0?Math.max(0,dragDay):dayOf(n)}
function checkDrop(n){
 if(!channelGroup.active)throw Error('비관리채널에는 배치할 수 없습니다.')
 const d=dest(n),day=days[d]
 if(dragDay>=0&&dragDay!==d){
  const origin=days[dragDay],source=Object.values(origin.slots).find(z=>z.id===drag)
  if(d>=dragDay||day.reserve?.[drag]?.day!==origin.day||trashed(drag)||origin.items[drag]?.locked||source&&(!['대기','미준비'].includes(source.state)||source.url))throw Error('이 날짜로 옮길 수 없는 재고입니다.')
  if(moves.some(m=>m.d===dragDay))throw Error('원래 날짜의 변경을 먼저 저장해 주세요.')
 }
 if(day.reserve?.[drag]&&days.some(b=>b!==day&&(b.transfers?.[drag]||Object.values(b.slots).some(z=>z.id===drag&&b.day!==day.reserve[drag].day))))throw Error('이미 다른 날로 옮긴 영상입니다.')
 if(!day.items[drag]&&!day.reserve?.[drag])throw Error('해당 날짜에 사용할 수 없는 재고입니다.')
 if(day.items[drag]?.archive&&days.some((b,i)=>i!==d&&Object.values(b.slots).some(z=>z.id===drag)))throw Error('다른 날짜에 배치된 영상입니다.')
 if(n.dataset.new){
  const kind=(day.items[drag]||day.reserve[drag]).kind
  const tmp={...day,slots:{...day.slots}}
  const pair=n.dataset.new==='life_geureochi',idx= -1
  const k=t=>n.dataset.new+':'+t+':'+idx
  for(const t of pair?['숏폼','롱폼']:[kind])tmp.slots[k(t)]={state:'미준비',key:n.dataset.new,kind:t,index:idx}
  moveVideo(tmp,drag,k(kind),true)
 }else moveVideo(day,drag,n.dataset.target,true)
 return d
}
function choose(id,from=dragDay){
 reset();drag=id;dragDay=from;version++
 let count=0
 for(const n of root.querySelectorAll('[data-target]')){
  try{checkDrop(n);n.classList.add('eligible');count++}catch{}
 }
 if(!count){reset();note('현재 화면에 배치 가능한 시간이 없습니다.');return}
 el('#cancel').hidden=false
 root.querySelector('.film[data-id="'+CSS.escape(id)+'"]')?.classList.add('selected')
 note('〈'+(days[Math.max(0,from)].items[id]||q.reserve[id]).title+'〉 초록색 칸 선택 · 기존 영상은 교환 또는 보류')
}
function clearSource(day){
  for(const [uid,tr] of Object.entries(day.transfers||{}))for(const other of days)if(tr.from===other.day)for(const z of Object.values(other.slots))if(z.id===uid&&moveVideo.editable(other,z)){z.id=null;z.state='미준비'}
}
function place(n){
 const t=n?.dataset.target
 if(!drag||!t)return
 const id=drag,from=dragDay
 try{
  const d=checkDrop(n),day=days[d]
  if(n.dataset.new){
   const item=day.items[id]||day.reserve[id]
   reset();note('');openTime(d,n.dataset.new,null,{uid:id,item});return
  }
  moveVideo(day,id,t);mark(d,[id,t]);reset()
  clearSource(day)
  render()
  note((from>d?labels[from]+' → ':'')+labels[d]+' '+(day.slots[t]?.time||'보류')+' · 변경 '+moves.length+'건 · 저장 필요')
 }catch(err){note(err.message)}
}
el('#cancel').onclick=()=>{reset();note('')}
root.addEventListener('click',e=>{
 if(busy)return
 const id=e.target.dataset.pick,t=e.target.closest('[data-hour]')?.dataset.hour
 if(id){const from=dayOf(e.target);if(expanded)toggleHeld(false);showHeld(false);choose(id,from)}
 else if(t&&drag)place(e.target.closest('[data-target]'))
 else if(t)openTime(dayOf(e.target),null,t)
})
root.addEventListener('dragstart',e=>{
 if(busy)return e.preventDefault()
 const group=e.target.closest('summary[data-bundle]'),card=e.target.closest('.film[draggable="true"]')
 if(group){
  reset();version++
  const name=group.dataset.bundle,entries=sets.get(name)
  if(!entries?.length)return e.preventDefault()
  disposal={name,entries}
 }else if(card){
  const id=card.dataset.id
  choose(id,dayOf(card))
  if(card.querySelector('[data-remove]')){
   disposal=selected.has(id)?{entries:[...selected.values()]}:{card}
  }
 }else return e.preventDefault()
 if(!drag&&!disposal)return e.preventDefault()
 if(disposal){
  bin.classList.add('ready')
  binHint.textContent=(disposal.name?'세트 ':disposal.entries?'선택한 영상 ':'영상 ')+(disposal.entries?.length||1)+'편 · 놓으면 삭제 전 확인'
 }
 e.dataTransfer.setData('text/plain',drag||disposal.name||card.dataset.id)
})
function dropZone(node){
 const exact=node.closest('[data-target]')
 if(exact)return exact
 if(node.matches('main .row')){
  const slots=[...node.querySelectorAll('.newSlot')]
  return slots.find(b=>b.getBoundingClientRect().bottom>=pointerY)||slots.at(-1)
 }
}
let pointerY=0
root.addEventListener('dragover',e=>{
 pointerY=e.clientY
 const target=bin.contains(e.target)
 bin.classList.toggle('hot',target&&!!disposal)
 if(target){
  clear()
  if(disposal){e.preventDefault();e.dataTransfer.dropEffect='move'}
  return
 }
 const t=dropZone(e.target)
 if(drag){clear();if(t?.classList.contains('eligible')){e.preventDefault();t.classList.add('over')}}
})
root.addEventListener('dragend',()=>{if(drag||disposal){reset();note('')}})
root.addEventListener('drop',e=>{
 if(bin.contains(e.target)){
  e.preventDefault()
  const job=disposal
  reset();note('')
  if(job?.entries)reviewDeletion(job.entries,job.name)
  else if(job?.card)job.card.querySelector('[data-remove]')?.click()
  return
 }
 const t=dropZone(e.target)
 if(!drag||!t)return
 e.preventDefault();place(t)
})
window.dash.onData(()=>{if(!last)load();else if(q&&!drag&&!disposal&&!moves.length&&!root.querySelector('dialog[open]'))render()})
document.querySelector('#site-reload').addEventListener('click',()=>load(true))
root.addEventListener('click',e=>{const k=e.target.closest('[data-kite]')?.dataset.kite;if(!k)return;window.boardTab?.('kite');document.dispatchEvent(new CustomEvent('kite-jump',{detail:{key:k}}))})      // 🆕12-25 현황판의 채널 → 추세판의 그 채널(두 판 연동)
setInterval(()=>{if(!document.hidden)load()},60000);load()
})()
