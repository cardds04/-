/**
 * Vercel Serverless: POST /api/customer-write
 *
 * 고객 포털 쓰기 — 세션 토큰을 검증해 "본인 업체 행"에만 쓰기를 허용한다.
 * 자세한 동작은 lib/customer-write-logic.cjs 참고.
 *
 * body = { action, token, ... }
 *   - action="upsert_schedules": { rows: [...] }
 *   - action="delete_schedule":  { scheduleId }
 *   - action="hold_payment":     { scheduleId }
 *
 * 환경 변수:
 *  - SUPABASE_URL                (필수)
 *  - SUPABASE_SERVICE_ROLE_KEY   (필수)
 *  - CUSTOMER_SESSION_SECRET     (권장; 없으면 SERVICE_ROLE 로 서명 검증)
 */
const { handleCustomerWriteRequest } = require("../lib/customer-write-logic.cjs");

function readJsonBody(req, maxLen = 1 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxLen) {
        reject(new Error("요청 본문이 너무 큽니다."));
      }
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
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "POST만 지원합니다." });
    return;
  }

  try {
    const body =
      req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)
        ? req.body
        : await readJsonBody(req);
    // 열어 둔 구버전 접수창은 AI+ 제작비까지 촬영 금액에 담아 보낸다.
    // 새 접수창과 같은 모양으로만 정규화하고 기존 결제 보존과 권한 확인은 공통 로직에 맡긴다.
    if (body?.action === "upsert_schedules" && Array.isArray(body.rows)) {
      for (const row of body.rows) {
        const memo = String(row?.memo || "");
        if (!memo.includes("【AI+ 설명형 영상 신청 +10만원】") || memo.includes("【AI+ 별도정산】")) continue;
        if (row.coupon_used || row.payment_payer || row.payment_date || row.payment_status !== "미입금") continue;
        const fee = memo.includes("【AI+ 숏폼 5편 추가 +5만원】") ? 150000 : 100000;
        const amount = Number(row.payment_amount);
        if (!Number.isSafeInteger(amount) || amount < fee) continue;
        row.payment_amount = amount === fee ? "" : String(amount - fee);
        row.memo = memo + " 【AI+ 별도정산】";
      }
    }
    const out = await handleCustomerWriteRequest(body);
    res.status(out.status).json(out.json);
  } catch (e) {
    console.error("[api/customer-write]", e);
    res.status(500).json({ ok: false, error: e?.message || "서버 오류" });
  }
};
