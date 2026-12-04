plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.aliucord.plugin)
}

version = "1.0.0"
description = "Anonymises uploaded attachment filenames (random, consistent, or timestamp) while preserving extensions and SPOILER_ prefixes."

aliucord {
    author("fawn (Equicord) · Aliucord Backport", 0L, hyperlink = true)
    changelog.set(
        """
        # 1.0.0
        * Backported from Equicord's AnonymiseFileNames plugin.
        * Supports Random, Consistent, and Timestamp renaming modes.
        * Preserves compound extensions and SPOILER_ prefixes.
        """.trimIndent()
    )
}

android {
    namespace = "com.aliucord.plugins.anonymisefilenames"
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
