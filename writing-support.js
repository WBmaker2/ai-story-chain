export const SUPPORT_GROUPS = [
  {
    id: "character",
    label: "인물",
    options: [
      { id: "curious-child", label: "호기심 많은 아이", fragment: "호기심 많은 아이가" },
      { id: "lost-robot", label: "길을 잃은 로봇", fragment: "길을 잃은 로봇이" },
      { id: "cloud-cat", label: "구름을 모으는 고양이", fragment: "구름을 모으는 고양이가" },
    ],
  },
  {
    id: "setting",
    label: "배경",
    options: [
      { id: "rainbow-tunnel", label: "무지개 터널", fragment: "무지개 터널에서" },
      { id: "moon-library", label: "달빛 도서관", fragment: "달빛 도서관에서" },
      { id: "windy-island", label: "바람이 부는 섬", fragment: "바람이 부는 섬에서" },
    ],
  },
  {
    id: "problem",
    label: "문제 상황",
    options: [
      { id: "vanished-road", label: "길이 사라짐", fragment: "길이 갑자기 사라졌어요." },
      { id: "lost-object", label: "중요한 물건을 잃음", fragment: "중요한 물건을 잃어버렸어요." },
      { id: "stopped-time", label: "시간이 멈춤", fragment: "시간이 갑자기 멈췄어요." },
    ],
  },
];

export const CHECK_ITEMS = [
  { id: "continuity", label: "앞 문장의 인물이나 대상과 이어지나요?" },
  { id: "change", label: "장소나 시간의 변화가 드러나나요?" },
  { id: "action", label: "새로운 행동이나 문제가 생겼나요?" },
];

function createChecks() {
  return Object.fromEntries(CHECK_ITEMS.map((item) => [item.id, false]));
}

function insertFragment(current, fragment, start, end) {
  const before = current.slice(0, start);
  const after = current.slice(end);
  const prefix = before && !/\s$/.test(before) ? " " : "";
  const suffix = after && !/^\s/.test(after) ? " " : "";
  const inserted = `${prefix}${fragment}${suffix}`;
  return { value: `${before}${inserted}${after}`, cursor: before.length + inserted.length };
}

export function createWritingSupport({ choicesRoot, statusElement, checksRoot, checklistStatus, sentenceInput, escapeHtml, onChange }) {
  const supportState = { selected: {}, checks: createChecks() };

  function renderChoices() {
    const selectedLabels = [];
    choicesRoot.innerHTML = SUPPORT_GROUPS.map((group) => {
      const selectedId = supportState.selected[group.id];
      const selectedOption = group.options.find((option) => option.id === selectedId);
      if (selectedOption) selectedLabels.push(`${group.label}: ${selectedOption.label}`);
      return `<fieldset class="support-group"><legend>${escapeHtml(group.label)}</legend><div class="support-options">${group.options.map((option) => `<button class="support-option" type="button" data-support-group="${group.id}" data-support-id="${option.id}" aria-pressed="${String(option.id === selectedId)}">${escapeHtml(option.label)}</button>`).join("")}</div></fieldset>`;
    }).join("");
    statusElement.textContent = selectedLabels.length ? selectedLabels.join(" · ") : "단서를 골라 문장의 시작을 만들어 보세요.";
  }

  function renderChecks() {
    const checkedCount = CHECK_ITEMS.filter((item) => supportState.checks[item.id]).length;
    checksRoot.innerHTML = CHECK_ITEMS.map((item) => `<label class="continuity-item"><input type="checkbox" data-check-id="${item.id}" ${supportState.checks[item.id] ? "checked" : ""} /><span>${escapeHtml(item.label)}</span></label>`).join("");
    checklistStatus.textContent = checkedCount === CHECK_ITEMS.length ? "세 가지 확인을 마쳤어요." : `${checkedCount}/${CHECK_ITEMS.length}개 확인 · 모두 체크하면 문장을 추가할 수 있어요.`;
  }

  function render() {
    renderChoices();
    renderChecks();
  }

  function isComplete() {
    return CHECK_ITEMS.every((item) => supportState.checks[item.id]);
  }

  function resetChecks() {
    supportState.checks = createChecks();
    renderChecks();
  }

  function focusFirstIncomplete() {
    const first = checksRoot.querySelector("input:not(:checked)");
    first?.focus();
  }

  choicesRoot.addEventListener("click", (event) => {
    const button = event.target.closest("[data-support-id]");
    if (!button) return;
    const group = SUPPORT_GROUPS.find((item) => item.id === button.dataset.supportGroup);
    const option = group?.options.find((item) => item.id === button.dataset.supportId);
    if (!group || !option) return;
    supportState.selected[group.id] = option.id;
    const result = insertFragment(sentenceInput.value, option.fragment, sentenceInput.selectionStart, sentenceInput.selectionEnd);
    sentenceInput.value = result.value;
    sentenceInput.focus();
    sentenceInput.setSelectionRange(result.cursor, result.cursor);
    renderChoices();
    onChange();
  });

  checksRoot.addEventListener("change", (event) => {
    const checkbox = event.target.closest("[data-check-id]");
    if (!checkbox) return;
    supportState.checks[checkbox.dataset.checkId] = checkbox.checked;
    renderChecks();
    onChange();
  });

  render();
  return { render, isComplete, resetChecks, focusFirstIncomplete };
}
