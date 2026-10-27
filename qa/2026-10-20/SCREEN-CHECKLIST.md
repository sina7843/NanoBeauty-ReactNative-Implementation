# Screen checklist: every board × every state

Fill this in during the NANO-14 QA gate (`qa/2026-10-20/QA-GATE.md` §C): a code-vs-design conformance check, with no app run. Evidence = code: the file:line of the route and the key components that match the board in that state. One row per board state (each `data-props` tweak value) plus one dark-theme row per board.
Result values: `PASS` · `FAIL` · `DEVIATION (D-…)` · `GATED` · `OWNER-CHECK` (listed in OWNER-DEVICE-CHECKS.md) · empty = UNCHECKED. 
Render: file in `reference/nano-beauty-dev-handover-v1.2.1/renders/<light|dark>/` (`—` = no render for that state; use the board file and its `renderVals()`).
Default values of the other tweaks apply unless the row says otherwise. Booking mode: `handoff`. Every `mode=inapp` row is GATED (D-QA-15) because in-app booking is switched off.

Rows: generated from the 158 boards on 2026-10-19.


## Home

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HOM-01 | Guest home | state=ready | `/(tabs)/home` | light/Main.webp | R4-ENT-2 |  |  |  |
| HOM-01 | Guest home | state=loading | `/(tabs)/home` | light/Main__state=loading.webp | R4-ENT-2 |  |  |  |
| HOM-01 | Guest home | state=offline | `/(tabs)/home` | light/Main__state=offline.webp | R4-ENT-2 |  |  |  |
| HOM-01 | Guest home | state=oldlink | `/(tabs)/home` | light/Main__state=oldlink.webp | R4-ENT-2 |  |  |  |
| HOM-01 | Guest home | rating=off | `/(tabs)/home` | light/Main.webp | R4-ENT-2 |  |  |  |
| HOM-01 | Guest home | rating=on | `/(tabs)/home` | light/Main__rating=on.webp | R4-ENT-2 |  |  |  |
| HOM-01 | Guest home | theme=dark | `/(tabs)/home` | dark/Main.webp | R4-ENT-2 |  |  |  |
| HOM-02 | Home with next visit | state=ready | `/(tabs)/home` | light/HOM-02.webp | R4-ENT-3 |  |  |  |
| HOM-02 | Home with next visit | state=offline | `/(tabs)/home` | light/HOM-02__state=offline.webp | R4-ENT-3 |  |  |  |
| HOM-02 | Home with next visit | mode=handoff | `/(tabs)/home` | light/HOM-02.webp | R4-ENT-3 |  |  |  |
| HOM-02 | Home with next visit | mode=inapp | `/(tabs)/home` | light/HOM-02__mode=inapp.webp | R4-ENT-3 | GATED |  |  |
| HOM-02 | Home with next visit | sync=synced | `/(tabs)/home` | light/HOM-02.webp | R4-ENT-3 |  |  |  |
| HOM-02 | Home with next visit | sync=notsynced | `/(tabs)/home` | light/HOM-02__sync=notsynced.webp | R4-ENT-3 |  |  |  |
| HOM-02 | Home with next visit | theme=dark | `/(tabs)/home` | dark/HOM-02.webp | R4-ENT-3 |  |  |  |
| HOM-03 | Home without a visit | mode=handoff | `/(tabs)/home` | light/HOM-03.webp | — |  |  |  |
| HOM-03 | Home without a visit | mode=inapp | `/(tabs)/home` | light/HOM-03__mode=inapp.webp | — | GATED |  |  |
| HOM-03 | Home without a visit | theme=dark | `/(tabs)/home` | dark/HOM-03.webp | — |  |  |  |

## Treatments

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TRT-01 | Treatments | default | `/(tabs)/treatments` | light/TRT-01.webp | R4-TRT-7 |  |  |  |
| TRT-01 | Treatments | theme=dark | `/(tabs)/treatments` | dark/TRT-01.webp | R4-TRT-7 |  |  |  |
| TRT-02 | Skin tightening treatments | state=loaded | `/treatments/list` | light/TRT-02.webp | N-TRT-1, R4-TRT-1, R4-TRT-3, R4-TRT-5, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-02 | Skin tightening treatments | state=empty | `/treatments/list` | light/TRT-02__state=empty.webp | N-TRT-1, R4-TRT-1, R4-TRT-3, R4-TRT-5, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-02 | Skin tightening treatments | state=loading | `/treatments/list` | light/TRT-02__state=loading.webp | N-TRT-1, R4-TRT-1, R4-TRT-3, R4-TRT-5, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-02 | Skin tightening treatments | theme=dark | `/treatments/list` | dark/TRT-02.webp | N-TRT-1, R4-TRT-1, R4-TRT-3, R4-TRT-5, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-03 | Filters | default | `/treatments/list` | light/TRT-03.webp | — |  |  |  |
| TRT-03 | Filters | theme=dark | `/treatments/list` | dark/TRT-03.webp | — |  |  |  |
| TRT-04 | Search, no results | state=noresults | `/treatments/search` | light/TRT-04.webp | R4-TRT-1, R4-TRT-3, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-04 | Search, no results | state=typing | `/treatments/search` | light/TRT-04__state=typing.webp | R4-TRT-1, R4-TRT-3, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-04 | Search, no results | state=results | `/treatments/search` | light/TRT-04__state=results.webp | R4-TRT-1, R4-TRT-3, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-04 | Search, no results | theme=dark | `/treatments/search` | dark/TRT-04.webp | R4-TRT-1, R4-TRT-3, R4-TRT-6, R4-TRT-7 |  |  |  |
| TRT-05 | 12D HIFU | price=from | `/treatments/[id]` | light/TRT-05.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | price=fixed | `/treatments/[id]` | light/TRT-05__price=fixed.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | price=range | `/treatments/[id]` | light/TRT-05__price=range.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | price=perunit | `/treatments/[id]` | light/TRT-05__price=perunit.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | price=consultation | `/treatments/[id]` | light/TRT-05__price=consultation.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | price=promo | `/treatments/[id]` | light/TRT-05__price=promo.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | view=standard | `/treatments/[id]` | light/TRT-05.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | view=faq | `/treatments/[id]` | light/TRT-05__view=faq.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | view=perarea | `/treatments/[id]` | light/TRT-05__view=perarea.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | financing=off | `/treatments/[id]` | light/TRT-05.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | financing=on | `/treatments/[id]` | light/TRT-05__financing=on.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | mode=handoff | `/treatments/[id]` | light/TRT-05.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-05 | 12D HIFU | mode=inapp | `/treatments/[id]` | light/TRT-05__mode=inapp.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 | GATED |  |  |
| TRT-05 | 12D HIFU | theme=dark | `/treatments/[id]` | dark/TRT-05.webp | N-TRT-1, R4-TRT-1, R4-TRT-4 |  |  |  |
| TRT-06 | Professional profile | default | `/professionals/[id]` | light/TRT-06.webp | N-TRT-1 |  |  |  |
| TRT-06 | Professional profile | theme=dark | `/professionals/[id]` | dark/TRT-06.webp | N-TRT-1 |  |  |  |
| TRT-07 | Treatment unavailable | state=unavailable | `/treatments/[id]` | light/TRT-07.webp | — |  |  |  |
| TRT-07 | Treatment unavailable | state=archived | `/treatments/[id]` | light/TRT-07__state=archived.webp | — |  |  |  |
| TRT-07 | Treatment unavailable | theme=dark | `/treatments/[id]` | dark/TRT-07.webp | — |  |  |  |

## Offers

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OFR-01 | Offer | state=live | `/offers/[id]` | light/OFR-01.webp | N-TRT-1 |  |  |  |
| OFR-01 | Offer | state=upcoming | `/offers/[id]` | light/OFR-01__state=upcoming.webp | N-TRT-1 |  |  |  |
| OFR-01 | Offer | state=paused | `/offers/[id]` | light/OFR-01__state=paused.webp | N-TRT-1 |  |  |  |
| OFR-01 | Offer | state=returning | `/offers/[id]` | light/OFR-01__state=returning.webp | N-TRT-1 |  |  |  |
| OFR-01 | Offer | theme=dark | `/offers/[id]` | dark/OFR-01.webp | N-TRT-1 |  |  |  |
| OFR-02 | Offer terms | default | `/offers/[id]/terms` | light/OFR-02.webp | — |  |  |  |
| OFR-02 | Offer terms | theme=dark | `/offers/[id]/terms` | dark/OFR-02.webp | — |  |  |  |
| OFR-03 | Promo code | state=ended | `/promo` | light/OFR-03.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-03 | Promo code | state=invalid | `/promo` | light/OFR-03__state=invalid.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-03 | Promo code | state=usedup | `/promo` | light/OFR-03__state=usedup.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-03 | Promo code | state=noteligible | `/promo` | light/OFR-03__state=noteligible.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-03 | Promo code | state=alreadyused | `/promo` | light/OFR-03__state=alreadyused.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-03 | Promo code | state=valid | `/promo` | light/OFR-03__state=valid.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-03 | Promo code | theme=dark | `/promo` | dark/OFR-03.webp | N-TRT-1, R4-TRT-2 |  |  |  |
| OFR-04 | Offer ended | default | `/offers/[id]` | light/OFR-04.webp | N-TRT-1, R4-TRT-3 |  |  |  |
| OFR-04 | Offer ended | theme=dark | `/offers/[id]` | dark/OFR-04.webp | N-TRT-1, R4-TRT-3 |  |  |  |

