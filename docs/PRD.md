# PRD — Bean Scene Mobile Ordering System

## 1. Goal & Scope
Build the internal **Bean Scene Mobile Ordering System** (MongoDB Atlas + Node.js/Express REST API + Expo React Native mobile app) for Android tablets (small waitstaff tablets & large kitchen/manager tablets) and phones, supporting portrait and landscape orientations. No public guest ordering is allowed.

## 2. User Roles & RBAC
- **Staff:** Login, browse/search menu (including offline cached view), place orders for tables, view orders, and update order status (`in-progress` / `completed`). Manager screens and API endpoints MUST be hidden and blocked (`403 Forbidden`).
- **Manager:** All Staff permissions PLUS CRUD for Menu Items, CRUD for Categories, CRUD for Staff Accounts, and Order Activity Reports (with JSON file export).

## 3. Core Data Models (MongoDB Atlas via Mongoose)
1. **StaffUser (`staffUsers`)**
   - `firstName` (String), `lastName` (String), `email` (String, unique, indexed), `passwordHash` (String, bcrypt), `role` (`'Staff' | 'Manager'`), `isActive` (Boolean), `createdAt` (Date).
   - Password policy on create/update: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number, 1 symbol.
2. **Category (`categories`)**
   - `name` (String, unique), `description` (String), `displayOrder` (Number).
   - Default seeded categories: `Entrées`, `Mains`, `Desserts`, `Drinks`, `Sides`, `Specials`.
3. **MenuItem (`menuItems`)**
   - `name` (String), `description` (String, includes ingredients), `price` (Decimal128 / Number — store as `Decimal128` in MongoDB for BSON type variety and format to Number in DTO), `categoryId` (ObjectId ref `Category`), `photoUrl` (String, optional), `dietaryFlags` (Array of Strings: `Gluten Free`, `Vegetarian`, `Vegan`, `Dairy Free`, `Nut Allergen`), `isAvailable` (Boolean), `metadata` (Embedded Object: `{ prepTimeMins: Number, spiceLevel: String }`), `createdAt` (Date).
   - Non-`_id` compound index: `{ categoryId: 1, name: 1 }`.
4. **Order (`orders`)**
   - `tableNumber` (String, validated against `M1`–`M10`, `O1`–`O10`, `B1`–`B10`), `area` (`'Main' | 'Outside' | 'Balcony'`, auto-derived from table prefix), `items` (Array of embedded objects: `{ menuItemId, name, unitPrice, quantity, dietaryNotes, specialRequest }`), `notes` (String), `status` (`'in-progress' | 'completed'`), `totalPrice` (Number), `createdBy` (ObjectId ref `StaffUser`), `createdAt` (Date).
   - Compound sort key index: `{ status: 1, createdAt: -1 }`.
5. **SessionLog (`sessionLogs`) — for TTL Index Requirement (3.1.7)**
   - `staffId` (ObjectId), `email` (String), `action` (String), `createdAt` (Date with TTL index `expireAfterSeconds: 604800` — 7 days).

## 4. REST API Requirements (`backend/`)
- **DTO Layer (`backend/src/dtos/`):** Transform Mongoose documents to clean DTO objects (strip `passwordHash`, flatten `Decimal128` to number, map `_id` to `id`, prevent over-posting).
- **Endpoints:**
  - `GET /api/health` (public status check)
  - `POST /api/auth/login`, `GET /api/auth/me`
  - `GET/POST/PUT/DELETE /api/categories` (+ `:id`)
  - `GET/POST/PUT/DELETE /api/menu-items` (+ `:id`, query `?category=&search=&available=`)
  - `GET/POST/PUT/DELETE /api/orders` (+ `:id`, query `?status=&tableNumber=`)
  - `GET/POST/PUT/DELETE /api/staff` (+ `:id`) — Manager only
  - `GET /api/reports/orders` — Manager only (MongoDB aggregation pipeline returning `totalOrders`, `inProgressCount`, `completedCount`, `totalRevenue`, `byArea`, `byCategory`)
