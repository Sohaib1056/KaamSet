# Vendor Portal: Step by Step Test

Har step karein aur box tick karein: `- [ ]` ko `- [x]` kar dein. Koi cheez ghalat lage to screenshot aur step ka number Claude ko bhej dein.

## 0. Tayyari

- [ ] Terminal 1 mein API chalayein: `cd "D:\Market Place\api"` phir `npm run start:dev`
- [ ] Terminal 2 mein website chalayein: `cd "D:\Market Place\web"` phir `npm run dev`
- [ ] Browser mein kholein: http://localhost:3000
- [ ] Teen alag browser windows rakhein, taake teeno log ek saath sign in rahein:
  - **Window A (normal):** naya vendor, jo aap khud sign up karenge
  - **Window B (Incognito):** customer: `customer@example.com`
  - **Window C (doosra browser, masalan Edge):** admin: `admin@example.com`
  - Customer aur admin ka password `api/prisma/seed.ts` mein `SAMPLE_PASSWORD` par likha hai.
- [ ] Emails asli nahi jaatin. Har email (alerts, reset code, contact form) **Terminal 1 (API)** mein print hoti hai.

## 1. Sign up (Window A)

- [ ] "Join as a professional" ya Register par jayein, aur **Vendor** chunein
- [ ] Ghalat cheezein try karein: khaali naam, ghalat mobile (`123`), kamzor password. Har ek par error aana chahiye
- [ ] Sahi details se sign up karein (email `vendor1@example.com` jaisi rakhein)
- [ ] Vendor portal khulna chahiye, aur profile poora karne ka kaha jaye

## 2. Profile (Vendor → Profile)

- [ ] Profile poora karne se pehle **Services** mein service add karne ki koshish karein: "Fill in your profile first" aana chahiye
- [ ] **Individual** chunein: business wali fields nazar na aayein
- [ ] **Business** chunein: Business name, People in your team, Works from, Registered business nazar aayein
- [ ] Business chun kar team size khaali chhod kar Save karein: error aana chahiye
- [ ] Main service, experience, About (30 harf se kam likh kar error dekhein), WhatsApp number bharein
- [ ] **Areas:** list se ek area chunein, aur ek naya naam khud likh kar "Add" karein
- [ ] **Shop location:**
  - [ ] Box mein pata likhein: suggestions aayein aur map wahan chala jaye
  - [ ] Map par tap karein: pin lage, aur box mein khud pata likh jaye
  - [ ] Pin ghaseet kar dekhein
  - [ ] "My location" dabayein: "Finding you…", hara daira, aur paigham aaye (laptop par location door bhi ho sakti hai)
- [ ] **Working days**, From / To ka waqt chunein
- [ ] **Each visit takes:** 1, 2, 3 aur 4 ghante badal kar dekhein ke slots badalte hain (jaise "9:00 AM to 12:00 PM")
- [ ] Visit times chunein, aur profile photo upload karein
- [ ] Save karein, phir page reload karein: sab kuch wahi rehna chahiye

## 3. Services (Vendor → Services)

- [ ] "Add Service" se ek service banayein: photo, title, details, price level
- [ ] Status **Under review** ho
- [ ] Doosri service add karein: "The free Basic plan has 1 service…" aana chahiye, aur upar upgrade ka paigham dikhe

## 4. Admin service approve kare (Window C)

- [ ] Admin → **Services** mein nayi service dikhe → Approve karein
- [ ] Window A mein service **Live** ho jaye
- [ ] Public profile kholein (`/vendors/<aapka-slug>`):
  - [ ] Naam ke saath "Business" ya "Individual" ka nishan dikhe
  - [ ] "About the Business" (team, works from, registration) dikhe, agar Business hai
  - [ ] "Where to Find Us" map aur Get Directions dikhe
- [ ] Search page (`/vendors`) par aapka card nazar aaye, aur "Show Map" par pin dikhe

## 5. Chat ke qaide (Window B → Window A)