## Sign-in

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AUT-01 | Sign in: phone number | state=filled | `/auth/phone` | light/AUT-01.webp | — |  |  |  |
| AUT-01 | Sign in: phone number | state=empty | `/auth/phone` | light/AUT-01__state=empty.webp | — |  |  |  |
| AUT-01 | Sign in: phone number | state=invalid | `/auth/phone` | light/AUT-01__state=invalid.webp | — |  |  |  |
| AUT-01 | Sign in: phone number | state=sending | `/auth/phone` | light/AUT-01__state=sending.webp | — |  |  |  |
| AUT-01 | Sign in: phone number | state=network | `/auth/phone` | light/AUT-01__state=network.webp | — |  |  |  |
| AUT-01 | Sign in: phone number | theme=dark | `/auth/phone` | dark/AUT-01.webp | — |  |  |  |
| AUT-02 | Sign in: verification code | state=entering | `/auth/code` | light/AUT-02.webp | — |  |  |  |
| AUT-02 | Sign in: verification code | state=wrong | `/auth/code` | light/AUT-02__state=wrong.webp | — |  |  |  |
| AUT-02 | Sign in: verification code | state=expired | `/auth/code` | light/AUT-02__state=expired.webp | — |  |  |  |
| AUT-02 | Sign in: verification code | theme=dark | `/auth/code` | dark/AUT-02.webp | — |  |  |  |
| AUT-03 | Sign in: consents | default | `/auth/consents` | light/AUT-03.webp | — |  |  |  |
| AUT-03 | Sign in: consents | theme=dark | `/auth/consents` | dark/AUT-03.webp | — |  |  |  |
| AUT-04 | Sign in: name and email | default | `/auth/profile` | light/AUT-04.webp | — |  |  |  |
| AUT-04 | Sign in: name and email | theme=dark | `/auth/profile` | dark/AUT-04.webp | — |  |  |  |
| AUT-05 | Account matched | default | `/auth/match` | light/AUT-05.webp | — |  |  |  |
| AUT-05 | Account matched | theme=dark | `/auth/match` | dark/AUT-05.webp | — |  |  |  |
| AUT-06 | Account details don't match | default | `/auth/match` | light/AUT-06.webp | — |  |  |  |
| AUT-06 | Account details don't match | theme=dark | `/auth/match` | dark/AUT-06.webp | — |  |  |  |
| AUT-07 | No past account found | default | `/auth/match` | light/AUT-07.webp | — |  |  |  |
| AUT-07 | No past account found | theme=dark | `/auth/match` | dark/AUT-07.webp | — |  |  |  |
| AUT-08 | Session expired | state=expired | `/auth/code` | light/AUT-08.webp | R4-ENT-4 |  |  |  |
| AUT-08 | Session expired | state=limited | `/auth/code` | light/AUT-08__state=limited.webp | R4-ENT-4 |  |  |  |
| AUT-08 | Session expired | theme=dark | `/auth/code` | dark/AUT-08.webp | R4-ENT-4 |  |  |  |

## Account and privacy

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ACC-01 | Account | default | `/account` | light/ACC-01.webp | N-TRT-1 |  |  |  |
| ACC-01 | Account | theme=dark | `/account` | dark/ACC-01.webp | N-TRT-1 |  |  |  |
| ACC-02 | Profile | state=view | `/account/profile` | light/ACC-02.webp | — |  |  |  |
| ACC-02 | Profile | state=phone | `/account/profile` | light/ACC-02__state=phone.webp | — |  |  |  |
| ACC-02 | Profile | state=error | `/account/profile` | light/ACC-02__state=error.webp | — |  |  |  |
| ACC-02 | Profile | theme=dark | `/account/profile` | dark/ACC-02.webp | — |  |  |  |
| ACC-03 | Notifications | default | `/account/notifications` | light/ACC-03.webp | — |  |  |  |
| ACC-03 | Notifications | theme=dark | `/account/notifications` | dark/ACC-03.webp | — |  |  |  |
| ACC-04 | Messages | state=list | `/account/inbox` | light/ACC-04.webp | — |  |  |  |
| ACC-04 | Messages | state=empty | `/account/inbox` | light/ACC-04__state=empty.webp | — |  |  |  |
| ACC-04 | Messages | theme=dark | `/account/inbox` | dark/ACC-04.webp | — |  |  |  |
| ACC-05 | Message: visit tomorrow | default | `/account/inbox/[id]` | light/ACC-05.webp | — |  |  |  |
| ACC-05 | Message: visit tomorrow | theme=dark | `/account/inbox/[id]` | dark/ACC-05.webp | — |  |  |  |
| ACC-06 | Privacy and data | default | `/account/privacy` | light/ACC-06.webp | — |  |  |  |
| ACC-06 | Privacy and data | theme=dark | `/account/privacy` | dark/ACC-06.webp | — |  |  |  |
| ACC-07 | Request my data | default | `/account/data-request` | light/ACC-07.webp | N-TRT-1 |  |  |  |
| ACC-07 | Request my data | theme=dark | `/account/data-request` | dark/ACC-07.webp | N-TRT-1 |  |  |  |
| ACC-08 | Delete account | default | `/account/delete` | light/ACC-08.webp | N-TRT-1 |  |  |  |
| ACC-08 | Delete account | theme=dark | `/account/delete` | dark/ACC-08.webp | N-TRT-1 |  |  |  |
| ACC-09 | Confirm deletion | default | `/account/delete` | light/ACC-09.webp | N-ACC-15, R4-ACC-2, R4-ACC-4 |  |  |  |
| ACC-09 | Confirm deletion | theme=dark | `/account/delete` | dark/ACC-09.webp | N-ACC-15, R4-ACC-2, R4-ACC-4 |  |  |  |
| ACC-10 | Deletion requested | state=requested | `/account/delete` | light/ACC-10.webp | N-ACC-15, R4-ACC-2 |  |  |  |
| ACC-10 | Deletion requested | state=completed | `/account/delete` | light/ACC-10__state=completed.webp | N-ACC-15, R4-ACC-2 |  |  |  |
| ACC-10 | Deletion requested | theme=dark | `/account/delete` | dark/ACC-10.webp | N-ACC-15, R4-ACC-2 |  |  |  |
| ACC-11 | Booking policy | state=online | `/legal/[doc]` | light/ACC-11.webp | R4-ACC-4 |  |  |  |
| ACC-11 | Booking policy | state=offline | `/legal/[doc]` | light/ACC-11__state=offline.webp | R4-ACC-4 |  |  |  |
| ACC-11 | Booking policy | theme=dark | `/legal/[doc]` | dark/ACC-11.webp | R4-ACC-4 |  |  |  |

## Support and care

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SUP-01 | Help and contact | default | `/support` | light/SUP-01.webp | R4-TRT-7 |  |  |  |
| SUP-01 | Help and contact | theme=dark | `/support` | dark/SUP-01.webp | R4-TRT-7 |  |  |  |
| SUP-02 | Help article: deposits | default | `/support/[article]` | light/SUP-02.webp | N-TRT-1 |  |  |  |
| SUP-02 | Help article: deposits | theme=dark | `/support/[article]` | dark/SUP-02.webp | N-TRT-1 |  |  |  |
| SUP-03 | Contact with reference | state=closed | `/support/contact` | light/SUP-03.webp | N-TRT-1 |  |  |  |
| SUP-03 | Contact with reference | state=open | `/support/contact` | light/SUP-03__state=open.webp | N-TRT-1 |  |  |  |
| SUP-03 | Contact with reference | state=sent | `/support/contact` | light/SUP-03__state=sent.webp | N-TRT-1 |  |  |  |
| SUP-03 | Contact with reference | theme=dark | `/support/contact` | dark/SUP-03.webp | N-TRT-1 |  |  |  |
| CAR-01 | Preparation and aftercare | default | `/care/[visitId]` | light/CAR-01.webp | N-TRT-1 |  |  |  |
| CAR-01 | Preparation and aftercare | theme=dark | `/care/[visitId]` | dark/CAR-01.webp | N-TRT-1 |  |  |  |

## Entry

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENT-01 | Splash | default | `/` | light/ENT-01.webp | — |  |  |  |
| ENT-01 | Splash | theme=dark | `/` | dark/ENT-01.webp | — |  |  |  |
| ENT-02 | Update required | default | `/` | light/ENT-02.webp | — |  |  |  |
| ENT-02 | Update required | theme=dark | `/` | dark/ENT-02.webp | — |  |  |  |
| ENT-03 | Maintenance | default | `/` | light/ENT-03.webp | R4-ENT-1 |  |  |  |
| ENT-03 | Maintenance | theme=dark | `/` | dark/ENT-03.webp | R4-ENT-1 |  |  |  |
| ENT-04 | Notification primer | default | `/` | light/ENT-04.webp | — |  |  |  |
| ENT-04 | Notification primer | theme=dark | `/` | dark/ENT-04.webp | — |  |  |  |

