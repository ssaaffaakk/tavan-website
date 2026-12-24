# Design notes

Primary reference: [noviplamen.net](https://www.noviplamen.net/) (home page and the article
page "U Jugoslaviji su i pacijenti imali glas"), studied on 2026-12-24. Secondary source: the
Tavan demo screenshot (`docs/demo-screenshot.jpg`) and the Tavan logo.

## What Novi Plamen does (observed)

Home page, top to bottom:

1. **Mosaic** – one large image tile plus four smaller tiles. Title, category and author sit
   on the image over a dark gradient. Category in accent colour, uppercase, letter-spaced.
2. **Image cards** – four columns: image on top, then category + date, serif title, author.
3. **"Iskre"** – short items without images in three columns. Each column has a category
   label above a heavy rule, then date, title in accent colour, a few lines of text, "SVE →".
4. **"Dosije"** – a framed panel with a white background inside the page. Numbered items
   (1, 2, 3, 4) with a thin accent rule after the number.
5. **Two columns** – "Debata" (text list) and "Iz arhive" (image list) split by a vertical rule.
6. **Newsletter band** – full-width tinted band, centred serif sentence, underlined email field.
7. **Footer** – centred links, short motto, logo mark.

Article page: title (uppercase serif) and italic excerpt on the left, image on the right;
a meta row (author · date · reading time) between thin rules; body in a large serif
(21px, line-height ~1.42) with a drop cap in the accent colour; at the end a "support us"
box with a thick accent rule and four amount tiles (5 €, 10 € marked "most common", 20 €,
other amount).

Tokens measured: canvas `#faf6ec`, ink `#14120f`, accent red `#c0170f`, band `#f0ece1`,
UI font Archivo, titles Marcellus, body serif. Dark mode toggle in the header.

## Reference lock for Tavan

- **Primary:** Novi Plamen's editorial system – section rhythm, the five home-page block
  types, the article layout, the donation box.
- **Preserve:** a paper-like canvas with a framed white panel; uppercase letter-spaced
  category labels in the accent colour; serif titles with sans UI text; thin rules as the
  main structuring device; no shadows, no rounded cards.
- **Borrow only (Tavan demo):** centred round logo above a letter-spaced nav with the
  "Tavan" dropdown; Playfair Display as the title face.
- **Role rules:** the accent colour is for category labels, links, the drop cap and the one
  primary action per block. It is never a background for large areas.
- **Reject:** gradient hero, icon-feature grids, rounded shadowed cards, cream + terracotta
  palettes, decorative italic word swaps, stock "people smiling" imagery.
- **Media:** photos are placeholders until Tavan sends images. Placeholders keep the final
  aspect ratio and are marked as such; they are a flat tone with a fine diagonal hatch
  drawn in CSS, not fake illustrations.

## Tokens

| Role | Light | Dark |
|---|---|---|
| Canvas (`paper`) | `#f8f7f4` | `#121110` |
| Framed panel (`surface`) | `#ffffff` | `#1b1917` |
| Band (`band`) | `#eeebe5` | `#1f1c19` |
| Text (`ink`) | `#161412` | `#ece7df` |
| Secondary text (`muted`) | `#6b645c` | `#a39a8f` |
| Rules (`rule`) | `#d9d4cc` | `#34302b` |
| Accent, dark brown (`accent`) | `#5b3a24` | `#c09673` |

Tavan's palette is black, white and dark brown (from the brief), so dark brown takes the
role Novi Plamen gives to red.

Type: titles Playfair Display; article body Source Serif 4 (20px/1.55); UI and labels
Archivo. Labels: 12px, uppercase, `letter-spacing: 0.12em`.

Motion: content fades up 12px on first scroll into view (400 ms, ease-out); image tiles
scale 1.03 on hover; dropdown fades and slides 4px; theme change transitions colours over
200 ms. Everything is off under `prefers-reduced-motion`.

## Decision ledger

| Decision | Source | Why |
|---|---|---|
| Five home-page block types in the NP order | NP home page, client note | Client asked for varied article presentation |
| Mosaic tiles with text over image | NP block 1 | Client named it first |
| Short news without images ("Kratko") | NP "Iskre" | Client named it |
| Framed white panel for the ongoing Balkan Recovery College project | NP "Dosije" | Client named the white square |
| Large newsletter band | NP block 6 | Client named it |
| Article: title left, image right, drop cap, donation box at end | NP article page | Client named it |
| Centred round logo, letter-spaced nav, "Tavan" dropdown | Tavan demo screenshot | Client's own layout |
| Dark brown accent | Brief: black, white, dark brown | Replaces NP red |
| No rounded cards or shadows | NP, reference lock | Minimal, structured |
