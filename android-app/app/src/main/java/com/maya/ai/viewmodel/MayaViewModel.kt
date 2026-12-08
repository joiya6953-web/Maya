package com.maya.ai.viewmodel

import android.app.Application
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.maya.ai.ai.AiFunctionAction
import com.maya.ai.ai.GeminiAiClient
import com.maya.ai.launcher.AndroidAppLauncher
import com.maya.ai.model.AppAvailabilityStatus
import com.maya.ai.model.ChatMessage
import com.maya.ai.model.CompatibleApp
import com.maya.ai.model.LaunchOutcome
import com.maya.ai.model.PendingConfirmation
import com.maya.ai.model.ReminderItem
import com.maya.ai.model.WorkflowChain
import com.maya.ai.model.WorkflowStep
import com.maya.ai.storage.MayaLocalStore
import com.maya.ai.voice.MayaVoiceEngine
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

enum class MayaTab {
    CHAT,
    DISCOVERY,
    WORKFLOWS,
    REMINDERS,
}

class MayaViewModel(application: Application) : AndroidViewModel(application) {

    private val appContext = application.applicationContext
    private val store = MayaLocalStore(appContext)
    val voiceEngine = MayaVoiceEngine(appContext)

    private val _activeTab = MutableStateFlow(MayaTab.CHAT)
    val activeTab: StateFlow<MayaTab> = _activeTab.asStateFlow()

    private val _selectedAppIds = MutableStateFlow(
        store.loadSelectedAppIds(AndroidAppLauncher.defaultCatalog().map { it.id }.toSet())
    )

    private val _apps = MutableStateFlow<List<CompatibleApp>>(emptyList())
    val apps: StateFlow<List<CompatibleApp>> = _apps.asStateFlow()

    private val _messages = MutableStateFlow(store.loadChatHistory())
    val messages: StateFlow<List<ChatMessage>> = _messages.asStateFlow()

    private val _reminders = MutableStateFlow(store.loadReminders())
    val reminders: StateFlow<List<ReminderItem>> = _reminders.asStateFlow()

    private val _workflows = MutableStateFlow(store.loadWorkflows())
    val workflows: StateFlow<List<WorkflowChain>> = _workflows.asStateFlow()

    private val _isThinking = MutableStateFlow(false)
    val isThinking: StateFlow<Boolean> = _isThinking.asStateFlow()

    private val _webSearchEnabled = MutableStateFlow(store.isWebSearchEnabled())
    val webSearchEnabled: StateFlow<Boolean> = _webSearchEnabled.asStateFlow()

    private val _continuousMode = MutableStateFlow(true)
    val continuousMode: StateFlow<Boolean> = _continuousMode.asStateFlow()

    private val _wakeStandbyMode = MutableStateFlow(false)
    val wakeStandbyMode: StateFlow<Boolean> = _wakeStandbyMode.asStateFlow()

    private val _languageTag = MutableStateFlow(store.getLanguageTag())
    val languageTag: StateFlow<String> = _languageTag.asStateFlow()

    private val _apiKey = MutableStateFlow(store.getApiKey())
    val apiKey: StateFlow<String> = _apiKey.asStateFlow()

    private val _assistantName = MutableStateFlow(store.getAssistantName())
    val assistantName: StateFlow<String> = _assistantName.asStateFlow()

    private val _customPersonaPrompt = MutableStateFlow(store.getCustomPersonaPrompt())
    val customPersonaPrompt: StateFlow<String> = _customPersonaPrompt.asStateFlow()

    private val _pendingConfirmation = MutableStateFlow<PendingConfirmation?>(null)
    val pendingConfirmation: StateFlow<PendingConfirmation?> = _pendingConfirmation.asStateFlow()

    private val _workflowStatusLog = MutableStateFlow<List<String>>(emptyList())
    val workflowStatusLog: StateFlow<List<String>> = _workflowStatusLog.asStateFlow()