- **HTTP Status Codes:** Return accurate `200`, `201`, `400` (validation/invalid ObjectId), `401` (missing/invalid JWT), `403` (Staff hitting Manager route), `404` (record not found), `409` (duplicate email/category), `500`.
- **CORS:** Explicitly enable CORS allowing cross-origin requests + `OPTIONS` pre-flight responses with `Authorization` and `Content-Type` headers.
- **Swagger/OpenAPI:** Interactive docs at `/api-docs` with Bearer JWT auth support matching every endpoint and schema.

## 5. Mobile App Screens & Mandatory Assessment Criteria (`mobile-app/`)
- **Screens (7 total):**
  1. `LoginScreen` (Staff & Manager login, role-based routing)
  2. `MenuScreen` (Search, category chips, custom A–Z sort toggle, offline banner, responsive 1-col portrait / 2–3-col landscape grid, long-press detail modal, pull-to-refresh)
  3. `CartScreen` (Area tabs + `M1`–`B10` table picker, quantity steppers, dietary/special request per item, swipe-left remove, order notes, submit order)
  4. `OrdersScreen` (`In-Progress` / `Completed` filter or 2-col landscape kitchen board, swipe-left or tap to mark completed, `#F8E8B5` highlighted special requests, pull-to-refresh)
  5. `ManageMenuScreen` (Manager only — Menu Items & Categories CRUD + availability switch)
  6. `ManageStaffScreen` (Manager only — Staff accounts CRUD + password validation)
  7. `ReportsScreen` (Manager only — KPI cards, area breakdown, "Export Report JSON" & "Read Last Exported Report" buttons using `expo-file-system`)
- **Mandatory Technical Evidence Criteria (must be cleanly built into the app):**
  - **API Client + Auth Structure (teacher pattern):** `src/api/apiClient.js` (base URL, timeout, retry, error handling, JWT header), resource API modules (`menuApi.js`, `ordersApi.js`, `staffApi.js`, `reportsApi.js`), `src/auth/authService.js`, `src/auth/authStorage.js`.
  - **3+ OOP Classes (3.2.7):** `MenuItemModel`, `OrderModel`, `StaffUserModel` in `src/models/` + `ApiClient` class in `src/api/apiClient.js`.
  - **Modular Programming + Pass-by-Reference (3.2.8):** Dedicated `src/utils/` modules including `addOrUpdateCartItem(cartDraft, menuItem, options)` which mutates the passed `cartDraft` object/array by reference (clearly documented in JSDoc).
  - **Custom Sort (3.2.12):** Case-insensitive, accent-insensitive sort (`sortMenuItemsByName`) using `localeCompare` with `{ sensitivity: 'base' }` so `"Entrées"` sorts cleanly alongside `"Eggs"`/`"Espresso"`.
  - **Complex Search (3.2.13):** `binarySearchMenuItemByName(sortedItems, targetName)` performing a genuine binary search on a sorted array of `MenuItemModel` objects (used for exact lookup + highlighted match in Menu search).
  - **3+ Non-UI Events (3.2.4):** (1) `NetInfo.addEventListener` network connectivity listener, (2) `AppState.addEventListener` lifecycle listener (refreshes orders when returning to foreground), (3) async API timeout/error callbacks.
  - **3+ Gestures (3.2.5):** (1) Tap (chips/buttons/tables), (2) Swipe-left via `react-native-gesture-handler` (mark order complete / remove cart item), (3) Long-press on menu cards (open full ingredients/allergens modal) + Pull-to-refresh on lists.
  - **Auto-rotation & Auto-resizing (3.2.6):** `useWindowDimensions()` switching between Portrait (1-col + bottom tabs) and Landscape/Tablet (multi-col grid / 2-col split + side navigation rail).
  - **Local Database (3.2.21):** `AsyncStorage` caching menu items, categories, and auth token/session.
  - **Random-Access File System (3.2.20):** `expo-file-system` writing and reading `bean_scene_order_report.json` (and optional offline cache backup) on device disk.
  - **Memory Management (3.2.11):** Explicit cleanup in `useEffect` (`unsubscribe()` for `NetInfo`/`AppState`, `AbortController.abort()` on unmounted fetches, and clean MongoDB shutdown on `SIGINT`/`SIGTERM`).