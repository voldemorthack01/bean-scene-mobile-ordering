# Bean Scene Mobile Ordering System

Internal staff-only mobile ordering platform for **Bean Scene** restaurant, built with an Expo React Native mobile/web client, a Node.js/Express REST API, and MongoDB Atlas. The system supports waitstaff, kitchen staff, and restaurant managers across Android tablets, phones, and web browsers.

## Live Deployment & Docs

- **Live REST API Health Check:** https://bean-scene-api.onrender.com/api/health
- **Interactive Swagger / OpenAPI Docs:** https://bean-scene-api.onrender.com/api-docs
- **Android APK Distribution:** Installable Android `.apk` builds (generated with Expo EAS) are published under GitHub Releases (`v1.0.0`).

## Key Features

### Staff Features
- **Authentication & Session Restore:** JWT-based login with persistent token restoration across app restarts.
- **Menu Browsing & Filtering:** Category tabs (`Entrées`, `Mains`, `Desserts`, `Drinks`, `Sides`, `Specials`), search filtering, case/accent-insensitive A–Z / Z–A custom sorting, and binary search exact-match lookup.
- **Dish Details & Cart Workflow:** Long-press dish details modal, interactive table picker (`M1`–`M10` Main, `O1`–`O10` Outside, `B1`–`B10` Balcony), and per-item dietary notes and special request highlighting.
- **Gestures & Responsive Layout:** Swipe-left gestures to remove cart items or mark kitchen orders as completed, plus adaptive portrait bottom tabs and landscape navigation rail with a 2-column kitchen order board.
- **Offline Caching & Connectivity Status:** Local menu caching via `AsyncStorage` paired with an automatic network status banner powered by `NetInfo`.

### Manager Features (RBAC-Protected)
- **Menu & Category Management:** Full CRUD for menu items and categories, live item availability toggles, and category-in-use deletion protection.
- **Staff Account Management:** Full CRUD for staff and manager accounts with password complexity enforcement and self-deletion safeguards.
- **Order Activity Reports:** Aggregated order KPIs and area/category breakdowns with local JSON file export and random-access read support via `expo-file-system`.

### Backend & Database Highlights
- **Express REST API:** Modular route/controller architecture with DTO response mappers, `helmet` security headers, and `bcryptjs` password hashing.
- **CORS Support:** Configurable origin handling with `OPTIONS` pre-flight support (`204`) for browser and Expo Web clients.
- **MongoDB Atlas & Mongoose Optimisation:** `.lean()` read queries on read endpoints, compound indexes (`{ status: 1, createdAt: -1 }` on orders and `{ categoryId: 1, name: 1 }` on menu items), and a 7-day TTL index (`expireAfterSeconds: 604800`) on `sessionLogs`.
- **OpenAPI 3.0 Documentation:** Swagger JSDoc annotations served interactively at `/api-docs` and as raw JSON at `/api-docs.json`.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile App** | React Native (`0.88.1`), Expo (`~58.1.1`), React (`19.3.0`), React Native Paper (`^5`), React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`), `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`, `expo-file-system`, `expo-font`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`, `@expo/vector-icons`, `react-native-web` |
| **REST API** | Node.js (`>=20.0.0`), Express (`^4.21.2`), Mongoose (`^8.9.5`), `jsonwebtoken` (`^9.0.2`), `bcryptjs` (`^2.4.3`), `cors` (`^2.8.5`), `helmet` (`^8.0.0`), `dotenv` (`^16.4.7`), `swagger-jsdoc` (`^6.2.8`), `swagger-ui-express` (`^5.0.1`) |
| **Database** | MongoDB Atlas |
| **Tooling & Deployment** | Nodemon (`^3.1.9`), Expo EAS (`eas.json` APK preview/production profiles), Render (API hosting) |

## Project Structure

```text
bean-scene-mobile-ordering/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── swagger.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── categoryController.js
│   │   │   ├── menuItemController.js
│   │   │   ├── orderController.js
│   │   │   ├── reportController.js
│   │   │   └── staffController.js
│   │   ├── dtos/
│   │   │   ├── categoryDto.js
│   │   │   ├── menuItemDto.js
│   │   │   ├── orderDto.js
│   │   │   └── staffDto.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── Category.js
│   │   │   ├── MenuItem.js
│   │   │   ├── Order.js
│   │   │   ├── SessionLog.js
│   │   │   └── StaffUser.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── categoryRoutes.js
│   │   │   ├── menuItemRoutes.js
│   │   │   ├── orderRoutes.js
│   │   │   ├── reportRoutes.js
│   │   │   └── staffRoutes.js
│   │   ├── scripts/
│   │   │   └── seed.js
│   │   ├── utils/
│   │   │   └── passwordValidator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── package.json
│   └── README.md
└── mobile-app/
    ├── assets/
    │   ├── fonts/
    │   └── images/
    ├── src/
    │   ├── api/
    │   │   ├── apiClient.js
    │   │   ├── menuApi.js
    │   │   ├── ordersApi.js
    │   │   ├── reportsApi.js
    │   │   └── staffApi.js
    │   ├── auth/
    │   │   ├── authService.js
    │   │   └── authStorage.js
    │   ├── components/
    │   │   ├── BeanSceneLogo.js
    │   │   ├── ErrorBoundary.js
    │   │   ├── MenuItemCard.js
    │   │   ├── OfflineBanner.js
    │   │   └── SwipeableRow.js
    │   ├── context/
    │   │   ├── AuthContext.js
    │   │   ├── CartContext.js
    │   │   └── NetworkContext.js
    │   ├── models/
    │   │   ├── MenuItemModel.js
    │   │   ├── OrderModel.js
    │   │   └── StaffUserModel.js
    │   ├── navigation/
    │   │   └── AppNavigator.js
    │   ├── screens/
    │   │   ├── CartScreen.js
    │   │   ├── LoginScreen.js
    │   │   ├── ManageMenuScreen.js
    │   │   ├── ManageStaffScreen.js
    │   │   ├── MenuScreen.js
    │   │   ├── OrdersScreen.js
    │   │   └── ReportsScreen.js
    │   ├── theme/
    │   │   └── beanSceneTheme.js
    │   └── utils/
    │       ├── cartUtils.js
    │       ├── menuAlgorithms.js
    │       └── reportFileStorage.js
    ├── .env.example
    ├── App.js
    ├── app.json
    ├── eas.json
    ├── index.js
    ├── package.json
    └── README.md
```

