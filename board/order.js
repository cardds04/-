function moveVideo(q,id,target,preview=false){
 const mix='life_geureochi',held=target==='held'
 const item=i=>q.items[i]||q.reserve?.[i]
 const fixed=i=>i&&(q.trash?.[i]||item(i)?.locked||(item(i)?.origin==='gajok'&&/^005[5-8]$/.test(item(i).number))||(item(i)?.title==='급식비'&&item(i).origin==='uri_insaeng'))
 const movable=s=>!s||(['대기','미준비','배정 확인'].includes(s.state)&&!fixed(s.id))
 const jobs=[]
 function plan(i,key){
  const x=item(i),src=Object.values(q.slots).find(s=>s.id===i),dst=key==='held'?null:q.slots[key]
  if(!x||fixed(i)||(!dst&&key!=='held')||!movable(src)||!movable(dst)||src===dst||(!src&&!dst))throw Error('이동할 수 없는 칸이거나 고정된 영상입니다.')
  if(dst&&x.kind!==dst.kind)throw Error('같은 형식의 시간 칸에 놓아 주세요.')
  if((src?.key===mix||x.origin===mix||dst?.key===mix)&&(!held&&(dst?.key!==mix||x.origin!==mix)))throw Error('트로트는 같은 곡의 두 형식을 함께 배치합니다.')
  jobs.push({i,src,dst})
 }
 plan(id,target)
 const x=item(id),{src,dst}=jobs[0]
 if(src?.key===mix||dst?.key===mix){
  const other=x.kind==='롱폼'?'숏폼':'롱폼'
  const pair=src?q.slots[mix+':'+other+':'+src.index]?.id:Object.keys(q.reserve?.[id]?q.reserve:q.items).find(i=>item(i).origin===mix&&item(i).day===x.day&&item(i).title===x.title&&item(i).kind===other)
  if(!pair||item(pair)?.title!==x.title)throw Error('가로·세로 짝을 확인해 주세요.')
  plan(pair,held?'held':mix+':'+other+':'+dst.index)
 }
 if(preview)return
 function set(s,i){
  if(!s)return
  const v=q.items[i]
  s.id=i;s.manual=true
  s.state=!v?'미준비':v.archive||v.origin!==s.key||q.transfers?.[i]&&!v.ready?'배정 확인':v.ready?'대기':'미준비'
 }
 for(const {i,src,dst} of jobs){
  if(q.reserve?.[i]){
   q.transfers??={}
   q.transfers[i]={from:q.reserve[i].day,to:q.day}
   q.items[i]=q.reserve[i];delete q.reserve[i]
  }
  set(src,dst?.id||null);set(dst,i)
 }
}
if(typeof module!=='undefined')module.exports=moveVideo

moveVideo.timeSlot=function(q,action,key,kind,time){
 const channel=q.channels.find(c=>c.key===key)
 if(!channel||!['롱폼','숏폼'].includes(kind)||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('채널과 시간을 확인해 주세요.')
 const index=10000+Number(time.replace(':',''))
 const kinds=key==='life_geureochi'?['롱폼','숏폼']:[kind]
 const ids=kinds.map(k=>key+':'+k+':'+index)
 if(action==='@remove'){
  if(ids.some(a=>!q.slots[a]?.custom||q.slots[a].id||q.slots[a].state!=='미준비'))throw Error('비어 있는 추가 시간만 지울 수 있습니다.')
  for(const a of ids)delete q.slots[a]
 }else if(action==='@add'){
  if(Object.values(q.slots).some(s=>s.key===key&&kinds.includes(s.kind)&&s.time===time))throw Error('이미 같은 시간에 해당 형식의 칸이 있습니다.')
  if(ids.some(a=>Object.hasOwn(q.slots,a)))throw Error('이미 추가된 시간입니다.')
  kinds.forEach((k,i)=>q.slots[ids[i]]={key,kind:k,time,index,pc:channel.pc,custom:true,manual:true,id:null,state:'미준비'})
 }else throw Error('시간 변경 요청을 확인해 주세요.')
 return ids[0]
}
