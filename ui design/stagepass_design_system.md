---
name: "StagePass Design System"
description: "A crisp, contemporary event-discovery and ticket-booking design system pairing deep indigo authority with vibrant violet accents, soft off-white surfaces, and clean geometric typography."
---

## Overview

StagePass bridges professional SaaS reliability with modern live-entertainment energy. The interface is built for two distinct audiences: event-goers discovering concerts, conferences, and workshops with effortless ticket checkout, and operations administrators managing event inventory, seat capacity, and booking activity.

The visual style is **Corporate / Modern** with editorial clarity: generous whitespace, crisp surface hierarchy over a soft off-white canvas (`#FCF8FE`), deep midnight-indigo primary actions (`#0E054A` / `#241F5E`), vibrant violet secondary highlights (`#712AE2`), and electric blue interactive accents (`#2563EB`). Every screen maintains predictable structure, clear status indicators, and accessible contrast.

## Colors

The palette is anchored in deep midnight indigo for primary navigation and high-priority actions, vibrant violet for featured highlights and secondary CTAs, and electric blue for active filters and focus states. Status colors (green, amber, red) are reserved strictly for booking states, seat availability, and form validation.

- **Primary (`#0E054A` / `#241F5E`):** Authoritative deep indigo for primary buttons, active navigation states, and brand identity.
- **Secondary (`#712AE2`):** Vibrant violet for featured badges, promotional highlights, and secondary actions.
- **Accent (`#2563EB`):** Electric blue for interactive links, focus rings, and selected filter indicators.
- **Surfaces (`#FCF8FE` to `#FFFFFF`):** Soft off-white page canvas with pure white elevated cards and subtle tonal container steps.
- **Semantic Status:** Green (`#15803D`) for confirmed bookings and available seats; Amber (`#B45309`) for low-seat warnings and pending/started states; Red (`#BA1A1A`) for sold-out badges, cancellations, and destructive/error states.

```yaml
colors:
  accent: "#2563EB"
  on-accent: "#FFFFFF"
  accent-container: "#DBEAFE"
  on-accent-container: "#1E3A8A"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#0E054A"
    on-primary: "#FFFFFF"
    primary-container: "#241F5E"
    on-primary-container: "#E3DFFF"
    secondary: "#712AE2"
    on-secondary: "#FFFFFF"
    secondary-container: "#F3EEFF"
    on-secondary-container: "#3F008E"
    tertiary: "#003EA8"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#DBE1FF"
    on-tertiary-container: "#00174B"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FCF8FE"
    on-background: "#1C1B1F"
    surface: "#FCF8FE"
    surface-dim: "#DCD9DF"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F6F2F8"
    surface-container: "#F1ECF3"
    surface-container-high: "#EBE7ED"
    surface-container-highest: "#E5E1E7"
    on-surface: "#1C1B1F"
    surface-variant: "#E5E1ED"
    on-surface-variant: "#474650"
    outline: "#787681"
    outline-variant: "#C8C5D1"
    inverse-surface: "#313035"
    inverse-on-surface: "#F3EFF6"
    inverse-primary: "#C5C0FF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#C5C0FF"
    on-primary: "#2C2866"
    primary-container: "#241F5E"
    on-primary-container: "#E3DFFF"
    secondary: "#D2BBFF"
    on-secondary: "#3F008E"
    secondary-container: "#6001D1"
    on-secondary-container: "#F3EEFF"
    tertiary: "#B4C5FF"
    on-tertiary: "#002A78"
    tertiary-container: "#002367"
    on-tertiary-container: "#DBE1FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131317"
    on-background: "#E5E1E7"
    surface: "#131317"
    surface-dim: "#131317"
    surface-bright: "#3A383D"
    surface-container-lowest: "#0E0E12"
    surface-container-low: "#1C1B1F"
    surface-container: "#201F24"
    surface-container-high: "#2A292E"
    surface-container-highest: "#353439"
    on-surface: "#E5E1E7"
    surface-variant: "#474650"
    on-surface-variant: "#C8C5D1"
    outline: "#928F9B"
    outline-variant: "#474650"
    inverse-surface: "#E5E1E7"
    inverse-on-surface: "#313035"
    inverse-primary: "#5B5798"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

StagePass pairs **Alata** for crisp, geometric display and section headlines with **Instrument Sans** for clean, highly legible UI copy and form labels, and **Red Hat Mono** for event codes, booking references, and tabular pricing.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 48px
    fontWeight: 400
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Alata"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop screens use a 1280px max-width centered container with 24px–32px horizontal page padding and a 12-column responsive CSS grid. Admin views pair a persistent 256px left sidebar on desktop with a collapsible drawer on tablet/mobile. Cards and form sections follow a strict 4px/8px spacing rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface stepping (`surface` `#FCF8FE` -> `surface-container-low` `#F6F2F8` -> `surface-container-lowest` `#FFFFFF` for elevated cards) paired with crisp `1px` `outline-variant` borders (`#C8C5D1`) and subtle ambient shadows (`0 2px 8px rgba(14, 5, 74, 0.05)`) on interactive cards and modals. Avoid heavy drop shadows or glassmorphism blur.

## Shapes

Rounded corners communicate approachability while preserving SaaS precision. Buttons and inputs use `8px` (`DEFAULT`), event cards and modals use `12px` (`md`) to `16px` (`lg`), and status badges and category pills use `9999px` (`full`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and purposeful: interactive hover/focus states resolve in `120ms`, while drawers and confirmation dialogs enter smoothly in `220ms` with deceleration easing. Only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Clear, trustworthy, and energetic without hype. Use direct, helpful language ("Book 2 Tickets", "18 seats remaining", "Cancellation window closed").
- **Capitalisation:** Sentence case for body copy, form labels, and helper text; Title Case for event titles, navigation links, and primary action buttons.
- **Terminology:** Consistently use **Event**, **Venue**, **Event Code**, **Available Seats**, **Booking Reference**, and **Tickets**.
- **Numbers & Dates:** Format prices with currency symbols and tabular numerals (`$49.00`), dates as `Oct 24, 2026 · 7:30 PM`, and codes in monospace (`EVT-1042`, `BK-88291`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
