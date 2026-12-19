# 이남경, 콘텐츠 & 시스템 기획 포트폴리오

정적 HTML / CSS / JavaScript 웹 포트폴리오입니다. 빌드 도구 없이 파일을 그대로
올리면 동작하며, GitHub Pages에 바로 배포할 수 있습니다.

## 작업실 체험

홈의 핵심 역량과 실무 포트폴리오 사이에서 캐릭터를 바꾸고 소품을 배치합니다.
조작 화면은 `prototypes/small-workshop/`에 있습니다.

마이룸 시안의 조작 방식만 참고했습니다. 방, 가구, 캐릭터는 포트폴리오용으로 제작했습니다.
생성 프롬프트와 파일 해시는 `assets/images/workshop-demo/provenance.json`에 있습니다.

이력서, 경력 기술서, 미공개 프로젝트 PDF는 각 HTML에서 생성합니다.
Fire Vow, Project_Taimanin Squad, 포스트모템은 별도 상세 문서 생성기를 사용합니다.
PDF에서는 본문과 연락처를 읽을 수 있고, 웹 페이지에서 다운로드와 외부 이동을 제공합니다.

```powershell
python scripts/build_profile_pdfs.py
python scripts/build_project_detail_pdfs.py
python scripts/generate_practical_portfolio_pdf.py pdf
```

홈의 전체 자료 ZIP은 화이트모드 PDF와 편집 가능한 화이트모드 PPTX를 담습니다.
연출 슬라이드를 갱신할 때는 `node scripts/build_character_presentation.mjs --theme light`로
화이트모드 PPTX를 만들고, 문서 갱신을 마친 뒤 `python scripts/build_portfolio_zip.py`로
다운로드 파일을 다시 만듭니다.

## 구조

```
web/
├── index.html                  홈 (프로필, 역량, 경력, 프로젝트, 문서, 연락)
├── resume.html                 이력서
│
├── projects/
│   ├── fire-vow.html           Fire Vow: Dark Fantasy 상세
│   └── project-taimanin-squad.html  Project_Taimanin Squad 시스템 & 전투 설계 상세
│
├── documents/
│   ├── career.html             경력 기술서
│   ├── postmortem.html         포스트모템
│   ├── combat-module-table.html      전투 모듈 테이블
│   ├── combat-presentation.html 캐릭터 연출
│   ├── turn-limit-damage-measure.html   턴 제한 피해 측정 콘텐츠
│   ├── tower.html              타워 시스템 설계와 UI 프로토타입
│   └── tower-ui.html           이전 타워 UI 주소 연결
│
├── assets/
│   ├── css/
│   │   ├── tokens.css          색, 타이포, 여백, 모션 토큰 (테마 정의 포함)
│   │   ├── global.css          리셋, 레이아웃, 공통 컴포넌트
│   │   ├── home.css            홈 전용 레이아웃
│   │   ├── project.css         상세, 문서 페이지 레이아웃
│   │   ├── wiki.css            실무 포트폴리오, 타워 UI 보조 스타일
│   │   ├── combat-presentation.css 캐릭터 연출 16:9 레이아웃
│   │   └── print.css           인쇄 전용 스타일
│   │
│   ├── js/
│   │   ├── theme.js            다크 / 화이트 테마 전환과 저장
│   │   ├── main.js             내비게이션, 섹션 추적, PDF 링크, 인쇄
│   │   ├── motion.js           스크롤 등장 효과
│   │   ├── lightbox.js         이미지 확대 보기
│   │   └── webgl/              홈 성채, 지형, 기사, 매, 카메라와 연출
│   │
│   ├── images/                 문서용 스크린샷, 아트
│   └── icons/                  파비콘
│
├── pdf/
│   ├── dark/                   다크 모드 PDF
│   └── light/                  화이트 모드 PDF
│
└── pptx/                       캐릭터 연출 편집본
```

## 문서 연결 방식

