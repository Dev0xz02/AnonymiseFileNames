plugins {
    alias(libs.plugins.android.library)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.aliucord.plugin)
}

version = "1.0.0"
description = "Anonymises uploaded attachment filenames (random, consistent, or timestamp) while preserving extensions and SPOILER_ prefixes."

aliucord {
    author("fawn (Equicord) · Aliucord Backport", 0L)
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
    compileSdk = 34

    defaultConfig {
        minSdk = 21
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    jvmToolchain(17)
}

dependencies {
    compileOnly(libs.discord)
    compileOnly(libs.kotlin.stdlib)
}
