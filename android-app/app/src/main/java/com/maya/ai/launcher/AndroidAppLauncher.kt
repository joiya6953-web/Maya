package com.maya.ai.launcher

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.maya.ai.model.AppAvailabilityStatus
import com.maya.ai.model.AppCategory
import com.maya.ai.model.CompatibleApp
import com.maya.ai.model.LaunchOutcome

/**
 * Native Android PackageManager & Intent launcher.
 * Uses targeted <queries> package visibility in AndroidManifest.xml (no QUERY_ALL_PACKAGES).
 * Never bypasses Android security, lock screens, or app authentication.
 */
object AndroidAppLauncher {

    fun defaultCatalog(): List<CompatibleApp> = listOf(
        CompatibleApp(
            id = "whatsapp",
            name = "WhatsApp",
            packageName = "com.whatsapp",
            altPackages = listOf("com.whatsapp.w4b"),
            category = AppCategory.COMMUNICATION,
            coreRequired = true,
            aliases = listOf("whatsapp", "whats app", "wa", "واٹس ایپ", "واٹساپ"),
            description = "Launch WhatsApp chats directly via PackageManager / Action Intent",
        ),
        CompatibleApp(
            id = "chrome",
            name = "Chrome",
            packageName = "com.android.chrome",
            category = AppCategory.BROWSER,
            coreRequired = true,
            aliases = listOf("chrome", "google chrome", "browser", "کروم", "براؤزر"),
            description = "Launch Chrome or open search URLs directly",
        ),
        CompatibleApp(
            id = "youtube",
            name = "YouTube",
            packageName = "com.google.android.youtube",
            category = AppCategory.MEDIA,
            coreRequired = true,
            aliases = listOf("youtube", "yt", "یوٹیوب"),
            description = "Launch YouTube feed or search videos directly",
        ),
        CompatibleApp(
            id = "instagram",
            name = "Instagram",
            packageName = "com.instagram.android",
            category = AppCategory.SOCIAL,
            coreRequired = true,
            aliases = listOf("instagram", "insta", "ig", "انسٹاگرام", "انسٹا"),
            description = "Launch Instagram directly via Android Intent",
        ),
        CompatibleApp(
            id = "facebook",
            name = "Facebook",
            packageName = "com.facebook.katana",
            altPackages = listOf("com.facebook.lite"),
            category = AppCategory.SOCIAL,
            coreRequired = true,
            aliases = listOf("facebook", "fb", "فیس بک", "فیسبک"),
            description = "Launch Facebook or Facebook Lite directly",
        ),
        CompatibleApp(
            id = "tiktok",
            name = "TikTok",
            packageName = "com.zhiliaoapp.musically",
            altPackages = listOf("com.ss.android.ugc.trill"),
            category = AppCategory.SOCIAL,
            coreRequired = true,
            aliases = listOf("tiktok", "tik tok", "ٹک ٹاک", "ٹکٹاک"),
            description = "Launch TikTok directly",
        ),
        CompatibleApp(
            id = "gallery",
            name = "Gallery",
            packageName = "com.google.android.apps.photos",
            altPackages = listOf("com.sec.android.gallery3d", "com.miui.gallery", "com.coloros.gallery3d"),
            category = AppCategory.SYSTEM,
            coreRequired = true,
            aliases = listOf("gallery", "photos", "google photos", "گیلری", "تصاویر", "فوٹوز"),
            description = "Open phone Gallery / Photos via image/* VIEW Intent",
        ),
        CompatibleApp(
            id = "settings",
            name = "Settings",
            packageName = "com.android.settings",
            category = AppCategory.SYSTEM,
            coreRequired = true,
            isSensitiveSystem = true,
            aliases = listOf("settings", "device settings", "phone settings", "سیٹنگز", "سیٹنگ"),
            description = "Open Android System Settings safely (asks confirmation first)",
        ),
        CompatibleApp(
            id = "maps",
            name = "Google Maps",
            packageName = "com.google.android.apps.maps",
            category = AppCategory.NAVIGATION,
            coreRequired = true,
            aliases = listOf("google maps", "maps", "map", "navigation", "گوگل میپس", "میپس", "نقشہ", "راستہ"),
            description = "Launch Google Maps or turn-by-turn navigation query",
        ),
        // Other compatible installed ecosystem apps
        CompatibleApp(
            id = "telegram",
            name = "Telegram",
            packageName = "org.telegram.messenger",
            category = AppCategory.COMMUNICATION,
            aliases = listOf("telegram", "tg", "ٹیلیگرام"),
            description = "Launch Telegram directly",
        ),
        CompatibleApp(
            id = "spotify",
            name = "Spotify",
            packageName = "com.spotify.music",
            category = AppCategory.MEDIA,
            aliases = listOf("spotify", "music", "اسپاٹیفائی"),
            description = "Launch Spotify music app directly",
        ),
        CompatibleApp(
            id = "gmail",
            name = "Gmail",
            packageName = "com.google.android.gm",
            category = AppCategory.PRODUCTIVITY,
            aliases = listOf("gmail", "email", "mail", "جی میل"),
            description = "Launch Gmail inbox directly",
        ),
        CompatibleApp(
            id = "calendar",
            name = "Google Calendar",
            packageName = "com.google.android.calendar",
            category = AppCategory.PRODUCTIVITY,
            aliases = listOf("calendar", "کیلنڈر"),
            description = "Launch Google Calendar directly",
        ),
        CompatibleApp(
            id = "x",
            name = "X (Twitter)",
            packageName = "com.twitter.android",
            category = AppCategory.SOCIAL,
            aliases = listOf("twitter", "x", "ٹویٹر"),
            description = "Launch X directly",
        ),
        CompatibleApp(
            id = "snapchat",
            name = "Snapchat",
            packageName = "com.snapchat.android",
            category = AppCategory.SOCIAL,
            aliases = listOf("snapchat", "snap", "اسنیپ چیٹ"),
            description = "Launch Snapchat directly",
        ),
        CompatibleApp(
            id = "dialer",
            name = "Phone Dialer",
            packageName = "com.google.android.dialer",
            category = AppCategory.SYSTEM,
            aliases = listOf("dialer", "phone", "call", "فون", "ڈائلر"),
            description = "Open Phone Dialer safely via ACTION_DIAL (user confirms call)",
        ),
        CompatibleApp(
            id = "messages",
            name = "Messages (SMS)",
            packageName = "com.google.android.apps.messaging",
            category = AppCategory.COMMUNICATION,
            aliases = listOf("messages", "sms", "text message", "میسج", "پیغام"),
            description = "Open SMS composer via ACTION_SENDTO smsto: Intent",
        ),
    )

