package com.maya.ai.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Alarm
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.maya.ai.model.AppAvailabilityStatus
import com.maya.ai.model.ChatMessage
import com.maya.ai.model.CompatibleApp
import com.maya.ai.ui.theme.MayaBg
import com.maya.ai.ui.theme.MayaCyan
import com.maya.ai.ui.theme.MayaEmerald
import com.maya.ai.ui.theme.MayaMuted
import com.maya.ai.ui.theme.MayaRose
import com.maya.ai.ui.theme.MayaSurface
import com.maya.ai.ui.theme.MayaSurfaceElevated
import com.maya.ai.ui.theme.MayaText
import com.maya.ai.viewmodel.MayaTab
import com.maya.ai.viewmodel.MayaViewModel

@Composable
fun MayaAppRoot(
    viewModel: MayaViewModel,
    hasMicPermission: Boolean,
    onRequestMicPermission: () -> Unit,
) {
    val activeTab by viewModel.activeTab.collectAsState()
    val apps by viewModel.apps.collectAsState()
    val messages by viewModel.messages.collectAsState()
    val reminders by viewModel.reminders.collectAsState()
    val workflows by viewModel.workflows.collectAsState()
    val workflowLogs by viewModel.workflowStatusLog.collectAsState()
    val isThinking by viewModel.isThinking.collectAsState()
    val isListening by viewModel.voiceEngine.isListening.collectAsState()
    val isSpeaking by viewModel.voiceEngine.isSpeaking.collectAsState()
    val partialTranscript by viewModel.voiceEngine.partialTranscript.collectAsState()
    val voiceError by viewModel.voiceEngine.voiceError.collectAsState()
    val pendingConfirmation by viewModel.pendingConfirmation.collectAsState()
    val webSearchEnabled by viewModel.webSearchEnabled.collectAsState()
    val continuousMode by viewModel.continuousMode.collectAsState()
    val wakeStandby by viewModel.wakeStandbyMode.collectAsState()
    val languageTag by viewModel.languageTag.collectAsState()
    val savedKey by viewModel.apiKey.collectAsState()
    val assistantName by viewModel.assistantName.collectAsState()
    val customPersonaPrompt by viewModel.customPersonaPrompt.collectAsState()

    var showSettings by remember { mutableStateOf(false) }

    pendingConfirmation?.let { pending ->
        AlertDialog(
            onDismissRequest = { viewModel.dismissPendingAction() },
            containerColor = MayaSurfaceElevated,
            title = { Text(pending.title, color = MayaText, fontWeight = FontWeight.Bold) },
            text = { Text(pending.message, color = MayaMuted) },
            confirmButton = {
                Button(
                    onClick = {
                        if (pending.needsMicPermission) {
                            viewModel.dismissPendingAction()
                            onRequestMicPermission()
                        } else {
                            viewModel.confirmPendingAction()
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = MayaCyan),
                ) {
                    Text("Confirm", color = Color.Black, fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.dismissPendingAction() }) {
                    Text("Cancel", color = MayaMuted)
                }
            },
        )
    }

    if (showSettings) {
        SettingsDialog(
            apiKey = savedKey,
            assistantName = assistantName,
            customPersonaPrompt = customPersonaPrompt,
            languageTag = languageTag,
            webSearchEnabled = webSearchEnabled,
            continuousMode = continuousMode,
            wakeStandby = wakeStandby,
            onSaveApiKey = viewModel::saveApiKey,
            onSaveProfile = viewModel::saveEditableProfile,
            onSelectLanguage = viewModel::updateLanguage,
            onToggleWebSearch = viewModel::toggleWebSearch,
            onToggleContinuous = viewModel::toggleContinuousMode,
            onToggleWakeStandby = { enabled ->
                if (enabled && !hasMicPermission) {
                    viewModel.requestMicConfirmationDialog()
                } else {
                    viewModel.toggleWakeStandby(enabled)
                }
            },
            onClearHistory = viewModel::clearChatHistory,
            onDismiss = { showSettings = false },
        )
    }

    Scaffold(
        containerColor = MayaBg,
        topBar = {
            Surface(color = MayaSurface, shadowElevation = 0.dp) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(
                            text = assistantName.uppercase(),
                            color = MayaCyan,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = 1.5.sp,
                        )
                        Text(
                            text = when {
                                isSpeaking -> "Speaking..."
                                isThinking -> "Thinking..."
                                isListening -> "Listening (${if (languageTag.startsWith("ur")) "Urdu" else "English"})..."
                                wakeStandby -> "Wake-Up Standby Ready"
                                else -> "Standalone Android Assistant"
                            },
                            color = MayaMuted,
                            fontSize = 12.sp,
                        )
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (isSpeaking || isListening) {
                            IconButton(onClick = { viewModel.stopVoiceAll() }) {
                                Icon(Icons.Default.Stop, contentDescription = "Stop", tint = MayaRose)
                            }
                        }
                        IconButton(onClick = { showSettings = true }) {
                            Icon(Icons.Default.Settings, contentDescription = "Settings", tint = MayaCyan)
                        }
                    }
                }
            }
        },
        bottomBar = {
            NavigationBar(containerColor = MayaSurface) {
                NavigationBarItem(
                    selected = activeTab == MayaTab.CHAT,
                    onClick = { viewModel.selectTab(MayaTab.CHAT) },
                    icon = { Icon(Icons.Default.ChatBubbleOutline, contentDescription = null) },
                    label = { Text("Chat") },
                )
                NavigationBarItem(
                    selected = activeTab == MayaTab.DISCOVERY,
                    onClick = {
                        viewModel.refreshDiscovery()
                        viewModel.selectTab(MayaTab.DISCOVERY)
                    },
                    icon = { Icon(Icons.Default.Apps, contentDescription = null) },
                    label = { Text("Apps") },
                )
                NavigationBarItem(
                    selected = activeTab == MayaTab.WORKFLOWS,
                    onClick = { viewModel.selectTab(MayaTab.WORKFLOWS) },
                    icon = { Icon(Icons.Default.AutoAwesome, contentDescription = null) },
                    label = { Text("Workflows") },
                )
                NavigationBarItem(
                    selected = activeTab == MayaTab.REMINDERS,
                    onClick = { viewModel.selectTab(MayaTab.REMINDERS) },
                    icon = { Icon(Icons.Default.Alarm, contentDescription = null) },
                    label = { Text("Reminders") },
                )
            }
        },
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(MayaBg),
        ) {
            when (activeTab) {
                MayaTab.CHAT -> ChatScreen(
                    messages = messages,
                    partialTranscript = partialTranscript,
                    voiceError = voiceError,
                    isListening = isListening,
                    isThinking = isThinking,
                    onSend = viewModel::submitUserInput,
                    onMicClick = {
                        if (!hasMicPermission) {
                            viewModel.requestMicConfirmationDialog()
                        } else if (isListening) {
                            viewModel.voiceEngine.stopListening()
                        } else {
                            viewModel.startVoiceInput()
                        }
                    },
                    onReplayVoice = viewModel::replayVoice,
                    onOpenSourceUrl = viewModel::openExternalUrl,
                )

                MayaTab.DISCOVERY -> DiscoveryScreen(
                    apps = apps,
                    onRefresh = viewModel::refreshDiscovery,
                    onToggleSelect = viewModel::toggleAppSelected,
                    onLaunch = { app -> viewModel.dispatchAppLaunchWithSafetyCheck(app) },
                )

                MayaTab.WORKFLOWS -> WorkflowsScreen(
                    apps = apps,
                    workflows = workflows,
                    logs = workflowLogs,
                    onRunWorkflow = viewModel::runWorkflow,
                    onCreateWorkflow = viewModel::addWorkflow,
                    onDeleteWorkflow = viewModel::deleteWorkflow,
                )

                MayaTab.REMINDERS -> RemindersScreen(
                    reminders = reminders,
                    onAdd = viewModel::addReminder,
                    onToggle = viewModel::toggleReminder,
                    onDelete = viewModel::deleteReminder,
                )
            }
        }
    }
}

