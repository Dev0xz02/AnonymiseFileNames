package com.aliucord.plugins.anonymisefilenames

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
            isChecked = settings.getBool(KEY_ANONYMISE_BY_DEFAULT, true)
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
            isChecked = settings.getBool(KEY_PRESERVE_SPOILER, true)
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
            isChecked = settings.getBool(KEY_PRESERVE_COMPOUND, true)
            setOnCheckedListener { checked ->
                settings.setBool(KEY_PRESERVE_COMPOUND, checked)
            }
        }
        addView(compoundToggle)

        addDivider(ctx)
        addHeader(ctx, "Renaming Method")

        val currentMethod = AnonymiseMethod.fromId(
            settings.getInt(KEY_METHOD, AnonymiseMethod.RANDOM.id)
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
            settings.getInt(KEY_RANDOMISED_LENGTH, 7).toString(),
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
            settings.getString(KEY_CONSISTENT_NAME, "image"),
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
