# Board specs (generated)

For each board: file, title, routes, booking mode, staff roles, tweak states, components with their key props, every literal text string in markup order, and link targets. Generated on 2026-10-19 from `reference/nano-beauty-dev-handover-v1.2.1/canvas/`. Copy that `renderVals()` computes per state (e.g. counts, eyebrows) is NOT listed here: read the board's `<script>` block. **The board file is the authority; this file is the checklist.**


## Home

### HOM-01 · Guest home

- Board: `canvas/Main.dc.html` (sha256 `bc8c5c73bfb36d90…`)
- Route: `/(tabs)/home` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/(tabs)/home.tsx` · status: implemented · Logo 38 + tertiary sm Sign in, 28 px hero with board ratios, displayLg title, accent-italic subtitle, RatingSummary, Book/Explore hidden while loading, one-row concern chips.
- States: state: ready/loading/offline/oldlink; rating: off/on
- Links to: AUT-01, BKG-01, TRT-01, TRT-02
- Components:
  - [ ] Logo
  - [ ] Button (variant="tertiary")
  - [ ] Banner (tone="offline", title="You’re offline")
  - [ ] Banner (tone="info", title="Link not found")
  - [ ] Skeleton
  - [ ] PhotoFrame (alt="Aesthetician giving a facial treatment at Nano Beauty")
  - [ ] RatingSummary (source="Fresha")
  - [ ] Button
  - [ ] Button (variant="secondary")
  - [ ] Chip
  - [ ] TabBar (value="home")
- Text (exact copy):
  - [ ] Sign in
  - [ ] Showing treatments saved on this phone. Booking needs a connection.
  - [ ] That link is old or no longer available, so we brought you Home.
  - [ ] Skin care, by appointment.
  - [ ] A medical spa in New Westminster
  - [ ] Book appointment
  - [ ] Explore treatments
  - [ ] What would you like to work on?
  - [ ] Pigmentation
  - [ ] Skin tightening
  - [ ] Unwanted hair

### HOM-02 · Home with next visit

- Board: `canvas/HOM-02.dc.html` (sha256 `c776bfc60d0dc53e…`)
- Route: `/(tabs)/home` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/(tabs)/home.tsx` · status: partial · Missing Messages bell, 'Before your visit' care row and 'Your value' group; inapp eyebrow copy wrong; offline banner above the greeting.
- States: state: ready/offline; mode: handoff/inapp; sync: synced/notsynced
- Links to: ACC-01, ACC-04, BKG-01, BKG-08, CAR-01, VIS-02, WAL-03, WAL-04
- Components:
  - [ ] Logo
  - [ ] IconButton (icon="bell", label="Messages")
  - [ ] IconButton (icon="user-circle", label="Account", variant="tonal")
  - [ ] Banner (tone="offline", title="You’re offline")
  - [ ] AppointmentPass (service="12D HIFU", date="Thu 16 Oct", time="2:30 pm", provider="Nazanin (Naz)")
  - [ ] Button (variant="secondary", icon-after="arrow-square-out")
  - [ ] Icon (name="calendar-check")
  - [ ] Icon (name="caret-right")
  - [ ] ListGroup (header="Your value")
  - [ ] ListRow (icon="package", title="Laser package", subtitle="Underarm, 6 sessions", value="3 left")
  - [ ] ListRow (icon="gift", title="Gift card", value="$95")
  - [ ] Button (icon="calendar-plus")
  - [ ] TabBar (value="home")
- Text (exact copy):
  - [ ] Good morning, Maria
  - [ ] Last updated today, 9:41 am. Changes need a connection.
  - [ ] Your bookings
  - [ ] Your bookings are in Fresha
  - [ ] We couldn’t load them here yet. Open Fresha to see or change a visit.
  - [ ] Open Fresha
  - [ ] Before your visit: 2 steps
  - [ ] Book

### HOM-03 · Home without a visit

- Board: `canvas/HOM-03.dc.html` (sha256 `db4f9e7d4474c609…`)
- Route: `/(tabs)/home` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/(tabs)/home.tsx` · status: partial · Only 'Welcome back' + offers render; the 'Last visit' card with Book again (both modes) and the Messages bell are missing; a Book FAB is shown that the board doesn't have.
- States: mode: handoff/inapp
- Links to: ACC-01, ACC-04, BKG-03, BKG-12, OFR-01
- Components:
  - [ ] Logo
  - [ ] IconButton (icon="bell", label="Messages")
  - [ ] IconButton (icon="user-circle", label="Account", variant="tonal")
  - [ ] Button (icon="calendar-plus")
  - [ ] Button (icon="calendar-plus", icon-after="arrow-square-out")
  - [ ] OfferCard (eyebrow="Autumn offer", title="15% off laser packages", ends-at="31 Oct, 11:59 pm PT")
  - [ ] TabBar (value="home")
- Text (exact copy):
  - [ ] Welcome back, Maria
  - [ ] Last visit
  - [ ] Laser Hair Removal, 28 Aug
  - [ ] Next session usually due in 4 to 6 weeks.
  - [ ] Book again


## Treatments

### TRT-01 · Treatments

- Board: `canvas/TRT-01.dc.html` (sha256 `9a20ab16e78680c9…`)
- Route: `/(tabs)/treatments` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/(tabs)/treatments.tsx` · status: implemented · Title, search (opens TRT-04), concern chips, 2-col category tiles (76 px, r16), Book FAB, tab bar all match.
- States: none (plus theme light/dark)
- Links to: BKG-01, TRT-02, TRT-04
- Components:
  - [ ] SearchField
  - [ ] Chip
  - [ ] Button (icon="calendar-plus")
  - [ ] TabBar (value="treatments")
- Text (exact copy):
  - [ ] Treatments
  - [ ] What would you like to work on?
  - [ ] Fine lines
  - [ ] Loose skin
  - [ ] Acne and scars
  - [ ] Pigmentation
  - [ ] Hair loss
  - [ ] Unwanted hair
  - [ ] Brows and lashes
  - [ ] Categories
  - [ ] Skin tightening and resurfacing
  - [ ] Injectables and medical
  - [ ] Laser
  - [ ] Facials and skin health
  - [ ] Book

### TRT-02 · Skin tightening treatments

- Board: `canvas/TRT-02.dc.html` (sha256 `f1562583f1da48a4…`)
- Route: `/treatments/list` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/treatments/list.tsx` · status: partial · All three states present; screen is pushed on the root stack so the board's tab bar is missing; iOS back label likely wrong.
- States: state: loaded/empty/loading
- Links to: BKG-01, TRT-02, TRT-03, TRT-05
- Components:
  - [ ] TopBar (title="Skin tightening", back-label="Treatments")
  - [ ] Chip (icon="sliders-horizontal")
  - [ ] ServiceCard (category="Skin tightening", name="12D HIFU", duration="60 to 90 min")
  - [ ] ServiceCard (category="Resurfacing", name="Secret RF Microneedling", duration="75 min")
  - [ ] Skeleton
  - [ ] EmptyState (icon="sliders-horizontal", title="No treatments match")
  - [ ] Button (variant="secondary")
  - [ ] Button (icon="calendar-plus")
  - [ ] TabBar (value="treatments")
- Text (exact copy):
  - [ ] Filters
  - [ ] Try removing a filter. Loose skin and fixed price together match nothing yet.
  - [ ] Clear filters
  - [ ] Book

### TRT-03 · Filters

- Board: `canvas/TRT-03.dc.html` (sha256 `91e9659fcae2ecb3…`)
- Route: `/treatments/list` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/treatments/list.tsx (FilterSheet)` · status: implemented · Concern/Price/Duration/Professional groups, Show N / Clear all; page-sheet presentation is documented. Professional chips show full names.
- States: none (plus theme light/dark)
- Links to: TRT-02
- Components:
  - [ ] Sheet (title="Filters")
  - [ ] Chip
  - [ ] SegmentedControl (label="Duration", value="Any")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Concern
  - [ ] Loose skin
  - [ ] Fine lines
  - [ ] Acne and scars
  - [ ] Pigmentation
  - [ ] Price
  - [ ] Fixed price
  - [ ] Price range
  - [ ] Consultation first
  - [ ] Duration
  - [ ] Professional
  - [ ] Naz
  - [ ] Maria
  - [ ] Anna
  - [ ] Show 4 treatments
  - [ ] Clear all

### TRT-04 · Search, no results

- Board: `canvas/TRT-04.dc.html` (sha256 `85288b19c93e86c2…`)
- Route: `/treatments/search` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/treatments/search.tsx` · status: implemented · Did-you-mean inline link, concern chips, Ask the clinic, suggestions with category rows, alias banner + plain rows all present.
- States: state: noresults/typing/results
- Links to: SUP-03, TRT-01, TRT-02, TRT-05
- Components:
  - [ ] SearchField
  - [ ] Button (variant="tertiary")
  - [ ] EmptyState (icon="magnifying-glass", title="No match for “botoxx”")
  - [ ] Chip
  - [ ] Button (variant="secondary", icon="chat-circle-text")
  - [ ] ListGroup (header="Suggestions")
  - [ ] ListRow (icon="magnifying-glass", title="12D HIFU", subtitle="Treatment · Skin tightening")
  - [ ] ListRow (icon="compass", title="HIFU treatments", subtitle="3 results")
  - [ ] Banner (tone="info", title="Showing results for anti-wrinkle injections")
  - [ ] ListGroup
  - [ ] ListRow (title="Anti-wrinkle injections", subtitle="Consultation required", value="Consult")
  - [ ] ListRow (title="Dermal fillers", subtitle="Consultation required", value="Consult")
- Text (exact copy):
  - [ ] Cancel
  - [ ] Check the spelling, or try a concern instead.
  - [ ] Did you mean
  - [ ] Botox
  - [ ] ?
  - [ ] Browse by concern
  - [ ] Fine lines
  - [ ] Loose skin
  - [ ] Pigmentation
  - [ ] Ask the clinic
  - [ ] Botox is listed as “Anti-wrinkle injections”, the name the clinic uses.

### TRT-05 · 12D HIFU

- Board: `canvas/TRT-05.dc.html` (sha256 `ac012a2ef6df02ca…`)
- Route: `/treatments/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/treatments/[id].tsx` · status: partial · price=promo can never render: the catalogue price contract has no promo kind / was / endsAt.
- States: price: from/fixed/range/perunit/consultation/promo; view: standard/faq/perarea; financing: off/on; mode: handoff/inapp
- Links to: BKG-02, BKG-10, BKG-12, CAR-01, SUP-02, TRT-06
- Components:
  - [ ] TopBar (back-label="Treatments")
  - [ ] PhotoFrame (alt="Treatment photo")
  - [ ] PriceTag
  - [ ] Icon (name="clock")
  - [ ] Icon (name="credit-card")
  - [ ] Badge (tone="sample")
  - [ ] ListRow (icon="map-trifold", title="Choose your areas", subtitle="From $50 per area · see a running total")
  - [ ] ListGroup
  - [ ] ListRow (icon="calendar-check", title="Preparation", subtitle="What to do before")
  - [ ] ListRow (icon="first-aid-kit", title="Is it right for me?", subtitle="Who shouldn't have it")
  - [ ] ListRow (icon="user-circle", title="Who performs it")
  - [ ] FAQBlock (title="Questions about 12D HIFU")
  - [ ] Button
  - [ ] Button (icon-after="arrow-square-out")
  - [ ] Button (icon="chat-circle-text")
- Text (exact copy):
  - [ ] Financing available: pay over time with Klarna or Affirm
  - [ ] Sample
  - [ ] Consultation $20, credited to your treatment
  - [ ] [Clinic-approved description: what this treatment does, who it may suit and what a session feels like. No promised results.]
  - [ ] Sample answers · clinic to approve
  - [ ] Choose areas
  - [ ] Book this treatment
  - [ ] Book a consultation · $20

### TRT-06 · Professional profile

- Board: `canvas/TRT-06.dc.html` (sha256 `08fef25e86ab40f1…`)
- Route: `/professionals/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/professionals/[id].tsx` · status: implemented · Matches (300 px crop, title-lg, muted title, Performs badges, Book with Naz). Only reachable with profile consent (all seed rows have consent=false, by design C5).
- States: none (plus theme light/dark)
- Links to: BKG-03
- Components:
  - [ ] TopBar (back-label="12D HIFU")
  - [ ] Badge (tone="primary")
  - [ ] Button
- Text (exact copy):
  - [ ] Nazanin (Naz)
  - [ ] [Title to confirm]
  - [ ] [Short bio approved by Naz: experience, training and the treatments she focuses on.]
  - [ ] Performs
  - [ ] 12D HIFU
  - [ ] RF Microneedling
  - [ ] Microblading
  - [ ] Facials
  - [ ] Book with Naz

### TRT-07 · Treatment unavailable

- Board: `canvas/TRT-07.dc.html` (sha256 `bb41d5e89f33a7d9…`)
- Route: `/treatments/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/treatments/[id].tsx (NotBookable)` · status: partial · Archived banner uses info tone (board neutral); Similar treatments heading styled as ListGroup header; Ask the clinic carries no topic.
- States: state: unavailable/archived
- Links to: SUP-03, TRT-05
- Components:
  - [ ] TopBar (back-label="Treatments")
  - [ ] PhotoFrame (alt="PRP hair treatment")
  - [ ] Banner (tone="info", title="Not bookable in the app right now")
  - [ ] Banner (tone="neutral", title="No longer offered")
  - [ ] ListGroup
  - [ ] ListRow (title="Platelet Rich Plasma", subtitle="Consultation required")
  - [ ] ListRow (title="Mesotherapy", subtitle="From $180 (sample)")
  - [ ] Button (icon="chat-circle-text")
- Text (exact copy):
  - [ ] Injectables and medical
  - [ ] PRP Hair Treatment
  - [ ] The clinic is updating this treatment. You can still ask about it or book a consultation.
  - [ ] This link is from an older offer or message. The clinic no longer offers this treatment in the app.
  - [ ] Similar treatments
  - [ ] Ask the clinic


## Offers

### OFR-01 · Offer

- Board: `canvas/OFR-01.dc.html` (sha256 `c4c8e25e77b5464b…`)
- Route: `/offers/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/offers/[id]/index.tsx` · status: implemented · All states present; small typography differences (time line, Terms link).
- States: state: live/upcoming/paused/returning
- Links to: OFR-02, OFR-03, TRT-02, WAL-07
- Components:
  - [ ] TopBar (back-label="Home")
  - [ ] PhotoFrame (alt="Laser hair removal treatment")
  - [ ] Badge (tone="sample")
  - [ ] Icon (name="clock")
  - [ ] Banner (tone="info", title="Starts soon")
  - [ ] Banner (tone="warning", title="Offer paused")
  - [ ] Badge (tone="info", icon="user-circle")
  - [ ] ListGroup (header="Eligible")
  - [ ] ListRow (title="Underarms, 6 sessions", value="$378 → $321")
  - [ ] ListRow (title="Full leg and feet, 6 sessions", value="$1,350 → $1,148")
  - [ ] Button
  - [ ] Button (variant="secondary")
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Autumn offer
  - [ ] Sample
  - [ ] 15% off laser packages
  - [ ] You can see what’s included now and buy from 1 Oct at 9:00 am PT.
  - [ ] The clinic has paused this offer for now. Packages are still available at the regular price.
  - [ ] For returning clients
  - [ ] Buy any new 6-session laser hair removal package during October and save 15%.
  - [ ] Terms and exclusions
  - [ ] Choose a package
  - [ ] See laser treatments
  - [ ] I have a promo code

### OFR-02 · Offer terms

- Board: `canvas/OFR-02.dc.html` (sha256 `ce13754f3a747d44…`)
- Route: `/offers/[id]/terms` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/offers/[id]/terms.tsx` · status: implemented · Native form sheet, Sample badge, bullets, booking-policy link to ACC-11, Close.
- States: none (plus theme light/dark)
- Links to: ACC-11, OFR-01
- Components:
  - [ ] Sheet (title="Offer terms")
  - [ ] Badge (tone="sample")
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] Sample terms, clinic to write
  - [ ] Valid on new 6-session laser hair removal packages bought 1 to 31 Oct 2026, Pacific Time.
  - [ ] Not combinable with other offers or promo codes.
  - [ ] Packages expire 12 months after purchase.
  - [ ] One package per area per client.
  - [ ] Deposits and cancellations follow the clinic booking policy.
  - [ ] Read the booking policy
  - [ ] Close

### OFR-03 · Promo code

- Board: `canvas/OFR-03.dc.html` (sha256 `c69e66c72ed2eb5c…`)
- Route: `/promo` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/promo.tsx` · status: implemented · Valid CTA sits inside the Banner instead of a separate full-width button below it.
- States: state: ended/invalid/usedup/noteligible/alreadyused/valid
- Links to: OFR-01, OFR-03, WAL-07
- Components:
  - [ ] TopBar (title="Promo code", back-label="Offer")
  - [ ] TextField (label="Promo code", value="GLOW25")
  - [ ] Banner (tone="success", title="GLOW25 applied")
  - [ ] Button
- Text (exact copy):
  - [ ] Enter a code from a clinic message or event. We'll show what it applies to before you pay.
  - [ ] 15% off new 6-session laser packages. You'll see the discount before you pay.
  - [ ] Choose a package
  - [ ] Apply code
  - [ ] See current offers

### OFR-04 · Offer ended

- Board: `canvas/OFR-04.dc.html` (sha256 `32ceaf20313d4b5a…`)
- Route: `/offers/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/offers/[id]/index.tsx (Ended)` · status: implemented · EmptyState, Current offer card, fallback CTA match.
- States: none (plus theme light/dark)
- Links to: TRT-02
- Components:
  - [ ] TopBar (back-label="Home")
  - [ ] EmptyState (icon="clock-counter-clockwise", title="This offer has ended")
  - [ ] OfferCard (eyebrow="Current offer", title="15% off laser packages", ends-at="30 Nov, 11:59 pm PT")
  - [ ] Button
- Text (exact copy):
  - [ ] “Halloween glow facials” finished on 31 Oct. The treatments are still available at their regular price.
  - [ ] Browse facials


## Sign-in

### AUT-01 · Sign in: phone number

- Board: `canvas/AUT-01.dc.html` (sha256 `9b8cff5cd5d85a25…`)
- Route: `/auth/phone` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/phone.tsx` · status: implemented · Close X, Logo 72, copy, TextField with phone icon/helper/error, disabled-when-empty, loading label, danger network banner, caption all match.
- States: state: filled/empty/invalid/sending/network
- Links to: AUT-02
- Components:
  - [ ] IconButton (icon="x", label="Close")
  - [ ] Logo
  - [ ] TextField (label="Mobile number", icon="phone", placeholder="(604) 555-0123")
  - [ ] Button
  - [ ] Banner (tone="danger", title="No connection")
- Text (exact copy):
  - [ ] Sign in or join
  - [ ] Use your mobile number. If you've visited before, we'll find your account.
  - [ ] Send code
  - [ ] We couldn’t reach Nano Beauty. Check your connection and try again; no code was sent.
  - [ ] By continuing you agree to receive a verification text. Standard message rates may apply.

### AUT-02 · Sign in: verification code

- Board: `canvas/AUT-02.dc.html` (sha256 `a0b61d5b5d4d551a…`)
- Route: `/auth/code` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/code.tsx (EnterCode)` · status: implemented · OTPInput copy/resend timer/errors match; 'Use a different number' rendered as tertiary button and replaces instead of going back (NG-FE-10/NG-FE-18).
- States: state: entering/wrong/expired
- Links to: AUT-01, AUT-03
- Components:
  - [ ] TopBar (back-label="Back")
  - [ ] OTPInput (value="482")
  - [ ] OTPInput (value="482915", error="That code didn't match. You have 2 tries left.")
  - [ ] OTPInput (error="This code has expired. We've sent a new one.")
- Text (exact copy):
  - [ ] Enter your code
  - [ ] It can take up to a minute to arrive.
  - [ ] Use a different number

### AUT-03 · Sign in: consents

- Board: `canvas/AUT-03.dc.html` (sha256 `292aa29f1733c466…`)
- Route: `/auth/consents` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/consents.tsx` · status: implemented · Three ConsentRows in a surface/line/radius group, copy verbatim, Continue disabled until both required ticked; no Back is a documented deviation (FE-1).
- States: none (plus theme light/dark)
- Links to: AUT-04
- Components:
  - [ ] TopBar (back-label="Back")
  - [ ] ConsentRow (label="I agree to the Terms of Service and Privacy Policy")
  - [ ] ConsentRow (label="Text me codes and appointment updates")
  - [ ] ConsentRow (label="Send me offers and events")
  - [ ] Button
- Text (exact copy):
  - [ ] Welcome to Nano Beauty
  - [ ] Three separate choices. Only the first two are needed to book.
  - [ ] Continue

### AUT-04 · Sign in: name and email

- Board: `canvas/AUT-04.dc.html` (sha256 `b61578b9624f4672…`)
- Route: `/auth/profile` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/profile.tsx` · status: implemented · First/Last/Email (optional) + Finish; no Back documented.
- States: none (plus theme light/dark)
- Links to: AUT-05
- Components:
  - [ ] TopBar (back-label="Back")
  - [ ] TextField (label="First name", value="Maria")
  - [ ] TextField (label="Last name", value="Chen")
  - [ ] TextField (label="Email", value="maria@example", error="Enter an email like name@example.com")
  - [ ] Button
- Text (exact copy):
  - [ ] About you
  - [ ] So the clinic knows who's coming. You can change these later.
  - [ ] Finish

### AUT-05 · Account matched

- Board: `canvas/AUT-05.dc.html` (sha256 `a720550683719dce…`)
- Route: `/auth/match` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/match.tsx + components/Auth.tsx AccountMatch` · status: implemented · 'Sample records' badge, seal-check, copy, item rows, Looks right / Something's missing match bundle.js.
- States: none (plus theme light/dark)
- Links to: HOM-02
- Components:
  - [ ] Badge (tone="sample")
  - [ ] AccountMatch
- Text (exact copy):
  - [ ] Sample records

### AUT-06 · Account details don't match

- Board: `canvas/AUT-06.dc.html` (sha256 `2635b1216f0efc0a…`)
- Route: `/auth/match` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/match.tsx` · status: implemented · Heading, warning Banner, chat-circle-text 'Ask the clinic to verify' -> SUP-03 with reference, caption note match.
- States: none (plus theme light/dark)
- Links to: SUP-03
- Components:
  - [ ] AccountMatch
- Text (exact copy):
  - [ ] Let's check it's you
  - [ ] The clinic will text you once they've confirmed. Your past visits and balances stay safe in the meantime.

### AUT-07 · No past account found

- Board: `canvas/AUT-07.dc.html` (sha256 `0fd65db81d4d6226…`)
- Route: `/auth/match` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/match.tsx` · status: partial · Content matches; board centres the EmptyState vertically, app pins it to the top (NG-FE-other). Order/skip behaviour documented.
- States: none (plus theme light/dark)
- Links to: AUT-03
- Components:
  - [ ] AccountMatch