@Composable
private fun ChatScreen(
    messages: List<ChatMessage>,
    partialTranscript: String,
    voiceError: String?,
    isListening: Boolean,
    isThinking: Boolean,
    onSend: (String) -> Unit,
    onMicClick: () -> Unit,
    onReplayVoice: (String) -> Unit,
    onOpenSourceUrl: (String) -> Unit,
) {
    var inputText by remember { mutableStateOf("") }
    val listState = rememberLazyListState()

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.lastIndex)
        }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        if (!voiceError.isNullOrBlank()) {
            Text(
                text = voiceError,
                color = MayaRose,
                fontSize = 12.sp,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF280912))
                    .padding(horizontal = 14.dp, vertical = 6.dp),
            )
        }

        if (partialTranscript.isNotBlank()) {
            Text(
                text = "Heard: $partialTranscript",
                color = MayaCyan,
                fontSize = 12.sp,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(MayaSurface)
                    .padding(horizontal = 14.dp, vertical = 6.dp),
            )
        }

        LazyColumn(
            state = listState,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentPadding = PaddingValues(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            items(messages, key = { it.id }) { msg ->
                ChatBubble(
                    message = msg,
                    onReplayVoice = { onReplayVoice(msg.text) },
                    onOpenSource = onOpenSourceUrl,
                )
            }
            if (isThinking) {
                item {
                    Text(
                        text = "MAYA AI is processing...",
                        color = MayaCyan,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(8.dp),
                    )
                }
            }
        }

        HorizontalDivider(color = Color(0xFF132638))

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(MayaSurface)
                .padding(horizontal = 10.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(if (isListening) MayaRose else Color(0xFF0A2233))
                    .clickable { onMicClick() },
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Default.Mic,
                    contentDescription = "Voice Input",
                    tint = if (isListening) Color.White else MayaCyan,
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
            OutlinedTextField(
                value = inputText,
                onValueChange = { inputText = it },
                placeholder = { Text("Speak or type (Urdu / English)...", fontSize = 13.sp, color = MayaMuted) },
                modifier = Modifier.weight(1f),
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MayaCyan,
                    unfocusedBorderColor = Color(0xFF1B344B),
                    focusedTextColor = MayaText,
                    unfocusedTextColor = MayaText,
                ),
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = {
                    if (inputText.isNotBlank()) {
                        onSend(inputText)
                        inputText = ""
                    }
                },
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = MayaCyan)
            }
        }
    }
}

