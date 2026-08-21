import { createStorybookHtml } from "./storybook.js";

function safeFileName(value) {
  return String(value || "별빛 모둠")
    .replace(/[<>"'`]/g, "")
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .replace(/\s+/g, "-") || "별빛-모둠";
}

export function downloadStorybook({ alias, story, reflection, generatedAt, statusElement }) {
  if (!story.length) return;
  const html = createStorybookHtml({ alias, story, reflection, generatedAt });
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFileName(alias)}-이야기책.html`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
  statusElement.textContent = "이야기책 파일을 준비했어요.";
  statusElement.dataset.tone = "success";
}
