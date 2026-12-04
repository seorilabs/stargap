# 릴리즈 체크리스트 — Stargap

- [x] `init:app`으로 slug(`stargap`)·앱 이름(`Stargap`)·패키지명(`com.seorilabs.stargap`) 치환 완료
- [x] Stargap 전용 아이콘(`icon.png`, `adaptive-icon.png`)과 스플래시(`splash-icon.png`) 제작·교체 완료
- [x] `packages/product-core`에 유일 해 솔버, 364개 내장 데일리 시드 뱅크, 4단계 연습 생성기, 7단계 논리 힌트 엔진 및 단위 테스트 구현 완료
- [x] 스타터 `App.tsx`를 Celestial Editorial Paper 테마 기반 Stargap 3탭 UI(오늘의 퍼즐·무제한 연습·달력/통계·설정)로 완전 교체
- [x] 15개 언어 UI 번역 키(148개) 일치 및 `pnpm run check` 통과
- [ ] 독립 UI/UX 검수 3회 및 독립 개발 E2E 통과, PR 병합
- [ ] Play Console 앱 생성, 전용 업로드 키스토어 백업/복원 및 GitHub `google-play` 환경·시크릿·변수 등록
- [ ] AdMob Android 앱·4개 광고 단위 생성 및 GDPR UMP 메시지 게시
- [ ] Play 스토어 등록정보(4개 언어·아이콘·피처 그래픽·실제 화면 스크린샷) 및 11/11 정책 선언 완료
- [ ] `Release Tag` → `Deploy Google Play`로 `v1.0.0` AAB 빌드 및 내부 테스트 업로드
- [ ] 별도 기기 사용 승인 후 Android 실기기에서 `foundation: true` 3항목 검증
- [ ] `Promote Google Play` 프로덕션 심사 제출, 승인 및 공개 라이브 스모크 확인