@Composable
private fun ChatBubble(
    message: ChatMessage,
    onReplayVoice: () -> Unit,
    onOpenSource: (String) -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (message.isUser) Alignment.End else Alignment.Start,
    ) {
        Surface(
            color = if (message.isUser) Color(0xFF0A2A3B) else MayaSurface,
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(
                1.dp,
                if (message.isUser) MayaCyan.copy(alpha = 0.4f) else Color(0xFF15293A),
            ),
            modifier = Modifier.fillMaxWidth(0.9f),
        ) {
            Column(modifier = Modifier.padding(12.dp)) {
                if (!message.actionBadge.isNullOrBlank()) {
                    Text(
                        text = message.actionBadge.uppercase(),
                        color = MayaEmerald,
                        fontSize = 10.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                }
                Text(text = message.text, color = MayaText, fontSize = 14.sp, lineHeight = 20.sp)

                if (message.sources.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    message.sources.forEach { src ->
                        Text(
                            text = "Web: ${src.title}",
                            color = MayaCyan,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier
                                .clickable { onOpenSource(src.url) }
                                .padding(vertical = 2.dp),
                        )
                    }
                }

                if (!message.isUser) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(
                        modifier = Modifier.clickable { onReplayVoice() },
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            Icons.Default.VolumeUp,
                            contentDescription = "Replay Voice",
                            tint = MayaCyan,
                            modifier = Modifier.size(16.dp),
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Replay Voice", color = MayaCyan, fontSize = 11.sp, fontWeight = FontWeight.Medium)
                    }
                }
            }
        }
    }
}

