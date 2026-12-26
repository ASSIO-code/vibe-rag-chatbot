---
name: "Grounding Desk — Enterprise RAG Design System"
description: "Crisp light-mode enterprise knowledge assistant design system pairing geometric sans, Korean humanist sans, and monospace utility tags with emerald-slate framing."
---

## Overview

**Grounding Desk** is a high-trust enterprise knowledge assistant and RAG document management system built for compliance-oriented corporate teams. The visual language balances calm, near-white reading surfaces with crisp structural borders and deep emerald framing bands that anchor navigation and primary actions.

- **Brand Personality:** Grounded, transparent, and decisive — every AI answer is visibly anchored to verifiable internal documents, and every admin state is scannable at a glance.
- **Target Audience:** Corporate employees querying HR, security, and finance policies alongside knowledge administrators maintaining the internal document corpus.
- **Design Style:** Crisp light-ground operational minimalism with structured hairline borders, tactile rounded-square action controls, and monospace utility metadata.

## Colors

The palette pairs a near-white cool neutral canvas with deep forest-emerald primary framing and a warm terracotta secondary accent for key highlights and active states. Functional status colors (success, warning, error, info) remain strictly reserved for document processing states, validation, and feedback.

- **Primary (`#004828`):** Deep forest emerald used for primary CTAs, active navigation framing, and user message anchors.
- **Secondary (`#A73918`):** Warm terracotta used sparingly for active citation highlights and admin attention markers.
- **Surfaces:** Layered cool-white (`#FFFFFF`, `#F7F9FF`, `#ECF4FF`, `#E5EFFB`) to separate the fixed sidebar, main reading/workspace pane, and nested cards without heavy shadows.

```yaml
colors:
  accent: "#A73918"
  success: "#166534"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  info: "#1D4ED8"
  on-info: "#FFFFFF"
  info-container: "#DBEAFE"
  on-info-container: "#1E3A8A"
  light:
    primary: "#004828"
    on-primary: "#FFFFFF"
    primary-container: "#15613B"
    on-primary-container: "#FFFFFF"
    primary-tint: "#E6F4EC"
    on-primary-tint: "#00391F"
    secondary: "#A73918"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFEDE8"
    on-secondary-container: "#601500"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7F9FF"
    on-background: "#131D25"
    surface: "#F7F9FF"
    surface-dim: "#D1DBE7"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#ECF4FF"
    surface-container: "#E5EFFB"
    surface-container-high: "#DFE9F5"
    surface-container-highest: "#D9E4EF"
    on-surface: "#131D25"
    on-surface-variant: "#404941"
    outline: "#707A71"
    outline-variant: "#CBD5DF"
    inverse-surface: "#28313A"
    inverse-on-surface: "#E8F2FE"
  dark:
    primary: "#8ED6A6"
    on-primary: "#00391F"
    primary-container: "#15613B"
    on-primary-container: "#91DAAA"
    primary-tint: "#0D2B1D"
    on-primary-tint: "#A9F3C1"
    secondary: "#FFB5A0"
    on-secondary: "#601500"
    secondary-container: "#8A2403"
    on-secondary-container: "#FFA085"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0A141C"
    on-background: "#D9E4EF"
    surface: "#0A141C"
    surface-dim: "#0A141C"
    surface-bright: "#303A43"
    surface-container-lowest: "#060F17"
    surface-container-low: "#131D25"
    surface-container: "#172129"
    surface-container-high: "#212B34"
    surface-container-highest: "#2C363F"
    on-surface: "#D9E4EF"
    on-surface-variant: "#BFC9BF"
    outline: "#89938A"
    outline-variant: "#404941"
    inverse-surface: "#D9E4EF"
    inverse-on-surface: "#28313A"
```

## Typography

A three-role typographic hierarchy tailored for bilingual Korean/English enterprise reading and dense operational metadata:
- **Headline (`Albert Sans` + Korean fallback):** Clean geometric sans for page titles, section headers, and greeting prompts.
- **Body (`Noto Sans KR`):** High-legibility Korean and Latin humanist sans for AI answers, chat history, and form inputs.
- **Mono (`Spline Sans Mono`):** Crisp monospace utility voice exclusively for citation tags, document versions, status badges, timestamps, and tabular metrics. Avoid using monospace for multi-sentence narrative copy.

```yaml
typography:
  display-md:
    fontFamily: "Albert Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Albert Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Albert Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Albert Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans KR"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans KR"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans KR"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Noto Sans KR"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
```

## Layout & Spacing

The application uses a responsive **Sidebar + Main Workspace** shell:
- **Desktop (`>= 1024px`):** A fixed `280px` left navigation sidebar on `surface-container-low` paired with a fluid main workspace (`surface`) constrained to `max-w-4xl` for chat reading comfort and `max-w-6xl` for the admin document console.
- **Mobile (`< 1024px`):** The left sidebar collapses into an off-canvas slide-over drawer triggered by a top header hamburger button. Admin tables reflow into scannable stacked cards, and bottom inputs/chips wrap cleanly with minimum `44px` touch targets.
- **Spacing Scale:** Built on a strict `4px` base step (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface stepping** and **crisp 1px structural hairline borders** (`outline-variant`) rather than heavy drop shadows. Elevated overlays (such as the mobile navigation drawer and citation popovers) use a clean `surface-container-lowest` (`#FFFFFF`) background with a crisp `1px` border and a subtle scrim (`bg-on-surface/30`) behind the drawer.

## Shapes

Panels and containers use consistent rounded-square geometry (`8px` to `12px`), while interactive keycap-style buttons, citation tags, and filter chips use `6px` to `8px` radii for a tactile, precision-tool feel. Full pills (`9999px`) are reserved strictly for status indicator dots and compact counter badges.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, fast, and strictly functional. Button hovers and chip selections respond within `100ms`, while mobile drawers slide in smoothly over `220ms` using deceleration easing. Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and `color`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  drawer-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  drawer-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, factual, and polite Korean corporate prose (`해요체` for conversational assistant guidance, concise noun-ending labels for admin controls and badges). Never invent or guess answers when internal documents lack evidence; explicitly state that no supporting document was found and recommend contacting the responsible department.
- **Terminology:** Consistently use `사내 지식`, `근거 문서`, `새 대화`, `지식 관리(어드민)`, `반영 완료`, `분할·임베딩 처리 중`.
- **Action Labels:** Use clear verb phrases (`새 대화 시작`, `문서 등록하기`, `버전 교체`, `테스트 질의 실행`, `채팅으로 돌아가기`).
- **Numbers & Dates:** Format dates as `YYYY.MM.DD` and versions as `v1.0` in monospace `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
