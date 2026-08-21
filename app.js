import { getStatusLabel } from "./storybook.js";
import { downloadStorybook } from "./export-storybook.js";
import { prepareItemImage } from "./image-flow.js";
import { requestImage, waitForImage } from "./image-service.js";
import { formatExportDate, formatNow } from "./date-utils.js";
import { MAX_SENTENCE_CHARS, validateSentence } from "./content-safety.js";
import { createWritingSupport } from "./writing-support.js";

const MAX_REFLECTION_CHARS = 300;

const state = {
  mode: "student",
  groupAlias: "별빛 모둠",
  useAiImages: false,
  story: [],
  activeItemId: null,
  isGenerating: false,
  nextId: 1,
  placeholderIndex: 0,
};

const el = {
  groupAlias: document.getElementById("groupAlias"),
  modeButtons: [...document.querySelectorAll("[data-mode]")],
  modeNote: document.getElementById("modeNote"),
  progressBar: document.getElementById("progressBar"),
  stepText: document.getElementById("stepText"),
  nextActionText: document.getElementById("nextActionText"),
  trainTrack: document.getElementById("trainTrack"),
  storyCount: document.getElementById("storyCount"),
  studentWorkspace: document.getElementById("studentWorkspace"),
  teacherPanel: document.getElementById("teacherPanel"),
  reviewList: document.getElementById("reviewList"),
  sentenceInput: document.getElementById("sentenceInput"),
  charCount: document.getElementById("charCount"),
  inputHelp: document.getElementById("inputHelp"),
  supportChoices: document.getElementById("supportChoices"),
  supportStatus: document.getElementById("supportStatus"),
  continuityChecks: document.getElementById("continuityChecks"),
  checklistStatus: document.getElementById("checklistStatus"),
  useAiImages: document.getElementById("useAiImages"),
  addCarBtn: document.getElementById("addCarBtn"),
  statusText: document.getElementById("statusText"),
  visualHolder: document.getElementById("visualHolder"),
  visualCaption: document.getElementById("visualCaption"),
  timelineList: document.getElementById("timelineList"),
  reflectionInput: document.getElementById("reflectionInput"),
  reflectionCount: document.getElementById("reflectionCount"),
  downloadBookBtn: document.getElementById("downloadBookBtn"),
  exportStatus: document.getElementById("exportStatus"),
  bookPreview: document.getElementById("bookPreview"),
  bookPreviewList: document.getElementById("bookPreviewList"),
  historyDialog: document.getElementById("historyDialog"),
  openHistoryButton: document.getElementById("openHistoryButton"),
  closeHistoryButton: document.getElementById("closeHistoryButton"),
};

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function sanitizeAlias(value) {
  const cleaned = String(value || "")
    .replace(/[<>"'`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
  return cleaned || "별빛 모둠";
}

function setStatus(message, tone = "") {
  el.statusText.textContent = message;
  el.statusText.dataset.tone = tone;
}

function setInputHelp(message, tone = "") {
  el.inputHelp.textContent = message;
  el.inputHelp.classList.toggle("is-warning", tone === "danger");
}

function createPlaceholderImage(label, colors) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="620" viewBox="0 0 1000 620">
    <rect width="1000" height="620" fill="${colors[0]}"/>
    <rect y="390" width="1000" height="230" fill="${colors[1]}"/>
    <circle cx="150" cy="130" r="62" fill="#fff7c9"/>
    <path d="M90 420 C220 330 330 360 440 430 S700 520 920 360 L1000 620 H0 Z" fill="#bfe0d2"/>
    <path d="M90 465 H875" stroke="#426b83" stroke-width="14" stroke-linecap="round"/>
    <path d="M150 440 V500 M820 440 V500" stroke="#426b83" stroke-width="8"/>
    <rect x="300" y="335" width="300" height="120" rx="22" fill="#1769e0"/>
    <rect x="340" y="365" width="62" height="42" rx="6" fill="#fffdf8"/>
    <rect x="488" y="365" width="62" height="42" rx="6" fill="#fffdf8"/>
    <text x="500" y="555" text-anchor="middle" font-size="34" font-family="Arial, sans-serif" fill="#263449">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const placeholderImages = [
  createPlaceholderImage("상상 기차가 출발해요", ["#e7f0ff", "#fff0e8"]),
  createPlaceholderImage("다음 장면을 기다려요", ["#e7f5ee", "#e7f0ff"]),
  createPlaceholderImage("친구의 문장이 이어져요", ["#fff0e8", "#fff7c9"]),
];

function pickPlaceholderImage() {
  const image = placeholderImages[state.placeholderIndex % placeholderImages.length];
  state.placeholderIndex += 1;
  return image;
}

function findItem(id) {
  return state.story.find((item) => item.id === Number(id));
}

function safeImageUrl(item) {
  const source = String(item?.imageUrl || "");
  return source.startsWith("data:image/") || source.startsWith("https://") ? source : "";
}

function imageMarkup(item, className = "") {
  const source = safeImageUrl(item);
  if (!source) return `<div class="story-card__media ${className}">${escapeHtml(getStatusLabel(item.status))}</div>`;
  return `<div class="story-card__media ${className}"><img src="${escapeHtml(source)}" alt="${escapeHtml(item.text)} 장면" /></div>`;
}

function statusClass(status) {
  return status === "ready" || status === "fallback" ? `status-badge--${status}` : status === "failed" ? "status-badge--failed" : "";
}

function statusBadge(item) {
  return `<span class="status-badge ${statusClass(item.status)}">${escapeHtml(getStatusLabel(item.status))}</span>`;
}

function storyActions(item) {
  if (item.status !== "failed") return "";
  return `<div class="story-card__actions">
    <button class="small-button" type="button" data-action="retry" data-item-id="${item.id}">다시 시도</button>
    <button class="small-button" type="button" data-action="fallback" data-item-id="${item.id}">기본 그림 사용</button>
  </div>`;
}

function renderTrain() {
  if (!state.story.length) {
    el.trainTrack.innerHTML = `<div class="story-empty">아직 기차 칸이 없어요.<br />첫 문장을 쓰면 이곳에 함께 쌓입니다.</div>`;
    return;
  }

  el.trainTrack.innerHTML = state.story.map((item, index) => `
    <article class="story-card ${item.id === state.activeItemId ? "is-active" : ""}" data-item-id="${item.id}" data-status="${item.status}" tabindex="0" role="button" aria-pressed="${item.id === state.activeItemId}">
      ${imageMarkup(item)}
      <div class="story-card__body">
        <div class="story-card__topline"><span class="story-card__number">${index + 1}칸 · ${escapeHtml(item.time)}</span>${statusBadge(item)}</div>
        <p class="story-card__text">${escapeHtml(item.text)}</p>
        ${item.needsReview && !item.reviewed ? '<span class="status-badge status-badge--failed">교사 확인 필요</span>' : ""}
        ${storyActions(item)}
      </div>
    </article>
  `).join("");
}

function renderTimeline() {
  if (!state.story.length) {
    el.timelineList.innerHTML = `<li class="story-empty">이야기를 시작하면 문장과 상태가 이곳에 기록됩니다.</li>`;
    return;
  }

  el.timelineList.innerHTML = state.story.map((item, index) => `
    <li class="timeline-item">
      <div class="timeline-stamp">${index + 1}칸<br />${escapeHtml(item.time)}</div>
      <div class="timeline-copy">
        <div class="timeline-topline"><strong>${escapeHtml(state.groupAlias)}</strong>${statusBadge(item)}</div>
        <p>${escapeHtml(item.text)}</p>
        ${item.generationError ? `<p class="input-help is-warning">${escapeHtml(item.generationError)}</p>` : ""}
      </div>
    </li>
  `).join("");
}

function renderTeacherPanel() {
  const reviewItems = state.story.filter((item) => item.needsReview && !item.reviewed);
  if (!reviewItems.length) {
    el.reviewList.innerHTML = `<li class="review-empty">현재 확인할 문장이 없습니다.</li>`;
    return;
  }

  el.reviewList.innerHTML = reviewItems.map((item, index) => `
    <li class="review-item">
      <div class="timeline-topline"><strong>${index + 1}건 · ${escapeHtml(item.time)}</strong><span class="status-badge status-badge--failed">확인 필요</span></div>
      <p>${escapeHtml(item.text)}</p>
      <div class="review-item__actions"><span class="input-help">${escapeHtml(item.reviewReason || "표현을 함께 확인해 주세요.")}</span><button class="small-button" type="button" data-review-id="${item.id}">검토 완료</button></div>
    </li>
  `).join("");
}

function renderBookPreview() {
  const hasStory = state.story.length > 0;
  el.bookPreview.hidden = !hasStory;
  el.downloadBookBtn.disabled = !hasStory;
  if (!hasStory) {
    el.bookPreviewList.innerHTML = "";
    return;
  }

  el.bookPreviewList.innerHTML = state.story.map((item, index) => `
    <li class="book-preview-item">
      ${safeImageUrl(item) ? `<img src="${escapeHtml(safeImageUrl(item))}" alt="${escapeHtml(item.text)} 장면" />` : `<div class="story-card__media">${escapeHtml(getStatusLabel(item.status))}</div>`}
      <p><strong>${index + 1}장</strong> · ${escapeHtml(item.text)}</p>
    </li>
  `).join("");
}

function sceneState(title, description, className = "") {
  return `<div class="scene-state ${className}"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(description)}</span></div>`;
}

function renderVisual() {
  const item = findItem(state.activeItemId);
  if (!item) {
    el.visualHolder.innerHTML = sceneState("아직 장면이 없어요", "첫 문장을 추가하면 이곳에서 준비 과정을 확인합니다.");
    el.visualCaption.textContent = "그림은 선택 기능이며, 이야기의 완성 여부와 분리되어 있습니다.";
    return;
  }

  if (item.status === "generating") {
    el.visualHolder.innerHTML = sceneState("장면을 준비하고 있어요", "잠시 기다리는 동안 다음 문장을 생각해 보세요.", "scene-state--loading");
    el.visualCaption.textContent = "생성 중에는 같은 문장을 다시 제출할 수 없습니다.";
    return;
  }

  if (item.status === "failed") {
    el.visualHolder.innerHTML = `${sceneState("AI 장면을 준비하지 못했어요", "문장은 보존되어 있습니다. 다시 시도하거나 기본 그림으로 이어갈 수 있어요.", "scene-state--failed")}<div class="scene-actions"><button class="secondary-button" type="button" data-action="retry" data-item-id="${item.id}">다시 시도</button><button class="primary-button" type="button" data-action="fallback" data-item-id="${item.id}">기본 그림 사용</button></div>`;
    el.visualCaption.textContent = item.generationError || "외부 이미지 서비스에 연결할 수 없습니다.";
    return;
  }

  const source = safeImageUrl(item);
  el.visualHolder.innerHTML = source ? `<img class="scene-stage__image" src="${escapeHtml(source)}" alt="${escapeHtml(item.text)} 장면" />` : sceneState("그림을 준비하지 못했어요", "기본 그림을 선택하면 이야기를 계속할 수 있습니다.");
  el.visualCaption.textContent = item.status === "fallback" ? "기본 그림으로 문장을 이어 갔어요. 나중에 AI 그림을 다시 시도할 수 있습니다." : "장면이 준비되었습니다. 앞 문장과 이어지는 변화를 함께 살펴보세요.";
}

function renderProgress() {
  const completed = state.story.filter((item) => item.status === "ready" || item.status === "fallback").length;
  const hasUnresolved = state.story.some((item) => item.status === "generating" || item.status === "failed");
  const hasReflection = el.reflectionInput.value.trim().length > 0;
  let progress = 20;
  let step = "1단계 · 문장 만들기";
  let next = "다음: 모둠 별칭을 확인하고 첫 문장을 써 보세요.";

  if (completed > 0) {
    progress = 48;
    step = "2단계 · 자연스럽게 이어 쓰기";
    next = hasUnresolved ? "다음: 장면 상태를 확인하고 필요한 문장을 다시 살펴보세요." : "다음: 앞 문장을 읽고 다음 장면의 변화를 써 보세요.";
  }
  if (completed >= 3) {
    progress = 72;
    step = "3단계 · 이야기 연결하기";
    next = "다음: 전체 타임라인을 읽고 이야기의 변화를 찾아보세요.";
  }
  if (hasReflection) {
    progress = 100;
    step = "5단계 · 성찰 남기기";
    next = "완료: 이야기책을 저장하고 모둠의 변화를 나눠 보세요.";
  }

  el.progressBar.style.width = `${progress}%`;
  el.stepText.textContent = step;
  el.nextActionText.textContent = next;
  el.storyCount.textContent = state.story.length ? `${state.story.length}칸 · 준비된 장면 ${completed}개` : "아직 0칸";
}

function renderMode() {
  const teacher = state.mode === "teacher";
  el.studentWorkspace.hidden = teacher;
  el.teacherPanel.hidden = !teacher;
  el.modeNote.textContent = teacher
    ? "교사 모드에서는 검토가 필요한 문장과 전체 흐름을 확인합니다."
    : "학생 모드에서는 문장을 이어 쓰고 그림 상태를 확인합니다.";
  el.modeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
  });
}