- Text (exact copy):

### AUT-08 · Session expired

- Board: `canvas/AUT-08.dc.html` (sha256 `4269bafd01769ba6…`)
- Route: `/auth/code` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/auth/code.tsx (SessionExpired, Limited)` · status: implemented · Copy/icons/buttons match; triggered by AuthProvider session-end and 429 mapping.
- States: state: expired/limited
- Links to: AUT-01, SUP-03
- Components:
  - [ ] EmptyState (icon="lock", title="Please sign in again")
  - [ ] Button
  - [ ] EmptyState (icon="hourglass-medium", title="Too many code attempts")
  - [ ] Button (variant="secondary", icon="phone")
- Text (exact copy):
  - [ ] For your security you were signed out after 30 days. Your visits and balances are safe.
  - [ ] Sign in
  - [ ] For your security, codes are paused for 10 minutes. Your account is safe.
  - [ ] Call the clinic


## Account and privacy

### ACC-01 · Account

- Board: `canvas/ACC-01.dc.html` (sha256 `a9d0f9a5d7f5d83c…`)
- Route: `/account` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/index.tsx` · status: implemented · Matches the board, plus a documented extra Booking policy row; staff row value shows role names instead of 'Staff'.
- States: none (plus theme light/dark)
- Links to: ACC-02, ACC-03, ACC-04, ACC-06, ACC-11, HOM-01, STF-01, SUP-01
- Components:
  - [ ] TopBar (title="Account", back-label="Home")
  - [ ] ListGroup
  - [ ] ListRow (icon="user-circle", title="Profile", subtitle="Name, phone, email")
  - [ ] ListRow (icon="bell", title="Notifications", value="Reminders on")
  - [ ] ListRow (icon="envelope-simple", title="Messages", value="2 new")
  - [ ] ListRow (icon="question", title="Help and contact")
  - [ ] ListRow (icon="shield-check", title="Privacy and data")
  - [ ] ListRow (icon="receipt", title="Terms and policies")
  - [ ] ListRow (icon="user-gear", title="Staff workspace", value="Staff")
  - [ ] ListRow (icon="sign-out", title="Sign out")
- Text (exact copy):
  - [ ] MC
  - [ ] Maria Chen
  - [ ] (604) •••-••23 · client since 2025

### ACC-02 · Profile

- Board: `canvas/ACC-02.dc.html` (sha256 `080c9087357be96e…`)
- Route: `/account/profile` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/profile.tsx` · status: partial · All states and copy are there, but field order, the phone icon, the info Banner and the error banner position differ.
- States: state: view/phone/error
- Links to: ACC-01
- Components:
  - [ ] TopBar (title="Profile", back-label="Account")
  - [ ] TextField (label="First name", value="Maria")
  - [ ] TextField (label="Last name", value="Chen")
  - [ ] TextField (label="Mobile number", icon="phone")
  - [ ] TextField (label="Email", value="maria@example.com")
  - [ ] Banner (tone="danger", title="We couldn’t save")
  - [ ] Banner (tone="info")
  - [ ] Button
- Text (exact copy):
  - [ ] Your changes are still here. Check your connection and try again.
  - [ ] We only ask for what we need to book you. No medical details are stored in the app.

### ACC-03 · Notifications

- Board: `canvas/ACC-03.dc.html` (sha256 `d84d3dc213e46f5f…`)
- Route: `/account/notifications` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/notifications.tsx` · status: implemented · Copy matches; switches aren't grouped in the bordered surface card; quiet-hours caption is hard-coded.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] TopBar (title="Notifications", back-label="Account")
  - [ ] Banner (tone="warning", title="Notifications are off for Nano Beauty")
  - [ ] Switch (label="Booking messages")
  - [ ] Switch (label="Appointment reminders")
  - [ ] Switch (label="Preparation and aftercare")
  - [ ] Switch (label="Offers and events")
- Text (exact copy):
  - [ ] Turn them on in your phone's settings to get appointment reminders.
  - [ ] No messages between 9 pm and 8 am Pacific Time.

### ACC-04 · Messages

- Board: `canvas/ACC-04.dc.html` (sha256 `7b7e9540a9039b39…`)
- Route: `/account/inbox` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/inbox/index.tsx` · status: implemented · Matches; row time is an absolute date, not relative ('2 h ago', 'yesterday').
- States: state: list/empty
- Links to: ACC-05, OFR-01, PAY-09, VIS-02, WAL-04
- Components:
  - [ ] TopBar (title="Messages", back-label="Account")
  - [ ] ListGroup (header="New")
  - [ ] ListRow (icon="calendar-check", title="Your visit is tomorrow", subtitle="12D HIFU, Thu 16 Oct, 2:30 pm · 2 h ago")
  - [ ] ListRow (icon="ticket", title="15% off laser packages", subtitle="Ends 31 Oct · yesterday")
  - [ ] ListGroup (header="Earlier")
  - [ ] ListRow (icon="receipt", title="Receipt NB-20418", subtitle="Deposit $50 · 2 Oct")
  - [ ] ListRow (icon="check-circle", title="Booking confirmed", subtitle="12D HIFU · 2 Oct")
  - [ ] ListRow (icon="gift", title="Gift card added", subtitle="$115 brought over from the old app · 1 Sep")
  - [ ] Badge (tone="sample")
  - [ ] EmptyState (icon="envelope-simple", title="No messages yet")
- Text (exact copy):
  - [ ] Sample messages
  - [ ] Visit reminders, receipts and offers you’ve agreed to will show up here.

### ACC-05 · Message: visit tomorrow

- Board: `canvas/ACC-05.dc.html` (sha256 `d8b057d3db4e098e…`)
- Route: `/account/inbox/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/inbox/[id].tsx` · status: partial · No AppointmentPass and no tertiary 'Need to change it?'; header title 'Messages' (board empty); date format differs.
- States: none (plus theme light/dark)
- Links to: CAR-01, VIS-02
- Components:
  - [ ] TopBar (back-label="Messages")
  - [ ] AppointmentPass (service="12D HIFU", date="Thu 16 Oct", time="2:30 pm")
  - [ ] Button (variant="secondary", icon="calendar-check")
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Wed 15 Oct, 2:30 pm
  - [ ] Your visit is tomorrow
  - [ ] We look forward to seeing you. Please arrive 10 minutes early with clean, product-free skin.
  - [ ] See preparation steps
  - [ ] Need to change it?

### ACC-06 · Privacy and data

- Board: `canvas/ACC-06.dc.html` (sha256 `2b2e6af384e53720…`)
- Route: `/account/privacy` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/privacy.tsx` · status: partial · Your data rows are in the wrong order with wrong icons; Delete is not in its own group; Consents icon differs.
- States: none (plus theme light/dark)
- Links to: ACC-03, ACC-07, ACC-08, ACC-11
- Components:
  - [ ] TopBar (title="Privacy and data", back-label="Account")
  - [ ] ListGroup (header="Your choices")
  - [ ] ListRow (icon="list-checks", title="Consents", subtitle="Terms v2.1 accepted 2 Oct · offers off")
  - [ ] ListRow (icon="bell", title="Notifications")
  - [ ] ListGroup (header="Your data")
  - [ ] ListRow (icon="receipt", title="Request a copy of my data")
  - [ ] ListRow (icon="receipt", title="Privacy policy")
  - [ ] ListGroup
  - [ ] ListRow (icon="trash", title="Delete my account")
- Text (exact copy):
  - [ ] Nano Beauty keeps your name, contact details, visits and payments to run your bookings. We never sell your data.

### ACC-07 · Request my data

- Board: `canvas/ACC-07.dc.html` (sha256 `6c4297d20febcbc5…`)
- Route: `/account/data-request` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/data-request.tsx` · status: implemented · Matches.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] TopBar (title="Your data", back-label="Privacy")
  - [ ] TextField (label="Send to", value="maria@example.com")
  - [ ] Banner (tone="success", title="Request sent")
  - [ ] Button
- Text (exact copy):
  - [ ] Get a copy of your data
  - [ ] We'll email a file with your profile, visits, payments, balances and consent history. It usually takes up to 30 days.
  - [ ] Reference DR-1042. We'll email you when it's ready.
  - [ ] Requested

### ACC-08 · Delete account

- Board: `canvas/ACC-08.dc.html` (sha256 `88b19143e7407be6…`)
- Route: `/account/delete` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/delete.tsx` · status: partial · Content is documented; the destructive 'Continue to delete' scrolls with the content instead of sitting in the pinned footer.
- States: none (plus theme light/dark)
- Links to: ACC-09, SUP-03
- Components:
  - [ ] TopBar (title="Delete account", back-label="Privacy")
  - [ ] Banner (tone="warning", title="Before you go")
  - [ ] Button (variant="secondary", icon="chat-circle-text")
  - [ ] Button (variant="destructive")
- Text (exact copy):
  - [ ] You have 1 upcoming visit (16 Oct) and $95 on a gift card. Deleting cancels the visit and you lose access to the balance in the app.
  - [ ] What we delete
  - [ ] Your profile, sign-in, preferences, messages and app history.
  - [ ] What the law says we keep
  - [ ] Payment and tax records for the period required in BC, with your name removed where possible. [Legal to confirm.]
  - [ ] Talk to the clinic first
  - [ ] Continue to delete

### ACC-09 · Confirm deletion

- Board: `canvas/ACC-09.dc.html` (sha256 `0f5530431ae05fe7…`)
- Route: `/account/delete` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/delete.tsx (challenge branch)` · status: implemented · Explicit destructive button (WP-23 fixed); buttons are inline, not in the footer; header Back skips ACC-08.
- States: none (plus theme light/dark)
- Links to: ACC-06, ACC-10
- Components:
  - [ ] TopBar (title="Delete account", back-label="Back")
  - [ ] OTPInput (value="731")
  - [ ] Button (variant="destructive")
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Confirm it's you
  - [ ] We sent a code to (604) •••-••23. Deleting can't be undone.
  - [ ] Delete my account
  - [ ] Keep my account

### ACC-10 · Deletion requested

- Board: `canvas/ACC-10.dc.html` (sha256 `b29db65f69c3be6d…`)
- Route: `/account/delete` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/account/delete.tsx (Status)` · status: implemented · Done is a large primary button (board: secondary); a Stack header with Back is still shown.
- States: state: requested/completed
- Links to: HOM-01
- Components:
  - [ ] AsyncStatus (title="Deletion requested")
  - [ ] AsyncStatus (title="Account deleted")
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] You're signed out. Your account will be deleted within 30 days and we'll text you when it's done. Changed your mind? Call the clinic before then.
  - [ ] Your Nano Beauty account and app data are deleted. Payment records the law requires are kept without your name where possible.
  - [ ] Done

### ACC-11 · Booking policy

- Board: `canvas/ACC-11.dc.html` (sha256 `d74e141db9003af8…`)
- Route: `/legal/[doc]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/legal/[doc].tsx` · status: implemented · Section headings use 'headline' and body 'bodyLg' (board title-md / body); the meta row isn't space-between.
- States: state: online/offline
- Links to: —
- Components:
  - [ ] TopBar (title="Booking policy", back-label="Back")
  - [ ] Badge (tone="sample")
  - [ ] Banner (tone="offline", title="Saved copy")
- Text (exact copy):
  - [ ] Version 1.0 · updated 25 Sep 2026
  - [ ] Sample, clinic to write
  - [ ] This is the copy saved on your phone (version 1.0). We’ll check for updates when you’re back online.
  - [ ] Deposits
  - [ ] Treatments over $150 need a $50 deposit when you book. It comes off your bill on the day.
  - [ ] Changes and cancellations
  - [ ] Change or cancel free up to 48 hours before. Later than that, your deposit becomes clinic credit.
  - [ ] Missed visits
  - [ ] If you miss a visit without telling us, the deposit is kept.
  - [ ] Questions
  - [ ] Call or text the clinic. We're happy to help.


## Support and care

### SUP-01 · Help and contact

- Board: `canvas/SUP-01.dc.html` (sha256 `42f355f10e687dce…`)
- Route: `/support` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/support/index.tsx` · status: implemented · Order and content match; address typography differs; Ask card disappears when the reply time is unset.
- States: none (plus theme light/dark)
- Links to: SUP-02, SUP-03, SUP-04, TRT-04
- Components:
  - [ ] TopBar (title="Help and contact", back-label="Account")
  - [ ] SearchField (placeholder="Search help")
  - [ ] ListGroup (header="Common questions")
  - [ ] ListRow (title="How do I change or cancel a visit?")
  - [ ] Icon (name="question")
  - [ ] Icon (name="caret-right")
  - [ ] ListGroup (header="Getting here")
  - [ ] ListRow (icon="map-trifold", title="Directions", subtitle="Opens your maps app")
  - [ ] ListRow (icon="car", title="Parking", subtitle="[Parking details to confirm]")
  - [ ] Icon (name="map-pin")
  - [ ] Button (variant="secondary", icon="phone")
  - [ ] Button (variant="secondary", icon="chat-circle-text")
  - [ ] Icon (name="first-aid-kit")
- Text (exact copy):
  - [ ] Not sure which treatment?
  - [ ] Ask us. A specialist replies within 1 business day.
  - [ ] Contact the clinic
  - [ ] 555 6th St #130, New Westminster, BC
  - [ ] [Hours to be confirmed by the clinic] · replies within 1 business day
  - [ ] Call
  - [ ] Text
  - [ ] For urgent medical concerns, call 911 or go to the nearest emergency department.

### SUP-02 · Help article: deposits

- Board: `canvas/SUP-02.dc.html` (sha256 `a8434262771e4729…`)
- Route: `/support/[article]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/support/[article].tsx` · status: implemented · Did-this-help block lacks the divider and uses label type.
- States: none (plus theme light/dark)
- Links to: SUP-03
- Components:
  - [ ] TopBar (back-label="Help")
  - [ ] Badge (tone="sample")
  - [ ] Chip
- Text (exact copy):
  - [ ] How do deposits work?
  - [ ] Sample answer, clinic to confirm
  - [ ] Some treatments need a $50 deposit when you book. It holds your time with the professional you chose.
  - [ ] On the day, the deposit comes off your bill. If you change or cancel more than 48 hours ahead, you get it back. Later than that, it becomes clinic credit you can use next time.
  - [ ] Did this help?
  - [ ] Yes
  - [ ] No, contact the clinic

### SUP-03 · Contact with reference

- Board: `canvas/SUP-03.dc.html` (sha256 `81dc76f41bd09eff…`)
- Route: `/support/contact` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/support/contact.tsx` · status: implemented · 'sent' toast not built (documented). Open/closed banner rendered inside the card instead of below it.
- States: state: closed/open/sent
- Links to: —
- Components:
  - [ ] TopBar (title="Get help", back-label="Visit")
  - [ ] SupportContext
  - [ ] Banner (tone="info", title="The clinic is closed now")
  - [ ] Banner (tone="success", title="The clinic is open now")
  - [ ] Toast (tone="success")
- Text (exact copy):
  - [ ] Texts sent after hours are answered the next business morning.
  - [ ] Usually replies within an hour during clinic hours.
  - [ ] Message sent with reference NB-20418. We’ll reply by text.

### CAR-01 · Preparation and aftercare

- Board: `canvas/CAR-01.dc.html` (sha256 `705488b18dd8a70f…`)
- Route: `/care/[visitId]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/care/[visitId].tsx` · status: implemented · Title in top bar, weekday date, sample badge, timeline progress, urgent line all present.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] TopBar (title="Your HIFU care", back-label="Visit")
  - [ ] Badge (tone="sample")
  - [ ] CareTimeline
  - [ ] Icon (name="first-aid-kit")
- Text (exact copy):
  - [ ] For your visit on Thu 16 Oct
  - [ ] Clinic to write
  - [ ] Something doesn't feel right after treatment? Call the clinic. For emergencies call 911.


## Entry

### ENT-01 · Splash

- Board: `canvas/ENT-01.dc.html` (sha256 `42a1c953a0befd35…`)
- Route: `/` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/index.tsx` · status: implemented · Native splash (app.config.ts expo-splash-screen, icon.png on #463E55, width 300) continued in-app by Splash() with Logo variant=frame height 300 on surfaceBrand (plum-800 #463E55 in both themes).
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Logo (variant="frame")
- Text (exact copy):

### ENT-02 · Update required

- Board: `canvas/ENT-02.dc.html` (sha256 `38b6d51f5aec8398…`)
- Route: `/` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/entry/GateScreens.tsx (UpdateRequired, rendered by app/_layout.tsx)` · status: implemented · Copy, EmptyState arrow-clockwise, lg Update now, tertiary phone Call the clinic match; call/iOS-store differences are documented deviations.
- States: none (plus theme light/dark)
- Links to: SUP-03
- Components:
  - [ ] EmptyState (icon="arrow-clockwise", title="Time for an update")
  - [ ] Button
  - [ ] Button (variant="tertiary", icon="phone")
- Text (exact copy):
  - [ ] This version of Nano Beauty is no longer supported. Update to keep booking and managing your visits.
  - [ ] Update now
  - [ ] Call the clinic

### ENT-03 · Maintenance

- Board: `canvas/ENT-03.dc.html` (sha256 `ecaa3144426c3e58…`)
- Route: `/` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/entry/GateScreens.tsx (Maintenance)` · status: implemented · hourglass-medium, 'Back shortly', time from server window in clinic zone (documented), secondary phone Call the clinic.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] EmptyState (icon="hourglass-medium", title="Back shortly")
  - [ ] Button (variant="secondary", icon="phone")
- Text (exact copy):
  - [ ] We're improving the app until about 11 pm PT. Your visits are unaffected. To change one now, call or text the clinic.
  - [ ] Call the clinic

### ENT-04 · Notification primer

- Board: `canvas/ENT-04.dc.html` (sha256 `4bea704864613899…`)
- Route: `/` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/index.tsx (NotificationPrimer)` · status: implemented · Bottom-aligned (padding-bottom 48), bell EmptyState, lg 'Turn on reminders', tertiary 'Not now', both to Home; copy verbatim.
- States: none (plus theme light/dark)
- Links to: HOM-01
- Components:
  - [ ] EmptyState (icon="bell", title="Get reminded before your visit")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] We'll send a reminder the day before and your preparation steps. Offers stay off unless you choose them.
  - [ ] Turn on reminders
  - [ ] Not now


## Staff

### STF-01 · STF-01 Staff home

- Board: `canvas/STF-01.dc.html` (sha256 `4b2a62b0c3240e03…`)
- Route: `/staff` · Mode: both · Roles: Editor, Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/index.tsx` · status: implemented · Tile grid with Today counts and Editor banner built; icons/tile styling and gift tiles differ.
- States: role: Owner/Editor/Front desk
- Links to: STF-02, STF-04, STF-05, STF-08, STF-10, STF-11, STF-12, STF-13, STF-15, STF-17, STF-19, STF-21, STF-23, STF-25, STF-26, STF-29, STF-31, STF-32, STF-33, STF-34, STF-35, STF-36, STF-37, STF-40, STF-41
- Components:
  - [ ] StaffBar (title="Staff home")
  - [ ] Icon (name="calendar-check")
  - [ ] Icon (name="tray")
  - [ ] Icon (name="chat-circle-text")
  - [ ] Banner (tone="info", title="Submitted")
  - [ ] Icon (name="hand-coins")
  - [ ] Icon (name="magnifying-glass")
  - [ ] Icon (name="users")
  - [ ] Icon (name="list-checks")
  - [ ] Icon (name="sliders-horizontal")
  - [ ] Icon (name="question")
  - [ ] Icon (name="image")
  - [ ] Icon (name="file-arrow-up")
  - [ ] Icon (name="note-pencil")
  - [ ] Icon (name="megaphone")
  - [ ] Icon (name="package")
  - [ ] Icon (name="gift")
  - [ ] Icon (name="ticket")
  - [ ] Icon (name="house")
  - [ ] Icon (name="bell")
  - [ ] Icon (name="user-circle")
  - [ ] Icon (name="user-gear")
  - [ ] Icon (name="storefront")
  - [ ] Icon (name="gear")
  - [ ] Icon (name="shield-check")
  - [ ] Icon (name="chart-bar")
  - [ ] Icon (name="clock-counter-clockwise")
- Text (exact copy):
  - [ ] Today
  - [ ] 6
  - [ ] Visits
  - [ ] 2
  - [ ] Requests
  - [ ] 3
  - [ ] Inbox
  - [ ] 2 of your drafts are waiting for the Owner.
  - [ ] Front desk
  - [ ] Redeem
  - [ ] Value lookup
  - [ ] Customers
  - [ ] Content
  - [ ] Services
  - [ ] Categories
  - [ ] FAQ
  - [ ] Media
  - [ ] Import
  - [ ] Support text
  - [ ] Selling
  - [ ] Campaigns
  - [ ] Packages
  - [ ] Gift cards
  - [ ] Promo codes
  - [ ] Home layout
  - [ ] Push
  - [ ] People
  - [ ] Professionals
  - [ ] Team
  - [ ] Settings and reports
  - [ ] Clinic info
  - [ ] Rules
  - [ ] Policies
  - [ ] Reports
  - [ ] Audit log
  - [ ] Approvals

### STF-02 · STF-02 Services

- Board: `canvas/STF-02.dc.html` (sha256 `c0cce5085db49e81…`)
- Route: `/staff/services` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/services/index.tsx` · status: partial · Filter is SegmentedControl not Chips; inline action buttons instead of dots-three menu; New/Import at top, not bottom bar.
- States: view: all/archived; role: Owner/Editor
- Links to: STF-01, STF-03, STF-39, STF-41
- Components:
  - [ ] StaffBar (title="Services")
  - [ ] SearchField (placeholder="Search services")
  - [ ] Chip
  - [ ] PublishState
  - [ ] IconButton (icon="dots-three", label="More actions for 12D HIFU")
  - [ ] IconButton (icon="dots-three", label="More actions for Laser Hair Removal")
  - [ ] IconButton (icon="dots-three", label="More actions for SQT Bio-Microneedling")
  - [ ] IconButton (icon="dots-three", label="More actions for Filler")
  - [ ] IconButton (icon="dots-three", label="More actions for Consultation")
  - [ ] IconButton (icon="dots-three", label="More actions for PRP Hair Treatment")
  - [ ] IconButton (icon="dots-three", label="More actions for Teeth Whitening")
  - [ ] Button (variant="secondary", icon="file-arrow-up")
  - [ ] Button (icon="plus")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] All
  - [ ] Live
  - [ ] Draft
  - [ ] Archived
  - [ ] 12D HIFU
  - [ ] Skin tightening · lower face $250
  - [ ] Laser Hair Removal
  - [ ] Laser · from $50 per area
  - [ ] SQT Bio-Microneedling
  - [ ] Facials · $350 or 4 for $1,200
  - [ ] Filler
  - [ ] Injectables · consultation first
  - [ ] Consultation
  - [ ] $20, credited to your treatment
  - [ ] PRP Hair Treatment
  - [ ] Archived 2 Sep · 2 visits kept
  - [ ] Teeth Whitening
  - [ ] Archived 14 Jul
  - [ ] Restore brings a service back as a draft.
  - [ ] Import list
  - [ ] New

