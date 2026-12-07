# TASKS.md — Implementation Roadmap & Evidence Tracker

Status key: `[ ]` Pending | `[-]` In Progress | `[x]` Complete

## Phase 1 — Backend REST API & MongoDB Atlas (`backend/`)
- [x] **Task 1.1: Backend Scaffold, MongoDB Atlas Connection & Mongoose Models**
  - Initialise `backend/package.json`, `.env.example`, Express app (`src/app.js`, `src/server.js`), CORS (explicit `OPTIONS` pre-flight), Helmet, graceful `SIGINT` DB close.
  - Create Mongoose models (`StaffUser`, `Category`, `MenuItem` with `Decimal128` + embedded `metadata` + `{ categoryId: 1, name: 1 }` index, `Order` with `{ status: 1, createdAt: -1 }` sort index, `SessionLog` with TTL index).
  - Create `src/scripts/seed.js` seeding 1 Manager, 1 Staff user, all 6 categories, 12+ realistic menu items (including accented `"Entrées"` items), and sample orders.
  - *Evidence unlocked:* 3.1.1, 3.1.3, 3.1.5, 3.1.7, 3.1.8, 3.1.9, 3.1.18, 3.2.11.
- [x] **Task 1.2: Auth, JWT Security, RBAC Middleware & DTO Layer**
  - Build `src/dtos/` (`staffDto.js`, `categoryDto.js`, `menuItemDto.js`, `orderDto.js`).
  - Build `src/middleware/authMiddleware.js` (`authenticateToken`, `requireManager`), `src/middleware/errorHandler.js`, and password complexity validator.
  - Implement `/api/auth/login` (writes `SessionLog` for TTL proof) and `/api/auth/me`.
  - *Evidence unlocked:* 3.2.17, 3.2.19.
- [x] **Task 1.3: Categories & Menu Items CRUD Endpoints**
  - Implement `GET/POST/PUT/DELETE` for `/api/categories` and `/api/menu-items` (single + multiple, query filtering, Manager-only writes, clean `400`/`404` on bad or missing IDs).
  - *Evidence unlocked:* 3.1.10–3.1.17, 3.2.16, 3.2.17.
- [x] **Task 1.4: Orders CRUD, Staff CRUD & Reports Aggregation Endpoints**
  - Implement `/api/orders` (table validation `M1`–`B10`, auto area mapping, total calculation, status updates), `/api/staff` (Manager-only), and `/api/reports/orders` (MongoDB aggregation pipeline).
  - *Evidence unlocked:* 3.2.15, 3.2.16, 3.2.19.
- [x] **Task 1.5: Swagger/OpenAPI Documentation (`/api-docs`) & Render Deployment Prep**
  - Add JSDoc `@swagger` OpenAPI 3.0 specs for all endpoints and schemas, mount `/api-docs`, verify every endpoint + `404` in Swagger UI and Postman, and verify `npm start` works cleanly for Render deployment.
  - *Evidence unlocked:* 3.2.26, 3.2.27, 4.3.

## Phase 2 — Mobile App Core Architecture (`mobile-app/`)
- [x] **Task 2.1: Expo App Init, Bean Scene Theme, Fonts & Logo Component**
  - Scaffold Expo blank JS project in `mobile-app/`, install React Native Paper v5 + Navigation + required Expo packages via `npx expo install`.
  - Copy Bean Scene fonts (`OpenSans`, `Tangerine`) and logos from `../assets/` into `mobile-app/assets/`.
  - Create `src/theme/beanSceneTheme.js`, `src/components/BeanSceneLogo.js`, `src/components/ErrorBoundary.js`, and font loading in `App.js`.
  - *Evidence unlocked:* 3.2.1, 3.2.2, 3.2.10.
- [x] **Task 2.2: OOP Models, Modular Utils (Custom Sort, Binary Search, Pass-by-Reference), API Client & Auth**
  - Create OOP classes in `src/models/`: `MenuItemModel.js`, `OrderModel.js`, `StaffUserModel.js`.
  - Create `src/api/apiClient.js` (class with base URL, timeout, retry, AbortController, JWT injection) + resource APIs (`menuApi.js`, `ordersApi.js`, `staffApi.js`, `reportsApi.js`).
  - Create `src/auth/authStorage.js` (`AsyncStorage`) and `src/auth/authService.js`.
  - Create `src/utils/menuAlgorithms.js` (`sortMenuItemsByName` accent/case-insensitive + `binarySearchMenuItemByName`) and `src/utils/cartUtils.js` (`addOrUpdateCartItem` demonstrating pass-by-reference).
  - *Evidence unlocked:* 3.2.7, 3.2.8, 3.2.9, 3.2.12, 3.2.13, 3.2.14, 3.2.21.