function renderAll() {
  renderMode();
  renderTrain();
  renderTimeline();
  renderTeacherPanel();
  renderBookPreview();
  renderVisual();
  renderProgress();
  writingSupport.render();
  updateSubmitButton();
}

function applyFallback(item, reason = "AI 그림을 사용하지 않았습니다.") {
  item.status = "fallback";
  item.imageSource = "basic";
  item.imageUrl = pickPlaceholderImage();
  item.generationError = reason;
}

function runImageFlow(item) {
  return prepareItemImage({ item, state, requestImage, waitForImage, findItem, applyFallback, setStatus, renderAll });
}

async function addSentence() {
  if (state.isGenerating) return;
  const text = el.sentenceInput.value.trim();
  const validation = validateSentence(text);
  if (!validation.ok) {
    setInputHelp(validation.message, "danger");
    setStatus(validation.message, "danger");
    el.sentenceInput.focus();
    return;
  }
  if (!writingSupport.isComplete()) {
    setStatus("이어쓰기 점검 세 가지를 모두 확인해 주세요.", "danger");
    writingSupport.focusFirstIncomplete();
    return;
  }

  const item = {
    id: state.nextId++,
    text,
    time: formatNow(),
    status: "generating",
    imageSource: "pending",
    imageUrl: "",
    generationError: "",
    needsReview: validation.needsReview,
    reviewReason: validation.reviewReason,
    reviewed: false,
  };
  state.story.push(item);
  state.activeItemId = item.id;
  el.sentenceInput.value = "";
  updateInputCount();
  writingSupport.resetChecks();
  setInputHelp(validation.needsReview ? validation.reviewReason : "문장이 저장되었어요. 앞 문장과 이어지는지 확인해요.");
  renderAll();
  await runImageFlow(item);
}

