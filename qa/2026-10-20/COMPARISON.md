# QA rounds 1 to 4

| | Round 1 (10 Oct) | Round 2 (13–19 Oct) | Round 3 (19 Oct) | Round 4 (20 Oct) |
| --- | --- | --- | --- | --- |
| Code | `8e72539` | `abdfedb` (NANO-12) | `abdfedb` | `27f66de` (NANO-13) |
| Earlier items, checked | — | 133: 137 checks verified, 17 partial, 1 not fixed, 3 regressions | 131: 122 fixed, 7 partial, 1 regressed, 1 not fixed | 188 (+5 sub-items): **163 fixed, 26 partial, 1 regressed, 3 accepted** |
| New items | 133 | 98 | 90 | **67** (2 High, 11 Medium, 54 Low) |
| Open after the round | 133 | 98 | 188 | **92** |
| Tests | — | 266 mobile, 154/155 API | 266 mobile, 155 API | 391 mobile, 203 API (fail on tz 2026c) |
| QA gate run by the team | — | — | — | **No** |

## Where the 92 open items are

| Phase | Items | High | Medium | Low |
| --- | --- | --- | --- | --- |
| 1 API, notifications, test gate | 10 | 1 | 1 | 8 |
| 2 Design system, tokens, focus, tablet | 13 | 0 | 6 | 7 |
| 3 Customer screens | 40 | 0 | 7 | 33 |
| 4 Staff workspace | 26 | 1 | 7 | 18 |
| 5 Docs and records | 3 | 0 | 1 | 2 |

## Trend

The fix passes are converging. Open items went 188 → 92, and none of them is a whole missing screen.
What's left is mostly finishing work (Low copy/spacing items, design-system components that are built
but not adopted on every screen) and a few real behaviour bugs the NANO-13 changes introduced. The conformance
gate checks every board state in code; the owner's device checks cover what only shows at runtime.