### STF-03 · STF-03 Service edit

- Board: `canvas/STF-03.dc.html` (sha256 `71536de9128cb804…`)
- Route: `/staff/services/[id]` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/services/[id]/index.tsx` · status: partial · No FormSection/EditConflict, no field errors, actions not in footer, Editor price-change title differs.
- States: state: ready/invalid/draft/conflict/offline/savefailed; role: Owner/Editor
- Links to: STF-02, STF-07, STF-08, STF-09, STF-40
- Components:
  - [ ] StaffBar (title="Edit service")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="danger", title="2 things missing")
  - [ ] FormSection (title="Details")
  - [ ] TextField (label="Name", value="12D HIFU")
  - [ ] TextField (label="Search words", value="hifu, skin tightening, ultherapy")
  - [ ] FormSection (title="Category and concerns")
  - [ ] FormSection (title="Description")
  - [ ] FormSection (title="Preparation and aftercare")
  - [ ] FormSection (title="Price and duration")
  - [ ] SegmentedControl (label="Price type", value="From")
  - [ ] TextField (label="Price (CAD)", value="250")
  - [ ] TextField (label="Duration (min)", value="60")
  - [ ] TextField (label="Duration (min)", error="Required")
  - [ ] Badge (tone="sample")
  - [ ] FormSection (title="Professionals")
  - [ ] FormSection (title="Deposit rule")
  - [ ] FormSection (title="Photos and alt text")
  - [ ] FormSection (title="Visibility")
  - [ ] FormSection (title="FAQ")
  - [ ] Banner (tone="info", title="You’re submitting a price change")
  - [ ] Banner (tone="info", title="Price change")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Services
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Add a duration and alt text for the photo before you publish.
  - [ ] Price type
  - [ ] Sample
  - [ ] The Owner reviews this before clients see it.
  - [ ] You publish after a confirm step. A second approver is off in Rules.
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-04 · STF-04 Categories and concerns

- Board: `canvas/STF-04.dc.html` (sha256 `c973ed57601acb2a…`)
- Route: `/staff/taxonomy` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/taxonomy.tsx` · status: partial · Concerns documented as not editable; move is inline chips not a Sheet; no error state.
- States: state: list/rename/move/blocked; role: Owner/Editor
- Links to: STF-01, STF-39
- Components:
  - [ ] StaffBar (title="Categories")
  - [ ] SegmentedControl (label="Show", value="Categories")
  - [ ] TextField (label="Rename “Skin tightening”", value="Lifting and tightening")
  - [ ] Icon (name="pencil-simple")
  - [ ] IconButton (icon="dots-three", label="More actions for Skin tightening")
  - [ ] IconButton (icon="dots-three", label="More actions for Laser")
  - [ ] IconButton (icon="dots-three", label="More actions for Injectables")
  - [ ] IconButton (icon="dots-three", label="More actions for Facials")
  - [ ] IconButton (icon="dots-three", label="More actions for Body")
  - [ ] Banner (tone="warning", title="“Skin tightening” isn’t empty")
  - [ ] Button (variant="tertiary", icon="plus")
  - [ ] Sheet (title="Move 12D HIFU to…")
  - [ ] ListGroup
  - [ ] ListRow (title="Skin tightening", subtitle="Now", value="Current")
  - [ ] ListRow (title="Facials")
  - [ ] ListRow (title="Laser")
  - [ ] ListRow (title="Body")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Skin tightening
  - [ ] 3 treatments
  - [ ] Laser
  - [ ] 4 treatments
  - [ ] Injectables
  - [ ] 5 treatments
  - [ ] Facials
  - [ ] 6 treatments
  - [ ] Body
  - [ ] 0 treatments · can be archived
  - [ ] Move its 3 treatments to another category first.
  - [ ] New category

### STF-05 · STF-05 Campaigns

- Board: `canvas/STF-05.dc.html` (sha256 `492040c012bb8d10…`)
- Route: `/staff/campaigns` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/campaigns/index.tsx` · status: partial · Row action sheet (Pause/End now/Duplicate/Archive) missing; extra status filter.
- States: view: list/menu/calendar; role: Owner/Editor
- Links to: STF-01, STF-06, STF-39
- Components:
  - [ ] StaffBar (title="Campaigns")
  - [ ] SegmentedControl (label="View")
  - [ ] PublishState
  - [ ] IconButton (icon="dots-three", label="More actions for Halloween glow")
  - [ ] IconButton (icon="dots-three", label="More actions for Black Friday packages")
  - [ ] IconButton (icon="dots-three", label="More actions for 15% off laser packages")
  - [ ] IconButton (icon="dots-three", label="More actions for Canada Day 2026")
  - [ ] Badge (tone="primary")
  - [ ] Badge (tone="info")
  - [ ] Button (icon="plus")
  - [ ] Sheet (title="Halloween glow")
  - [ ] ListGroup
  - [ ] ListRow (icon="pause", title="Pause")
  - [ ] ListRow (icon="stop", title="End now")
  - [ ] ListRow (icon="copy", title="Duplicate", subtitle="Reuse for next year: dates move forward")
  - [ ] ListRow (icon="archive", title="Archive")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Halloween glow
  - [ ] 20% off facials · 20 Oct – 1 Nov
  - [ ] Black Friday packages
  - [ ] 25% off · 27 Nov – 1 Dec
  - [ ] 15% off laser packages
  - [ ] Until 31 Oct · Home slot 2
  - [ ] Canada Day 2026
  - [ ] Ended 2 Jul · 22 bookings
  - [ ] October 2026
  - [ ] ‹ ›
  - [ ] M
  - [ ] T
  - [ ] W
  - [ ] F
  - [ ] S
  - [ ] 1
  - [ ] 2
  - [ ] 3
  - [ ] 4
  - [ ] 5
  - [ ] 6
  - [ ] 7
  - [ ] 8
  - [ ] 9
  - [ ] 10
  - [ ] 11
  - [ ] 12
  - [ ] 13
  - [ ] 14
  - [ ] 15
  - [ ] 16
  - [ ] 17
  - [ ] 18
  - [ ] 19
  - [ ] 20
  - [ ] 21
  - [ ] 22
  - [ ] 23
  - [ ] 24
  - [ ] 25
  - [ ] 26
  - [ ] 27
  - [ ] 28
  - [ ] 29
  - [ ] 30
  - [ ] 31
  - [ ] Halloween glow · 20 Oct – 1 Nov
  - [ ] 15% off laser packages · until 31 Oct
  - [ ] New campaign

### STF-06 · STF-06 Campaign edit

- Board: `canvas/STF-06.dc.html` (sha256 `1ea6f08633586ba2…`)
- Route: `/staff/campaigns/[id]` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/campaigns/[id]/index.tsx` · status: partial · Image/Placement/FormSection missing (round2 NG-ST-22, NG-DS-18); see round2.
- States: state: ready/invalid/conflict/offline/savefailed; role: Owner/Editor
- Links to: OFR-01, STF-05, STF-08, STF-09
- Components:
  - [ ] StaffBar (title="Campaign")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="danger", title="2 things to fix")
  - [ ] FormSection (title="Template")
  - [ ] Chip
  - [ ] FormSection (title="Image")
  - [ ] ImagePicker (alt="Client with a glowing face after a facial")
  - [ ] FormSection (title="Text")
  - [ ] TextField (label="Title", value="Halloween glow")
  - [ ] SimpleTextEditor (label="Body", value="Treat your skin before the holidays: 20% off facials until 1 November.")
  - [ ] FormSection (title="Discount")
  - [ ] FormSection (title="Eligible items")
  - [ ] FormSection (title="Audience")
  - [ ] FormSection (title="Dates")
  - [ ] DateTimeRange
  - [ ] FormSection (title="Placement")
  - [ ] Switch (label="Show on Home")
  - [ ] Switch (label="Send a push message")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Campaigns
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Pick eligible treatments and fix the end date.
  - [ ] Halloween
  - [ ] Canada Day
  - [ ] Black Friday
  - [ ] Holidays
  - [ ] Own offer
  - [ ] Fills in the image, wording and dates from last time. You can change everything.
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-07 · Staff: customer preview

- Board: `canvas/STF-07.dc.html` (sha256 `0cefaf5373f30fd6…`)
- Route: `/staff/campaigns/[id]/preview` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/campaigns/[id]/preview.tsx` · status: partial · 'Preview as' Light/Dark/Large text control missing.
- States: none (plus theme light/dark)
- Links to: STF-06
- Components:
  - [ ] StaffBar (title="Preview")
  - [ ] Banner (tone="info", title="Preview only")
  - [ ] SegmentedControl (label="Preview as", value="Light")
  - [ ] OfferCard (eyebrow="Winter offer", title="Winter glow facials", ends-at="30 Nov, 11:59 pm PT")
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] This is how clients will see the card on Home. It isn't live.
  - [ ] Back to editing

### STF-08 · STF-08 Approvals

- Board: `canvas/STF-08.dc.html` (sha256 `0232cab2c67254fe…`)
- Route: `/staff/approvals` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/approvals/index.tsx` · status: partial · ListRows instead of ApprovalItem cards and AuditEntry timeline.
- States: approver: off/on; role: Owner
- Links to: STF-01, STF-09, STF-32
- Components:
  - [ ] StaffBar (title="Approvals")
  - [ ] ApprovalItem (kind="Price", title="12D HIFU")
  - [ ] ApprovalItem (kind="Offer terms", title="Black Friday packages")
  - [ ] Banner (tone="info", title="Second approver is off")
  - [ ] Button (variant="secondary")
  - [ ] AuditEntry
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Waiting for a second approver · 2
  - [ ] The Owner publishes directly after a confirm step. Turn on a second approver in Rules.
  - [ ] Open rules
  - [ ] Recently published

### STF-09 · STF-09 Approval detail

- Board: `canvas/STF-09.dc.html` (sha256 `10081e4c7eb7809b…`)
- Route: `/staff/approvals/[id]` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/approvals/[id].tsx` · status: partial · Buttons/copy/risk badge/timestamp/AuditEntry differ from ApprovalItem.
- States: mode: review/rejecting/selfpublish; role: Owner
- Links to: STF-08
- Components:
  - [ ] StaffBar (title="Approval")
  - [ ] ApprovalItem (kind="Price", title="12D HIFU")
  - [ ] AuditEntry
  - [ ] Dialog (title="Publish 12D HIFU?")
- Text (exact copy):
  - [ ] ‹ Approvals
  - [ ] Price: $320 → $250 (lower face)
  - [ ] Customers see it right away
  - [ ] Recorded in the audit log

### STF-10 · Staff: support content

- Board: `canvas/STF-10.dc.html` (sha256 `d6cd1065562c077f…`)
- Route: `/staff/support-content` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/support-content/index.tsx` · status: partial · Contact details group missing (round2 NG-ST-24).
- States: none (plus theme light/dark)
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Support content")
  - [ ] ListGroup (header="Contact details")
  - [ ] ListRow (icon="phone", title="Phone and text", value="(604) •••-••••")
  - [ ] ListRow (icon="clock", title="Hours", value="Not set")
  - [ ] ListRow (icon="chat-circle-text", title="Reply time", value="1 business day")
  - [ ] ListGroup (header="FAQ (12)")
  - [ ] ListRow (title="How do deposits work?", value="Live")
  - [ ] ListRow (title="How do I change or cancel a visit?", value="Live")
  - [ ] ListRow (title="Where do I park?", value="Draft")
  - [ ] Banner (tone="warning", title="Clinic hours are missing")
  - [ ] Button (icon="plus")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Clients see “Hours to be confirmed” until you add them.
  - [ ] New question

### STF-11 · STF-11 Value lookup

- Board: `canvas/STF-11.dc.html` (sha256 `f4c117e4f4d93602…`)
- Route: `/staff/lookup` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/lookup.tsx` · status: partial · No Phone/Reference control (round2 NG-ST-15); value subtitles differ.
- States: state: phone/reference/notfound; role: Front desk/Owner
- Links to: STF-01, STF-18, STF-25
- Components:
  - [ ] StaffBar (title="Value lookup")
  - [ ] SegmentedControl (label="Search by")
  - [ ] SearchField
  - [ ] ListGroup (header="Customer")
  - [ ] ListRow (icon="user-circle", title="Leila K.", subtitle="(604) 555-0199")
  - [ ] ListGroup (header="Value")
  - [ ] ListRow (icon="gift", title="Gift card NB-7K2Q", subtitle="$100 of $100 · for Sara M.", value="Actions")
  - [ ] ListRow (icon="package", title="SQT, 4 sessions", subtitle="2 left · expires Mar 2027")
  - [ ] ListRow (icon="wallet", title="Clinic credit", value="$25")
  - [ ] Button (variant="secondary", icon="hand-coins")
  - [ ] EmptyState (icon="magnifying-glass", title="Nothing found")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Redeem at the desk
  - [ ] Check the number or reference. Gift cards bought before 2026 are in the old system.

### STF-12 · Staff: audit log

- Board: `canvas/STF-12.dc.html` (sha256 `aa6649eee2954789…`)
- Route: `/staff/audit` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/audit.tsx` · status: partial · Entries lack action verbs and use ID-derived names (round2 NG-ST-14).
- States: none (plus theme light/dark)
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Audit log")
  - [ ] Chip
  - [ ] AuditEntry
  - [ ] Badge (tone="sample")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Last 7 days
  - [ ] Person
  - [ ] Item
  - [ ] Sample entries

### STF-13 · STF-13 Team and roles

- Board: `canvas/STF-13.dc.html` (sha256 `6c466af64fa2edd2…`)
- Route: `/staff/team` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/team/index.tsx` · status: partial · RoleBadge not used; Invited badge tone/date differ.
- States: role: Owner
- Links to: STF-01, STF-38
- Components:
  - [ ] StaffBar (title="Team")
  - [ ] RoleBadge
  - [ ] Badge (tone="warning")
  - [ ] ListGroup (header="What each role can do")
  - [ ] ListRow (title="Owner", subtitle="Everything, including publishing and money")
  - [ ] ListRow (title="Editor", subtitle="Draft and submit content")
  - [ ] ListRow (title="Front desk", subtitle="Appointments, redemption, customers, inbox")
  - [ ] Button (icon="plus")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Three roles. One person can hold more than one.
  - [ ] Naz
  - [ ] [Title to confirm]
  - [ ] Maria
  - [ ] Anna
  - [ ] Invited
  - [ ] [Title to confirm] · invited 23 Sep
  - [ ] Invite someone

### STF-14 · Staff: no permission

- Board: `canvas/STF-14.dc.html` (sha256 `6d5399eb7d0518cf…`)
- Route: `/staff/denied` · Mode: both · Roles: Editor, Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/denied.tsx` · status: implemented · StaffBar title and button variant differ slightly.
- States: none (plus theme light/dark)
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Campaigns")
  - [ ] PermissionNotice
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Back to staff home


## Booking

### BKG-01 · BKG-01 Service

- Board: `canvas/BKG-01.dc.html` (sha256 `5f8cf60530ac14d4…`)
- Route: `/book/service` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/service.tsx` · status: partial · Search, Close, right circular check, credited sub, Sample prices and laser/Fresha CTAs match; BookingStepper (Step 1 of 5 · Service) missing; caption/basket/browse-link shown in every state; in-app branch routes to a NotBuiltYet stub (unreachable, D33).
- States: state: one/several; mode: handoff/inapp
- Links to: BKG-02, BKG-10, BKG-12, TRT-01
- Components:
  - [ ] TopBar (title="Book", back-label="Close")
  - [ ] BookingStepper
  - [ ] SearchField (placeholder="Search treatments")
  - [ ] Icon (name="check")
  - [ ] ServiceBasket
  - [ ] Badge (tone="sample")
  - [ ] Button
  - [ ] Button (icon-after="arrow-square-out")
- Text (exact copy):
  - [ ] Pick one or more. We’ll fit them into one visit.
  - [ ] Treatments for this visit
  - [ ] 12D HIFU
  - [ ] Lower face · 60 min
  - [ ] From $250
  - [ ] Laser Hair Removal
  - [ ] Choose areas next
  - [ ] From $50 / area
  - [ ] Biomicroneedling SQT
  - [ ] 60 min
  - [ ] $350
  - [ ] Consultation
  - [ ] 30 min · credited to your treatment
  - [ ] $20
  - [ ] Browse all treatments
  - [ ] Sample prices
  - [ ] Continue in Fresha

### BKG-02 · Book: choose a professional

- Board: `canvas/BKG-02.dc.html` (sha256 `ceb8530f1e88f22a…`)
- Route: `/book/professional` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/professional.tsx (NotBuiltYet stub, unreachable)` · status: n/a · In-app only; intentionally not built (D33 gate, DECISIONS.md 2026-10-07). Route blocked by book/_layout.tsx isReachable().
- States: none (plus theme light/dark)
- Links to: BKG-01, BKG-03
- Components:
  - [ ] TopBar (title="Book", back-label="Treatment")
  - [ ] BookingStepper
  - [ ] Badge (tone="neutral", icon="compass")
  - [ ] ProviderCard (name="Any professional")
  - [ ] ProviderCard (name="Nazanin (Naz)")
  - [ ] ProviderCard (name="Maria")
  - [ ] ProviderCard (name="Anna")
  - [ ] Button
- Text (exact copy):
  - [ ] 12D HIFU · Full face
  - [ ] Change
  - [ ] Continue

### BKG-03 · Book: date and time

- Board: `canvas/BKG-03.dc.html` (sha256 `c0f39c9420ae4fe9…`)
- Route: `/book/time` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/book/time not built)` · status: n/a · In-app only; intentionally not built (D33).
- States: state: ready/checking/none/conflict
- Links to: BKG-04
- Components:
  - [ ] TopBar (title="Book", back-label="Professional")
  - [ ] BookingStepper
  - [ ] IconButton (icon="caret-left", label="Previous week")
  - [ ] IconButton (icon="caret-right", label="Next week")
  - [ ] TimeSlotGrid (date="Thursday 16 October")
  - [ ] Button
- Text (exact copy):
  - [ ] October 2026
  - [ ] Mon
  - [ ] 13
  - [ ] Tue
  - [ ] 14
  - [ ] Wed
  - [ ] 15
  - [ ] Thu
  - [ ] 16
  - [ ] Fri
  - [ ] 17
  - [ ] Sat
  - [ ] 18
  - [ ] Sun
  - [ ] 19
  - [ ] Continue

### BKG-04 · Book: details

- Board: `canvas/BKG-04.dc.html` (sha256 `25190437df985a71…`)
- Route: `/book/details` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/book/details not built)` · status: n/a · In-app only; intentionally not built (D33).
- States: state: ready/error
- Links to: BKG-05
- Components:
  - [ ] TopBar (title="Book", back-label="Time")
  - [ ] BookingStepper
  - [ ] Icon (name="clock")
  - [ ] TextField (label="Notes for the clinic", placeholder="e.g. I need to leave by 4 pm")
  - [ ] ConsentRow (label="I’ve read how to prepare for 12D HIFU")
  - [ ] ConsentRow (label="I agree to the booking and cancellation policy")
  - [ ] Button
- Text (exact copy):
  - [ ] Thu 16 Oct, 2:30 pm is held for you until 2:40 pm.
  - [ ] Before you continue
  - [ ] Continue

### BKG-05 · Book: review

- Board: `canvas/BKG-05.dc.html` (sha256 `a638bae73ec3689c…`)
- Route: `/book/review` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/book/review not built)` · status: n/a · In-app only; intentionally not built (D33).
- States: state: deposit/expiring/expired/package; basket: one/several
- Links to: BKG-03, BKG-06, PAY-01
- Components:
  - [ ] TopBar (title="Book", back-label="Details")
  - [ ] BookingStepper
  - [ ] Banner (tone="warning", title="Your time is held until 2:40 pm")
  - [ ] Banner (tone="danger", title="Your hold on 2:30 pm ended")
  - [ ] Banner (tone="info", title="Uses 1 of 4 sessions")
  - [ ] ServiceBasket
  - [ ] BookingSummary
  - [ ] Badge (tone="sample")
  - [ ] Button (icon="lock")
  - [ ] Button
- Text (exact copy):
  - [ ] Finish in the next 2 minutes to keep this time.
  - [ ] Someone else may book it now. Pick the time again; nothing has been charged.
  - [ ] This visit uses 1 of your 4 remaining HIFU sessions. Nothing to pay now.
  - [ ] Sample rules
  - [ ] Deposit and policy wait for the clinic’s written rules.
  - [ ] Pay $50 deposit
  - [ ] Confirm booking
  - [ ] Pick a time again

### BKG-06 · Booked

- Board: `canvas/BKG-06.dc.html` (sha256 `4da479a2493b12c0…`)
- Route: `/book/result` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/book/result not built)` · status: n/a · In-app only; intentionally not built (D33).
- States: none (plus theme light/dark)
- Links to: CAR-01, HOM-02
- Components:
  - [ ] AsyncStatus (title="You’re booked")
  - [ ] AppointmentPass (service="12D HIFU", date="Thu 16 Oct", time="2:30 pm", provider="Nazanin (Naz)")
  - [ ] ListGroup
  - [ ] ListRow (icon="calendar-check", title="How to prepare", subtitle="2 steps before your visit")
  - [ ] Button (variant="secondary", icon="calendar-plus")
  - [ ] Button
- Text (exact copy):
  - [ ] Thu 16 Oct at 2:30 pm with Nazanin (Naz). We’ve sent the details by text.
  - [ ] Add to calendar
  - [ ] Done

### BKG-07 · Couldn’t book

- Board: `canvas/BKG-07.dc.html` (sha256 `59237daacb26e53a…`)
- Route: `/book/result` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/book/result not built)` · status: n/a · In-app only; intentionally not built (D33).
- States: state: failed/offline
- Links to: BKG-03
- Components:
  - [ ] AsyncStatus (title="We couldn’t book that time")
  - [ ] AsyncStatus (title="No connection")
  - [ ] SupportContext
  - [ ] Button
  - [ ] Button (icon="arrow-clockwise")
- Text (exact copy):
  - [ ] The time was taken or your hold ended before we could confirm. Nothing was charged.
  - [ ] You’re offline, so nothing was sent. Your choices are saved; try again when you’re connected.
  - [ ] Pick another time
  - [ ] Try again

### BKG-08 · BKG-08 Fresha hand-off

- Board: `canvas/BKG-08.dc.html` (sha256 `ed97dfdc34e53e38…`)
- Route: `/book/fresha` · Mode: handoff · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/fresha.tsx` · status: implemented · Copy, icons, sample badge, fixed footer, Call (hidden without clinic phone, documented) all match; inapp 'Backup path' variant n/a under D33.
- States: mode: handoff/inapp
- Links to: BKG-09
- Components:
  - [ ] TopBar (title="Book", back-label="Back")
  - [ ] Banner (tone="info", title="Backup path")
  - [ ] ListGroup (header="What we try to carry over")
  - [ ] ListRow (icon="check", title="Your treatment", subtitle="12D HIFU · lower face")
  - [ ] ListRow (icon="check", title="Your name and phone", subtitle="So you don’t type them again")
  - [ ] ListRow (icon="info", title="Time and deposit", subtitle="You choose and pay in Fresha")
  - [ ] Badge (tone="sample")
  - [ ] ListGroup (header="What to expect")
  - [ ] ListRow (icon="arrow-square-out", title="Fresha opens inside the app", subtitle="Our booking partner; you stay signed in here")
  - [ ] ListRow (icon="calendar-check", title="You come back here when done", subtitle="Your booking shows in Visits once Fresha shares it")
  - [ ] Button (icon-after="arrow-square-out")
  - [ ] Button (variant="tertiary", icon="phone")
