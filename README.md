# AnonymiseFileNames (Aliucord Backport)

Kotlin backport of Equicord's [AnonymiseFileNames](https://github.com/Equicord/Equicord/tree/main/src/plugins/anonymiseFileNames) plugin for Aliucord (Discord Android v126.21 / `126021`).

## Features
- **Random Characters**: Cryptographic alphanumeric stems with configurable length (`1..64`).
- **Consistent Name**: Uniform placeholder filename (default `image`) with path sanitisation.
- **Timestamp**: Millisecond epoch timestamps.
- **Spoiler & Compound Extension Awareness**: Retains `SPOILER_` prefixes and compound suffixes such as `.tar.gz`.
- **Native Settings Page**: Built with Aliucord `SettingsPage`, `Utils.createCheckedSetting`, `RadioManager`, and `TextInput`.

## Building the Final `Aliucord/plugins/` ZIP

### Option 1: GitHub Actions (No PC Required)
Push this repository to GitHub and run `.github/workflows/build.yml` (runs automatically on `main`/`master` pushes).
Download the `AnonymiseFileNames-aliucord-plugin` artifact and place the `.zip` inside `/sdcard/Aliucord/plugins/`.

### Option 2: Local Gradle (JDK 21 + Android SDK)
```bash
# Build final DEX plugin .zip bundle
gradle :AnonymiseFileNames:make

# Build and push directly to a connected device via ADB
gradle :AnonymiseFileNames:deployWithAdb
```
