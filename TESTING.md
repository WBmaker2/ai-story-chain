# 테스트 가이드

## 1. 로컬 설정

```bash
cd "/Volumes/ External Drive 256G/Dev2/codex/ai-story-chain"
cp .env.example .env
```

Pollinations.ai만 사용할 때는 API 키가 필요 없습니다.
Hugging Face fallback을 테스트하려면 `.env`에 `HUGGINGFACE_TOKEN`을 추가합니다.

## 2. 서버 실행

```bash
cd "/Volumes/ External Drive 256G/Dev2/codex/ai-story-chain"
python3 server.py
```

브라우저에서 열기:

- `http://127.0.0.1:4173`

헬스체크:

- `http://127.0.0.1:4173/healthz`

## 3. 자동 테스트

```bash
cd "/Volumes/ External Drive 256G/Dev2/codex/ai-story-chain"
PYTHONPYCACHEPREFIX=/tmp/ai-story-chain-pycache python3 -m unittest test_server -v
```

테스트 범위:

- 루트 페이지가 정상 서빙되는지 확인
- `.env`, Markdown 문서 등 내부 파일이 서빙되지 않는지 확인
- 큰 요청 본문이 `413`으로 거부되는지 확인
- 너무 긴 문장이 이미지 생성 전에 거부되는지 확인
- 분리된 JavaScript 모듈이 모두 정상 서빙되는지 확인
- 안전하지 않은 문장이 이미지 생성 전에 거부되는지 확인
- `PROMPT_PREFIX`와 문장 사이 공백이 유지되는지 확인

## 4. 기능 테스트

1. 학생 모드에서 모둠 별칭을 확인하고 `쓰기 발판`의 인물·배경·문제 상황을 골라 입력 조각이 들어오는지 확인합니다.
2. 이어쓰기 점검표를 3개 중 2개만 체크했을 때 `기차 칸 추가하기`가 비활성화되는지 확인합니다.
3. 세 항목을 모두 체크한 뒤 문장을 추가하고, 제출 후 입력창과 점검표가 초기화되는지 확인합니다.
4. AI 그림을 선택하지 않은 기본 흐름에서 외부 이미지 요청 없이 문장이 `기본 그림으로 이어감` 상태가 되고 타임라인에 남는지 확인합니다.
5. 안전하지 않은 표현을 입력했을 때 제출 버튼이 비활성화되고 안전 안내가 표시되는지 확인합니다.
6. AI 그림을 선택한 뒤 외부 이미지 서비스가 실패하면 문장이 보존되고 `다시 시도`, `기본 그림 사용`이 표시되는지 확인합니다.
7. 교사 모드에서 학생 작업 영역이 숨겨지고 개인정보 검토 문장이 보이는지 확인합니다.
8. 성찰을 입력하고 `이야기책 저장하기`를 눌러 HTML 파일이 내려받아지는지 확인합니다.
9. `업데이트 내역` 버튼의 열기·닫기와 360px 폭에서 가로 잘림이 없는지 확인합니다.

## 5. 브라우저 흐름 확인

Node.js의 `npx`가 있으면 저장소의 브라우저 CLI로 실제 화면을 확인합니다.

```bash
export CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
export PWCLI="$CODEX_HOME/skills/playwright/scripts/playwright_cli.sh"
"$PWCLI" open http://127.0.0.1:4173
"$PWCLI" snapshot
```

확인할 화면 상태: 빈 이야기, 고정 발판 입력, 점검표 제출 잠금·해제·초기화, 기본 그림 완료, 안전 문장 거부, 교사 모드 검토 목록, 업데이트 내역 대화상자, 이야기책 저장 버튼 활성화.

## 6. 문제 해결

- 상태 문구가 `이미지 생성 실패`이면 서버 실행 터미널의 에러 로그를 확인합니다.
- Pollinations.ai 호출이 실패하면 잠시 후 다시 시도하거나 네트워크 연결을 확인합니다.
- Hugging Face 응답이 `401`이면 `HUGGINGFACE_TOKEN`을 확인합니다.
- Hugging Face 응답이 `503`이면 모델 로딩 중일 수 있으니 30-60초 후 다시 시도합니다.
- 요청이 `413`이면 `MAX_REQUEST_BYTES`를 늘리거나 입력 크기를 줄입니다.
- 요청이 `400`이고 문장이 너무 길다는 메시지가 나오면 `MAX_SENTENCE_CHARS`를 조정하거나 문장을 줄입니다.