- Text (exact copy):
  - [ ] Shown only when booking inside the app isn’t possible right now.
  - [ ] Book with Fresha
  - [ ] Nano Beauty takes bookings through Fresha. It takes about a minute.
  - [ ] Assumption: depends on what Fresha allows
  - [ ] Continue to Fresha
  - [ ] Call the clinic instead

### BKG-09 · Back from Fresha

- Board: `canvas/BKG-09.dc.html` (sha256 `ef719a05054858f7…`)
- Route: `/book/fresha-return` · Mode: handoff · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/fresha-return.tsx` · status: implemented · All four states and copy match; action buttons render inline under the status instead of in a bottom footer.
- States: state: checking/confirmed/notyet/notvisible
- Links to: HOM-02, VIS-01
- Components:
  - [ ] AsyncStatus (title="Checking your booking…")
  - [ ] AsyncStatus (title="You’re booked")
  - [ ] AsyncStatus (title="We couldn’t confirm yet")
  - [ ] SupportContext
  - [ ] AsyncStatus (title="Booked, but not showing yet")
  - [ ] Button
  - [ ] Button (icon="arrow-clockwise")
- Text (exact copy):
  - [ ] We’re confirming your booking with Fresha. This usually takes a few seconds.
  - [ ] Thu 16 Oct at 2:30 pm with Nazanin (Naz).
  - [ ] Fresha hasn’t told us yet. If you finished booking there, it’s safe; don’t book again.
  - [ ] Fresha confirmed it, but it can take up to 15 minutes to show in Visits. We’ll check again at 2:45 pm. Don’t book again.
  - [ ] Done
  - [ ] Check again
  - [ ] Go to Visits


## Payment

### PAY-01 · Payment: choose a method

- Board: `canvas/PAY-01.dc.html` (sha256 `9f9e0bef95525d3f…`)
- Route: `/pay/method` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/method.tsx` · status: implemented · Deposit ctx is a documented deviation; summary styling, financing copy and no-methods footer differ; no Back control on the modal's first screen.
- States: ctx: deposit/package/none; wallets: on/off
- Links to: PAY-02
- Components:
  - [ ] TopBar (title="Payment", back-label="Review")
  - [ ] WalletPayButton
  - [ ] PaymentMethodRow (label="Debit or credit card")
  - [ ] PaymentMethodRow (label="Klarna")
  - [ ] PaymentMethodRow (label="Affirm")
  - [ ] Banner (tone="warning", title="Online payment isn’t available right now")
  - [ ] Icon (name="lock")
  - [ ] Button
  - [ ] Button (icon="phone")
  - [ ] Button (variant="tertiary", icon="arrow-clockwise")
- Text (exact copy):
  - [ ] Deposit
  - [ ] $50.00
  - [ ] 12D HIFU · Thu 16 Oct, 2:30 pm · $300 due at your visit
  - [ ] Package
  - [ ] $1,200.00
  - [ ] SQT Bio-Microneedling · 4 sessions
  - [ ] Gift card
  - [ ] $100.00
  - [ ] For Sara · sent by text
  - [ ] Card payments are paused for a moment. You can call the clinic to pay, or try again shortly.
  - [ ] Payments are processed securely by [payment provider]. Nano Beauty never sees your full card number.
  - [ ] Continue
  - [ ] Call the clinic
  - [ ] Try again

### PAY-02 · Payment: card

- Board: `canvas/PAY-02.dc.html` (sha256 `7db6648014629c3f…`)
- Route: `/pay/card` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/card.tsx` · status: implemented · Test card form + Sample badge is documented; verify state lives on the status screen.
- States: state: filled/empty/error/verify
- Links to: PAY-04
- Components:
  - [ ] TopBar (title="Card", back-label="Methods")
  - [ ] TextField (label="Card number", icon="credit-card")
  - [ ] TextField (label="Expiry", placeholder="MM / YY")
  - [ ] TextField (label="Security code", placeholder="3 digits")
  - [ ] TextField (label="Postal code", placeholder="V3M 0A1")
  - [ ] Banner (tone="info", title="Confirm with your bank")
  - [ ] Icon (name="lock")
  - [ ] Button (icon="lock")
- Text (exact copy):
  - [ ] Deposit
  - [ ] $50.00
  - [ ] 12D HIFU · Thu 16 Oct, 2:30 pm
  - [ ] Your bank opened a check to confirm it’s you. Finish it there; we’ll wait here.
  - [ ] Payments are processed securely by [payment provider]. Nano Beauty never sees your full card number.

### PAY-03 · Leaving for Klarna

- Board: `canvas/PAY-03.dc.html` (sha256 `ef6ed682e530dabf…`)
- Route: `/pay/provider` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/provider.tsx` · status: partial · Built as a pushed full screen with Card + Banner instead of a Sheet with ListGroup rows.
- States: none (plus theme light/dark)
- Links to: PAY-01, PAY-04
- Components:
  - [ ] Sheet (title="Paying with Klarna")
  - [ ] ListGroup
  - [ ] ListRow (icon="package", title="SQT Bio-Microneedling · 4 sessions", value="$1,200.00")
  - [ ] ListRow (icon="clock", title="Nothing is charged until Klarna approves")
  - [ ] Button (icon-after="arrow-square-out")
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Klarna opens in a secure window so you can finish paying. When you’re done, you’ll come back here.
  - [ ] If the app closes during payment, we’ll check the result next time you open it.
  - [ ] Continue to Klarna
  - [ ] Choose another method

### PAY-04 · Payment: waiting

- Board: `canvas/PAY-04.dc.html` (sha256 `bde143e69c74ca90…`)
- Route: `/pay/status` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/status.tsx` · status: implemented · Header 'Payment' shown although the board has no top bar.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] AsyncStatus (title="Waiting for your bank…")
- Text (exact copy):
  - [ ] This usually takes a few seconds. Please keep the app open and don’t pay again.

### PAY-05 · Payment: paid

- Board: `canvas/PAY-05.dc.html` (sha256 `e05ce262e140632f…`)
- Route: `/pay/status` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/status.tsx` · status: implemented · Continue goes to Wallet (no booking in hand-off); actions inline, not footer.
- States: none (plus theme light/dark)
- Links to: BKG-06, PAY-09
- Components:
  - [ ] AsyncStatus (title="Payment received")
  - [ ] Button
  - [ ] Button (variant="tertiary", icon="receipt")
- Text (exact copy):
  - [ ] $50.00 deposit paid with Visa •••• 4242. A receipt is in your Wallet.
  - [ ] Continue
  - [ ] View receipt

### PAY-06 · Payment: declined

- Board: `canvas/PAY-06.dc.html` (sha256 `9f57edb509afdbbb…`)
- Route: `/pay/status` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/status.tsx` · status: implemented · Hold sentence removed (documented).
- States: none (plus theme light/dark)
- Links to: PAY-01, SUP-03
- Components:
  - [ ] AsyncStatus (title="Your bank declined the payment")
  - [ ] Button
  - [ ] Button (variant="tertiary", icon="question")
- Text (exact copy):
  - [ ] Nothing was charged. Try another card or method; your time is still held until 2:40 pm.
  - [ ] Try another method
  - [ ] Get help

### PAY-07 · Payment: cancelled

- Board: `canvas/PAY-07.dc.html` (sha256 `3f4cf27dd920e999…`)
- Route: `/pay/status` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/status.tsx` · status: implemented · Hold sentence, 'If time runs out' banner and 'Cancel booking' omitted (no hold in hand-off; documented).
- States: none (plus theme light/dark)
- Links to: HOM-02, PAY-01
- Components:
  - [ ] AsyncStatus (title="Payment cancelled")
  - [ ] Banner (tone="info", title="If time runs out")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] You left Klarna before finishing. Nothing was charged, and your time is still held until 2:40 pm.
  - [ ] If your hold ends while you’re paying, any amount taken is refunded automatically within 5 business days, and we’ll tell you by text.
  - [ ] Choose a method
  - [ ] Cancel booking

### PAY-08 · Payment: still checking

- Board: `canvas/PAY-08.dc.html` (sha256 `1a2b50b6dedcc4e2…`)
- Route: `/pay/status` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/status.tsx` · status: implemented · 30 s timeout documented.
- States: none (plus theme light/dark)
- Links to: SUP-03
- Components:
  - [ ] AsyncStatus (title="Still checking your payment")
  - [ ] Button (icon="arrow-clockwise")
  - [ ] Button (variant="tertiary", icon="question")
- Text (exact copy):
  - [ ] Your bank hasn’t answered yet. Please don’t pay again: we’ll text you as soon as it’s confirmed.
  - [ ] Check again
  - [ ] Get help

### PAY-09 · Receipt

- Board: `canvas/PAY-09.dc.html` (sha256 `c88c131bf665fe2d…`)
- Route: `/pay/receipt/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/receipt/[id].tsx` · status: implemented · Order row instead of Booking is documented; 'Share' label and missing Back control on modal root.
- States: none (plus theme light/dark)
- Links to: SUP-03
- Components:
  - [ ] TopBar (title="Receipt", back-label="Wallet")
  - [ ] Logo
  - [ ] Badge (tone="success", icon="check")
  - [ ] Badge (tone="sample")
  - [ ] Button (variant="secondary", icon="arrow-square-out")
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] Paid
  - [ ] Nano Beauty Medical Spa · 555 6th St #130, New Westminster BC
  - [ ] 12D HIFU · Full face, deposit
  - [ ] $50.00
  - [ ] GST included
  - [ ] $2.38
  - [ ] Total paid
  - [ ] Method
  - [ ] Visa •••• 4242
  - [ ] Date
  - [ ] 12 Oct 2026, 10:14 am PT
  - [ ] Reference
  - [ ] PAY-88213
  - [ ] Booking
  - [ ] NB-20418
  - [ ] Sample
  - [ ] Tax lines follow the clinic’s accountant.
  - [ ] Share or save PDF
  - [ ] Something’s wrong? Get help


## Visits

### VIS-01 · Visits

- Board: `canvas/VIS-01.dc.html` (sha256 `7b37b1299e9cb6d5…`)
- Route: `/(tabs)/visits` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/(tabs)/visits.tsx` · status: partial · Lists, year header, Done/Missed, compact later passes, offline banner, sync note match; FAB reads 'Book appointment', guest Sign in is secondary and FAB shows for guests, not-synced drops the segmented control.
- States: state: upcoming/past/empty/guest/offline; mode: handoff/inapp; sync: synced/notsynced
- Links to: AUT-01, BKG-01, BKG-08, VIS-02, VIS-07
- Components:
  - [ ] IconButton (icon="user-circle", label="Account", variant="tonal")
  - [ ] SegmentedControl (label="Visits")
  - [ ] Button (variant="secondary", icon-after="arrow-square-out")
  - [ ] Banner (tone="offline", title="You’re offline")
  - [ ] AppointmentPass (service="12D HIFU", date="Thu 16 Oct", time="2:30 pm", provider="Nazanin (Naz)")
  - [ ] AppointmentPass (service="Laser Hair Removal", date="Thu 13 Nov", time="11:00 am", provider="Anna", status="pending", eyebrow="Upcoming")
  - [ ] ListGroup (header="2026")
  - [ ] ListRow (icon="check-circle", title="Laser Hair Removal", subtitle="Underarm · 28 Aug with Anna", value="Done")
  - [ ] ListRow (icon="check-circle", title="12D HIFU", subtitle="Full face · 3 Jun with Naz", value="Done")
  - [ ] ListRow (icon="calendar-x", title="Consultation", subtitle="12 May", value="Missed")
  - [ ] EmptyState (icon="calendar-blank", title="No upcoming visits")
  - [ ] Button
  - [ ] EmptyState (icon="calendar-blank", title="Your visits live here")
  - [ ] Button (icon="calendar-plus")
  - [ ] TabBar (value="visits")
- Text (exact copy):
  - [ ] Visits
  - [ ] Your bookings
  - [ ] Your bookings are in Fresha
  - [ ] We couldn’t load them here yet. Open Fresha to see or change a visit.
  - [ ] Open Fresha
  - [ ] Synced from Fresha a few minutes ago. To change a visit, open it and we’ll take you to Fresha.
  - [ ] Showing visits saved at 9:41 am. Changes need a connection.
  - [ ] When you book, your visits show up here with everything you need for the day.
  - [ ] Book a treatment
  - [ ] Sign in with your mobile number to see and manage your visits.
  - [ ] Sign in
  - [ ] Book

### VIS-02 · Visit detail

- Board: `canvas/VIS-02.dc.html` (sha256 `225dfa44b862d4b3…`)
- Route: `/visits/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/visits/[id]/index.tsx` · status: implemented · Your visit eyebrow, banners below pass, Change in Fresha (secondary, via BKG-12/08), Ask the clinic, Contact the clinic, care row with calendar-check match; inapp footer (Reschedule/Cancel, deposit receipt) n/a under D33.
- States: state: early/late/requested; mode: handoff/inapp
- Links to: BKG-08, CAR-01, PAY-09, SUP-03, VIS-03, VIS-04, VIS-06
- Components:
  - [ ] TopBar (title="Visit", back-label="Visits")
  - [ ] AppointmentPass (service="12D HIFU", date="Thu 16 Oct", time="2:30 pm", provider="Nazanin (Naz)", eyebrow="Your visit")
  - [ ] Icon (name="info")
  - [ ] Banner (tone="info", title="Booked in Fresha")
  - [ ] Banner (tone="warning", title="Your visit is less than 48 hours away")
  - [ ] Banner (tone="info", title="Change requested")
  - [ ] ListGroup
  - [ ] ListRow (icon="calendar-check", title="Preparation and aftercare", subtitle="2 steps before your visit")
  - [ ] ListRow (icon="receipt", title="Deposit receipt", value="$50.00")
  - [ ] ListRow (icon="question", title="Get help with this visit", subtitle="Reference NB-20418")
  - [ ] Button (variant="secondary")
  - [ ] Button (variant="secondary", icon-after="arrow-square-out")
  - [ ] Button (variant="tertiary")
  - [ ] Button (icon="phone")
- Text (exact copy):
  - [ ] Free changes until Tue 14 Oct, 2:30 pm (48 hours before). After that, the $50 deposit becomes clinic credit.
  - [ ] Changes happen in Fresha. Late changes still go to the clinic.
  - [ ] Changes now go through the clinic. Cancelling keeps your $50 deposit as clinic credit.
  - [ ] You asked to move this visit. The clinic will confirm by text; your current time stays booked until then.
  - [ ] Reschedule
  - [ ] Cancel visit
  - [ ] Change in Fresha
  - [ ] Within 48 hours? Ask the clinic
  - [ ] Contact the clinic

### VIS-03 · Reschedule

- Board: `canvas/VIS-03.dc.html` (sha256 `ac56e9e5adaba7b1…`)
- Route: `/visits/[id]/reschedule` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/visits/[id]/reschedule not built)` · status: n/a · In-app only; intentionally not built (D33).
- States: state: ready/none/failed
- Links to: VIS-02
- Components:
  - [ ] TopBar (title="Reschedule", back-label="Visit")
  - [ ] IconButton (icon="caret-left", label="Previous week")
  - [ ] IconButton (icon="caret-right", label="Next week")
  - [ ] TimeSlotGrid (date="Thursday 16 October")
  - [ ] Banner (tone="danger", title="We couldn’t move your visit")
  - [ ] Button
- Text (exact copy):
  - [ ] Now booked
  - [ ] 12D HIFU · Thu 16 Oct, 2:30 pm · Naz
  - [ ] October 2026
  - [ ] Mon
  - [ ] 13
  - [ ] Tue
  - [ ] 14
  - [ ] Wed
  - [ ] 15
  - [ ] Thu
  - [ ] 16
  - [ ] Fri
  - [ ] 17
  - [ ] Sat
  - [ ] 18
  - [ ] Sun
  - [ ] 19
  - [ ] The new time couldn’t be confirmed, so your visit stays on Thu 16 Oct at 2:30 pm. Nothing was charged.

### VIS-04 · Cancel visit

- Board: `canvas/VIS-04.dc.html` (sha256 `b702ff83fc07bd5a…`)
- Route: `/visits/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (no in-app cancel)` · status: n/a · routes.json modeNote: VIS-04 is in-app only; in hand-off VIS-02 sends changes to Fresha / VIS-06. Not built (D33).
- States: money: refund/package
- Links to: —
- Components:
  - [ ] Dialog (title="Cancel this visit?")
- Text (exact copy):
  - [ ] 12D HIFU on Thu 16 Oct at 2:30 pm. It’s more than 48 hours away, so your $50 deposit goes back to Visa •••• 4242 within 5 business days.
  - [ ] 12D HIFU on Thu 16 Oct at 2:30 pm. It’s more than 48 hours away, so the session goes back to your package (4 left).

### VIS-05 · Visit cancelled

- Board: `canvas/VIS-05.dc.html` (sha256 `671204c02b733f6d…`)
- Route: `/visits/[id]/cancelled` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/visits/[id]/cancelled.tsx` · status: partial · AsyncStatus success + reference + Book another time / Back to visits match; refund rows absent (hand-off), extra header bar, buttons inline instead of footer.
- States: none (plus theme light/dark)
- Links to: BKG-03, PAY-09, VIS-01
- Components:
  - [ ] AsyncStatus (title="Visit cancelled")
  - [ ] ListGroup
  - [ ] ListRow (icon="hourglass-medium", title="Refund of $50.00", subtitle="To Visa •••• 4242 · up to 5 business days", value="Processing")
  - [ ] ListRow (icon="receipt", title="Refund receipt")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] 12D HIFU on Thu 16 Oct is cancelled. We’ve told the clinic.
  - [ ] Book another time
  - [ ] Back to visits

### VIS-06 · Late change

- Board: `canvas/VIS-06.dc.html` (sha256 `11ef497a18f74524…`)
- Route: `/visits/[id]/late-change` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/visits/[id]/late-change.tsx` · status: implemented · Heading, outcome rows, SupportContext with reference match; 'If you miss' icon and body tone differ.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] TopBar (title="Change your visit", back-label="Visit")
  - [ ] ListGroup
  - [ ] ListRow (icon="calendar-x", title="If you cancel now", subtitle="Your $50 deposit becomes clinic credit")
  - [ ] ListRow (icon="prohibit", title="If you miss the visit", subtitle="The deposit is kept")
  - [ ] SupportContext
- Text (exact copy):
  - [ ] Your visit is less than 48 hours away
  - [ ] Changes this close to your visit go through the clinic so they can offer the time to someone else. Call or text and they’ll sort it out with you.

### VIS-07 · Past visit

- Board: `canvas/VIS-07.dc.html` (sha256 `d26ba01fa48a125d…`)
- Route: `/visits/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/visits/[id]/index.tsx` · status: partial · Past visit eyebrow, warning missed banner below pass, primary lg Book again footer match; Receipt row missing, Aftercare row hidden on missed.
- States: state: completed/missed
- Links to: BKG-03, CAR-01, PAY-09, SUP-03
- Components:
  - [ ] TopBar (title="Visit", back-label="Visits")
  - [ ] AppointmentPass (service="Laser Hair Removal", date="Thu 28 Aug", time="11:00 am", provider="Anna", eyebrow="Past visit")
  - [ ] Banner (tone="warning", title="You missed this visit")
  - [ ] ListGroup
  - [ ] ListRow (icon="first-aid-kit", title="Aftercare", subtitle="What to do in the days after")
  - [ ] ListRow (icon="receipt", title="Receipt", value="$70.00")
  - [ ] ListRow (icon="question", title="Get help with this visit", subtitle="Reference NB-19877")
  - [ ] Button (icon="calendar-plus")
- Text (exact copy):
  - [ ] This visit was missed, so the $50 deposit was kept under the booking policy. Questions? Contact the clinic.
  - [ ] Book again


## Wallet

### WAL-01 · Wallet

- Board: `canvas/WAL-01.dc.html` (sha256 `f4db475b7478d753…`)
- Route: `/(tabs)/wallet` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/(tabs)/wallet.tsx` · status: implemented · Membership row lacks 'Active'; guest has no Account button; small state differences.
- States: state: full/reconciling/offline/empty/guest; member: no/yes
- Links to: AUT-01, WAL-02, WAL-03, WAL-04, WAL-05, WAL-06, WAL-07, WAL-12, WAL-13
- Components:
  - [ ] IconButton (icon="user-circle", label="Account", variant="tonal")
  - [ ] Banner (tone="offline", title="You’re offline")
  - [ ] CreditRow
  - [ ] ListGroup
  - [ ] ListRow (icon="package", title="Laser package", subtitle="Underarm · use by 28 Feb 2027", value="3 of 6 left")
  - [ ] ListRow (icon="gift", title="Gift card", subtitle="•••• 4821")
  - [ ] ListRow (icon="seal-check", title="Membership", subtitle="From the old app", value="Active")
  - [ ] ListRow (icon="receipt", title="Receipts and history")
  - [ ] EmptyState (icon="wallet", title="Nothing here yet")
  - [ ] EmptyState (icon="wallet", title="Your Wallet")
  - [ ] Button
  - [ ] Button (variant="secondary", icon="package")
  - [ ] Button (variant="secondary", icon="gift")
  - [ ] TabBar (value="wallet")
- Text (exact copy):
  - [ ] Wallet
  - [ ] Balances as of today, 9:41 am. They’ll refresh when you’re back online.
  - [ ] Clinic credit, packages and gift cards you buy or receive will show up here.
  - [ ] Sign in to see your credit, packages and gift cards. You can still send a gift card.
  - [ ] Sign in
  - [ ] Buy a package
  - [ ] Send a gift
  - [ ] Send a gift card
  - [ ] Something’s wrong with a balance?

### WAL-02 · Clinic credit

