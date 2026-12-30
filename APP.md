# Bunk On for Android and iOS

Same code as the website, wrapped with Capacitor. App id: `in.bunkon.app` (change it in
capacitor.config.json, android/ and the Xcode project before your first store release).

## Cloud build
`.github/workflows/build-apps.yml` builds a signed APK. It needs two repository secrets,
`KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` (key alias `bunkon`). Never commit the key, and keep a
backup: without it, installed apps cannot be updated. Running the workflow by hand
("Run workflow") also publishes the APK as a GitHub release.

## Build on your own computer
    npm install
    npm run build:app
    npx cap open android     # needs Android Studio
    npx cap open ios         # needs a Mac with Xcode 26 or newer

## Publishing
- Google Play: a developer account (one-time fee) and a signed release bundle from Android Studio.
- Apple App Store / TestFlight: a Mac and a paid Apple Developer account. There is no way to
  hand iPhone users an installable file the way Android allows.
- Until then, iPhone users can open the website in Safari, then Share > Add to Home Screen.
