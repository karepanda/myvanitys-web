# MEMORY.md — MyVanitys Web

Durable project memory shared by coding agents. Keep this file concise and remove stale information.

## Current state
- React 18 SPA built with Vite 6 and served by Nginx in production.
- Authentication uses Google OAuth, JWTs, React context, and `localStorage.vanitys_auth`.
- Product catalog, vanity management, search, reviews, localization, and analytics consent are implemented.
- Vitest covers unit/component behavior; Playwright provides deterministic desktop and mobile visual regression tests.
- A scheduled GitHub Actions workflow (`security-scans.yml`) runs Gitleaks secret scanning and `npm audit` on push, pull requests, and daily.

## Decisions and rationale
- Keep server communication behind service adapters so components remain focused on UI behavior.
- Keep shared authentication, product, and modal state in `VanitysContext` to preserve the current application flow.
- Translate user-visible content through i18next while keeping routes and backend identifiers language-neutral.
- Treat environment values as build-time configuration because Vite embeds `VITE_*` values in the bundle.
- Treat product and review reads as page envelopes, normalizing `content` and keeping `page` ≥ 0 and `size` within 1–100. Catalog, vanity, collection-status and search load all pages through `fetchAllPages` (sequential, `size=100`, cap 10 pages/1000 items); truncation is only logged and a failed page aborts without partial data.
- Reviews require a bearer token and use `size` (not `limit`). `ProductPopup` loads them through `useReviews`; "Show more reviews" appends pages, keeps loaded reviews when the next page fails, and a request-id guard ignores stale responses. Guests do not call the endpoint and see a login message; `ReviewResponse` has no `userId`.
- Map 400/401/403/429 to localized `es`/`en` messages, surface `Retry-After` when present, and never render a failed load as an empty list.

## Lessons and pitfalls
- Do not replace backend errors with translation keys directly; map them through the centralized error utilities.
- Do not regenerate visual baselines unless a reviewed UI change is intentional.
- Session expiry must remove authentication state without clearing unrelated browser storage.
- `ProductCard` has no review count because `ProductResponse` no longer embeds reviews; `averageRating` still works.
- `ProductReviews.jsx` and `getUserReviews` are unused and point to endpoints that do not exist in the backend (`DELETE /products/{id}/reviews/{reviewId}`, `/user/reviews`); there are no pagination controls beyond "Show more reviews".

## Next steps
- Optionally rewrite git history to purge the rotated Google OAuth client secret; its two historical findings are fingerprint-suppressed in `.gitleaksignore`.

Update this file only when durable project state, decisions, lessons, or next steps change. Move permanent rules to `AGENTS.md`. Never add secrets, tokens, personal data, commit history, or routine task logs.
