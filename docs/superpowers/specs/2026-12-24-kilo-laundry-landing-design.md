# Kilo Laundry landing page: design

Status: draft, waiting for the team's approval.
"Decided" marks what the team chose. "Call" marks a choice made by the designer that the team can change.

## 1. Why

Kilo Laundry is a small laundry (UMKM) in Denpasar, Bali, with two shops. Today people find it through Google Maps and Instagram. The page should make a visitor remember the shop and send a WhatsApp message.

It is also an entry for VibeIT 2026 (Landing Page Vibe Coding, Informatika UII). Hand-in closes 31 December 2026, 23.00 WIB.

| Judges look at | Share | What answers it here |
|---|---|---|
| Functionality: features, navigation, interaction | 25% | price counter, shop status, nearest shop, WhatsApp order, menu |
| Creativity and added value | 25% | one sea trip in 3D; the washing machine is the price counter |
| Use of AI in the process | 20% | process log in the repo (section 11) |
| UI/UX, consistency, responsiveness | 15% | one 3D style, phone first |
| Theme fit and clear purpose | 15% | a real UMKM, one clear action |

## 2. Goals, non-goals, anti-goals

Goals
1. In 5 seconds a visitor knows: laundry by the kilo, Denpasar, two shops, message on WhatsApp.
2. A visitor can get a price estimate and send a ready-written WhatsApp order in under 30 seconds.
3. Every feature works on a mid-range Android phone, with and without 3D.

Non-goals: login, online payment, order tracking, admin panel, a server or database, an English version (add only if everything else is finished).

Anti-goals: beautiful but slow; any unconfirmed fact shown as true; looking like a standard AI template (section 9).

## 3. Approaches

- **One sea trip (decided).** The whole page is one 3D world and scrolling moves the camera through it. Most memorable. Costs more work.
- 3D hero, normal page below. Safer and faster, but forgettable after the first screen.
- Separate 3D scene per section. Many ideas, but heavy on phones and it breaks the story.

Look: **B, glossy toy with the blue sea (decided).** Source: `mockups/hero-looks/look-b2.js` and `kit.js`. These are throwaway mockups: take over the look, models, colors and wave function, but write clean modules for the site.

## 4. The trip, scene by scene

All text below is real HTML on top of the 3D canvas, never drawn inside it. Page language is Indonesian (call). Final wording is the builder's, in short friendly Indonesian.

0. **Loading.** A washing machine door fills with water as files load.
1. **Hero.** Look B: machine, shirt and basket float on the waving sea. The logo of the shop, small and without its letters, stands top left with the name beside it as text, both equally high, so that the view stays free, buttons "Pesan lewat WhatsApp" and "Hitung harga". Touching the sea sends rings across the water. The logo bobs a little, as if it floats.
2. **Dive.** The machine leans back a little first, the door opens, the camera goes through it and water fills the screen.
3. **Inside the drum.** Message: "Satu mesin, satu customer." One customer's clothes tumble as the visitor scrolls, never mixed with others.
4. **Price counter.** The camera faces the machine panel. See 5.1. This is the heart of the page.
5. **Under water, services.** Services drift past on cloth care labels, one at a time. Only services the shop confirms. **If nothing is confirmed by the freeze date**, the scene becomes "Cara pesan" with three labels: pilih kilo, kirim WhatsApp, bawa ke cabang. It never says how clothes are dried or ironed (call).
6. **Up to the sunset, two shops.** The sky turns from morning to a Bali sunset with Mount Agung far away (this is where Bali enters; the hero stays as chosen). Two buoys carry the two shops. See 5.2.
7. **End.** The clean shirt gets a "BERSIH" stamp. Google rating with date and link, WhatsApp button, Instagram, credits, privacy note.

**How the page moves (user, 24 December, from a screen recording that looked laggy).** Cause: one click of the wheel moved the text 100 px in a single frame while the 3D followed softly, so words and sea never moved together.