@Composable
private fun DiscoveryScreen(
    apps: List<CompatibleApp>,
    onRefresh: () -> Unit,
    onToggleSelect: (String) -> Unit,
    onLaunch: (CompatibleApp) -> Unit,
) {
    Column(modifier = Modifier.fillMaxSize().padding(14.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("App Discovery & Selection", color = MayaText, fontSize = 16.sp, fontWeight = FontWeight.Bold)
                Text(
                    "Targeted PackageManager scan (WhatsApp, Chrome, YouTube, Instagram, Facebook, TikTok, Gallery, Settings, Maps & more)",
                    color = MayaMuted,
                    fontSize = 11.sp,
                )
            }
            IconButton(onClick = onRefresh) {
                Icon(Icons.Default.Refresh, contentDescription = "Scan", tint = MayaCyan)
            }
        }
        Spacer(modifier = Modifier.height(10.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(apps, key = { it.id }) { app ->
                Surface(
                    color = MayaSurface,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Color(0xFF152A3C)),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Checkbox(
                            checked = app.selectedByUser,
                            onCheckedChange = { onToggleSelect(app.id) },
                            colors = CheckboxDefaults.colors(checkedColor = MayaEmerald),
                        )
                        Column(modifier = Modifier.weight(1f).padding(horizontal = 8.dp)) {
                            Text(app.name, color = MayaText, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                            Text(app.packageName, color = MayaMuted, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                            Text(
                                text = when (app.availability) {
                                    AppAvailabilityStatus.INSTALLED -> "Installed"
                                    AppAvailabilityStatus.UNAVAILABLE -> "Unavailable"
                                    AppAvailabilityStatus.DISABLED_BY_USER -> "Disabled in Selection"
                                },
                                color = when (app.availability) {
                                    AppAvailabilityStatus.INSTALLED -> MayaEmerald
                                    AppAvailabilityStatus.UNAVAILABLE -> MayaRose
                                    AppAvailabilityStatus.DISABLED_BY_USER -> MayaMuted
                                },
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                        OutlinedButton(
                            onClick = { onLaunch(app) },
                            border = BorderStroke(1.dp, MayaCyan.copy(alpha = 0.5f)),
                        ) {
                            Text("Open", color = MayaCyan, fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun WorkflowsScreen(
    apps: List<CompatibleApp>,
    workflows: List<com.maya.ai.model.WorkflowChain>,
    logs: List<String>,
    onRunWorkflow: (com.maya.ai.model.WorkflowChain) -> Unit,
    onCreateWorkflow: (String, List<String>) -> Unit,
    onDeleteWorkflow: (String) -> Unit,
) {
    var wfName by remember { mutableStateOf("") }
    val selectedIds = remember { mutableStateListOf<String>() }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            Text("Multi-App Workflow Task Manager", color = MayaText, fontSize = 16.sp, fontWeight = FontWeight.Bold)
            Text("Launch ordered Android app chains cleanly with per-step error checks.", color = MayaMuted, fontSize = 12.sp)
        }

        if (logs.isNotEmpty()) {
            item {
                Surface(
                    color = MayaSurfaceElevated,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, MayaCyan.copy(alpha = 0.35f)),
                ) {
                    Column(modifier = Modifier.fillMaxWidth().padding(12.dp)) {
                        Text("EXECUTION LOG", color = MayaCyan, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                        Spacer(modifier = Modifier.height(4.dp))
                        logs.forEach { line ->
                            Text(line, color = MayaText, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        items(workflows, key = { it.id }) { wf ->
            Surface(
                color = MayaSurface,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, Color(0xFF152A3C)),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(wf.name, color = MayaText, fontSize = 14.sp, fontWeight = FontWeight.Bold)
                        Text(wf.description, color = MayaMuted, fontSize = 12.sp)
                    }
                    Row {
                        IconButton(onClick = { onRunWorkflow(wf) }) {
                            Icon(Icons.Default.PlayArrow, contentDescription = "Run", tint = MayaEmerald)
                        }
                        IconButton(onClick = { onDeleteWorkflow(wf.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete", tint = MayaRose)
                        }
                    }
                }
            }
        }

        item {
            Surface(
                color = MayaSurface,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, Color(0xFF152A3C)),
            ) {
                Column(modifier = Modifier.fillMaxWidth().padding(12.dp)) {
                    Text("Create Multi-App Workflow", color = MayaCyan, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = wfName,
                        onValueChange = { wfName = it },
                        placeholder = { Text("Workflow Name (e.g. Evening Routine)", color = MayaMuted) },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("Tap apps to add in order (${selectedIds.size} selected):", color = MayaMuted, fontSize = 11.sp)
                    Spacer(modifier = Modifier.height(6.dp))
                    apps.take(9).chunked(3).forEach { rowApps ->
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            rowApps.forEach { app ->
                                val isPicked = selectedIds.contains(app.id)
                                OutlinedButton(
                                    modifier = Modifier.weight(1f),
                                    onClick = { if (isPicked) selectedIds.remove(app.id) else selectedIds.add(app.id) },
                                    border = BorderStroke(1.dp, if (isPicked) MayaEmerald else Color(0xFF1E374D)),
                                ) {
                                    Text(
                                        app.name,
                                        color = if (isPicked) MayaEmerald else MayaText,
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                    )
                                }
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Button(
                        onClick = {
                            onCreateWorkflow(wfName, selectedIds.toList())
                            wfName = ""
                            selectedIds.clear()
                        },
                        enabled = wfName.isNotBlank() && selectedIds.isNotEmpty(),
                        colors = ButtonDefaults.buttonColors(containerColor = MayaCyan),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Save Workflow", color = Color.Black, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun RemindersScreen(
    reminders: List<com.maya.ai.model.ReminderItem>,
    onAdd: (String, String) -> Unit,
    onToggle: (String) -> Unit,
    onDelete: (String) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var timeLabel by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize().padding(14.dp)) {
        Text("Reminders", color = MayaText, fontSize = 16.sp, fontWeight = FontWeight.Bold)
        Spacer(modifier = Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                placeholder = { Text("Reminder task", color = MayaMuted) },
                modifier = Modifier.weight(1f),
                singleLine = true,
            )
            OutlinedTextField(
                value = timeLabel,
                onValueChange = { timeLabel = it },
                placeholder = { Text("Time", color = MayaMuted) },
                modifier = Modifier.width(100.dp),
                singleLine = true,
            )
            Button(
                onClick = {
                    if (title.isNotBlank()) {
                        onAdd(title, timeLabel)
                        title = ""
                        timeLabel = ""
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = MayaCyan),
            ) {
                Icon(Icons.Default.Check, contentDescription = "Add", tint = Color.Black)
            }
        }
        Spacer(modifier = Modifier.height(12.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(reminders, key = { it.id }) { item ->
                Surface(
                    color = MayaSurface,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Color(0xFF152A3C)),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(checked = item.completed, onCheckedChange = { onToggle(item.id) })
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, color = MayaText, fontSize = 14.sp)
                            Text(item.timeLabel, color = MayaCyan, fontSize = 11.sp)
                        }
                        IconButton(onClick = { onDelete(item.id) }) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete", tint = MayaRose)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SettingsDialog(
    apiKey: String,
    assistantName: String,
    customPersonaPrompt: String,
    languageTag: String,
    webSearchEnabled: Boolean,
    continuousMode: Boolean,
    wakeStandby: Boolean,
    onSaveApiKey: (String) -> Unit,
    onSaveProfile: (String, String) -> Unit,
    onSelectLanguage: (String) -> Unit,
    onToggleWebSearch: (Boolean) -> Unit,
    onToggleContinuous: (Boolean) -> Unit,
    onToggleWakeStandby: (Boolean) -> Unit,
    onClearHistory: () -> Unit,
    onDismiss: () -> Unit,
) {
    var keyDraft by remember { mutableStateOf(apiKey) }
    var nameDraft by remember { mutableStateOf(assistantName) }
    var personaDraft by remember { mutableStateOf(customPersonaPrompt) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MayaSurfaceElevated,
        title = { Text("Editable Assistant Settings", color = MayaText, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = nameDraft,
                    onValueChange = { nameDraft = it },
                    label = { Text("Assistant Name") },
                    singleLine = true,
                )
                OutlinedTextField(
                    value = personaDraft,
                    onValueChange = { personaDraft = it },
                    label = { Text("Custom Instructions / Persona") },
                    maxLines = 3,
                )
                OutlinedTextField(
                    value = keyDraft,
                    onValueChange = { keyDraft = it },
                    label = { Text("Gemini API Key (Encrypted Local)") },
                    singleLine = true,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { onSelectLanguage("ur-PK") }) {
                        Text(if (languageTag.startsWith("ur")) "Urdu (Active)" else "Urdu")
                    }
                    OutlinedButton(onClick = { onSelectLanguage("en-IN") }) {
                        Text(if (languageTag.startsWith("en")) "English (Active)" else "English")
                    }
                }
                SettingSwitchRow("Live Web Search", webSearchEnabled, onToggleWebSearch)
                SettingSwitchRow("Continuous Voice", continuousMode, onToggleContinuous)
                SettingSwitchRow("Wake-Up Standby (\"Hey Maya\")", wakeStandby, onToggleWakeStandby)
                TextButton(onClick = onClearHistory) {
                    Text("Clear Chat History", color = MayaRose)
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSaveApiKey(keyDraft)
                    onSaveProfile(nameDraft, personaDraft)
                    onDismiss()
                },
                colors = ButtonDefaults.buttonColors(containerColor = MayaCyan),
            ) {
                Text("Save", color = Color.Black, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Close", color = MayaMuted) }
        },
    )
}

@Composable
private fun SettingSwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(label, color = MayaText, fontSize = 13.sp)
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            colors = SwitchDefaults.colors(checkedThumbColor = Color.Black, checkedTrackColor = MayaCyan),
        )
    }
}
