import type { AnonymiserSettings, GeneratedFile, PluginMetadata } from '../types/plugin.ts';
import { sanitiseConsistentName } from './anonymiser.ts';

function methodEnumName(method: AnonymiserSettings['method']): string {
  switch (method) {
    case 'random':
      return 'RANDOM';
    case 'consistent':
      return 'CONSISTENT';
    case 'timestamp':
      return 'TIMESTAMP';
  }
}

export function generateAliucordProjectFiles(
  metadata: PluginMetadata,
  settings: AnonymiserSettings
): GeneratedFile[] {
  const pkg = metadata.packageName.trim() || 'com.aliucord.plugins.anonymisefilenames';
  const pkgPath = pkg.replace(/\./g, '/');
  const pluginDir = metadata.pluginName.replace(/[^A-Za-z0-9]/g, '') || 'AnonymiseFileNames';
  const authorName = metadata.authorName.trim() || 'fawn';
  const authorIdNum = /^\d+$/.test(metadata.authorId.trim()) ? `${metadata.authorId.trim()}L` : '0L';
  const version = metadata.version.trim() || '1.0.0';
  const description = (metadata.description.trim() || 'Anonymises uploaded attachment filenames.')
    .replace(/"/g, '\\"');
  const discordTarget = metadata.discordTarget.trim() || '126021';
  const defaultConsistent = sanitiseConsistentName(settings.consistentName).replace(/"/g, '\\"');
  const defaultLength = Math.max(1, Math.min(64, Math.floor(settings.randomisedLength) || 7));
  const defaultMethod = methodEnumName(settings.method);

  return [
    {
      path: 'settings.gradle.kts',
      name: 'settings.gradle.kts',
      language: 'gradle',
      summary: 'Gradle root settings declaring plugin repositories and the AnonymiseFileNames module.',
      content: `pluginManagement {
    repositories {
        google()
        gradlePluginPortal()
        mavenCentral()
        maven("https://maven.aliucord.com/releases")
        maven("https://maven.aliucord.com/snapshots")
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven("https://maven.aliucord.com/releases")
        maven("https://maven.aliucord.com/snapshots")
        maven("https://jitpack.io")
    }
}

rootProject.name = "AliucordPlugins"
include(":${pluginDir}")
`,
    },
    {
      path: 'gradle/libs.versions.toml',
      name: 'libs.versions.toml',
      language: 'toml',
      summary: 'Official Aliucord Gradle version catalog pinning AGP, Kotlin, Aliucord Gradle, and Discord stubs.',
      content: `[versions]
aliucord = "2.9.1"
aliucord-gradle = "2.3.1"
agp = "8.13.2"
discord = "${discordTarget}"
kotlin = "2.3.21"
kotlin-stdlib = "1.5.21"

[libraries]
aliucord = { module = "com.aliucord:Aliucord", version.ref = "aliucord" }
discord = { module = "com.discord:discord", version.ref = "discord" }
kotlin-stdlib = { module = "org.jetbrains.kotlin:kotlin-stdlib", version.ref = "kotlin-stdlib" }

[plugins]
aliucord-plugin = { id = "com.aliucord.plugin", version.ref = "aliucord-gradle" }
android-library = { id = "com.android.library", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
`,
    },
    {
      path: 'build.gradle.kts',
      name: 'build.gradle.kts',
      language: 'gradle',
      summary: 'Root Gradle build script configuring Android library and Aliucord plugin subprojects.',
      content: `plugins {
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.aliucord.plugin) apply true
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
`,
    },
    {
      path: 'gradle.properties',
      name: 'gradle.properties',
      language: 'properties',
      summary: 'JVM memory and AndroidX flags for Gradle builds.',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
    },
    {
      path: `${pluginDir}/build.gradle.kts`,
      name: `${pluginDir}/build.gradle.kts`,
      language: 'gradle',
      summary: 'Module Gradle configuration with Aliucord metadata, author info, and ADB deployment.',
      content: `plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.aliucord.plugin)
}

version = "${version}"
description = "${description}"

aliucord {
    author("${authorName.replace(/"/g, '\\"')}", ${authorIdNum}, hyperlink = true)
    changelog.set(
        """
        # ${version}
        * Backported from Equicord's AnonymiseFileNames plugin.
        * Supports Random, Consistent, and Timestamp renaming modes.
        * Preserves compound extensions and SPOILER_ prefixes.
        """.trimIndent()
    )
}

android {
    namespace = "${pkg}"
    compileSdk = 36

    defaultConfig {
        minSdk = 21
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
}

kotlin {
    jvmToolchain(21)
}

dependencies {
    compileOnly(libs.aliucord)
    compileOnly(libs.discord)
    compileOnly(libs.kotlin.stdlib)
}
`,
    },
    {
      path: `${pluginDir}/src/main/AndroidManifest.xml`,
      name: 'AndroidManifest.xml',
      language: 'xml',
      summary: 'Minimal Android library manifest required by the Aliucord plugin compiler.',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest />
`,
    },
    {
      path: `${pluginDir}/src/main/kotlin/${pkgPath}/FilenameAnonymiser.kt`,
      name: 'FilenameAnonymiser.kt',
      language: 'kotlin',
      summary: 'Pure Kotlin filename rewriting engine with Equicord parity for extensions, spoilers, and strategies.',
      content: `package ${pkg}

import java.security.SecureRandom

enum class AnonymiseMethod(val id: Int, val label: String) {
    RANDOM(0, "Random Characters"),
    CONSISTENT(1, "Consistent Name"),
    TIMESTAMP(2, "Timestamp");

    companion object {
        fun fromId(id: Int): AnonymiseMethod =
            entries.firstOrNull { it.id == id } ?: RANDOM
    }
}

data class AnonymiserConfig(
    val anonymiseByDefault: Boolean = ${settings.anonymiseByDefault},
    val method: AnonymiseMethod = AnonymiseMethod.${defaultMethod},
    val randomisedLength: Int = ${defaultLength},
    val consistentName: String = "${defaultConsistent}",
    val preserveSpoilerPrefix: Boolean = ${settings.preserveSpoilerPrefix},
    val preserveCompoundExtensions: Boolean = ${settings.preserveCompoundExtensions}
)

object FilenameAnonymiser {
    private const val ALPHANUMERIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
    private const val SPOILER_PREFIX = "SPOILER_"
    private val secureRandom = SecureRandom()

    private val compoundExtensions = listOf(
        ".tar.gz",
        ".tar.bz2",
        ".tar.xz",
        ".tar.zst",
        ".tar.lz",
        ".user.js",
        ".d.ts",
        ".spec.ts",
        ".test.ts"
    )

    fun anonymise(originalName: String?, config: AnonymiserConfig): String {
        val raw = originalName?.trim().orEmpty().ifEmpty { "file" }
        if (!config.anonymiseByDefault) return raw

        val (spoilerPrefix, remainder) = extractSpoilerPrefix(raw, config.preserveSpoilerPrefix)
        val (_, extension) = splitExtension(remainder, config.preserveCompoundExtensions)

        val stem = when (config.method) {
            AnonymiseMethod.RANDOM -> generateRandomString(config.randomisedLength)
            AnonymiseMethod.CONSISTENT -> sanitiseConsistentName(config.consistentName)
            AnonymiseMethod.TIMESTAMP -> System.currentTimeMillis().toString()
        }

        return "$spoilerPrefix$stem$extension"
    }

    internal fun extractSpoilerPrefix(
        filename: String,
        preserveSpoilerPrefix: Boolean
    ): Pair<String, String> {
        return if (preserveSpoilerPrefix && filename.startsWith(SPOILER_PREFIX)) {
            SPOILER_PREFIX to filename.removePrefix(SPOILER_PREFIX)
        } else {
            "" to filename
        }
    }

    internal fun splitExtension(
        nameWithoutSpoiler: String,
        preserveCompoundExtensions: Boolean
    ): Pair<String, String> {
        val lower = nameWithoutSpoiler.lowercase()

        if (preserveCompoundExtensions) {
            for (compound in compoundExtensions) {
                if (lower.endsWith(compound) && nameWithoutSpoiler.length > compound.length) {
                    val cutIndex = nameWithoutSpoiler.length - compound.length
                    return nameWithoutSpoiler.substring(0, cutIndex) to
                        nameWithoutSpoiler.substring(cutIndex)
                }
            }
        }

        val lastDot = nameWithoutSpoiler.lastIndexOf('.')
        if (lastDot <= 0 || lastDot == nameWithoutSpoiler.length - 1) {
            return nameWithoutSpoiler to ""
        }

        return nameWithoutSpoiler.substring(0, lastDot) to
            nameWithoutSpoiler.substring(lastDot)
    }

    internal fun sanitiseConsistentName(raw: String): String {
        val cleaned = raw
            .trim()
            .replace(Regex("[/\\\\:*?\\"<>|\\\\u0000]"), "")
            .replace(Regex("\\\\s+"), "_")
        return cleaned.ifEmpty { "image" }
    }

    internal fun generateRandomString(length: Int): String {
        val safeLen = length.coerceIn(1, 64)
        val sb = StringBuilder(safeLen)
        repeat(safeLen) {
            sb.append(ALPHANUMERIC[secureRandom.nextInt(ALPHANUMERIC.length)])
        }
        return sb.toString()
    }
}
`,
    },
    {
      path: `${pluginDir}/src/main/kotlin/${pkgPath}/PluginSettings.kt`,
      name: 'PluginSettings.kt',
      language: 'kotlin',
      summary: 'Native Aliucord SettingsPage with switches, radio method picker, and validated inputs.',
      content: `package ${pkg}

import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.View
import android.widget.LinearLayout
import com.aliucord.Utils
import com.aliucord.api.SettingsAPI
import com.aliucord.fragments.SettingsPage
import com.aliucord.utils.DimenUtils
import com.aliucord.views.TextInput
import com.discord.views.CheckedSetting
import com.discord.views.RadioManager

class PluginSettings(private val settings: SettingsAPI) : SettingsPage() {

    override fun onViewBound(view: View) {
        super.onViewBound(view)
        setActionBarTitle("AnonymiseFileNames")

        val ctx = requireContext()
        val pad = DimenUtils.defaultPadding

        addHeader(ctx, "General")

        val defaultToggle = Utils.createCheckedSetting(
            ctx,
            CheckedSetting.ViewType.SWITCH,
            "Anonymise by default",
            "Automatically rewrite filenames for every uploaded attachment."
        ).apply {
            isChecked = settings.getBool(KEY_ANONYMISE_BY_DEFAULT, ${settings.anonymiseByDefault})
            setOnCheckedListener { checked ->
                settings.setBool(KEY_ANONYMISE_BY_DEFAULT, checked)
            }
        }
        addView(defaultToggle)

        val spoilerToggle = Utils.createCheckedSetting(
            ctx,
            CheckedSetting.ViewType.SWITCH,
            "Preserve SPOILER_ prefix",
            "Keep Discord's SPOILER_ prefix so spoiler blurring stays intact."
        ).apply {
            isChecked = settings.getBool(KEY_PRESERVE_SPOILER, ${settings.preserveSpoilerPrefix})
            setOnCheckedListener { checked ->
                settings.setBool(KEY_PRESERVE_SPOILER, checked)
            }
        }
        addView(spoilerToggle)

        val compoundToggle = Utils.createCheckedSetting(
            ctx,
            CheckedSetting.ViewType.SWITCH,
            "Preserve compound extensions",
            "Retain multi-part suffixes such as .tar.gz and .user.js."
        ).apply {
            isChecked = settings.getBool(KEY_PRESERVE_COMPOUND, ${settings.preserveCompoundExtensions})
            setOnCheckedListener { checked ->
                settings.setBool(KEY_PRESERVE_COMPOUND, checked)
            }
        }
        addView(compoundToggle)

        addDivider(ctx)
        addHeader(ctx, "Renaming Method")

        val currentMethod = AnonymiseMethod.fromId(
            settings.getInt(KEY_METHOD, AnonymiseMethod.${defaultMethod}.id)
        )

        val radios = AnonymiseMethod.entries.map { method ->
            Utils.createCheckedSetting(
                ctx,
                CheckedSetting.ViewType.RADIO,
                method.label,
                when (method) {
                    AnonymiseMethod.RANDOM -> "Replace stem with random alphanumeric characters"
                    AnonymiseMethod.CONSISTENT -> "Replace every filename with a fixed string"
                    AnonymiseMethod.TIMESTAMP -> "Use current millisecond epoch timestamp"
                }
            )
        }

        val radioManager = RadioManager(radios)
        radios.forEachIndexed { index, radio ->
            val method = AnonymiseMethod.entries[index]
            if (method == currentMethod) {
                radioManager.a(radio)
            }
            radio.e {
                radioManager.a(radio)
                settings.setInt(KEY_METHOD, method.id)
            }
            addView(radio)
        }

        addDivider(ctx)
        addHeader(ctx, "Options")

        val lengthInput = TextInput(
            ctx,
            "Randomised filename length (1–64)",
            settings.getInt(KEY_RANDOMISED_LENGTH, ${defaultLength}).toString(),
            object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
                override fun afterTextChanged(s: Editable?) {
                    val parsed = s?.toString()?.toIntOrNull() ?: return
                    settings.setInt(KEY_RANDOMISED_LENGTH, parsed.coerceIn(1, 64))
                }
            }
        ).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(pad, pad / 2, pad, pad / 2)
            }
            editText.inputType = InputType.TYPE_CLASS_NUMBER
        }
        addView(lengthInput)

        val consistentInput = TextInput(
            ctx,
            "Consistent filename stem",
            settings.getString(KEY_CONSISTENT_NAME, "${defaultConsistent}"),
            object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
                override fun afterTextChanged(s: Editable?) {
                    val value = s?.toString().orEmpty()
                    settings.setString(
                        KEY_CONSISTENT_NAME,
                        FilenameAnonymiser.sanitiseConsistentName(value)
                    )
                }
            }
        ).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(pad, pad / 2, pad, pad)
            }
        }
        addView(consistentInput)
    }

    companion object {
        const val KEY_ANONYMISE_BY_DEFAULT = "anonymiseByDefault"
        const val KEY_METHOD = "method"
        const val KEY_RANDOMISED_LENGTH = "randomisedLength"
        const val KEY_CONSISTENT_NAME = "consistentName"
        const val KEY_PRESERVE_SPOILER = "preserveSpoilerPrefix"
        const val KEY_PRESERVE_COMPOUND = "preserveCompoundExtensions"
    }
}
`,
    },
    {
      path: `${pluginDir}/src/main/kotlin/${pkgPath}/AnonymiseFileNames.kt`,
      name: 'AnonymiseFileNames.kt',
      language: 'kotlin',
      summary: 'Main @AliucordPlugin entry point patching FlexInput Attachment display names and upload payloads.',
      content: `package ${pkg}