각 문서 행을 선택하면 웹에서 읽을 수 있습니다. 화이트모드 PDF와 PPTX는 홈의 전체 자료 ZIP에서 받습니다.

| 문서 | 웹 버전 | 원본 PDF |
| --- | --- | --- |
| 이력서 | `resume.html` | `pdf/{테마}/resume.pdf` |
| 경력 기술서 | `documents/career.html` | `pdf/{테마}/career.pdf` |
| Project_Taimanin Squad | `projects/project-taimanin-squad.html` | `pdf/{테마}/project-taimanin-squad.pdf` |
| Fire Vow | `projects/fire-vow.html` | `pdf/{테마}/fire-vow.pdf` |
| 미공개 프로젝트 | `projects/unreleased-project.html` | `pdf/{테마}/unreleased-project.pdf` |
| 포스트모템 | `documents/postmortem.html` | `pdf/{테마}/postmortem.pdf` |
| 전투 모듈 테이블 | `documents/combat-module-table.html` | `pdf/{테마}/combat-module-table.pdf` |
| 캐릭터 연출 | `documents/combat-presentation.html` | `pdf/{테마}/combat-presentation.pdf`, `pptx/combat-presentation.pptx` |
| 턴 제한 피해 측정 콘텐츠 | `documents/turn-limit-damage-measure.html` | `pdf/{테마}/turn-limit-damage-measure.pdf` |
| 타워 시스템 & UI | `documents/tower.html` | `pdf/{테마}/tower.pdf` |

위 다섯 문서의 PDF도 기존 포트폴리오와 같은 16:9 형식으로 다크, 화이트 두 판을 제공합니다.

## 디자인 규칙

**폰트 크기는 다섯 단계만 사용합니다.** 그 외의 차이는 굵기, 색, 자간, 대소문자로
표현하고, 새로운 크기를 만들지 않습니다.

| 단계 | 토큰 | 쓰임 |
| --- | --- | --- |
| 타이틀 | `--fs-title` | 이름, 페이지 제목 |
| 제목 | `--fs-heading` | 섹션 제목, 큰 수치 |
| 소제목 | `--fs-sub` | 카드 제목, 리드 문장 |
| 설명 | `--fs-body` | 본문, 설명 |
| 태그 | `--fs-tag` | 태그, 라벨, 캡션 |

테마는 같은 토큰 이름에 다른 값을 주는 방식으로만 구현합니다. 스타일시트를 테마별로
복제하지 않습니다.

## 캐시

CSS, JS 링크에는 `?v=15` 같은 버전이 붙어 있습니다. GitHub Pages가 파일을 10분간
캐시하기 때문에, 이게 없으면 수정해도 옛날 화면이 그대로 보입니다.

홈 화면의 3D 모델을 바꿀 때는 `scene.js`에서 해당 모듈의 버전을 올리고
`index.html`에서도 `scene.js`의 버전을 올립니다.

## 로컬에서 확인하기

```bash
python -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 엽니다. `file://`로 직접 열면 히어로 배경
(ES 모듈)이 동작하지 않습니다. 이 경우에도 CSS 폴백 배경이 대신 표시되므로 나머지
화면은 정상입니다.

## GitHub Pages 배포

이 `web/` 폴더의 내용을 저장소 루트에 올린 뒤 Settings → Pages에서 브랜치를
지정합니다. 별도의 빌드 단계는 없습니다.

## 외부 의존성

- **Pretendard** (jsDelivr) — 한글 본문 서체. 로드에 실패하면 시스템 서체로 대체됩니다.
- **Three.js 0.169.0**은 `assets/js/vendor/three.r169.min.js`에 포함했습니다.
  같은 폴더에 원본 패키지의 라이선스를 보관합니다.

## 캐릭터 연출

