/**
 * 고객 「초고화질 자연광 생성하기」 (12-10 사장님)
 *
 * 흐름: 고객 포털에서 자기 현장 고름 → 미리보기(작은 사진) → 사진 고름 → 신청(쿠폰 차감)
 *       → 제작맥 natural_light_jobs.py 가 1분마다 신청을 받아 나노바나나 8K 로 만들고 결과를 올림(바로 공개).
 * 쿠폰: 업체당 첫 체험 5회 무료 · 10회권 3만원 · 20회권 5만원 · 계좌이체 → 관리자 입금확인 → 충전.
 *
 * 저장 = app_state 행 (서버/제작맥만 service_role 로 씀)
 *   nlledger_<ck>_<kind>_<ref>  쿠폰 장부 한 줄 { ck, delta, why, at, sig }  잔액 = 서명 맞는 줄 delta 합
 *   nlbuy_<id>                  쿠폰 구매 신청 { ck, company, code, pack, price, status: pending|paid|deleted }
 *   nlreq_<id>                  자연광 신청 { ck, company, sid, date, place, photos[], status: queued|working|done|error, results[], sig }
 *   nlthumbs_<sid>              현장 미리보기 { sid, status: requested|working|ready|none|error, photos:[{n,t}] }
 * app_state 는 anon 으로도 쓸 수 있어서, 장부·신청은 service_role 에서 나온 키로 HMAC 서명하고
 * 서명이 안 맞는 줄은 없는 것으로 친다(제작맥도 같은 키로 검증 — natural_light_jobs.py).
 */
const crypto = require("crypto");
const { verifySessionToken } = require("./customer-session.cjs");
const { verifyAdminToken } = require("./admin-auth-logic.cjs");

const STATE = "app_state";
const TRIAL = 5;
const PACKS = { 10: 30000, 20: 50000 };
const MAX_PER_REQUEST = 20;
const BANK = "농협 3021511169151 김진영";
const DEAD_SOURCES = new Set(["deleted", "hold", "refund"]);