## Staff

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| STF-01 | STF-01 Staff home | role=Owner | `/staff` | light/STF-01.webp | R4-STF-14 |  |  |  |
| STF-01 | STF-01 Staff home | role=Editor | `/staff` | light/STF-01__role=Editor.webp | R4-STF-14 |  |  |  |
| STF-01 | STF-01 Staff home | role=Front desk | `/staff` | light/STF-01__role=Front desk.webp | R4-STF-14 |  |  |  |
| STF-01 | STF-01 Staff home | theme=dark | `/staff` | dark/STF-01.webp | R4-STF-14 |  |  |  |
| STF-02 | STF-02 Services | view=all | `/staff/services` | light/STF-02.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-02 | STF-02 Services | view=archived | `/staff/services` | light/STF-02__view=archived.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-02 | STF-02 Services | role=Owner | `/staff/services` | light/STF-02.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-02 | STF-02 Services | role=Editor | `/staff/services` | light/STF-02__role=Editor.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-02 | STF-02 Services | theme=dark | `/staff/services` | dark/STF-02.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-03 | STF-03 Service edit | state=ready | `/staff/services/[id]` | light/STF-03.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | state=invalid | `/staff/services/[id]` | light/STF-03__state=invalid.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | state=draft | `/staff/services/[id]` | light/STF-03__state=draft.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | state=conflict | `/staff/services/[id]` | light/STF-03__state=conflict.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | state=offline | `/staff/services/[id]` | light/STF-03__state=offline.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | state=savefailed | `/staff/services/[id]` | light/STF-03__state=savefailed.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | role=Owner | `/staff/services/[id]` | light/STF-03.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | role=Editor | `/staff/services/[id]` | light/STF-03__role=Editor.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-03 | STF-03 Service edit | theme=dark | `/staff/services/[id]` | dark/STF-03.webp | R4-STF-12, NG-DS-18, R4-DS-2, NG-ST-21, R4-STF-3, R4-STF-9 |  |  |  |
| STF-04 | STF-04 Categories and concerns | state=list | `/staff/taxonomy` | light/STF-04.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-04 | STF-04 Categories and concerns | state=rename | `/staff/taxonomy` | light/STF-04__state=rename.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-04 | STF-04 Categories and concerns | state=move | `/staff/taxonomy` | light/STF-04__state=move.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-04 | STF-04 Categories and concerns | state=blocked | `/staff/taxonomy` | light/STF-04__state=blocked.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-04 | STF-04 Categories and concerns | role=Owner | `/staff/taxonomy` | light/STF-04.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-04 | STF-04 Categories and concerns | role=Editor | `/staff/taxonomy` | light/STF-04__role=Editor.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-04 | STF-04 Categories and concerns | theme=dark | `/staff/taxonomy` | dark/STF-04.webp | R4-STF-2, R4-STF-4 |  |  |  |
| STF-05 | STF-05 Campaigns | view=list | `/staff/campaigns` | light/STF-05.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-05 | STF-05 Campaigns | view=menu | `/staff/campaigns` | light/STF-05__view=menu.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-05 | STF-05 Campaigns | view=calendar | `/staff/campaigns` | light/STF-05__view=calendar.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-05 | STF-05 Campaigns | role=Owner | `/staff/campaigns` | light/STF-05.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-05 | STF-05 Campaigns | role=Editor | `/staff/campaigns` | light/STF-05__role=Editor.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-05 | STF-05 Campaigns | theme=dark | `/staff/campaigns` | dark/STF-05.webp | R4-STF-2, R4-STF-7 |  |  |  |
| STF-06 | STF-06 Campaign edit | state=ready | `/staff/campaigns/[id]` | light/STF-06.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | state=invalid | `/staff/campaigns/[id]` | light/STF-06__state=invalid.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | state=conflict | `/staff/campaigns/[id]` | light/STF-06__state=conflict.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | state=offline | `/staff/campaigns/[id]` | light/STF-06__state=offline.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | state=savefailed | `/staff/campaigns/[id]` | light/STF-06__state=savefailed.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | role=Owner | `/staff/campaigns/[id]` | light/STF-06.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | role=Editor | `/staff/campaigns/[id]` | light/STF-06__role=Editor.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-06 | STF-06 Campaign edit | theme=dark | `/staff/campaigns/[id]` | dark/STF-06.webp | NG-DS-18, R4-DS-5, NG-ST-21, R4-STF-3 |  |  |  |
| STF-07 | Staff: customer preview | default | `/staff/campaigns/[id]/preview` | light/STF-07.webp | R4-STF-6 |  |  |  |
| STF-07 | Staff: customer preview | theme=dark | `/staff/campaigns/[id]/preview` | dark/STF-07.webp | R4-STF-6 |  |  |  |
| STF-08 | STF-08 Approvals | approver=off | `/staff/approvals` | light/STF-08.webp | R4-STF-13 |  |  |  |
| STF-08 | STF-08 Approvals | approver=on | `/staff/approvals` | light/STF-08__approver=on.webp | R4-STF-13 |  |  |  |
| STF-08 | STF-08 Approvals | role=Owner | `/staff/approvals` | light/STF-08.webp | R4-STF-13 |  |  |  |
| STF-08 | STF-08 Approvals | theme=dark | `/staff/approvals` | dark/STF-08.webp | R4-STF-13 |  |  |  |
| STF-09 | STF-09 Approval detail | mode=review | `/staff/approvals/[id]` | light/STF-09__mode=review.webp | R4-STF-12 |  |  |  |
| STF-09 | STF-09 Approval detail | mode=rejecting | `/staff/approvals/[id]` | light/STF-09__mode=rejecting.webp | R4-STF-12 |  |  |  |
| STF-09 | STF-09 Approval detail | mode=selfpublish | `/staff/approvals/[id]` | — | R4-STF-12 |  |  |  |
| STF-09 | STF-09 Approval detail | role=Owner | `/staff/approvals/[id]` | light/STF-09.webp | R4-STF-12 |  |  |  |
| STF-09 | STF-09 Approval detail | theme=dark | `/staff/approvals/[id]` | dark/STF-09.webp | R4-STF-12 |  |  |  |
| STF-10 | Staff: support content | default | `/staff/support-content` | light/STF-10.webp | NG-ST-24, R4-STF-2, R4-STF-7 |  |  |  |
| STF-10 | Staff: support content | theme=dark | `/staff/support-content` | dark/STF-10.webp | NG-ST-24, R4-STF-2, R4-STF-7 |  |  |  |
| STF-11 | STF-11 Value lookup | state=phone | `/staff/lookup` | light/STF-11.webp | R4-STF-10 |  |  |  |
| STF-11 | STF-11 Value lookup | state=reference | `/staff/lookup` | light/STF-11__state=reference.webp | R4-STF-10 |  |  |  |
| STF-11 | STF-11 Value lookup | state=notfound | `/staff/lookup` | light/STF-11__state=notfound.webp | R4-STF-10 |  |  |  |
| STF-11 | STF-11 Value lookup | role=Front desk | `/staff/lookup` | light/STF-11.webp | R4-STF-10 |  |  |  |
| STF-11 | STF-11 Value lookup | role=Owner | `/staff/lookup` | light/STF-11__role=Owner.webp | R4-STF-10 |  |  |  |
| STF-11 | STF-11 Value lookup | theme=dark | `/staff/lookup` | dark/STF-11.webp | R4-STF-10 |  |  |  |
| STF-12 | Staff: audit log | default | `/staff/audit` | light/STF-12.webp | — |  |  |  |
| STF-12 | Staff: audit log | theme=dark | `/staff/audit` | dark/STF-12.webp | — |  |  |  |
| STF-13 | STF-13 Team and roles | role=Owner | `/staff/team` | light/STF-13.webp | — |  |  |  |
| STF-13 | STF-13 Team and roles | theme=dark | `/staff/team` | dark/STF-13.webp | — |  |  |  |
| STF-14 | Staff: no permission | default | `/staff/denied` | light/STF-14.webp | — |  |  |  |
| STF-14 | Staff: no permission | theme=dark | `/staff/denied` | dark/STF-14.webp | — |  |  |  |

## Booking

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BKG-01 | BKG-01 Service | state=one | `/book/service` | light/BKG-01.webp | R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-01 | BKG-01 Service | state=several | `/book/service` | light/BKG-01__state=several.webp | R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-01 | BKG-01 Service | mode=handoff | `/book/service` | light/BKG-01.webp | R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-01 | BKG-01 Service | mode=inapp | `/book/service` | light/BKG-01__mode=inapp.webp | R4-BKG-3, R4-BKG-6 | GATED |  |  |
| BKG-01 | BKG-01 Service | theme=dark | `/book/service` | dark/BKG-01.webp | R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-02 | Book: choose a professional | default | `/book/professional` | light/BKG-02.webp | — | GATED |  |  |
| BKG-02 | Book: choose a professional | theme=dark | `/book/professional` | dark/BKG-02.webp | — | GATED |  |  |
| BKG-03 | Book: date and time | state=ready | `/book/time` | light/BKG-03.webp | — | GATED |  |  |
| BKG-03 | Book: date and time | state=checking | `/book/time` | light/BKG-03__state=checking.webp | — | GATED |  |  |
| BKG-03 | Book: date and time | state=none | `/book/time` | light/BKG-03__state=none.webp | — | GATED |  |  |
| BKG-03 | Book: date and time | state=conflict | `/book/time` | light/BKG-03__state=conflict.webp | — | GATED |  |  |
| BKG-03 | Book: date and time | theme=dark | `/book/time` | dark/BKG-03.webp | — | GATED |  |  |
| BKG-04 | Book: details | state=ready | `/book/details` | light/BKG-04.webp | — | GATED |  |  |
| BKG-04 | Book: details | state=error | `/book/details` | light/BKG-04__state=error.webp | — | GATED |  |  |
| BKG-04 | Book: details | theme=dark | `/book/details` | dark/BKG-04.webp | — | GATED |  |  |
| BKG-05 | Book: review | state=deposit | `/book/review` | light/BKG-05.webp | — | GATED |  |  |
| BKG-05 | Book: review | state=expiring | `/book/review` | light/BKG-05__state=expiring.webp | — | GATED |  |  |
| BKG-05 | Book: review | state=expired | `/book/review` | light/BKG-05__state=expired.webp | — | GATED |  |  |
| BKG-05 | Book: review | state=package | `/book/review` | light/BKG-05__state=package.webp | — | GATED |  |  |
| BKG-05 | Book: review | basket=one | `/book/review` | light/BKG-05.webp | — | GATED |  |  |
| BKG-05 | Book: review | basket=several | `/book/review` | light/BKG-05__basket=several.webp | — | GATED |  |  |
| BKG-05 | Book: review | theme=dark | `/book/review` | dark/BKG-05.webp | — | GATED |  |  |
| BKG-06 | Booked | default | `/book/result` | light/BKG-06.webp | — | GATED |  |  |
| BKG-06 | Booked | theme=dark | `/book/result` | dark/BKG-06.webp | — | GATED |  |  |
| BKG-07 | Couldn’t book | state=failed | `/book/result` | light/BKG-07.webp | — | GATED |  |  |
| BKG-07 | Couldn’t book | state=offline | `/book/result` | light/BKG-07__state=offline.webp | — | GATED |  |  |
| BKG-07 | Couldn’t book | theme=dark | `/book/result` | dark/BKG-07.webp | — | GATED |  |  |
| BKG-08 | BKG-08 Fresha hand-off | mode=handoff | `/book/fresha` | light/BKG-08.webp | R4-BKG-3, R4-BKG-4, R4-BKG-6 |  |  |  |
| BKG-08 | BKG-08 Fresha hand-off | mode=inapp | `/book/fresha` | light/BKG-08__mode=inapp.webp | R4-BKG-3, R4-BKG-4, R4-BKG-6 | GATED |  |  |
| BKG-08 | BKG-08 Fresha hand-off | theme=dark | `/book/fresha` | dark/BKG-08.webp | R4-BKG-3, R4-BKG-4, R4-BKG-6 |  |  |  |
| BKG-09 | Back from Fresha | state=checking | `/book/fresha-return` | light/BKG-09.webp | R4-BKG-2, R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-09 | Back from Fresha | state=confirmed | `/book/fresha-return` | light/BKG-09__state=confirmed.webp | R4-BKG-2, R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-09 | Back from Fresha | state=notyet | `/book/fresha-return` | light/BKG-09__state=notyet.webp | R4-BKG-2, R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-09 | Back from Fresha | state=notvisible | `/book/fresha-return` | light/BKG-09__state=notvisible.webp | R4-BKG-2, R4-BKG-3, R4-BKG-6 |  |  |  |
| BKG-09 | Back from Fresha | theme=dark | `/book/fresha-return` | dark/BKG-09.webp | R4-BKG-2, R4-BKG-3, R4-BKG-6 |  |  |  |

