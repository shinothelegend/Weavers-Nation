# Architecture

```mermaid
flowchart LR
  shopper([Shopper]) --> pages[Shop pages<br/>server rendered]
  shopper --> cart[Cart<br/>browser storage]
  admin([Admin]) --> panel[Admin panel]
  panel --> api["/api/v1/admin"]
  search[Instant search] --> pub["/api/v1"]
  shopper --> search
  pages --> catalog[server/catalog<br/>published only]
  pub --> catalog
  api --> auth[lib/auth] --> write[server/admin]
  api --> media[server/media]
  write --> rules[domain/validation]
  catalog --> db[(PGlite Postgres)]
  write --> db
  media --> db
  media --> disk[(Uploads folder)]
```

## Data

```mermaid
erDiagram
  CATEGORY ||--o{ PRODUCT : groups
  WEAVER ||--o{ PRODUCT : weaves
  DESIGNER |o--o{ PRODUCT : designs
  PRODUCT ||--o{ VARIANT : "comes as"
  PRODUCT ||--o{ PRODUCT_IMAGE : shows
  MEDIA ||--o{ PRODUCT_IMAGE : "used in"
  WEAVER }o--o{ MEDIA : gallery
  DESIGNER }o--o{ MEDIA : gallery
```

## Rules that matter

- **Status:** `DRAFT` to `PUBLISHED` and back, or to `ARCHIVED`. An archived record is restored to draft before it can be published again.
- **Public reads** go through `server/catalog`, which returns published records only. Preview needs a signed-in admin.
- **Publishing** checks every required field and returns all problems at once, by field. A published record is checked again on each edit, and an edit that breaks a rule is rolled back.
- **Links stay valid:** a weaver with published products cannot be archived or unpublished, an active category in use cannot be switched off, and a published web address is locked.
- **Money** is stored as decimal text and added in paise, so totals never drift.
- **Uploads** are recognised by their bytes (JPG, PNG, WebP, up to 10 MB), renamed, and served from one route.

## The loom

`components/loom` turns each phrase into a grid of thread crossings (`pattern.ts`). A shader draws those threads as cloth, warp and reed, and a second pass bends the picture through the glass buttons and optional rain. It draws only while something moves and only while on screen. Without WebGL2 the page shows a plain heading and buttons. With reduced motion on, the cloth is already finished and still.
