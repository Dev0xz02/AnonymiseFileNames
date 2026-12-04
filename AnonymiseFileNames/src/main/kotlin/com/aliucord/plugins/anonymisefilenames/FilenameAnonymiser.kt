package com.aliucord.plugins.anonymisefilenames

import java.security.SecureRandom

enum class AnonymiseMethod(val id: Int, val label: String) {
    RANDOM(0, "Random Characters"),
    CONSISTENT(1, "Consistent Name"),
    TIMESTAMP(2, "Timestamp");

    companion object {
        fun fromId(id: Int): AnonymiseMethod =
            values().firstOrNull { it.id == id } ?: RANDOM
    }
}

data class AnonymiserConfig(
    val anonymiseByDefault: Boolean = true,
    val method: AnonymiseMethod = AnonymiseMethod.RANDOM,
    val randomisedLength: Int = 7,
    val consistentName: String = "image",
    val preserveSpoilerPrefix: Boolean = true,
    val preserveCompoundExtensions: Boolean = true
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
            .replace(Regex("[/\\\\:*?\"<>|\\u0000]"), "")
            .replace(Regex("\\s+"), "_")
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
