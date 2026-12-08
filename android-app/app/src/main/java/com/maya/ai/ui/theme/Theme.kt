package com.maya.ai.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val MayaBg = Color(0xFF02060B)
val MayaSurface = Color(0xFF06111C)
val MayaSurfaceElevated = Color(0xFF091929)
val MayaCyan = Color(0xFF22D3EE)
val MayaEmerald = Color(0xFF10B981)
val MayaRose = Color(0xFFF43F5E)
val MayaText = Color(0xFFF1F5F9)
val MayaMuted = Color(0xFF94A3B8)

private val MayaDarkScheme = darkColorScheme(
    primary = MayaCyan,
    onPrimary = Color(0xFF021018),
    secondary = MayaEmerald,
    background = MayaBg,
    onBackground = MayaText,
    surface = MayaSurface,
    onSurface = MayaText,
    error = MayaRose,
)

@Composable
fun MayaAiTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MayaDarkScheme,
        content = content,
    )
}
