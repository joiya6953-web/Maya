package com.maya.ai.model

enum class AppAvailabilityStatus {
    INSTALLED,
    UNAVAILABLE,
    DISABLED_BY_USER,
}

enum class AppCategory(val label: String) {
    COMMUNICATION("Communication"),
    BROWSER("Browser"),
    MEDIA("Media"),
    SOCIAL("Social"),
    SYSTEM("System"),
    NAVIGATION("Navigation"),
    PRODUCTIVITY("Productivity"),
}

data class CompatibleApp(
    val id: String,
    val name: String,
    val packageName: String,
    val altPackages: List<String> = emptyList(),
    val category: AppCategory,
    val coreRequired: Boolean = false,
    val isSensitiveSystem: Boolean = false,
    val aliases: List<String>,
    val description: String,
    val availability: AppAvailabilityStatus = AppAvailabilityStatus.UNAVAILABLE,
    val selectedByUser: Boolean = true,
)

sealed class LaunchOutcome {
    data class Launched(
        val app: CompatibleApp,
        val detail: String,
    ) : LaunchOutcome()

    data class Unavailable(
        val app: CompatibleApp,
        val reason: String,
    ) : LaunchOutcome()

    data class DisabledByUser(
        val app: CompatibleApp,
        val reason: String,
    ) : LaunchOutcome()

    data class Failed(
        val appName: String,
        val reason: String,
    ) : LaunchOutcome()
}

data class GroundingLink(
    val title: String,
    val url: String,
)

data class ChatMessage(
    val id: String,
    val isUser: Boolean,
    val text: String,
    val timestamp: Long = System.currentTimeMillis(),
    val sources: List<GroundingLink> = emptyList(),
    val actionBadge: String? = null,
)

data class ReminderItem(
    val id: String,
    val title: String,
    val timeLabel: String,
    val completed: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
)

data class WorkflowStep(
    val id: String,
    val appId: String,
    val actionNote: String = "",
    val delaySeconds: Int = 3,
)

data class WorkflowChain(
    val id: String,
    val name: String,
    val description: String,
    val steps: List<WorkflowStep>,
)

data class PendingConfirmation(
    val title: String,
    val message: String,
    val appId: String? = null,
    val actionQuery: String? = null,
    val dialNumber: String? = null,
    val smsNumber: String? = null,
    val smsBody: String? = null,
    val needsMicPermission: Boolean = false,
)
