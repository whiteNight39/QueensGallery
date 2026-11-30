Superseded on 29 Nov 2026 by `docs/ui-proposal/`. Kept for history.

# Visual design brief

Everything from the visual review of 29 Nov 2026, kept so the final look can be applied in one go. Nothing here is built yet.

- `lookbook/index.html`: the merged review with mock-up images. Open it in a browser.
- `mocks/`: the reviewers' working prototypes. Open them in a browser and copy CSS and SVG from them.
  - `look-a-audit-mock.html`: Look A (lit cranberry banner, cake on a stand, icing drips, seal logo, gift-card message box, confirmation, chocolate footer).
  - `cake-card-proto.html`: redrawn cake card (cut cake, ribbon band, gold board, size tabs, raised ₦ price).
  - `yoruba-motif-proto.html`: the Blend (cranberry with adire rings and aso-oke stripe), plus the bead-garland divider and a card.
  - `indigo-night-proto.html`: Look B (indigo night, arched frame) in three fonts.
  - `yoruba-font-test.html`: which serif fonts place Yoruba tone marks correctly.

## The verdict

All four reviews agreed: the palette (cranberry, gold, pine, cream) and Fraunces are good. What's missing is how they're used:

- **Light:** the banner is a flat red block.
- **Craft:** the art reads as clip art, and the two hampers are the same drawing in two tints.
- **A signature:** Christmas is stated in words, not shown by any repeated detail.

## Decisions still open (ask the user)

1. **Look:** A (Christmas bakery), Blend (cranberry with a Yoruba thread, recommended) or B (indigo night).
2. **Heading font:** Fraunces misplaces the tone mark on "Ifẹ̀". If any Yoruba is used, switch to Noto Serif Display (renders every mark) or EB Garamond.
3. **Motion:** none, gentle twinkle (recommended), or twinkle plus drifting sparkle. Always off under `prefers-reduced-motion`.
4. **Greeting:** "Ẹ kú ọdún o!", "Compliments of the season", or both. The owner reads it aloud before launch.