    init {
        voiceEngine.languageTag = _languageTag.value
        voiceEngine.continuousMode = _continuousMode.value
        voiceEngine.wakeStandbyMode = _wakeStandbyMode.value
        refreshDiscovery()
    }

    fun selectTab(tab: MayaTab) {
        _activeTab.value = tab
    }

    fun refreshDiscovery() {
        _apps.value = AndroidAppLauncher.discoverApps(appContext, _selectedAppIds.value)
    }

    fun toggleAppSelected(appId: String) {
        val next = _selectedAppIds.value.toMutableSet()
        if (next.contains(appId)) next.remove(appId) else next.add(appId)
        _selectedAppIds.value = next
        store.saveSelectedAppIds(next)
        refreshDiscovery()
    }

    fun updateLanguage(tag: String) {
        _languageTag.value = tag
        store.saveLanguageTag(tag)
        voiceEngine.updateTtsLocale(tag)
    }

    fun toggleWebSearch(enabled: Boolean) {
        _webSearchEnabled.value = enabled
        store.setWebSearchEnabled(enabled)
    }

    fun toggleContinuousMode(enabled: Boolean) {
        _continuousMode.value = enabled
        voiceEngine.continuousMode = enabled
    }

    fun toggleWakeStandby(enabled: Boolean) {
        _wakeStandbyMode.value = enabled
        voiceEngine.wakeStandbyMode = enabled
        if (enabled) {
            startVoiceInput()
        }
    }

    fun saveApiKey(key: String) {
        _apiKey.value = key.trim()
        store.saveApiKey(key)
    }

    fun saveEditableProfile(name: String, customPersona: String) {
        val cleanName = name.trim().ifEmpty { "MAYA AI" }
        val cleanPersona = customPersona.trim()
        _assistantName.value = cleanName
        _customPersonaPrompt.value = cleanPersona
        store.saveAssistantName(cleanName)
        store.saveCustomPersonaPrompt(cleanPersona)
    }

    fun startVoiceInput() {
        voiceEngine.startListening { spokenText ->
            if (_wakeStandbyMode.value) {
                val (woke, cmd) = voiceEngine.extractWakeWordCommand(spokenText)
                if (!woke && !voiceEngine.continuousMode) {
                    voiceEngine.startListening { next -> submitUserInput(next) }
                    return@startListening
                }
                if (woke && cmd.isBlank()) {
                    val reply = "Haanji, sun rahi hoon! Boliye kya kholna hai?"
                    appendAssistantMessage(reply, actionBadge = "Wake Mode")
                    voiceEngine.speak(reply, resumeListeningAfter = true)
                    return@startListening
                }
                submitUserInput(if (cmd.isNotBlank()) cmd else spokenText)
            } else {
                submitUserInput(spokenText)
            }
        }
    }

    fun replayVoice(text: String) {
        voiceEngine.speak(text, resumeListeningAfter = false)
    }

    fun stopVoiceAll() {
        voiceEngine.stopSpeaking()
        voiceEngine.stopListening()
    }