import android.content.Context
import android.net.Uri
import com.aliucord.annotations.AliucordPlugin
import com.aliucord.entities.Plugin
import com.aliucord.patcher.after
import com.aliucord.patcher.before
import com.lytefast.flexinput.model.Attachment
import java.util.Collections
import java.util.WeakHashMap

@AliucordPlugin(requiresRestart = false)
@Suppress("unused")
class AnonymiseFileNames : Plugin() {

    private val cachedNames: MutableMap<Attachment<*>, String> =
        Collections.synchronizedMap(WeakHashMap())

    init {
        settingsTab = SettingsTab(PluginSettings::class.java).withArgs(settings)
    }

    override fun start(context: Context) {
        patchAttachmentConstructor()
        patchAttachmentDisplayName()
    }

    override fun stop(context: Context) {
        patcher.unpatchAll()
        cachedNames.clear()
    }

    private fun currentConfig(): AnonymiserConfig {
        return AnonymiserConfig(
            anonymiseByDefault = settings.getBool(
                PluginSettings.KEY_ANONYMISE_BY_DEFAULT,
                ${settings.anonymiseByDefault}
            ),
            method = AnonymiseMethod.fromId(
                settings.getInt(PluginSettings.KEY_METHOD, AnonymiseMethod.${defaultMethod}.id)
            ),
            randomisedLength = settings.getInt(
                PluginSettings.KEY_RANDOMISED_LENGTH,
                ${defaultLength}
            ),
            consistentName = settings.getString(
                PluginSettings.KEY_CONSISTENT_NAME,
                "${defaultConsistent}"
            ),
            preserveSpoilerPrefix = settings.getBool(
                PluginSettings.KEY_PRESERVE_SPOILER,
                ${settings.preserveSpoilerPrefix}
            ),
            preserveCompoundExtensions = settings.getBool(
                PluginSettings.KEY_PRESERVE_COMPOUND,
                ${settings.preserveCompoundExtensions}
            )
        )
    }