async function retryItem(id) {
  if (state.isGenerating) return;
  const item = findItem(id);
  if (!item) return;
  state.activeItemId = item.id;
  await runImageFlow(item);
}

function useFallback(id) {
  if (state.isGenerating) return;
  const item = findItem(id);
  if (!item) return;
  state.activeItemId = item.id;
  applyFallback(item, "기본 그림을 선택해 글쓰기를 계속합니다.");
  setStatus("기본 그림으로 문장을 이어 갔어요.", "success");
  renderAll();
}

function selectItem(id) {
  const item = findItem(id);
  if (!item) return;
  state.activeItemId = item.id;
  renderAll();
}

function handleStoryInteraction(event) {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    const id = actionButton.dataset.itemId;
    if (actionButton.dataset.action === "retry") retryItem(id);
    if (actionButton.dataset.action === "fallback") useFallback(id);
    return;
  }
  const card = event.target.closest("[data-item-id]");
  if (card) selectItem(card.dataset.itemId);
}

function handleStoryKeydown(event) {
  const card = event.target.closest("[data-item-id]");
  if (!card || event.target.closest("button")) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    selectItem(card.dataset.itemId);
  }
}

function updateInputCount() {
  const count = el.sentenceInput.value.length;
  el.charCount.textContent = `${count}/${MAX_SENTENCE_CHARS}`;
  el.charCount.parentElement.classList.toggle("is-warning", count >= MAX_SENTENCE_CHARS);
}