function norm(v) {
  return String(v == null ? "" : v).trim();
}
function cfg() {
  const url = norm(process.env.SUPABASE_URL).replace(/\/+$/, "");
  const key = norm(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error("SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY 필요");
  return { url, key };
}
function hdr(key, extra) {
  return Object.assign({ apikey: key, Authorization: `Bearer ${key}`, Accept: "application/json" }, extra || {});
}
function signKey(key) {
  return crypto.createHash("sha256").update(`nl-v1|${key}`).digest();
}
function sign(key, text) {
  return crypto.createHmac("sha256", signKey(key)).update(text).digest("hex").slice(0, 32);
}
function ledgerSigText(id, p) {
  return `L|${id}|${p.ck}|${Number(p.delta)}`;
}
function reqSigText(id, p) {
  return `R|${id}|${p.ck}|${p.sid}|${(p.photos || []).join(",")}`;
}
// 클라이언트·customer-data 의 companyKey 와 같은 규칙(코드 우선)
function companyKeyRaw(name, code) {
  const c = norm(code);
  if (c) return `code:${c.toLowerCase()}`;
  return `name:${norm(name).replace(/\([^)]*\)/g, "").replace(/\s+/g, "").toLowerCase()}`;
}
function ck(name, code) {
  return crypto.createHash("sha1").update(companyKeyRaw(name, code)).digest("hex").slice(0, 16);
}
function rid() {
  return `${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}`;
}

async function getRows(c, query) {
  const r = await fetch(`${c.url}/rest/v1/${STATE}?${query}`, { headers: hdr(c.key), cache: "no-store" });
  if (!r.ok) throw new Error(`조회 실패 ${r.status}: ${await r.text().catch(() => "")}`);
  const j = await r.json();
  return Array.isArray(j) ? j : [];
}
async function putRows(c, rows) {
  const r = await fetch(`${c.url}/rest/v1/${STATE}`, {
    method: "POST",
    headers: hdr(c.key, { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify(rows.map((x) => ({ id: x.id, payload: x.payload, updated_at: new Date().toISOString() }))),
  });
  if (!r.ok) throw new Error(`저장 실패 ${r.status}: ${await r.text().catch(() => "")}`);
}
async function delRow(c, id) {
  const r = await fetch(`${c.url}/rest/v1/${STATE}?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: hdr(c.key) });
  if (!r.ok) throw new Error(`삭제 실패 ${r.status}`);
}
function ledgerRow(c, k, kind, ref, delta, why) {
  const id = `nlledger_${k}_${kind}_${ref}`;
  const payload = { ck: k, delta: Number(delta), why, at: new Date().toISOString() };
  payload.sig = sign(c.key, ledgerSigText(id, payload));
  return { id, payload };
}
async function balanceOf(c, k) {
  const rows = await getRows(c, `id=like.nlledger_${k}_%25&select=id,payload`);
  let bal = 0;
  const hist = [];
  for (const r of rows) {
    const p = r.payload || {};
    if (p.ck !== k || p.sig !== sign(c.key, ledgerSigText(r.id, p))) continue;
    bal += Number(p.delta) || 0;
    hist.push({ delta: Number(p.delta) || 0, why: p.why || "", at: p.at || "" });
  }
  hist.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { balance: bal, history: hist.slice(0, 50), has: rows.length > 0 };
}
async function ensureTrial(c, k) {
  const id = `nlledger_${k}_trial_first`;
  const got = await getRows(c, `id=eq.${id}&select=id`);
  if (got.length) return;
  await putRows(c, [ledgerRow(c, k, "trial", "first", TRIAL, "첫 체험 무료 5회")]);
}

async function ownSites(c, name, code) {
  const sel = "id,company_name,code,date_key,place,composition,source";
  const qs = [];
  if (name) qs.push(`company_name=eq.${encodeURIComponent(name)}`);
  if (code) qs.push(`code=eq.${encodeURIComponent(code)}`);
  const byId = new Map();
  for (const q of qs) {
    const r = await fetch(`${c.url}/rest/v1/schedules?select=${sel}&${q}&order=date_key.desc&limit=2000`, { headers: hdr(c.key), cache: "no-store" });
    if (!r.ok) continue;
    for (const row of await r.json()) if (row && row.id != null) byId.set(String(row.id), row);
  }
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  return [...byId.values()]
    .filter((r) => !DEAD_SOURCES.has(norm(r.source).toLowerCase()))
    .filter((r) => norm(r.date_key) && norm(r.date_key) < today)
    .filter((r) => {
      const comp = norm(r.composition);
      return !comp || comp.includes("사진");
    })
    .sort((a, b) => norm(b.date_key).localeCompare(norm(a.date_key)))
    .map((r) => ({ sid: String(r.id).toLowerCase(), date: norm(r.date_key), place: norm(r.place), composition: norm(r.composition) }));
}

function publicReq(r) {
  const p = r.payload || {};
  return {
    id: r.id,
    sid: p.sid,
    date: p.date,
    place: p.place,
    count: (p.photos || []).length,
    opts: p.opts || {},
    status: p.status,
    results: Array.isArray(p.results) ? p.results : [],
    failed: Number(p.failed || 0),
    created_at: p.created_at,
    done_at: p.done_at || "",
  };
}

async function customerAction(body) {
  const claims = verifySessionToken(body && body.token);
  if (!claims) return { status: 200, json: { ok: false, reason: "invalid_token", message: "다시 로그인해 주세요." } };
  const name = norm(claims.cn);
  const code = norm(claims.cc);
  if (!name && !code) return { status: 200, json: { ok: false, reason: "no_company" } };
  const c = cfg();
  const k = ck(name, code);
  const action = norm(body.action) || "state";

  if (action === "state") {
    await ensureTrial(c, k);
    const [bal, sites, buys, reqs] = await Promise.all([
      balanceOf(c, k),
      ownSites(c, name, code),
      getRows(c, `id=like.nlbuy_%25&payload->>ck=eq.${k}&select=id,payload`),
      getRows(c, `id=like.nlreq_%25&payload->>ck=eq.${k}&select=id,payload`),
    ]);
    const thumbs = sites.length
      ? await getRows(c, `id=in.(${sites.slice(0, 300).map((s) => `nlthumbs_${s.sid}`).join(",")})&select=id,payload`)
      : [];
    const tmap = new Map(thumbs.map((t) => [t.id.slice(9), t.payload || {}]));
    return {
      status: 200,
      json: {
        ok: true,
        company: name,
        balance: bal.balance,
        history: bal.history,
        packs: Object.entries(PACKS).map(([n, price]) => ({ pack: Number(n), price })),
        bank: BANK,
        sites: sites.map((s) => {
          const t = tmap.get(s.sid);
          return Object.assign({}, s, { thumbs: t ? t.status : "", count: t && Array.isArray(t.photos) ? t.photos.length : 0 });
        }),
        purchases: buys
          .map((b) => ({ id: b.id, pack: b.payload.pack, price: b.payload.price, status: b.payload.status, created_at: b.payload.created_at, paid_at: b.payload.paid_at || "" }))
          .filter((b) => b.status !== "deleted")
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
        requests: reqs
          .filter((r) => (r.payload || {}).sig === sign(c.key, reqSigText(r.id, r.payload || {})))
          .map(publicReq)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
      },
    };
  }

  if (action === "thumbs") {
    const sid = norm(body.sid).toLowerCase();
    const sites = await ownSites(c, name, code);
    const site = sites.find((s) => s.sid === sid);
    if (!site) return { status: 200, json: { ok: false, message: "이 현장을 찾지 못했습니다." } };
    const got = await getRows(c, `id=eq.nlthumbs_${sid}&select=id,payload`);
    let p = got.length ? got[0].payload || {} : null;
    const stale = p && p.status === "error" && Date.now() - Date.parse(p.at || 0) > 10 * 60e3;
    if (!p || stale) {
      p = { sid, company: name, code, date: site.date, place: site.place, status: "requested", photos: [], at: new Date().toISOString() };
      await putRows(c, [{ id: `nlthumbs_${sid}`, payload: p }]);
    }
    return { status: 200, json: { ok: true, sid, status: p.status, message: p.msg || "", photos: Array.isArray(p.photos) ? p.photos : [] } };
  }

  if (action === "request") {
    const sid = norm(body.sid).toLowerCase();
    const photos = [...new Set((Array.isArray(body.photos) ? body.photos : []).map(norm).filter(Boolean))];
    if (!photos.length) return { status: 200, json: { ok: false, message: "사진을 골라 주세요." } };
    if (photos.length > MAX_PER_REQUEST) return { status: 200, json: { ok: false, message: `한 번에 ${MAX_PER_REQUEST}장까지 신청할 수 있어요.` } };
    const sites = await ownSites(c, name, code);
    const site = sites.find((s) => s.sid === sid);
    if (!site) return { status: 200, json: { ok: false, message: "이 현장을 찾지 못했습니다." } };
    const t = await getRows(c, `id=eq.nlthumbs_${sid}&select=id,payload`);
    const have = new Set(((t[0] && t[0].payload && t[0].payload.photos) || []).map((x) => x.n));
    if (photos.some((n) => !have.has(n))) return { status: 200, json: { ok: false, message: "사진 목록이 바뀌었어요. 새로고침 후 다시 골라 주세요." } };
    const bal = await balanceOf(c, k);
    if (bal.balance < photos.length) {
      return { status: 200, json: { ok: false, reason: "balance", balance: bal.balance, message: `남은 횟수가 ${bal.balance}회예요. 쿠폰을 구매해 주세요.` } };
    }
    const id = `nlreq_${rid()}`;
    const payload = {
      ck: k, company: name, code, sid, date: site.date, place: site.place, photos,
      opts: { furniture: !!(body.opts && body.opts.furniture), sun: !!(body.opts && body.opts.sun) },
      status: "queued", results: [], created_at: new Date().toISOString(),
    };
    payload.sig = sign(c.key, reqSigText(id, payload));
    await putRows(c, [ledgerRow(c, k, "req", id.slice(6), -photos.length, `자연광 ${photos.length}장 · ${site.date}`), { id, payload }]);
    return { status: 200, json: { ok: true, id, balance: bal.balance - photos.length } };
  }

  if (action === "buy") {
    const pack = Number(body.pack);
    if (!PACKS[pack]) return { status: 200, json: { ok: false, message: "쿠폰 종류를 골라 주세요." } };
    const pending = await getRows(c, `id=like.nlbuy_%25&payload->>ck=eq.${k}&payload->>status=eq.pending&select=id`);
    if (pending.length >= 3) return { status: 200, json: { ok: false, message: "입금 확인을 기다리는 구매가 이미 있어요." } };
    const id = `nlbuy_${rid()}`;
    await putRows(c, [{ id, payload: { ck: k, company: name, code, pack, price: PACKS[pack], status: "pending", created_at: new Date().toISOString() } }]);
    return { status: 200, json: { ok: true, id, pack, price: PACKS[pack], bank: BANK } };
  }

  if (action === "buy_cancel") {
    const id = norm(body.id);
    const got = await getRows(c, `id=eq.${encodeURIComponent(id)}&select=id,payload`);
    const p = got[0] && got[0].payload;
    if (!p || p.ck !== k || p.status !== "pending") return { status: 200, json: { ok: false, message: "취소할 수 없는 구매예요." } };
    p.status = "deleted";
    p.deleted_at = new Date().toISOString();
    await putRows(c, [{ id, payload: p }]);
    return { status: 200, json: { ok: true } };
  }

  return { status: 400, json: { ok: false, message: "알 수 없는 요청" } };
}

async function adminAction(body) {
  if (!verifyAdminToken(body && body.adminToken)) return { status: 200, json: { ok: false, reason: "admin_auth", message: "관리자 로그인이 필요합니다." } };
  const c = cfg();
  const action = norm(body.action);
  if (action === "admin_list") {
    const [buys, reqs] = await Promise.all([
      getRows(c, `id=like.nlbuy_%25&select=id,payload`),
      getRows(c, `id=like.nlreq_%25&select=id,payload&order=updated_at.desc&limit=60`),
    ]);
    return {
      status: 200,
      json: {
        ok: true,
        purchases: buys
          .map((b) => Object.assign({ id: b.id }, b.payload))
          .filter((b) => b.status !== "deleted")
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
        requests: reqs.map((r) => Object.assign(publicReq(r), { company: (r.payload || {}).company || "" })),
      },
    };
  }
  const id = norm(body.id);
  const got = await getRows(c, `id=eq.${encodeURIComponent(id)}&select=id,payload`);
  const p = got[0] && got[0].payload;
  if (!p || !id.startsWith("nlbuy_")) return { status: 200, json: { ok: false, message: "구매 신청을 찾지 못했습니다." } };
  const ref = id.slice(6);
  if (action === "admin_confirm") {
    if (p.status === "paid") return { status: 200, json: { ok: true, already: true } };
    p.status = "paid";
    p.paid_at = new Date().toISOString();
    await putRows(c, [ledgerRow(c, p.ck, "buy", ref, Number(p.pack), `${p.pack}회권 구매(입금확인)`), { id, payload: p }]);
    return { status: 200, json: { ok: true } };
  }
  if (action === "admin_unconfirm") {
    await delRow(c, `nlledger_${p.ck}_buy_${ref}`);
    p.status = "pending";
    delete p.paid_at;
    await putRows(c, [{ id, payload: p }]);
    return { status: 200, json: { ok: true } };
  }
  if (action === "admin_cancel") {
    if (p.status === "paid") return { status: 200, json: { ok: false, message: "입금확인된 구매는 먼저 확인 취소를 눌러 주세요." } };
    p.status = "deleted";
    p.deleted_at = new Date().toISOString();
    await putRows(c, [{ id, payload: p }]);
    return { status: 200, json: { ok: true } };
  }
  return { status: 400, json: { ok: false, message: "알 수 없는 요청" } };
}

async function handleNaturalLightRequest(body) {
  const action = norm(body && body.action);
  if (action.startsWith("admin_")) return adminAction(body);
  return customerAction(body || {});
}

module.exports = { handleNaturalLightRequest, ck, sign, ledgerSigText, reqSigText, TRIAL, PACKS };
