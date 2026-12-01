package com.aliucord.plugins.anonymisefilenames

import android.content.Context
import com.aliucord.annotations.AliucordPlugin
import com.aliucord.entities.Plugin
import com.aliucord.patcher.Hook
import com.lytefast.flexinput.model.Attachment
import java.util.Collections
import java.util.WeakHashMap

@AliucordPlugin
class AnonymiseFileNames : Plugin() {

    private val cachedNames: MutableMap<Attachment<*>, String> =
        Collections.synchronizedMap(WeakHashMap())

    init {
        settingsTab = SettingsTab(PluginSettings::class.java).withArgs(settings)
    }

    override fun start(context: Context) {
        patchAttachmentDisplayName()
        patchSendAttachmentPayload()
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

    private fun patchAttachmentDisplayName() {
        try {
            val getter = Attachment::class.java.getDeclaredMethod("getDisplayName")
            patcher.patch(
                getter,
                Hook { param ->
                    val instance = param.thisObject as? Attachment<*> ?: return@Hook
                    val original = param.result as? String
                    param.result = resolveOrCreateName(instance, original)
                }
            )
        } catch (t: Throwable) {
            logger.error("Failed to patch Attachment.getDisplayName", t)
        }
    }

    private fun patchSendAttachmentPayload() {
        try {
            val sendUtilsClass = Class.forName("com.discord.utilities.rest.SendUtils")
            sendUtilsClass.declaredMethods
                .filter { method ->
                    method.name.contains("Attachment", ignoreCase = true) ||
                        method.name.contains("prepare", ignoreCase = true)
                }
                .forEach { method ->
                    patcher.patch(
                        method,
                        Hook { param ->
                            val result = param.result
                            if (result is Attachment<*>) {
                                val rewritten = resolveOrCreateName(result, result.displayName)
                                updateAttachmentFieldIfPresent(result, rewritten)
                            }
                        }
                    )
                }
        } catch (t: Throwable) {
            logger.error("Optional SendUtils hook skipped; Attachment.getDisplayName remains active", t)
        }
    }

    private fun updateAttachmentFieldIfPresent(attachment: Attachment<*>, newName: String) {
        runCatching {
            val field = Attachment::class.java.getDeclaredField("displayName")
            field.isAccessible = true
            field.set(attachment, newName)
        }
    }
}