    private fun resolveOrCreateName(attachment: Attachment<*>, originalName: String?): String {
        val config = currentConfig()
        if (!config.anonymiseByDefault) {
            return originalName ?: "file"
        }
        return synchronized(cachedNames) {
            cachedNames.getOrPut(attachment) {
                FilenameAnonymiser.anonymise(originalName, config)
            }
        }
    }

    private fun patchAttachmentConstructor() {
        runCatching {
            patcher.before<Attachment<*>>(
                Long::class.java,
                Uri::class.java,
                String::class.java,
                Any::class.java,
                Boolean::class.java
            ) { param ->
                val config = currentConfig()
                if (!config.anonymiseByDefault) return@before
                val originalName = param.args[2] as? String
                val isSpoiler = (param.args[4] as? Boolean) == true
                val inputName = if (
                    isSpoiler &&
                    config.preserveSpoilerPrefix &&
                    originalName != null &&
                    !originalName.startsWith("SPOILER_")
                ) {
                    "SPOILER_$originalName"
                } else {
                    originalName
                }
                val rewritten = FilenameAnonymiser.anonymise(inputName, config)
                param.args[2] = if (isSpoiler && rewritten.startsWith("SPOILER_")) {
                    rewritten.removePrefix("SPOILER_")
                } else {
                    rewritten
                }
            }

            patcher.after<Attachment<*>>(
                Long::class.java,
                Uri::class.java,
                String::class.java,
                Any::class.java,
                Boolean::class.java
            ) { param ->
                val config = currentConfig()
                if (!config.anonymiseByDefault) return@after
                val rewritten = param.args[2] as? String ?: return@after
                synchronized(cachedNames) {
                    cachedNames[this] = rewritten
                }
            }
        }.onFailure { t ->
            logger.error("Attachment constructor hook skipped", t)
        }
    }

