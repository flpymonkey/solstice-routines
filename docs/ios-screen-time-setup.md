# iOS Morning App Lock (Apple Screen Time) Setup Guide

Both **Solstice** (`com.solstice.routines`) and **Selah** (`com.selah.devotions`) share a unified iOS Morning App Lock engine (`src/shield/`) built on Apple's **Screen Time** frameworks (`FamilyControls`, `ManagedSettings`, `DeviceActivity`) via `react-native-device-activity`.

When enabled in **Settings**, chosen distracting apps are automatically paused every morning starting at the user's selected wake-up time (default `5:00 AM`)—even if the app is closed—and unlock immediately the moment the user finishes their Morning Routine/Devotion.

---

## Important Apple & Expo Requirements

1. **Custom iOS Build Required (Not Expo Go / Not Simulator):**
   - Apple Screen Time requires native Swift app extensions (`ActivityMonitorExtension`, `ShieldConfiguration`, `ShieldAction`) and the `com.apple.developer.family-controls` entitlement.
   - It **cannot** run in Expo Go or the iOS Simulator; test on a physical iPhone running **iOS 16.0+**.
2. **Apple `Family Controls (Distribution)` Entitlement Approval:**
   - Local Xcode development builds work immediately with a paid Apple Developer account (`Family Controls (Development)`).
   - For **TestFlight, EAS Dev Client, or App Store distribution**, Apple requires submitting the **Family Controls (Distribution)** capability request form in [Certificates, Identifiers & Profiles](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement).
   - Apple requires **one request per bundle identifier** (main app + 3 Screen Time extensions = **4 bundle IDs per app skin**):

### Bundle IDs to Register & Request Approval For

| Brand | App Group | Bundle Identifiers (submit each for Family Controls Distribution) |
|---|---|---|
| **Solstice** | `group.com.solstice.routines` | `com.solstice.routines`<br>`com.solstice.routines.ActivityMonitor`<br>`com.solstice.routines.ShieldAction`<br>`com.solstice.routines.ShieldConfiguration` |
| **Selah** | `group.com.selah.devotions` | `com.selah.devotions`<br>`com.selah.devotions.ActivityMonitor`<br>`com.selah.devotions.ShieldAction`<br>`com.selah.devotions.ShieldConfiguration` |

---

## Building Locally on macOS (Xcode + Physical iPhone)

1. Set your Apple Developer Team ID and generate the native iOS project + 3 Screen Time extensions for either skin:
   ```bash
   # Solstice
   APP_FLAVOR=solstice APPLE_TEAM_ID=YOUR_TEAM_ID npx expo prebuild --platform ios --clean
   open ios/*.xcworkspace

   # Selah
   APP_FLAVOR=selah APPLE_TEAM_ID=YOUR_TEAM_ID npx expo prebuild --platform ios --clean
   open ios/*.xcworkspace
   ```
2. In Xcode, select your physical iPhone and confirm all 4 targets (main app + `ActivityMonitor`, `ShieldAction`, `ShieldConfiguration`) share your Signing Team and App Group (`group.com.solstice.routines` or `group.com.selah.devotions`), then press **Run**.

## Building with EAS Build (Once Apple Approves Distribution Entitlement)

```bash
# Development build for physical iPhone
eas build --platform ios --profile solstice-dev
eas build --platform ios --profile selah-dev

# Production App Store build
eas build --platform ios --profile solstice-ios
eas build --platform ios --profile selah-ios
```

## Over-the-Air Updates (EAS Update — No App Store Needed)

Once your iPhone has a native build installed, push JS/UI/verse/theme updates directly over-the-air on isolated per-flavor channels:

1. **One-time project link** (run once per Expo project, or set `"easProjectId"` in `brands/<flavor>/app-meta.json`):
   ```bash
   eas login
   APP_FLAVOR=solstice npx eas-cli init
   # Add the returned projectId to brands/solstice/app-meta.json ("easProjectId": "...")
   # Repeat for APP_FLAVOR=selah with its own projectId in brands/selah/app-meta.json
   ```
2. **Publish instant OTA updates:**
   ```bash
   npm run update:solstice -- --message "Morning polish"
   npm run update:selah -- --message "New Advent verses"
   ```

