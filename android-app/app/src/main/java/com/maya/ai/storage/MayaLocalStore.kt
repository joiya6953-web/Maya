package com.maya.ai.storage

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.maya.ai.BuildConfig
import com.maya.ai.model.ChatMessage
import com.maya.ai.model.GroundingLink
import com.maya.ai.model.ReminderItem
import com.maya.ai.model.WorkflowChain
import com.maya.ai.model.WorkflowStep
import org.json.JSONArray
import org.json.JSONObject

class MayaLocalStore(context: Context) {

    private val prefs: SharedPreferences = context.getSharedPreferences("maya_ai_prefs_v1", Context.MODE_PRIVATE)

    private val securePrefs: SharedPreferences by lazy {
        try {
            val masterKey = MasterKey.Builder(context)
                .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
                .build()
            EncryptedSharedPreferences.create(
                context,
                "maya_ai_secure_v1",
                masterKey,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
            )
        } catch (_: Exception) {
            prefs
        }
    }

    fun getApiKey(): String {
        val userKey = securePrefs.getString("user_gemini_api_key", "")?.trim().orEmpty()
        return userKey.ifEmpty { BuildConfig.GEMINI_API_KEY }
    }

    fun saveApiKey(key: String) {
        securePrefs.edit().putString("user_gemini_api_key", key.trim()).apply()
    }

    fun getLanguageTag(): String = prefs.getString("speech_lang_tag", "ur-PK") ?: "ur-PK"

    fun saveLanguageTag(tag: String) {
        prefs.edit().putString("speech_lang_tag", tag).apply()
    }

    fun isWebSearchEnabled(): Boolean = prefs.getBoolean("web_search_enabled", true)

    fun setWebSearchEnabled(enabled: Boolean) {
        prefs.edit().putBoolean("web_search_enabled", enabled).apply()
    }

    fun getAssistantName(): String =
        prefs.getString("assistant_name", "MAYA AI")?.trim().takeUnless { it.isNullOrEmpty() } ?: "MAYA AI"

    fun saveAssistantName(name: String) {
        prefs.edit().putString("assistant_name", name.trim().ifEmpty { "MAYA AI" }).apply()
    }

    fun getCustomPersonaPrompt(): String =
        prefs.getString("custom_persona_prompt", "")?.trim().orEmpty()

    fun saveCustomPersonaPrompt(prompt: String) {
        prefs.edit().putString("custom_persona_prompt", prompt.trim()).apply()
    }

    fun loadSelectedAppIds(defaultIds: Set<String>): Set<String> {
        val saved = prefs.getStringSet("selected_app_ids", null)
        return saved ?: defaultIds
    }

    fun saveSelectedAppIds(ids: Set<String>) {
        prefs.edit().putStringSet("selected_app_ids", ids).apply()
    }

