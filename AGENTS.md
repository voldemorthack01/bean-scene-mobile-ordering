# AGENTS.md — Bean Scene Mobile Ordering System

## 1. Project Overview
Internal staff-only mobile ordering system for **Bean Scene** restaurant (developed under Gelos Enterprises standards for TAFE NSW ICT50220).
- `backend/`: Node.js + Express REST API + Mongoose (MongoDB Atlas)
- `mobile-app/`: React Native + Expo (JavaScript) + React Native Paper
- `assets/`: Official Bean Scene logos (SVG/PNG) and fonts (Open Sans, Tangerine)
- `docs/`: `PRD.md` (requirements) and `TASKS.md` (task tracker)

## 2. Locked Tech Stack & Compatibility Rules
- **Language:** JavaScript (ES6+) for both `backend/` and `mobile-app/`. Do NOT convert to TypeScript.
- **Backend:** Node.js, Express, Mongoose, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`, `helmet`, `swagger-jsdoc`, `swagger-ui-express`.
- **Mobile:** Expo (`create-expo-app --template blank`), React Native, **React Native Paper v5** (install stable `react-native-paper@^5` — do NOT install v6 alpha), React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`), `@react-native-async-storage/async-storage`, `expo-file-system`, `@react-native-community/netinfo`, `react-native-gesture-handler`, `expo-font`, `react-native-svg`.
- **Expo Packages:** Always install Expo/RN native packages with `npx expo install <pkg>` so versions match the installed Expo SDK.
- **Expo FileSystem (SDK 54+ / 58):** Use the modern object-oriented `File` and `Paths` API from `expo-file-system` (`new File(Paths.document, 'filename.json')`, `file.write(...)`, `file.text()`), NOT deprecated legacy string-URI functions.
- **Web + Android Compatibility:** Keep mobile code compatible with both Android (emulator/device) and Expo Web (used to demonstrate CORS pre-flight `OPTIONS` in Chrome DevTools). Guard native-only file-system calls with a clean web fallback if `Platform.OS === 'web'`.

## 3. Coding & Authenticity Standards (Gelos Coding Guidelines)
- Follow **JavaScript Standard Style** (2-space indent, single quotes, no semicolons, clear camelCase/PascalCase naming).
- Document all public functions, classes, DTOs, services, and Express routes with clean **JSDoc** comments (`@param`, `@returns`).
- Write clean, readable, student-level production code:
  - NO bloated abstractions, unused files, or over-engineered patterns.
  - NO obvious AI-style inline narration comments (e.g., `// Loop through items` or `// Return response`). Keep comments meaningful (JSDoc + short "why" notes only where needed).
  - Never hardcode secrets or MongoDB URIs — always load from `backend/.env` and keep `.env` in `.gitignore`.

## 4. Bean Scene Brand Tokens (Strict)
- Primary Colours:
  - Bean Dark Blue: `#083944` (headers, body text, sub-headings)
  - Bean Mid Blue: `#2F6672` (secondary headings, accents)
  - Bean Light Blue: `#4AA1B5` (main headings, primary buttons)
  - White: `#FFFFFF` (cards, surfaces)
- Secondary Colours (use sparingly):
  - Bean Gold: `#EBC136` (Manager badges, offline banner)
  - Bean Pale Gold: `#F8E8B5` (dietary/special request highlights)
  - Bean Dark Gold: `#CC9E09` (accent borders)
  - Bean Light Grey: `#E0E0E0` (borders, dividers)
- Typography:
  - `Tangerine` ONLY for the main Login screen title ("Bean Scene Ordering")
  - `Open Sans Light` for headings
  - `Open Sans` Regular/SemiBold/Bold for body copy (minimum `13px`, WCAG 2.0 AA contrast)
- Logos:
  - Secondary transparent logo on dark `#083944` backgrounds; Primary transparent logo on light backgrounds.
  - Minimum width: `120px` (mobile), `150px` (tablet) with whitespace padding.

## 5. Agent Execution Rules
1. Implement **ONLY the single task requested** from `docs/TASKS.md`. Stop immediately when that task is done.
2. Read only the specific files relevant to the current task.
3. Update the task status in `docs/TASKS.md` when finished and list exact verification steps I should run myself.
4. Do NOT write automated test suites unless explicitly requested in the task.
5. Do NOT auto-commit to Git; I will review the diff and commit manually.
6. NEVER run recursive file listings (`Get-ChildItem -Recurse` / `find`) on `backend/`, `mobile-app/`, or the repo root because `node_modules` is inside OneDrive. Only list inside `backend/src/` or `mobile-app/src/`.