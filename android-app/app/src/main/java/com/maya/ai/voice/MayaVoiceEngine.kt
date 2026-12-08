package com.maya.ai.voice

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.Locale

class MayaVoiceEngine(
    private val context: Context,
) : TextToSpeech.OnInitListener {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var speechRecognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = TextToSpeech(context, this)
    private var ttsReady = false

    private val _isListening = MutableStateFlow(false)
    val isListening: StateFlow<Boolean> = _isListening.asStateFlow()

    private val _isSpeaking = MutableStateFlow(false)
    val isSpeaking: StateFlow<Boolean> = _isSpeaking.asStateFlow()

    private val _partialTranscript = MutableStateFlow("")
    val partialTranscript: StateFlow<String> = _partialTranscript.asStateFlow()

    private val _voiceError = MutableStateFlow<String?>(null)
    val voiceError: StateFlow<String?> = _voiceError.asStateFlow()

    var languageTag: String = "ur-PK"
    var continuousMode: Boolean = true
    var wakeStandbyMode: Boolean = false

    private var onFinalTranscript: ((String) -> Unit)? = null
    private var lastAutoResumeAllowed = false

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            ttsReady = true
            updateTtsLocale(languageTag)
            tts?.setSpeechRate(0.96f)
            tts?.setPitch(1.04f)
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {
                    _isSpeaking.value = true
                }

                override fun onDone(utteranceId: String?) {
                    _isSpeaking.value = false
                    if (lastAutoResumeAllowed && (continuousMode || wakeStandbyMode)) {
                        mainHandler.postDelayed({
                            onFinalTranscript?.let { cb -> startListening(cb) }
                        }, 350L)
                    }
                }

                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    _isSpeaking.value = false
                }
            })
        }
    }

    fun updateTtsLocale(tag: String) {
        languageTag = tag
        if (!ttsReady) return
        val preferred = if (tag.startsWith("ur")) Locale("ur", "PK") else Locale("en", "IN")
        val res = tts?.setLanguage(preferred)
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            tts?.setLanguage(Locale.US)
        }
    }

    fun speak(text: String, resumeListeningAfter: Boolean = true) {
        val clean = text.trim()
        if (clean.isEmpty()) return
        lastAutoResumeAllowed = resumeListeningAfter
        if (!ttsReady) return
        stopListening()
        _isSpeaking.value = true
        val params = Bundle().apply {
            putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, "maya_tts_${System.currentTimeMillis()}")
        }
        tts?.speak(clean, TextToSpeech.QUEUE_FLUSH, params, "maya_tts_${System.currentTimeMillis()}")
    }

    fun stopSpeaking() {
        lastAutoResumeAllowed = false
        tts?.stop()
        _isSpeaking.value = false
    }

    fun startListening(onResult: (String) -> Unit) {
        onFinalTranscript = onResult
        _voiceError.value = null
        mainHandler.post {
            if (!SpeechRecognizer.isRecognitionAvailable(context)) {
                _voiceError.value = "Android Speech Recognition service is unavailable on this device."
                return@post
            }
            stopSpeaking()
            try {
                speechRecognizer?.destroy()
                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
                    setRecognitionListener(object : RecognitionListener {
                        override fun onReadyForSpeech(params: Bundle?) {
                            _isListening.value = true
                        }

                        override fun onBeginningOfSpeech() {}
                        override fun onRmsChanged(rmsdB: Float) {}
                        override fun onBufferReceived(buffer: ByteArray?) {}

                        override fun onEndOfSpeech() {
                            _isListening.value = false
                        }

                        override fun onError(error: Int) {
                            _isListening.value = false
                            _partialTranscript.value = ""
                            if (wakeStandbyMode && (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT)) {
                                mainHandler.postDelayed({ startListening(onResult) }, 600L)
                            } else if (error != SpeechRecognizer.ERROR_CLIENT) {
                                _voiceError.value = "Speech error code $error — tap Mic to retry."
                            }
                        }

                        override fun onResults(results: Bundle?) {
                            _isListening.value = false
                            _partialTranscript.value = ""
                            val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            val best = matches?.firstOrNull()?.trim().orEmpty()
                            if (best.isNotEmpty()) {
                                onResult(best)
                            } else if (wakeStandbyMode) {
                                mainHandler.postDelayed({ startListening(onResult) }, 500L)
                            }
                        }

                        override fun onPartialResults(partialResults: Bundle?) {
                            val partial = partialResults
                                ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                ?.firstOrNull()
                                .orEmpty()
                            if (partial.isNotBlank()) {
                                _partialTranscript.value = partial
                            }
                        }

                        override fun onEvent(eventType: Int, params: Bundle?) {}
                    })
                }

                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag)
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
                }
                speechRecognizer?.startListening(intent)
            } catch (ex: Exception) {
                _isListening.value = false
                _voiceError.value = ex.message ?: "Unable to start speech recognizer"
            }
        }
    }

    fun stopListening() {
        mainHandler.post {
            _isListening.value = false
            _partialTranscript.value = ""
            try {
                speechRecognizer?.stopListening()
            } catch (_: Exception) {
            }
        }
    }

    fun extractWakeWordCommand(transcript: String): Pair<Boolean, String> {
        val clean = transcript.trim()
        val match = Regex("^(?:hey\\s+|hi\\s+|ok\\s+|suno\\s+)?maya[,:\\s]*(.*)$", RegexOption.IGNORE_CASE).find(clean)
        return if (match != null) {
            true to match.groupValues[1].trim()
        } else {
            false to clean
        }
    }

    fun release() {
        mainHandler.post {
            speechRecognizer?.destroy()
            speechRecognizer = null
        }
        tts?.stop()
        tts?.shutdown()
        tts = null
    }
}
