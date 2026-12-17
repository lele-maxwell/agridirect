# 0003 – Plain StyleSheet and design tokens instead of NativeWind

**Status:** accepted
**Date:** 2026-12-17

## Context

`docs/architecture/architecture.md` lists NativeWind (Tailwind for React Native) for styling. The prototype is built with inline styles and container-query CSS, and the goal is a pixel-close copy on phone and web.

## Decision

Style with React Native `StyleSheet` and one set of design tokens (`src/theme/colors.ts`, `src/theme/tokens.ts`). No NativeWind, no Tailwind config.

## Why

- Prototype values (sizes, radii, shadows, spacing) copy straight into tokens and style objects, so the match can be checked number by number.
- One dependency and one build step less; nothing to configure for Metro or the web export.
- The app is small; a small in-house component set (`src/components/`) already gives the reuse Tailwind classes would.

## Consequences

- A few web-only values (`zoom`, `maskImage`, `objectPosition`) are cast in the style objects. They are ignored on native.
- The scaling the prototype does with CSS `zoom` (0.92 phone, 1.12 wide) is only applied on web. Native needs scale tokens if we want the same.
- `architecture.md` is updated to say StyleSheet.