- Free glide: wheel and scroll keys go through one soft spring (`src/trip/glide.ts`), so page and 3D glide together. Fingers and the scroll bar stay with the browser. It also works when the system asks for less motion, because there it replaces jumps of 100 px.
- Words stand still on the screen. Each group fades in when the camera has arrived and out before it leaves (`src/trip/spots.ts`). Nothing is cut by the screen edge any more. The three steps of "Cara pesan" take turns on one piece of glass.
- The Tab key goes to the scene of the button it reaches.

A fixed menu always offers: Harga, Layanan, Cabang, and the WhatsApp button. Menu links move straight to a scene without playing the whole trip.

## 5. Features

### 5.1 Price counter on the machine
- Turn the 3D knob, or use the slider or the minus and plus buttons under it. All control the same number.
- 1 to 30 kg in steps of 0.5. The field accepts "5,5", "5.5" and "5,5 kg".
- The machine display shows the kilos, and the price counts up to its new value.
- Choose the service when more than one is confirmed. Choose the shop, or keep the suggested one.
- **Which shop gets the message (call).** Every general WhatsApp button (hero, menu, ending) opens a small picker with both shops and their open or closed status. One is marked as suggested: the nearest if the visitor shared location, else the one that is open, else the first listed. Nothing is sent to a shop the visitor did not see and tap. Buttons on a shop's own buoy go straight to that shop.
- "Pesan lewat WhatsApp" opens WhatsApp with a written message: shop, service, kilos, estimate. The visitor sends it.
- Always shown: "Perkiraan. Berat dan harga pasti dihitung di toko."
- **Until prices are confirmed** the counter shows kilos only, the text "Harga dikonfirmasi lewat WhatsApp", and the message asks for the price. Prices live in one data file, so adding them is a one-place change.
- **Price shape (call).** The file holds a list of services. Each has a name, a price per kilo, an optional minimum weight, an optional rounding step (for example up to the next full kilo), an optional finish time, and optional different values per shop. The counter starts at the minimum weight if there is one, and says so.

### 5.2 Two shops

| | Kilolaundry | Kilo Laundry 2 |
|---|---|---|
| Address | Jl. Pulau Adi No.23, Dauh Puri Kauh, Denpasar Barat, 80113 | Jl. Tukad Pancoran II Gang Lestari 2x No.40, Dauh Puri Klod, Denpasar Barat, 80225 |
| Hours (WITA) | 08.00-20.00 every day | Sunday to Friday 08.30-19.00, Saturday 09.00-19.00 |
| WhatsApp | 0819-3499-2684 | 0878-6021-3682 |
| Coordinates | -8.6817004, 115.2042233 | -8.6896746, 115.229045 |
| Google rating, 24 Dec 2026 | 4.5 from 33 reviews | 5.0 from 18 reviews |
| Google Maps listing | https://www.google.com/maps?cid=16426170495293146684 | https://www.google.com/maps?cid=6739810603351531420 |

- Status: "Buka sekarang, tutup 20.00" or "Tutup, buka besok 08.00", always counted in Bali time (Asia/Makassar) wherever the visitor is. Small note that holidays can differ.
- "Cari yang terdekat" asks for location only after a tap. The distance is worked out on the phone and nothing is sent anywhere. Shown as a straight-line distance. If refused, both shops stay visible and nothing breaks.
- Each shop: "Buka di Google Maps" and its own WhatsApp button. No embedded map.
- Source: public Google Maps listings, 24 December 2026. The team asks the shop to confirm. With no answer they still ship, because they are what the shop itself lists publicly, with the note "Sumber: Google Maps, 24 Desember 2026" (call).
- Instagram: https://www.instagram.com/kilolaundrydenpasar/

