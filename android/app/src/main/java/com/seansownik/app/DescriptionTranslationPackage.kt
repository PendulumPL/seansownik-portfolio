package com.seansownik.app

import android.os.Handler
import android.os.Looper
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.TranslatorOptions

class DescriptionTranslationPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(DescriptionTranslationModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}

private class DescriptionTranslationModule(context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  private val main = Handler(Looper.getMainLooper())
  private val previousDownload = context.getSharedPreferences("description-model-download", 0)
  private val polishModel = TranslateRemoteModel.Builder(TranslateLanguage.POLISH).build()
  private val manager by lazy { RemoteModelManager.getInstance() }
  private var configuration: Task<Unit> = Tasks.forResult(Unit)
  private var download: Task<Void>? = null
  private val translator = lazy {
    val options = TranslatorOptions.Builder()
      .setSourceLanguage(TranslateLanguage.ENGLISH)
      .setTargetLanguage(TranslateLanguage.POLISH)
      .build()
    Translation.getClient(options)
  }

  override fun getName() = "DescriptionTranslation"

  @ReactMethod
  fun prepare(allowMobileData: Boolean, promise: Promise) {
    main.post { configureDownload(if (allowMobileData) "mobile" else "wifi", promise) }
  }

  @ReactMethod
  fun cancel(promise: Promise) {
    main.post { configureDownload("off", promise) }
  }

  private fun configureDownload(mode: String, promise: Promise) {
    // Serialize network changes. ML Kit otherwise reuses the pending request and its old restrictions.
    configuration = configuration.continueWithTask {
      manager.isModelDownloaded(polishModel).onSuccessTask { downloaded ->
        if (downloaded == true && mode == "off") {
          promise.resolve(null)
          return@onSuccessTask Tasks.forResult(Unit)
        }
        val previousMode = previousDownload.getString("mode", "wifi")
        val reset = if (downloaded == true || previousMode == mode) Tasks.forResult(Unit) else {
          manager.deleteDownloadedModel(polishModel).onSuccessTask {
            val canceled = download
            download = null
            canceled?.continueWith { Unit } ?: Tasks.forResult(Unit)
          }
        }
        reset.continueWith { result ->
          result.result
          previousDownload.edit().putString("mode", mode).apply()
          if (mode == "off") {
            promise.resolve(null)
          } else {
            val conditions = DownloadConditions.Builder()
            if (mode == "wifi") conditions.requireWifi()
            val task = download?.takeUnless { it.isComplete }
              ?: translator.value.downloadModelIfNeeded(conditions.build())
            download = task
            task.addOnCompleteListener { completed ->
              if (completed.isSuccessful) promise.resolve(null)
              else promise.reject("PACK_UNAVAILABLE", completed.exception)
            }
          }
          Unit
        }
      }
    }.addOnFailureListener { promise.reject("PACK_UNAVAILABLE", it) }
  }

  @ReactMethod
  fun translate(text: String, promise: Promise) {
    translator.value.translate(text)
      .addOnSuccessListener { promise.resolve(it) }
      .addOnFailureListener { promise.reject("TRANSLATION_UNAVAILABLE", it) }
  }

  override fun invalidate() {
    if (translator.isInitialized()) translator.value.close()
    super.invalidate()
  }
}
