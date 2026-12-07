# Bean Scene Mobile App

Expo React Native client (with React Native Paper v5) for the Bean Scene Mobile Ordering System. Runs on Android tablets/phones and Expo Web, supporting staff ordering, kitchen order tracking, offline menu caching, and manager administration.

## Prerequisites

- Node.js `20+`
- `npm`
- Android Studio / Android emulator or Expo Go for mobile testing
- EAS CLI (`eas-cli`) if building standalone `.apk` binaries

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file from `.env.example`:

```bash
cp .env.example .env
```

3. Set the API base URL in `.env`:

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_API_URL` | Base URL of the Bean Scene REST API | `https://bean-scene-api.onrender.com/api` |

> When testing against a local backend instead of Render, use `http://localhost:5000/api` for Expo Web, `http://10.0.2.2:5000/api` for the Android emulator, or `http://<your-lan-ip>:5000/api` for a physical device.

## Available npm Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `npm start` | `expo start` | Start the Expo Metro development server |
| `npm run android` | `expo start --android` | Launch on a connected Android device or emulator |
| `npm run ios` | `expo start --ios` | Launch on an iOS simulator (macOS) |
| `npm run web` | `expo start --web` | Launch the app in a web browser |

## Building an Android APK (EAS)

The `preview` build profile in `eas.json` outputs an installable `.apk` configured against the hosted Render API:

```bash
eas build -p android --profile preview
```

## Demo Test Accounts (Seeded Backend)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| `Manager` | Alex Mercer | `manager@beanscene.com.au` | `Manager@123!` |
| `Staff` | Sam Taylor | `staff@beanscene.com.au` | `Staff@123!` |
