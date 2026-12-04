# Google Play 배포 운영 기준 — Stargap

- **패키지명**: `com.seorilabs.stargap`
- **유형 / 카테고리**: 무료 게임 · 퍼즐 (`Puzzle`), Play Billing 없음, 광고 포함(`예`)
- **기본 언어 및 현지화**: `en-US` 기본 + `ko-KR`, `ja-JP`, `de-DE` 스토어 등록정보, 앱 UI 15개 언어
- **서명**: 앱 전용 업로드 키스토어 + Google Play 앱 서명 (`compileSdk 37`, `targetSdk 36`, `minSdk 29`)
- **배포 파이프라인**: `Initialize Release Version Ledger` → `Release Tag` → `Deploy Google Play (internal)` → 승인 범위 실기기 검수 → `Promote Google Play (production)`
- **개인정보처리방침**: `https://www.seorilabs.com/privacy/`
- **지원 연락처**: `cs@seorilabs.com` / `https://www.seorilabs.com`
- **정책 선언**: Data Safety (`play-store/policy/data-safety.csv`), IARC 콘텐츠 등급, 대상 연령(일반 13+ 비아동), 광고 포함, 판매자 상태 완료 후 제출
