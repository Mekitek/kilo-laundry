# Kilo Laundry Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-page 3D sea trip for Kilo Laundry where the washing machine is the price counter and every visit can end in a ready-written WhatsApp message.

**Architecture:** Real HTML sections in React sit on top of one fixed Three.js canvas. Native scrolling is turned into one number, `progress` (0 to 7, one unit per scene), and the 3D world is a pure function of `progress`, time and the order state. The light version is the same HTML with still pictures from the 3D world, so features never depend on 3D.

**Tech Stack:** Vite 8, React 19, TypeScript 6, Tailwind 4, Three.js 0.188, GSAP 3.15 (ScrollTrigger), Motion 15, one Magic UI part (number ticker). Tests: `node --test` (Node 24 runs TypeScript directly, no test package needed).

**Spec:** `docs/superpowers/specs/2026-12-24-kilo-laundry-landing-design.md`

**Execution:** native, one builder in one session, one fresh reviewer at the end (the team asked for few agents).

## Global Constraints

- Page text is Indonesian. Text is real HTML, never drawn in the canvas. Exceptions: the machine display repeats a number that is also in HTML.
- 1 to 30 kg in steps of 0.5; accepts "5,5", "5.5" and "5,5 kg".
- Always shown at the counter: "Perkiraan. Berat dan harga pasti dihitung di toko."
- No confirmed price: "Harga dikonfirmasi lewat WhatsApp". Prices, services, pickup, drying and ironing never appear until the shop confirms them. The 2022 promo never appears.
- Times are Bali time (`Asia/Makassar`) wherever the visitor is.
- Location only after a tap; nothing is sent anywhere.
- Section 9 of the spec: no icon packs, emoji, liquid glass, bento, three equal cards, long dashes, "it's not X, it's Y".
- Text contrast at least 4.5 to 1. Touch targets at least 44 px. Interface motion under 300 ms.
- At least 30 fps on a mid-range Android phone; first text within 2.5 s on 4G; under 3 MB for the first visit.
- Fonts stay in the repo with credit: DT Getai Grotesk Display (SIL OFL, Death of Typography). DT Strait Sans was planned too, but it has a commercial license and is not used.
- No analytics, no third-party requests at load.

## Review Focus

1. Visitor in another time zone, or around midnight: status and "besok" follow the shop's day. (Task 2)
2. Odd kilo input: empty, "0", "100", "5,7", "abc", "-3": the counter keeps a valid number and never shows NaN. (Task 2)
3. Location refused, slow or not available: both shops stay, with a plain sentence why. (Task 4)
4. 3D dies in the middle (context lost, too slow): the light version takes over and keeps the kilos. (Tasks 3 and 9)
5. Phone browser bar changes the height while scrolling: scenes do not jump. (Task 5)

## Files

```
src/data/shops.ts, services.ts      facts, the only place to change them
src/lib/kilo.ts price.ts hours.ts distance.ts whatsapp.ts    pure logic
src/state/order.tsx  mode.tsx       order state, 3D or light
src/trip/trip.ts                    scroll to progress, jump to a scene
src/ui/*                            Button, CareLabel, KiloControl, ShopPicker, Menu, Door, CountUp
src/sections/*                      Hero, Dive, Drum, Counter, Services, Shops, End
src/world/                          sea.ts glsl.ts materials.ts models.ts rig.ts wipe.ts post.ts sets/{sea,drum,under}.ts world.ts
scripts/bake.ts                     makes public/models.bin (cloth shapes) before build
public/fonts, public/stills         fonts, pictures for the light version
tests/*.test.ts
```

---

### Task 1: Project shell

