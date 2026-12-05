# Startup hydration diagnosis and regression check (6m)

## Reproduction and cause

Confirmed using headless Chromium 158.0.8127.18, Expo SDK 58 development web
server at localhost:8093 on this Linux environment. No speech services were called.
Before the fix, fresh navigation to `/` at 820 and 1440 px logged React's:
“A tree hydrated but some attributes of the server rendered HTML didn't match
the client properties. This won't be patched up.” At 360 px there was no warning.

The browser's actual component diff identified `ScreenShell` ScrollView content:
server padding left/right 16 and top/bottom 24 versus client 32 on all sides.
It also identified lesson-card header class differences (compact flex-wrap versus
regular flex-direction). This confirms the planned cause, not a suppressed warning:
RN Web initializes server window dimensions at zero, while initial browser state
uses viewport dimensions. Render-time width branches selected different styles.

## Fix and audit

`useResponsiveWidth.web.ts` uses React's `useSyncExternalStore` with a stable
zero server/hydration snapshot, a numeric browser snapshot and a resize subscription.
React updates to actual width after hydration. A brief compact-to-wide layout
adjustment is possible; native responsiveness is unchanged through the native hook.

Audited all source viewport reads:
- ScreenShell: horizontal/vertical padding — migrated.
- Lesson list: compact card-header layout — migrated.
- LessonLayout: padding, content/header layout and section headings — migrated.
- ActivityCard: compact padding — migrated.
- ScorePopup native: modal opened only after an interaction, not startup HTML.
- ScorePopup Web: innerWidth/innerHeight only read once a measured word anchor
  exists after hover/focus/press. No popup is emitted in SSR/initial hydration.
No other render-time Dimensions/innerWidth/matchMedia branches were found.

## Verification

After fix, all 9 fresh-navigation combinations passed with **no console warnings,
console errors or page errors**, followed by a resize to the opposite breakpoint:
widths 360, 820, 1440; routes `/`, `/lessons/spanish/01-spanish-sounds-and-spelling`,
and `/speaking-practice`. Route responses were HTTP 200, with no unmatched route.
This is automated Chromium evidence, not native device or other-browser evidence.

Repeat with Expo web running on port 8093:

```
PLAYWRIGHT_MODULE=/path/to/installed/playwright node tools/check-web-hydration.cjs
```

Optionally set HYDRATION_ORIGIN. Playwright and its Chromium browser must already
be installed; the script does not install dependencies. Node regression tests
cover actual server rendering, the matching hydration snapshot, browser snapshot,
resize/cleanup and consumer migration. All 212 Node tests, lint, typecheck and
`git diff --check` pass.
