const STATUS_LABELS = {
  generating: "장면 준비 중",
  ready: "AI 장면 준비됨",
  fallback: "기본 그림으로 이어감",
  failed: "AI 장면 실패",
};

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeImageSrc(item) {
  const source = String(item?.imageUrl || "");
  if (source.startsWith("data:image/") || source.startsWith("https://")) {
    return source;
  }
  return "";
}

function imageMarkup(item) {
  const source = safeImageSrc(item);
  if (!source) {
    return `<div class="book-image book-image--empty" aria-label="그림 없음">그림을 준비하지 못했어요</div>`;
  }
  return `<img class="book-image" src="${escapeHtml(source)}" alt="${escapeHtml(item.text)} 장면" />`;
}

export function getStatusLabel(status) {
  return STATUS_LABELS[status] || "확인 필요";
}

export function createStorybookHtml({ alias, story, reflection, generatedAt }) {
  const items = story
    .map(
      (item, index) => `
        <article class="book-page">
          <div class="book-page__number">${index + 1}장 · ${escapeHtml(getStatusLabel(item.status))}</div>
          ${imageMarkup(item)}
          <p>${escapeHtml(item.text)}</p>
        </article>
      `,
    )
    .join("");

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(alias)}의 이야기책</title>
  <style>
    :root { color-scheme: light; font-family: "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; }
    body { margin: 0; color: #263449; background: #f5f7fb; }
    main { width: min(820px, calc(100% - 32px)); margin: 0 auto; padding: 48px 0; }
    header { padding: 32px; background: #fffdf8; border: 1px solid #d9e1ed; border-radius: 18px; }
    h1 { margin: 0 0 8px; font-size: clamp(1.8rem, 5vw, 3.2rem); }
    .meta { margin: 0; color: #617087; }
    .book-page { margin-top: 20px; padding: 20px; background: white; border: 1px solid #d9e1ed; border-radius: 14px; }
    .book-page__number { color: #1769e0; font-weight: 800; font-size: .85rem; }
    .book-page p { margin: 16px 0 0; font-size: 1.25rem; line-height: 1.7; }
    .book-image { display: block; width: 100%; max-height: 360px; object-fit: cover; margin-top: 14px; border-radius: 10px; background: #e9f1ff; }
    .book-image--empty { display: grid; place-items: center; min-height: 180px; color: #617087; }
    .reflection { margin-top: 24px; padding: 24px; background: #e7f5ee; border-radius: 14px; }
    .reflection h2 { margin-top: 0; font-size: 1.15rem; }
    .reflection p { margin-bottom: 0; line-height: 1.6; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(alias)}의 이야기책</h1>
      <p class="meta">상상 톡톡, 이어지는 이야기 기차 · ${escapeHtml(generatedAt)}</p>
    </header>
    ${items || '<p class="book-page">아직 이어진 문장이 없어요.</p>'}
    <section class="reflection">
      <h2>우리 이야기의 변화</h2>
      <p>${escapeHtml(reflection || "아직 성찰 문장이 없어요.")}</p>
    </section>
  </main>
</body>
</html>`;
}
