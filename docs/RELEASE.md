# Release checklist

Steps marked 👤 need you, because they involve your accounts, money, identity or legal declarations. Everything else is already done in the repo.

## 0. One-time accounts 👤

| Account | Cost | Why |
| --- | --- | --- |
| [Google Play Console](https://play.google.com/console/signup) | US$25 one-time | Publish on Android. New personal accounts must run a **closed test with at least 12 testers for 14 days** before production access. |
| [Apple Developer Program](https://developer.apple.com/programs/enroll/) | US$99 / year | Publish on iOS. |
| [Google AdMob](https://admob.google.com) | Free | Ads revenue. Link it to a payments profile. |
| [RevenueCat](https://app.revenuecat.com) | Free up to US$2.5k monthly revenue | Validates the Pro purchase on both stores. |

You do **not** need a Mac: iOS builds run on GitHub's macOS runners (see "iOS builds in the cloud" in step 3).

## 1. Configure IDs

1. 👤 **AdMob:** create two apps (Android, iOS). In each, create an **Interstitial** unit and a **Rewarded** unit.
   - Put the four unit IDs in `.env` (copy `.env.example`).
   - Android app ID: add `ADMOB_APP_ID=ca-app-pub-…~…` to `android/keystore.properties` (see step 2).
   - iOS app ID: in Xcode → App target → Build Settings, set `ADMOB_APP_ID`.
   - Until these are set, Google's **test ads** are used automatically.
2. 👤 **RevenueCat:** create a project with both apps. Create an entitlement named **`pro`** and an offering whose package is **Lifetime**, attached to:
   - a Play Console **one-time product** (for example `polymath_pro`)
   - an App Store Connect **non-consumable** (same ID)

   Put the public SDK keys in `.env` as `VITE_REVENUECAT_ANDROID_KEY` / `VITE_REVENUECAT_IOS_KEY`.
3. **Privacy policy:** the contact email is set (kwasi.k.essah@gmail.com). Fact submissions from Pro players also arrive at this address. GitHub Pages hosts the policy automatically at `https://kek-kistech.github.io/fact-or-fiction-polymath/privacy.html`.
4. **App ID:** the bundle ID is `com.kwasi.factorfiction.polymath`. It can't be changed after the first upload, so change it now (in `capacitor.config.ts`, `android/app/build.gradle` and the Xcode project) if you want a different one.

## 2. Android release build

```bash
# Once: create an upload key. Keep this file and its passwords safe and backed up!
keytool -genkey -v -keystore ~/polymath-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

Create `android/keystore.properties` (git-ignored):

```properties
KEYSTORE_FILE=/absolute/path/to/polymath-upload.jks
KEYSTORE_PASSWORD=…
KEY_ALIAS=upload
KEY_PASSWORD=…
ADMOB_APP_ID=ca-app-pub-XXXXXXXX~YYYYYYYY
```

```bash
npm run build && npx cap sync android
cd android && ./gradlew bundleRelease     # → app/build/outputs/bundle/release/app-release.aab
```

Increase `VERSION_CODE` (an environment variable) for every upload.

## 3. iOS builds in the cloud (no Mac needed)

The **iOS** workflow (`.github/workflows/ios.yml`) runs on GitHub's macOS machines.

- **Every push** that touches the app builds it for the iOS Simulator, unsigned. This proves the iOS app compiles. The zipped `App.app` is attached to the run as `polymath-ios-simulator`.
- **TestFlight uploads** run only when you start them. Go to **Actions → iOS → Run workflow** and tick **Sign and upload this build to TestFlight**.

### One-time setup for TestFlight 👤

1. **Enrol** in the Apple Developer Program. Note your **Team ID**, shown under Membership details on developer.apple.com.
2. **Register the app ID.** In Certificates, Identifiers & Profiles → Identifiers, add an App ID with bundle ID `com.kwasi.factorfiction.polymath` and tick **In-App Purchase**.
3. **Create the app record.** In App Store Connect → Apps → **+ New App**, choose iOS and that bundle ID, with SKU `polymath`.
4. **Create an API key.** In App Store Connect → Users and Access → Integrations → **App Store Connect API**, generate a key with the **Admin** role. Admin lets the build create signing certificates and profiles automatically. Download the `.p8` file; Apple only lets you download it once. Note the **Key ID** and the **Issuer ID**.
5. **Add the settings to GitHub.** In the repo, open **Settings → Secrets and variables → Actions**.
   - **Secrets:**
     - `APP_STORE_CONNECT_KEY_ID`: the Key ID
     - `APP_STORE_CONNECT_ISSUER_ID`: the Issuer ID
     - `APP_STORE_CONNECT_KEY_P8`: the whole contents of the `.p8` file, including the BEGIN and END lines
   - **Variables:**
     - `APPLE_TEAM_ID`: your Team ID
     - `ADMOB_IOS_APP_ID`: the AdMob iOS app ID (`ca-app-pub-…~…`). Without it, the build uses test ads.
     - `VITE_ADMOB_IOS_INTERSTITIAL`, `VITE_ADMOB_IOS_REWARDED`, `VITE_REVENUECAT_IOS_KEY`: optional, from step 1.
6. **Run the workflow.** The build number is the run number, so every upload is unique automatically. The version comes from `package.json`. The build appears in App Store Connect → TestFlight after Apple has processed it, usually in 10–30 minutes. Add yourself as an internal tester and install it with the TestFlight app on your iPhone.

### On a Mac (optional)

```bash
npm run build && npx cap sync ios && npx cap open ios
```

In Xcode, select your Team under Signing & Capabilities, then use **Product → Archive → Distribute App**.

## 4. Store listings 👤

Copy text from [STORE_LISTING.md](STORE_LISTING.md). The graphics are in `assets/`:

| Asset | File |
| --- | --- |
| Play icon 512×512 | `assets/playstore-icon-512.png` |
| Play feature graphic 1024×500 | `assets/playstore-feature-graphic-1024x500.png` |
| Screenshots | Run the app and capture them, or use `docs/screenshots/` as a starting point |

Declarations you will be asked for (answers for this build are in STORE_LISTING.md):
- Google Play **Data safety** form and Apple **App Privacy** "nutrition label"
- Content rating questionnaire (IARC)
- Ads declaration: **yes, contains ads**
- Target audience: **13+** (choosing under-13 triggers the Families policy, which needs a different ad setup)

## 5. Before you submit

- [ ] Real AdMob IDs set, and test ads seen on a real device
- [ ] Pro purchase tested with a Play licence tester / App Store sandbox account
- [ ] "Restore purchases" works after a reinstall
- [ ] Privacy policy URL is live
- [ ] Version name and code increased

## Using a custom domain (optional)

The web build lives at `https://kek-kistech.github.io/fact-or-fiction-polymath/` until you add your own domain.

1. Buy a domain from any registrar (Namecheap, Cloudflare, Porkbun, Google Domains successors and so on).
2. At the registrar, add DNS records:
   - **Subdomain** (for example `play.yourdomain.com`): one `CNAME` record pointing to `kek-kistech.github.io`.
   - **Apex domain** (`yourdomain.com`): `A` records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`. Optionally add a `www` CNAME to `kek-kistech.github.io`.
3. In the repo: **Settings → Pages → Custom domain**, enter the domain and save. When the DNS check passes, tick **Enforce HTTPS**.
4. In **Settings → Secrets and variables → Actions → Variables**, add a repository variable `SITE_URL` with your full URL ending in a slash, for example `https://play.yourdomain.com/`. The Pages workflow then builds for the domain root and uses it for share links and the privacy policy.
5. Re-run **Deploy web app to GitHub Pages**.
6. For the store apps, put the same URL in `.env` (`VITE_SITE_URL` and `VITE_PRIVACY_URL`) before building, and update the privacy policy URL in the Play Console and App Store Connect.

Tip: verify the domain under your GitHub account settings (**Settings → Pages → Add a domain**) so no one else can claim it for their Pages site.