### 5.3 Phone version of the 3D
The mockup is heavy: it draws the scene twice a frame, with a large shadow map, 4x smoothing and a blur chain. So a cheaper phone level is built from day one, not at the end (call): scene drawn once, small shadow map or painted shadows, no blur chain, fewer foam balls and bubbles, simpler sea mesh. Colors, shapes and motion stay the same. The page starts on this level on phones, and moves up only if there is speed to spare. If even this is too slow, it stays 3D and gets softer.

### 5.4 Only 3D (user, 24 December)
- "The landing page MUST only have 3D view." The light version, its links and its still pictures are gone. This replaces the earlier plan.
- Everybody gets 3D, also with "reduce motion" (softer motion) and data saver.
- Too slow: simpler shapes, then a softer picture, never a still one.
- The world stops (graphics chip taken away, error at the start): the loading door shows, and the world is built again at the same place, first the same, then lighter. After four stops in a minute, or without WebGL2: one glass card with both shops, opening times, WhatsApp and a button to load again (call).
- A file does not arrive: the button "Coba muat ulang" on the loading door.

## 6. Ideas taken from the reels

| Reel | Taken | Left out |
|---|---|---|
| 10 website effects | pond ripple (hero), pour (water fills the dive), sunset on scroll (scene 6) | glass shatter, silk, flashlight, photo trail, book flip, eyes in text, liquid glass: do not fit a laundry or look common |
| 20 motion effects | zoom through (dive), count-up (price), pop-in with overshoot (foam, labels), light sweep and stamp (scene 7) | glitch, burst, typewriter and the rest: too many effects fight each other |
| 3 font sites | Death of Typography, as already chosen | the other two stay as backup |
| 30 signs of a vibecoded site | used as the checklist in section 9 | |
| 20 motion and UX rules | squash and stretch, wind-up before the dive, small parts settle late, curves not straight lines; big touch areas, few choices, phone numbers in groups, answer within 400 ms, interface motion under 300 ms | |

## 7. Type and color

- Headlines: DT Getai Grotesk Display. From Death of Typography, SIL Open Font License, credited in the footer and README. Text: an open-licensed font, still to choose. Correction: DT Strait Sans was named here first, but it has a commercial license, so it is not used. Files are kept in the repo, not linked from their site.
- Getai is only for the name, the titles of scenes and shops, and the big kilos (user, 24 December). Buttons, menu, prices and small titles are thin, in the font of the device.
- Clear glass (user, 24 December: "I consider Glass UI more than bold UI"): white at 62 to 36 %, blur 20 px, a hairline, a soft shadow, dark words. In deep water the glass is blue and thin and the words are light. The menu is one pill of the same glass. One yellow button is the next step, all others are glass.
- Liquid glass (user, 24 December, with a picture): the 3D canvas bends and blurs what lies behind menu, buttons and cards; CSS draws tint, bright rim and shadow. Menu and buttons bend strongly, cards have the same rim and a calmer middle. Words follow the scene: dark on sky and sea, white under water. The menu has drawn icons and a dark pill that slides to the open part.
- Water under the hand (user, 24 December, with two recordings): every click makes a ring that runs to its end, however many clicks follow (`src/world/touch.ts`, drawn into one texture by `src/world/rings.ts`). The mouse makes no rings, only one soft hollow that glides after it. The sea runs at 0.55 of its first speed, at 0.22 when the system asks for calm; rings keep their own time. On screens above 86 Hz that keep missing beats every second beat is drawn (`src/lib/pace.ts`), so pictures come evenly; every beat is tried again after 6 s, then more and more rarely. Ring and hollow sit where the line of sight meets the waves (`seaUnder` in `src/world/sea.ts`).
- Sound (user, 24 December): on from the first visit, which in most browsers means from the first tap, click or key. Sea at a third of its first loudness. Five water drops for buttons, made with ElevenLabs, free plan: non-commercial, with credit.
- Water words (user, 24 December, after a recording of a site of the year): the name with its logo and the titles that stand on the sea are drawn in the canvas. The mouse, a tap or a swipe stirs them: they bend, turn to glass where they were touched, and heal in about a second and a half. They stay real text for screen readers and search, and come back as plain text when the canvas is too coarse. Titles on cards, small text and buttons stand still. Other ways looked at: thick 3D letters (heavier, harder to read on the busy sea), both.
- Moving between places (user, 24 December): a tap in the menu lets water climb over the old place, which bends at the water line; the new place is below it. The back button of the browser lets the water fall, and the old place is there again: same spot, same kilos. Every jump is one step in the history, scrolling is none. An open window closes first. Other ways looked at: the camera rides back (rushes past every scene), keeping the foam cover.
- Shop cards (user, 24 December) hang from a rope with wooden pegs. They swing when somebody scrolls, pushes them with the mouse or a finger, and when they arrive; then they hang still, so that the text is sharp. The glass swings with them.
- Buttons (user, 24 December) fill with water from below while the words roll up: with the mouse on them, or after a tap.
- Loading page: only the washing machine, no words on it. Footer: only Privasi and Kredit.
- If a font lacks a needed letter or is hard to read small, use the text font for everything.
- Sea blue #2c9fd6 to #0b62a8, machine turquoise #69d2db, shirt pink, laundry yellow #ffd766, dark ink #12395c for text. Text contrast at least 4.5 to 1.