    fun submitUserInput(rawText: String) {
        val input = rawText.trim()
        if (input.isEmpty()) return

        appendUserMessage(input)

        val lower = input.lowercase()

        // Direct native Call & SMS command recognition with mandatory user confirmation
        val phoneMatch = Regex("(\\+?[0-9][0-9\\s-]{6,}[0-9])").find(input)
        if (phoneMatch != null) {
            val cleanedNumber = AndroidAppLauncher.sanitizePhoneNumber(phoneMatch.value)
            val isSmsCmd = lower.contains("sms") || lower.contains("message") || lower.contains("msg") || lower.contains("text")
            val isCallCmd = lower.contains("call") || lower.contains("dial") || lower.contains("phone") || input.contains("کال")
            if (isSmsCmd && cleanedNumber.isNotEmpty()) {
                val smsText = input
                    .replace(phoneMatch.value, "")
                    .replace(Regex("\\b(sms|message|msg|text|send|bhejo|likho|ko|par|to|saying)\\b", RegexOption.IGNORE_CASE), "")
                    .trim()
                requestSmsWithConfirmation(cleanedNumber, smsText)
                return
            }
            if (isCallCmd && cleanedNumber.isNotEmpty()) {
                requestCallWithConfirmation(cleanedNumber)
                return
            }
        }

        // Fast native Intent recognition for immediate launch (no latency!)
        val hasOpenIntentVerb = Regex(
            "(^|\\b)(open|launch|start|run|kholo|khol|chalao|dikhao)(\\b|$)|(?:کھولو|چلاؤ|دکھاؤ)",
            RegexOption.IGNORE_CASE,
        ).containsMatchIn(input)

        if (hasOpenIntentVerb) {
            val directApp = AndroidAppLauncher.findAppByCommand(input, _apps.value)
            if (directApp != null) {
                val extractedQuery = extractActionQuery(input)
                dispatchAppLaunchWithSafetyCheck(directApp, extractedQuery)
                return
            }
        }

        // Send to independent Gemini API + Function Calling + Web Search Grounding
        _isThinking.value = true
        viewModelScope.launch {
            val result = GeminiAiClient.processCommand(
                apiKey = _apiKey.value,
                userMessage = input,
                history = _messages.value,
                catalog = _apps.value,
                useWebSearch = _webSearchEnabled.value,
                assistantName = _assistantName.value,
                customPersonaPrompt = _customPersonaPrompt.value,
            )
            _isThinking.value = false

            if (result.functionActions.isNotEmpty()) {
                executeFunctionActions(result.functionActions, result.replyText)
            } else {
                appendAssistantMessage(
                    text = result.replyText,
                    sources = result.sources,
                    actionBadge = if (result.sources.isNotEmpty()) "Web Search" else null,
                )
                voiceEngine.speak(result.replyText, resumeListeningAfter = _continuousMode.value)
            }
        }
    }

    private suspend fun executeFunctionActions(
        actions: List<AiFunctionAction>,
        aiText: String,
    ) {
        for (action in actions) {
            when (action.name) {
                "launch_android_app" -> {
                    val appId = action.args["app_id"].orEmpty()
                    val query = action.args["action_query"]
                    val target = _apps.value.firstOrNull { it.id == appId }
                        ?: AndroidAppLauncher.findAppByCommand(appId, _apps.value)
                    if (target != null) {
                        dispatchAppLaunchWithSafetyCheck(target, query)
                    } else {
                        val err = "App \"$appId\" is not in the supported Android launcher list."
                        appendAssistantMessage(err, actionBadge = "Unavailable")
                        voiceEngine.speak(err, resumeListeningAfter = _continuousMode.value)
                    }
                }

                "check_app_availability" -> {
                    refreshDiscovery()
                    val appId = action.args["app_id"].orEmpty()
                    val target = _apps.value.firstOrNull { it.id == appId }
                    val msg = if (target == null) {
                        "App \"$appId\" is not registered."
                    } else when (target.availability) {
                        AppAvailabilityStatus.INSTALLED -> "${target.name} is installed on this Android phone."
                        AppAvailabilityStatus.UNAVAILABLE -> "${target.name} is unavailable / not installed on this phone."
                        AppAvailabilityStatus.DISABLED_BY_USER -> "${target.name} is currently disabled in App Selection."
                    }
                    appendAssistantMessage(msg, actionBadge = "PackageManager")
                    voiceEngine.speak(msg, resumeListeningAfter = _continuousMode.value)
                }

                "open_app_discovery" -> {
                    refreshDiscovery()
                    _activeTab.value = MayaTab.DISCOVERY
                    val msg = "App Discovery & Selection screen open kar di hai."
                    appendAssistantMessage(msg, actionBadge = "Discovery")
                    voiceEngine.speak(msg, resumeListeningAfter = _continuousMode.value)
                }

                "create_reminder" -> {
                    val title = action.args["title"].orEmpty().ifBlank { "Reminder" }
                    val timeLabel = action.args["time_label"].orEmpty().ifBlank { "Scheduled" }
                    addReminder(title, timeLabel)
                    val msg = "Reminder saved: \"$title\" ($timeLabel)."
                    appendAssistantMessage(msg, actionBadge = "Reminder")
                    voiceEngine.speak(msg, resumeListeningAfter = _continuousMode.value)
                }

                "run_multi_app_workflow" -> {
                    val wfName = action.args["workflow_name"].orEmpty().ifBlank { "Voice Workflow" }
                    val steps = action.appIds.mapIndexed { idx, id ->
                        WorkflowStep(id = "step_${System.currentTimeMillis()}_$idx", appId = id, delaySeconds = 2)
                    }
                    if (steps.isNotEmpty()) {
                        val wf = WorkflowChain(
                            id = "wf_${System.currentTimeMillis()}",
                            name = wfName,
                            description = action.appIds.joinToString(" -> "),
                            steps = steps,
                        )
                        _activeTab.value = MayaTab.WORKFLOWS
                        runWorkflow(wf)
                    }
                }

                "dial_phone_number" -> {
                    val number = action.args["number"].orEmpty()
                    if (number.isNotBlank()) {
                        requestCallWithConfirmation(number)
                    }
                }

                "send_sms_message" -> {
                    val number = action.args["number"].orEmpty()
                    val text = action.args["text"].orEmpty()
                    if (number.isNotBlank()) {
                        requestSmsWithConfirmation(number, text)
                    }
                }
            }
        }
        if (aiText.isNotBlank() && actions.none { it.name == "launch_android_app" || it.name == "dial_phone_number" || it.name == "send_sms_message" }) {
            appendAssistantMessage(aiText)
        }
    }

