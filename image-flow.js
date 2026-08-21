export async function prepareItemImage({
  item,
  state,
  requestImage,
  waitForImage,
  findItem,
  applyFallback,
  setStatus,
  renderAll,
}) {
  state.isGenerating = true;
  item.status = "generating";
  item.generationError = "";
  renderAll();
  setStatus("장면 상태를 확인하는 중...", "busy");

  const result = await requestImage(item.text, state.useAiImages);
  const current = findItem(item.id);
  if (!current) return;

  if (!result.ok && result.kind === "optional-disabled") {
    applyFallback(current);
    state.isGenerating = false;
    setStatus("기본 그림으로 문장을 이어 갔어요.", "success");
    renderAll();
    return;
  }

  if (!result.ok) {
    current.status = "failed";
    current.imageSource = "none";
    current.imageUrl = "";
    current.generationError = result.error || "이미지 생성에 실패했습니다.";
    state.isGenerating = false;
    setStatus("문장은 저장되었어요. 그림은 다시 시도할 수 있습니다.", "danger");
    renderAll();
    return;
  }

  const loaded = await waitForImage(result.imageUrl);
  if (loaded) {
    current.status = "ready";
    current.imageSource = result.source || "ai";
    current.imageUrl = result.imageUrl;
    current.generationError = "";
    setStatus("기차 칸과 장면이 준비되었어요.", "success");
  } else {
    current.status = "failed";
    current.imageSource = "none";
    current.imageUrl = "";
    current.generationError = "이미지를 표시하지 못했습니다.";
    setStatus("문장은 저장되었어요. 기본 그림이나 재시도를 선택해 주세요.", "danger");
  }
  state.isGenerating = false;
  renderAll();
}
