# 지표 및 Firebase 정책 — Stargap

- **출시 후 90일간 Zero-Firebase**: Firebase SDK(Auth·Firestore·Analytics·Crashlytics)를 포함하지 않는다.
- **관측 수단**:
  - 버전·빌드별 비정상 종료, ANR, 설치·유지율: Google Play Console Android Vitals
  - 광고 단위별 노출·채움률·eCPM: AdMob Console
- **2단계 확장 조건**: 90일 선별 기준(일 오가닉 설치 10명+ 또는 우상향 수익 신호) 통과 시에만 `@seorilabs/app-mobile-kit`의 `useAppBootstrap({ analytics })`에 공용 Analytics-Lite 어댑터를 연결한다.
