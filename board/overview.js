// Only server snapshots feed the summary. Unsaved drag operations stay in the schedule.
(() => {
 const byId=id=>document.getElementById(id), snapshots={}, stats=byId('stats'), detail=byId('detail-list')
 // Older snapshots do not have a managed flag. Keep only the five assigned channels active.
 const panel=byId('dash-root'), picker=byId('channel-scope'), tabs=[...picker.querySelectorAll('[data-scope]')]
 const trend=document.querySelector('#board-tabs [data-bt=kite]')
 const initial=new Set(['insaeng','insaeng_beautiful','uri_insaeng','life_salgae','gajok'])
 let active=true, channels=new Map()
 const managed=key=>channels.get(key)?.managed ?? initial.has(key)
 const scope=window.channelScope={
   get active(){return active},
   managed,visible:key=>managed(key)===active,metadata:key=>channels.get(key),
   sync(rows){
     channels=new Map(rows.map(c=>[c.key,c]))
     tabs.forEach(b=>b.querySelector('b').textContent=rows.filter(c=>managed(c.key)===(b.dataset.scope==='managed')).length)
     document.dispatchEvent(new Event('board-channeldata'))
     paint()
   }
 }
 panel.dataset.scope='managed'
 function switchGroup(button){
   const next=button.dataset.scope==='managed'
   if(next===active)return
   active=next
   panel.dataset.scope=button.dataset.scope
   tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===button));b.tabIndex=b===button?0:-1})
   trend.disabled=!active
   if(active)trend.removeAttribute('title')
   else trend.title='관리채널에서만 추세를 확인할 수 있습니다.'
   if(!active&&panel.dataset.view==='kite')window.boardTab('topic')
   focus=-1
   paint()
   document.dispatchEvent(new Event('board-scope'))
 }
 tabs.forEach(b=>b.onclick=()=>switchGroup(b))
 picker.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault()
   const target=tabs[e.key==='Home'?0:e.key==='End'?1:1-tabs.indexOf(e.target)]
   target.click();target.focus()
 })
 const icons=['M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z','M21 12a9 9 0 1 1-9-9a9 9 0 0 1 9 9 M8 12l3 3 5-6','M21 12a9 9 0 1 1-9-9a9 9 0 0 1 9 9 M12 7v5l3 2','M10.2 4.8q1.8-3.2 3.6 0L21.5 18q1.1 2-1.4 2H3.9q-2.5 0-1.4-2z M12 10v4 M12 17h.01']
 let view='',focus=-1,rows=[]
 const bucket=x=>x.state==='게시 성공'?1:['대기','예약','진행 중'].includes(x.state)?2:3
 const dom=(type,text)=>{const e=document.createElement(type);e.textContent=text;return e}
 function list(){
   const keep=detail.scrollTop
   detail.replaceChildren();detail.hidden=focus<0
   Array.from(stats.children).forEach((b,i)=>b.setAttribute('aria-expanded',String(focus===i)))
   if(focus<0)return
   const matches=rows.filter(x=>!focus||bucket(x)===focus)
   if(!matches.length)detail.append(dom('p','해당 내역이 없습니다.'))
   for(const x of matches){
     const line=document.createElement('div');line.dataset.group=bucket(x)
     line.append(dom('time',x.time),dom('b',x.channel),dom('span',x.title||'미배정'),dom('strong',x.state||'확인 필요'))
     detail.append(line)
   }
   detail.scrollTop=keep
 }
 function paint(){
   const ig=view==='ig', s=snapshots[ig?'ig':'yt']
   byId('overview').hidden=!s||view==='ops'
   if(!s||view==='ops')return
   rows=s.entries.filter(x=>ig||scope.visible(x.key)).sort((a,b)=>String(a.time).localeCompare(String(b.time)))
   const date=new Date(s.day+'T00:00:00+09:00')
   const now=new Date(Date.now()+9*3600000).toISOString().slice(0,10)
   byId('today-date').textContent=date.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long',timeZone:'Asia/Seoul'})
   byId('platform').textContent=(ig?'인스타그램':'유튜브')+' · 한국 시간'+(now!==s.day?' · 오늘 자료 확인 필요':'')
   const groups=[rows,...[1,2,3].map(i=>rows.filter(x=>bucket(x)===i))]
   const breakdown=i=>Array.from(new Set(groups[i].map(x=>x.state))).map(label=>(label||'기타')+' '+groups[i].filter(x=>x.state===label).length).join(' · ')
   const desc=[ig?s.total+'개 계정':s.keys.filter(scope.visible).length+'개 채널',rows.length?'전체의 '+Math.round(groups[1].length/rows.length*100)+'%':'공개 기록 없음',breakdown(2)||'예정 없음',breakdown(3)||'이상 없음']
   const label=[now===s.day?'오늘 편성':'저장된 편성','게시 성공','게시 예정','확인 필요']
   if(!ig&&!active){
     label[0]='편성 기록';label[2]='대기·예약 기록';label[3]='기타 기록'
     desc[2]=breakdown(2)||'해당 없음'
     desc[3]=breakdown(3)||'해당 없음'
   }
   groups.forEach((g,i)=>{
     let btn=stats.children[i]
     if(!btn){
       btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-controls','detail-list')
       btn.innerHTML='<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg></i><span></span><b></b><small></small>'
       btn.onclick=()=>{focus=focus===i?-1:i;list();detail.scrollTop=0}
       stats.append(btn)
     }
     btn.querySelector('span').textContent=label[i];btn.querySelector('b').textContent=g.length
     btn.querySelector('small').textContent=desc[i]
   })
   list()
 }
 document.addEventListener('board-tab',e=>{if(view!==e.detail)focus=-1;view=e.detail;paint()})
 document.addEventListener('board-overview',e=>{snapshots[e.detail.platform]=e.detail;paint()})
})()
