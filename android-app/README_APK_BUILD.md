# MAYA AI — Standalone Android Studio Project & Signed APK Build Guide

This is a complete, independent **Kotlin + Jetpack Compose** Android application (`com.maya.ai`) that runs **100% natively on Android phones without needing Google AI Studio Preview**.

## 1. Prerequisites
- **Android Studio** (Iguana / Jellyfish / Ladybug or newer)
- **JDK 17** (bundled inside Android Studio)
- **Android SDK Platform 35** (installed via Android Studio SDK Manager)

## 2. Configure Your API Key Safely (Optional Compile-Time OR In-App)
- **Option A (In-App — Recommended):** Build & install the APK first, open **Settings** inside MAYA AI, and paste your Gemini API key (stored encrypted locally via `EncryptedSharedPreferences`).
- **Option B (Compile-Time via `BuildConfig`):** Copy `local.properties.example` to `local.properties` and add:
  ```properties
  GEMINI_API_KEY=your_key_here
  ```
  *(Never commit `local.properties` or `keystore.properties` to git.)*

## 3. Generate a Release Keystore for Signed APK
Run in Android Studio Terminal (once):
```bash
keytool -genkey -v -keystore maya-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias maya-release-key
```
Copy `keystore.properties.example` to `keystore.properties` and set your keystore path & passwords.

## 4. Build Debug or Signed Release APK
### Option 1: Android Studio UI
1. Open the extracted `android-app` folder in **Android Studio**.
2. Wait for Gradle Sync to finish.
3. For quick testing on your phone via USB Debugging: click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. For a **Signed Release APK**: click **Build → Generate Signed Bundle / APK → APK**, select `maya-release.jks`, choose `release` build variant, and click **Create**.

### Option 2: Command Line (Gradle)
```bash
# Unsigned/Signed Release APK (uses keystore.properties if present)
./gradlew assembleRelease

# Debug APK (immediately installable)
./gradlew assembleDebug
```
Output APK paths:
- Release APK: `app/build/outputs/apk/release/app-release.apk` (or `app-release-unsigned.apk` if `keystore.properties` was omitted)
- Debug APK: `app/build/outputs/apk/debug/app-debug.apk`

## 5. Install on Any Android Phone
Transfer `app-release.apk` (or `app-debug.apk`) to your Android phone and tap to install (allow **"Install unknown apps"** when Android asks), or via ADB:
```bash
adb install -r app/build/outputs/apk/release/app-release.apk
```
