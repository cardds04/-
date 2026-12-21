/**
 * 12-21 사장님 「보류 현장 재사용 버튼을 고객 스케줄 사이트에 · 날짜만 고르면 같은 조건으로 다시 접수」
 *
 * 고객이 아파트 이름을 다르게 적어 다시 접수하면 같은 현장인지 알기 어렵다 →
 * 처음부터 보류 현장을 골라 날짜만 정해 다시 접수하게 한다.
 * 보류된 일정 행 그대로 되살린다(주소·평수·구성·360도·AI+ 신청·입금 기록 그대로, 날짜·시간만 새로).
 *
 *   list_holds : 내 업체의 「돈을 받아 둔 보류 현장」 목록
 *   reuse_hold : { scheduleId, date: "YYYY-MM-DD", hour: "09"~"17" | "any" } → 그 현장 다시 접수(입금완료 그대로)
 *
 * 제외: 관리자가 목록에서 뺀 예전 보류(app_state holdmoney_ignore) · 이미 다른 현장으로 옮긴 보류(holdmove_<sid>)
 */
function norm(v) {
  return String(v == null ? "" : v).trim();
}

function cfg() {
  const url = norm(process.env.SUPABASE_URL).replace(/\/+$/, "");
  const key = norm(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error("SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY 환경변수가 필요합니다.");
  return { url, key };
}
const hdr = (key, extra) => Object.assign({ apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" }, extra || {});

async function getRows(c, path) {
  const res = await fetch(`${c.url}/rest/v1/${path}`, { headers: hdr(c.key), cache: "no-store" });
  if (!res.ok) throw new Error(`조회 실패 (${res.status})`);
  const rows = await res.json();
  return Array.isArray(rows) ? rows : [];
}
async function patchRows(c, path, body) {
  const res = await fetch(`${c.url}/rest/v1/${path}`, {
    method: "PATCH",
    headers: hdr(c.key, { "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`저장 실패 (${res.status})`);
  const rows = await res.json().catch(() => []);
  return Array.isArray(rows) ? rows : [];
}

const HOLD_SELECT = "id,company_name,code,date_key,time_key,place,pyeong,composition,memo,payment_status,payment_amount,payment_date,payment_payer,source";

async function excludedSids(c) {
  const out = new Set();
  const ig = await getRows(c, "app_state?id=eq.holdmoney_ignore&select=payload");
  ((ig[0] && ig[0].payload && ig[0].payload.sids) || []).forEach((s) => out.add(norm(s).toLowerCase()));
  const mv = await getRows(c, "app_state?id=like.holdmove_%25&select=payload&limit=1000");
  mv.forEach((r) => r && r.payload && r.payload.from && out.add(norm(r.payload.from).toLowerCase()));
  return out;
}

const inactive = (p) => !p || p.deleted_at || ["deleted", "canceled", "cancelled", "cancel"].includes(norm(p.status));

/** 보류 현장의 360도·AI+ 신청 상태 */
async function extrasFor(c, sids) {
  const map = new Map();
  if (!sids.length) return map;
  const ids = sids.flatMap((s) => [`tour3d_${s}`, `aivideo_${s}`]).map(encodeURIComponent).join(",");
  const rows = await getRows(c, `app_state?id=in.(${ids})&select=id,payload`);
  rows.forEach((r) => {
    const [kind, sid] = [r.id.split("_")[0], r.id.slice(r.id.indexOf("_") + 1).toLowerCase()];
    const p = r.payload || {};
    const cur = map.get(sid) || {};
    if (kind === "tour3d" && p.paid && !inactive(p)) cur.tour3d = { paid: Boolean(p.paid_at) };
    if (kind === "aivideo" && p.paid && !inactive(p)) cur.ai = { paid: Boolean(p.paid_at), shorts: Boolean(p.shorts) };
    map.set(sid, cur);
  });
  return map;
}

async function myHolds(c, sameCompany, claims) {
  const rows = await getRows(c, `schedules?source=eq.hold&payment_status=eq.${encodeURIComponent("입금완료")}&select=${HOLD_SELECT}&order=date_key.desc&limit=500`);
  const ex = await excludedSids(c);
  return rows.filter((r) =>
    sameCompany(r.company_name, r.code, norm(claims.cn), norm(claims.cc)) &&
    !ex.has(norm(r.id).toLowerCase()) &&
    Number(String(r.payment_amount || "").replace(/[^0-9]/g, "")) > 0
  );
}

async function handleListHolds(claims, sameCompany) {
  const c = cfg();
  const holds = await myHolds(c, sameCompany, claims);
  const extras = await extrasFor(c, holds.map((r) => norm(r.id).toLowerCase()));
  return {
    status: 200,
    json: {
      ok: true,
      holds: holds.map((r) => {
        const e = extras.get(norm(r.id).toLowerCase()) || {};
        return {
          id: r.id,
          date: r.date_key,
          place: norm(r.place).replace(/현장\s*주소\s*\d*\s*[:：]/g, " ").replace(/\s+/g, " ").trim(),
          pyeong: r.pyeong,
          composition: r.composition,
          amount: Number(String(r.payment_amount || "").replace(/[^0-9]/g, "")) || 0,
          paidDate: r.payment_date,
          tour3d: Boolean(e.tour3d),
          ai: e.ai ? { paid: e.ai.paid, shorts: e.ai.shorts } : null,
        };
      }),
    },
  };
}

function kstTodayPlus(days) {
  const d = new Date(Date.now() + 9 * 3600e3 + days * 86400e3);
  return d.toISOString().slice(0, 10);
}

async function handleReuseHold(claims, body, sameCompany) {
  const c = cfg();
  const sid = norm(body.scheduleId);
  const date = norm(body.date);
  const hour = norm(body.hour);
  if (!sid || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { status: 200, json: { ok: false, reason: "bad_request" } };
  if (date < kstTodayPlus(2)) return { status: 200, json: { ok: false, reason: "too_soon", error: "모레부터 접수할 수 있어요." } };
  {
    const k = new Date(Date.now() + 9 * 3600e3);
    const end = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth() + 4, 0)).toISOString().slice(0, 10);
    if (date > end) return { status: 200, json: { ok: false, reason: "too_far", error: "3개월 뒤 달까지만 접수할 수 있어요." } };
  }
  if (hour !== "any" && !/^(09|1[0-7])$/.test(hour)) return { status: 200, json: { ok: false, reason: "bad_hour" } };

  const holds = await myHolds(c, sameCompany, claims);
  const row = holds.find((r) => norm(r.id).toLowerCase() === sid.toLowerCase());
  if (!row) return { status: 200, json: { ok: false, reason: "not_found", error: "다시 접수할 수 있는 보류 현장이 아니에요." } };

  const now = new Date().toISOString();
  const memoBase = norm(row.memo).replace(/\s*\[time_pref:[a-z]+\]\s*$/i, "").replace(/\s*【보류 현장 다시 접수[^】]*】/g, "").trim();
  const memo = `${memoBase ? memoBase + " " : ""}【보류 현장 다시 접수 · 원래 ${row.date_key}】${hour === "any" ? " [time_pref:any]" : ""}`;
  const time = hour === "any" ? "09:00" : `${hour}:00`;
  // 1) 일정 되살리기(보류 상태일 때만 · 동시에 두 번 눌러도 한 번만)
  const upd = await patchRows(c, `schedules?id=eq.${encodeURIComponent(row.id)}&source=eq.hold`, {
    source: "customer", date_key: date, time_key: time, memo, writer_name: "작가미정", updated_at: now,
  });
  if (upd.length !== 1) return { status: 200, json: { ok: false, reason: "changed", error: "이미 처리된 현장이에요. 새로고침해 주세요." } };

  // 2) 입금 기록: 보류 → 입금완료(받아 둔 돈으로 이 현장 결제)
  try {
    const pays = await getRows(c, `payments?memo=ilike.*${encodeURIComponent("sid:" + row.id)}*&select=id,memo,status`);
    for (const p of pays) {
      let m = {};
      try { m = p.memo ? JSON.parse(p.memo) : {}; } catch (_) { m = {}; }
      const src = norm(m.source) || (norm(m.syncKey).startsWith("hold::") ? "hold" : "active");
      if (src !== "hold" && norm(p.status) !== "보류") continue;
      const identity = norm(m.identity) || `sid:${row.id}`;
      const snapshot = m.snapshot && typeof m.snapshot === "object" ? { ...m.snapshot, date: date, time } : m.snapshot;
      await patchRows(c, `payments?id=eq.${encodeURIComponent(p.id)}`, {
        status: "입금완료",
        memo: JSON.stringify({ ...m, source: "active", syncKey: `active::${identity}`, ...(snapshot ? { snapshot } : {}) }),
        updated_at: now,
      });
    }
  } catch (e) {
    console.warn("[reuse_hold] 입금 기록 옮기기 실패", e && e.message);
  }

  // 3) 360도·AI+ 신청: 새 날짜로(입금 표시는 그대로)
  for (const kind of ["tour3d", "aivideo"]) {
    try {
      const id = `${kind}_${row.id}`;
      const r = (await getRows(c, `app_state?id=eq.${encodeURIComponent(id)}&select=payload`))[0];
      const p = r && r.payload;
      if (!p || inactive(p) || !["waiting", "ready"].includes(norm(p.status))) continue;
      await patchRows(c, `app_state?id=eq.${encodeURIComponent(id)}`, { payload: { ...p, date, updated_at: now } });
    } catch (_) {}
  }

  // 4) 기록
  try {
    await fetch(`${c.url}/rest/v1/app_state`, {
      method: "POST",
      headers: hdr(c.key, { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify([{ id: `holdreuse_${row.id}`, payload: { sid: row.id, company: row.company_name, from: row.date_key, to: date, time, hour, at: now } }]),
    });
  } catch (_) {}

  return {
    status: 200,
    json: { ok: true, schedule: { id: row.id, date, time, place: row.place, pyeong: row.pyeong, composition: row.composition, company: row.company_name, timePreference: hour === "any" ? "any" : "exact" } },
  };
}

module.exports = { handleListHolds, handleReuseHold };
