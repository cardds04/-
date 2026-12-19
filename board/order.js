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
