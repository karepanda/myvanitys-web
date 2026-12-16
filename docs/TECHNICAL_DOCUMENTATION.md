# MyVanitys Web — Technical Documentation

> **Version:** 0.3.0 | **Last Updated:** 2026-07-05 

---

## 1. Overview

- **Purpose:** MyVanitys is a web application that allows beauty and cosmetics users to manage their personal "vanity" — a collection of products they own. Users can create, browse, search, review, and organize cosmetic products. The application supports Google OAuth2 authentication and provides a public product catalog alongside a private collection dashboard.
- **Key Features:**
  - Google OAuth2 authentication (login and register flows)
  - Product CRUD (create, read, update, delete) with color, brand, and category metadata
  - Public product catalog with "add to my vanity" functionality
  - Full-text product search with category and price-range filtering
  - Star-rating review system per product
  - Three-mode dashboard: "My Vanity", "Add Products", and "Search"
  - Cookie consent banner with session-level persistence
  - Responsive UI with Tailwind CSS and Framer Motion animations
  - Dockerized deployment with a multi-stage build (Vite → Nginx)

## 2. Tech Stack

| Layer                  | Technology                                          | Version  |
|------------------------|-----------------------------------------------------|----------|
| Runtime                | Node.js (via Vite dev server / Nginx in production) | 18.x     |
| Framework              | React                                               | ^18.3.1  |
| Build Tool             | Vite                                                | ^5.4.9   |
| Routing                | react-router-dom                                    | ^6.27.0  |
| Styling / UI           | Tailwind CSS + custom CSS modules                   | ^3.4.14  |
| Forms                  | react-hook-form                                     | ^7.54.0  |
| Animation              | framer-motion                                       | ^11.17.0 |
| Icons                  | react-icons                                         | ^5.3.0   |
| ID Generation          | uuid                                                | ^11.1.0  |
| Testing                | Vitest + Testing Library                            | ^2.1.3   |
| Coverage               | @vitest/coverage-v8                                 | ^2.1.3   |
| Linting                | ESLint + eslint-plugin-react                        | ^9.27.0  |
| CSS Processing         | PostCSS + Autoprefixer                              | ^8.4.47  |
| DOM Simulation (tests) | jsdom                                               | ^25.0.1  |

## 3. Prerequisites