## Payment

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PAY-01 | Payment: choose a method | ctx=deposit | `/pay/method` | light/PAY-01.webp | N-PAY-1, R4-PAY-13, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-01 | Payment: choose a method | ctx=package | `/pay/method` | light/PAY-01__ctx=package.webp | N-PAY-1, R4-PAY-13, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-01 | Payment: choose a method | ctx=none | `/pay/method` | light/PAY-01__ctx=none.webp | N-PAY-1, R4-PAY-13, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-01 | Payment: choose a method | wallets=on | `/pay/method` | light/PAY-01.webp | N-PAY-1, R4-PAY-13, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-01 | Payment: choose a method | wallets=off | `/pay/method` | light/PAY-01__wallets=off.webp | N-PAY-1, R4-PAY-13, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-01 | Payment: choose a method | theme=dark | `/pay/method` | dark/PAY-01.webp | N-PAY-1, R4-PAY-13, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-02 | Payment: card | state=filled | `/pay/card` | light/PAY-02.webp | R4-PAY-4, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-02 | Payment: card | state=empty | `/pay/card` | light/PAY-02__state=empty.webp | R4-PAY-4, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-02 | Payment: card | state=error | `/pay/card` | light/PAY-02__state=error.webp | R4-PAY-4, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-02 | Payment: card | state=verify | `/pay/card` | light/PAY-02__state=verify.webp | R4-PAY-4, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-02 | Payment: card | theme=dark | `/pay/card` | dark/PAY-02.webp | R4-PAY-4, R4-PAY-5, R4-PAY-6 |  |  |  |
| PAY-03 | Leaving for Klarna | default | `/pay/provider` | light/PAY-03.webp | N-PAY-2, R4-PAY-3 |  |  |  |
| PAY-03 | Leaving for Klarna | theme=dark | `/pay/provider` | dark/PAY-03.webp | N-PAY-2, R4-PAY-3 |  |  |  |
| PAY-04 | Payment: waiting | default | `/pay/status` | light/PAY-04.webp | — |  |  |  |
| PAY-04 | Payment: waiting | theme=dark | `/pay/status` | dark/PAY-04.webp | — |  |  |  |
| PAY-05 | Payment: paid | default | `/pay/status` | light/PAY-05.webp | R4-PAY-1 |  |  |  |
| PAY-05 | Payment: paid | theme=dark | `/pay/status` | dark/PAY-05.webp | R4-PAY-1 |  |  |  |
| PAY-06 | Payment: declined | default | `/pay/status` | light/PAY-06.webp | R4-PAY-1 |  |  |  |
| PAY-06 | Payment: declined | theme=dark | `/pay/status` | dark/PAY-06.webp | R4-PAY-1 |  |  |  |
| PAY-07 | Payment: cancelled | default | `/pay/status` | light/PAY-07.webp | R4-PAY-1 |  |  |  |
| PAY-07 | Payment: cancelled | theme=dark | `/pay/status` | dark/PAY-07.webp | R4-PAY-1 |  |  |  |
| PAY-08 | Payment: still checking | default | `/pay/status` | light/PAY-08.webp | — |  |  |  |
| PAY-08 | Payment: still checking | theme=dark | `/pay/status` | dark/PAY-08.webp | — |  |  |  |
| PAY-09 | Receipt | default | `/pay/receipt/[id]` | light/PAY-09.webp | N-PAY-1, R4-PAY-1, R4-PAY-13 |  |  |  |
| PAY-09 | Receipt | theme=dark | `/pay/receipt/[id]` | dark/PAY-09.webp | N-PAY-1, R4-PAY-1, R4-PAY-13 |  |  |  |

## Visits

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| VIS-01 | Visits | state=upcoming | `/(tabs)/visits` | light/VIS-01.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | state=past | `/(tabs)/visits` | light/VIS-01__state=past.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | state=empty | `/(tabs)/visits` | light/VIS-01__state=empty.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | state=guest | `/(tabs)/visits` | light/VIS-01__state=guest.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | state=offline | `/(tabs)/visits` | light/VIS-01__state=offline.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | mode=handoff | `/(tabs)/visits` | light/VIS-01.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | mode=inapp | `/(tabs)/visits` | light/VIS-01__mode=inapp.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 | GATED |  |  |
| VIS-01 | Visits | sync=synced | `/(tabs)/visits` | light/VIS-01.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | sync=notsynced | `/(tabs)/visits` | light/VIS-01__sync=notsynced.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-01 | Visits | theme=dark | `/(tabs)/visits` | dark/VIS-01.webp | NG-BV-8, R4-BKG-1, R4-BKG-6 |  |  |  |
| VIS-02 | Visit detail | state=early | `/visits/[id]` | light/VIS-02.webp | — |  |  |  |
| VIS-02 | Visit detail | state=late | `/visits/[id]` | light/VIS-02__state=late.webp | — |  |  |  |
| VIS-02 | Visit detail | state=requested | `/visits/[id]` | light/VIS-02__state=requested.webp | — |  |  |  |
| VIS-02 | Visit detail | mode=handoff | `/visits/[id]` | light/VIS-02.webp | — |  |  |  |
| VIS-02 | Visit detail | mode=inapp | `/visits/[id]` | light/VIS-02__mode=inapp.webp | — | GATED |  |  |
| VIS-02 | Visit detail | theme=dark | `/visits/[id]` | dark/VIS-02.webp | — |  |  |  |
| VIS-03 | Reschedule | state=ready | `/visits/[id]/reschedule` | light/VIS-03.webp | — | GATED |  |  |
| VIS-03 | Reschedule | state=none | `/visits/[id]/reschedule` | light/VIS-03__state=none.webp | — | GATED |  |  |
| VIS-03 | Reschedule | state=failed | `/visits/[id]/reschedule` | light/VIS-03__state=failed.webp | — | GATED |  |  |
| VIS-03 | Reschedule | theme=dark | `/visits/[id]/reschedule` | dark/VIS-03.webp | — | GATED |  |  |
| VIS-04 | Cancel visit | money=refund | `/visits/[id]` | light/VIS-04.webp | — | GATED |  |  |
| VIS-04 | Cancel visit | money=package | `/visits/[id]` | light/VIS-04__money=package.webp | — | GATED |  |  |
| VIS-04 | Cancel visit | theme=dark | `/visits/[id]` | dark/VIS-04.webp | — | GATED |  |  |
| VIS-05 | Visit cancelled | default | `/visits/[id]/cancelled` | light/VIS-05.webp | R4-BKG-2, R4-BKG-5 |  |  |  |
| VIS-05 | Visit cancelled | theme=dark | `/visits/[id]/cancelled` | dark/VIS-05.webp | R4-BKG-2, R4-BKG-5 |  |  |  |
| VIS-06 | Late change | default | `/visits/[id]/late-change` | light/VIS-06.webp | R4-BKG-6 |  |  |  |
| VIS-06 | Late change | theme=dark | `/visits/[id]/late-change` | dark/VIS-06.webp | R4-BKG-6 |  |  |  |
| VIS-07 | Past visit | state=completed | `/visits/[id]` | light/VIS-07.webp | — |  |  |  |
| VIS-07 | Past visit | state=missed | `/visits/[id]` | light/VIS-07__state=missed.webp | — |  |  |  |
| VIS-07 | Past visit | theme=dark | `/visits/[id]` | dark/VIS-07.webp | — |  |  |  |

## Wallet

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WAL-01 | Wallet | state=full | `/(tabs)/wallet` | light/WAL-01.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | state=reconciling | `/(tabs)/wallet` | light/WAL-01__state=reconciling.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | state=offline | `/(tabs)/wallet` | light/WAL-01__state=offline.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | state=empty | `/(tabs)/wallet` | light/WAL-01__state=empty.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | state=guest | `/(tabs)/wallet` | light/WAL-01__state=guest.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | member=no | `/(tabs)/wallet` | light/WAL-01.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | member=yes | `/(tabs)/wallet` | light/WAL-01__member=yes.webp | N-PAY-5 |  |  |  |
| WAL-01 | Wallet | theme=dark | `/(tabs)/wallet` | dark/WAL-01.webp | N-PAY-5 |  |  |  |
| WAL-02 | Clinic credit | state=available | `/wallet/credit` | light/WAL-02.webp | R4-PAY-2, R4-PAY-10 |  |  |  |
| WAL-02 | Clinic credit | state=expiring | `/wallet/credit` | light/WAL-02__state=expiring.webp | R4-PAY-2, R4-PAY-10 |  |  |  |
| WAL-02 | Clinic credit | state=reconciling | `/wallet/credit` | light/WAL-02__state=reconciling.webp | R4-PAY-2, R4-PAY-10 |  |  |  |
| WAL-02 | Clinic credit | theme=dark | `/wallet/credit` | dark/WAL-02.webp | R4-PAY-2, R4-PAY-10 |  |  |  |
| WAL-03 | Package | state=active | `/wallet/packages/[id]` | light/WAL-03.webp | R4-PAY-10 |  |  |  |
| WAL-03 | Package | state=expiring | `/wallet/packages/[id]` | light/WAL-03__state=expiring.webp | R4-PAY-10 |  |  |  |
| WAL-03 | Package | state=expired | `/wallet/packages/[id]` | light/WAL-03__state=expired.webp | R4-PAY-10 |  |  |  |
| WAL-03 | Package | state=used | `/wallet/packages/[id]` | light/WAL-03__state=used.webp | R4-PAY-10 |  |  |  |
| WAL-03 | Package | theme=dark | `/wallet/packages/[id]` | dark/WAL-03.webp | R4-PAY-10 |  |  |  |
| WAL-04 | Gift card | role=mine | `/wallet/gift-cards/[id]` | light/WAL-04.webp | R4-PAY-2, R4-PAY-10, R4-PAY-12 |  |  |  |
| WAL-04 | Gift card | role=sent | `/wallet/gift-cards/[id]` | light/WAL-04__role=sent.webp | R4-PAY-2, R4-PAY-10, R4-PAY-12 |  |  |  |
| WAL-04 | Gift card | theme=dark | `/wallet/gift-cards/[id]` | dark/WAL-04.webp | R4-PAY-2, R4-PAY-10, R4-PAY-12 |  |  |  |
| WAL-05 | Membership | default | `/wallet/membership` | light/WAL-05.webp | — |  |  |  |
| WAL-05 | Membership | theme=dark | `/wallet/membership` | dark/WAL-05.webp | — |  |  |  |
| WAL-06 | Receipts and history | default | `/wallet/history` | light/WAL-06.webp | R4-PAY-7 |  |  |  |
| WAL-06 | Receipts and history | theme=dark | `/wallet/history` | dark/WAL-06.webp | R4-PAY-7 |  |  |  |
| WAL-07 | Buy a package | default | `/wallet/buy-package` | light/WAL-07.webp | — |  |  |  |
| WAL-07 | Buy a package | theme=dark | `/wallet/buy-package` | dark/WAL-07.webp | — |  |  |  |
| WAL-08 | Gift card: value | state=preset | `/wallet/gift/value` | light/WAL-08.webp | — |  |  |  |
| WAL-08 | Gift card: value | state=custom | `/wallet/gift/value` | light/WAL-08__state=custom.webp | — |  |  |  |
| WAL-08 | Gift card: value | state=error | `/wallet/gift/value` | light/WAL-08__state=error.webp | — |  |  |  |
| WAL-08 | Gift card: value | theme=dark | `/wallet/gift/value` | dark/WAL-08.webp | — |  |  |  |
| WAL-09 | Gift card: recipient | state=now | `/wallet/gift/recipient` | light/WAL-09.webp | — |  |  |  |
| WAL-09 | Gift card: recipient | state=later | `/wallet/gift/recipient` | light/WAL-09__state=later.webp | — |  |  |  |
| WAL-09 | Gift card: recipient | theme=dark | `/wallet/gift/recipient` | dark/WAL-09.webp | — |  |  |  |
| WAL-10 | Gift card: review | default | `/wallet/gift/review` | light/WAL-10.webp | — |  |  |  |
| WAL-10 | Gift card: review | theme=dark | `/wallet/gift/review` | dark/WAL-10.webp | — |  |  |  |
| WAL-11 | Claim a gift card | state=valid | `/wallet/claim` | light/WAL-11.webp | R4-PAY-11 |  |  |  |
| WAL-11 | Claim a gift card | state=invalid | `/wallet/claim` | light/WAL-11__state=invalid.webp | R4-PAY-11 |  |  |  |
| WAL-11 | Claim a gift card | state=claimed | `/wallet/claim` | light/WAL-11__state=claimed.webp | R4-PAY-11 |  |  |  |
| WAL-11 | Claim a gift card | state=notfound | `/wallet/claim` | light/WAL-11__state=notfound.webp | R4-PAY-11 |  |  |  |
| WAL-11 | Claim a gift card | theme=dark | `/wallet/claim` | dark/WAL-11.webp | R4-PAY-11 |  |  |  |
| WAL-12 | Balance help | state=form | `/wallet/help` | light/WAL-12.webp | R4-PAY-11, R4-PAY-8, R4-PAY-9 |  |  |  |
| WAL-12 | Balance help | state=sent | `/wallet/help` | light/WAL-12__state=sent.webp | R4-PAY-11, R4-PAY-8, R4-PAY-9 |  |  |  |
| WAL-12 | Balance help | theme=dark | `/wallet/help` | dark/WAL-12.webp | R4-PAY-11, R4-PAY-8, R4-PAY-9 |  |  |  |