**Files:** `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `public/fonts/*`
**Produces:** `npm run dev | build | test | lint`; CSS tokens `--laut #2c9fd6, --laut-dalam #0b62a8, --mesin #69d2db, --merah-muda #ffc6dd, --kuning #ffd766, --tinta #12395c`; font families `Getai` and `Strait` (400, 700).

- [ ] Take over the setup of `creative-libs` (same versions), without shadcn, Geist, lucide and p5. `base: './'` so it works under `/kilo-laundry/`.
- [ ] `npm run build` and `npm run lint` finish without errors. Commit.

### Task 2: Pure logic, test first

**Files:** `src/data/*.ts`, `src/lib/*.ts`, `tests/*.test.ts`
**Produces:**
```ts
type ShopId = 'adi' | 'pancoran'
type Shop = { id: ShopId; name: string; address: string; area: string; hours: [open: string, close: string][] /* 0 = Sunday */; phone: string; wa: string; lat: number; lng: number; maps: string; rating: string; reviews: number }
type Service = { id: string; name: string; pricePerKilo: number; minKilo?: number; roundTo?: number; finish?: string; perShop?: Partial<Record<ShopId, Partial<Pick<Service, 'pricePerKilo' | 'minKilo' | 'roundTo' | 'finish'>>>> }
parseKilo(text: string): number | null
toKilo(n: number, min?: number): number            // snap to 0.5, keep in 1..30
formatKilo(n: number): string                      // "5,5"
estimate(s: Service, kilo: number, shop: ShopId): { total: number; billed: number }
formatRupiah(n: number): string                    // "Rp 12.500"
shopStatus(shop: Shop, now: Date): { open: boolean; text: string }
distanceKm(a: LatLng, b: LatLng): number; formatKm(n: number): string   // "1,8 km"
suggestShop(shops: Shop[], now: Date, here: LatLng | null): ShopId
orderMessage(o: { shop: Shop; kilo: number; service: Service | null }): string
waLink(shop: Shop, message: string): string        // https://wa.me/62...
```

- [ ] Tests with these cases, run, see them fail:
  - `parseKilo`: "5,5", "5.5", "5,5 kg", " 7 KG " give numbers; "", "abc", "-3", "5,5,5" give null. `toKilo`: 0 gives 1, 100 gives 30, 5.7 gives 5.5, 5.8 gives 6, NaN gives 1.
  - `shopStatus` (UTC in, Bali out): Thu 03:00Z adi open "Buka sekarang, tutup 20.00"; Thu 12:00Z exactly 20.00 closed "Tutup, buka besok 08.00"; Wed 23:30Z is Thu 07.30 "Tutup, buka hari ini 08.00"; Fri 16:30Z pancoran (Sat 00.30) "Tutup, buka hari ini 09.00"; Fri 11:30Z pancoran (Fri 19.30) "Tutup, buka besok 09.00". Same results with `TZ=America/New_York`.
  - `estimate`: 7000 per kg, 5.5 kg gives 38500; `roundTo: 1` bills 6; `minKilo: 3` with 1 kg bills 3; `perShop` price wins.
  - `distanceKm` between the shops is 2.8 to 2.95. `suggestShop`: near one shop picks it; no location and only one open picks the open one; both closed picks `adi`.
  - `waLink` starts `https://wa.me/6281934992684?text=`; the message has shop, kilos and, with no service, "Mohon info harganya".
- [ ] Implement, see them pass. Commit.

### Task 3: Order state and mode

**Files:** `src/state/order.tsx`, `src/state/mode.tsx`, `tests/mode.test.ts`
**Produces:**
```ts
useOrder(): { kilo; setKilo(n); service; setService(id); shop: ShopId; setShop(id); suggested: ShopId; here; locate(): void; locateState: 'idle' | 'busy' | 'ok' | 'denied' | 'failed' }
decideMode(i: { saved: 'light' | '3d' | null; webgl2: boolean; reducedMotion: boolean; saveData: boolean; failed: boolean }): 'light' | '3d'
useMode(): { mode; setMode(m); fail(): void }
```
- [ ] Test: no webgl2 or `failed` is always light; saved choice beats reduced motion and data saver; default 3d.
- [ ] Implement. Order state lives above the mode switch, so kilos survive it. Commit.

### Task 4: Whole page in the light version

**Files:** `src/ui/*`, `src/sections/*`, `src/App.tsx`
**Consumes:** Tasks 2 and 3.
- [ ] Sections in order, ids `beranda, menyelam, tabung, harga, layanan, cabang, selesai`. Skip link, landmarks, one `h1`.
- [ ] `KiloControl`: range input, minus and plus, text field, all on `useOrder`. Price area with count-up or "Harga dikonfirmasi lewat WhatsApp".
- [ ] `ShopPicker`: native `<dialog>`, both shops with status, one marked "Disarankan", each a plain link to `waLink`. Closes with Escape and gives focus back.
- [ ] Shops: status, address, hours, grouped phone, Maps link, WhatsApp link, "Cari yang terdekat" with sentences for denied and failed.
- [ ] Services: care labels; with no confirmed service "Cara pesan" (pilih kilo, kirim WhatsApp, bawa ke cabang).
- [ ] End: stamp, rating with date and link, Instagram, credits, privacy note.
- [ ] Check in a browser at 360, 390, 768 and 1440 px: no sideways scroll, every control works by keyboard. Commit.