    fun requestCallWithConfirmation(number: String) {
        val cleaned = AndroidAppLauncher.sanitizePhoneNumber(number)
        if (cleaned.isEmpty()) return
        _pendingConfirmation.value = PendingConfirmation(
            title = "Confirm Call Intent",
            message = "Open Phone Dialer screen for $cleaned? You will confirm the call inside the Dialer.",
            dialNumber = cleaned,
        )
        voiceEngine.speak("Please confirm if you want to dial $cleaned.", resumeListeningAfter = false)
    }

    fun requestSmsWithConfirmation(number: String, text: String) {
        val cleaned = AndroidAppLauncher.sanitizePhoneNumber(number)
        if (cleaned.isEmpty()) return
        val preview = if (text.isNotBlank()) "\nMessage: \"$text\"" else ""
        _pendingConfirmation.value = PendingConfirmation(
            title = "Confirm SMS Intent",
            message = "Open SMS messaging screen for $cleaned?$preview\nYou can review and tap Send inside Messages.",
            smsNumber = cleaned,
            smsBody = text,
        )
        voiceEngine.speak("Please confirm to open SMS screen for $cleaned.", resumeListeningAfter = false)
    }

    fun dispatchAppLaunchWithSafetyCheck(app: CompatibleApp, actionQuery: String? = null) {
        // Ask confirmation before sensitive system actions
        if (app.isSensitiveSystem) {
            _pendingConfirmation.value = PendingConfirmation(
                title = "Confirm Sensitive System Action",
                message = "Open Android System ${app.name}? Maya never alters system settings or bypasses lock screens.",
                appId = app.id,
                actionQuery = actionQuery,
            )
            voiceEngine.speak("Please confirm if you want to open Android System Settings.", resumeListeningAfter = false)
            return
        }
        executeNativeLaunchNow(app, actionQuery)
    }

