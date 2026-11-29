SWEET & SOUR WEBSITE – DEPLOYMENT & SETUP GUIDE
================================================

ZIP ke andar existing project update kiya gaya hai. Existing Firebase project/config, products, categories, admin functionality aur customer data structure ko replace nahi kiya gaya.

1) GOOGLE LOGIN ENABLE KARNA (ZAROORI)
--------------------------------------
1. https://console.firebase.google.com/ par jao.
2. Project `sweet-and-sour-aa364` open karo.
3. Build > Authentication > Sign-in method par jao.
4. Google provider ko Enable karo, support email select karo aur Save karo.
5. Authentication > Settings > Authorized domains mein ye domains add/verify karo:
   - aonesweetandsour.com
   - www.aonesweetandsour.com (sirf agar www version use karoge)
6. Google Cloud Console ke OAuth consent screen mein app details/support email complete honi chahiye.
7. Published HTTPS site par Login aur Signup ke Google buttons test karo.

Agar `unauthorized-domain` error aaye, Firebase Authorized domains check karo. Agar `operation-not-allowed` aaye, Google provider enable nahi hua hai.

2) WEBSITE HOSTING + HTTPS
--------------------------
Aapke repository mein CNAME `aonesweetandsour.com` hai aur GitHub Pages workflow bhi hai. Agar GitHub Pages use kar rahe ho:
1. Updated ZIP extract karke repository ke root mein files upload/replace karo.
2. GitHub > Settings > Pages mein correct deployment branch/workflow check karo.
3. Custom domain `aonesweetandsour.com` verify karo.
4. Enforce HTTPS available ho to enable karo. DNS propagation ke baad hi option active hota hai.
5. `https://aonesweetandsour.com` aur `https://www.aonesweetandsour.com` (agar configure hai) test karo.

Agar Firebase Hosting use kar rahe ho:
1. Firebase CLI install/login karo.
2. Project directory mein `firebase use sweet-and-sour-aa364` select karo.
3. Hosting domain/DNS verify karke `firebase deploy --only hosting` chalao.
4. Firebase Hosting custom domain ke liye managed SSL issue karta hai; DNS verification complete hone ka wait karo.

GitHub Pages aur Firebase Hosting dono ko ek saath same domain par configure mat karo. Ek primary hosting provider choose karo.

3) FIRESTORE RULES
------------------
Project root se Firebase CLI ke through:
`firebase deploy --only firestore:rules`

Admin user ke Firestore document `users/{uid}` mein role `admin` aur status `active` hona chahiye. Admin access ko client-side UI se nahi, deployed Firestore rules se secure rakho.

4) CATEGORY IMAGES
------------------
Admin panel > Categories > Add/Edit Category mein category image select karo. Image ImgBB par upload hogi aur uska URL Firestore category document ke `imageUrl` field mein save hoga. ImgBB upload API key/quota `firebase-config.js` mein configured hona chahiye. Image Categories page par hi dikhni chahiye; homepage ke category capsules icons hi use karenge.

5) GOOGLE SEARCH CONSOLE
------------------------
1. https://search.google.com/search-console/ open karo.
2. Domain property `aonesweetandsour.com` add karo.
3. Google ke diye DNS TXT verification record ko domain DNS mein add karo.
4. Verification ke baad Sitemaps section mein `https://aonesweetandsour.com/sitemap.xml` submit karo.
5. URL Inspection se homepage, categories, products, about aur contact pages inspect karo.

Google indexing ka time alag ho sakta hai; sitemap submit karne se indexing guaranteed nahi hoti.

6) LAUNCH SE PEHLE BUSINESS DETAILS VERIFY KARO
-----------------------------------------------
- Correct PIN code (source files mein confirmed nahi tha).
- Delivery areas, delivery charges, minimum order aur delivery timelines.
- Official customer-service email, agar use karte ho.
- Social profile URLs, agar official accounts hain.
- Exact Google Maps pin/address.
- FSSAI number intentionally add nahi kiya gaya, kyunki verified number source mein available nahi tha.