function updateSubmitButton() {
  const ready = validateSentence(el.sentenceInput.value).ok && writingSupport.isComplete();
  el.addCarBtn.disabled = state.isGenerating || !ready;
  el.addCarBtn.classList.toggle("gi-pulse", !el.addCarBtn.disabled);
}

function updateReflectionCount() {
  el.reflectionCount.textContent = `${el.reflectionInput.value.length}/${MAX_REFLECTION_CHARS}`;
  renderProgress();
  renderBookPreview();
}

function markReviewed(id) {
  const item = findItem(id);
  if (!item) return;
  item.reviewed = true;
  renderAll();
}

function handleDownload() {
  downloadStorybook({
    alias: state.groupAlias,
    story: state.story,
    reflection: el.reflectionInput.value.trim(),
    generatedAt: formatExportDate(),
    statusElement: el.exportStatus,
  });
}

function openHistory() {
  if (typeof el.historyDialog.showModal === "function") el.historyDialog.showModal();
  else el.historyDialog.setAttribute("open", "");
}

function closeHistory() {
  if (typeof el.historyDialog.close === "function") el.historyDialog.close();
  else el.historyDialog.removeAttribute("open");
}

el.modeButtons.forEach((button) => button.addEventListener("click", () => {
  state.mode = button.dataset.mode;
  renderAll();
}));
el.groupAlias.addEventListener("input", () => {
  state.groupAlias = sanitizeAlias(el.groupAlias.value);
  renderTimeline();
  renderProgress();
});
el.sentenceInput.addEventListener("input", () => {
  updateInputCount();
  const validation = validateSentence(el.sentenceInput.value);
  if (el.sentenceInput.value && !validation.ok) setInputHelp(validation.message, "danger");
  else setInputHelp("폭력적 표현, 개인정보, 실존 인물의 이름은 넣지 않아요.");
  updateSubmitButton();
});
el.useAiImages.addEventListener("change", () => {
  state.useAiImages = el.useAiImages.checked;
  setStatus(state.useAiImages ? "AI 장면 그림을 선택했어요." : "기본 그림으로 바로 이어갈 수 있어요.");
});
el.reflectionInput.addEventListener("input", updateReflectionCount);
el.addCarBtn.addEventListener("click", addSentence);
el.downloadBookBtn.addEventListener("click", handleDownload);
el.trainTrack.addEventListener("click", handleStoryInteraction);
el.trainTrack.addEventListener("keydown", handleStoryKeydown);
el.visualHolder.addEventListener("click", handleStoryInteraction);
el.reviewList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-review-id]");
  if (button) markReviewed(button.dataset.reviewId);
});
el.openHistoryButton.addEventListener("click", openHistory);
el.closeHistoryButton.addEventListener("click", closeHistory);
el.historyDialog.addEventListener("click", (event) => {
  if (event.target === el.historyDialog) closeHistory();
});

const writingSupport = createWritingSupport({
  choicesRoot: el.supportChoices,
  statusElement: el.supportStatus,
  checksRoot: el.continuityChecks,
  checklistStatus: el.checklistStatus,
  sentenceInput: el.sentenceInput,
  escapeHtml,
  onChange: () => {
    updateInputCount();
    const validation = validateSentence(el.sentenceInput.value);
    if (el.sentenceInput.value && !validation.ok) setInputHelp(validation.message, "danger");
    else setInputHelp("폭력적 표현, 개인정보, 실존 인물의 이름은 넣지 않아요.");
    updateSubmitButton();
  },
});

state.useAiImages = false;
el.useAiImages.checked = false;
el.groupAlias.value = state.groupAlias;
updateInputCount();
updateReflectionCount();
renderAll();