    fun confirmPendingAction() {
        val pending = _pendingConfirmation.value ?: return
        _pendingConfirmation.value = null

        val dialNum = pending.dialNumber
        if (!dialNum.isNullOrBlank()) {
            when (val outcome = AndroidAppLauncher.call(appContext, dialNum)) {
                is LaunchOutcome.Launched -> {
                    appendAssistantMessage(outcome.detail, actionBadge = "ACTION_DIAL")
                    voiceEngine.speak("Dialer open kar rahi hoon.", resumeListeningAfter = _continuousMode.value)
                }
                is LaunchOutcome.Failed -> {
                    appendAssistantMessage(outcome.reason, actionBadge = "Dial Error")
                    voiceEngine.speak(outcome.reason, resumeListeningAfter = _continuousMode.value)
                }
                else -> Unit
            }
            return
        }

        val smsNum = pending.smsNumber
        if (!smsNum.isNullOrBlank()) {
            when (val outcome = AndroidAppLauncher.message(appContext, smsNum, pending.smsBody.orEmpty())) {
                is LaunchOutcome.Launched -> {
                    appendAssistantMessage(outcome.detail, actionBadge = "ACTION_SENDTO")
                    voiceEngine.speak("Message screen open kar rahi hoon.", resumeListeningAfter = _continuousMode.value)
                }
                is LaunchOutcome.Failed -> {
                    appendAssistantMessage(outcome.reason, actionBadge = "SMS Error")
                    voiceEngine.speak(outcome.reason, resumeListeningAfter = _continuousMode.value)
                }
                else -> Unit
            }
            return
        }

        val appId = pending.appId ?: return
        val app = _apps.value.firstOrNull { it.id == appId } ?: return
        executeNativeLaunchNow(app, pending.actionQuery)
    }

    fun dismissPendingAction() {
        _pendingConfirmation.value = null
    }

    fun requestMicConfirmationDialog() {
        _pendingConfirmation.value = PendingConfirmation(
            title = "Microphone Permission Needed",
            message = "MAYA AI needs Android Microphone access strictly while listening to your voice commands.",
            needsMicPermission = true,
        )
    }

    private fun executeNativeLaunchNow(app: CompatibleApp, actionQuery: String? = null) {
        refreshDiscovery()
        val currentApp = _apps.value.firstOrNull { it.id == app.id } ?: app
        when (val outcome = AndroidAppLauncher.launchApp(appContext, currentApp, actionQuery)) {
            is LaunchOutcome.Launched -> {
                appendAssistantMessage(outcome.detail, actionBadge = "Android Intent")
                voiceEngine.speak("Opening ${currentApp.name}.", resumeListeningAfter = _continuousMode.value)
            }
            is LaunchOutcome.Unavailable -> {
                val msg = "${currentApp.name} is not installed on this device (${currentApp.packageName})."
                appendAssistantMessage(msg, actionBadge = "App Unavailable")
                voiceEngine.speak("${currentApp.name} is unavailable on this phone.", resumeListeningAfter = _continuousMode.value)
            }
            is LaunchOutcome.DisabledByUser -> {
                appendAssistantMessage(outcome.reason, actionBadge = "Disabled")
                voiceEngine.speak(outcome.reason, resumeListeningAfter = _continuousMode.value)
            }
            is LaunchOutcome.Failed -> {
                appendAssistantMessage(outcome.reason, actionBadge = "Launch Error")
                voiceEngine.speak(outcome.reason, resumeListeningAfter = _continuousMode.value)
            }
        }
    }

