const IMAGE_TIMEOUT_MS = 30000;

function buildPollinationsUrl(sentence) {
  const prefix = "cute storybook illustration for elementary school children, kind characters, bright paper texture, scene: ";
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prefix + sentence)}?width=512&height=512&nologo=true`;
}

function isStaticHost() {
  return location.protocol === "file:" || location.hostname.endsWith("github.io");
}

function friendlyImageError(error) {
  if (error?.name === "AbortError") return "이미지 서비스 응답 시간이 길어졌습니다.";
  return "외부 이미지 서비스를 사용할 수 없습니다.";
}

export async function requestImage(sentence, useAiImages) {
  if (!useAiImages) return { ok: false, kind: "optional-disabled" };
  if (isStaticHost()) return { ok: true, imageUrl: buildPollinationsUrl(sentence), source: "ai" };

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), IMAGE_TIMEOUT_MS);
  try {
    const response = await fetch("/api/generate-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sentence }),
      signal: controller.signal,
    });

    if (response.status === 404 || response.status === 405) {
      return { ok: true, imageUrl: buildPollinationsUrl(sentence), source: "ai" };
    }

    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.imageDataUrl) {
      if (response.status === 422) return { ok: false, kind: "safety", error: "안전 검토가 필요한 문장이라 그림 요청을 중단했습니다." };
      return { ok: false, kind: "service", error: "이미지 서비스가 장면을 준비하지 못했습니다." };
    }
    return { ok: true, imageUrl: body.imageDataUrl, source: "ai" };
  } catch (error) {
    return { ok: false, kind: "service", error: friendlyImageError(error) };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function waitForImage(source) {
  return new Promise((resolve) => {
    const image = new Image();
    const timeoutId = window.setTimeout(() => resolve(false), IMAGE_TIMEOUT_MS);
    image.onload = () => { window.clearTimeout(timeoutId); resolve(true); };
    image.onerror = () => { window.clearTimeout(timeoutId); resolve(false); };
    image.src = source;
  });
}