7) SOUND SETTING
----------------
Interface sound toggle website par bottom-left dikhega. Sound default OFF hai. Visitor khud ON karega; preference browser local storage mein save hoti hai. Browser ki first user interaction ke baad hi sound play ho sakta hai.

8) FINAL TEST CHECKLIST
-----------------------
- Mobile + desktop par homepage/search/category controls test karo.
- All button se saare products dikhne chahiye.
- Admin se category image upload karke Categories page check karo; homepage par category image nahi aani chahiye.
- Google login/signup dono test karo.
- Cart > Checkout > Order on WhatsApp flow test karo.
- Firestore order status update aur customer Orders page test karo.
- HTTPS, images, footer links aur policy pages test karo.
- Browser Console mein errors check karo.

NOTE: Product detail pages abhi `product.html?id=...` format use karte hain. Isliye sitemap mein product-specific har ID statically list nahi ki gayi; Google ko product pages ke internal links se discover karna hoga. Individual SEO-friendly product slugs ke liye app routing/data model ka alag migration chahiye.


---
# v6 अपग्रेड – हिंदी सेटअप गाइड

## 1. फ़ाइलें अपलोड करें
पूरा ZIP extract करके सभी फ़ाइलें अपनी hosting (GitHub Pages / Firebase Hosting) पर पुरानी फ़ाइलों की जगह डाल दें। Firebase project वही रहेगा – कुछ भी delete या reset नहीं होता।

## 2. Firestore Rules publish करें (ज़रूरी)
Firebase Console → Firestore Database → Rules → `firestore.rules` की पूरी सामग्री paste करके **Publish** दबाएँ। (या `firebase deploy --only firestore:rules`)
इसके बिना: Store Editor का Publish और Live Visitors काम नहीं करेंगे।

## 3. Admin में नया क्या है
- **Store Editor**: sections का क्रम (drag या ↑↓), चालू/बंद, heading, banner, product card, header, footer – सब बदलें। पहले *Save changes*, फिर *Publish changes* दबाएँ तभी वेबसाइट पर दिखेगा।
- **Appearance & Themes**: 4 थीम (Default नीली, Maroon-Gold, Green-Lemon, Clean White-Red)। Preview देखकर Publish करें। पिछली थीम वापस लाने के लिए *Restore previous theme*।
- **Dashboard**: live visitors, आज के orders/कमाई, best sellers, stock alerts।
- **Products** में Gujarati नाम, Best Seller / New Arrival / Featured, display order, badge।
- **Categories / Banners** में ↑ ↓ से क्रम बदलें; category की image यहीं से upload करें।

## 4. Login / Signup
- नया user (email नहीं मिला) → अपने आप signup पेज पर, email भरी हुई।
- अगर Firebase में "Email enumeration protection" चालू है (default) तो "Email or password incorrect" के साथ *Create an account* लिंक दिखेगा। अपने आप redirect चाहिए तो Firebase Console → Authentication → Settings → User actions में इसे बंद करें।

## 5. Apple Login
Apple Developer account (paid) चाहिए। `V6_UPGRADE_NOTES.md` में step-by-step दिया है: Services ID बनाएँ → Key (.p8) बनाएँ → Firebase → Authentication → Sign-in method → Apple में Services ID, Team ID, Key ID, private key भरें। तब तक Apple बटन साफ़ संदेश दिखाएगा कि setup बाकी है।

## 6. Footer
"Created by Farhan / Tap to Contact" दबाने पर WhatsApp (918849668317) खुलता है, message पहले से भरा होता है।

## 7. जाँच (deploy के बाद)
Admin से login → Store Editor खोलें → कोई बदलाव → Save → Publish → वेबसाइट refresh करके देखें। एक test order डालकर status बदलें और WhatsApp message जाँचें।