    fun runWorkflow(workflow: WorkflowChain) {
        viewModelScope.launch {
            val logs = mutableListOf("Starting workflow: ${workflow.name}")
            _workflowStatusLog.value = logs.toList()
            voiceEngine.speak("Running workflow ${workflow.name}.", resumeListeningAfter = false)

            workflow.steps.forEachIndexed { idx, step ->
                val app = _apps.value.firstOrNull { it.id == step.appId }
                if (app == null) {
                    logs.add("${idx + 1}. ${step.appId}: Not found")
                } else {
                    val outcome = AndroidAppLauncher.launchApp(
                        context = appContext,
                        app = app,
                        actionQuery = step.actionNote.takeIf { it.isNotBlank() },
                    )
                    when (outcome) {
                        is LaunchOutcome.Launched -> logs.add("${idx + 1}. ${app.name}: Launched")
                        is LaunchOutcome.Unavailable -> logs.add("${idx + 1}. ${app.name}: Unavailable")
                        is LaunchOutcome.DisabledByUser -> logs.add("${idx + 1}. ${app.name}: Disabled by user")
                        is LaunchOutcome.Failed -> logs.add("${idx + 1}. ${app.name}: ${outcome.reason}")
                    }
                }
                _workflowStatusLog.value = logs.toList()
                if (idx < workflow.steps.lastIndex) {
                    delay(step.delaySeconds.coerceIn(1, 10) * 600L)
                }
            }
        }
    }

    fun addWorkflow(name: String, appIds: List<String>) {
        if (name.isBlank() || appIds.isEmpty()) return
        val steps = appIds.mapIndexed { idx, id ->
            WorkflowStep(id = "step_${System.currentTimeMillis()}_$idx", appId = id, delaySeconds = 3)
        }
        val next = listOf(
            WorkflowChain(
                id = "wf_${System.currentTimeMillis()}",
                name = name.trim(),
                description = appIds.joinToString(" -> "),
                steps = steps,
            )
        ) + _workflows.value
        _workflows.value = next
        store.saveWorkflows(next)
    }

    fun deleteWorkflow(id: String) {
        val next = _workflows.value.filterNot { it.id == id }
        _workflows.value = next
        store.saveWorkflows(next)
    }

    fun addReminder(title: String, timeLabel: String) {
        if (title.isBlank()) return
        val next = listOf(
            ReminderItem(
                id = "rem_${System.currentTimeMillis()}",
                title = title.trim(),
                timeLabel = timeLabel.ifBlank { "Today" },
            )
        ) + _reminders.value
        _reminders.value = next
        store.saveReminders(next)
    }

    fun toggleReminder(id: String) {
        val next = _reminders.value.map { if (it.id == id) it.copy(completed = !it.completed) else it }
        _reminders.value = next
        store.saveReminders(next)
    }

    fun deleteReminder(id: String) {
        val next = _reminders.value.filterNot { it.id == id }
        _reminders.value = next
        store.saveReminders(next)
    }

    fun clearChatHistory() {
        _messages.value = emptyList()
        store.saveChatHistory(emptyList())
    }

    fun openExternalUrl(url: String) {
        if (!url.startsWith("https://") && !url.startsWith("http://")) return
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
            appContext.startActivity(intent)
        } catch (_: Exception) {
        }
    }

    private fun extractActionQuery(prompt: String): String? {
        val regex = Regex("(?:search|for|to|about|par|pe|me|ka rasta)\\s+(.+)$", RegexOption.IGNORE_CASE)
        val match = regex.find(prompt) ?: return null
        return match.groupValues[1]
            .replace(Regex("\\b(kholo|open|chalao|dikhao|please)\\b", RegexOption.IGNORE_CASE), "")
            .trim()
            .takeIf { it.isNotEmpty() }
    }

    private fun appendUserMessage(text: String) {
        val next = _messages.value + ChatMessage(
            id = "u_${System.currentTimeMillis()}",
            isUser = true,
            text = text,
        )
        _messages.value = next
        store.saveChatHistory(next)
    }

    private fun appendAssistantMessage(
        text: String,
        sources: List<com.maya.ai.model.GroundingLink> = emptyList(),
        actionBadge: String? = null,
    ) {
        val next = _messages.value + ChatMessage(
            id = "a_${System.currentTimeMillis()}",
            isUser = false,
            text = text,
            sources = sources,
            actionBadge = actionBadge,
        )
        _messages.value = next
        store.saveChatHistory(next)
    }

    override fun onCleared() {
        voiceEngine.release()
        super.onCleared()
    }
}
