# Stargap v1 설계 문서

- **승인 일시**: `2026-12-03`
- **원본 기획서**: `/Users/syous/AppFactory/plans/stargap-spec.md`
- **테스트 등급**: `L3` (`redesign: true`, 신규 앱 전체 화면 구현 및 독립 UI/UX 검수 3회)
- **출시 범위**: Google Play 프로덕션 공개 (`public_live`)

## 화면별 설계 기준

1. **Today (`PlayWorkspace`)**: 오늘의 Star Battle 퍼즐을 바로 풀고 완료한다. 상단 1줄 상태 바 + 중앙 정사각 보드(`360×640`에서 무스크롤) + 하단 4버튼 툴바(`Undo`, `Mode`, `Hint`, `Reset`). 첫 실행 시 3개 미니 격자 그림 규칙 카드 제공.
2. **Practice (`PracticeScreen`)**: 4단계(`Easy`, `Medium`, `Hard`, `Expert`) 무제한 오프라인 연습. 진행 중 보드 이어하기 배너와 난이도별 시각 격자 아이콘·기록 표시.
3. **Archive (`ArchiveScreen`)**: 월간 달력(최근 7일 무료, 7일 이전 보상형 해금), 3 KPI(스트릭·완료 수·무힌트율), 어제 스트릭 복구 배너, 난이도별 평균 시간 막대 그래프(데이터 없을 시 정직한 빈 상태).
4. **Settings (`SettingsModal`)**: `Auto-×`, 충돌 강조, 타이머, 진동, 3종 테마, 15개 언어, JSON 백업/복원, UMP 광고 프라이버시, 전체 삭제.

## 시각 방향 — Celestial Editorial Paper
- Light 기본 `#FAF8F3` 종이색 + `#172033` 잉크 + `#B8750A` 금박 별, Dark `#0E1526` 천문대 남색 + `#F5C451` 금빛.
- 색맹 대응 10종 파스텔 영역 틴트 + 2.5px 굵은 잉크 영역 경계 + 충돌 `!` 표식.