    private fun patchAttachmentDisplayName() {
        runCatching {
            patcher.after<Attachment<*>>("getDisplayName") { param ->
                val original = param.result as? String
                param.result = resolveOrCreateName(this, original)
            }
        }.onFailure { t ->
            logger.error("Attachment.getDisplayName hook skipped", t)
        }
    }
}
`,
    },
    {
      path: 'README.md',
      name: 'README.md',
      language: 'markdown',
      summary: 'Build and ADB deployment instructions for Android Studio and command-line Gradle.',
      content: `# ${metadata.pluginName} (Aliucord Backport)

Kotlin backport of Equicord's [AnonymiseFileNames](https://github.com/Equicord/Equicord/tree/main/src/plugins/anonymiseFileNames) plugin for Aliucord (Discord Android v${discordTarget}).

## Features
- **Random Characters**: Cryptographic alphanumeric stems with configurable length (\`1..64\`).
- **Consistent Name**: Uniform placeholder filename (default \`${defaultConsistent}\`) with path sanitisation.
- **Timestamp**: Millisecond epoch timestamps.
- **Spoiler & Compound Extension Awareness**: Retains \`SPOILER_\` prefixes and compound suffixes such as \`.tar.gz\`.
- **Native Settings Page**: Built with Aliucord \`SettingsPage\`, \`Utils.createCheckedSetting\`, \`RadioManager\`, and \`TextInput\`.

## Building the Final \`Aliucord/plugins/\` ZIP

### Option 1: GitHub Actions (No PC Required)
Push this repository to GitHub and run the included \`.github/workflows/build.yml\` workflow (or push to \`main\`).
Download the \`${pluginDir}-aliucord-plugin\` artifact and place the \`.zip\` inside \`/sdcard/Aliucord/plugins/\`.

### Option 2: Local Gradle (JDK 17 + Android SDK)
\`\`\`bash
# Build final DEX plugin .zip bundle
gradle :${pluginDir}:make

# Build and push directly to a connected device via ADB
gradle :${pluginDir}:deployWithAdb
\`\`\`

The compiled plugin artifact is output to \`${pluginDir}/build/outputs/\`.
`,
    },
    {
      path: '.github/workflows/build.yml',
      name: '.github/workflows/build.yml',
      language: 'yaml',
      summary: 'GitHub Actions CI workflow that compiles the final DEX .zip for /sdcard/Aliucord/plugins/.',
      content: `name: Build Aliucord Plugin

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 21
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 21

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.14.3

      - name: Build Aliucord plugin ZIP
        run: gradle :${pluginDir}:make

      - name: Upload compiled plugin ZIP
        uses: actions/upload-artifact@v4
        with:
          name: ${pluginDir}-aliucord-plugin
          path: |
            ${pluginDir}/build/**/*.zip
            builds/*.zip
`,
    },
    {
      path: '.gitignore',
      name: '.gitignore',
      language: 'gitignore',
      summary: 'Standard Gradle and Android Studio ignore rules.',
      content: `.gradle/
build/
*/build/
.idea/
*.iml
local.properties
captures/
`,
    },
  ];
}
