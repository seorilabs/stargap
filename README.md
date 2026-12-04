# Stargap

**Stargap** is a 100% offline daily Star Battle logic puzzle app (`1★` Queens-style grids and `2★` Two Not Touch grids) built with Clean Architecture (`packages/product-core`) and Expo React Native (`apps/mobile`).

- **Package ID**: `com.seorilabs.stargap`
- **Offline-first (`OPS = 0`)**: 364 mathematically verified unique-solution daily seeds × 8 dihedral symmetries (8+ years of worldwide daily puzzles without a server) plus an on-device conflict-guided unique-solution practice generator.
- **Core Features**:
  - Daily puzzle with weekday difficulty ramp (`6×6 1★` Monday → `10×10 2★` Sunday)
  - 4-tier unlimited practice mode (`Easy`, `Medium`, `Hard`, `Expert`)
  - Drag-to-mark `×`, smart `Auto-×` preserving manual marks, real-time conflict flags, infinite Undo
  - 7-step educational logic hint engine (explains the deduction rule and highlights supporting cells)
  - Monthly archive calendar (7 days free + rewarded permanent unlock), daily streak & repair, spoiler-free share card, local SQLite JSON backup/restore
- **Localization**: 15 languages (`en`, `ko`, `ja`, `de`, `fr`, `es`, `pt-BR`, `it`, `nl`, `pl`, `tr`, `id`, `vi`, `zh-Hans`, `zh-Hant`)
- **Monetization & Telemetry**: Free + AdMob (`@seorilabs/app-core@0.1.4`, `@seorilabs/app-mobile-kit@0.1.4`, `@seorilabs/expo-release-plugin@0.1.4`), UMP consent, no Play Billing, Zero-Firebase for the first 90 days.

## Commands

```bash
pnpm install
pnpm run check
pnpm run check:release
pnpm run prepare:android
```