- [x] **Task 2.3: Auth Context, Network/Offline Context, AppState Lifecycle & Responsive Navigation Shell**
  - Build `AuthContext.js` and `NetworkContext.js` (`NetInfo` listener + `AppState` listener with proper unsubscribe cleanup).
  - Build `OfflineBanner.js` (`#EBC136`) and responsive navigation shell switching between Bottom Tabs (Portrait/Phone) and Left Navigation Rail (Landscape/Tablet) using `useWindowDimensions()`, dynamically hiding Manager routes from Staff.
  - Build `LoginScreen.js`.
  - *Evidence unlocked:* 3.2.4, 3.2.6, 3.2.11.

## Phase 3 — Mobile App Feature Screens (`mobile-app/`)
- [ ] **Task 3.1: Menu Browse, Search, Offline Cache & Long-Press Detail Modal**
  - Build `MenuScreen.js` with category chips, custom A–Z sort toggle, search bar using `binarySearchMenuItemByName` + filter, pull-to-refresh, `AsyncStorage` offline cache fallback, responsive 1-col / multi-col grid, and long-press ingredient/allergen modal.
  - *Evidence unlocked:* 3.2.5, 3.2.6, 3.2.12, 3.2.13, 3.2.21.
- [ ] **Task 3.2: Order Builder / Cart Screen & Live Kitchen Orders Queue (with Swipe Gestures)**
  - Build `CartScreen.js` (Area tabs + `M1`–`B10` table selector, quantity steppers, per-item dietary/special requests, swipe-left remove, submit order).
  - Build `OrdersScreen.js` (`In-Progress` / `Completed` tabs in portrait, 2-col kitchen board in landscape, `#F8E8B5` highlighted special requests, swipe-left to mark completed, pull-to-refresh, `AppState` auto-refresh).
  - *Evidence unlocked:* 3.2.4, 3.2.5, 3.2.15.
- [ ] **Task 3.3: Manager Screens — Menu/Category CRUD, Staff CRUD & Reports + Local File System**
  - Build `ManageMenuScreen.js` (add/edit/delete menu items & categories + availability switch).
  - Build `ManageStaffScreen.js` (add/edit/delete staff accounts + password policy feedback).
  - Build `ReportsScreen.js` (KPI cards, area/category breakdown, and `src/utils/reportFileStorage.js` using `expo-file-system` `File`/`Paths` to write & read `bean_scene_order_report.json` on disk).
  - *Evidence unlocked:* 3.2.15, 3.2.19, 3.2.20.

## Phase 4 — Evidence Capture, Deployment & APK Release
- [ ] **Task 4.1: Deploy Backend to Render + Verify CORS Pre-Flight & Swagger**
  - Deploy `backend/` to Render with Atlas `MONGODB_URI` & `JWT_SECRET`, point `mobile-app` API base URL to Render, capture Expo Web CORS `OPTIONS` pre-flight screenshot in DevTools.
  - *Evidence unlocked:* 3.2.18, 4.3.
- [ ] **Task 4.2: MongoDB Compass Evidence, Debugging & Bug/Optimisation Log**
  - Capture all MongoDB Compass / `mongosh` screenshots (3.1.1–3.1.22), VS Code breakpoint debug screenshot (3.2.23), Postman/DevTools debug screenshot (3.2.22), 3 before/after bug fixes (3.2.24), and 2 before/after optimisations (3.2.25).
- [ ] **Task 4.3: Emulator + Motorola Phone Testing & Expo EAS APK Release**
  - Configure `eas.json` (`"buildType": "apk"` under `preview`), run `eas build --platform android --profile preview`, install APK on Android Tablet AVD + Motorola phone, publish APK on GitHub Releases, complete Testing Checklist (4.4), and record audio walkthrough video.
  - *Evidence unlocked:* 4.1, 4.2, 4.4, 5.1, 5.2.