- Board: `canvas/WAL-02.dc.html` (sha256 `1726281cd00f27e8…`)
- Route: `/wallet/credit` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/credit.tsx` · status: implemented · Ledger rows lack plus/minus icons; extra Terms link.
- States: state: available/expiring/reconciling
- Links to: BKG-01, WAL-12
- Components:
  - [ ] TopBar (title="Clinic credit", back-label="Wallet")
  - [ ] CreditRow (source="a late cancellation")
  - [ ] Banner (tone="warning", title="Your credit expires soon")
  - [ ] ListGroup (header="History")
  - [ ] ListRow (icon="minus", title="Used at your visit", subtitle="Laser Hair Removal · 28 Aug", value="−$10")
  - [ ] ListRow (icon="plus", title="Late cancellation credit", subtitle="Consultation · 12 May", value="+$50")
  - [ ] Button
- Text (exact copy):
  - [ ] Book before 31 Oct to use your $40.00 credit.
  - [ ] Something’s wrong with my balance
  - [ ] Book and use my credit

### WAL-03 · Package

- Board: `canvas/WAL-03.dc.html` (sha256 `699f258cfe238237…`)
- Route: `/wallet/packages/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/packages/[id].tsx` · status: implemented · Used rows show ledger label/date/reference instead of 'Session N' / 'date with provider'; booked (pending) dots not available from the contract.
- States: state: active/expiring/expired/used
- Links to: BKG-03, SUP-02, SUP-03, WAL-07
- Components:
  - [ ] TopBar (title="Package", back-label="Wallet")
  - [ ] PackageBalance (name="Laser Hair Removal · Underarm")
  - [ ] Banner (tone="neutral", title="This package has ended")
  - [ ] Banner (tone="success", title="All sessions used")
  - [ ] ListGroup (header="Used")
  - [ ] ListRow (icon="check-circle", title="Session 3", subtitle="28 Aug with Anna")
  - [ ] ListRow (icon="check-circle", title="Session 2", subtitle="24 Jul with Anna")
  - [ ] ListRow (icon="check-circle", title="Session 1", subtitle="19 Jun with Anna")
  - [ ] Button
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] 2 unused sessions ended on 28 Feb 2026 under the package terms. If you think this is wrong, contact the clinic.
  - [ ] You’ve used all 6 sessions. Buy the package again or book a single visit.
  - [ ] Package terms
  - [ ] Buy again
  - [ ] Contact the clinic

### WAL-04 · Gift card

- Board: `canvas/WAL-04.dc.html` (sha256 `f38b6cecafb2d1b7…`)
- Route: `/wallet/gift-cards/[id]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/gift-cards/[id].tsx` · status: implemented · Resend lacks icon; sender help link goes to SUP-03; send time lacks weekday.
- States: role: mine/sent
- Links to: BKG-01, PAY-09, WAL-12
- Components:
  - [ ] TopBar (title="Gift card", back-label="Wallet")
  - [ ] GiftCard
  - [ ] ListGroup (header="History")
  - [ ] ListRow (icon="minus", title="Used at your visit", subtitle="12 Sep · NB-19877", value="−$20")
  - [ ] ListRow (icon="plus", title="Brought over from the old app", subtitle="1 Sep", value="+$115")
  - [ ] ListGroup
  - [ ] ListRow (icon="clock", title="Sends", subtitle="Wed 24 Dec, 9:00 am PT")
  - [ ] ListRow (icon="chat-circle-text", title="To", subtitle="Sara · (604) •••-••57")
  - [ ] ListRow (icon="receipt", title="Receipt", value="$100.00")
  - [ ] Button
  - [ ] Button (variant="secondary")
  - [ ] Button (variant="secondary", icon="paper-plane-tilt")
- Text (exact copy):
  - [ ] No expiry. Use it for any treatment at Nano Beauty; it can’t be exchanged for cash.
  - [ ] Until it’s claimed, you can change the send time or resend it.
  - [ ] Something’s wrong with this gift card
  - [ ] Book and use it
  - [ ] Change send time
  - [ ] Resend

### WAL-05 · Membership

- Board: `canvas/WAL-05.dc.html` (sha256 `46484d074c7885c6…`)
- Route: `/wallet/membership` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/membership.tsx` · status: implemented · No since date / benefits (documented).
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] TopBar (title="Membership", back-label="Wallet")
  - [ ] MemberStatus
  - [ ] Banner (tone="info", title="From the old app")
- Text (exact copy):
  - [ ] Your membership came over as it was, and the clinic applies its benefits at your visit. New memberships aren’t offered in this app.

### WAL-06 · Receipts and history

- Board: `canvas/WAL-06.dc.html` (sha256 `d92091e9627903d5…`)
- Route: `/wallet/history` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/history.tsx` · status: implemented · Icons by entry type, subtitles include year + reference.
- States: none (plus theme light/dark)
- Links to: PAY-09
- Components:
  - [ ] TopBar (title="Receipts and history", back-label="Wallet")
  - [ ] SegmentedControl (label="Show", value="All")
  - [ ] ListGroup (header="October 2026")
  - [ ] ListRow (icon="receipt", title="Deposit · 12D HIFU", subtitle="12 Oct · Visa •••• 4242", value="−$50.00")
  - [ ] ListGroup (header="September 2026")
  - [ ] ListRow (icon="gift", title="Gift card for Sara", subtitle="20 Sep · Visa •••• 4242", value="−$100.00")
  - [ ] ListRow (icon="gift", title="Gift card used", subtitle="12 Sep · at your visit", value="−$20.00")
  - [ ] ListRow (icon="arrow-clockwise", title="Refund · Consultation deposit", subtitle="3 Sep · to Visa •••• 4242", value="+$50.00")
  - [ ] ListGroup (header="June 2026")
  - [ ] ListRow (icon="package", title="Laser package · Underarm", subtitle="19 Jun · Klarna", value="−$378.00")
- Text (exact copy):

### WAL-07 · Buy a package

- Board: `canvas/WAL-07.dc.html` (sha256 `fc1d3c2a55232556…`)
- Route: `/wallet/buy-package` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/buy-package.tsx` · status: implemented · Rows use leading icon instead of trailing radio and no tint when selected.
- States: none (plus theme light/dark)
- Links to: PAY-01, SUP-02
- Components:
  - [ ] TopBar (title="Buy a package", back-label="Wallet")
  - [ ] ListGroup
  - [ ] ListRow (icon="calendar-check", title="Book sessions any time", subtitle="Each visit uses one session")
  - [ ] ListRow (icon="info", title="Package terms", subtitle="Transfers, refunds and expiry")
  - [ ] Badge (tone="sample")
  - [ ] Button
- Text (exact copy):
  - [ ] Pay once, book each session when it suits you.
  - [ ] SQT Bio-Microneedling · 4 sessions
  - [ ] Saves $200 · use within 12 months
  - [ ] $1,200
  - [ ] Laser · Underarms · 6 sessions
  - [ ] Saves $42 · use within 12 months
  - [ ] $378
  - [ ] Secret RF · 3 sessions
  - [ ] Use within 9 months
  - [ ] $810
  - [ ] Laser · Full leg and feet · 6 sessions
  - [ ] Back soon
  - [ ] $1,350
  - [ ] Sample
  - [ ] Packages and prices wait for the clinic’s list.
  - [ ] Continue to payment

### WAL-08 · Gift card: value

- Board: `canvas/WAL-08.dc.html` (sha256 `b0ac4994405457e5…`)
- Route: `/wallet/gift/value` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/gift/value.tsx` · status: implemented · No preset preselected, preview shows $0 until a value is valid.
- States: state: preset/custom/error
- Links to: WAL-09
- Components:
  - [ ] TopBar (title="Send a gift card", back-label="Wallet")
  - [ ] BookingStepper
  - [ ] GiftCard
  - [ ] TextField (label="Or choose an amount", placeholder="$25 to $500")
  - [ ] Button
- Text (exact copy):
  - [ ] $50
  - [ ] $100
  - [ ] $150
  - [ ] $200
  - [ ] Continue

### WAL-09 · Gift card: recipient

- Board: `canvas/WAL-09.dc.html` (sha256 `36076a830aa53621…`)
- Route: `/wallet/gift/recipient` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/gift/recipient.tsx` · status: implemented · Text-only delivery documented.
- States: state: now/later
- Links to: WAL-10
- Components:
  - [ ] TopBar (title="Send a gift card", back-label="Value")
  - [ ] BookingStepper
  - [ ] TextField (label="Their name", value="Sara")
  - [ ] SegmentedControl (label="Send it by", value="Text")
  - [ ] TextField (label="Their mobile number", icon="phone", value="(604) 555-0157")
  - [ ] TextField (label="Message", value="Happy birthday! Treat yourself.")
  - [ ] SegmentedControl (label="When")
  - [ ] TextField (label="Send on", icon="calendar-blank", value="Wed 24 Dec, 9:00 am PT")
  - [ ] Button
- Text (exact copy):
  - [ ] Send it by
  - [ ] When
  - [ ] Review

### WAL-10 · Gift card: review

- Board: `canvas/WAL-10.dc.html` (sha256 `abb74b9816c70fac…`)
- Route: `/wallet/gift/review` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/gift/review.tsx` · status: implemented · Summary is a ListGroup; 'To' row repeats 'To'.
- States: none (plus theme light/dark)
- Links to: PAY-01
- Components:
  - [ ] TopBar (title="Send a gift card", back-label="Recipient")
  - [ ] BookingStepper
  - [ ] GiftCard
  - [ ] Button (icon="lock")
- Text (exact copy):
  - [ ] To
  - [ ] Sara · (604) 555-0157
  - [ ] Message
  - [ ] “Happy birthday! Treat yourself.”
  - [ ] Sends
  - [ ] Now, by text
  - [ ] Expiry
  - [ ] None
  - [ ] Total
  - [ ] $100.00
  - [ ] Sara gets a link and a code. She adds it to her Wallet by signing in with her mobile number.
  - [ ] Pay $100.00

### WAL-11 · Claim a gift card

- Board: `canvas/WAL-11.dc.html` (sha256 `9f97c8bb3cbffbb8…`)
- Route: `/wallet/claim` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/claim.tsx` · status: implemented · Footer buttons per state differ slightly.
- States: state: valid/invalid/claimed/notfound
- Links to: WAL-04
- Components:
  - [ ] TopBar (title="Claim a gift card", back-label="Wallet")
  - [ ] GiftCard
  - [ ] TextField (label="Gift code")
  - [ ] Banner (tone="warning", title="Already claimed")
  - [ ] Banner (tone="danger", title="We couldn’t find this gift card")
  - [ ] SupportContext
  - [ ] Button
- Text (exact copy):
  - [ ] “Happy birthday! Treat yourself.”
  - [ ] This gift card is already in a Wallet. If that wasn’t you, the clinic can check who added it.
  - [ ] The code looks right but we can’t find the gift card. The clinic can look it up with your reference.
  - [ ] Add to my Wallet
  - [ ] Try again

### WAL-12 · Balance help