### Task 5: Scroll to progress

**Files:** `src/trip/trip.ts`, `tests/trip.test.ts`
**Produces:** `progressAt(scrollY: number, tops: number[], heights: number[], viewport: number): number` (0..7); `startTrip(onProgress): () => void`; `jumpTo(id: string): void`; `onJump(cb)`.
- [ ] Test: top is 0; middle of section 3 is 3.5; page end is 7; past the end stays 7; heights of 0 do not give NaN.
- [ ] Implement with ScrollTrigger, `ignoreMobileResize: true`, section heights in `lvh`. Commit.

### Task 6: World base, sea and hero

**Files:** `src/world/*`, `scripts/bake.ts`
**Consumes:** look from `mockups/hero-looks/look-b2.js` and `kit.js`.
**Produces:**
```ts
type Level = 'phone' | 'full'
createWorld(canvas, models: Models, level: Level): World
World.frame(t: number, input: { progress: number; kilo: number; line: string; pointer: { x; y; down } | null }): void
World.resize(w, h, dpr); World.knobAt(x, y): boolean; World.point(name: 'shirt' | 'buoyA' | 'buoyB' | 'display'): { x; y } | null; World.dispose()
```
- [ ] Bake cloth shapes in Node to one packed file (positions int16, normals int8, colors uint8). Loader reports progress.
- [ ] Move shirt motion to the vertex shader. Two levels: `full` as in the mockup; `phone` draws the scene once, 1024 shadow map, no blur chain, a third of the foam, grade inside the materials.
- [ ] Touch rings: up to 4 rings in the sea function (JS and GLSL read the same list).
- [ ] Side by side with `B2-blue-sea.png`: same composition and colors at both levels. Commit.

### Task 7: Dive, drum, counter

**Files:** `rig.ts`, `wipe.ts`, `sets/drum.ts`, `sets/sea.ts`
- [ ] Camera as a paused GSAP timeline read at `progress`, one set of keys for wide and one for tall screens.
- [ ] Dive: lean back 8 degrees, door opens on its hinge, camera goes in, waterline rises and covers the screen; the set changes only while covered.
- [ ] Drum: steel wall with holes, water, one customer's clothes tumbling with scroll.
- [ ] Counter: camera locked to the machine so the panel stands still; knob drag, slider and field show the same number; display shows kilos and price line.
- [ ] Browser check: drag knob from 5 to 8, field says 8. Commit.

### Task 8: Under water, sunset, end

**Files:** `sets/under.ts`, `sets/sea.ts`
- [ ] Under water: light rays, bubbles, drifting clothes, surface from below. Labels drift past one at a time.
- [ ] Sunset amount 0..1 changes sky, sun and sea colors together. Mount Agung far away. Two buoys.
- [ ] End: shirt faces the camera, light sweep, "BERSIH" stamp lands on it. Commit.

### Task 9: Loading, guard, stills

**Files:** `src/ui/Door.tsx`, `src/App.tsx`, `scripts/stills`, `public/stills/*`
- [ ] Still picture first, 3D code loaded after first paint, door fills with load progress, "Versi ringan" link from the start.
- [ ] Guard: lower sharpness below 38 fps, light version below 24 fps after that; context lost gives light. Stop drawing when the tab is hidden.
- [ ] Stills from the real world for wide and tall screens as WebP. First visit under 3 MB. Commit.

### Task 10: Checks, record, hand-over

- [ ] Whole page at phone and desktop size in both modes; keyboard only; contrast; console clean; fps measured alone.
- [ ] README in Indonesian (run, features, credits, live link), `docs/proses-ai.md`.
- [ ] One fresh reviewer reads the branch; fix what is real. Commit.
- [ ] Ask the team before putting it online.
