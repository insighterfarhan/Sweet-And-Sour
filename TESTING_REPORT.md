# Testing report – v6

Method: headless Chromium (Playwright) loading the real project files from a local server. The sandbox had **no internet**, so the Firebase CDN responses were replaced by an in-memory Firebase used only by the test harness (`tests/`). The shipped site code still imports the real `https://www.gstatic.com/firebasejs/12.18.0/...` modules, ImgBB, Google Fonts and Font Awesome – none of that was altered or stubbed in the deliverable.
Result of the automated run: **84 checks passed, 0 failed**, no JavaScript errors on any page.

## Verified in the browser (against mock Firebase data)
Homepage load · default theme leaves the current design unchanged · themes A/B/C apply (nav + Add buttons correct colours) and switch back without reload · ALL category first/selected with logo · category filtering · all products shown, Load More removed · Best Sellers / New Arrivals / Offers / Reviews sections · Gujarati name · out-of-stock button · search icon opens/closes, live suggestions still work · hero fade (one active slide, auto-advance, per-banner text position, bottom-left default) · sound API safe before/after user gesture · footer creator WhatsApp link + prefilled message · presence heartbeat written with no personal data · Add-to-cart → quantity modal → cart storage · mobile: no horizontal overflow, 2 columns · login/signup pages (Google, Apple, OR, forgot password) · privacy checkbox still required · `auth/user-not-found` → signup with email preserved + welcome banner · `auth/invalid-credential` and network messages · Apple not configured → clear setup message · admin dashboard (stats, revenue computed from real orders, live visitors panel, no emails shown) · Store Editor (sections list, live preview, reorder, heading, unsaved indicator, theme switch, Save → draft only, Publish → live doc, public site picks up published theme/order/heading) · Appearance (4 themes, restore previous theme) · product form new fields saved while packSizes/inStock preserved · category ↑↓ reorder · banner ★ First · banner form controls · 15 other customer pages load without JS errors.

## NOT verified (needs your real environment)
- **Firestore security rules** were not executed (no emulator available). They are small additions; please test after publishing: admin can Publish in Store Editor, a normal user cannot write `siteSettings`, visitors' heartbeat works.
- Real Firebase Auth: Google login, email signup, Apple login (needs your Apple credentials), email-enumeration behaviour.
- ImgBB uploads (category/banner/product images) – code path unchanged, but not run offline.
- Real WhatsApp opening, order creation/status update flow against real Firestore (existing code unchanged; not re-run end-to-end).
- Audible playback: logic (single queue, no cancel, no overlap) is implemented but audio output cannot be heard in a headless test – please listen on a phone.
- Real-device performance with a large catalogue (cards render in chunks with lazy images and `content-visibility`).
- Visual fine-tuning of every page in all four themes; I checked the homepage, login and admin layout screenshots only.