- Board: `canvas/WAL-12.dc.html` (sha256 `742c5e55d5cbe10b…`)
- Route: `/wallet/help` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/help.tsx` · status: implemented · Heading is a small label; no error state if the Wallet can't load.
- States: state: form/sent
- Links to: WAL-01, WAL-12
- Components:
  - [ ] TopBar (title="Balance help", back-label="Wallet")
  - [ ] TextField (label="What did you expect?", value="I thought it had $115 left")
  - [ ] AsyncStatus (title="Sent to the clinic")
  - [ ] Button
- Text (exact copy):
  - [ ] Which balance looks wrong?
  - [ ] Clinic credit
  - [ ] Shows $40.00
  - [ ] Laser package
  - [ ] Shows 3 of 6 left
  - [ ] Gift card •••• 4821
  - [ ] Shows $95.00
  - [ ] We check against the clinic’s records within 1 business day. Your balance won’t change while we look.
  - [ ] We’re checking your gift card against our records and will text you within 1 business day.
  - [ ] Send to the clinic
  - [ ] Back to Wallet


## Motion

### MOT-01 · Motion: tabs and filters

- Board: `canvas/MOT-01.dc.html` (sha256 `64b1b85f7a602bd0…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/components/Chrome.tsx:31, apps/mobile/src/app/treatments/list.tsx` · status: partial · Tab/chip selection and filtered list change instantly in both modes; board: state 180 ms fade+8pt (reduced: 80 ms fade) (N-DS-1). Nothing slides or bounces: OK.
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] Chip
  - [ ] ServiceCard
  - [ ] EmptyState (icon="compass")
  - [ ] TabBar
- Text (exact copy):
  - [ ] Motion · Tabs and filters
  - [ ] In the app this tab keeps its own place. Only the selected tab and its label change; nothing slides or bounces.

### MOT-02 · Motion: slot selection

- Board: `canvas/MOT-02.dc.html` (sha256 `3f0de41b652992c1…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (TimeSlotGrid not built)` · status: n/a · In-app slot booking is NANO-09 / D33 (hand-off mode); nothing to animate yet.
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] TopBar (title="Book", back-label="Professional")
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] Icon (name="clock")
  - [ ] Banner (tone="warning", title="That time was just taken")
  - [ ] Chip (icon="user-circle")
  - [ ] Button
- Text (exact copy):
  - [ ] Motion · Slot selection and slot loss
  - [ ] Thursday 16 October
  - [ ] Checking availability…
  - [ ] We’ve refreshed the list. Pick another time; nothing has been charged.
  - [ ] Simulate: someone books it first

### MOT-03 · Motion: booking confirmation

- Board: `canvas/MOT-03.dc.html` (sha256 `74c080fca03f7d92…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/fresha-return.tsx` · status: partial · In-app confirm is NANO-09; hand-off return check shows AsyncStatus with no result reveal and no success haptic (N-DS-1, N-DS-2).
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] BookingSummary
  - [ ] AsyncStatus (title="You’re booked")
  - [ ] AsyncStatus (title="We couldn’t book that time")
  - [ ] Chip (icon="warning-circle")
  - [ ] Button
- Text (exact copy):
  - [ ] Motion · Booking confirmation
  - [ ] Thu 16 Oct at 2:30 pm with Nazanin (Naz).
  - [ ] The time was taken before we could confirm. Nothing was charged.
  - [ ] Simulate: booking system says no

### MOT-04 · Motion: payment result

- Board: `canvas/MOT-04.dc.html` (sha256 `614bb22a8f02fb73…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/pay/status.tsx` · status: partial · Truth rules met; result has no cross-fade/240 ms reveal; confirmed/failed haptics never fire (N-DS-1, N-DS-2).
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] PaymentMethodRow (label="Visa •••• 4242")
  - [ ] SegmentedControl (label="Outcome")
  - [ ] AsyncStatus (title="Waiting for your bank…")
  - [ ] AsyncStatus (title="Payment received")
  - [ ] AsyncStatus (title="Your bank declined the payment")
  - [ ] AsyncStatus (title="Still checking your payment")
  - [ ] Button
- Text (exact copy):
  - [ ] Motion · Payment result
  - [ ] Deposit
  - [ ] $50.00
  - [ ] Simulate the bank’s answer
  - [ ] Keep the app open. We only show the result when your bank answers.
  - [ ] $50.00 paid with Visa •••• 4242.
  - [ ] Nothing was charged. Try another card or method.
  - [ ] Please don’t pay again. We’ll text you when it’s confirmed.

### MOT-05 · Motion: wallet reconciliation

- Board: `canvas/MOT-05.dc.html` (sha256 `71775b0ea2e7d05c…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/components/Wallet.tsx:174` · status: implemented · No count-up/roll; value hidden while checking. Value swap has no 180 ms fade (N-DS-1, minor).
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] CreditRow
  - [ ] Banner (tone="success", title="Balance updated")
  - [ ] Chip (icon="plus")
  - [ ] Button (variant="secondary", icon="arrow-clockwise")
- Text (exact copy):
  - [ ] Motion · Wallet reconciliation
  - [ ] Your $50 refund from 12 May is now in your credit. The number changed once, after our records confirmed it.
  - [ ] Numbers never count up or roll. While we check, the value is hidden and says so.
  - [ ] Simulate: a refund lands
  - [ ] Refresh balance

### MOT-06 · Motion: offer expiry

- Board: `canvas/MOT-06.dc.html` (sha256 `63413dbe5267f454…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/components/Discovery.tsx:89, apps/mobile/src/app/offers/[id]/index.tsx` · status: partial · Never flashes, nothing moves: OK. Normal mode has no live "time left" text and the ended state appears without reveal (N-DS-1).
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] OfferCard (eyebrow="Autumn offer", title="15% off laser packages")
  - [ ] Banner (tone="info", title="This offer has ended")
  - [ ] OfferCard (eyebrow="Autumn offer", title="15% off laser packages", ends-at="31 Oct, 11:59 pm PT")
  - [ ] Button (variant="secondary", icon="arrow-clockwise")
- Text (exact copy):
  - [ ] Motion · Offer expiry
  - [ ] It ended at 11:59 pm PT. Laser treatments are still available at the regular price.
  - [ ] The time left is plain text from server time. It never flashes, and nothing moves on its own.
  - [ ] Replay

### MOT-07 · Motion: publish and send back

- Board: `canvas/MOT-07.dc.html` (sha256 `3fd4ec7e61395243…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/approvals/[id].tsx` · status: partial · Result replaces the screen with AsyncStatus titled with the verb "Send back"; send-back confirm not destructive; no Cancel; PublishState never changes in place (N-DS-3).
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] StaffBar (title="Review change")
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] PublishState
  - [ ] ApprovalItem (kind="Campaign", title="Holiday gift cards")
  - [ ] Banner (tone="success", title="Published")
  - [ ] Banner (tone="info", title="Sent back to Maria")
  - [ ] TextField (label="Reason for changes", placeholder="Tell the editor what to fix")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] Motion · Publish and send back
  - [ ] Holiday gift cards
  - [ ] Customers see it from its scheduled start. The audit log records that you approved it just now.
  - [ ] Maria sees your reason and the change goes back to draft. Nothing was published.

### MOT-08 · Motion: sheet dismissal

- Board: `canvas/MOT-08.dc.html` (sha256 `1d40a63a95423ddf…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/components/Overlay.tsx:32,117` · status: implemented · Native sheets own timing (guideline); no sheet currently holds unsaved input, so the discard prompt is not needed yet.
- States: motion: normal/reduced
- Links to: —
- Components:
  - [ ] TopBar (title="Visit", back-label="Visits")
  - [ ] Badge (tone="neutral", icon="info")
  - [ ] AppointmentPass (service="12D HIFU", date="Thu 16 Oct", time="2:30 pm", provider="Nazanin (Naz)", eyebrow="Your visit")
  - [ ] Button (variant="secondary", icon="pencil-simple")
  - [ ] Sheet (title="Note for the clinic")
  - [ ] TextField (label="Note", placeholder="e.g. I may be 5 minutes late")
  - [ ] Button
  - [ ] Button (variant="tertiary")
  - [ ] Button (variant="secondary")
  - [ ] Button (variant="destructive")
- Text (exact copy):
  - [ ] Motion · Sheet dismissal
  - [ ] Add a note for the clinic
  - [ ] Close the sheet with Close or by tapping outside. If you typed something, we ask before throwing it away.
  - [ ] Save note
  - [ ] Close
  - [ ] Discard your note?
  - [ ] Your note hasn’t been saved.
  - [ ] Keep editing
  - [ ] Discard


## App icon

### ICN-01 · App icon

- Board: `canvas/ICN-01.dc.html` (sha256 `7fe5fc92e0b018d7…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/app.config.ts + apps/mobile/assets/*.png` · status: implemented · icon.png, android-icon-background/foreground/monochrome.png are byte-identical (md5) to reference/assets/app-icon/final/{ios,android}; adaptiveIcon + monochromeImage wired.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Badge (tone="success", icon="check")
- Text (exact copy):
  - [ ] App icon
  - [ ] Approved 25 Sep
  - [ ] Your master colours, white nano BEAUTY on plum, with the logo at 80% of the width so it sits clear of the iOS corners.
  - [ ] iOS
  - [ ] Android
  - [ ] Nano Beauty
  - [ ] Export set: nano-beauty-app-icon-final.zip (iOS 1024, Android adaptive foreground and background at 432 px, themed icon, Play Store 512, SVG sources).


## Booking

### BKG-10 · BKG-10 Choose areas

- Board: `canvas/BKG-10.dc.html` (sha256 `d98d8e50db123731…`)
- Route: `/book/areas` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/areas.tsx` · status: partial · AreaPicker, notes, disabled CTA without icon, Sample prices all match; BookingStepper missing; in-app CTA targets /book/basket which doesn't exist (unreachable, D33).
- States: state: some/none/max; set: women/men; mode: handoff/inapp
- Links to: BKG-11, BKG-12
- Components:
  - [ ] TopBar (title="Book", back-label="Service")
  - [ ] BookingStepper
  - [ ] Badge (tone="sample")
  - [ ] AreaPicker
  - [ ] Button
- Text (exact copy):
  - [ ] Laser Hair Removal
  - [ ] Sample prices

### BKG-11 · BKG-11 Your visit

- Board: `canvas/BKG-11.dc.html` (sha256 `46933db1a4d13830…`)
- Route: `/book/basket` · Mode: inapp · Roles: customer/guest
- Implemented by (audit 19 Oct): `— (/book/basket not built)` · status: n/a · In-app only; hand-off skips the basket (routes.json modeNote); intentionally not built (D33).
- States: state: several/one/toolong
- Links to: BKG-01, BKG-02
- Components:
  - [ ] TopBar (title="Book", back-label="Areas")
  - [ ] BookingStepper
  - [ ] ServiceBasket
  - [ ] Button (variant="secondary", icon="plus")
  - [ ] Button
- Text (exact copy):
  - [ ] Your visit
  - [ ] Add another treatment
  - [ ] Prices are estimates until the clinic confirms at your visit.
  - [ ] Choose a professional

### BKG-12 · BKG-12 How booking works

- Board: `canvas/BKG-12.dc.html` (sha256 `9459c5a41a3bef9d…`)
- Route: `/book/how-it-works` · Mode: handoff · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/book/how-it-works.tsx` · status: implemented · Title, body, three 40px tinted step icons (compass, arrow-square-out, calendar-check), sample assumption badge and 'Continue' match; Switch instead of ConsentRow is documented.
- States: state: first/dontshow
- Links to: BKG-08
- Components:
  - [ ] TopBar (title="Book", back-label="Back")
  - [ ] Icon (name="compass")
  - [ ] Icon (name="arrow-square-out")
  - [ ] Icon (name="calendar-check")
  - [ ] Badge (tone="sample")
  - [ ] ConsentRow (label="Don’t show this again")
  - [ ] Button
- Text (exact copy):
  - [ ] How booking works
  - [ ] We book through Fresha, the clinic’s booking system. Here’s what happens.
  - [ ] 1. Pick your treatment here
  - [ ] Browse, compare prices and read what to expect.
  - [ ] 2. Choose a time in Fresha
  - [ ] It opens inside this app. Pay any deposit there.
  - [ ] 3. See it in Visits
  - [ ] Once Fresha shares it, your booking shows here with reminders and aftercare.
  - [ ] Assumption: depends on Fresha sharing bookings
  - [ ] Continue


## Wallet

### WAL-13 · WAL-13 Gift design

- Board: `canvas/WAL-13.dc.html` (sha256 `50ff8f0b1a3ced9a…`)
- Route: `/wallet/gift/design` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/wallet/gift/design.tsx` · status: partial · Structure matches (GiftDesignPicker, stepper, preview); grid cell flexGrow stretches the last face (NG-DS-1, still open).
- States: state: selected/loading
- Links to: WAL-08
- Components:
  - [ ] TopBar (title="Send a gift", back-label="Wallet")
  - [ ] BookingStepper
  - [ ] GiftDesignPicker
  - [ ] GiftCard (status="payment")
  - [ ] Button
- Text (exact copy):
  - [ ] Pick a design
  - [ ] The recipient sees it on their card and in the text or email we send.
  - [ ] Continue


## Support and care

### SUP-04 · SUP-04 Ask us

- Board: `canvas/SUP-04.dc.html` (sha256 `8a0f96e3e3be0825…`)
- Route: `/support/ask` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/support/ask/index.tsx` · status: implemented · Heading title-lg (board title-md) and body text body (board caption).
- States: state: empty/filled/error/sending
- Links to: SUP-05
- Components:
  - [ ] TopBar (title="Ask us", back-label="Help")
  - [ ] Chip
  - [ ] SegmentedControl (label="Reply by", value="Text")
  - [ ] TextField (label="Your question", placeholder="For example: is laser OK for tanned skin?")
  - [ ] TextField (label="Your question", error="Add a short question so we can help")
  - [ ] Button
- Text (exact copy):
  - [ ] Ask us about a treatment
  - [ ] A specialist replies within 1 business day. This isn’t for urgent medical questions.
  - [ ] What would you like help with?
  - [ ] Unwanted hair
  - [ ] Skin tightening
  - [ ] Pigmentation
  - [ ] Acne and scars
  - [ ] Something else
  - [ ] How should we reply?
  - [ ] Send question

### SUP-05 · SUP-05 Question sent

- Board: `canvas/SUP-05.dc.html` (sha256 `633276682c691abe…`)
- Route: `/support/ask/sent` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/support/ask/sent.tsx` · status: implemented · AsyncStatus success with reference, Done -> SUP-01, Open Inbox.
- States: none (plus theme light/dark)
- Links to: ACC-04, SUP-01
- Components:
  - [ ] AsyncStatus (title="Question sent")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] We’ll reply by text within 1 business day. You can also see the reply in Inbox.
  - [ ] Done
  - [ ] Open Inbox


## Staff

### STF-23 · STF-23 Today

- Board: `canvas/STF-23.dc.html` (sha256 `4f478285a30feb92…`)
- Route: `/staff/today` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/today.tsx` · status: partial · Empty state 'Nothing waiting' missing; QueueItem not built (NG-DS-18); raw statuses (NG-ST-9).
- States: state: ready/empty; mode: handoff/inapp; role: Front desk/Owner
- Links to: STF-01, STF-24
- Components:
  - [ ] StaffBar (title="Today")
  - [ ] Banner (tone="info", title="Hand-off mode")
  - [ ] Badge (tone="success")
  - [ ] QueueItem (icon="calendar-x", title="Move my visit: Jenna T.", subtitle="Thu 11:30 → next week · inside 48 h", status="new")
  - [ ] QueueItem (icon="phone", title="Call back: Omar H.", subtitle="Question about PRP before booking", status="progress")
  - [ ] EmptyState (icon="tray", title="Nothing waiting")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Bookings live in Fresha. Here you see requests that came through the app.
  - [ ] Today · 6 appointments
  - [ ] 10:00 · Leila K.
  - [ ] OxyGeneo facial · Naz · checked in
  - [ ] Here
  - [ ] 11:30 · Sara M.
  - [ ] Laser, 3 areas · Anna
  - [ ] 14:00 · Priya R.
  - [ ] 12D HIFU lower face · Maria
  - [ ] Open requests · 2
  - [ ] New requests from the app show up here. You’ll also get a notification.

### STF-24 · STF-24 Request detail

- Board: `canvas/STF-24.dc.html` (sha256 `e62f70c5bee3b3cd…`)
- Route: `/staff/requests/[id]` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/requests/[id].tsx` · status: partial · No AppointmentPass, banner copy, no primary Mark as done, done AuditEntry missing.
- States: state: pending/done; mode: handoff/inapp; role: Front desk/Owner
- Links to: STF-23, STF-24
- Components:
  - [ ] StaffBar (title="Request")
  - [ ] Badge (tone="primary")
  - [ ] Badge (tone="success")
  - [ ] Banner (tone="info", title="Booked in Fresha")
  - [ ] AppointmentPass (service="OxyGeneo facial", date="Thu 1 Oct", time="11:30", provider="Naz", status="pending", eyebrow="Current booking")
  - [ ] ListGroup (header="Request")
  - [ ] ListRow (icon="user-circle", title="Jenna T.", subtitle="(604) 555-0142 · 4 past visits")
  - [ ] ListRow (icon="chat-circle-text", title="“Can I move to next Tuesday or Wednesday morning?”", subtitle="Sent from the app 12 min ago")
  - [ ] ListRow (icon="clock", title="Inside the free-change window (48 h)", subtitle="Late-change rule from Rules: deposit becomes clinic credit")
  - [ ] AuditEntry
  - [ ] Button
  - [ ] Button (variant="secondary", icon-after="arrow-square-out")
  - [ ] Button (variant="secondary")
  - [ ] Button (variant="secondary", icon="phone")
- Text (exact copy):
  - [ ] ‹ Today
  - [ ] New
  - [ ] Done
  - [ ] Move my visit
  - [ ] This visit was booked in Fresha. Move it in Fresha, then mark this request done.
  - [ ] Approve and move
  - [ ] Open in Fresha
  - [ ] Mark as done
  - [ ] Decline
  - [ ] Call

### STF-25 · STF-25 Counter redemption

- Board: `canvas/STF-25.dc.html` (sha256 `ab74760ba2355502…`)
- Route: `/staff/redeem` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/redeem.tsx` · status: partial · Notenough and done states missing (round2 NG-ST-23).
- States: state: found/notenough/done; role: Front desk/Owner
- Links to: STF-01, STF-25
- Components:
  - [ ] StaffBar (title="Redeem at the desk")
  - [ ] SearchField (value="Leila K. · (604) 555-0199")
  - [ ] ListGroup (header="Choose what to use")
  - [ ] ListRow (icon="package", title="SQT, 4 sessions", subtitle="2 of 4 left · expires Mar 2027", value="Use 1")
  - [ ] ListRow (icon="gift", title="Gift card NB-7K2Q")
  - [ ] BookingSummary
  - [ ] Banner (tone="warning", title="Not enough on the card")
  - [ ] AsyncStatus (title="Session used")
  - [ ] Button
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] The gift card has $40. Take $40 from it and the other $170 by card at the desk.
  - [ ] Leila has 1 SQT session left. Receipt sent by text.
  - [ ] Next client

### STF-26 · STF-26 Customer search

- Board: `canvas/STF-26.dc.html` (sha256 `c173d3d1d374cbd1…`)
- Route: `/staff/customers` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/customers/index.tsx` · status: partial · No result count, no Check match badge, empty-state copy differs.
- States: state: results/none; role: Front desk/Owner
- Links to: STF-01, STF-27, STF-28
- Components:
  - [ ] StaffBar (title="Customers")
  - [ ] SearchField (placeholder="Name or phone")
  - [ ] Badge (tone="warning")
  - [ ] EmptyState (icon="magnifying-glass", title="No one found")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] 2 results
  - [ ] Leila K.
  - [ ] (604) 555-0199 · last visit 20 Sep
  - [ ] Leila Karimi
  - [ ] (778) 555-0123 · old app, not matched
  - [ ] Check match
  - [ ] Check the spelling or search by phone. People who booked only in Fresha appear after their first sync.

### STF-27 · STF-27 Customer profile

- Board: `canvas/STF-27.dc.html` (sha256 `9d18ed99228e7287…`)
- Route: `/staff/customers/[id]` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/customers/[id]/index.tsx` · status: partial · Section order, Account row, clinical-notes caption, legacy banner differ.
- States: state: full/legacy; role: Front desk/Owner
- Links to: STF-26, STF-28, STF-30
- Components:
  - [ ] StaffBar (title="Customer")
  - [ ] Badge (tone="sample")
  - [ ] Banner (tone="warning", title="Possible old-app match")
  - [ ] Button (variant="secondary")
  - [ ] ListGroup (header="Visits")
  - [ ] ListRow (icon="calendar-blank", title="Next: OxyGeneo facial", subtitle="Thu 1 Oct, 10:00 · Naz")
  - [ ] ListRow (icon="clock-counter-clockwise", title="Past visits", value="7")
  - [ ] ListGroup (header="Value")
  - [ ] ListRow (icon="package", title="SQT, 4 sessions", value="2 left")
  - [ ] ListRow (icon="gift", title="Gift card balance", value="$100")
  - [ ] ListRow (icon="wallet", title="Clinic credit", value="$25")
  - [ ] ListGroup (header="Contact")
  - [ ] ListRow (icon="chat-circle-text", title="Messages", subtitle="Last: “Thanks, see you Thursday”")
  - [ ] ListRow (icon="shield-check", title="Account", subtitle="App account · offers on · text on")
- Text (exact copy):
  - [ ] ‹ Customers
  - [ ] Leila K.
  - [ ] Sample
  - [ ] (604) 555-0199 · leila@example.com · since 2023
  - [ ] An old-app account with the same name may be hers. Check before she signs in.
  - [ ] Check the match
  - [ ] Clinical notes stay in the clinic’s records system, not in this app.

### STF-28 · STF-28 Account match check

- Board: `canvas/STF-28.dc.html` (sha256 `e084e63298057d75…`)
- Route: `/staff/customers/[id]/match` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/customers/[id]/match.tsx` · status: partial · Comparison table and disable rule missing (NG-ST-20); heading and Kept separate copy missing.
- States: state: match/partial/reject; role: Owner/Front desk
- Links to: STF-27
- Components:
  - [ ] StaffBar (title="Account match")
  - [ ] Banner (tone="warning", title="Only partly the same")
  - [ ] Badge
  - [ ] Badge (tone="success")
  - [ ] Banner (tone="info", title="Kept separate")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] ‹ Customer
  - [ ] Same person?
  - [ ] Compare the old app record with the new one. Only match if you’re sure.
  - [ ] The phone numbers differ. Call the client on the old number before you match.
  - [ ] Old app
  - [ ] New app
  - [ ] Phone
  - [ ] (604) 555-0199
  - [ ] Name
  - [ ] Leila Karimi
  - [ ] Leila K.
  - [ ] Same
  - [ ] Email
  - [ ] leila@example.com
  - [ ] Balance
  - [ ] $60 credit · 1 package
  - [ ] Moves to Wallet
  - [ ] The records stay separate. The old app balance stays on hold until the client calls.
  - [ ] Match these accounts
  - [ ] Not the same person

### STF-29 · STF-29 Support inbox

- Board: `canvas/STF-29.dc.html` (sha256 `f8ec8834e8738cb8…`)
- Route: `/staff/inbox` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/inbox/index.tsx` · status: partial · No search field; empty state copy differs; QueueItem missing (NG-DS-18).
- States: state: list/empty; role: Front desk/Owner
- Links to: STF-01, STF-30
- Components:
  - [ ] StaffBar (title="Inbox")
  - [ ] SearchField (placeholder="Search messages")
  - [ ] Chip
  - [ ] QueueItem (icon="chat-circle-text", title="Jenna T.: Is laser safe on tanned skin?", subtitle="Ask us · treatment question", status="new")
  - [ ] QueueItem (icon="receipt", title="Omar H.: Refund for cancelled visit", subtitle="Payment · REF-1180", status="progress")
  - [ ] QueueItem (icon="gift", title="Sara M.: Gift code not working", subtitle="Gift card · NB-7K2Q", status="waiting")
  - [ ] EmptyState (icon="tray", title="Inbox is clear")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] New
  - [ ] In progress
  - [ ] Waiting
  - [ ] Done
  - [ ] Replies usually go out within one working day. New messages show here.

### STF-30 · STF-30 Message

- Board: `canvas/STF-30.dc.html` (sha256 `5fcf9b58890539ea…`)
- Route: `/staff/inbox/[id]` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/inbox/[id].tsx` · status: partial · Failed state lacks 'Not delivered' banner and 'Send by email instead'; channel/send copy differs.
- States: state: draft/sent/failed; role: Front desk/Owner
- Links to: STF-27, STF-29
- Components:
  - [ ] StaffBar (title="Message")
  - [ ] Badge
  - [ ] Banner (tone="danger", title="Not delivered")
  - [ ] SegmentedControl (label="Reply by", value="Text")
  - [ ] TextField (label="Reply", value="Hi Jenna, thanks for asking. [Clinic’s advice on sun exposure before laser.]")
  - [ ] Button (icon="paper-plane-tilt")
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] ‹ Inbox
  - [ ] Jenna T. · treatment question
  - [ ] Ask us · laser · SUP-3321 · prefers text
  - [ ] Open profile
  - [ ] Hi, is laser safe on tanned skin? I was in Mexico last week.
  - [ ] Hi Jenna, thanks for asking. [Clinic’s advice on sun exposure before laser.] Want us to hold a spot for 12 Oct?
  - [ ] The text didn’t go through. Check the number or send by email instead.
  - [ ] Send reply

### STF-15 · STF-15 Packages

- Board: `canvas/STF-15.dc.html` (sha256 `f3df1b8a7020d7b5…`)
- Route: `/staff/packages` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/packages/index.tsx` · status: partial · Generic EntityList: SegmentedControl instead of Chips, inline Archive/Delete buttons instead of the dots-three menu, generic empty state.
- States: view: all/archived/empty; role: Owner/Editor
- Links to: STF-01, STF-16, STF-39
- Components:
  - [ ] StaffBar (title="Packages")
  - [ ] SearchField (placeholder="Search packages")
  - [ ] Chip
  - [ ] PublishState
  - [ ] IconButton (icon="dots-three", label="More actions for Laser, 6 sessions (underarms)")
  - [ ] IconButton (icon="dots-three", label="More actions for SQT Bio-Microneedling, 4 sessions")
  - [ ] IconButton (icon="dots-three", label="More actions for OxyGeneo facial, 3 sessions")
  - [ ] IconButton (icon="dots-three", label="More actions for HIFU lower face, 2 sessions")
  - [ ] IconButton (icon="dots-three", label="More actions for Summer glow, 3 facials")
  - [ ] IconButton (icon="dots-three", label="More actions for PRP hair, 4 sessions")
  - [ ] EmptyState (icon="package", title="No packages yet")
  - [ ] Button (icon="plus")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] All
  - [ ] Live
  - [ ] Draft
  - [ ] Archived
  - [ ] Laser, 6 sessions (underarms)
  - [ ] $378 · saves $42
  - [ ] SQT Bio-Microneedling, 4 sessions
  - [ ] $1,200 · saves $200
  - [ ] OxyGeneo facial, 3 sessions
  - [ ] $450 · saves $75
  - [ ] HIFU lower face, 2 sessions
  - [ ] $460 · saves $40
  - [ ] Summer glow, 3 facials
  - [ ] Archived 2 Sep · 14 owners still using it
  - [ ] PRP hair, 4 sessions
  - [ ] Archived 12 Aug · 3 owners
  - [ ] Owners keep using an archived package until it expires. Restore puts it back as a draft.
  - [ ] Bundle sessions of one treatment at a lower price. Customers buy them in Wallet.
  - [ ] New package

### STF-16 · STF-16 Package edit

- Board: `canvas/STF-16.dc.html` (sha256 `f196026df53e6ed4…`)
- Route: `/staff/packages/[id]` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/packages/[id].tsx` · status: partial · Flat fields, no FormSections/Photo/Saving shown; no live banner; invalid is the generic missing banner; no price<regular check (NG-ST-17).
- States: state: ready/invalid/live/conflict/offline/savefailed; role: Owner/Editor
- Links to: STF-08, STF-09, STF-15, WAL-07
- Components:
  - [ ] StaffBar (title="Package")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="danger", title="Some details are missing")
  - [ ] Banner (tone="info", title="This package is live")
  - [ ] FormSection (title="Treatment")
  - [ ] TextField (label="Treatment", value="SQT Bio-Microneedling")
  - [ ] TextField (label="Package name", value="SQT, 4 sessions")
  - [ ] FormSection (title="Sessions and price")
  - [ ] TextField (label="Sessions", value="4")
  - [ ] TextField (label="Price (CAD)", value="1,200")
  - [ ] TextField (label="Regular value", value="1,400")
  - [ ] TextField (label="Saving shown", value="$200 (14%)")
  - [ ] TextField (label="Saving shown", error="Price must be lower than regular value")
  - [ ] Badge (tone="sample")
  - [ ] FormSection (title="Validity")
  - [ ] FormSection (title="Terms")
  - [ ] FormSection (title="Photo")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Packages
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Fix 2 fields before you publish.
  - [ ] Edits make a new draft. Owners of this package keep their terms.
  - [ ] Sample
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-17 · STF-17 Gift-card settings

- Board: `canvas/STF-17.dc.html` (sha256 `5aa97ca5f4066429…`)
- Route: `/staff/gift-cards/settings` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/gift-cards/settings.tsx` · status: partial · Comma-text presets/designs (NG-ST-18); invalid shows generic save-failed (NG-ST-5); no up-front offline read-only; wrong noExpiry copy (NG-ST-2).
- States: state: ready/saved/invalid/conflict/offline/savefailed; role: Owner
- Links to: STF-01, WAL-08
- Components:
  - [ ] StaffBar (title="Gift cards")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="success", title="Saved")
  - [ ] FormSection (title="Preset amounts")
  - [ ] Chip
  - [ ] Chip (icon="plus")
  - [ ] FormSection (title="Custom amount")
  - [ ] TextField (label="Minimum (CAD)", value="25")
  - [ ] TextField (label="Maximum (CAD)", value="500")
  - [ ] TextField (label="Maximum (CAD)", value="20", error="Must be more than the minimum")
  - [ ] FormSection (title="Designs")
  - [ ] GiftDesignPicker
  - [ ] FormSection (title="Terms")
  - [ ] SettingRow (label="Expiry", kind="value")
  - [ ] SettingRow (label="Refund window", kind="stepper")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] New purchases use these settings.
  - [ ] Shown as quick picks on Gift value (WAL-08)
  - [ ] $50
  - [ ] $100
  - [ ] $150
  - [ ] $200
  - [ ] Add
  - [ ] Customers choose one before the amount (WAL-13). Tap a design to hide it.
  - [ ] Save settings

### STF-18 · STF-18 Gift-card actions

- Board: `canvas/STF-18.dc.html` (sha256 `515d5a71d3c5f5cd…`)
- Route: `/staff/gift-cards/[id]` · Mode: both · Roles: Front desk, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/gift-cards/[id].tsx` · status: partial · ListRows instead of GiftCard face; voided/sent copy wrong; resend+reissue merged (documented).
- States: state: found/sent/voided; role: Owner/Front desk
- Links to: STF-11, STF-39
- Components:
  - [ ] StaffBar (title="Gift card")
  - [ ] GiftCard (status="sent")
  - [ ] Banner (tone="danger", title="Card voided")
  - [ ] Toast (tone="success")
  - [ ] Icon (name="paper-plane-tilt")
  - [ ] Icon (name="pencil-simple")
  - [ ] Icon (name="arrow-clockwise")
  - [ ] Icon (name="prohibit")
- Text (exact copy):
  - [ ] ‹ Value lookup
  - [ ] Voided 25 Sep by Naz. $100 refunded to the buyer’s card. Code NB-7K2Q-94 no longer works.
  - [ ] Bought by Leila K. on 20 Sep · sent 21 Sep 9:00
  - [ ] Not claimed yet
  - [ ] Sent again to Sara M. by text and email.
  - [ ] Resend to recipient
  - [ ] Text and email again, same code
  - [ ] Change recipient
  - [ ] Before it’s claimed only
  - [ ] Reissue with a new code
  - [ ] Old code stops working
  - [ ] Void card
  - [ ] Owner only · refund goes to the buyer

### STF-19 · STF-19 Promo codes

- Board: `canvas/STF-19.dc.html` (sha256 `d7152c87e4b739ba…`)
- Route: `/staff/promo-codes` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/promo-codes/index.tsx` · status: partial · Per-screen filters present (D-N12-C3) as SegmentedControl; codes created via dialog.
- States: view: all/archived; role: Owner/Editor
- Links to: STF-01, STF-20, STF-39
- Components:
  - [ ] StaffBar (title="Promo codes")
  - [ ] SearchField (placeholder="Search codes")
  - [ ] Chip
  - [ ] PublishState
  - [ ] IconButton (icon="dots-three", label="More actions for HALLO26")
  - [ ] IconButton (icon="dots-three", label="More actions for GLOW25")
  - [ ] IconButton (icon="dots-three", label="More actions for WELCOME20")
  - [ ] IconButton (icon="dots-three", label="More actions for BFRIDAY")
  - [ ] IconButton (icon="dots-three", label="More actions for SPRING50")
  - [ ] IconButton (icon="dots-three", label="More actions for HALLO25")
  - [ ] IconButton (icon="dots-three", label="More actions for CANADA24")
  - [ ] Button (icon="plus")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Active
  - [ ] Scheduled
  - [ ] Used up
  - [ ] Archived
  - [ ] HALLO26
  - [ ] 20% off facials · 38 of 100 used
  - [ ] GLOW25
  - [ ] 15% off laser packages · until 31 Oct
  - [ ] WELCOME20
  - [ ] $20 off first visit · no limit
  - [ ] BFRIDAY
  - [ ] 25% off packages · starts 27 Nov
  - [ ] SPRING50
  - [ ] $50 off HIFU · used up (50 of 50)
  - [ ] HALLO25
  - [ ] Halloween 2025 · 61 used
  - [ ] CANADA24
  - [ ] Canada Day 2024 · 22 used
  - [ ] New code

### STF-20 · STF-20 Promo code edit

- Board: `canvas/STF-20.dc.html` (sha256 `258363f04ec1eaad…`)
- Route: `/staff/promo-codes/[id]` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/promo-codes/[id].tsx` · status: partial · Raw kind:value field (NG-ST-19); duplicate only at create dialog; >100% only via server missing banner; bad dates kept silently (NG-ST-3).
- States: state: ready/duplicate/invalid/conflict/offline/savefailed; role: Owner/Editor
- Links to: OFR-03, STF-08, STF-09, STF-19
- Components:
  - [ ] StaffBar (title="Promo code")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] FormSection (title="Code")
  - [ ] TextField (label="Code", value="HALLO26")
  - [ ] TextField (label="Code", value="HALLO25", error="Already used by “Halloween 2025”. Pick another.")
  - [ ] TextField (label="Linked campaign", value="Halloween 2026")
  - [ ] FormSection (title="Discount")
  - [ ] SegmentedControl (label="Discount type", value="Percent")
  - [ ] TextField (label="Value", value="20")
  - [ ] TextField (label="Value", value="120", error="A percent can’t be more than 100")
  - [ ] FormSection (title="Eligible items")
  - [ ] FormSection (title="Limits")
  - [ ] TextField (label="Per person", value="1")
  - [ ] TextField (label="Total uses", value="100")
  - [ ] FormSection (title="Dates")
  - [ ] DateTimeRange
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Promo codes
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Type
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-34 · STF-34 Home layout

- Board: `canvas/STF-34.dc.html` (sha256 `e6beb8b45bb491a2…`)
- Route: `/staff/home-layout` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/home-layout.tsx` · status: partial · Single Save publishes immediately (NG-ST-16); no empty state; rating-line detail missing; Editor read-only documented.
- States: state: set/empty; role: Owner/Editor
- Links to: HOM-01, STF-01, STF-05, STF-08, STF-09
- Components:
  - [ ] StaffBar (title="Home layout")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] ReorderList
  - [ ] EmptyState (icon="megaphone", title="No offers on Home")
  - [ ] Button (variant="tertiary", icon="arrows-down-up")
  - [ ] Button (variant="secondary", icon="plus")
  - [ ] SettingRow (label="Rating line")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Up to two offers show on Home, in this order. Drag or use the arrows.
  - [ ] Home shows treatments only until you add an offer.
  - [ ] Replace an offer
  - [ ] Choose an offer
  - [ ] Also on Home
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-35 · STF-35 Push message

- Board: `canvas/STF-35.dc.html` (sha256 `c8936a07476625e0…`)
- Route: `/staff/push` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/push.tsx` · status: partial · No When/audience/Save draft; scheduled/sent only as list rows (NG-ST-12 + new).
- States: state: ready/scheduled/sent/noaudience/conflict/offline/savefailed; role: Owner
- Links to: STF-01, STF-35
- Components:
  - [ ] StaffBar (title="Push message")
  - [ ] PublishState
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="warning", title="No one to send to")
  - [ ] Banner (tone="info", title="Scheduled")
  - [ ] AsyncStatus (title="Sent 20 Oct, 10:00")
  - [ ] FormSection (title="Audience")
  - [ ] SegmentedControl (label="Audience")
  - [ ] FormSection (title="Message")
  - [ ] TextField (label="Text", value="Halloween glow: 20% off facials until 1 Nov. Tap to book.")
  - [ ] TextField (label="Opens", value="Offer: Halloween glow")
  - [ ] FormSection (title="When")
  - [ ] SegmentedControl (label="When", value="Schedule")
  - [ ] TextField (label="Send at", value="Tue 20 Oct, 10:00")
  - [ ] FormSection (title="Preview")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] No one in this audience has turned on offers. Choose a wider audience or send in Inbox only.
  - [ ] Sends Tue 20 Oct at 10:00 to 1,240 people. You can edit until then.
  - [ ] Delivered to 1,198 of 1,240. 42 phones were offline and will get it later.
  - [ ] Only people who turned on offers
  - [ ] Nano Beauty · now
  - [ ] Halloween glow: 20% off facials until 1 Nov. Tap to book.
  - [ ] Save draft
  - [ ] Schedule

### STF-21 · STF-21 Professionals

- Board: `canvas/STF-21.dc.html` (sha256 `53971274fd34f489…`)
- Route: `/staff/professionals` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/professionals/index.tsx` · status: partial · Filters per D-N12-C3; hidden shows "Not bookable" not "Paused"; footnote and service count missing.
- States: view: all/archived; role: Owner/Editor
- Links to: STF-01, STF-22, STF-39
- Components:
  - [ ] StaffBar (title="Professionals")
  - [ ] SearchField (placeholder="Search professionals")
  - [ ] Chip
  - [ ] PublishState
  - [ ] IconButton (icon="dots-three", label="More actions for Naz")
  - [ ] IconButton (icon="dots-three", label="More actions for Maria")
  - [ ] IconButton (icon="dots-three", label="More actions for Anna")
  - [ ] IconButton (icon="dots-three", label="More actions for Sofia")
  - [ ] Button (icon="plus")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] All
  - [ ] Visible
  - [ ] Hidden
  - [ ] Archived
  - [ ] Naz
  - [ ] [Title to confirm] · 4 services
  - [ ] Maria
  - [ ] [Title to confirm] · 2 services
  - [ ] Anna
  - [ ] [Title to confirm] · 1 service
  - [ ] Paused means hidden from the app. Booked visits keep the name.
  - [ ] Sofia
  - [ ] Left in June · archived
  - [ ] Add professional

### STF-22 · STF-22 Professional edit

- Board: `canvas/STF-22.dc.html` (sha256 `47312d0d37c1f10d…`)
- Route: `/staff/professionals/[id]` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/professionals/[id].tsx` · status: partial · Photo as chips (no ImagePicker); no Services performed; no live banner; consent as Badge + server missing banner.
- States: state: ready/consent/live/conflict/offline/savefailed; role: Owner/Editor
- Links to: STF-08, STF-09, STF-21, TRT-06
- Components:
  - [ ] StaffBar (title="Professional")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="warning", title="Photo consent missing")
  - [ ] Banner (tone="info", title="This profile is live")
  - [ ] FormSection (title="Profile")
  - [ ] TextField (label="Name", value="Maria")
  - [ ] TextField (label="Title", value="[Title to confirm]")
  - [ ] TextField (label="Short bio", value="[Bio from Maria, with her consent]")
  - [ ] FormSection (title="Photo")
  - [ ] ImagePicker (alt="Maria smiling in the treatment room", label="Profile photo")
  - [ ] Switch (label="Photo consent on file")
  - [ ] FormSection (title="Services performed")
  - [ ] FormSection (title="Visibility")
  - [ ] Switch (label="Show in the app")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Professionals
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Maria hasn’t confirmed she agrees to her photo in the app. You can save a draft, but not publish.
  - [ ] Edits make a new draft. The live profile stays until you publish.
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-38 · STF-38 Team member

- Board: `canvas/STF-38.dc.html` (sha256 `17094a75efa6e1db…`)
- Route: `/staff/team/[id]` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/team/[id].tsx` · status: partial · No Resend invite / Give access again (ST-25 blocked); banner titles and badge tone differ; roles hidden unless active.
- States: state: active/invited/removed; role: Owner
- Links to: STF-13, STF-39
- Components:
  - [ ] StaffBar (title="Team member")
  - [ ] Badge (tone="warning")
  - [ ] Badge (tone="neutral")
  - [ ] Banner (tone="info", title="Invite not accepted yet")
  - [ ] Button (variant="secondary", icon="paper-plane-tilt")
  - [ ] Banner (tone="info", title="Access removed")
  - [ ] ListGroup (header="Roles (one or more)")
  - [ ] ConsentRow (label="Owner")
  - [ ] ConsentRow (label="Editor")
  - [ ] ConsentRow (label="Front desk")
  - [ ] Button
  - [ ] Button (variant="destructive")
  - [ ] Button (variant="secondary")
- Text (exact copy):
  - [ ] ‹ Team
  - [ ] Invited
  - [ ] No access
  - [ ] Anna
  - [ ] anna@nanobeautystar.com
  - [ ] Sent 23 Sep. The link works for 7 days.
  - [ ] Resend invite
  - [ ] Removed 25 Sep by Naz. Her past actions stay in the audit log.
  - [ ] Save roles
  - [ ] Remove access
  - [ ] Give access again

### STF-36 · STF-36 Media library

- Board: `canvas/STF-36.dc.html` (sha256 `2b2cfeeb79f2683c…`)
- Route: `/staff/media` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/media.tsx` · status: partial · Card list with inline editing instead of MediaTile grid; empty/uploading/rights presentation differs.
- States: state: library/empty/uploading/rights; role: Owner/Editor
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Media")
  - [ ] SearchField (placeholder="Search photos")
  - [ ] ImagePicker (label="Uploading prp-before.jpg")
  - [ ] Banner (tone="danger", title="Rights not confirmed")
  - [ ] MediaTile (name="facial.webp")
  - [ ] MediaTile (name="hifu.webp")
  - [ ] MediaTile (name="clinic-room.webp")
  - [ ] MediaTile (name="laser.webp")
  - [ ] EmptyState (icon="image", title="No photos yet")
  - [ ] Button (icon="upload-simple")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] clinic-room.webp can’t be used until you confirm the clinic owns it or has permission.
  - [ ] Upload photos once and pick them in services, offers and profiles. JPG or PNG, 1,050 px wide or more.
  - [ ] Upload photo

### STF-40 · STF-40 FAQ editor

- Board: `canvas/STF-40.dc.html` (sha256 `ebb7444908e0789d…`)
- Route: `/staff/services/[id]/faq` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/services/[id]/faq.tsx` · status: partial · All questions as cards; no FAQBlock preview; Sample badge missing; live banner has no title.
- States: state: ready/live/conflict/offline/savefailed; role: Owner/Editor
- Links to: STF-03, STF-08, STF-09, TRT-05
- Components:
  - [ ] StaffBar (title="FAQ")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Badge (tone="sample")
  - [ ] Banner (tone="info", title="These answers are live")
  - [ ] FAQBlock (title="Shown on 12D HIFU")
  - [ ] FormSection (title="Question 3 (editing)")
  - [ ] TextField (label="Question", value="How long do results last?")
  - [ ] SimpleTextEditor (label="Answer", value="[Clinic-approved answer: how long results usually last and when to book a top-up.]")
  - [ ] Button (variant="tertiary", icon="plus")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ 12D HIFU
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Sample answers · clinic to approve
  - [ ] Edits make a new draft. Clients keep seeing the live answers.
  - [ ] Add question
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-41 · STF-41 Import: file and columns

- Board: `canvas/STF-41.dc.html` (sha256 `beef1abcb3058815…`)
- Route: `/staff/import` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/import/index.tsx` · status: partial · Chip mapping instead of matched/Not matched badges; duration banner is info not warning; heading missing.
- States: state: mapped/missing; role: Owner/Editor
- Links to: STF-02, STF-42
- Components:
  - [ ] StaffBar (title="Import")
  - [ ] ListGroup (header="1. File")
  - [ ] ListRow (icon="file-arrow-up", title="fresha-services-sep.csv", subtitle="47 rows · uploaded just now", value="Change")
  - [ ] Badge (tone="success", icon="check")
  - [ ] Badge (tone="danger", icon="warning-circle")
  - [ ] Banner (tone="warning", title="Duration isn’t matched")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Services
  - [ ] Import from Fresha
  - [ ] 2. Match columns
  - [ ] Service name
  - [ ] Name
  - [ ] Category
  - [ ] Price
  - [ ] Duration
  - [ ] Duration (min)
  - [ ] Time
  - [ ] Not matched
  - [ ] Description
  - [ ] Choose which column holds the duration, or set it later for each service.
  - [ ] Nothing goes live yet. You review every service next.
  - [ ] Review 47 services

### STF-42 · STF-42 Import: review

- Board: `canvas/STF-42.dc.html` (sha256 `7f1a0df81faa83c2…`)
- Route: `/staff/import/review` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/import/review.tsx` · status: partial · Owner/Editor action sets ok (D-N12-C7); Editor submit broken server-side (NG-ST-1); conflicts footer, reference and row links missing.
- States: state: review/conflicts/published; role: Owner/Editor
- Links to: STF-02, STF-03, STF-08, STF-41, STF-42
- Components:
  - [ ] StaffBar (title="Import review")
  - [ ] StatTile (label="New", value="31")
  - [ ] StatTile (label="Changed", value="9")
  - [ ] StatTile (label="Duplicates", value="7")
  - [ ] Banner (tone="warning", title="Resolve duplicates first")
  - [ ] Chip
  - [ ] Badge (tone="primary")
  - [ ] Badge (tone="warning")
  - [ ] Badge (tone="danger")
  - [ ] AsyncStatus (title="Catalogue published")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Columns
  - [ ] 7 duplicates need a choice: keep the live one, replace it, or import both.
  - [ ] All 47
  - [ ] New
  - [ ] Changed
  - [ ] Duplicates
  - [ ] Filler (lips, 1 ml)
  - [ ] New · Injectables · $450
  - [ ] Liposonix
  - [ ] New · Body · Consultation
  - [ ] Laser Hair Removal
  - [ ] Changed · price $55 → $50 per area
  - [ ] HydraFacial
  - [ ] Sample duplicate: listed twice in the file
  - [ ] Duplicate
  - [ ] 31 new services are live. 9 changes went live. 7 duplicates were skipped and stay in Drafts.
  - [ ] Save draft
  - [ ] Publish 40
  - [ ] Submit
  - [ ] Resolve 7 duplicates
  - [ ] Open services

### STF-39 · STF-39 Archive or delete

- Board: `canvas/STF-39.dc.html` (sha256 `e343264d0a4c9cf8…`)
- Route: `(dialog) archive / delete / restore` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/staff/EntityList.tsx (ConfirmDialog)` · status: partial · ConfirmDialog copy matches; affects never passed (NG-ST-24); opened from inline buttons, not the row menu; Editors cannot archive.
- States: kind: archive/delete/restore; role: Owner/Editor
- Links to: STF-02
- Components:
  - [ ] StaffBar (title="Services")
  - [ ] SearchField (placeholder="Search services")
  - [ ] PublishState
  - [ ] ConfirmDialog
- Text (exact copy):
  - [ ] ‹ Services
  - [ ] 12D HIFU
  - [ ] Skin tightening · From $250
  - [ ] Winter facials
  - [ ] Draft · never live
  - [ ] PRP Hair Treatment
  - [ ] Archived 2 Sep

### STF-31 · STF-31 Clinic info

- Board: `canvas/STF-31.dc.html` (sha256 `27b16fcd0ec25005…`)
- Route: `/staff/settings/clinic` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/settings/clinic.tsx` · status: partial · Overlap only as a green post-save notice (NG-ST-24); no Text line field; closures as comma text.
- States: state: ready/saved/overlap/conflict/offline/savefailed; role: Owner
- Links to: STF-01, STF-23, SUP-01
- Components:
  - [ ] StaffBar (title="Clinic info")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="success", title="Saved")
  - [ ] FormSection (title="Address and contact")
  - [ ] TextField (label="Address", value="555 6th St #130, New Westminster, BC")
  - [ ] TextField (label="Phone", value="[phone]")
  - [ ] TextField (label="Text line", value="[phone]")
  - [ ] TextField (label="Parking", value="Free parking behind the building, entrance on the lane")
  - [ ] FormSection (title="Hours")
  - [ ] ListGroup (header="Weekly hours (clinic to confirm)")
  - [ ] ListRow (title="Mon–Fri", value="[10:00–19:00]")
  - [ ] ListRow (title="Saturday", value="[10:00–17:00]")
  - [ ] ListRow (title="Sunday", value="Closed")
  - [ ] FormSection (title="Holiday closures")
  - [ ] DateTimeRange (label="Closed")
  - [ ] Banner (tone="warning", title="Closure overlaps bookings")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Support hub and contact pages show the new details now.
  - [ ] 3 visits are booked on 24 Dec. Closing doesn’t cancel them; contact each client first.
  - [ ] See the 3 visits
  - [ ] Save

### STF-32 · STF-32 Booking and payment rules

- Board: `canvas/STF-32.dc.html` (sha256 `31b5699281031022…`)
- Route: `/staff/settings/rules` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/settings/rules.tsx` · status: partial · Card locked (D-QA-04) ok; no "N unsaved changes" state; switches/text instead of SettingRow; extra sections.
- States: state: ready/changed/conflict/offline/savefailed; role: Owner
- Links to: BKG-05, STF-01
- Components:
  - [ ] StaffBar (title="Rules")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] EditConflict
  - [ ] Banner (tone="offline", title="Offline: read only")
  - [ ] Banner (tone="danger", title="Couldn’t save the draft")
  - [ ] Banner (tone="info", title="2 unsaved changes")
  - [ ] Badge (tone="sample")
  - [ ] FormSection (title="Booking")
  - [ ] SettingRow (label="Booking mode", kind="value", value="Hand-off")
  - [ ] SettingRow (label="Free change window", kind="stepper")
  - [ ] SettingRow (label="Slot hold", kind="stepper")
  - [ ] SettingRow (label="Late cancel or no-show", kind="value", value="Keep as credit")
  - [ ] FormSection (title="Deposit")
  - [ ] SettingRow (label="Deposit", kind="value", value="On")
  - [ ] FormSection (title="Payment methods")
  - [ ] SettingRow (label="Card")
  - [ ] SettingRow (label="Apple Pay")
  - [ ] SettingRow (label="Google Pay")
  - [ ] SettingRow (label="Klarna")
  - [ ] SettingRow (label="Affirm")
  - [ ] SettingRow (label="Financing line on treatments")
  - [ ] FormSection (title="Approvals")
  - [ ] SettingRow (label="Second approver")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] You can read this, but changes wait until you’re back online.
  - [ ] Your edits are kept on this phone. Try again; nothing was published.
  - [ ] Changes apply to new bookings only. The 14 visits already booked keep the rules they were booked under.
  - [ ] Sample values until the clinic confirms (A1–A8)
  - [ ] Save rules

### STF-33 · STF-33 Policies

- Board: `canvas/STF-33.dc.html` (sha256 `ba8b338ceae25206…`)
- Route: `/staff/policies` · Mode: both · Roles: Editor, Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/policies/index.tsx + policies/[id].tsx` · status: partial · History only as ISO facts list (NG-ST-24); list intro and Sample-text warning missing.
- States: view: list/editor/history; role: Owner/Editor
- Links to: ACC-11, STF-01, STF-08, STF-09, STF-33, STF-39
- Components:
  - [ ] StaffBar (title="Policies")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] IconButton (icon="dots-three", label="More actions for Cancellation")
  - [ ] IconButton (icon="dots-three", label="More actions for Deposit")
  - [ ] IconButton (icon="dots-three", label="More actions for Refund")
  - [ ] IconButton (icon="dots-three", label="More actions for Terms of use")
  - [ ] IconButton (icon="dots-three", label="More actions for Privacy")
  - [ ] Banner (tone="warning", title="Sample text")
  - [ ] SimpleTextEditor (label="Refund policy (v3 draft)", value="Unused packages can be refunded within 14 days of purchase. Sessions already used are charged at the regular price. Gift cards can be refunded within 14 days if not claimed.")
  - [ ] TextField (label="What changed (for the history)", value="Added the gift-card refund rule")
  - [ ] AuditEntry
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Customers see the live version. Older versions stay in the history.
  - [ ] Cancellation
  - [ ] v3 · live since 12 Sep
  - [ ] Deposit
  - [ ] v2 · live since 12 Sep
  - [ ] Refund
  - [ ] v3 draft · waiting for review
  - [ ] Terms of use
  - [ ] v1 · live
  - [ ] Privacy
  - [ ] Wording comes from the clinic and its lawyer. This is sample text.
  - [ ] Refund policy history
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### STF-37 · STF-37 Reports

- Board: `canvas/STF-37.dc.html` (sha256 `099c801e092a5f79…`)
- Route: `/staff/reports` · Mode: both · Roles: Owner
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/reports.tsx` · status: partial · ListRows, wrong periods, no StatTiles (NG-ST-24); no empty state.
- States: state: month/empty/loading; role: Owner
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Reports")
  - [ ] SegmentedControl (label="Period", value="This month")
  - [ ] Badge (tone="sample")
  - [ ] StatTile (label="Bookings started")
  - [ ] StatTile (label="Bookings completed")
  - [ ] StatTile (label="Gift cards sold")
  - [ ] StatTile (label="Packages sold")
  - [ ] ListGroup (header="Campaign results")
  - [ ] ListRow (title="Halloween glow", subtitle="412 views · 61 taps · 18 bookings", value="HALLO26 × 38")
  - [ ] ListRow (title="15% off laser packages", subtitle="980 views · 120 taps · 34 bookings")
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Sample numbers
  - [ ] No bookings yet this month. Numbers show here once clients start booking through the app.


## Staff tablet

### TAB-01 · TAB-01 Service edit (tablet)

- Board: `canvas/TAB-01.dc.html` (sha256 `76a3a49a15d085ca…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/services/[id]/index.tsx` · status: partial · Two columns at >=768pt via StaffScreen aside, but no FormSections/2-col field grids, publish state in main column, actions stacked not a card grid (N-DS-5); preview summary card is a documented STF-03 deviation.
- States: role: Owner/Editor
- Links to: STF-02, STF-07, STF-08, STF-09
- Components:
  - [ ] StaffBar (title="Edit service")
  - [ ] FormSection (title="Details")
  - [ ] TextField (label="Name", value="12D HIFU")
  - [ ] TextField (label="Search words", value="hifu, skin tightening, ultherapy")
  - [ ] FormSection (title="Category and concerns")
  - [ ] TextField (label="Category", value="Skin tightening")
  - [ ] TextField (label="Concerns", value="Jawline, fine lines, sagging")
  - [ ] FormSection (title="Price and duration")
  - [ ] SegmentedControl (label="Price type", value="From")
  - [ ] TextField (label="Price (CAD)", value="250")
  - [ ] TextField (label="Duration (min)", value="60")
  - [ ] Badge (tone="sample")
  - [ ] FormSection (title="Description")
  - [ ] SimpleTextEditor (label="Description", value="[Clinic-approved description: what HIFU does, who it may suit, what a session feels like. No promised results.]")
  - [ ] FormSection (title="Preparation and aftercare")
  - [ ] FormSection (title="Professionals")
  - [ ] FormSection (title="Deposit rule")
  - [ ] FormSection (title="Photos and alt text")
  - [ ] FormSection (title="Visibility")
  - [ ] FormSection (title="FAQ")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] ServiceCard (category="Skin tightening", name="12D HIFU", duration="60 min")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Services
  - [ ] Price type
  - [ ] Sample
  - [ ] Preview of how the card looks in Treatments.
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### TAB-02 · TAB-02 Campaign edit (tablet)

- Board: `canvas/TAB-02.dc.html` (sha256 `7f5d526113ec5270…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/campaigns/[id]/index.tsx` · status: partial · Aside preview is a text PreviewCard, not the live OfferCard (N-DS-6); no FormSections/DateTimeRange (NG-DS-18); placement missing (NG-ST-22).
- States: role: Owner/Editor
- Links to: OFR-01, STF-05, STF-08, STF-09
- Components:
  - [ ] StaffBar (title="Campaign")
  - [ ] FormSection (title="Template")
  - [ ] Chip
  - [ ] FormSection (title="Text")
  - [ ] TextField (label="Title", value="Halloween glow")
  - [ ] TextField (label="Eyebrow", value="Limited time")
  - [ ] SimpleTextEditor (label="Body", value="Treat your skin before the holidays: 20% off facials until 1 November.")
  - [ ] FormSection (title="Discount")
  - [ ] SegmentedControl (label="Discount type", value="Percent")
  - [ ] TextField (label="Value", value="20")
  - [ ] TextField (label="Promo code", value="HALLO26")
  - [ ] FormSection (title="Dates")
  - [ ] DateTimeRange
  - [ ] FormSection (title="Eligible items")
  - [ ] FormSection (title="Audience and placement")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] OfferCard (eyebrow="Limited time", title="Halloween glow", ends-at="Ends 1 Nov", cta="See offer")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Campaigns
  - [ ] Halloween
  - [ ] Canada Day
  - [ ] Black Friday
  - [ ] Holidays
  - [ ] Own offer
  - [ ] Type
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### TAB-03 · TAB-03 Package edit (tablet)

- Board: `canvas/TAB-03.dc.html` (sha256 `f70389a865555321…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/packages/[id].tsx` · status: partial · Aside preview is a text PreviewCard, not PackageBalance (N-DS-6); no saving line (NG-ST-17).
- States: role: Owner/Editor
- Links to: STF-08, STF-09, STF-15, WAL-07
- Components:
  - [ ] StaffBar (title="Package")
  - [ ] FormSection (title="Treatment")
  - [ ] TextField (label="Treatment", value="SQT Bio-Microneedling")
  - [ ] TextField (label="Package name", value="SQT, 4 sessions")
  - [ ] FormSection (title="Sessions and price")
  - [ ] TextField (label="Sessions", value="4")
  - [ ] TextField (label="Price (CAD)", value="1,200")
  - [ ] TextField (label="Regular value", value="1,400")
  - [ ] TextField (label="Saving shown", value="$200 (14%)")
  - [ ] Badge (tone="sample")
  - [ ] FormSection (title="Validity and terms")
  - [ ] TextField (label="Valid for", value="12 months")
  - [ ] TextField (label="Transfer", value="Not transferable")
  - [ ] SimpleTextEditor (label="Terms", value="Sessions can’t be refunded once used. Unused packages can be refunded within 14 days.")
  - [ ] FormSection (title="Photo")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] PackageBalance (name="SQT, 4 sessions", status="active")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Packages
  - [ ] Sample
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### TAB-04 · TAB-04 Professional edit (tablet)

- Board: `canvas/TAB-04.dc.html` (sha256 `552f9cb47d237c53…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/professionals/[id].tsx` · status: partial · Aside has text preview instead of ImagePicker + "Photo consent on file"; photo chosen by chips in main (N-DS-6); services performed missing (NG-ST-24).
- States: role: Owner/Editor
- Links to: STF-08, STF-09, STF-21, TRT-06
- Components:
  - [ ] StaffBar (title="Professional")
  - [ ] FormSection (title="Profile")
  - [ ] TextField (label="Name", value="Maria")
  - [ ] TextField (label="Title", value="[Title to confirm]")
  - [ ] SimpleTextEditor (label="Short bio", value="[Bio from Maria, with her consent]")
  - [ ] FormSection (title="Services performed")
  - [ ] Chip
  - [ ] Chip (icon="plus")
  - [ ] FormSection (title="Visibility")
  - [ ] Switch (label="Show in the app")
  - [ ] PublishState
  - [ ] IconButton (icon="eye", label="Preview as a customer", variant="outline")
  - [ ] ImagePicker (alt="Maria smiling in the treatment room", label="Profile photo")
  - [ ] Switch (label="Photo consent on file")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Professionals
  - [ ] 12D HIFU
  - [ ] Secret RF Microneedling
  - [ ] Add
  - [ ] Save draft
  - [ ] Publish
  - [ ] Submit

### TAB-05 · TAB-05 Booking and payment rules (tablet)

- Board: `canvas/TAB-05.dc.html` (sha256 `6fa0ca74b4742a24…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/settings/rules.tsx` · status: partial · Aside "Summary" card instead of "What changes" + "Used by BKG, VIS, PAY" banner; sections not 2x2 FormSections of SettingRows (N-DS-9, NG-DS-18).
- States: role: Owner
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Rules")
  - [ ] Badge (tone="sample")
  - [ ] FormSection (title="Booking")
  - [ ] SettingRow (label="Booking mode", kind="value", value="Hand-off")
  - [ ] SettingRow (label="Free change window", kind="stepper")
  - [ ] SettingRow (label="Slot hold", kind="stepper")
  - [ ] SettingRow (label="Late cancel or no-show", kind="value", value="Keep as credit")
  - [ ] FormSection (title="Payment methods")
  - [ ] SettingRow (label="Card")
  - [ ] SettingRow (label="Apple Pay")
  - [ ] SettingRow (label="Google Pay")
  - [ ] SettingRow (label="Klarna")
  - [ ] SettingRow (label="Affirm")
  - [ ] FormSection (title="Deposit")
  - [ ] SettingRow (label="Deposit", kind="value", value="On")
  - [ ] SettingRow (label="Financing line")
  - [ ] FormSection (title="Approvals")
  - [ ] SettingRow (label="Second approver")
  - [ ] Banner (tone="info", title="Used by BKG, VIS, PAY")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] Sample values until the clinic confirms (A1–A8)
  - [ ] What changes
  - [ ] New bookings use these rules. Visits already booked keep the rules they were booked under.
  - [ ] Customers read these values on booking, visits and payment screens. Nothing is hard-coded.
  - [ ] Save rules

### TAB-06 · TAB-06 Push message (tablet)

- Board: `canvas/TAB-06.dc.html` (sha256 `042f8a9487512265…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/push.tsx` · status: partial · No audience SegmentedControl, no Save draft, preview not a notification mock (N-DS-10); When control missing (NG-ST-12).
- States: role: Owner
- Links to: STF-01
- Components:
  - [ ] StaffBar (title="Push message")
  - [ ] FormSection (title="Audience")
  - [ ] SegmentedControl (label="Audience", value="Everyone opted in")
  - [ ] FormSection (title="Message")
  - [ ] TextField (label="Text", value="Halloween glow: 20% off facials until 1 Nov. Tap to book.")
  - [ ] TextField (label="Opens", value="Offer: Halloween glow")
  - [ ] FormSection (title="When")
  - [ ] SegmentedControl (label="When", value="Schedule")
  - [ ] TextField (label="Send at", value="Tue 20 Oct, 10:00")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Staff home
  - [ ] 1,240 people · only those who turned on offers
  - [ ] Send
  - [ ] Preview
  - [ ] Nano Beauty · now
  - [ ] Halloween glow: 20% off facials until 1 Nov. Tap to book.
  - [ ] Save draft
  - [ ] Schedule

### TAB-07 · TAB-07 Import review (tablet)

- Board: `canvas/TAB-07.dc.html` (sha256 `c7754c6bcc4077b7…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/mobile/src/app/staff/import/review.tsx` · status: partial · Count tiles sit in the main column (design: StatTiles in the aside); rows are ListRows, not the 5-column table (N-DS-11).
- States: role: Owner/Editor
- Links to: STF-08, STF-09, STF-41
- Components:
  - [ ] StaffBar (title="Import review")
  - [ ] Chip
  - [ ] Badge (tone="primary")
  - [ ] Badge (tone="warning")
  - [ ] Badge (tone="danger")
  - [ ] StatTile (label="New", value="31")
  - [ ] StatTile (label="Changed", value="9")
  - [ ] StatTile (label="Duplicates", value="7")
  - [ ] Banner (tone="warning", title="Resolve duplicates first")
  - [ ] Button (variant="secondary")
  - [ ] Button
- Text (exact copy):
  - [ ] ‹ Columns
  - [ ] All 47
  - [ ] New 31
  - [ ] Changed 9
  - [ ] Duplicates 7
  - [ ] Service
  - [ ] Category
  - [ ] Price
  - [ ] Time
  - [ ] Status
  - [ ] Filler (lips, 1 ml)
  - [ ] Injectables
  - [ ] $450
  - [ ] 45 min
  - [ ] New
  - [ ] Fat dissolving
  - [ ] Consultation
  - [ ] 30 min
  - [ ] Liposonix
  - [ ] Body
  - [ ] 60 min
  - [ ] PRF
  - [ ] $400
  - [ ] Laser Hair Removal
  - [ ] Laser
  - [ ] $55 → $50 / area
  - [ ] 15 min
  - [ ] Changed
  - [ ] Photo Frax
  - [ ] $300
  - [ ] HydraFacial
  - [ ] Facials
  - [ ] $150
  - [ ] Duplicate
  - [ ] 7 duplicates need a choice: keep the live one, replace it, or import both.
  - [ ] Save draft
  - [ ] Publish 40
  - [ ] Submit


## Web pages

### WEB-01 · WEB-01 Gift claim (web)

- Board: `canvas/WEB-01.dc.html` (sha256 `3c2f842d4ccee6ef…`)
- Route: `https://app.nanobeautystar.com/gift/[code]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/web/routes.ts (/gift/:code) + apps/api/src/web/app-js.ts` · status: partial · Works; text wordmark instead of Logo, no 'sent to' on the code step, wrong-code copy differs, empty message card always shown.
- States: state: ready/code/error
- Links to: WEB-01, WEB-02
- Components:
  - [ ] Icon (name="lock")
  - [ ] Logo
  - [ ] GiftCard (status="sent")
  - [ ] TextField (label="Your mobile number", value="(604) 555-0188")
  - [ ] OTPInput (value="4821")
  - [ ] OTPInput (value="4829", error="That code doesn’t match. Try again or get a new code.")
  - [ ] Button
  - [ ] Button (variant="tertiary")
- Text (exact copy):
  - [ ] app.nanobeautystar.com/gift
  - [ ] Sara, you have a gift
  - [ ] “Happy birthday! Treat yourself to something lovely.”
  - [ ] From Leila
  - [ ] Send me a code
  - [ ] Claim gift card
  - [ ] Just keep the code

### WEB-02 · WEB-02 Gift claimed (web)

- Board: `canvas/WEB-02.dc.html` (sha256 `c72ee873374be337…`)
- Route: `https://app.nanobeautystar.com/gift/[code]` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/web/routes.ts (#claimed)` · status: partial · Title and reference are right; no success status icon; store links are plain links and hidden until a store URL is set.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="lock")
  - [ ] Logo
  - [ ] AsyncStatus (title="Gift card claimed")
  - [ ] Button (variant="secondary", icon="apple-logo")
  - [ ] Button (variant="secondary", icon="google-logo")
- Text (exact copy):
  - [ ] app.nanobeautystar.com/gift
  - [ ] $100 is ready to use at Nano Beauty. Show your code at the desk or sign in to the app with (604) 555-0188.
  - [ ] Book and track it in the app
  - [ ] Get the app for iPhone
  - [ ] Get the app for Android
  - [ ] 555 6th St #130, New Westminster, BC

### WEB-03 · WEB-03 Delete account (web)

- Board: `canvas/WEB-03.dc.html` (sha256 `4b049bbaf86c9302…`)
- Route: `https://app.nanobeautystar.com/delete` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/web/routes.ts (/delete)` · status: partial · The delete/keep summary isn't the two-row ListGroup from the board; field label differs; no 'sent to'.
- States: state: phone/code/error
- Links to: WEB-03, WEB-04
- Components:
  - [ ] Icon (name="lock")
  - [ ] Logo
  - [ ] ListGroup
  - [ ] ListRow (icon="trash", title="What we delete", subtitle="Your profile, sign-in, saved details and messages")
  - [ ] ListRow (icon="receipt", title="What we must keep", subtitle="Receipts and treatment records, as the law requires")
  - [ ] TextField (label="Mobile number on your account", value="(604) 555-0123")
  - [ ] OTPInput (value="3907")
  - [ ] OTPInput (value="3901", error="That code doesn’t match. Try again or get a new code.")
  - [ ] Button
  - [ ] Button (variant="destructive")
- Text (exact copy):
  - [ ] app.nanobeautystar.com/delete
  - [ ] Delete your account
  - [ ] Use this page if you can’t open the app. We’ll confirm it’s you with a code by text.
  - [ ] Send me a code
  - [ ] Request deletion

### WEB-04 · WEB-04 Deletion requested (web)

- Board: `canvas/WEB-04.dc.html` (sha256 `de530dbb02a58f51…`)
- Route: `https://app.nanobeautystar.com/delete` · Mode: both · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/web/routes.ts (#done)` · status: partial · The timeline steps' copy, 'when' labels and the 'Kept by law' step differ; no Sample badge or policy sentence.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="lock")
  - [ ] Logo
  - [ ] AsyncStatus (title="Deletion requested")
  - [ ] CareTimeline
  - [ ] Badge (tone="sample")
- Text (exact copy):
  - [ ] app.nanobeautystar.com/delete
  - [ ] We’ve received your request and sent a confirmation by text.
  - [ ] Sample
  - [ ] Changed your mind? Sign in within 30 days to cancel the request. The clinic confirms this period in its privacy policy.


## Notification templates

### NTF-01 · NTF-01 Booking confirmed

- Board: `canvas/NTF-01.dc.html` (sha256 `dd436017a20517d4…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:106 + apps/api/src/visits/routes.ts:188` · status: partial · Title is right; body has no professional; no SMS or email copy, subject or CTA.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="chat-circle")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] You’re booked
  - [ ] You’re booked: 12D HIFU, Thu 16 Oct at 2:30 pm with Naz. See details and prep in the app.
  - [ ] Text message
  - [ ] Nano Beauty · [clinic number]
  - [ ] Nano Beauty: you’re booked for 12D HIFU, Thu 16 Oct, 2:30 pm with Naz. Details and prep: [short link]
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] You’re booked: 12D HIFU on Thu 16 Oct
  - [ ] View your visit
  - [ ] NTF-01 · template
  - [ ] Booking confirmed
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] Text
  - [ ] When
  - [ ] Booking confirmed (in-app) or seen in Fresha sync (hand-off)
  - [ ] Opens
  - [ ] nanobeauty://visits/NB-20418 → VIS-02
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-02 · NTF-02 Reminder

- Board: `canvas/NTF-02.dc.html` (sha256 `a6340160c8490070…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:112 + dispatch.ts:150` · status: partial · Title 'Visit reminder' (board 'Tomorrow at 2:30 pm'); free-change deadline missing.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="chat-circle")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Tomorrow at 2:30 pm
  - [ ] Reminder: 12D HIFU tomorrow at 2:30 pm. Free changes end today at 2:30 pm.
  - [ ] Text message
  - [ ] Nano Beauty · [clinic number]
  - [ ] Nano Beauty: reminder, 12D HIFU tomorrow at 2:30 pm. Free changes until today 2:30 pm: [short link]
  - [ ] NTF-02 · template
  - [ ] Reminder
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] Text
  - [ ] When
  - [ ] 48 hours and 3 hours before the visit
  - [ ] Opens
  - [ ] nanobeauty://visits/NB-20418 → VIS-02
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-03 · NTF-03 Visit changed

- Board: `canvas/NTF-03.dc.html` (sha256 `3aba339b577c5d9d…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:21,118` · status: partial · visit_changed lacks the deposit sentence; the approved variant uses different title and body.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="chat-circle")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Your visit moved
  - [ ] Your visit moved to Tue 20 Oct at 10:00 am. Your deposit carries over.
  - [ ] Text message
  - [ ] Nano Beauty · [clinic number]
  - [ ] Nano Beauty: your visit moved to Tue 20 Oct, 10:00 am. Your deposit carries over. [short link]
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] Your visit moved to Tue 20 Oct
  - [ ] View your visit
  - [ ] NTF-03 · template
  - [ ] Visit changed
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] Text
  - [ ] When
  - [ ] Clinic or customer moves a visit; change request approved (STF-24)
  - [ ] Opens
  - [ ] nanobeauty://visits/NB-20418 → VIS-02
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-04 · NTF-04 Cancelled, refund or credit

- Board: `canvas/NTF-04.dc.html` (sha256 `861a338b662964ce…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:124` · status: partial · Body doesn't say what happened to the deposit; CTA 'See what happens next' (board 'See your credit').
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="chat-circle")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Visit cancelled
  - [ ] Your 12D HIFU visit is cancelled. Your $50 deposit is now clinic credit.
  - [ ] Text message
  - [ ] Nano Beauty · [clinic number]
  - [ ] Nano Beauty: your 12D HIFU visit is cancelled. Your $50 deposit is now clinic credit. [short link]
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] Your visit is cancelled
  - [ ] See your credit
  - [ ] NTF-04 · template
  - [ ] Cancelled, refund or credit
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] Text
  - [ ] When
  - [ ] Visit cancelled by customer or clinic
  - [ ] Opens
  - [ ] nanobeauty://visits/NB-20418 → VIS-05
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-05 · NTF-05 Payment receipt

- Board: `canvas/NTF-05.dc.html` (sha256 `d79a7c18fa60101f…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:39 + wallet/routes.ts:311` · status: implemented · Copy matches; no email subject.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Payment received
  - [ ] Receipt: $50.00 deposit for 12D HIFU. Reference PAY-88213.
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] Receipt PAY-88213: $50.00 deposit
  - [ ] View receipt
  - [ ] NTF-05 · template
  - [ ] Payment receipt
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] When
  - [ ] Payment succeeds (deposit, package, gift card)
  - [ ] Opens
  - [ ] nanobeauty://receipts/PAY-88213 → PAY-09
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-06 · NTF-06 Refund status

- Board: `canvas/NTF-06.dc.html` (sha256 `b93ea4ff2735e303…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:45 + wallet/routes.ts:432` · status: implemented · Matches; no email subject.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Refund on its way
  - [ ] Your $50 refund is on its way. It can take 5 to 10 business days to show.
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] Your $50 refund is on its way
  - [ ] See history
  - [ ] NTF-06 · template
  - [ ] Refund status
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] When
  - [ ] Refund issued or settled by the payment provider
  - [ ] Opens
  - [ ] nanobeauty://wallet/history → WAL-06
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-07 · NTF-07 Gift received

- Board: `canvas/NTF-07.dc.html` (sha256 `a23129be6ce522aa…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/wallet/routes.ts:454` · status: partial · Sends the recipient's name instead of the sender's and no amount; no copy is rendered; email is documented as deferred.
- States: none (plus theme light/dark)
- Links to: WEB-01
- Components:
  - [ ] Icon (name="chat-circle")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Text message
  - [ ] Nano Beauty · [clinic number]
  - [ ] Nano Beauty: Leila sent you a $100 gift card. Open it: [short link]
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] Leila sent you a Nano Beauty gift card
  - [ ] Leila sent you a $100 Nano Beauty gift card. Open it: app.nanobeautystar.com/gift/7K2Q
  - [ ] Open your gift
  - [ ] NTF-07 · template
  - [ ] Gift received
  - [ ] Sent to
  - [ ] Gift recipient (may not have the app)
  - [ ] Channels
  - [ ] Text
  - [ ] When
  - [ ] Gift card send time reached (scheduled or now)
  - [ ] Opens
  - [ ] https://app.nanobeautystar.com/gift/… → WEB-01 (or WAL-11 if the app is installed)
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-08 · NTF-08 Gift scheduled or sent (buyer)

- Board: `canvas/NTF-08.dc.html` (sha256 `d8f8d87e5267f541…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:54-71 + wallet/routes.ts:280,464` · status: implemented · Matches (WP-4 fixed); CTA 'See the gift' (board 'View gift').
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Gift scheduled
  - [ ] Your gift for Sara is scheduled for 24 Dec at 9:00 am. We’ll tell you when it’s delivered.
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] Your gift for Sara is scheduled
  - [ ] View gift
  - [ ] NTF-08 · template
  - [ ] Gift scheduled or sent (buyer)
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] When
  - [ ] Gift purchase confirmed; then when delivered
  - [ ] Opens
  - [ ] nanobeauty://wallet/gifts/gc_sent_sara → WAL-04
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-09 · NTF-09 Package session used

- Board: `canvas/NTF-09.dc.html` (sha256 `9161ccab2603cdbf…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:72 + wallet/routes.ts:947` · status: implemented · Body word order differs ('<label>: 1 session used today').
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] Session used
  - [ ] 1 SQT session used today. 1 of 4 left, valid until Mar 2027.
  - [ ] NTF-09 · template
  - [ ] Package session used
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] When
  - [ ] A session is redeemed at a visit or at the desk (STF-25)
  - [ ] Opens
  - [ ] nanobeauty://wallet/packages/pkg_sqt → WAL-03
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-10 · NTF-10 Support reply

- Board: `canvas/NTF-10.dc.html` (sha256 `986df5f4d3efd4a4…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:84 + staff/ops.ts:404-414` · status: partial · Push body carries the full reply instead of 'Tap to read'; the push opens the inbox list, not ACC-05.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Icon (name="chat-circle")
  - [ ] Icon (name="envelope")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · now
  - [ ] New reply from Nano Beauty
  - [ ] Nano Beauty replied to your question about laser. Tap to read.
  - [ ] Text message
  - [ ] Nano Beauty · [clinic number]
  - [ ] Nano Beauty: we replied to your question about laser. Read it: [short link]
  - [ ] Email
  - [ ] From Nano Beauty · Subject:
  - [ ] We replied to your question
  - [ ] Read the reply
  - [ ] NTF-10 · template
  - [ ] Support reply
  - [ ] Sent to
  - [ ] Customer
  - [ ] Channels
  - [ ] Push
  - [ ] Text
  - [ ] When
  - [ ] Staff replies in STF-30 (channel the customer chose)
  - [ ] Opens
  - [ ] nanobeauty://inbox/SUP-3321 → ACC-05
  - [ ] Consent
  - [ ] Transactional · no marketing consent needed
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-11 · NTF-11 Staff: request needs you

- Board: `canvas/NTF-11.dc.html` (sha256 `0fd7967bd46ddd4c…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:134 + visits/routes.ts:336` · status: implemented · 'Inside 48 hours.' is missing and a Reference is appended.
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · Staff · now
  - [ ] New request
  - [ ] New request: Jenna T. wants to move Thu 11:30. Inside 48 hours.
  - [ ] NTF-11 · template
  - [ ] Staff: request needs you
  - [ ] Sent to
  - [ ] Staff
  - [ ] Channels
  - [ ] Push
  - [ ] When
  - [ ] New customer request or message (STF-23, STF-29)
  - [ ] Opens
  - [ ] nanobeauty://staff/requests/REQ-118 → STF-24
  - [ ] Consent
  - [ ] Staff (work) · staff device only
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.

### NTF-12 · NTF-12 Staff: approval needed

- Board: `canvas/NTF-12.dc.html` (sha256 `9e5133a3f7dff454…`)
- Route: — · Mode: — · Roles: customer/guest
- Implemented by (audit 19 Oct): `apps/api/src/notifications/templates.ts:139 + staff/routes.ts:359, staff/entities.ts:484` · status: partial · Body doesn't say what changed; opens the approvals list, not the approval (STF-09).
- States: none (plus theme light/dark)
- Links to: —
- Components:
  - [ ] Icon (name="bell")
  - [ ] Badge (tone="primary")
- Text (exact copy):
  - [ ] Push · lock screen
  - [ ] Nano Beauty · Staff · now
  - [ ] Approval needed
  - [ ] Maria submitted a price change for 12D HIFU. Review before it goes live.
  - [ ] NTF-12 · template
  - [ ] Staff: approval needed
  - [ ] Sent to
  - [ ] Staff
  - [ ] Channels
  - [ ] Push
  - [ ] When
  - [ ] An Editor submits a change (only when a second approver is on, D35)
  - [ ] Opens
  - [ ] nanobeauty://staff/approvals/APR-77 → STF-09
  - [ ] Consent
  - [ ] Staff (work) · staff device only
  - [ ] Left: what the person sees on each channel. Names, times, amounts and links are variables; wording is sample until the clinic approves it.