## Motion

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MOT-01 | Motion: tabs and filters | motion=normal | `—` | light/MOT-01.webp | — |  |  |  |
| MOT-01 | Motion: tabs and filters | motion=reduced | `—` | light/MOT-01__motion=reduced.webp | — |  |  |  |
| MOT-01 | Motion: tabs and filters | theme=dark | `—` | dark/MOT-01.webp | — |  |  |  |
| MOT-02 | Motion: slot selection | motion=normal | `—` | light/MOT-02.webp | — | GATED |  |  |
| MOT-02 | Motion: slot selection | motion=reduced | `—` | light/MOT-02__motion=reduced.webp | — | GATED |  |  |
| MOT-02 | Motion: slot selection | theme=dark | `—` | dark/MOT-02.webp | — | GATED |  |  |
| MOT-03 | Motion: booking confirmation | motion=normal | `—` | light/MOT-03.webp | — |  |  |  |
| MOT-03 | Motion: booking confirmation | motion=reduced | `—` | light/MOT-03__motion=reduced.webp | — |  |  |  |
| MOT-03 | Motion: booking confirmation | theme=dark | `—` | dark/MOT-03.webp | — |  |  |  |
| MOT-04 | Motion: payment result | motion=normal | `—` | light/MOT-04.webp | — |  |  |  |
| MOT-04 | Motion: payment result | motion=reduced | `—` | light/MOT-04__motion=reduced.webp | — |  |  |  |
| MOT-04 | Motion: payment result | theme=dark | `—` | dark/MOT-04.webp | — |  |  |  |
| MOT-05 | Motion: wallet reconciliation | motion=normal | `—` | light/MOT-05.webp | — |  |  |  |
| MOT-05 | Motion: wallet reconciliation | motion=reduced | `—` | light/MOT-05__motion=reduced.webp | — |  |  |  |
| MOT-05 | Motion: wallet reconciliation | theme=dark | `—` | dark/MOT-05.webp | — |  |  |  |
| MOT-06 | Motion: offer expiry | motion=normal | `—` | light/MOT-06.webp | — |  |  |  |
| MOT-06 | Motion: offer expiry | motion=reduced | `—` | light/MOT-06__motion=reduced.webp | — |  |  |  |
| MOT-06 | Motion: offer expiry | theme=dark | `—` | dark/MOT-06.webp | — |  |  |  |
| MOT-07 | Motion: publish and send back | motion=normal | `—` | light/MOT-07.webp | — |  |  |  |
| MOT-07 | Motion: publish and send back | motion=reduced | `—` | light/MOT-07__motion=reduced.webp | — |  |  |  |
| MOT-07 | Motion: publish and send back | theme=dark | `—` | dark/MOT-07.webp | — |  |  |  |
| MOT-08 | Motion: sheet dismissal | motion=normal | `—` | light/MOT-08.webp | — |  |  |  |
| MOT-08 | Motion: sheet dismissal | motion=reduced | `—` | light/MOT-08__motion=reduced.webp | — |  |  |  |
| MOT-08 | Motion: sheet dismissal | theme=dark | `—` | dark/MOT-08.webp | — |  |  |  |

## App icon

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ICN-01 | App icon | default | `—` | light/ICN-01.webp | — |  |  |  |
| ICN-01 | App icon | theme=dark | `—` | dark/ICN-01.webp | — |  |  |  |

## Booking

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BKG-10 | BKG-10 Choose areas | state=some | `/book/areas` | light/BKG-10.webp | N-TRT-1 |  |  |  |
| BKG-10 | BKG-10 Choose areas | state=none | `/book/areas` | light/BKG-10__state=none.webp | N-TRT-1 |  |  |  |
| BKG-10 | BKG-10 Choose areas | state=max | `/book/areas` | light/BKG-10__state=max.webp | N-TRT-1 |  |  |  |
| BKG-10 | BKG-10 Choose areas | set=women | `/book/areas` | light/BKG-10.webp | N-TRT-1 |  |  |  |
| BKG-10 | BKG-10 Choose areas | set=men | `/book/areas` | light/BKG-10__set=men.webp | N-TRT-1 |  |  |  |
| BKG-10 | BKG-10 Choose areas | mode=handoff | `/book/areas` | light/BKG-10.webp | N-TRT-1 |  |  |  |
| BKG-10 | BKG-10 Choose areas | mode=inapp | `/book/areas` | light/BKG-10__mode=inapp.webp | N-TRT-1 | GATED |  |  |
| BKG-10 | BKG-10 Choose areas | theme=dark | `/book/areas` | dark/BKG-10.webp | N-TRT-1 |  |  |  |
| BKG-11 | BKG-11 Your visit | state=several | `/book/basket` | light/BKG-11.webp | — | GATED |  |  |
| BKG-11 | BKG-11 Your visit | state=one | `/book/basket` | light/BKG-11__state=one.webp | — | GATED |  |  |
| BKG-11 | BKG-11 Your visit | state=toolong | `/book/basket` | light/BKG-11__state=toolong.webp | — | GATED |  |  |
| BKG-11 | BKG-11 Your visit | theme=dark | `/book/basket` | dark/BKG-11.webp | — | GATED |  |  |
| BKG-12 | BKG-12 How booking works | state=first | `/book/how-it-works` | light/BKG-12.webp | R4-BKG-3, R4-BKG-4 |  |  |  |
| BKG-12 | BKG-12 How booking works | state=dontshow | `/book/how-it-works` | light/BKG-12__state=dontshow.webp | R4-BKG-3, R4-BKG-4 |  |  |  |
| BKG-12 | BKG-12 How booking works | theme=dark | `/book/how-it-works` | dark/BKG-12.webp | R4-BKG-3, R4-BKG-4 |  |  |  |

## Wallet

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WAL-13 | WAL-13 Gift design | state=selected | `/wallet/gift/design` | light/WAL-13.webp | — |  |  |  |
| WAL-13 | WAL-13 Gift design | state=loading | `/wallet/gift/design` | light/WAL-13__state=loading.webp | — |  |  |  |
| WAL-13 | WAL-13 Gift design | theme=dark | `/wallet/gift/design` | dark/WAL-13.webp | — |  |  |  |

## Support and care

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SUP-04 | SUP-04 Ask us | state=empty | `/support/ask` | light/SUP-04__state=empty.webp | R4-TRT-7 |  |  |  |
| SUP-04 | SUP-04 Ask us | state=filled | `/support/ask` | — | R4-TRT-7 |  |  |  |
| SUP-04 | SUP-04 Ask us | state=error | `/support/ask` | light/SUP-04__state=error.webp | R4-TRT-7 |  |  |  |
| SUP-04 | SUP-04 Ask us | state=sending | `/support/ask` | light/SUP-04__state=sending.webp | R4-TRT-7 |  |  |  |
| SUP-04 | SUP-04 Ask us | theme=dark | `/support/ask` | dark/SUP-04.webp | R4-TRT-7 |  |  |  |
| SUP-05 | SUP-05 Question sent | default | `/support/ask/sent` | light/SUP-05.webp | — |  |  |  |
| SUP-05 | SUP-05 Question sent | theme=dark | `/support/ask/sent` | dark/SUP-05.webp | — |  |  |  |

