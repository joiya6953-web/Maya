package com.maya.ai.ai

import com.maya.ai.model.ChatMessage
import com.maya.ai.model.CompatibleApp
import com.maya.ai.model.GroundingLink
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

data class AiFunctionAction(
    val name: String,
    val args: Map<String, String> = emptyMap(),
    val appIds: List<String> = emptyList(),
)

data class GeminiTurnResult(
    val replyText: String,
    val functionActions: List<AiFunctionAction> = emptyList(),
    val sources: List<GroundingLink> = emptyList(),
)

/**
 * Independent Gemini API client with Function Calling + Live Web Search Grounding.
 * Connects directly to Gemini REST API without any Google AI Studio preview dependency.
 */
object GeminiAiClient {

    suspend fun processCommand(
        apiKey: String,
        userMessage: String,
        history: List<ChatMessage>,
        catalog: List<CompatibleApp>,
        useWebSearch: Boolean,
        assistantName: String = "MAYA AI",
        customPersonaPrompt: String = "",
    ): GeminiTurnResult = withContext(Dispatchers.IO) {
        if (apiKey.isBlank()) {
            return@withContext localBilingualFallback(userMessage, catalog, assistantName)
        }

        val endpoint =
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=$apiKey"

        try {
            val contents = JSONArray()
            history.takeLast(8).forEach { msg ->
                contents.put(JSONObject().apply {
                    put("role", if (msg.isUser) "user" else "model")
                    put("parts", JSONArray().put(JSONObject().put("text", msg.text)))
                })
            }
            contents.put(JSONObject().apply {
                put("role", "user")
                put("parts", JSONArray().put(JSONObject().put("text", userMessage)))
            })

            val tools = JSONArray().apply {
                put(JSONObject().put("functionDeclarations", buildFunctionDeclarations()))
                if (useWebSearch) {
                    put(JSONObject().put("google_search", JSONObject()))
                }
            }

            val baseInstruction =
                "You are ${assistantName.ifBlank { "MAYA AI" }}, a fast, editable, multilingual voice & Android assistant (Urdu + English + Hinglish). " +
                    "When user asks to open or launch an app (WhatsApp, Chrome, YouTube, Instagram, Facebook, TikTok, Gallery, Settings, Google Maps, Dialer, Messages, etc.), ALWAYS call launch_android_app. " +
                    "When user asks to dial/call a phone number, call dial_phone_number. When user asks to send an SMS text message to a number, call send_sms_message. " +
                    "Never claim an app, call, or message is opening unless you call its tool function. Never bypass permissions or security locks."
            val fullInstruction = if (customPersonaPrompt.isNotBlank()) {
                "$baseInstruction\nUser Custom Assistant Rules: $customPersonaPrompt"
            } else {
                baseInstruction
            }

            val body = JSONObject().apply {
                put("systemInstruction", JSONObject().apply {
                    put(
                        "parts",
                        JSONArray().put(
                            JSONObject().put(
                                "text",
                                fullInstruction,
                            )
                        )
                    )
                })
                put("contents", contents)
                put("tools", tools)
            }

            val conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                setRequestProperty("Content-Type", "application/json; charset=UTF-8")
                connectTimeout = 15000
                readTimeout = 20000
                doOutput = true
            }

            OutputStreamWriter(conn.outputStream).use { it.write(body.toString()) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val raw = BufferedReader(InputStreamReader(stream)).use { it.readText() }

            if (code !in 200..299) {
                return@withContext localBilingualFallback(userMessage, catalog)
            }

            parseGeminiResponse(raw, userMessage, catalog)
        } catch (_: Exception) {
            localBilingualFallback(userMessage, catalog)
        }
    }

