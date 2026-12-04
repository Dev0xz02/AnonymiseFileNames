package com.aliucord.plugins.anonymisefilenames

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
                true
            ),
            method = AnonymiseMethod.fromId(
                settings.getInt(PluginSettings.KEY_METHOD, AnonymiseMethod.RANDOM.id)
            ),
            randomisedLength = settings.getInt(
                PluginSettings.KEY_RANDOMISED_LENGTH,
                7
            ),
            consistentName = settings.getString(
                PluginSettings.KEY_CONSISTENT_NAME,
                "image"
            ),
            preserveSpoilerPrefix = settings.getBool(
                PluginSettings.KEY_PRESERVE_SPOILER,
                true
            ),
            preserveCompoundExtensions = settings.getBool(
                PluginSettings.KEY_PRESERVE_COMPOUND,
                true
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
