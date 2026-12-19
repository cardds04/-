/**
 * Vercel Serverless: POST /api/board
 *
 * 11-20 사장님 「게시현황판을 아티팩트로 두지 말고 사이트로 아예 만들어 줘」 — sc-pink.vercel.app/board/ 의 데이터 창구.
 * 관리자 로그인(/api/admin-auth, 관리자 비밀번호) 토큰이 있어야 읽고 쓴다(수익·계정 정보가 있어 공개 금지).
 *
 * body = { token, action:"get", names:["slots", ...] }   → { ok, data:{ name:{ rows, updated_at, by } } }
 *        { token, action:"params" }                       → { ok, params }
 *        { token, action:"set_params", params }           → { ok }
 *
 * 데이터는 제작맥 셸(~/tools/board_site/push.py, 10분마다)이 Supabase app_state 에 올린다:
 *   board_ds_<이름> = { rows, updated_at, by } · board_params = 사장님이 누른 할 일 상태(했음·허용·알아서 해·코멘트)
 */
const { verifyAdminToken } = require("../lib/admin-auth-logic.cjs");

const NAME_RE = /^[a-z][a-z0-9_]{0,40}$/;
function norm(v) {
  return String(v == null ? "" : v).trim();
}

function readJsonBody(req, maxLen = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxLen) reject(new Error("요청 본문이 너무 큽니다."));
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "POST만 지원합니다." });
    return;
  }
  try {
    const body =
      req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body) ? req.body : await readJsonBody(req);
    if (!verifyAdminToken(body && body.token)) {
      res.status(401).json({ ok: false, reason: "admin_auth", error: "관리자 로그인이 필요합니다." });
      return;
    }
    const url = norm(process.env.SUPABASE_URL).replace(/\/+$/, "");
    const key = norm(process.env.SUPABASE_SERVICE_ROLE_KEY);
    if (!url || !key) {
      res.status(500).json({ ok: false, error: "서버 설정(SUPABASE) 없음" });
      return;
    }
    const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
    const action = norm(body.action) || "get";

    if (action === "queue_save" || action === "queue_trash") {
      const trash=action==="queue_trash";
      const move = require('../board/order.js');
      const offset=trash?0:(body.offset??0);
      if(![0,1,2].includes(offset))return res.status(400).json({ok:false,error:'날짜 오류'});
      const base=url+'/rest/v1/app_state?id=eq.board_ds_queue';
      const endpoint=base+['','_next','_after'][offset];
      if (!/^[a-f0-9]{32}$/.test(body.rev) || (!trash && (!Array.isArray(body.moves) || !body.moves.length || body.moves.length>100)))
        return res.status(400).json({ok:false,error:'순서 변경 요청을 확인해 주세요.'});
      const r = await fetch(endpoint+'&select=payload',{headers:h});
      if(!r.ok) throw Error('대기열 조회 실패');
      const q=(await r.json())[0]?.payload;
      const conflict=()=>res.status(409).json({ok:false,error:'현황판이 바뀌었습니다. 새로고침 후 다시 옮겨 주세요.'});
      if(!q||q.rev!==body.rev||q.day!==new Date(Date.now()+32400000+offset*86400000).toISOString().slice(0,10))return conflict();
      const stamp=new Date().toISOString();
      const record=x=>({state:'삭제 대기',at:stamp,title:x.title,origin:x.origin,kind:x.kind,series:x.series,number:x.number,edition:x.edition});
      const bulk=trash&&Array.isArray(body.held);
      let next,otherDays;
      if(bulk||trash&&q.reserve?.[body.id]||!trash&&body.moves.some(m=>Array.isArray(m)&&q.reserve?.[m[0]])){
        const n=await fetch(url+'/rest/v1/app_state?id=in.(board_ds_queue,board_ds_queue_next,board_ds_queue_after)&select=payload',{headers:h});
        if(!n.ok)return conflict();
        otherDays=(await n.json()).map(row=>row.payload).filter(v=>v.day!==q.day);
        next=otherDays.filter(v=>v.day>q.day);
        if(!next.length)return conflict();
      }
      try {
        if(bulk){
          if(!body.held.length||body.held.length>1000||next.length!==2)return conflict();
          const assigned=new Set([q,...next].flatMap(day=>Object.values(day.slots).map(s=>s.id)));
          const seen=new Set();
          q.trash??={};
          for(const {id,file,dir} of body.held){
            if(typeof id!=='string'||!/^h[a-f0-9]{24}$/.test(id))throw Error();
            const x=q.items[id];
            if(!x?.archive||x.box?.label!=='보류'||!file||!dir||x.box.file!==file||x.box.dir!==dir||
               x.locked||assigned.has(id)||q.trash[id]||seen.has(file)||next.some(b=>b.trash?.[id]))return conflict();
            seen.add(file);
            q.trash[id]={...record(x),file,dir,heldOnly:true};
          }
        }else if(trash){
          const id=body.id;
          if(next?.some(day=>Object.values(day.slots).some(z=>z.id===id&&!['대기','미준비'].includes(z.state))))return conflict();
          if(typeof id!=='string'||!/^([0-9a-f]{64}|h[0-9a-f]{24})$/.test(id))throw Error();
          const x=q.items[id]||q.reserve?.[id], z=Object.values(q.slots).find(v=>v.id===id);
          if(!x?.box?.file||x.box.file!==body.file||q.trash?.[id]||x.locked||(z&&!['대기','배정 확인'].includes(z.state)))throw Error();
          q.trash??={};
          q.trash[id]={...record(x),file:x.box.file,dir:x.box.dir};
          if(z)z.state='삭제 대기';
        }else for(const op of body.moves){
          if(!Array.isArray(op))throw Error();
          const [id,target]=op;
          if(id==='@times'){
            move.retime(q,target);
            continue;
          }
          if(id==='@add'||id==='@remove'){
            if(!offset&&id==='@add'&&op[3]<=new Date(Date.now()+32400000).toISOString().slice(11,16))
              return res.status(400).json({ok:false,error:'추가 시각이 지났습니다. 새로고침 후 다시 배치해 주세요.'});
            move.timeSlot(q,id,target,op[2],op[3]);
            continue;
          }
          if(q.trash?.[id])throw Error();
          if(typeof id!=='string'||typeof target!=='string'||(target!=='held'&&!Object.hasOwn(q.slots,target)))throw Error();
          if(offset&&q.items[id]?.archive){
            const current=await fetch(base+'&select=payload',{headers:h});
            if(!current.ok|| (await current.json())[0]?.payload?.trash?.[id])return conflict();
          }
          const moving=q.reserve?.[id];
          if(moving){
            const keys=moving.origin==='life_geureochi'?Object.keys(q.reserve).filter(i=>q.reserve[i].origin===moving.origin&&q.reserve[i].day===moving.day&&q.reserve[i].title===moving.title):[id];
            if(keys.some(i=>otherDays.some(b=>b.trash?.[i]||b.transfers?.[i]||Object.values(b.slots).some(z=>z.id===i&&(b.day!==moving.day||z.url||!['대기','미준비'].includes(z.state))))))return conflict();
          }
          move(q,id,target);
          if(next?.some(day=>Object.values(day.slots).some(z=>z.id&&q.transfers?.[z.id]?.from===day.day&&!['대기','미준비'].includes(z.state))))return conflict();
        }
      } catch(e){return res.status(400).json({ok:false,error:'배정할 수 없는 칸입니다.'});}
      q.rev=require('crypto').randomBytes(16).toString('hex');
      q.editedAt=new Date().toISOString();
      const w=await fetch(endpoint+'&payload->>rev=eq.'+body.rev+'&select=id',{method:'PATCH',headers:{...h,Prefer:'return=representation'},body:JSON.stringify({payload:q})});
      if(!w.ok)throw Error('저장 실패');
      if(!(await w.json()).length)return conflict();
      return res.status(200).json({ok:true,rev:q.rev});
    }

    if (action === "get") {
      const names = (Array.isArray(body.names) ? body.names : []).map(norm).filter((n) => NAME_RE.test(n)).slice(0, 40);
      if (!names.length) {
        res.status(400).json({ ok: false, error: "names 없음" });
        return;
      }
      const ids = names.map((n) => `board_ds_${n}`).join(",");
      const r = await fetch(`${url}/rest/v1/app_state?id=in.(${encodeURIComponent(ids)})&select=id,payload`, { headers: h });
      if (!r.ok) throw new Error(`app_state 읽기 실패 ${r.status}`);
      const rows = await r.json();
      const data = {};
      for (const row of rows) data[String(row.id).slice(9)] = row.payload;
      res.status(200).json({ ok: true, data });
      return;
    }

    if (action === "params") {
      const r = await fetch(`${url}/rest/v1/app_state?id=eq.board_params&select=payload`, { headers: h });
      if (!r.ok) throw new Error(`app_state 읽기 실패 ${r.status}`);
      const rows = await r.json();
      res.status(200).json({ ok: true, params: (rows[0] && rows[0].payload) || {} });
      return;
    }

    if (action === "set_params") {
      const params = body.params && typeof body.params === "object" && !Array.isArray(body.params) ? body.params : null;
      if (!params) {
        res.status(400).json({ ok: false, error: "params 없음" });
        return;
      }
      const payload = { ...params, _updated_at: new Date().toISOString() };
      const r = await fetch(`${url}/rest/v1/app_state`, {
        method: "POST",
        headers: { ...h, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify([{ id: "board_params", payload }]),
      });
      if (!r.ok) throw new Error(`app_state 쓰기 실패 ${r.status}`);
      res.status(200).json({ ok: true });
      return;
    }

    res.status(400).json({ ok: false, error: `알 수 없는 action: ${action}` });
  } catch (e) {
    console.error("[api/board]", e);
    res.status(500).json({ ok: false, error: e?.message || "서버 오류" });
  }
};