    private fun parseGeminiResponse(
        rawJson: String,
        originalPrompt: String,
        catalog: List<CompatibleApp>,
    ): GeminiTurnResult {
        val root = JSONObject(rawJson)
        val candidates = root.optJSONArray("candidates")
            ?: return localBilingualFallback(originalPrompt, catalog)
        if (candidates.length() == 0) return localBilingualFallback(originalPrompt, catalog)

        val firstCandidate = candidates.getJSONObject(0)
        val parts = firstCandidate.optJSONObject("content")?.optJSONArray("parts") ?: JSONArray()

        val textChunks = mutableListOf<String>()
        val actions = mutableListOf<AiFunctionAction>()

        for (i in 0 until parts.length()) {
            val part = parts.getJSONObject(i)
            val txt = part.optString("text").trim()
            if (txt.isNotEmpty()) textChunks.add(txt)

            val fc = part.optJSONObject("functionCall")
            if (fc != null) {
                val fnName = fc.optString("name")
                val argsObj = fc.optJSONObject("args") ?: JSONObject()
                val argMap = mutableMapOf<String, String>()
                val appIdList = mutableListOf<String>()
                argsObj.keys().forEach { k ->
                    val arr = argsObj.optJSONArray(k)
                    if (arr != null) {
                        for (j in 0 until arr.length()) {
                            appIdList.add(arr.optString(j))
                        }
                    } else {
                        argMap[k] = argsObj.optString(k)
                    }
                }
                actions.add(AiFunctionAction(fnName, argMap, appIdList))
            }
        }

        val sources = mutableListOf<GroundingLink>()
        val chunks = firstCandidate.optJSONObject("groundingMetadata")?.optJSONArray("groundingChunks")
        if (chunks != null) {
            for (i in 0 until chunks.length()) {
                val web = chunks.getJSONObject(i).optJSONObject("web") ?: continue
                val uri = web.optString("uri")
                if (uri.startsWith("http")) {
                    sources.add(GroundingLink(web.optString("title", uri), uri))
                }
            }
        }

        val finalText = textChunks.joinToString("\n").ifBlank {
            if (actions.isNotEmpty()) "" else localBilingualFallback(originalPrompt, catalog).replyText
        }

        return GeminiTurnResult(
            replyText = finalText,
            functionActions = actions,
            sources = sources.take(5),
        )
    }

