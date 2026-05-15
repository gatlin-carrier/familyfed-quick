# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install        # install dependencies
npm start          # expo start (Metro bundler + QR code)
npm run ios        # expo start --ios
npm run android    # expo start --android
```

There is no test runner, linter, or build script configured. The project runs via Expo Go (Expo SDK 51).

## Architecture

FamilyFed Quick is an Expo/React Native mobile client (JavaScript, no TypeScript) for a
family meal-planning system. It is a **thin client**: nearly all state and business logic
live on a separate backend HTTP server. The app holds almost no local state beyond UI.

### Backend connection

- All server communication goes through `apiFetch(path, options)` in [src/api.js](src/api.js),
  which prepends a base URL to every request.
- The base URL is user-configurable and persisted in `AsyncStorage` under the key
  `@familyfed_base_url`. Default: `http://192.168.5.28:3710` (a LAN address — the backend
  is expected to run on the local network). It is cached in-module after first read.
- The backend exposes a REST-ish API under `/api/*` (meal-plans, recipes, shopping-lists,
  pantry, equipment, freezer, first-foods, allergens, cook-history, leftovers, adult-goals,
  child-profile, llm-configs, settings, barcode, batch-streak). Screens own their own
  fetch/loading/error logic — there is no shared data layer or cache beyond `apiFetch`.

### Streaming recipe generation

[src/components/GeneratePanel.jsx](src/components/GeneratePanel.jsx) generates recipes via
an SSE stream from `POST /api/recipes/generate`. It uses `XMLHttpRequest` with `onprogress`
(not `fetch`) because React Native's `fetch` does not support `ReadableStream.getReader()`.
The stream is parsed by splitting `responseText` on `\n\n` and reading `data: ` lines.
Use this same XHR pattern for any new streaming endpoints.

### Navigation

[App.js](App.js) defines the entire navigation tree:
- A bottom `Tab.Navigator` with five primary tabs (Dashboard, Recipes, Plan, Shopping,
  Pantry) plus a sixth "More" tab.
- The More tab is a `MoreStack` (`createNativeStackNavigator`) wrapping `MoreScreen` plus
  secondary screens: First Foods, Allergens, Cook History, AI Model Settings, Notifications.
- New top-level destinations go in one of these two navigators in `App.js`.

### Layout conventions

- `src/screens/*.jsx` — full-screen tab/stack destinations.
- `src/components/*.jsx` — reusable UI and modals (e.g. `RecipeModal`, `GeneratePanel`,
  `CookMode`, `BarcodeScanner`, `Toast`).
- All files use the `.jsx` extension except `App.js`, `src/api.js`, and `src/theme.js`.

### Theming

[src/theme.js](src/theme.js) exports `colors`, `radius`, and `spacing` tokens. The app is
dark-mode only (`userInterfaceStyle: dark` in [app.json](app.json), background `#06040F`,
accent `#7C6FF7`). Use these tokens rather than hard-coding values; the `NavigationContainer`
theme in `App.js` is also derived from `colors`.
