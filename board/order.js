function moveVideo(q,id,target){
 const x=q.items[id],src=Object.values(q.slots).find(s=>s.id===id),dst=target==='held'?null:q.slots[target]
 const movable=s=>!s||['대기','미준비','배정 확인'].includes(s.state)
 if(!Object.hasOwn(q.items,id)||(!dst&&target!=='held')||!movable(src)||!movable(dst)||src===dst||(!src&&!dst))throw Error('이미 처리 중이거나 이동할 수 없는 칸입니다.')
 if(dst&&x.kind!==dst.kind)throw Error('같은 형식의 칸에 놓아 주세요.')
 function set(s,i){
  if(!s)return
  const v=q.items[i]
  s.id=i;s.manual=true
  s.state=!v?'미준비':v.archive||v.origin!==s.key?'배정 확인':v.ready?'대기':'미준비'
 }
 set(src,dst?.id||null);set(dst,id)
}
if(typeof module!=='undefined')module.exports=moveVideo
