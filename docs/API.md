# API

Base path `/api/v1`. JSON in and out. Every response has an `x-request-id` header.

## Public

| Route | Returns |
| --- | --- |
| `GET /products` | A page of products |
| `GET /products/{slug}` | One product with photos, options, weaver and designer |
| `GET /weavers`, `GET /weavers/{slug}` | Weavers; the single record includes products |
| `GET /designers`, `GET /designers/{slug}` | Designers; the single record includes products |
| `GET /categories` | Active categories |

`GET /products` accepts `query`, `category`, `craft`, `state`, `weaver`, `designer` (comma-separated for several), `minPrice`, `maxPrice`, `available=true`, `sort` (`newest`, `price_asc`, `price_desc`), `page` and `pageSize` (up to 100). `GET /weavers` accepts `query`, `craft`, `location` and paging.

```json
{ "items": [], "page": 1, "pageSize": 24, "total": 0 }
```

## Admin

All need the `admin_session` cookie, or `Authorization: Bearer <token>`.

| Route | Does |
| --- | --- |
| `POST /admin/login`, `POST /admin/logout` | Start or end a session |
| `GET /admin/metrics` | Dashboard counts |
| `POST /admin/media` | Upload one photo: multipart `file` and `altText` |
| `GET`, `POST /admin/{entity}` | List or create |
| `GET`, `PATCH /admin/{entity}/{id}` | Read or edit. `PATCH` changes only the fields sent. |
| `POST /admin/{entity}/{id}/publish`, `/unpublish`, `/archive` | Change status |

`{entity}` is `weavers`, `designers`, `products` or `categories`. Categories use `isActive` instead of a status.

## Errors

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "This weaver cannot be published yet.", "fields": { "location": "Location is required." }, "requestId": "req_..." } }
```

| Status | When |
| --- | --- |
| 400 | A field is missing or wrong; see `fields` |
| 401 | Not signed in |
| 404 | Not found, or not published |
| 409 | SKU already used, or the change would break a published link |
| 413, 415 | Photo too large, or not a JPG, PNG or WebP |
| 429 | Too many sign-in attempts |
