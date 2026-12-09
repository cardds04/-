/**
 * Vercel Serverless: POST /api/natural-light — 고객 「초고화질 자연광 생성하기」 (lib/natural-light-logic.cjs 참고)
 * 고객: { token, action: state|thumbs|request|buy|buy_cancel, ... }
 * 관리자: { adminToken, action: admin_list|admin_confirm|admin_unconfirm|admin_cancel, id }
 */
const { handleNaturalLightRequest } = require("../lib/natural-light-logic.cjs");

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 64 * 1024) reject(new Error("요청 본문이 너무 큽니다."));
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
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "POST만 지원합니다." });
    return;
  }
  try {
    const body = req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body) ? req.body : await readJsonBody(req);
    const out = await handleNaturalLightRequest(body);
    res.status(out.status).json(out.json);
  } catch (e) {
    console.error("[api/natural-light]", e);
    res.status(500).json({ ok: false, message: e?.message || "서버 오류" });
  }
};