## Staff

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| STF-23 | STF-23 Today | state=ready | `/staff/today` | light/STF-23.webp | R4-STF-1, NG-DS-18, R4-STF-8 |  |  |  |
| STF-23 | STF-23 Today | state=empty | `/staff/today` | light/STF-23__state=empty.webp | R4-STF-1, NG-DS-18, R4-STF-8 |  |  |  |
| STF-23 | STF-23 Today | mode=handoff | `/staff/today` | light/STF-23.webp | R4-STF-1, NG-DS-18, R4-STF-8 |  |  |  |
| STF-23 | STF-23 Today | mode=inapp | `/staff/today` | light/STF-23__mode=inapp.webp | R4-STF-1, NG-DS-18, R4-STF-8 | GATED |  |  |
| STF-23 | STF-23 Today | role=Front desk | `/staff/today` | light/STF-23.webp | R4-STF-1, NG-DS-18, R4-STF-8 |  |  |  |
| STF-23 | STF-23 Today | role=Owner | `/staff/today` | light/STF-23__role=Owner.webp | R4-STF-1, NG-DS-18, R4-STF-8 |  |  |  |
| STF-23 | STF-23 Today | theme=dark | `/staff/today` | dark/STF-23.webp | R4-STF-1, NG-DS-18, R4-STF-8 |  |  |  |
| STF-24 | STF-24 Request detail | state=pending | `/staff/requests/[id]` | light/STF-24.webp | R4-STF-1, NG-ST-24 |  |  |  |
| STF-24 | STF-24 Request detail | state=done | `/staff/requests/[id]` | light/STF-24__state=done.webp | R4-STF-1, NG-ST-24 |  |  |  |
| STF-24 | STF-24 Request detail | mode=handoff | `/staff/requests/[id]` | light/STF-24.webp | R4-STF-1, NG-ST-24 |  |  |  |
| STF-24 | STF-24 Request detail | mode=inapp | `/staff/requests/[id]` | light/STF-24__mode=inapp.webp | R4-STF-1, NG-ST-24 | GATED |  |  |
| STF-24 | STF-24 Request detail | role=Front desk | `/staff/requests/[id]` | light/STF-24.webp | R4-STF-1, NG-ST-24 |  |  |  |
| STF-24 | STF-24 Request detail | role=Owner | `/staff/requests/[id]` | light/STF-24__role=Owner.webp | R4-STF-1, NG-ST-24 |  |  |  |
| STF-24 | STF-24 Request detail | theme=dark | `/staff/requests/[id]` | dark/STF-24.webp | R4-STF-1, NG-ST-24 |  |  |  |
| STF-25 | STF-25 Counter redemption | state=found | `/staff/redeem` | light/STF-25.webp | R4-STF-10 |  |  |  |
| STF-25 | STF-25 Counter redemption | state=notenough | `/staff/redeem` | light/STF-25__state=notenough.webp | R4-STF-10 |  |  |  |
| STF-25 | STF-25 Counter redemption | state=done | `/staff/redeem` | light/STF-25__state=done.webp | R4-STF-10 |  |  |  |
| STF-25 | STF-25 Counter redemption | role=Front desk | `/staff/redeem` | light/STF-25.webp | R4-STF-10 |  |  |  |
| STF-25 | STF-25 Counter redemption | role=Owner | `/staff/redeem` | light/STF-25__role=Owner.webp | R4-STF-10 |  |  |  |
| STF-25 | STF-25 Counter redemption | theme=dark | `/staff/redeem` | dark/STF-25.webp | R4-STF-10 |  |  |  |
| STF-26 | STF-26 Customer search | state=results | `/staff/customers` | light/STF-26.webp | NG-ST-24 |  |  |  |
| STF-26 | STF-26 Customer search | state=none | `/staff/customers` | light/STF-26__state=none.webp | NG-ST-24 |  |  |  |
| STF-26 | STF-26 Customer search | role=Front desk | `/staff/customers` | light/STF-26.webp | NG-ST-24 |  |  |  |
| STF-26 | STF-26 Customer search | role=Owner | `/staff/customers` | light/STF-26__role=Owner.webp | NG-ST-24 |  |  |  |
| STF-26 | STF-26 Customer search | theme=dark | `/staff/customers` | dark/STF-26.webp | NG-ST-24 |  |  |  |
| STF-27 | STF-27 Customer profile | state=full | `/staff/customers/[id]` | light/STF-27.webp | R4-STF-11, NG-ST-24, R4-STF-8 |  |  |  |
| STF-27 | STF-27 Customer profile | state=legacy | `/staff/customers/[id]` | light/STF-27__state=legacy.webp | R4-STF-11, NG-ST-24, R4-STF-8 |  |  |  |
| STF-27 | STF-27 Customer profile | role=Front desk | `/staff/customers/[id]` | light/STF-27.webp | R4-STF-11, NG-ST-24, R4-STF-8 |  |  |  |
| STF-27 | STF-27 Customer profile | role=Owner | `/staff/customers/[id]` | light/STF-27__role=Owner.webp | R4-STF-11, NG-ST-24, R4-STF-8 |  |  |  |
| STF-27 | STF-27 Customer profile | theme=dark | `/staff/customers/[id]` | dark/STF-27.webp | R4-STF-11, NG-ST-24, R4-STF-8 |  |  |  |
| STF-28 | STF-28 Account match check | state=match | `/staff/customers/[id]/match` | light/STF-28.webp | R4-STF-11 |  |  |  |
| STF-28 | STF-28 Account match check | state=partial | `/staff/customers/[id]/match` | light/STF-28__state=partial.webp | R4-STF-11 |  |  |  |
| STF-28 | STF-28 Account match check | state=reject | `/staff/customers/[id]/match` | light/STF-28__state=reject.webp | R4-STF-11 |  |  |  |
| STF-28 | STF-28 Account match check | role=Owner | `/staff/customers/[id]/match` | light/STF-28.webp | R4-STF-11 |  |  |  |
| STF-28 | STF-28 Account match check | role=Front desk | `/staff/customers/[id]/match` | light/STF-28__role=Front desk.webp | R4-STF-11 |  |  |  |
| STF-28 | STF-28 Account match check | theme=dark | `/staff/customers/[id]/match` | dark/STF-28.webp | R4-STF-11 |  |  |  |
| STF-29 | STF-29 Support inbox | state=list | `/staff/inbox` | light/STF-29.webp | R4-STF-11, NG-DS-18 |  |  |  |
| STF-29 | STF-29 Support inbox | state=empty | `/staff/inbox` | light/STF-29__state=empty.webp | R4-STF-11, NG-DS-18 |  |  |  |
| STF-29 | STF-29 Support inbox | role=Front desk | `/staff/inbox` | light/STF-29.webp | R4-STF-11, NG-DS-18 |  |  |  |
| STF-29 | STF-29 Support inbox | role=Owner | `/staff/inbox` | light/STF-29__role=Owner.webp | R4-STF-11, NG-DS-18 |  |  |  |
| STF-29 | STF-29 Support inbox | theme=dark | `/staff/inbox` | dark/STF-29.webp | R4-STF-11, NG-DS-18 |  |  |  |
| STF-30 | STF-30 Message | state=draft | `/staff/inbox/[id]` | light/STF-30.webp | R4-STF-11, N-STF-23, R4-STF-5 |  |  |  |
| STF-30 | STF-30 Message | state=sent | `/staff/inbox/[id]` | light/STF-30__state=sent.webp | R4-STF-11, N-STF-23, R4-STF-5 |  |  |  |
| STF-30 | STF-30 Message | state=failed | `/staff/inbox/[id]` | light/STF-30__state=failed.webp | R4-STF-11, N-STF-23, R4-STF-5 |  |  |  |
| STF-30 | STF-30 Message | role=Front desk | `/staff/inbox/[id]` | light/STF-30.webp | R4-STF-11, N-STF-23, R4-STF-5 |  |  |  |
| STF-30 | STF-30 Message | role=Owner | `/staff/inbox/[id]` | light/STF-30__role=Owner.webp | R4-STF-11, N-STF-23, R4-STF-5 |  |  |  |
| STF-30 | STF-30 Message | theme=dark | `/staff/inbox/[id]` | dark/STF-30.webp | R4-STF-11, N-STF-23, R4-STF-5 |  |  |  |
| STF-15 | STF-15 Packages | view=all | `/staff/packages` | light/STF-15.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-15 | STF-15 Packages | view=archived | `/staff/packages` | light/STF-15__view=archived.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-15 | STF-15 Packages | view=empty | `/staff/packages` | light/STF-15__view=empty.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-15 | STF-15 Packages | role=Owner | `/staff/packages` | light/STF-15.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-15 | STF-15 Packages | role=Editor | `/staff/packages` | light/STF-15__role=Editor.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-15 | STF-15 Packages | theme=dark | `/staff/packages` | dark/STF-15.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-16 | STF-16 Package edit | state=ready | `/staff/packages/[id]` | light/STF-16.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | state=invalid | `/staff/packages/[id]` | light/STF-16__state=invalid.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | state=live | `/staff/packages/[id]` | light/STF-16__state=live.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | state=conflict | `/staff/packages/[id]` | light/STF-16__state=conflict.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | state=offline | `/staff/packages/[id]` | light/STF-16__state=offline.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | state=savefailed | `/staff/packages/[id]` | light/STF-16__state=savefailed.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | role=Owner | `/staff/packages/[id]` | light/STF-16.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | role=Editor | `/staff/packages/[id]` | light/STF-16__role=Editor.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-16 | STF-16 Package edit | theme=dark | `/staff/packages/[id]` | dark/STF-16.webp | NG-DS-18, R4-DS-5, NG-ST-21, N-SEL-2 |  |  |  |
| STF-17 | STF-17 Gift-card settings | state=ready | `/staff/gift-cards/settings` | light/STF-17.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | state=saved | `/staff/gift-cards/settings` | light/STF-17__state=saved.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | state=invalid | `/staff/gift-cards/settings` | light/STF-17__state=invalid.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | state=conflict | `/staff/gift-cards/settings` | light/STF-17__state=conflict.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | state=offline | `/staff/gift-cards/settings` | light/STF-17__state=offline.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | state=savefailed | `/staff/gift-cards/settings` | light/STF-17__state=savefailed.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | role=Owner | `/staff/gift-cards/settings` | light/STF-17.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-17 | STF-17 Gift-card settings | theme=dark | `/staff/gift-cards/settings` | dark/STF-17.webp | N-SEL-2, R4-SEL-12 |  |  |  |
| STF-18 | STF-18 Gift-card actions | state=found | `/staff/gift-cards/[id]` | light/STF-18.webp | NG-ST-24, N-SEL-7 |  |  |  |
| STF-18 | STF-18 Gift-card actions | state=sent | `/staff/gift-cards/[id]` | light/STF-18__state=sent.webp | NG-ST-24, N-SEL-7 |  |  |  |
| STF-18 | STF-18 Gift-card actions | state=voided | `/staff/gift-cards/[id]` | light/STF-18__state=voided.webp | NG-ST-24, N-SEL-7 |  |  |  |
| STF-18 | STF-18 Gift-card actions | role=Owner | `/staff/gift-cards/[id]` | light/STF-18.webp | NG-ST-24, N-SEL-7 |  |  |  |
| STF-18 | STF-18 Gift-card actions | role=Front desk | `/staff/gift-cards/[id]` | light/STF-18__role=Front desk.webp | NG-ST-24, N-SEL-7 |  |  |  |
| STF-18 | STF-18 Gift-card actions | theme=dark | `/staff/gift-cards/[id]` | dark/STF-18.webp | NG-ST-24, N-SEL-7 |  |  |  |
| STF-19 | STF-19 Promo codes | view=all | `/staff/promo-codes` | light/STF-19.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-19 | STF-19 Promo codes | view=archived | `/staff/promo-codes` | light/STF-19__view=archived.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-19 | STF-19 Promo codes | role=Owner | `/staff/promo-codes` | light/STF-19.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-19 | STF-19 Promo codes | role=Editor | `/staff/promo-codes` | light/STF-19__role=Editor.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-19 | STF-19 Promo codes | theme=dark | `/staff/promo-codes` | dark/STF-19.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-20 | STF-20 Promo code edit | state=ready | `/staff/promo-codes/[id]` | light/STF-20.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | state=duplicate | `/staff/promo-codes/[id]` | light/STF-20__state=duplicate.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | state=invalid | `/staff/promo-codes/[id]` | light/STF-20__state=invalid.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | state=conflict | `/staff/promo-codes/[id]` | light/STF-20__state=conflict.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | state=offline | `/staff/promo-codes/[id]` | light/STF-20__state=offline.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | state=savefailed | `/staff/promo-codes/[id]` | light/STF-20__state=savefailed.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | role=Owner | `/staff/promo-codes/[id]` | light/STF-20.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | role=Editor | `/staff/promo-codes/[id]` | light/STF-20__role=Editor.webp | N-SEL-2 |  |  |  |
| STF-20 | STF-20 Promo code edit | theme=dark | `/staff/promo-codes/[id]` | dark/STF-20.webp | N-SEL-2 |  |  |  |
| STF-34 | STF-34 Home layout | state=set | `/staff/home-layout` | light/STF-34.webp | R4-SEL-1, N-SEL-2, R4-SEL-6 |  |  |  |
| STF-34 | STF-34 Home layout | state=empty | `/staff/home-layout` | light/STF-34__state=empty.webp | R4-SEL-1, N-SEL-2, R4-SEL-6 |  |  |  |
| STF-34 | STF-34 Home layout | role=Owner | `/staff/home-layout` | light/STF-34.webp | R4-SEL-1, N-SEL-2, R4-SEL-6 |  |  |  |
| STF-34 | STF-34 Home layout | role=Editor | `/staff/home-layout` | light/STF-34__role=Editor.webp | R4-SEL-1, N-SEL-2, R4-SEL-6 |  |  |  |
| STF-34 | STF-34 Home layout | theme=dark | `/staff/home-layout` | dark/STF-34.webp | R4-SEL-1, N-SEL-2, R4-SEL-6 |  |  |  |
| STF-35 | STF-35 Push message | state=ready | `/staff/push` | light/STF-35.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | state=scheduled | `/staff/push` | light/STF-35__state=scheduled.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | state=sent | `/staff/push` | light/STF-35__state=sent.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | state=noaudience | `/staff/push` | light/STF-35__state=noaudience.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | state=conflict | `/staff/push` | light/STF-35__state=conflict.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | state=offline | `/staff/push` | light/STF-35__state=offline.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | state=savefailed | `/staff/push` | light/STF-35__state=savefailed.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | role=Owner | `/staff/push` | light/STF-35.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-35 | STF-35 Push message | theme=dark | `/staff/push` | dark/STF-35.webp | N-SEL-2, R4-SEL-10 |  |  |  |
| STF-21 | STF-21 Professionals | view=all | `/staff/professionals` | light/STF-21.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-21 | STF-21 Professionals | view=archived | `/staff/professionals` | light/STF-21__view=archived.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-21 | STF-21 Professionals | role=Owner | `/staff/professionals` | light/STF-21.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-21 | STF-21 Professionals | role=Editor | `/staff/professionals` | light/STF-21__role=Editor.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-21 | STF-21 Professionals | theme=dark | `/staff/professionals` | dark/STF-21.webp | R4-STF-2, R4-SEL-4 |  |  |  |
| STF-22 | STF-22 Professional edit | state=ready | `/staff/professionals/[id]` | light/STF-22.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | state=consent | `/staff/professionals/[id]` | light/STF-22__state=consent.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | state=live | `/staff/professionals/[id]` | light/STF-22__state=live.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | state=conflict | `/staff/professionals/[id]` | light/STF-22__state=conflict.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | state=offline | `/staff/professionals/[id]` | light/STF-22__state=offline.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | state=savefailed | `/staff/professionals/[id]` | light/STF-22__state=savefailed.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | role=Owner | `/staff/professionals/[id]` | light/STF-22.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | role=Editor | `/staff/professionals/[id]` | light/STF-22__role=Editor.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-22 | STF-22 Professional edit | theme=dark | `/staff/professionals/[id]` | dark/STF-22.webp | NG-DS-18, R4-DS-5, N-SEL-2, R4-SEL-13, R4-SEL-5 |  |  |  |
| STF-38 | STF-38 Team member | state=active | `/staff/team/[id]` | light/STF-38.webp | N-SEL-17, R4-SEL-6, R4-SEL-9 |  |  |  |
| STF-38 | STF-38 Team member | state=invited | `/staff/team/[id]` | light/STF-38__state=invited.webp | N-SEL-17, R4-SEL-6, R4-SEL-9 |  |  |  |
| STF-38 | STF-38 Team member | state=removed | `/staff/team/[id]` | light/STF-38__state=removed.webp | N-SEL-17, R4-SEL-6, R4-SEL-9 |  |  |  |
| STF-38 | STF-38 Team member | role=Owner | `/staff/team/[id]` | light/STF-38.webp | N-SEL-17, R4-SEL-6, R4-SEL-9 |  |  |  |
| STF-38 | STF-38 Team member | theme=dark | `/staff/team/[id]` | dark/STF-38.webp | N-SEL-17, R4-SEL-6, R4-SEL-9 |  |  |  |
| STF-36 | STF-36 Media library | state=library | `/staff/media` | light/STF-36.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-36 | STF-36 Media library | state=empty | `/staff/media` | light/STF-36__state=empty.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-36 | STF-36 Media library | state=uploading | `/staff/media` | light/STF-36__state=uploading.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-36 | STF-36 Media library | state=rights | `/staff/media` | light/STF-36__state=rights.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-36 | STF-36 Media library | role=Owner | `/staff/media` | light/STF-36.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-36 | STF-36 Media library | role=Editor | `/staff/media` | light/STF-36__role=Editor.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-36 | STF-36 Media library | theme=dark | `/staff/media` | dark/STF-36.webp | NG-DS-18, R4-DS-6, N-SEL-15 |  |  |  |
| STF-40 | STF-40 FAQ editor | state=ready | `/staff/services/[id]/faq` | light/STF-40.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | state=live | `/staff/services/[id]/faq` | light/STF-40__state=live.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | state=conflict | `/staff/services/[id]/faq` | light/STF-40__state=conflict.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | state=offline | `/staff/services/[id]/faq` | light/STF-40__state=offline.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | state=savefailed | `/staff/services/[id]/faq` | light/STF-40__state=savefailed.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | role=Owner | `/staff/services/[id]/faq` | light/STF-40.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | role=Editor | `/staff/services/[id]/faq` | light/STF-40__role=Editor.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-40 | STF-40 FAQ editor | theme=dark | `/staff/services/[id]/faq` | dark/STF-40.webp | R4-STF-3, N-SEL-19, N-SEL-2 |  |  |  |
| STF-41 | STF-41 Import: file and columns | state=mapped | `/staff/import` | light/STF-41.webp | — |  |  |  |
| STF-41 | STF-41 Import: file and columns | state=missing | `/staff/import` | light/STF-41__state=missing.webp | — |  |  |  |
| STF-41 | STF-41 Import: file and columns | role=Owner | `/staff/import` | light/STF-41.webp | — |  |  |  |
| STF-41 | STF-41 Import: file and columns | role=Editor | `/staff/import` | light/STF-41__role=Editor.webp | — |  |  |  |
| STF-41 | STF-41 Import: file and columns | theme=dark | `/staff/import` | dark/STF-41.webp | — |  |  |  |
| STF-42 | STF-42 Import: review | state=review | `/staff/import/review` | light/STF-42.webp | NG-ST-21, R4-SEL-3 |  |  |  |
| STF-42 | STF-42 Import: review | state=conflicts | `/staff/import/review` | light/STF-42__state=conflicts.webp | NG-ST-21, R4-SEL-3 |  |  |  |
| STF-42 | STF-42 Import: review | state=published | `/staff/import/review` | light/STF-42__state=published.webp | NG-ST-21, R4-SEL-3 |  |  |  |
| STF-42 | STF-42 Import: review | role=Owner | `/staff/import/review` | light/STF-42.webp | NG-ST-21, R4-SEL-3 |  |  |  |
| STF-42 | STF-42 Import: review | role=Editor | `/staff/import/review` | light/STF-42__role=Editor.webp | NG-ST-21, R4-SEL-3 |  |  |  |
| STF-42 | STF-42 Import: review | theme=dark | `/staff/import/review` | dark/STF-42.webp | NG-ST-21, R4-SEL-3 |  |  |  |
| STF-39 | STF-39 Archive or delete | kind=archive | `(dialog) archive / delete / restore` | light/STF-39.webp | NG-ST-24, R4-STF-2 |  |  |  |
| STF-39 | STF-39 Archive or delete | kind=delete | `(dialog) archive / delete / restore` | light/STF-39__kind=delete.webp | NG-ST-24, R4-STF-2 |  |  |  |
| STF-39 | STF-39 Archive or delete | kind=restore | `(dialog) archive / delete / restore` | light/STF-39__kind=restore.webp | NG-ST-24, R4-STF-2 |  |  |  |
| STF-39 | STF-39 Archive or delete | role=Owner | `(dialog) archive / delete / restore` | light/STF-39.webp | NG-ST-24, R4-STF-2 |  |  |  |
| STF-39 | STF-39 Archive or delete | role=Editor | `(dialog) archive / delete / restore` | light/STF-39__role=Editor.webp | NG-ST-24, R4-STF-2 |  |  |  |
| STF-39 | STF-39 Archive or delete | theme=dark | `(dialog) archive / delete / restore` | dark/STF-39.webp | NG-ST-24, R4-STF-2 |  |  |  |
| STF-31 | STF-31 Clinic info | state=ready | `/staff/settings/clinic` | light/STF-31.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | state=saved | `/staff/settings/clinic` | light/STF-31__state=saved.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | state=overlap | `/staff/settings/clinic` | light/STF-31__state=overlap.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | state=conflict | `/staff/settings/clinic` | light/STF-31__state=conflict.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | state=offline | `/staff/settings/clinic` | light/STF-31__state=offline.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | state=savefailed | `/staff/settings/clinic` | light/STF-31__state=savefailed.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | role=Owner | `/staff/settings/clinic` | light/STF-31.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-31 | STF-31 Clinic info | theme=dark | `/staff/settings/clinic` | dark/STF-31.webp | NG-DS-18, NG-ST-24, N-SEL-2 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | state=ready | `/staff/settings/rules` | light/STF-32.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | state=changed | `/staff/settings/rules` | light/STF-32__state=changed.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | state=conflict | `/staff/settings/rules` | light/STF-32__state=conflict.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | state=offline | `/staff/settings/rules` | light/STF-32__state=offline.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | state=savefailed | `/staff/settings/rules` | light/STF-32__state=savefailed.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | role=Owner | `/staff/settings/rules` | light/STF-32.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-32 | STF-32 Booking and payment rules | theme=dark | `/staff/settings/rules` | dark/STF-32.webp | NG-DS-18, N-SEL-2, R4-SEL-8 |  |  |  |
| STF-33 | STF-33 Policies | view=list | `/staff/policies` | light/STF-33.webp | NG-ST-24, N-SEL-2 |  |  |  |
| STF-33 | STF-33 Policies | view=editor | `/staff/policies` | light/STF-33__view=editor.webp | NG-ST-24, N-SEL-2 |  |  |  |
| STF-33 | STF-33 Policies | view=history | `/staff/policies` | light/STF-33__view=history.webp | NG-ST-24, N-SEL-2 |  |  |  |
| STF-33 | STF-33 Policies | role=Owner | `/staff/policies` | light/STF-33.webp | NG-ST-24, N-SEL-2 |  |  |  |
| STF-33 | STF-33 Policies | role=Editor | `/staff/policies` | light/STF-33__role=Editor.webp | NG-ST-24, N-SEL-2 |  |  |  |
| STF-33 | STF-33 Policies | theme=dark | `/staff/policies` | dark/STF-33.webp | NG-ST-24, N-SEL-2 |  |  |  |
| STF-37 | STF-37 Reports | state=month | `/staff/reports` | light/STF-37.webp | NG-DS-18, NG-ST-24, R4-SEL-11 |  |  |  |
| STF-37 | STF-37 Reports | state=empty | `/staff/reports` | light/STF-37__state=empty.webp | NG-DS-18, NG-ST-24, R4-SEL-11 |  |  |  |
| STF-37 | STF-37 Reports | state=loading | `/staff/reports` | light/STF-37__state=loading.webp | NG-DS-18, NG-ST-24, R4-SEL-11 |  |  |  |
| STF-37 | STF-37 Reports | role=Owner | `/staff/reports` | light/STF-37.webp | NG-DS-18, NG-ST-24, R4-SEL-11 |  |  |  |
| STF-37 | STF-37 Reports | theme=dark | `/staff/reports` | dark/STF-37.webp | NG-DS-18, NG-ST-24, R4-SEL-11 |  |  |  |