    private fun buildFunctionDeclarations(): JSONArray = JSONArray().apply {
        put(JSONObject().apply {
            put("name", "launch_android_app")
            put("description", "Launch an Android app using native PackageManager and Android Intents. Always call this when user asks to open/launch any app in Urdu or English.")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject().apply {
                    put("app_id", JSONObject().apply {
                        put("type", "STRING")
                        put("description", "One of: whatsapp, chrome, youtube, instagram, facebook, tiktok, gallery, settings, maps, telegram, spotify, gmail, calendar, x, snapchat")
                    })
                    put("action_query", JSONObject().apply {
                        put("type", "STRING")
                        put("description", "Optional search query, destination address, or WhatsApp text")
                    })
                })
                put("required", JSONArray().put("app_id"))
            })
        })
        put(JSONObject().apply {
            put("name", "check_app_availability")
            put("description", "Check whether an app is installed or unavailable via PackageManager.")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject().apply {
                    put("app_id", JSONObject().put("type", "STRING"))
                })
                put("required", JSONArray().put("app_id"))
            })
        })
        put(JSONObject().apply {
            put("name", "open_app_discovery")
            put("description", "Open the App Discovery and App Selection screen.")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject())
            })
        })
        put(JSONObject().apply {
            put("name", "create_reminder")
            put("description", "Save a reminder for the user.")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject().apply {
                    put("title", JSONObject().put("type", "STRING"))
                    put("time_label", JSONObject().put("type", "STRING"))
                })
                put("required", JSONArray().put("title"))
            })
        })
        put(JSONObject().apply {
            put("name", "run_multi_app_workflow")
            put("description", "Run a multi-app workflow chain sequentially.")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject().apply {
                    put("workflow_name", JSONObject().put("type", "STRING"))
                    put("app_ids", JSONObject().apply {
                        put("type", "ARRAY")
                        put("items", JSONObject().put("type", "STRING"))
                    })
                })
                put("required", JSONArray().put("app_ids"))
            })
        })
        put(JSONObject().apply {
            put("name", "dial_phone_number")
            put("description", "Open the Android Phone Dialer screen with a phone number pre-filled (ACTION_DIAL tel:).")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject().apply {
                    put("number", JSONObject().put("type", "STRING"))
                })
                put("required", JSONArray().put("number"))
            })
        })
        put(JSONObject().apply {
            put("name", "send_sms_message")
            put("description", "Open the Android SMS composer screen pre-filled with recipient number and message text (ACTION_SENDTO smsto:).")
            put("parameters", JSONObject().apply {
                put("type", "OBJECT")
                put("properties", JSONObject().apply {
                    put("number", JSONObject().put("type", "STRING"))
                    put("text", JSONObject().put("type", "STRING"))
                })
                put("required", JSONArray().put("number"))
            })
        })
    }

    private fun localBilingualFallback(
        prompt: String,
        catalog: List<CompatibleApp>,
        assistantName: String = "MAYA AI",
    ): GeminiTurnResult {
        val lower = prompt.lowercase()
        val phoneMatch = Regex("(\\+?[0-9][0-9\\s-]{6,}[0-9])").find(prompt)
        if (phoneMatch != null) {
            val number = phoneMatch.value.replace(Regex("[\\s-]"), "")
            val isSms = lower.contains("sms") || lower.contains("message") || lower.contains("msg") || lower.contains("text")
            if (isSms) {
                val body = prompt.replace(phoneMatch.value, "").replace(Regex("\\b(sms|message|msg|text|send|bhejo|likho|ko|par|to)\\b", RegexOption.IGNORE_CASE), "").trim()
                return GeminiTurnResult(
                    replyText = "",
                    functionActions = listOf(
                        AiFunctionAction(
                            name = "send_sms_message",
                            args = mapOf("number" to number, "text" to body),
                        )
                    ),
                )
            }
            if (lower.contains("call") || lower.contains("dial") || lower.contains("phone") || prompt.contains("کال")) {
                return GeminiTurnResult(
                    replyText = "",
                    functionActions = listOf(
                        AiFunctionAction(
                            name = "dial_phone_number",
                            args = mapOf("number" to number),
                        )
                    ),
                )
            }
        }

        val matched = catalog.filter { app ->
            app.aliases.any { alias ->
                if (alias.any { it in '\u0600'..'\u06FF' }) prompt.contains(alias) else lower.contains(alias.lowercase())
            }
        }
        if (matched.size > 1) {
            return GeminiTurnResult(
                replyText = "",
                functionActions = listOf(
                    AiFunctionAction(
                        name = "run_multi_app_workflow",
                        args = mapOf("workflow_name" to "Voice Workflow"),
                        appIds = matched.map { it.id },
                    )
                ),
            )
        }
        if (matched.size == 1) {
            val target = matched.first()
            return GeminiTurnResult(
                replyText = "",
                functionActions = listOf(
                    AiFunctionAction(
                        name = "launch_android_app",
                        args = mapOf("app_id" to target.id),
                    )
                ),
            )
        }
        if (lower.contains("remind") || lower.contains("yaad")) {
            return GeminiTurnResult(
                replyText = "",
                functionActions = listOf(
                    AiFunctionAction(
                        name = "create_reminder",
                        args = mapOf("title" to prompt, "time_label" to "Saved Reminder"),
                    )
                ),
            )
        }
        return GeminiTurnResult(
            replyText = "$assistantName offline-ready mode me hai. Live Gemini answers aur Web Search ke liye Settings me apni Gemini API key enter karein — lekin app launching, dialer/SMS Intents, voice aur reminders bina key ke bhi kaam karte hain.",
        )
    }
}
