# 배포 가이드

이 프로젝트는 Python 표준 라이브러리만 사용하는 교육용 협업 글쓰기 앱입니다. LLM API 키가 없어도 고정 쓰기 발판과 기본 그림으로 핵심 활동을 끝낼 수 있습니다.
서버는 `index.html`과 분리된 정적 모듈을 서빙하고, `POST /api/generate-image`는 선택 기능인 장면 이미지만 처리합니다.

## 이미지 생성 흐름

1. 기본: 기본 그림
   - 외부 서비스 없이 글쓰기와 이야기책 저장을 진행합니다.
2. 선택: Pollinations.ai
   - 학생이 `AI 장면 그림 사용`을 선택했을 때만 요청합니다.
   - API 키가 필요 없습니다.
   - `PROMPT_PREFIX`, `POLLINATIONS_WIDTH`, `POLLINATIONS_HEIGHT`로 조정합니다.
3. 서버 fallback: Hugging Face Inference API
   - `HUGGINGFACE_TOKEN`이 설정되어 있을 때만 사용합니다.
   - 서버에서 Pollinations.ai 호출이 실패하면 Hugging Face로 재시도합니다.
   - 모든 외부 서비스가 실패해도 문장 저장과 기본 그림 선택은 중단되지 않습니다.

## 환경변수

필수 환경변수는 없습니다.

선택 환경변수:

- `PROMPT_PREFIX`: 이미지 생성 프롬프트 앞부분
- `POLLINATIONS_WIDTH`: 이미지 너비, 기본값 `512`
- `POLLINATIONS_HEIGHT`: 이미지 높이, 기본값 `512`
- `HUGGINGFACE_TOKEN`: Hugging Face fallback용 Access Token
- `HUGGINGFACE_MODEL`: Hugging Face 모델, 기본값 `runwayml/stable-diffusion-v1-5`
- `MAX_REQUEST_BYTES`: API 요청 본문 최대 크기, 기본값 `8192`
- `MAX_SENTENCE_CHARS`: 문장 최대 길이, 기본값 `500`
- `IMAGE_REQUEST_TIMEOUT_SECONDS`: 외부 이미지 요청 타임아웃, 기본값 `60`
- `MAX_IMAGE_BYTES`: 이미지 응답 최대 크기, 기본값 `4194304`
- `APP_BASE_URL`: 배포 URL 기록용 선택값

## Render 배포

1. GitHub 저장소를 Render에 연결합니다.
2. `New +` -> `Blueprint`를 선택합니다.
3. 저장소의 `render.yaml`을 사용해 배포합니다.
4. 필요하면 Render Variables에 선택 환경변수를 추가합니다.
5. Hugging Face fallback을 사용하려면 `HUGGINGFACE_TOKEN`을 Secret으로 추가합니다.

`render.yaml`은 기본적으로 다음 값을 설정합니다.

- `PROMPT_PREFIX`
- `POLLINATIONS_WIDTH=512`
- `POLLINATIONS_HEIGHT=512`

## Railway 배포

1. `New Project` -> `Deploy from GitHub repo`를 선택합니다.
2. Start command를 `python3 server.py`로 설정합니다.
3. 필요한 Variables를 추가합니다.
   - `PROMPT_PREFIX`
   - `POLLINATIONS_WIDTH=512`
   - `POLLINATIONS_HEIGHT=512`
   - `HUGGINGFACE_TOKEN=<hf-token>` 선택

## 로컬 확인

```bash
cd "/Volumes/ External Drive 256G/Dev2/codex/ai-story-chain"
python3 server.py
```

- 접속: `http://127.0.0.1:4173`
- 헬스체크: `http://127.0.0.1:4173/healthz`

## 정적 호스팅

GitHub Pages처럼 Python 서버가 없는 정적 호스팅에서는 기본 그림이 기본값입니다.
학생이 AI 장면 그림을 선택하면 브라우저가 Pollinations.ai를 직접 요청하며, 이 경우 서버 측 Hugging Face fallback과 요청 제한은 동작하지 않습니다.
외부 서비스가 실패하면 문장은 보존되고 기본 그림으로 이어갈 수 있습니다.

## GitHub Pages 배포

정적 학습 화면은 GitHub Pages에서 제공합니다.

배포 주소: https://wbmaker2.github.io/ai-story-chain/

Pages에서는 `index.html`, `styles.css`, `app.js`, 안전 검토·날짜·쓰기 발판 모듈, 이미지·내보내기 모듈과 `favicon.svg`를 정적 산출물로 배포합니다.