## Staff tablet

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TAB-01 | TAB-01 Service edit (tablet) | role=Owner | `—` | light/TAB-01.webp | N-DS-5, R4-DS-1, R4-DS-2, R4-DS-3, R4-DS-4 |  |  |  |
| TAB-01 | TAB-01 Service edit (tablet) | role=Editor | `—` | light/TAB-01__role=Editor.webp | N-DS-5, R4-DS-1, R4-DS-2, R4-DS-3, R4-DS-4 |  |  |  |
| TAB-01 | TAB-01 Service edit (tablet) | theme=dark | `—` | dark/TAB-01.webp | N-DS-5, R4-DS-1, R4-DS-2, R4-DS-3, R4-DS-4 |  |  |  |
| TAB-02 | TAB-02 Campaign edit (tablet) | role=Owner | `—` | light/TAB-02.webp | N-DS-5, R4-DS-1, R4-DS-3, R4-DS-5 |  |  |  |
| TAB-02 | TAB-02 Campaign edit (tablet) | role=Editor | `—` | light/TAB-02__role=Editor.webp | N-DS-5, R4-DS-1, R4-DS-3, R4-DS-5 |  |  |  |
| TAB-02 | TAB-02 Campaign edit (tablet) | theme=dark | `—` | dark/TAB-02.webp | N-DS-5, R4-DS-1, R4-DS-3, R4-DS-5 |  |  |  |
| TAB-03 | TAB-03 Package edit (tablet) | role=Owner | `—` | light/TAB-03.webp | N-DS-5, R4-DS-1, R4-DS-3, R4-DS-4, R4-DS-5 |  |  |  |
| TAB-03 | TAB-03 Package edit (tablet) | role=Editor | `—` | light/TAB-03__role=Editor.webp | N-DS-5, R4-DS-1, R4-DS-3, R4-DS-4, R4-DS-5 |  |  |  |
| TAB-03 | TAB-03 Package edit (tablet) | theme=dark | `—` | dark/TAB-03.webp | N-DS-5, R4-DS-1, R4-DS-3, R4-DS-4, R4-DS-5 |  |  |  |
| TAB-04 | TAB-04 Professional edit (tablet) | role=Owner | `—` | light/TAB-04.webp | N-DS-5, NG-ST-24, R4-DS-1, R4-DS-3, R4-DS-4, R4-DS-5, R4-DS-6 |  |  |  |
| TAB-04 | TAB-04 Professional edit (tablet) | role=Editor | `—` | light/TAB-04__role=Editor.webp | N-DS-5, NG-ST-24, R4-DS-1, R4-DS-3, R4-DS-4, R4-DS-5, R4-DS-6 |  |  |  |
| TAB-04 | TAB-04 Professional edit (tablet) | theme=dark | `—` | dark/TAB-04.webp | N-DS-5, NG-ST-24, R4-DS-1, R4-DS-3, R4-DS-4, R4-DS-5, R4-DS-6 |  |  |  |
| TAB-05 | TAB-05 Booking and payment rules (tablet) | role=Owner | `—` | light/TAB-05.webp | R4-DS-1, N-DS-9 |  |  |  |
| TAB-05 | TAB-05 Booking and payment rules (tablet) | theme=dark | `—` | dark/TAB-05.webp | R4-DS-1, N-DS-9 |  |  |  |
| TAB-06 | TAB-06 Push message (tablet) | role=Owner | `—` | light/TAB-06.webp | R4-DS-1, R4-DS-3 |  |  |  |
| TAB-06 | TAB-06 Push message (tablet) | theme=dark | `—` | dark/TAB-06.webp | R4-DS-1, R4-DS-3 |  |  |  |
| TAB-07 | TAB-07 Import review (tablet) | role=Owner | `—` | light/TAB-07.webp | N-DS-5, R4-DS-1, N-DS-11, R4-DS-7 |  |  |  |
| TAB-07 | TAB-07 Import review (tablet) | role=Editor | `—` | light/TAB-07__role=Editor.webp | N-DS-5, R4-DS-1, N-DS-11, R4-DS-7 |  |  |  |
| TAB-07 | TAB-07 Import review (tablet) | theme=dark | `—` | dark/TAB-07.webp | N-DS-5, R4-DS-1, N-DS-11, R4-DS-7 |  |  |  |