- `documents/combat-presentation.html#motion`에서 Three.js로 만든 3D 시안을 재생합니다. 웹 전용이며 PDF, PPTX의 세 장 기획서는 그대로 유지합니다.
- `assets/js/combat/gesture.js`의 손목 키와 팔 역운동학으로 손끝 위치를 정합니다. 머리카락, 소매, 치맛자락, 무릎 동작은 같은 재생 시간에 맞춰 본을 움직입니다. 웹에서 직접 계산하는 시안이며 Unity의 애니메이션 파일은 사용하지 않습니다.
- 달과 운해 배경은 생성한 원화 `assets/images/combat-presentation-v2/cloud-court.webp`를 사용합니다. 캐릭터, 적, 무기, 바닥과 이펙트는 별도로 렌더링합니다.
- 환영검 방출, 전투 상태, 상태이상 순으로 22.2초간 재생합니다. 재생 막대와 속도 조절로 적중 후 1초 유지, 디졸브와 대기 복귀 시점을 확인할 수 있습니다. 1초 유지 외의 상세 타이밍은 웹 시안 기준입니다.
- 드래그나 좌우 방향키로 카메라를 회전하고 Home 키로 시점을 되돌립니다. 확대 화면은 Esc 키로 닫습니다. 동작 줄이기 설정에서는 재생 버튼으로 시작합니다.

## 홈 성채

- 홈에서 성채가 처음 보이면 설계 3.6초, 작업 4.8초, 검증 5.6초 순으로 총 14초간 자동 재생합니다.
- 꼭대기 깃발을 누르면 매가 날아갑니다. 성문을 누르면 여기사가 등장하고, 등불이나 빛나는 창문을 누르면 성채의 불빛이 두 번 깜빡입니다.
- 나무를 누르면 해당 나무에 불이 붙습니다. 불꽃과 불씨가 사라지면 연기가 걷히고 4.5초 후 원래 모습으로 돌아옵니다.
- 홈 주소 뒤에 `?scene=fire#citadel`을 붙이면 오른편 나무에서 화재 연출을 재생합니다. `fire` 대신 `hawk`, `knight`, `lights`, `design`, `build`, `verify`를 지정할 수 있습니다.
- 나머지 건물과 받침대를 누르면 전체 연출을 다시 볼 수 있고, 재생 중 다시 누르면 중단됩니다. 전체 연출을 시작하거나 직접 조작한 시점부터 3분을 셉니다.
- 매는 검증 단계에서 날아오고, 대기 중에도 15~26초 간격으로 다시 나타납니다.
- 성채 위의 설계, 작업, 검증을 눌러 원하는 단계만 볼 수 있습니다. 설계에서는 와이어프레임을 360도로 보여줍니다.
- 작업을 누르면 지형이 솟아오르고 다리와 계단이 놓입니다. 폭포에서 물이 흐르고 나무가 자란 뒤 성벽과 탑, 지붕, 깃발이 차례로 완성됩니다.
- 검증을 누르면 성에 불이 들어오고 여기사가 은빛 갈기의 말을 타고 계단을 내려와 다리에서 검을 듭니다.
- 가로 드래그와 좌우 방향키로 회전합니다. Home 키는 시점을 초기화하고 Esc 키는 재생을 종료합니다.
- 성채가 화면을 벗어나거나 탭이 숨겨져도 3분은 계속 흐릅니다. 그동안 화면 갱신은 멈춥니다. 고정 메뉴 아래에 성채 영역이 10% 이상 보일 때 이미 3분이 지났으면 한 번만 재생하고, 아직 시간이 남았으면 남은 시간만 기다립니다. 동작 줄이기 설정에서는 자동 재생을 끄고 직접 선택한 단계의 정지 장면을 표시합니다.
- WebGL 2를 지원하지 않거나 데이터 절약 모드인 경우 `assets/images/citadel-dark.webp` 또는 `citadel-light.webp`를 표시합니다. 두 파일은 같은 시점에서 테마별로 렌더링한 투명 이미지입니다.
- 이력서와 상세 문서에서는 3D 배경을 로드하지 않습니다.
