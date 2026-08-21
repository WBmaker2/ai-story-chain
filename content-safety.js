export const MAX_SENTENCE_CHARS = 200;

const BLOCKED_RULES = [
  { pattern: /(?:죽여|살해|폭탄|총으로|칼로\s*찔|자해)/i, message: "안전한 장면으로 바꿔 써 주세요." },
  { pattern: /(?:19금|성인물|음란|혐오|차별|비하)/i, message: "서로 존중하는 표현으로 바꿔 써 주세요." },
  { pattern: /(?:\b01[016789][- .]?\d{3,4}[- .]?\d{4}\b|\b\d{6}[- .]?\d{7}\b)/, message: "전화번호나 주민등록번호는 넣지 않아요." },
  { pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, message: "이메일 주소는 넣지 않아요." },
  { pattern: /https?:\/\/|www\./i, message: "인터넷 주소는 넣지 않아요." },
];

const REVIEW_RULES = [
  { pattern: /(?:실제\s*(?:인물|사람)|유명인|진짜\s*사람)/i, message: "실존 인물 표현은 교사와 함께 확인해 주세요." },
  { pattern: /(?:우리\s*(?:집|학교)|내\s*(?:주소|전화|이메일)|이름은)/i, message: "개인정보가 드러나지 않는지 교사와 확인해 주세요." },
];

export function validateSentence(value) {
  const text = String(value || "").trim();
  if (!text) return { ok: false, message: "문장을 먼저 입력해 주세요." };
  if (text.length > MAX_SENTENCE_CHARS) return { ok: false, message: `${MAX_SENTENCE_CHARS}자 안에서 써 주세요.` };

  const blocked = BLOCKED_RULES.find((rule) => rule.pattern.test(text));
  if (blocked) return { ok: false, message: blocked.message };

  const review = REVIEW_RULES.find((rule) => rule.pattern.test(text));
  return { ok: true, needsReview: Boolean(review), reviewReason: review?.message || "" };
}