## Getting Started (Local Setup)

### Prerequisites
- Node.js `20+` and `npm`
- A MongoDB Atlas connection string (`MONGODB_URI`)
- Android Studio / Android emulator or Expo Go for mobile testing, and EAS CLI (`eas-cli`) if building an `.apk`

### 1. Backend Setup

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and configure your environment variables:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<db_username>:<db_password>@beanscenecluster.oofrjag.mongodb.net/
JWT_SECRET=your-jwt-secret
CORS_ORIGIN=*
```

Seed the database and start the development server:

```bash
npm run seed
npm run dev
```

The API will listen on `http://localhost:5000` (health check at `/api/health`, Swagger UI at `/api-docs`).

### 2. Mobile App Setup

```bash
cd mobile-app
npm install
```

Create `mobile-app/.env` (based on `mobile-app/.env.example`) and set `EXPO_PUBLIC_API_URL`:

```env
EXPO_PUBLIC_API_URL=https://bean-scene-api.onrender.com/api
```

For a local backend instead of the hosted Render API, point `EXPO_PUBLIC_API_URL` to `http://localhost:5000/api` (web), `http://10.0.2.2:5000/api` (Android emulator), or your machine's LAN IP (physical device).

Run the client:

```bash
npm run web
npm run android
```

To build an installable Android `.apk` using the EAS `preview` profile:

```bash
eas build -p android --profile preview
```

## Demo Test Accounts (Seeded)

Running `npm run seed` in `backend/` resets and populates sample categories, menu items, orders, and the following test accounts for assessment and testing:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| `Manager` | Alex Mercer | `manager@beanscene.com.au` | `Manager@123!` |
| `Staff` | Sam Taylor | `staff@beanscene.com.au` | `Staff@123!` |

## REST API Endpoints Summary

| Method | Route | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Check API and MongoDB connection status |
| `GET` | `/api-docs` | Public | Interactive Swagger / OpenAPI documentation |
| `POST` | `/api/auth/login` | Public | Authenticate staff or manager credentials and issue JWT |
| `GET` | `/api/auth/me` | Staff, Manager | Return the authenticated user profile |
| `GET` | `/api/categories` | Staff, Manager | List all menu categories |
| `GET` | `/api/categories/:id` | Staff, Manager | Get a single menu category by ID |
| `POST` | `/api/categories` | Manager | Create a new menu category |
| `PUT` | `/api/categories/:id` | Manager | Update an existing category by ID |
| `DELETE` | `/api/categories/:id` | Manager | Delete an unused category by ID |
| `GET` | `/api/menu-items` | Staff, Manager | List and filter menu items (`category`, `search`, `available`) |
| `GET` | `/api/menu-items/:id` | Staff, Manager | Get a single menu item by ID |
| `POST` | `/api/menu-items` | Manager | Create a new menu item |
| `PUT` | `/api/menu-items/:id` | Manager | Update an existing menu item by ID |
| `DELETE` | `/api/menu-items/:id` | Manager | Delete a menu item by ID |
| `GET` | `/api/orders` | Staff, Manager | List orders with optional `status` and `tableNumber` filters |
| `GET` | `/api/orders/:id` | Staff, Manager | Get a single order by ID |
| `POST` | `/api/orders` | Staff, Manager | Create a new table order (`M1`–`M10`, `O1`–`O10`, `B1`–`B10`) |
| `PUT` | `/api/orders/:id` | Staff, Manager | Update order status (`in-progress`, `completed`), notes, or items |
| `DELETE` | `/api/orders/:id` | Manager | Delete an order by ID |
| `GET` | `/api/staff` | Manager | List all staff and manager accounts |
| `GET` | `/api/staff/:id` | Manager | Get a single staff account by ID |
| `POST` | `/api/staff` | Manager | Create a new staff or manager account |
| `PUT` | `/api/staff/:id` | Manager | Update an existing staff account by ID |
| `DELETE` | `/api/staff/:id` | Manager | Delete a staff account by ID |
| `GET` | `/api/reports/orders` | Manager | Get aggregated order activity KPIs and breakdowns (`from`, `to`) |

## Design & Coding Standards

- **Bean Scene Corporate Style Guide:** Brand palette (`#083944` Dark Blue, `#2F6672` Mid Blue, `#4AA1B5` Light Blue, `#EBC136` Gold, `#F8E8B5` Pale Gold) with `Tangerine` for the login title and `Open Sans` for headings and body typography.
- **Accessibility:** Minimum `13px` body text and WCAG 2.0 AA colour contrast across light and dark surfaces.
- **Code Style & Documentation:** JavaScript Standard Style (2-space indentation, single quotes, no semicolons) with JSDoc comments on public functions, models, DTOs, controllers, and route definitions.

## Author

**Amir Sharabiani** — TAFE NSW (ICT50220 Diploma of Advanced Programming)