    private fun isPackageInstalled(pm: PackageManager, packageName: String): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageInfo(packageName, PackageManager.PackageInfoFlags.of(0))
            } else {
                @Suppress("DEPRECATION")
                pm.getPackageInfo(packageName, 0)
            }
            true
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    private fun resolveInstalledPackage(pm: PackageManager, app: CompatibleApp): String? {
        if (isPackageInstalled(pm, app.packageName)) return app.packageName
        for (alt in app.altPackages) {
            if (isPackageInstalled(pm, alt)) return alt
        }
        if (app.id == "gallery") {
            val galleryIntent = Intent(Intent.ACTION_VIEW).apply { type = "image/*" }
            if (galleryIntent.resolveActivity(pm) != null) return app.packageName
        }
        if (app.id == "settings") {
            val settingsIntent = Intent(Settings.ACTION_SETTINGS)
            if (settingsIntent.resolveActivity(pm) != null) return app.packageName
        }
        if (app.id == "dialer") {
            val dialIntent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:"))
            if (dialIntent.resolveActivity(pm) != null) return app.packageName
        }
        if (app.id == "messages") {
            val smsIntent = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:"))
            if (smsIntent.resolveActivity(pm) != null) return app.packageName
        }
        return null
    }

    fun discoverApps(
        context: Context,
        selectedIds: Set<String>,
    ): List<CompatibleApp> {
        val pm = context.packageManager
        return defaultCatalog().map { item ->
            val installedPkg = resolveInstalledPackage(pm, item)
            val isSelected = selectedIds.isEmpty() || selectedIds.contains(item.id)
            val availability = when {
                !isSelected -> AppAvailabilityStatus.DISABLED_BY_USER
                installedPkg != null -> AppAvailabilityStatus.INSTALLED
                else -> AppAvailabilityStatus.UNAVAILABLE
            }
            item.copy(
                availability = availability,
                selectedByUser = isSelected,
            )
        }
    }

    fun findAppByCommand(text: String, catalog: List<CompatibleApp>): CompatibleApp? {
        val norm = text.lowercase().trim()
        if (norm.isBlank()) return null
        return catalog.firstOrNull { app ->
            app.id == norm ||
                app.name.lowercase() == norm ||
                app.aliases.any { alias ->
                    if (alias.any { it in '\u0600'..'\u06FF' }) {
                        text.contains(alias)
                    } else {
                        Regex("(^|\\b)${Regex.escape(alias)}(\\b|$)", RegexOption.IGNORE_CASE).containsMatchIn(norm)
                    }
                }
        }
    }

    fun launchApp(
        context: Context,
        app: CompatibleApp,
        actionQuery: String? = null,
        respectSelection: Boolean = true,
    ): LaunchOutcome {
        if (respectSelection && !app.selectedByUser) {
            return LaunchOutcome.DisabledByUser(
                app = app,
                reason = "${app.name} is disabled in your App Discovery selection.",
            )
        }

        val pm = context.packageManager
        val installedPkg = resolveInstalledPackage(pm, app)
        if (installedPkg == null) {
            return LaunchOutcome.Unavailable(
                app = app,
                reason = "${app.name} (${app.packageName}) is not installed on this device.",
            )
        }

        val query = actionQuery?.trim().orEmpty()

        return try {
            val intent: Intent? = when (app.id) {
                "settings" -> Intent(Settings.ACTION_SETTINGS)

                "gallery" -> {
                    val mediaIntent = Intent(Intent.ACTION_VIEW).apply { type = "image/*" }
                    if (mediaIntent.resolveActivity(pm) != null) {
                        mediaIntent
                    } else {
                        pm.getLaunchIntentForPackage(installedPkg)
                    }
                }

                "maps" -> {
                    if (query.isNotEmpty()) {
                        Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=${Uri.encode(query)}")).apply {
                            setPackage(installedPkg)
                        }
                    } else {
                        pm.getLaunchIntentForPackage(installedPkg)
                    }
                }

                "youtube" -> {
                    if (query.isNotEmpty()) {
                        Intent(
                            Intent.ACTION_VIEW,
                            Uri.parse("https://www.youtube.com/results?search_query=${Uri.encode(query)}")
                        ).apply {
                            setPackage(installedPkg)
                        }
                    } else {
                        pm.getLaunchIntentForPackage(installedPkg)
                    }
                }

                "chrome" -> {
                    if (query.isNotEmpty()) {
                        val targetUrl = if (query.startsWith("http://") || query.startsWith("https://")) {
                            query
                        } else {
                            "https://www.google.com/search?q=${Uri.encode(query)}"
                        }
                        Intent(Intent.ACTION_VIEW, Uri.parse(targetUrl)).apply {
                            setPackage(installedPkg)
                        }
                    } else {
                        pm.getLaunchIntentForPackage(installedPkg)
                    }
                }

                "whatsapp" -> {
                    if (query.isNotEmpty()) {
                        Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/?text=${Uri.encode(query)}")).apply {
                            setPackage(installedPkg)
                        }
                    } else {
                        pm.getLaunchIntentForPackage(installedPkg)
                    }
                }

                else -> pm.getLaunchIntentForPackage(installedPkg)
            }

            if (intent == null) {
                return LaunchOutcome.Unavailable(
                    app = app,
                    reason = "No launchable Activity found for ${app.name}.",
                )
            }

            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            LaunchOutcome.Launched(
                app = app,
                detail = if (query.isNotEmpty()) {
                    "Launched ${app.name} ($installedPkg) with \"$query\""
                } else {
                    "Launched ${app.name} ($installedPkg)"
                },
            )
        } catch (_: ActivityNotFoundException) {
            LaunchOutcome.Unavailable(
                app = app,
                reason = "${app.name} could not handle this Android Intent.",
            )
        } catch (ex: SecurityException) {
            LaunchOutcome.Failed(
                appName = app.name,
                reason = "Permission blocked by Android OS: ${ex.message ?: "SecurityException"}",
            )
        } catch (ex: Exception) {
            LaunchOutcome.Failed(
                appName = app.name,
                reason = ex.message ?: "Failed to launch ${app.name}.",
            )
        }
    }

    /**
     * Native Android call launcher using ACTION_DIAL (safe: opens dialer with number pre-filled,
     * no silent background calling without user confirmation or extra CALL_PHONE permission).
     */
    fun call(context: Context, number: String): LaunchOutcome {
        val cleaned = sanitizePhoneNumber(number)
        if (cleaned.isBlank()) {
            return LaunchOutcome.Failed("Phone Dialer", "Valid phone number is required.")
        }
        return try {
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$cleaned")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            if (intent.resolveActivity(context.packageManager) == null) {
                return LaunchOutcome.Failed("Phone Dialer", "No dialer app found on this device.")
            }
            context.startActivity(intent)
            val app = defaultCatalog().first { it.id == "dialer" }
            LaunchOutcome.Launched(app, "Opened Phone Dialer for $cleaned")
        } catch (ex: Exception) {
            LaunchOutcome.Failed("Phone Dialer", ex.message ?: "Unable to open Phone Dialer.")
        }
    }

    /**
     * Native Android SMS composer using ACTION_SENDTO + smsto: URI + sms_body extra
     * (safe: opens SMS screen pre-filled so the user confirms before sending).
     */
    fun message(context: Context, number: String, text: String): LaunchOutcome {
        val cleaned = sanitizePhoneNumber(number)
        if (cleaned.isBlank()) {
            return LaunchOutcome.Failed("Messages (SMS)", "Valid phone number is required.")
        }
        return try {
            val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$cleaned")).apply {
                putExtra("sms_body", text)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            if (intent.resolveActivity(context.packageManager) == null) {
                return LaunchOutcome.Failed("Messages (SMS)", "No SMS messaging app found on this device.")
            }
            context.startActivity(intent)
            val app = defaultCatalog().first { it.id == "messages" }
            LaunchOutcome.Launched(app, "Opened SMS screen for $cleaned")
        } catch (ex: Exception) {
            LaunchOutcome.Failed("Messages (SMS)", ex.message ?: "Unable to open SMS composer.")
        }
    }

    fun sanitizePhoneNumber(raw: String): String {
        val trimmed = raw.trim()
        val hasPlus = trimmed.startsWith("+")
        val digits = trimmed.filter { it.isDigit() }
        if (digits.isEmpty()) return ""
        return if (hasPlus) "+$digits" else digits
    }
}
