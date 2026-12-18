/**
 * 농협 입금 알림(폰 앱 「입금알림」) → app_state bankdep_* 기록. 12-18 사장님 「너가 만들어줘」
 *   POST /api/bank-notify   헤더 x-bank-key: <열쇠>   JSON { text, title?, src: "sms"|"noti", at?: ms, evt?: 고유값, test? }
 * 규칙
 *  - 입금이 아니면(출금 등) 저장하지 않는다.
 *  - 입금자명·금액·시각만 저장한다. 계좌번호·잔액은 가린 글(masked)만 남긴다(문구가 바뀌었을 때 고치는 용도).
 *  - 같은 입금이 문자와 앱 알림 두 길로 오면 한 줄로 합친다. 같은 길로 같은 분에 두 번 오면 두 줄(같은 금액을 두 번 보낸 경우).
 *  - 입금처리는 하지 않는다. 사이트 입금 탭에서 사장님이 확인 버튼을 눌러야 처리된다.
 */
const crypto = require("crypto");
const TOKEN_SHA256 = "c181b1bac520c5cb8b13a5caceb151980f697f9bea60af1b3cca80ba69228cf2"; // 원문 열쇠는 ~/schedule-site/.env BANK_NOTIFY_TOKEN (커밋 금지)

const norm = (v) => String(v || "").trim().replace(/^"|"$/g, "");
function sb() {
  const url = norm(process.env.SUPABASE_URL), key = norm(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error("SUPABASE env missing");
  return { url, h: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" } };
}
const ACCOUNT = /[0-9*]{2,}(?:-[0-9*]+){1,4}/g;
function maskText(raw) {
  return String(raw || "").replace(/\s+/g, " ").replace(ACCOUNT, "<계좌>").replace(/잔액\s*[-0-9,]+\s*원?/g, "잔액<가림>").trim().slice(0, 200);
}
function parseDeposit(raw, atMs) {
  const s = String(raw || "").replace(/\s+/g, " ").trim();
  const flat = s.replace(/입출금/g, " ");
  const isDeposit = /입금/.test(flat) && !/출금|입금\s*취소|입금취소/.test(flat);
  const noBal = flat.replace(/잔액\s*[-0-9,]+\s*원?/g, " ");
  const m = noBal.match(/입금\s*([0-9][0-9,]*)\s*원/) || noBal.match(/([0-9][0-9,]*)\s*원\s*입금/) || noBal.match(/([0-9][0-9,]*)\s*원/);
  const amount = m ? Number(m[1].replace(/,/g, "")) : 0;
  // 시각: 글 안의 「12/18 15:37」(한국 시각) → 없으면 폰이 받은 시각
  let at = Number(atMs) > 0 ? new Date(Number(atMs)) : new Date();
  const t = noBal.match(/(\d{1,2})[\/.](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (t) {
    const kst = new Date(at.getTime() + 9 * 3600e3);
    let y = kst.getUTCFullYear();
    let d = new Date(Date.UTC(y, Number(t[1]) - 1, Number(t[2]), Number(t[3]) - 9, Number(t[4]), Number(t[5] || 0)));
    if (d.getTime() - at.getTime() > 2 * 86400e3) d = new Date(Date.UTC(y - 1, Number(t[1]) - 1, Number(t[2]), Number(t[3]) - 9, Number(t[4]), Number(t[5] || 0)));
    if (Math.abs(d.getTime() - at.getTime()) < 3 * 86400e3) at = d;
  }
  // 입금자명: 알려진 조각(은행 이름·금액·날짜·시각·계좌·잔액)을 걷어 내고 남는 글
  let rest = noBal
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[0-9][0-9,]*\s*원/g, " ")
    .replace(/\d{1,2}[\/.]\d{1,2}\s+\d{1,2}:\d{2}(?::\d{2})?/g, " ")
    .replace(/\d{1,2}:\d{2}(?::\d{2})?/g, " ")
    .replace(ACCOUNT, " ")
    .replace(/NH\s*(농협|올원뱅크|스마트뱅킹|콕뱅크|뱅킹|Bank)?|농협은행|농협|올원뱅크|스마트뱅킹|콕뱅크/gi, " ")
    .replace(/전자금융|알림|입금|잔액|페이모아통장|통장|님으로부터|님이|[|·:]/g, " ")
    .replace(/\s+/g, " ").trim();
  const payer = rest.replace(/^[-,.\s]+|[-,.\s]+$/g, "").slice(0, 30);
  return { isDeposit, amount, payer, at: at.toISOString() };
}

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  let body = {};
  try { body = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}"); } catch (_) { body = {}; }
  const token = norm(req.headers["x-bank-key"]);
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  if (!token || !crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(TOKEN_SHA256))) {
    res.status(401).json({ ok: false, message: "unauthorized" }); return;
  }
  const src = body.src === "noti" ? "noti" : "sms";
  const raw = [body.title, body.text].filter(Boolean).join(" ").slice(0, 500);
  const p = parseDeposit(raw, body.at);
  if (body.test) { res.status(200).json({ ok: true, status: "test", parsed: { isDeposit: p.isDeposit, amount: p.amount, payer: p.payer, at: p.at } }); return; }
  if (!p.isDeposit || !(p.amount > 0)) { res.status(200).json({ ok: true, status: "ignored" }); return; }
  const evt = String(body.evt || "").slice(0, 60) || crypto.randomBytes(8).toString("hex");
  try {
    const { url, h } = sb();
    const q = `${url}/rest/v1/app_state?id=like.bankdep_%25&payload->>amount=eq.${p.amount}&select=id,payload&order=id.desc&limit=40`;
    const near = (await (await fetch(q, { headers: h })).json()) || [];
    const same = (Array.isArray(near) ? near : []).filter((r) => r.payload && r.payload.payer === p.payer && Math.abs(Date.parse(r.payload.at) - Date.parse(p.at)) <= 4 * 60e3);
    if (same.some((r) => r.payload.srcs && r.payload.srcs[src] === evt)) { res.status(200).json({ ok: true, status: "duplicate" }); return; }
    const other = same.filter((r) => !(r.payload.srcs && r.payload.srcs[src])).sort((a, b) => String(a.id).localeCompare(String(b.id)))[0];
    if (other) { // 다른 길(문자↔앱 알림)로 이미 들어온 같은 입금 → 합침
      const payload = { ...other.payload, srcs: { ...(other.payload.srcs || {}), [src]: evt } };
      await fetch(`${url}/rest/v1/app_state?id=eq.${encodeURIComponent(other.id)}`, { method: "PATCH", headers: { ...h, Prefer: "return=minimal" }, body: JSON.stringify({ payload }) });
      res.status(200).json({ ok: true, status: "merged" }); return;
    }
    const stamp = new Date(Date.parse(p.at) + 9 * 3600e3).toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
    const id = `bankdep_${stamp}_${crypto.randomBytes(3).toString("hex")}`;
    const payload = { payer: p.payer, amount: p.amount, at: p.at, src, srcs: { [src]: evt }, masked: maskText(raw), state: "new", receivedAt: new Date().toISOString() };
    const up = await fetch(`${url}/rest/v1/app_state`, { method: "POST", headers: { ...h, Prefer: "return=minimal" }, body: JSON.stringify([{ id, payload }]) });
    if (!up.ok) { res.status(500).json({ ok: false, message: "save failed" }); return; }
    res.status(200).json({ ok: true, status: "saved", amount: p.amount, payer: p.payer });
  } catch (e) {
    res.status(500).json({ ok: false, message: String((e && e.message) || e) });
  }
};
module.exports.parseDeposit = parseDeposit;
module.exports.maskText = maskText;