Further beauty ideas from a second pass (the user's brother, with Fable) get added below this line.

## The plan, ranked (applies to any look; only colours change)

### Stage 1: quick lift (about a day)

1. **Light the banner and put the cake in it.**
   - Glow, depth and vignette (festive review):
     `background: radial-gradient(55% 45% at 72% 80%, rgba(243,213,139,.32), transparent 70%), radial-gradient(130% 90% at 50% 0%, #8e2433, #6e1b27 45%, #3d0e16);`
     plus `.hero::before { box-shadow: inset 0 0 120px rgba(20,4,8,.55) }`.
   - Layout: desktop two columns (`grid-template-columns: 1.1fr .9fr`), art right. Phone: art above the eyebrow at `max-width: 250px`, or peeking bottom right.
   - Draw shadows as ellipses inside the SVG. A CSS `drop-shadow` on a large SVG left a dark ring and is slow on mid-range Android.
2. **Gold stars instead of the dot grid. No snow.**
   - Delete `.hero::after`. Use 10–14 irregular 8-point stars, 6–22px, in foil gradient. Hang 3 on 0.6px threads; 4 twinkle.
   - Star path: `M0-9 1.2-1.2 9 0 1.2 1.2 0 9-1.2 1.2-9 0-1.2-1.2Z`.
   - `.tw{animation:tw 5s ease-in-out infinite}` `@keyframes tw{50%{opacity:1;transform:scale(1)}0%,100%{opacity:.35;transform:scale(.8)}}`, off under reduced motion.
   - Blend/B alternative: the "oníkò lights" pattern (below).
3. **Headings with character.**
   - Font URL: `family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,500..700,100,0;1,9..144,400..600,100,1`. Upright stays 67 KB; italic adds about 79 KB (measured).
   - `.hero h1{font-size:clamp(2.6rem,7vw,4.6rem);font-weight:600;letter-spacing:-.025em;line-height:.98;text-wrap:balance}`. Wrap "Christmas" in `<em>`: `font-style:italic;font-weight:500;color:#e9c983`.
   - One italic accent word per title (cranberry on light, gold on dark), e.g. "Rich Fruity *Christmas* Cake".
   - Skip old-style numerals and small caps: Google's Fraunces ignores `onum` and fakes small caps.
4. **One ribbon band instead of three step boxes.** Either a single card with `border-left: 1px dashed #e2d3c1` dividers and italic gold numerals (`font: italic 500 2rem/1 var(--display); color:#c8963e`), or a pine ribbon:
   `.ribbon{background:linear-gradient(#35553f,#2f4a3a 50%,#263d30);color:#f6e7c8;border-block:1px solid #c8963e;outline:1px dashed rgba(246,220,154,.5);outline-offset:-5px;font:600 .72rem/1.4 Inter;letter-spacing:.2em;text-transform:uppercase}`.
5. **Dressed product cards.**
   - Radius 20px. Shadow `0 1px 2px rgba(42,29,26,.06), 0 18px 40px -18px rgba(90,30,30,.28)`. Gold hairline `inset 0 0 0 1px rgba(200,150,62,.35)` around the art.
   - Sizes as tabs: one row between hairlines, dotted dividers, name Fraunces 500 17px, price Inter 12px muted; selected = cranberry name with 2px underline; 44px tall.
   - Price: Fraunces 500 30px in ink, ₦ at 15px cranberry `vertical-align:.55em`. Use the serif for prices in the drawer, summary and confirmation too.
   - Hamper contents as a packing list: gold "16 treats inside" eyebrow, two columns with ✦ bullets on a cream panel, dashed #D9C8B4 border, punched hole.
   - A notched tag in the art corner ("Christmas 2026", "Our biggest hamper"): `clip-path: polygon(0 0,100% 0,92% 50%,100% 100%,0 100%)`.
6. **Section headings.** 2.6rem, weight 600, −0.02em; a gold ✦ between hairlines; italic sub-line ("Baked to order, wrapped for giving", `font: italic 400 1.05rem var(--display); color:#8a5a12`). Hampers on a darker band (pine #1f3328→#2f4a3a or beige #F3EADF with a scalloped edge) so the page alternates.
7. **Round monogram seal.** Cranberry disc, thin gold ring(s), small crown ("Queens"), italic Fraunces Q in foil. Optional ring text "QUEENSGALLERY ✦ ILE-IFE ✦ BAKED TO ORDER ✦" on a `textPath`. Also the favicon, a hero sticker and the confirmation stamp. Tagline: italic gold, or Inter 600 10px caps "HOME BAKERY · ILE-IFE".
8. **Dark, warm footer.**
   - Look A, chocolate with icing poured over it: `background: radial-gradient(70% 120% at 100% 0, rgb(200 150 62/.16), transparent 60%), linear-gradient(#4a1a14,#2e0f0c)` with `::before` cream masked by `--drip`. Add `#root{min-height:100dvh;display:flex;flex-direction:column} main{flex:1}` so it sits at the bottom of short pages.
   - Blend/B: indigo #1b2547 with the aso-oke strip on top.
   - Sign-off line in gold italic: "Merry Christmas from our kitchen to yours" or "Baked in Ilé-Ifẹ̀".
9. **Buttons with depth, foil gold.**
   - `.btn--primary{background:linear-gradient(#8c2633,#7a1f2b 55%,#6b1a26);box-shadow:inset 0 1px 0 rgb(255 255 255/.18),0 1px 2px rgb(92 21 32/.3),0 6px 16px -6px rgb(122 31 43/.55)}`, `:active{box-shadow:inset 0 2px 4px rgb(59 13 21/.35)}`.
   - `.btn--light{background:linear-gradient(#fffdf9,#f6ead8);box-shadow:inset 0 1px 0 #fff,0 8px 20px -6px rgb(59 13 21/.5)}`.
   - `--foil: linear-gradient(100deg,#8a5a12,#c8963e 22%,#f6dc9a 45%,#c8963e 62%,#9c6b1e)`, for hairlines, stars, seal and the italic headline only.
   - Fix: when "Added" ends, the button fades green→cranberry through a muddy brown. Swap instantly, or fade opacity instead.
10. **Paper grain** on the cream: a 128–160px `feTurbulence` or noise tile at 4–6% opacity on `body`. No blend modes and no `background-attachment: fixed`.

### Stage 2: new illustrations (the biggest single gain; a few days)

11. **Redraw the art, "paper-cut gouache".**
    - Flat shapes, no outlines, three tones per material lit from the top left, one shared grain.
    - Crumb browns #3A1C11 / #4A2416 / #5A2E1E. Icing #FFFAF2, shade #E9DFCF. Gold board #9C6E24 → #E8C47A → #9C6E24. Icing-sugar specks.
    - Shared `<symbol>`s for board, holly or star, bow and tag. Keep each SVG ≤10–12 KB, using `<pattern>` for crumb and weave and no filters.
    - **Cake:** 8″ round on the gold board. Royal icing with irregular drips. Marzipan line #E9C46A. Cranberry ribbon band with gold pinstripes (an aso-oke band in Blend/B). One wedge cut out showing cherries #B3263A, raisins #2A140C, peel #E0A43A and almond #E8D3A8: two overlaid patterns, `patternTransform="rotate(17)"`. The slice lies in front. Switch to a loaf drawing when "Loaf" is selected.
    - **Santa 4 Family:** wide wicker hamper with an arched handle and red gingham lining. Weave: offset rounded bars #B07A45 / #8C5A2E / #D4A06A. The cake in front in cellophane with a bow. Behind it, items recognisable by shape only: wine #1E3B2C with gold foil, see-through oil bottle, white rice sack with a red "2kg" band, blue spaghetti packet #2B5AA6, green chocolate-drink tin, cereal box, honey jar. Cellophane arc at 18% white with highlights, a big bow, and a "Santa 4 Family" tag in Fraunces italic.
    - **Santa for Friends:** smaller kraft gift box #C9A27A, lid leaning behind, crinkled #F6E3E1 tissue. Inside: the loaf in paper and twine, crisps tube, honey, cookies, cocoa tin. Gold ribbon and a "For Friends" tag.
    - Never draw real brand logos.
12. **One stage for every product (art now, her photos later).**
    - 4:5 on phone cards, 1:1 in the wide card. One backdrop family: `radial-gradient(120% 80% at 50% 35%, #F8ECDC, #EFDCC4 70%, #E6CFB2)`. No per-card tints. The same gold board and soft shadow (#5A2E1E at 10%).
    - Photos: `object-fit: cover` with a focal point she picks. Inset 12px in a cream mat: `box-shadow: 0 0 0 1px rgba(200,150,62,.55), 0 0 0 6px #EFE3D2, 0 0 0 7px rgba(200,150,62,.35)`.
    - Unifying grade: `filter: saturate(1.06) contrast(1.04) sepia(.08)`, a multiply overlay `linear-gradient(180deg, transparent 60%, rgba(122,31,43,.10))`, an `inset 0 0 60px rgba(42,29,26,.18)` vignette, and grain at 6%. The bow and tag sit on top.
    - Uploads: resize to 1200px long edge, WebP q≈78, plus a 600px card size. Use `loading="lazy"` and `decoding="async"`, with the stage colour as the placeholder.

### Stage 3: delights

13. **The confirmation as a gift.** A cranberry header with drip and stars. A gold scalloped seal stamps in (`scale(1.6) rotate(-14deg)` → none, 450ms, `cubic-bezier(.3,1.4,.6,1)`). "Thank you, *Kemi!*" with the name in gold italic. The order number on a ticket stub (`border:1.5px dashed #dcc7a8; background:#fffaf0`). The card message as a tag swinging −8° → −1.2° with a punched hole. One burst of gold flakes. Optional: a ribbon ties shut in a 900ms stroke animation ("Your gift is wrapped").
14. **Card message on a ruled gift card:**
    `textarea{border:1px solid #e3cfae;border-radius:6px 16px 16px 6px;padding:16px 18px 12px 34px;background:linear-gradient(90deg,transparent 22px,rgb(200 150 62/.35) 22px 23px,transparent 23px),repeating-linear-gradient(#fffaf0 0 31px,#efe2cc 31px 32px);font:italic 400 1.2rem/32px var(--display);color:#3b1d16}`, with a holly or star sprig in the corner.
15. **Cart and toast.**
    - The flying dot becomes a gold star with a 6-ray sparkle on landing.
    - Drawer: cranberry header with drip, receipt-style footer (`background:#fffaf0;border-top:1.5px dashed #dcc7a8`), and an empty state with an illustrated basket and "Your basket is waiting for something sweet."
    - Toast: `background:linear-gradient(135deg,#4a121c,#2e0b11)` with a gold tick circle.
    - Floating cart: `background:radial-gradient(circle at 32% 28%,#a33141,#7a1f2b 55%,#5c1520)` with a paper ring and gold hairline.
    - Payment modal buttons stack on phones.
16. **Signature edge**, repeated at the banner, footer and confirmation.
    - Look A, icing drip (about 400 bytes, no JS):
      ```css
      :root{--drip:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 220 34'%3E%3Cpath d='M0 0H220V7H189.5C184.5 7 183.5 9 183.5 12V19A7.5 7.5 0 0 1 168.5 19V12C168.5 9 167.5 7 162.5 7H124C119 7 118 9 118 11V14A6 6 0 0 1 106 14V11C106 9 105 7 100 7H49C44 7 43 9 43 12V23A9 9 0 0 1 25 23V12C25 9 24 7 19 7H0Z'/%3E%3C/svg%3E")}
      .hero{padding-bottom:88px;-webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 33px) no-repeat,var(--drip) bottom/220px 34px repeat-x;mask:linear-gradient(#000 0 0) top/100% calc(100% - 33px) no-repeat,var(--drip) bottom/220px 34px repeat-x}
      ```
    - Blend/B, aso-oke strip, 10px:
      `background:repeating-linear-gradient(90deg,#1b2547 0 14px,#c8963e 14px 15px,#1b2547 15px 18px,#efe3cd 18px 20px,#7a1f2b 20px 34px,#e6bd6a 34px 35px,#7a1f2b 35px 38px,#efe3cd 38px 46px,#c8963e 46px 47px,#efe3cd 47px 50px)`.

## Tokens (proposed by the design audit)

```css
:root{
 --cranberry-900:#3b0d15; --cranberry-700:#5c1520; --cranberry:#7a1f2b; --cranberry-400:#a8323f; --berry:#b3263a; --cranberry-50:#fbecea;
 --gold:#c8963e; --gold-300:#e9c983; --gold-ink:#8a5a12; --gold-50:#fffaf0;
 --pine:#2f4a3a; --pine-700:#1f3328; --pine-50:#e3ece5;
 --cocoa:#4a1a14; --cocoa-900:#2e0f0c;
 --cream:#fbf5ec; --paper:#fffdf9; --ink:#2a1d1a; --muted:#7a6a63; --line:#eadfd2; --rule:#e2d3c1;
 --hero-bg:radial-gradient(120% 90% at 78% 30%,#a8323f,transparent 55%),radial-gradient(80% 70% at 0 100%,rgb(59 13 21/.6),transparent 60%),linear-gradient(#7a1f2b,#64182a);
 --fs-sm:.86rem; --fs-0:1rem; --fs-1:1.2rem; --fs-2:1.5rem; --fs-3:1.9rem; --fs-4:clamp(2rem,4vw,2.6rem); --fs-5:clamp(2.6rem,7vw,4.6rem);
 --r-sm:10px; --r:14px; --r-lg:20px; --r-pill:999px;
 --shadow-1:0 1px 1px rgb(92 21 32/.04),0 2px 6px rgb(92 21 32/.05);
 --shadow-2:0 1px 2px rgb(92 21 32/.06),0 8px 20px -4px rgb(92 21 32/.10),0 24px 48px -16px rgb(92 21 32/.12);
 --shadow-3:0 2px 4px rgb(59 13 21/.08),0 16px 40px -8px rgb(59 13 21/.22);
}
```

Roles: cranberry and cocoa for large surfaces, gold-300 for accents on dark, gold-ink for small gold text on light, pine for success only.

**Blend/B palette** (named after the three classic aso-oke cloths):

- Àlàárì crimson #7a1f2b, deep #4e1019.
- Ẹtù indigo #1b2547, mid #2b3a6e. This replaces pine.
- Sányán beige #efe3cd for art backgrounds and bands.
- Gold #c8963e, bright #e6bd6a for lights only.
- Coral bead #c9472f for tiny accents.

Look B's banner: `radial-gradient(120% 90% at 80% 0%, #2b3a6e, #1b2547 55%, #10172e)`.

Arched frame: `border-radius:999px 999px 18px 18px; outline:1px solid rgba(230,189,106,.7); outline-offset:8px`.

## The local motif system (Blend and Look B)

**"Oníkò lights":** adire oníkò rings that read as Christmas lights. Gold on indigo or cranberry at 0.22 in December; indigo on beige at 0.08 the rest of the year.

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><g fill="none" stroke="#e6bd6a"><circle cx="22" cy="26" r="10"/><circle cx="22" cy="26" r="5.5" stroke-dasharray="2 2"/><circle cx="84" cy="72" r="6.5"/><circle cx="42" cy="98" r="3.5"/></g><g fill="#e6bd6a"><circle cx="22" cy="26" r="1.8"/><circle cx="84" cy="72" r="1.5"/><circle cx="42" cy="98" r="1.1"/><circle cx="104" cy="16" r="1.2"/><circle cx="66" cy="30" r=".9"/></g></svg>
```

**Bead garland divider:** a gold thread in swags, with coral and gold beads and a star in the middle.

```svg
<svg width="300" height="34" viewBox="0 0 300 34"><path d="M4 6Q40 30 76 6Q112 30 136 8M164 8Q188 30 224 6Q260 30 296 6" fill="none" stroke="#c8963e"/><g fill="#c9472f"><circle cx="22" cy="15" r="3.2"/><circle cx="58" cy="15" r="3.2"/><circle cx="94" cy="15" r="3.2"/><circle cx="206" cy="15" r="3.2"/><circle cx="242" cy="15" r="3.2"/><circle cx="278" cy="15" r="3.2"/></g><g fill="#c8963e"><circle cx="40" cy="18" r="2.2"/><circle cx="76" cy="7" r="2.2"/><circle cx="224" cy="7" r="2.2"/><circle cx="260" cy="18" r="2.2"/></g><path d="M150 2l2.6 7.4 7.4 2.6-7.4 2.6-2.6 7.4-2.6-7.4-7.4-2.6 7.4-2.6z" fill="#c8963e"/></svg>
```

**Greetings:**

- "Ẹ kú ọdún o!" (confidence high).
- "Compliments of the season", the phrase Nigerian Christmas cards use.
- "Ẹ kú ọdún Kérésìmesì" (confidence medium-high).
- "Ilé-Ifẹ̀" (confidence high).

**Signature idea from the festive review:** a Queensgallery "wrapping paper", an adire-inspired print in cranberry and gold (about 3 KB SVG tile), with a gold-edged satin ribbon and the seal as the bow. Change its colourway each season. Ask the owner whether she has a fabric she loves.

## Avoid

- Snow, reindeer, Santa clip art, a Santa hat on the logo.
- Script "wedding" fonts (Great Vibes, Lobster), more than one display face.
- Glitter, 3D gold text, flat #ffd700, gradient text, heavy drop shadows, parallax.
- Background video, Lottie, falling-snow canvas scripts, autoplay sound, flashing countdowns.
- A different tint per card.
- Too much gold: lines and light only.
- Pure #ff0000 / #00aa00.
- Ankara as wallpaper, kente (Ghanaian), Ifẹ̀ bronze heads or orisha imagery, green-white-green.
- Real brand logos in the art.
- Ribbons, bows, holly and baubles all at once: pick one family and repeat it.

## Reference sites

- **Christmas and luxury:** Diptyque, Penhaligon's, Fortnum & Mason, Liberty, Hotel Chocolat, Biscuiteers, Charbonnel et Walker, Daylesford.
- **Bakeries:** Peggy Porschen, Magnolia, Milk Bar, Konditor, Ladurée, Dominique Ansel.
- **Nigerian and West African:** Alára, Lagos Space Programme, Orange Culture, Christie Brown, Arami Essentials.
