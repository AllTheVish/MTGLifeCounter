# MTG Life Counter

Commander life counter for Android and iOS, built with Expo (React Native, TypeScript).

## Run it

```
npm install
npm start
```

- Android phone: install Expo Go from the Play Store and scan the QR code.
- Android emulator: press `a`. Browser: press `w`.
- iPhone: Expo Go must be built for your own Apple Developer account (paid) with
  `npx eas-cli@latest go`. See https://docs.expo.dev/get-started/set-up-your-environment/

## Put it online

Every push to `main` or `master` runs `.github/workflows/deploy.yml`, which tests, builds and
publishes to GitHub Pages. One-time setup in the GitHub repository: **Settings > Pages >
Source: GitHub Actions**. The repository name can be anything; the workflow picks up the path.

To install on an iPhone, open the site in Safari, then Share > Add to Home Screen. Open it once
from the new icon while online; after that it works offline. A new version downloads in the
background, then the Menu button turns gold and the menu offers "Update now".

`npm run build:web` makes the same build locally in `dist/`.

## Check it

```
npm test
npm run typecheck
npm run lint
```

## Where things are

- `src/game.ts`: all rules and state changes, with no UI code. Tests are in `src/game.test.ts`.
- `src/components/`: the setup screen, the table, and the counters sheet (commander damage, poison, tax and so on).
- `src/seats.ts`: who sits where in portrait and landscape.
- `public/`, `scripts/make-service-worker.js`: home screen install and offline support.
- `src/appUpdate.web.ts`: registers the service worker and tells the app when an update is ready.
- `src/storage.ts`: saves the current game on the device.
