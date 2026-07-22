---
name: GemIcon HMR fix
description: Helper SVG components inside React.memo files must be declared before the memo call or Vite HMR breaks with "X is not defined".
---

## Rule
Any helper function component (e.g. `GemIcon`, `MarketIcon`) that is used inside a `React.memo(...)` component in the same file must be declared **above** the `React.memo(...)` call — not below it or at the bottom of the file.

**Why:** Vite's HMR fast-refresh re-evaluates modules top-to-bottom. If a helper is defined below the memo component, the first hot-reload after a change gets a temporal dead zone — the component re-runs before the helper is hoisted, causing a ReferenceError ("GemIcon is not defined"). A full page reload works but HMR breaks on every edit.

**How to apply:** In `Sidebar.tsx` and similar files, keep all icon/helper components at the very top, before any `export const X = React.memo(...)` or `export function X(...)` that uses them.
