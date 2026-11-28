# study-core-app

중1 ~ 예비 고1 기본개념(수학 공식 · 영어 문법 · 국사 흐름) 반복 학습 웹앱. 기획과 로드맵은 [PROJECT_PLAN.md](PROJECT_PLAN.md) 참고.

## 실행 방법

브라우저는 보안상 `index.html`을 더블클릭(file://)으로 열면 JSON을 못 읽습니다. 폴더에서 간단한 로컬 서버를 띄워 주세요.

```powershell
cd study-core-app
python -m http.server 8000
```

그다음 브라우저에서 http://localhost:8000 접속.

## 자료 추가하는 법 (코드 수정 없음)

1. `data/<과목>/` 폴더에 JSON 파일을 만들거나 기존 파일의 `concepts` 배열에 항목을 추가합니다.
2. 새 파일이라면 `data/manifest.json`의 `files` 목록에 경로를 한 줄 추가합니다.

### 공통 필드

| 필드 | 설명 |
|---|---|
| `id` | 고유 ID (예: `m1-prime-factorization`). 학습 기록 저장 키라서 **한번 정하면 바꾸지 말 것** |
| `subject` | `math` / `english` / `history` |
| `grade` | `중1` / `중2` / `중3` / `예비고1` |
| `unit` | 단원명 |
| `title` | 개념 이름 |
| `summary` | 한 줄 핵심 요약 |

### 과목별 필드

- **math:** `formula`(LaTeX), `principle`(성립 원리 1줄), `examples[]`(`problem`, `solution`, LaTeX는 `$...$`로 감싸기), `mistakes[]`
- **english:** `rule`, `pattern[]`(`label`, `form`), `examples[]`(`type`: positive/negative/question, `en`, `ko`, `highlight`), `compare[]`(`point`, `detail`)
- **history:** `period`, `timeline[]`(`year`, `event`), `causality[]`(`id`, `label`, `kind`: cause/event/result), `links[]`(`from`, `to`), `keywords[]`

샘플: `data/math/m1_basic.json`, `data/english/grammar_basic.json`, `data/history/01_ancient.json`