- [ ] Node.js 18.x (see `engines` in [`package.json`](../package.json#L19))
- [ ] npm (lockfile at [`package-lock.json`](../package-lock.json))
- [ ] Docker and Docker Compose (for full-stack deployment)
- [ ] A Google Cloud OAuth2 Client ID (for authentication)

## 4. Setup & Installation

```bash
# 1. Clone the repository
git clone <repo-url>
cd myvanitys-web

# 2. Install dependencies
npm install

# 3. Configure frontend environment
cp .env.example .env

# 4. Start development server (Vite, port 5173)
npm start

# 5. (Optional) Full stack with Docker
docker compose up
```

## 5. Environment Variables

| Variable                 | Description                                                       | Default / Dev Value                      |
|--------------------------|-------------------------------------------------------------------|------------------------------------------|
| `VITE_API_URL`           | Base URL for the Spring Boot backend API                          | `http://localhost:8080/myvanitys/api/v1` |
| `VITE_GA_MEASUREMENT_ID` | Optional Google Analytics measurement ID                          | Empty                                    |
| `PORT`                   | Nginx listen port inside the container (Docker only)              | `80`                                     |
| `CSP_REPORT_ONLY`        | `true` emits `Content-Security-Policy-Report-Only`; `false` enforces | `true`                                 |
| `CSP_CONNECT_SRC`        | Extra space-separated `connect-src` origins for the CSP (e.g. the API origin) | Empty                            |
| `CSP_REPORT_URI`         | Optional `report-uri` endpoint to collect CSP violations          | Empty                                    |

Copy [`.env.example`](../.env.example) to `.env` and customize the values
locally. All `.env*` files are ignored except the example. Google OAuth client
ID, client secret, and callback URL are server-side configuration, not frontend
build variables. For the root Compose stack, supply `GOOGLE_CLIENT_SECRET`
through the shell or an ignored `.env` file so it is passed only to the API
container.

## 6. Project Structure

```
myvanitys-web/
├── index.html                     # Vite entry HTML
├── package.json                   # Dependencies and scripts
├── vite.config.js                 # Vite configuration
├── vitest.config.js               # Vitest configuration
├── tailwind.config.js             # Tailwind CSS theme (custom color palette)
├── postcss.config.js              # PostCSS plugins (Tailwind + Autoprefixer)
├── eslint.config.mjs              # ESLint flat config (js/recommended + react recommended)
├── Dockerfile                     # Multi-stage: Node 22 build → Nginx Alpine serve
├── nginx.conf.template            # Nginx config with envsubst for $PORT
├── docker-compose.yml             # Root: PostgreSQL + Spring Boot API + Frontend
├── railway.toml                   # Railway deployment config (Dockerfile builder)
├── .env.example                   # Safe frontend environment template
├── Docker/
│   ├── docker-compose.yml         # Alt: PostgreSQL + API + Frontend + specifications service
│   ├── nginx/                     # Nginx config overrides (directory present)
│   ├── letsencrypt/               # TLS certificates directory
│   └── wiremock/                  # WireMock stubs for Google OAuth2 simulation
│       ├── Dockerfile
│       ├── __files/               # JSON response fixtures (auth, userinfo)
│       ├── mappings/              # Request → response mappings
│       └── stubs/                 # Additional stub definitions
├── src/
│   ├── index.jsx                  # React entry point (ReactDOM.createRoot)
│   ├── index.css                  # Global styles (Tailwind directives + custom resets)
│   ├── reportWebVitals.js         # Web vitals reporting
│   ├── App/
│   │   ├── App.jsx                # Root component: VanitysProvider → BrowserRouter → AppContent
│   │   └── App.css
│   ├── Routes/
│   │   └── index.jsx              # Route definitions (/, /dashboard, /callback, /*)
│   ├── Pages/
│   │   ├── Home/
│   │   │   ├── Home.jsx           # Landing page: MainContent + CookieBanner
│   │   │   └── Home.css
│   │   └── UserDashboard/
│   │       ├── UserDashboard.jsx  # Auth-gated dashboard with WelcomePopup
│   │       └── UserDashboard.css
│   ├── components/
│   │   ├── Navbar/                # Top navigation: search bar, login/register buttons, user menu
│   │   ├── MainContent/           # Home page hero/content with illustrations
│   │   ├── Dashboard/             # Three-mode dashboard: my-vanity / add-products / search
│   │   ├── DashboardNavigation/   # Mode switcher tabs inside dashboard
│   │   ├── ProductCard/           # Editable product card with rating display
│   │   ├── NoProductCard/         # Empty state placeholder card
│   │   ├── ProductPopup/          # Product detail modal
│   │   ├── CreateProductPopup/    # Product creation form modal
│   │   ├── CreateReviewPopup/     # Star-rating review submission modal
│   │   ├── ProductReviews/        # Review list display component
│   │   ├── Categories/            # Category filter chips
│   │   ├── SortControl/           # Sort-order dropdown
│   │   ├── CookieBanner/          # GDPR cookie consent banner
│   │   ├── ConfirmationDialog/    # Generic confirmation modal
│   │   ├── DeleteModal/           # Product deletion confirmation
│   │   ├── MissingFieldsPopup/    # Error/warning/info popup
│   │   ├── WelcomePopup/          # First-time user welcome modal
│   │   ├── UserProfile/           # User profile display
│   │   ├── UserMessage/           # Inline user message/toast
│   │   ├── Notification/          # Temporary success notification (add/update/delete)
│   │   ├── Popup/                 # Reusable popup wrapper
│   │   ├── Modal/                 # Reusable modal overlay wrapper
│   │   ├── Form/                  # Reusable form base (react-hook-form)
│   │   ├── Login/                 # Login trigger button
│   │   ├── Register/              # Register trigger button
│   │   ├── Auth/
│   │   │   ├── AuthCallbackHandler.jsx  # OAuth2 callback: processes ?code= and ?state=
│   │   │   └── Auth.css
│   │   └── PageNotFound/          # 404 fallback page
│   ├── context/
│   │   └── index.jsx              # VanitysContext/VanitysProvider: global state, auth, product CRUD, UI flags
│   ├── hooks/
│   │   ├── index.js               # Barrel export for all hooks
│   │   ├── useFetch.js            # Generic authenticated fetch hook
│   │   ├── useFetchUserData.js    # Fetches /users/profile
│   │   ├── useFetchUserProducts.js# Fetches user's vanity products (re-fetches on trigger)
│   │   ├── usePublicProducts.js   # Public catalog with local search/filter (re-fetches on trigger)
│   │   ├── useProductSearch.js    # API-backed product search
│   │   ├── useReviews.js          # Review CRUD hook (load, add, update, delete)
│   │   └── useDeleteProduct.js    # Delete product with loading/error state
│   ├── services/
│   │   ├── auth/
│   │   │   ├── authService.js          # Orchestrates Google OAuth flow (login vs register)
│   │   │   ├── loginService.js         # POST /auth/google
│   │   │   └── registerService.js      # POST /auth/register
│   │   └── product/
│   │       ├── productFacade.js        # Facade aggregating all product operations
│   │       ├── adapters/
│   │       │   └── productApiAdapter.js # HTTP layer: get/post/put/delete with error handling
│   │       └── operations/
│   │           ├── createProductService.js
│   │           ├── readProductService.js
│   │           ├── updateProductService.js
│   │           ├── deleteProductService.js
│   │           ├── searchProductService.js
│   │           └── reviewService.js
│   ├── test/
│   │   ├── setupTests.js
│   │   ├── services/product/operations/
│   │   │   └── createProductService.test.js
│   │   └── utils/
│   │       └── dashboardProducts.test.js
│   ├── dev/                       # Development utilities (palette preview, initial state)
│   └── assets/                    # Static images (PNG): illustrations, icons
```

> Each directory/package is annotated with its role.

## 7. Architecture & Design Patterns

### Design Patterns Used

- **Facade Pattern:** [`productFacade.js`](../src/services/product/productFacade.js) provides a unified interface over six operation modules (create, read, update, delete, search, review), so consumers (context, hooks) never call the adapter directly.
- **Adapter Pattern:** [`productApiAdapter.js`](../src/services/product/adapters/productApiAdapter.js) abstracts the HTTP transport (fetch + headers + error handling) behind `get`, `post`, `put`, `delete` methods. All product operations use this adapter.
- **Context/Provider Pattern:** [`VanitysProvider`](../src/context/index.jsx) wraps the entire app and exposes auth state, UI modal flags, and all product CRUD functions via React Context. This avoids prop drilling across 20+ components.
- **Refresh Trigger Pattern:** Two integer state variables (`productsRefreshTrigger`, `publicProductsRefreshTrigger`) are incremented after mutations. Custom hooks (`useFetchUserProducts`, `usePublicProducts`) include them in their `useEffect` dependency arrays, causing automatic re-fetch without manual invalidation.
- **Strategy Pattern (Auth):** [`AuthCallbackHandler`](../src/components/Auth/AuthCallbackHandler.jsx) dispatches to `loginService` or `registerService` using the mode saved in session storage. OAuth `state` is an opaque backend-issued value, not the mode.

### [FRONTEND] Component Tree

```
<VanitysProvider>
  <BrowserRouter>
    <AppContent>
      ├── <Navbar>                          (hidden on /dashboard and /callback)
      │   ├── <Register> (Modal)            (conditional)
      │   ├── <Login> (Modal)               (conditional)
      │   ├── <CreateProductPopup> (Modal)   (conditional)
      │   └── <UserProfile>                 (conditional)
      ├── <AppRoutes>
      │   ├── path="/" → <Home>
      │   │   ├── <MainContent>
      │   │   └── <Modal><CookieBanner></Modal>  (conditional)
      │   ├── path="/dashboard" → <UserDashboard>
      │   │   ├── <WelcomePopup>             (conditional, new users)
      │   │   └── <Dashboard>
      │   │       ├── <DashboardNavigation>  (mode tabs)
      │   │       ├── mode=my-vanity:
      │   │       │   ├── <ProductCard>[]    or <NoProductCard>
      │   │       │   ├── <ProductPopup> (Modal)
      │   │       │   ├── <CreateReviewPopup> (Modal)
      │   │       │   ├── <DeleteModal> (Modal)
      │   │       │   └── <CreateProductPopup> (Modal)
      │   │       ├── mode=add-products:
      │   │       │   ├── <Categories>
      │   │       │   ├── <SortControl>
      │   │       │   └── <PublicProductCard>[]
      │   │       └── mode=search:
      │   │           └── <SearchedProductCard>[]
      │   ├── path="/callback" → <AuthCallbackHandler>
      │   └── path="/*" → <PageNotFound>
      └── <Modal><MissingFieldsPopup></Modal>  (global error overlay)
```

### [BACKEND] API Endpoints

> This is a **frontend-only** repository. The backend is a separate Spring Boot project (`../myvanitys-api`) referenced in [`docker-compose.yml`](../docker-compose.yml#L27). All endpoints below are **consumed** by this frontend — they are defined in the service layer files under [`src/services/`](../src/services/). The base URL is `${VITE_API_URL}`.

| Method | Path                                       | Description                                                   | Auth Required | Source File                                                                                 |
|--------|--------------------------------------------|---------------------------------------------------------------|---------------|---------------------------------------------------------------------------------------------|
| POST   | `/auth/google`                             | Google OAuth2 login — exchanges auth code for JWT token       | No            | [`loginService.js`](../src/services/auth/loginService.js#L24)                               |
| POST   | `/auth/register`                           | Google OAuth2 registration — creates new user account         | No            | [`registerService.js`](../src/services/auth/registerService.js#L29)                         |
| GET    | `/users/profile`                           | Fetch current user's profile data                             | Yes           | [`useFetchUserData.js`](../src/hooks/useFetchUserData.js#L18)                               |
| GET    | `/products`                                | List all products (with collection status when authenticated) | Optional      | [`readProductService.js`](../src/services/product/operations/readProductService.js#L12)     |
| GET    | `/products?page={page}&size={size}`        | Paginated product listing                                     | Optional      | [`readProductService.js`](../src/services/product/operations/readProductService.js#L155)    |
| GET    | `/products/{productId}`                    | Get a single product by ID                                    | Yes           | [`readProductService.js`](../src/services/product/operations/readProductService.js#L23)     |
| GET    | `/products/featured?limit={limit}`         | Get featured products                                         | Yes           | [`readProductService.js`](../src/services/product/operations/readProductService.js#L71)     |
| GET    | `/products/categories`                     | List all product categories                                   | Yes           | [`readProductService.js`](../src/services/product/operations/readProductService.js#L169)    |
| GET    | `/products/search?query={query}`           | Full-text product search (min 2 chars)                        | Yes           | [`searchProductService.js`](../src/services/product/operations/searchProductService.js#L40) |
| GET    | `/products/category/{categoryId}`          | Search products by category                                   | Yes           | [`searchProductService.js`](../src/services/product/operations/searchProductService.js#L73) |
| GET    | `/users/{userId}/products`                 | Get all products owned by a specific user                     | Yes           | [`readProductService.js`](../src/services/product/operations/readProductService.js#L45)     |
| POST   | `/products`                                | Create a new product (name, brand, categoryId, colorHex)      | Yes           | [`createProductService.js`](../src/services/product/operations/createProductService.js#L22) |
| POST   | `/products/{productId}/add-to-vanity`      | Add an existing product to the current user's vanity          | Yes           | [`readProductService.js`](../src/services/product/operations/readProductService.js#L131)    |
| PUT    | `/products/{productId}`                    | Update product details                                        | Yes           | [`updateProductService.js`](../src/services/product/operations/updateProductService.js#L14) |
| PUT    | `/products/{productId}/status`             | Toggle product active/inactive status                         | Yes           | [`updateProductService.js`](../src/services/product/operations/updateProductService.js#L32) |
| PUT    | `/products/{productId}/price`              | Update product price                                          | Yes           | [`updateProductService.js`](../src/services/product/operations/updateProductService.js#L48) |
| DELETE | `/products/{productId}`                    | Delete a product                                              | Yes           | [`deleteProductService.js`](../src/services/product/operations/deleteProductService.js#L13) |
| POST   | `/products/{productId}/reviews`            | Add a review (rating 1-5 + comment)                           | Yes           | [`reviewService.js`](../src/services/product/operations/reviewService.js#L31)               |
| GET    | `/products/{productId}/reviews`            | Get a page of reviews (page/size up to 100/sortBy)            | Yes           | [`reviewService.js`](../src/services/product/operations/reviewService.js#L50)               |
| PUT    | `/products/{productId}/reviews/{reviewId}` | Update a review (rating or comment)                           | Yes           | [`reviewService.js`](../src/services/product/operations/reviewService.js#L92)               |
| DELETE | `/products/{productId}/reviews/{reviewId}` | Delete a review                                               | Yes           | [`reviewService.js`](../src/services/product/operations/reviewService.js#L109)              |
| GET    | `/user/reviews`                            | Get current user's reviews (optional page/limit)              | Yes           | [`reviewService.js`](../src/services/product/operations/reviewService.js#L134)              |

### [FRONTEND] Product Page Reads

Product collection endpoints return a page envelope `{ content, page, size, totalElements, totalPages }`. The catalog, vanity, collection-status and search flows load **all** pages through [`fetchAllPages`](../src/utils/pagination.js):

- Requests are sequential with `size=100` (the API maximum) and stop after `MAX_PAGES = 10` (at most 1000 items).
- Truncation at the page cap is only reported with `console.warn`; it is not surfaced as an error.
- A failed page throws and no partial data is returned to the caller.

### [FRONTEND] Review Reads

`GET /products/{productId}/reviews` requires a bearer token and accepts `size` (not `limit`). [`ProductPopup`](../src/components/ProductPopup/ProductPopup.jsx) loads reviews through [`useReviews`](../src/hooks/useReviews.js):

- The first page is loaded when an authenticated product popup opens.
- "Show more reviews" appends the next page using the previous page metadata.
- If the next page fails, the already loaded reviews are kept and an inline retry is shown.
- A request-id guard ignores stale responses, for example after switching products.
- Guests never call the endpoint and see a login message instead.
- `ReviewResponse` has no `userId` field.

### [FRONTEND] Error Handling

- HTTP `400`, `401`, `403` and `429` are mapped to localized error messages in Spanish and English through [`errorMessages.js`](../src/utils/errorMessages.js).
- [`productApiAdapter`](../src/services/product/adapters/productApiAdapter.js) parses the `Retry-After` header and the shown message includes the wait time when the header is present.
- A failed load is never rendered as an empty list: the data hooks expose an error state with a retry action.

### Known Gaps

- [`ProductCard`](../src/components/ProductCard/ProductCard.jsx) has no review count because `ProductResponse` no longer embeds reviews; `averageRating` still works.
- [`ProductReviews.jsx`](../src/components/ProductReviews/ProductReviews.jsx) and `getUserReviews` are unused and target endpoints that do not exist in the backend (`DELETE /products/{id}/reviews/{reviewId}`, `/user/reviews`).
- There are no pagination controls beyond "Show more reviews".

## 8. Code Quality & Linting Standards

### Linter Configuration

- **Tool:** ESLint (flat config)
- **Config File:** [`eslint.config.mjs`](../eslint.config.mjs)
- **Key Rules / Plugins:**
  - `@eslint/js` — `js/recommended` base rules
  - `eslint-plugin-react` — flat recommended preset with `react.version: "detect"`
  - Custom overrides: `react/react-in-jsx-scope` set to `"off"` (React 17+ JSX transform), `react/jsx-uses-vars` set to `"error"`
  - Browser globals enabled (no Node.js globals in a source)

### IDE Integration

- **Recommended IDE:** VS Code (based on a workspace file at [`src/components/Notification/myvanitys-web.code-workspace`](../src/components/Notification/myvanitys-web.code-workspace))
- **Built-in Inspections:** ESLint covers JS/JSX; Tailwind CSS IntelliSense recommended for utility classes
- **Pre-commit Checks:** No pre-commit hooks (Husky, lint-staged, etc.) found in the repository

### Coding Conventions

1. **Component-per-folder with co-located CSS** — Each component resides in its own directory under [`src/components/`](../src/components/) with a matching `.css` file (and optionally `.responsive.css`), e.g. [`Navbar/Navbar.jsx`](../src/components/Navbar/Navbar.jsx) + [`Navbar/Navbar.css`](../src/components/Navbar/Navbar.css) + [`Navbar/Navbar.responsive.css`](../src/components/Navbar/Navbar.responsive.css).
2. **Service layer with facade** — All business logic lives in [`src/services/`](../src/services/), organized by domain (auth, product). Components and hooks never call `fetch` directly; they go through the facade or context functions.
3. **Centralized error handling** — Every async operation accepts an `errorHandler` parameter (instance of `ErrorHandler` from `src/utils/errorHandler.js`). Errors display in the global [`MissingFieldsPopup`](../src/components/MissingFieldsPopup/MissingFieldsPopup.jsx).
4. **Auth token in localStorage** — The JWT token and user object are persisted under the key `vanitys_auth`. The context autoloads this on mount via `loadSavedAuth()`, using locally decoded expiry (with a 30-day fallback) only to decide whether to restore the session.
5. **Bearer token prefix normalization** — [`createProductService.js`](../src/services/product/operations/createProductService.js#L7) auto-prepends `"Bearer "` if the token is missing it, while the adapter and other services expect the token already prefixed.

> **Security note — client-side JWT inspection is UX logic, not a security check.**
> The frontend decodes the JWT `exp` claim ([`getJwtExpiration()`](../src/utils/jwt.js#L7)) only to estimate when to stop restoring or using a locally cached session. It does **not** verify the JWT signature, issuer, or any other claim, and must not be treated as authentication or authorization. When `exp` cannot be read, the frontend applies a `Date.now() + 30 days` local fallback — in the OAuth callback ([`AuthCallbackHandler.jsx`](../src/components/Auth/AuthCallbackHandler.jsx)) and in [`context/index.jsx`](../src/context/index.jsx) `updateAuthData()` — so that 30-day value is only a local fallback, not a promise about the server-enforced token lifetime. The backend is authoritative: on every protected request, `JwtAuthenticationFilter` calls `TokenService.extractUserId()`, which reaches `JwtTokenGeneratorAdapter.parseToken()` to verify the signed token and its expiry, and rejects invalid or expired tokens with `401 Unauthorized`. A frontend route guard (e.g. [`ProtectedRoute`](../src/components/ProtectedRoute/ProtectedRoute.jsx)) or a client-side JWT library cannot replace backend verification — signing keys must never be shipped to the browser.

### Technical Debt Log

> No `TODO`, `FIXME`, `HACK`, `XXX`, `WORKAROUND`, or `BUG` comments were found in the codebase.

| ID | Date | Severity | Issue | Location | Status |
|----|------|----------|-------|----------|--------|
| —  | —    | —        | —     | —        | —      |

## 9. Testing

### Framework & Strategy

- **Frameworks:** Vitest (with jsdom for DOM simulation) and Playwright
- **Coverage Provider:** @vitest/coverage-v8
- **Coverage Target:** No explicit threshold configured
- **Test Types:**
  - Unit tests — [`src/test/services/product/operations/createProductService.test.js`](../src/test/services/product/operations/createProductService.test.js)
  - Utility tests — [`src/test/utils/dashboardProducts.test.js`](../src/test/utils/dashboardProducts.test.js)
  - Integration tests — [NOT FOUND IN REPO]
  - Visual regression tests — [`tests/e2e/visual`](../tests/e2e/visual)

### Key Commands

```bash
npm test                  # Run all tests (vitest run)
npm run test:coverage     # Run with coverage report (no watch mode)
npm run test:e2e:visual   # Compare desktop and mobile UI against visual baselines
npm run test:e2e:visual:report  # Open the latest Playwright HTML report
npx vitest run src/test/services/product/operations/createProductService.test.js  # Run a single test file
```

## 10. Deployment

### Containerization

- **Dockerfile:** ([`Dockerfile`](../Dockerfile)) Multi-stage build:
  1. **Stage 1 (build):** `node:22-alpine` — copies source, runs `npm ci`, injects build-time ARGs (`VITE_API_URL`, `VITE_GA_MEASUREMENT_ID`) as ENV, runs `npm run build` to produce static `dist/`.
  2. **Stage 2 (serve):** `nginx:alpine` — copies `dist/` to `/usr/share/nginx/html`, installs `gettext` for `envsubst`, then runs [`docker-entrypoint.sh`](../docker-entrypoint.sh), which substitutes `$PORT` and the CSP variables into the nginx templates and starts nginx.

- **Nginx Configuration:** ([`nginx.conf.template`](../nginx.conf.template) + [`security-headers.conf.template`](../security-headers.conf.template))
  - Listens on `${PORT}` (default 80).
  - Serves static files with a 1-year cache for JS/CSS/images.
  - SPA fallback: `try_files $uri $uri/ /index.html` so client-side routing works.
  - Security headers applied to HTML, assets and error responses: `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and a Content Security Policy.
  - The CSP is staged: [`docker-entrypoint.sh`](../docker-entrypoint.sh) emits `Content-Security-Policy-Report-Only` by default (`CSP_REPORT_ONLY=true`) and switches to the enforcing `Content-Security-Policy` header when `CSP_REPORT_ONLY=false`. The policy allowlists the app itself, Google Fonts, and consented Google Analytics (`googletagmanager.com` / `google-analytics.com`); the API origin is added to `connect-src` via `CSP_CONNECT_SRC`.
  - Gzip compression is enabled for text and JSON content types.
  - **No API proxy** — the frontend calls the backend directly via the absolute `VITE_API_URL` baked in at build time.

- **Orchestration:** Two `docker-compose.yml` files:
  - Root [`docker-compose.yml`](../docker-compose.yml): PostgreSQL 13 + Spring Boot API (from `../myvanitys-api`) + Frontend (this repo). Frontend maps port `5173→80`.
  - [`Docker/docker-compose.yml`](../Docker/docker-compose.yml): Same plus a `specifications` service (from `../myvanitys-specifications`). Frontend maps port `80→80` (production-style).

### Hosting

- **Platform:** Railway (configured via [`railway.toml`](../railway.toml) — uses Dockerfile builder, `ON_FAILURE` restart policy, max 10 retries, 1 replica)
- **CI/CD Pipeline:** [NOT FOUND IN REPO] — no GitHub Actions workflows or other CI config files present

### Build & Deploy Commands

```bash
npm run build             # Production build (vite build → dist/)
docker compose up         # Full stack startup (PostgresSQL + API + Frontend)
docker build -t myvanitys-web .   # Build frontend Docker image only
```

## 11. Authentication Flow

1. User clicks "Login" or "Register" in the [`Navbar`](../src/components/Navbar/Navbar.jsx).
2. [`authService.initiateGoogleAuth(mode)`](../src/services/auth/authService.js) saves `login` or `register` in `sessionStorage.myvanitys_oauth_mode`, then navigates to `GET {VITE_API_URL}/auth/oauth/start?mode=login|register`.
3. The API creates the OAuth transaction, sets its binding cookie, and redirects to Google. OAuth client configuration, random state, and PKCE belong to the backend.
4. After consent, Google redirects to `/callback?code=...&state=...`. [`AuthCallbackHandler`](../src/components/Auth/AuthCallbackHandler.jsx) reads `code`, opaque `state`, and any `error` before clearing the URL, before service or analytics calls. Callback analytics initialization also uses a query-free `page_location`.
5. The component retains the original mode in component state before `readAndClearAuthMode()` removes it from session storage. It dispatches by that mode, never by OAuth `state`:
   - `loginService.authenticate(code, state, errorHandler)` sends `POST /auth/google` with `{ code, state }`.
   - `registerService.register(code, state, errorHandler)` sends `POST /auth/register` with `{ authProvider: 'google', authCode: code, state, registrationDate }`.
   Both requests use `credentials: 'include'` to send the transaction cookie and omit the Authorization header. Local smoke tests require HTTPS or same-site frontend/API cookie settings.
6. A `400` returns only `{ restartRequired: true }`. The callback shows localized session-expired text and a "Try again" button; only clicking it starts a fresh transaction in the original mode. A login `401` offers a new registration flow instead of reusing the consumed code.
7. Login success saves `{ token, user, expiresAt }` through [`updateAuthData()`](../src/context/index.jsx) to context and `localStorage.vanitys_auth`, then navigates to `/dashboard`. Registration success shows the welcome popup and returns to the login flow.

## 12. Dashboard Modes

The [`Dashboard`](../src/components/Dashboard/Dashboard.jsx) component reads `?mode=` from the URL query string to render one of three views:

| Mode           | URL                            | Description                                               | Components                                                                         |
|----------------|--------------------------------|-----------------------------------------------------------|------------------------------------------------------------------------------------|
| `my-vanity`    | `/dashboard` (default)         | Authenticated user's product collection                   | `ProductCard`, `NoProductCard`, `ProductPopup`, `CreateReviewPopup`, `DeleteModal` |
| `add-products` | `/dashboard?mode=add-products` | Public catalog filtered to products not already in vanity | `Categories`, `SortControl`, public `ProductCard` with "add to vanity" button      |
| `search`       | `/dashboard?mode=search&q=...` | API search results                                        | Searched product cards via `useProductSearch` hook                                 |

## 13. WireMock (Local OAuth2 Simulation)

For offline development without a real Google OAuth2 backend, the repository includes WireMock stubs in [`Docker/wiremock/`](../Docker/wiremock/):

- **JSON fixtures:** Success/empty-product responses for the `/auth/google` endpoint, userinfo payloads
- **Mappings:** CORS preflight handling, happy-path auth flows with and without empty product lists
- **Stubs:** Token endpoint and userinfo endpoint simulations (Google's `oauth2/v4/token` and `oauth2/v3/userinfo`)

Build and run:
```bash
cd Docker/wiremock
docker build -t wiremock .
docker run -d -p 8080:8080 --name my-wiremock wiremock
```

## 14. Troubleshooting & Common Issues

| Symptom                                            | Likely Cause                                                      | Resolution                                                                                                           |
|----------------------------------------------------|-------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------|
| Blank page after `npm start`                       | Vite dev server runs on port 5173, not 3000 (old CRA port)        | Open `http://localhost:5173`                                                                                         |
| "No authorization code found" error on `/callback` | Visiting `/callback` directly without Google redirect             | Navigate to `/` and click Login/Register to initiate OAuth flow                                                      |
| API calls fail with CORS in development            | Backend not running or on different port                          | Ensure Spring Boot API is running on `localhost:8080` and `VITE_API_URL` is correctly set                            |
| Infinite loading after login                       | `authInitialized` flag stuck; `localStorage` has stale auth data  | Clear `localStorage.vanitys_auth` and `sessionStorage.welcomeShow`, then reload                                      |
| Cookie banner blocks buttons                       | Banner is visible; buttons are disabled until banner is dismissed | Click "Accept" on the cookie banner to close it                                                                      |
| Search returns no results                          | Query must be at least 2 characters                               | Enter at least 2 characters before searching                                                                         |
| Docker frontend can't reach API                    | API URL baked at build time with wrong value                      | Set `VITE_API_URL` build arg correctly (e.g., `--build-arg VITE_API_URL=https://api.myvanitys.com/myvanitys/api/v1`) |