## Web pages

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WEB-01 | WEB-01 Gift claim (web) | state=ready | `https://app.nanobeautystar.com/gift/[code]` | light/WEB-01.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-01 | WEB-01 Gift claim (web) | state=code | `https://app.nanobeautystar.com/gift/[code]` | light/WEB-01__state=code.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-01 | WEB-01 Gift claim (web) | state=error | `https://app.nanobeautystar.com/gift/[code]` | light/WEB-01__state=error.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-01 | WEB-01 Gift claim (web) | theme=dark | `https://app.nanobeautystar.com/gift/[code]` | dark/WEB-01.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-02 | WEB-02 Gift claimed (web) | default | `https://app.nanobeautystar.com/gift/[code]` | light/WEB-02.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-02 | WEB-02 Gift claimed (web) | theme=dark | `https://app.nanobeautystar.com/gift/[code]` | dark/WEB-02.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-03 | WEB-03 Delete account (web) | state=phone | `https://app.nanobeautystar.com/delete` | light/WEB-03.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-03 | WEB-03 Delete account (web) | state=code | `https://app.nanobeautystar.com/delete` | light/WEB-03__state=code.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-03 | WEB-03 Delete account (web) | state=error | `https://app.nanobeautystar.com/delete` | light/WEB-03__state=error.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-03 | WEB-03 Delete account (web) | theme=dark | `https://app.nanobeautystar.com/delete` | dark/WEB-03.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-04 | WEB-04 Deletion requested (web) | default | `https://app.nanobeautystar.com/delete` | light/WEB-04.webp | NG-API-7, R4-ACC-3 |  |  |  |
| WEB-04 | WEB-04 Deletion requested (web) | theme=dark | `https://app.nanobeautystar.com/delete` | dark/WEB-04.webp | NG-API-7, R4-ACC-3 |  |  |  |

## Notification templates

| Board | Title | State | Route | Render | Open items (FIX-BRIEF) | Result | Evidence | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| NTF-01 | NTF-01 Booking confirmed | default | `—` | light/NTF-01.webp | NG-WP-6 |  |  |  |
| NTF-01 | NTF-01 Booking confirmed | theme=dark | `—` | dark/NTF-01.webp | NG-WP-6 |  |  |  |
| NTF-02 | NTF-02 Reminder | default | `—` | light/NTF-02.webp | NG-WP-6, R4-ACC-1 |  |  |  |
| NTF-02 | NTF-02 Reminder | theme=dark | `—` | dark/NTF-02.webp | NG-WP-6, R4-ACC-1 |  |  |  |
| NTF-03 | NTF-03 Visit changed | default | `—` | light/NTF-03.webp | — |  |  |  |
| NTF-03 | NTF-03 Visit changed | theme=dark | `—` | dark/NTF-03.webp | — |  |  |  |
| NTF-04 | NTF-04 Cancelled, refund or credit | default | `—` | light/NTF-04.webp | — |  |  |  |
| NTF-04 | NTF-04 Cancelled, refund or credit | theme=dark | `—` | dark/NTF-04.webp | — |  |  |  |
| NTF-05 | NTF-05 Payment receipt | default | `—` | light/NTF-05.webp | NG-WP-6 |  |  |  |
| NTF-05 | NTF-05 Payment receipt | theme=dark | `—` | dark/NTF-05.webp | NG-WP-6 |  |  |  |
| NTF-06 | NTF-06 Refund status | default | `—` | light/NTF-06.webp | — |  |  |  |
| NTF-06 | NTF-06 Refund status | theme=dark | `—` | dark/NTF-06.webp | — |  |  |  |
| NTF-07 | NTF-07 Gift received | default | `—` | light/NTF-07.webp | — |  |  |  |
| NTF-07 | NTF-07 Gift received | theme=dark | `—` | dark/NTF-07.webp | — |  |  |  |
| NTF-08 | NTF-08 Gift scheduled or sent (buyer) | default | `—` | light/NTF-08.webp | — |  |  |  |
| NTF-08 | NTF-08 Gift scheduled or sent (buyer) | theme=dark | `—` | dark/NTF-08.webp | — |  |  |  |
| NTF-09 | NTF-09 Package session used | default | `—` | light/NTF-09.webp | NG-WP-6 |  |  |  |
| NTF-09 | NTF-09 Package session used | theme=dark | `—` | dark/NTF-09.webp | NG-WP-6 |  |  |  |
| NTF-10 | NTF-10 Support reply | default | `—` | light/NTF-10.webp | — |  |  |  |
| NTF-10 | NTF-10 Support reply | theme=dark | `—` | dark/NTF-10.webp | — |  |  |  |
| NTF-11 | NTF-11 Staff: request needs you | default | `—` | light/NTF-11.webp | NG-WP-6 |  |  |  |
| NTF-11 | NTF-11 Staff: request needs you | theme=dark | `—` | dark/NTF-11.webp | NG-WP-6 |  |  |  |
| NTF-12 | NTF-12 Staff: approval needed | default | `—` | light/NTF-12.webp | NG-WP-6 |  |  |  |
| NTF-12 | NTF-12 Staff: approval needed | theme=dark | `—` | dark/NTF-12.webp | NG-WP-6 |  |  |  |

## Totals (fill in at the end)

| PASS | DEVIATION | GATED | OWNER-CHECK | FAIL | UNCHECKED | Total |
| --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  | 0 | 0 | 616 |


## Items that touch every screen

These apply to all rows: NG-X-1, NG-DS-9, NG-ST-other, NG-DOC-1, NG-DOC-3, NG-DOC-9. Check them on every row.
