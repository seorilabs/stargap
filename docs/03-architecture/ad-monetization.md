# AdMob 광고 수익화 및 빈도 가드 정책 — Stargap

`@seorilabs/app-core@0.1.4`의 `AdFrequencyGuard`와 `@seorilabs/app-mobile-kit@0.1.4`의 `useAppBootstrap`·`AnchoredBanner`를 사용한다. 실운영 AdMob ID는 GitHub 저장소 변수로만 주입하고 코드에 커밋하지 않는다.

## 배치별 규칙

| 포맷 | 배치 ID | 동작 및 가드 |
| --- | --- | --- |
| 하단 적응형 배너 | `anchored_banner` | 하단 3탭 바 아래 구분선으로 분리 배치. 보드·조작 버튼과 겹치지 않음. |
| 보상형 동영상 | `rewarded_logic_hint` | 일 1회 무료 논리 힌트 소진 후 추가 단계별 힌트 해금 |
| 보상형 동영상 | `rewarded_archive_day` | 최근 7일 무료 구간 이전의 과거 데일리 퍼즐 영구 해금 |
| 보상형 동영상 | `rewarded_streak_repair` | 어제 놓친 데일리 퍼즐의 연속 기록 1회 복구 |
| 전면 광고 | `interstitial_puzzle_complete` | 퍼즐 완료 후 다음 퍼즐 전환 시에만 요청. 첫 세션 면제, 2회+ 완료, 120초 쿨다운, 보상형 완료 후 180초 유예. **풀이 중 노출 금지.** |
| 앱 오프닝 | `app_open_resume` | 첫 세션 면제, 30초+ 백그라운드 복귀 시에만 호출, UTC 일 최대 2회, 30분 쿨다운, 보상형·공유 시트 복귀 직후 자동 억제 |

- **UMP 동의**: 앱 시작 시 `syncConsent()` 호출. 동의 재설정 필요 지역에서는 설정의 `Ad Privacy Choices`에서 동의 양식을 다시 열 수 있다.
