# 릴리즈 체크리스트 — Stargap

- [x] `init:app`으로 slug(`stargap`)·앱 이름(`Stargap`)·패키지명(`com.seorilabs.stargap`) 치환 완료
- [x] Stargap 전용 아이콘(`icon.png`, `adaptive-icon.png`)과 스플래시(`splash-icon.png`) 제작·교체 완료
- [x] `packages/product-core`에 유일 해 솔버, 364개 내장 데일리 시드 뱅크, 4단계 연습 생성기, 8단계 논리 힌트 엔진 및 단위 테스트(`9/9`) 구현 완료
- [x] 스타터 `App.tsx`를 Celestial Editorial Paper 테마 기반 Stargap 3탭 UI(오늘의 퍼즐·무제한 연습·달력/통계·설정)로 완전 교체
- [x] 15개 언어 UI 번역 키(149개) 일치 및 `pnpm run check`·`pnpm run check:release` 통과
- [x] 독립 UI/UX 검수 3회(3회차 PASS, NAS1dual 39개 SHA-256 이관) 및 PR #1(`a6e59c3c`) 병합 + 독립 개발 환경 E2E(`7/7 PASS`) 완료
- [x] Play Console 앱(`4973183177580156502`, `Seori Apps` `5547060480954653351`) 생성, 전용 업로드 키스토어 발급·암호화 백업·복원 검증, GCP WIF 및 GitHub 시크릿·변수 등록 완료
- [x] AdMob Android 앱·4개 광고 단위 생성 및 `Stargap Android GDPR` UMP 메시지 `게시됨` 확인
- [x] Play 스토어 등록정보(4개 언어·아이콘·피처 그래픽·폰 4장·7인치 2장·10인치 2장, API readback `ok: true`) 및 12/12 앱 설정·정책 선언·퍼즐 카테고리·178개 국가/지역 완료
- [x] `Release Tag`(`v1.0.0`, `47249221647`) → `Deploy Google Play`(`47249853269`)로 `versionCode: 1`(SHA-256 `c49ddaa4...`) AAB 빌드 및 내부 테스트 `completed` 업로드 완료
- [x] 별도 기기 사용 승인(`2026-12-04T16:15:39+09:00`) 후 `SM-N960N` Google Play Store(`com.android.vending`) 정식 설치본에서 `foundation: true` 3항목 독립 실기기 QA `PASS` (35개 원본 NAS1dual SHA-256 이관)
- [x] `before-release` L3 근거 검증 통과 및 `Promote Google Play`(`47290715828`) + Play Console 프로덕션 전체 출시 심사 제출 완료 (**제출 ID `1`**, `2026-12-04 16:46 KST`, 상태 **`검토 중`**, 관리형 게시 OFF)
- [ ] Google Play 심사 승인, 자동 공개 확인, AdMob 스토어 연결 및 공개 스토어 라이브 스모크 확인 (`release/market-launch-state.json` 추적)