- [ ] Customer aapke profile se message bhejne ki koshish kare. Basic vendor se sirf woh chat kar sakta hai jis ne booking ya quote maanga ho, is liye pehle booking ya quote karein
- [ ] Booking accept hone se **pehle** chat mein phone number likhein (`0300 1234567`): rok diya jana chahiye

## 6. Booking (Window B, phir Window A)

- [ ] Customer aapki service par **Book** kare
- [ ] Booking page par "Each visit is X hours" wahi ho jo aap ne chuna
- [ ] Sirf aapke chune hue din aur slots dikhen
- [ ] Request bhejein
- [ ] **Vendor → Requests:** request dikhe. Phone, pata aur map chhupe hon ("show after you accept"). Monthly count **1 / 3** ho
- [ ] Bell mein notice aaye, aur Terminal 1 mein email print ho
- [ ] **Accept** karein: customer ka pata, phone, map aur Get Directions dikhe
- [ ] Ab chat mein phone number bhej sakein
- [ ] Visit shuru karein, phir mukammal karein (Start / Complete)
- [ ] **Earnings:** cash ka record darj karein

## 7. Doosri booking: decline aur cancel

- [ ] Customer doosri booking kare → vendor **Decline** kare, wajah likh kar
- [ ] Customer teesri booking kare → customer khud cancel kare (kaam shuru hone se pehle)
- [ ] Chauthi booking try karein: Basic par mahine ki 3 requests poori ho chuki hain, to "fully booked" aana chahiye

## 8. Quotes (Vendor → Quotes)

- [ ] Customer quote maange → vendor jawab de → customer ko dikhe

## 9. Paid plan (Window C, phir Window A)

- [ ] **Vendor → Plan:** Verified ki request bhejein
- [ ] Admin → **Plans:** request dikhe → Verified on karein
- [ ] Ab check karein:
  - [ ] **Services:** 10 tak add ho sakein
  - [ ] **Portfolio:** photos add aur delete ho sakein (Basic par band tha)
  - [ ] **Jobs (Customer Needs):** khul jaye. Customer "Post your need" kare → yahan qareeb wali need upar ho, "X km away" ke saath → offer bhejein
  - [ ] **Verification:** documents upload karein → admin → Verification mein dikhen → approve karein → profile par trust badge aaye
  - [ ] **Boost a service:** request bhejein → admin on kare
- [ ] Admin Featured lagaye: services unlimited ho jaayein

## 10. Reviews

- [ ] Mukammal booking par customer review de
- [ ] **Vendor → Reviews:** review dikhe → jawab (reply) dein → public profile par dikhe
- [ ] Review report karein → admin → Reviews mein dikhe

## 11. Dashboard aur Analytics

- [ ] **Dashboard:** live services, requests aur kamai ke numbers sahi hon
- [ ] **Analytics:** profile views, bookings ke numbers aayein (customer ne profile dekha tha)

## 12. Settings (Vendor → Settings)

- [ ] "Taking new work" band karein, "Turn back on: Tomorrow" chunein → Save → reload karein, wahi rehna chahiye, aur "Turns back on by itself on …" likha ho
- [ ] Public profile par "Busy" ho, aur customer booking na kar sake
- [ ] Wapas on karein → Save
- [ ] Email alerts band karein (masalan New messages) → Save → customer message bheje → Terminal 1 mein email **na** aaye
- [ ] Password badlein: ghalat purana password par error aaye → sahi se badlein → sign out → naye password se sign in
- [ ] Forgot password: code Terminal 1 mein aaye → naya password set ho

## 13. Mobile

- [ ] Phone par kholein (ya browser ko patla karein): menu, neeche ki bar, forms aur map sab theek dikhen
- [ ] Phone par "My location" try karein (GPS on karke): location qareeb aaye

## 14. Aakhir mein

- [ ] Sign out karein → portal ka koi page khulne par sign in maanga jaye
- [ ] Admin vendor ko suspend kare → vendor sign in na kar sake → wapas activate karein
