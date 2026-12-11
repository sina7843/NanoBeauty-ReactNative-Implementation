# شروع پروژه Nano Beauty — React Native / iOS / Android

این بسته بر اساس `Template(6)`، Requirements v1.2 و developer handover v1.2.1 ساخته شده است. هدف آن پیاده‌سازی اپ واقعی React Native است که بتوان از همان codebase خروجی Android و iOS گرفت.

## خروجی‌های نهایی مورد انتظار

- Android: **APK** برای QA/نصب مستقیم و **AAB** برای Google Play.
- iOS: Development/TestFlight build و App Store build از طریق EAS.
- Customer app و Staff workspace داخل همان اپ، با permission server-side.
- Booking پیش‌فرض: hand-off کنترل‌شده به Fresha.
- In-app booking فقط در صورت انتخاب booking provider دارای API فعال می‌شود.

## نکته درباره فونت‌ها

فونت‌های برند (Fraunces و Sora) داخل ریپو هستند: شش فایل TTF با مجوز OFL در `apps/mobile/assets/fonts/` که مالک پروژه تحویل داده است. این فونت‌ها در همه‌ی buildها الزامی‌اند و هیچ fallback به فونت سیستم وجود ندارد (تصمیم D-QA-02). فونت دیگری دانلود یا جایگزین نکنید.

## ترتیب راه‌اندازی در Windows

1. `01-INSTALL-TOOLS.cmd`
2. `02-SETUP-PROJECT.cmd`
3. `03-CHECK-PACKAGE.cmd`
4. `04-COPY-NEXT-PROMPT.cmd`
5. `05-START-CLAUDE.cmd`
6. در زمان نیاز به env محلی: `06-CREATE-LOCAL-ENV.cmd`

قبل از NANO-00 داخل Claude Code این preflight را اجرا کنید:

```text
Read CLAUDE.md, IMPLEMENTATION_DECISIONS.md, Requirements.md, PROJECT_STATUS.md, prompts/QUICK_START.md, and the referenced Nano Beauty handover docs. Confirm that at least one Git commit exists. Do not implement yet. Report only hard blockers and must-fix-first defects for starting NANO-00.
```

## ترتیب ۱۲ پرامپت

`00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 11`

از `04-COPY-NEXT-PROMPT.cmd` بدون آرگومان استفاده کنید تا اولین مورد تیک‌نخورده کپی شود، یا دستی مثلاً:

```bat
04-COPY-NEXT-PROMPT.cmd 04
```

## نکته iOS روی Windows

خود Xcode روی Windows اجرا نمی‌شود. این پروژه باید بتواند iOS را با EAS cloud build بسازد؛ تست نهایی و submission iOS همچنان به Apple developer credentials و مراحل اپل نیاز دارد. NANO-11 release workflow را آماده می‌کند، اما credential واقعی داخل repo قرار نمی‌گیرد.

## پرداخت پیش از رزرو (NANO-16)

- در حالت hand-off و با روشن بودن `prepay.enabled`، مشتری اول بیعانه را داخل اپ می‌پردازد و فقط بعد از آن لینک Fresha نمایش داده می‌شود. این فقط یک UX gate است: Fresha API ندارد و لینک عمومی آن همچنان قابل رزرو است (D-QA-44).
- روش‌ها: کارت، Apple Pay، Google Pay، Klarna و Affirm از طریق Stripe (تا وقتی کلیدهای Stripe نباشد، dev provider)، Interac e-Transfer که کارکنان کلینیک دریافتش را تأیید می‌کنند، و اعتبار کلینیک وقتی که برابر یا بیشتر از بیعانه باشد.
- بیعانه‌ی پرداخت‌شده در Wallet مشتری می‌ماند؛ Front desk یا Owner آن را هنگام مراجعه اعمال می‌کند (۱۰ دقیقه امکان Undo) و هر دو می‌توانند آن را refund کنند (D-QA-53).
- پاسخ‌های کلینیک (۱۰ دسامبر) با migration `0021_clinic_prepay_values.sql` به‌صورت مقدار تنظیمات اعمال شده است: بیعانه ۲۵ دلار، همه‌ی روش‌ها، e-Transfer به ایمیل کلینیک با gate `none`، انقضا و یادآوری ۱ روزه، Klarna/Affirm از ۵۰۰ دلار، بازه‌ی تغییر رایگان ۲۴ ساعت و متن سیاست لغو کلینیک. تغییرات Owner بازنویسی نمی‌شود و `prepay.enabled` خاموش می‌ماند تا Owner آن را در STF-46 روشن کند (D-QA-54).
- `npm run mock:load` برای QA محلی همچنان مقادیر نمونه‌ی طراحی را می‌گذارد (۵۰ دلار، `payments@nanobeauty.ca`، gate `confirm`).
- گزارش QA: `qa/2026-12-10-prepay/QA-REPORT-NANO-16.md`. تست روی گوشی با مالک پروژه است: `qa/2026-12-10-prepay/OWNER-DEVICE-CHECKS.md`.
- آنچه کلینیک باید بدهد: کلیدهای Stripe و webhook، Apple merchant ID، دسترسی production برای Google Pay، فعال‌سازی Klarna/Affirm در Stripe کانادا، تنظیم سیاست بیعانه‌ی خود Fresha روی "No policy"، پاسخ‌های Form 1B و تأیید Autodeposit برای e-Transfer. پرداخت واقعی هنوز تست نشده است.