    fun loadChatHistory(): List<ChatMessage> {
        val raw = prefs.getString("chat_history_json", null) ?: return defaultWelcomeHistory()
        return try {
            val arr = JSONArray(raw)
            val list = mutableListOf<ChatMessage>()
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val sourcesArr = obj.optJSONArray("sources") ?: JSONArray()
                val sources = (0 until sourcesArr.length()).map { idx ->
                    val s = sourcesArr.getJSONObject(idx)
                    GroundingLink(s.optString("title"), s.optString("url"))
                }
                list.add(
                    ChatMessage(
                        id = obj.optString("id", "msg_$i"),
                        isUser = obj.optBoolean("isUser", false),
                        text = obj.optString("text"),
                        timestamp = obj.optLong("timestamp", System.currentTimeMillis()),
                        sources = sources,
                        actionBadge = obj.optString("actionBadge").takeIf { it.isNotBlank() },
                    )
                )
            }
            list.ifEmpty { defaultWelcomeHistory() }
        } catch (_: Exception) {
            defaultWelcomeHistory()
        }
    }

    fun saveChatHistory(messages: List<ChatMessage>) {
        val arr = JSONArray()
        messages.takeLast(80).forEach { msg ->
            val sourcesArr = JSONArray()
            msg.sources.forEach { src ->
                sourcesArr.put(JSONObject().apply {
                    put("title", src.title)
                    put("url", src.url)
                })
            }
            arr.put(JSONObject().apply {
                put("id", msg.id)
                put("isUser", msg.isUser)
                put("text", msg.text)
                put("timestamp", msg.timestamp)
                put("sources", sourcesArr)
                put("actionBadge", msg.actionBadge ?: "")
            })
        }
        prefs.edit().putString("chat_history_json", arr.toString()).apply()
    }

    fun loadReminders(): List<ReminderItem> {
        val raw = prefs.getString("reminders_json", null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val obj = arr.getJSONObject(i)
                ReminderItem(
                    id = obj.optString("id"),
                    title = obj.optString("title"),
                    timeLabel = obj.optString("timeLabel"),
                    completed = obj.optBoolean("completed", false),
                    createdAt = obj.optLong("createdAt", System.currentTimeMillis()),
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveReminders(items: List<ReminderItem>) {
        val arr = JSONArray()
        items.forEach { item ->
            arr.put(JSONObject().apply {
                put("id", item.id)
                put("title", item.title)
                put("timeLabel", item.timeLabel)
                put("completed", item.completed)
                put("createdAt", item.createdAt)
            })
        }
        prefs.edit().putString("reminders_json", arr.toString()).apply()
    }

    fun loadWorkflows(): List<WorkflowChain> {
        val raw = prefs.getString("workflows_json", null) ?: return defaultWorkflows()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val obj = arr.getJSONObject(i)
                val stepsArr = obj.optJSONArray("steps") ?: JSONArray()
                val steps = (0 until stepsArr.length()).map { j ->
                    val s = stepsArr.getJSONObject(j)
                    WorkflowStep(
                        id = s.optString("id"),
                        appId = s.optString("appId"),
                        actionNote = s.optString("actionNote"),
                        delaySeconds = s.optInt("delaySeconds", 3),
                    )
                }
                WorkflowChain(
                    id = obj.optString("id"),
                    name = obj.optString("name"),
                    description = obj.optString("description"),
                    steps = steps,
                )
            }.ifEmpty { defaultWorkflows() }
        } catch (_: Exception) {
            defaultWorkflows()
        }
    }

    fun saveWorkflows(workflows: List<WorkflowChain>) {
        val arr = JSONArray()
        workflows.forEach { wf ->
            val stepsArr = JSONArray()
            wf.steps.forEach { st ->
                stepsArr.put(JSONObject().apply {
                    put("id", st.id)
                    put("appId", st.appId)
                    put("actionNote", st.actionNote)
                    put("delaySeconds", st.delaySeconds)
                })
            }
            arr.put(JSONObject().apply {
                put("id", wf.id)
                put("name", wf.name)
                put("description", wf.description)
                put("steps", stepsArr)
            })
        }
        prefs.edit().putString("workflows_json", arr.toString()).apply()
    }

    private fun defaultWelcomeHistory(): List<ChatMessage> = listOf(
        ChatMessage(
            id = "welcome_maya",
            isUser = false,
            text = "Assalam-o-Alaikum! Main MAYA AI hoon. Aap Urdu ya English me bol kar seedha WhatsApp, Chrome, YouTube, Instagram, Facebook, TikTok, Gallery, Settings ya Google Maps open kar sakte hain, reminders save kar sakte hain, aur web se live jawab pooch sakte hain.",
        )
    )

    private fun defaultWorkflows(): List<WorkflowChain> = listOf(
        WorkflowChain(
            id = "wf_morning",
            name = "Morning Connect & Navigation",
            description = "WhatsApp -> Chrome -> Google Maps",
            steps = listOf(
                WorkflowStep("s1", "whatsapp", "", 3),
                WorkflowStep("s2", "chrome", "latest news", 3),
                WorkflowStep("s3", "maps", "", 2),
            ),
        ),
        WorkflowChain(
            id = "wf_creator",
            name = "Social Creator Workflow",
            description = "Gallery -> Instagram -> TikTok -> YouTube",
            steps = listOf(
                WorkflowStep("s1", "gallery", "", 3),
                WorkflowStep("s2", "instagram", "", 3),
                WorkflowStep("s3", "tiktok", "", 3),
                WorkflowStep("s4", "youtube", "", 2),
            ),
        ),
    )
}
