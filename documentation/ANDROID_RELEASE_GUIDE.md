# Android Release Guide

Last updated: 2026-12-01
App directory: `mobile/`
Identifiers: `com.retailcashsupplies.mobile` (Android package and iOS bundle identifier)

This guide produces a preview APK and a production AAB with EAS Build. No EAS project,
Expo account or signing credentials are configured in this repository, and the real Render URL
is not known, so **no store build has been produced yet**. Do not invent the URL.

## 1. Prerequisites

- Expo account with access to the project, and `eas-cli` available.
- Real public backend URL: `https://<actual-service>.onrender.com/api`.
- Play Console account for production submission (not required for a preview APK).
- Local Java/Android SDK are **not** required for EAS cloud builds. (This machine has
  Temurin JDK 21 and an Android SDK at `D:\Android\Sdk` if a local native build is ever
  requested, but CNG-managed `android/` and `ios/` folders are gitignored.)

## 2. Set the real API URL

`mobile/eas.json` currently contains the documented placeholder
`https://<YOUR_RENDER_SERVICE>.onrender.com/api` in the `preview` and `production` profiles.
Replace it with the real Render URL before building. Alternatively export the variable in the
build environment; the value must end with `/api`.

Release URL validation in `mobile/config/env.ts` rejects placeholders, `http://`, `localhost`
and private LAN addresses, so a misconfigured build fails safe instead of silently pointing at
a development machine.

## 3. One-time EAS setup

```powershell
cd mobile
npx eas-cli@latest login
npx eas-cli@latest init          # creates/links the EAS project, writes extra.eas.projectId
```

`npx` may fail in this repository path because it contains spaces and `&`. If so, install the
CLI globally or run it from a short path:

```powershell
npm install --global eas-cli
eas login
eas init
```

`eas init` adds `extra.eas.projectId` to `app.json`. Commit that value; it is not a secret.

## 4. Build

Preview APK (internal distribution, sideloadable):

```powershell
cd mobile
eas build --platform android --profile preview
```

Production AAB (Play Store):

```powershell
cd mobile
eas build --platform android --profile production
```

`eas.json` sets `appVersionSource: "local"`; bump `expo.version` / `android.versionCode` in
`app.json` for each store upload.

### Signing

- Let EAS manage credentials when prompted (recommended). Never commit a keystore, `*.jks`,
  `*.p12` or `*.key`; the mobile `.gitignore` already excludes them.
- If a keystore is supplied manually, store it outside the repository and record its location
  and passwords in the team password manager.

## 5. Post-build verification

1. Install the APK on a physical Android device.
2. Disable Wi-Fi, use mobile data (4G/5G), and confirm catalogue, login and enquiry submission.
3. Repeat on an unrelated external Wi-Fi network. The app must work without the development
   laptop, Metro or a local backend.
4. Confirm Settings shows the API as connected and that no `localhost` or LAN address appears.
5. Create an enquiry, view it under My Enquiries, edit the business profile and sign out/in.
6. Check the Play Console pre-launch report for crashes before promoting the AAB.

## 6. Store submission (requires stakeholder approval)

Production deployment/submission requires explicit approval. Before submitting:

- Replace provisional legal text and company contact placeholders.
- Provide a privacy policy URL and complete the Play data-safety form (account data,
  enquiries, secure token storage).
- Prepare screenshots, feature graphic and store description.
- Confirm the backend production environment variables and MongoDB backup strategy.

```powershell
cd mobile
eas submit --platform android --profile production
```

## Known limitations

- No EAS account/project is linked in this repository.
- No build has been uploaded or signed.
- Physical-device matrix over 4G/5G and external Wi-Fi is still pending.
