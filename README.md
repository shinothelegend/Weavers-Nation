# Weavers Nation — Hack The Loom MVP

A data-driven e-commerce discovery platform and artisan registry bridging centuries of heritage handloom mastery with contemporary haute couture. Built with Next.js (App Router), TypeScript, Tailwind CSS, WebGL ordered dithering, and PostgreSQL (via embedded WASM PGlite + Drizzle ORM).

---

## 🎨 Visual Design & Color Palette Tokens

The design language moves away from pure monochrome black into a vibrant, airy, and high-contrast editorial sky palette.

### CSS Variables (`src/app/globals.css`)
```css
:root {
  /* Primary Sky & Azure Palette */
  --color-azure: #00A8FF;       /* Saturated Azure - primary accents, links, and badges */
  --color-light-sky: #7ACBFF;   /* Light Sky - secondary cloud tier and subtle borders */
  --color-pale-sky: #BFE6FF;    /* Pale Sky - cloud base and hover highlights */
  --color-white: #FFFFFF;       /* Pure Cloud White */
  --color-canvas: #FAFCFF;      /* Page background canvas */
  --color-ink: #000000;         /* High-contrast editorial typography and primary buttons */

  /* Semantic Status Tokens */
  --color-success: #059669;     /* Emerald for PUBLISHED status and live tags */
  --color-warning: #D97706;     /* Amber for DRAFT status */
}
```

---

## 🔤 Typography & Font Pairings

Loaded directly from Google Fonts in `src/app/globals.css` with CSS fallbacks:

1. **Editorial Display Serif**: `Instrument Serif` (Italic 400)
   - Used for the hero headline, editorial section titles, and artisan names.
   - High-contrast, swashy, tight line-height (`leading-[0.95]`), slight negative tracking.
   - Font URL: `https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap`

2. **Clean Grotesk Sans**: `Instrument Sans` (400, 500, 600, 700)
   - Used for navigation links, body copy, subtext, pills, and interactive buttons.

---

## ☁️ `<PixelSky />` WebGL Shader Parameters

The hero background is powered by an interactive WebGL fragment shader rendering chunky blocky pixels with a 4x4 Bayer ordered dithering matrix.

You can tweak the visual look in `src/components/PixelSky.tsx`:

| Parameter | Uniform / Constant | Default Value | Description & Tweak Guide |
| :--- | :--- | :--- | :--- |
| **Pixel Cell Size** | `u_pixelSize` | `42.0` | Size of each chunky pixel block (upscaled from 22px). Increase (e.g. `48.0` - `56.0`) for even chunkier blocks; decrease (e.g. `22.0`) for finer grain. |
| **Shader Mode** | `u_mode` / `mode` | `'cloud'` | Toggle between `'cloud'` (organic puffy cumulus cloud shape) and `'original'` (vignette field). |
| **Noise Scale** | `u_noiseScale` | `0.0035` | Spatial frequency of the Simplex/FBM cloud blobs. Lower values create giant expansive clouds; higher values create dense, scattered clouds. |
| **Dither Strength** | `u_ditherStrength` | `0.22` | Ordered Bayer dithering threshold intensity. Higher values create more prominent checkerboard halftone patterns at tone boundaries. |
| **Drift Speed** | `u_time` scale | `0.035` | Gentle animation drift over time. Respects `prefers-reduced-motion` by freezing to a static frame. |
| **Mouse Parallax** | `u_mouse` factor | `0.12` | Interactive parallax shift when hovering over the hero section. |

### Color Steps in Fragment Shader
1. `#00A8FF` (Saturated Azure) — top-left masses and deep skies
2. `#7ACBFF` (Light Sky) — mid tones and transition bands
3. `#BFE6FF` (Pale Sky) — outer cloud perimeters
4. `#FFFFFF` (Cloud White) — center organic cloud behind the hero headline

---

## 🧩 Core Architectural Components

1. **`<PixelSky />`** (`src/components/PixelSky.tsx`)
   - WebGL 1.0 canvas with `image-rendering: pixelated;`
   - Ordered 4x4 Bayer matrix lookup with multi-octave FBM noise
   - Parallax responsiveness and `prefers-reduced-motion` safety

2. **`<PillNav />`** (`src/components/PillNav.tsx`)
   - Floating white pill navigation bar (`rounded-full`, 44px tall)
   - Links: Work, About, Writing, Play (and Weavers / Catalog)
   - Dynamic soft scroll shadow via scroll listener
   - Action buttons: Black "Book a call" pill with separate circular `↗` arrow button
   - Interactive live Cart drawer trigger pill with badge counter

3. **`<Hero />`** (`src/components/Hero.tsx`)
   - High-contrast 2-line display serif headline (`clamp(56px, 9vw, 150px)`)
   - 60ms staggered word fade-in animation
   - Centered 3-line grotesk subtext (`max-w-[640px]`, `leading-[1.45]`)

4. **`<CTA />`** (`src/components/CTA.tsx`)
   - Primary black pill ("Explore Heirlooms Collection") with scale and arrow nudge
   - Secondary white pill ("Meet Master Weavers") with hover scale
   - Micro-interaction physics: `cubic-bezier(0.34, 1.56, 0.64, 1)`

5. **Universal Button & Micro-Interactions**
   - All interactive controls across Storefront and Admin feature springy press responses:
     ```css
     button, a {
       transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.2s ease, border-color 0.2s ease;
     }
     button:hover:not(:disabled), a:hover {
       transform: scale(1.02);
     }
     button:active:not(:disabled), a:active {
       transform: scale(0.96);
     }
     ```

---

## 🛠️ Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Production Build
```bash
npm run build
npm run start
```

---

## 🗄️ Application Routes

- `/` — Vibrant Pixel-Sky Landing Page with Hero, Heirlooms, Craft Traditions & Guilds
- `/products` — Dynamic Product Catalog with category filtering, sort, and search
- `/products/[slug]` — Product Detail with variant selection, provenance dossier, and Add to Bag
- `/weavers` — Master Weavers Guild Directory
- `/weavers/[slug]` — Artisan Dossier with biography, pit-loom tradition, and authenticated pieces
- `/designers` — Contemporary Architectural Collaborators Directory
- `/designers/[slug]` — Atelier Portfolio and collaborative pieces
- `/cart` — Dynamic Shopping Bag with quantity adjustments and checkout summary
- `/admin` — Operations Control Plane & Telemetry Dashboard with live publish controls
- `/admin/login` — Secure Admin Authentication
- `/admin/products/new` — Product Creation Form with strict publish criteria
- `/admin/weavers/new` — Weaver Registration Form