## 8. Technology

- Vite, React, TypeScript, Tailwind, Three.js for the world, GSAP for scroll and camera, Motion for buttons and numbers, one Magic UI part where it helps (the count-up). p5.js is left out: it does the same job as Three.js and slows phones (call).
- No server. Everything is static and hosted on GitHub Pages from the public repo `Mekitek/kilo-laundry` (call).
- Text and features load first, 3D after. The page is usable before 3D is ready.
- Limits: at least 30 frames a second on a mid-range Android phone at no less than 1.2 dots per CSS pixel; first text within 2.5 seconds on 4G; under 3 MB for the first visit.

## 9. Must not look like a template

Checked before hand-in: no purple gradients, no icon-pack icons, no emoji, no three equal cards in a row, no bento grid, no fake reviews, no "it's not X, it's Y" lines, no long dashes in the text, no stock pastel cards, no default fonts, a real privacy note, a real product demo (the counter). "No liquid glass" stood here too, until the user chose clear glass on 24 December. It keeps to one kind of glass, few pieces at a time, and readable words (4.5 to 1, measured in every scene).

Reviews: only the Google rating with date and link. No reviewer names or photos.

## 10. Facts and permission

- Allowed now: name, slogan, "laundry kiloan", addresses, hours, numbers, rating, "satu mesin satu customer" (the shop's own words).
- Not allowed until the shop confirms: prices, list of services, pickup or delivery, drying and ironing method. The old opening promo from 2022 is never shown.
- The team asks the shop for permission to use its name and logo. The logo stands in the hero since the team asked for it on 24 December 2026.

## 11. Contest hand-in

- README in Indonesian: what it is, how to run it, features, credits, live link.
- `docs/proses-ai.md`: how AI was used, what the team decided, what went wrong and how it was solved. It includes the looks that were tried and why one was rejected ("objects look like paper").
- Team's own work: poster, video of 3 to 5 minutes, statement letter, team names and photos.
- Freeze the page on 29 December, video and poster on 30 December, hand in on 31 December in the morning.
- Build order: features first, then the 3D trip scene by scene. If time runs out, scenes 3 and 5 become simpler, never the features.

## 12. Done means

1. All features work on phone and desktop, in 3D.
2. Automatic tests cover: open and closed times (also around midnight, Saturday, and from another time zone), price and kilo reading, distance, WhatsApp message.
3. Whole page can be used with the keyboard, and text can be read by a screen reader.
4. Tested on at least one real Android phone by the team.
5. Live page and public repo open without login.

## 13. Left to the builder

File layout, exact camera path, wording details, sizes and spacing, easing curves, how the 3D is split and loaded, testing tools.
