# ProGuard rules for MAYA AI Release APK
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep class com.maya.ai.model.** { *; }
-dontwarn org.bouncycastle.**
-dontwarn com.google.errorprone.**
