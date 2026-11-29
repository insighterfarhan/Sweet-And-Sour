# Sweet & Sour – v6 upgrade notes

## What changed (all backward compatible)
New files: `storefront-config.js`, `storefront.css`, `theme-boot.js`, `home-ui.js`, `presence.js`, `admin-extensions.js`, `auth-apple.js`, `auth.css`.
Rewritten: `sound-effects.js`. Edited: `index.html`, `admin.html`, `login.html`, `signup.html`, `site-footer.js`, `firestore.rules`, and one `<script>` line added to the other customer pages (theme + presence).
Untouched: Firebase project/config, ImgBB upload code, cart, checkout, orders, order-status + WhatsApp flow, wishlist, coupons, CSV export, account pages, policies, all URLs.

## Firebase configuration changes REQUIRED
1. **Publish `firestore.rules`** (`firebase deploy --only firestore:rules`). Two new blocks were added; all existing rules are unchanged:
   - `siteSettings/{storefront|storefrontDraft}` – `storefront` public read, everything else admin-only; admin-only write.
   - `presence/{sessionId}` – anyone may write only an anonymous heartbeat doc (fields `lastSeen, startedAt, page, device, signedIn`, validated); only admins can read.
2. Nothing to change in `storage.rules`.
3. No new indexes. (Presence uses a single-field range query.)
4. New optional fields (created only when you save): products `nameGu, subcategory, weight, badgeText, bestSeller, newArrival, featured, displayOrder`; categories `hideOnHome`; banners `textPos, textAlign, titleSize, textColor, fit, position`. Old documents without them work exactly as before.
5. Authentication → Settings → Authorized domains: keep your domains listed.

## New-user redirect (login → signup) – important detail
Firebase projects have **Email enumeration protection** ON by default; then Firebase returns `auth/invalid-credential` for both "unknown email" and "wrong password", so the app cannot know the user is new. The code handles both cases:
- `auth/user-not-found` → automatic redirect to `signup.html?new=1&email=…` (email preserved, welcome banner).
- `auth/invalid-credential` → "Email or password is incorrect" plus a "Create an account" link carrying the email.
To get the automatic redirect for every unknown email, turn enumeration protection OFF (Firebase Console → Authentication → Settings → User actions). This is a security trade-off; leaving it ON is safe and still works via the hint link.

## Apple sign-in setup (code is complete; needs your Apple credentials)
Requires an Apple Developer account (paid). Steps:
1. Apple Developer → Identifiers: create an **App ID** with "Sign in with Apple"; create a **Services ID** (this is the client ID) with "Sign in with Apple" enabled; add your domain and the return URL `https://sweet-and-sour-aa364.firebaseapp.com/__/auth/handler`.
2. Create a **Key** with "Sign in with Apple", download the `.p8`, note Key ID and Team ID.
3. Firebase Console → Authentication → Sign-in method → **Apple** → enable; enter Services ID, Team ID, Key ID and the private key. Save.
4. Until this is done the Apple button shows: "Apple sign-in is not set up yet…" (it is never faked).

## External credentials / services used
- Firebase (existing), ImgBB API key in `firebase-config.js` (existing), Google Fonts + Font Awesome CDN (existing + Playfair/Noto Sans Gujarati), wsrv.nl image proxy (existing), Apple Developer account (new, optional).

## Admin guide (short)
- **Store Editor** (admin → Store Editor): live preview (desktop/mobile), drag-and-drop or ↑↓ section order, show/hide, headings, product count, background, spacing, product picker; banner height/fit/speed/text; product-card size, radius, colors, columns; header height; footer tagline; typography; buttons. **Save changes** → stored as draft. **Publish changes** → live. **Reset to default**. Leaving with unsaved changes asks for confirmation.
- **Appearance & Themes**: Default (current blue), A Maroon & Gold, B Green & Lemon, C Clean White with Red; Preview opens the real homepage; custom colors; **Restore previous theme**.
- Banners / Categories lists now have ↑ ↓ reorder and "★ First" (banners). Banner form has text position/alignment/size/color, image fit and position.
- Products: Gujarati name, subcategory, weight, custom badge, display order, Best Seller / New Arrival / Featured. Existing pack sizes, stock, SKU, pricing untouched.
- Homepage sections Best Sellers / New Arrivals / Featured are filled from the product flags (or from products you pick in the editor); empty sections are hidden automatically. Special Discounts = products whose original price is above the selling price.
- Dashboard: live visitors (active now = heartbeat within 2 min, last 5 min), orders by status, today's/total revenue, 7-day sales, best sellers, inventory alerts, recent orders and registrations (no emails/phones shown).

## Known limits (honest list)
- Card **size/shape/layout** options apply to homepage product grids; other pages receive the theme colors, radius and border.
- Footer tagline/background changes appear on the next page load (read from the cached published config).
- Sound uses the browser speech engine for spoken messages (as before); voices differ per device.
- "Out of stock" tracking is the existing `inStock` flag; there is no numeric stock counter in the existing database, so none was invented.
