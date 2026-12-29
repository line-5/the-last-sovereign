# The Last Sovereign

2.5D 국가 경영·역사 시뮬레이션 게임입니다. (v0.08)

## 실행

설치나 빌드 없이 `index.html`을 브라우저로 열면 됩니다.

## 폴더 구조

- `index.html`: 화면 구성
- `css/style.css`: 화면 스타일
- `assets/fonts/`: 글꼴과 라이선스
- `js/`: 게임 코드

| 파일 | 역할 |
|---|---|
| `js/art/harvest-assets.js` | 농작물·광맥·작업 이펙트 픽셀아트 |
| `js/core/setup.js` | DOM 참조, 전역 상태, 공용 그리기 도구 |
| `js/art/nature.js` | 자연환경 오브제 생성기 |
| `js/art/architecture.js` | 건축물 생성기 |
| `js/ui/intro.js` | 즉위·왕 이름 설정 화면 |
| `js/game/pathfinding.js` | 건물 출입구와 이동 경로 |
| `js/game/work-orders.js` | 우선 작업 구역 지정 |
| `js/game/construction.js` | 착공과 완공 |
| `js/game/logistics.js` | 창고와 운송 |
| `js/game/jobs.js` | 일자리 찾기 |
| `js/game/planning.js` | 건물 회전과 도로 연결 |
| `js/render/roads.js` | 도로 그리기 |
| `js/render/wagons.js` | 수레 그리기 |
| `js/render/construction.js` | 건설 현장과 운송 표시 |
| `js/game/economy.js` | 자원, 거주, 외출 |
| `js/game/bureaucracy.js` | 청원 처리와 행정 |
| `js/game/work.js` | 직무 배정과 작업 |
| `js/game/resources.js` | 채집, 재생, 식량 소비 |
| `js/game/time-skip.js` | 시간 넘기기 |
| `js/ui/hud.js` | 상단 정보 표시 |
| `js/ui/council.js` | 왕국 관리 창 |
| `js/ui/build-menu.js` | 건설 도감과 배치 |
| `js/world/nature.js` | 식생·광맥 배치 |
| `js/render/terrain-art.js` | 밭, 광맥, 작업 표시 |
| `js/render/sprites.js` | 자연물 스프라이트와 자원 탐색 |
| `js/world/generate.js` | 지형 생성 |
| `js/game/session.js` | 화면 크기, 새 게임, 선택, 카메라 |
| `js/art/characters.js` | 모듈형 캐릭터 생성기 |
| `js/people/population.js` | 인물 데이터와 건국 가문 |
| `js/people/lifecycle.js` | 출생, 이주, 사망, 계승 |
| `js/people/behavior.js` | 일과, 외형, 상태 |
| `js/ui/records.js` | 주민부와 연대기 |
| `js/render/loop.js` | 매 프레임 갱신과 렌더링 |
| `js/input/controls.js` | 마우스, 터치, 키보드 |
| `js/core/save.js` | 저장과 불러오기 |
| `js/main.js` | 게임 시작점 |

## 개발 시 주의

- ES 모듈이 아닌 일반 스크립트라서 모든 파일이 전역 범위를 공유합니다.
- `index.html`의 `<script>` 순서를 바꾸면 게임이 시작되지 않을 수 있습니다.

## 글꼴

Noto Sans CJK KR 서브셋, SIL Open Font License 1.1 (`assets/fonts/LICENSE.txt`)
