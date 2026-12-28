package com.meebrain3.khufuchess.ota

import android.content.Context
import android.util.Log
import com.meebrain3.khufuchess.BuildConfig
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/**
 * Over-the-air updates for the React Native UI bundle.
 *
 * The manifest looks like:
 *   { "version": 4, "bundle": "https://.../index.android.bundle", "sha256": "..." }
 *
 * A newer, checksum-verified bundle is downloaded next to the app's private files
 * and picked up on the following launch, so UI changes ship without a new APK.
 */
object OtaUpdateManager {

    private const val TAG = "KhufuOta"
    private const val PREFS = "khufu_ota"
    private const val KEY_ACTIVE = "active_bundle"
    private const val KEY_VERSION = "active_version"
    private const val DIR = "ota"
    private val executor = Executors.newSingleThreadExecutor()

    /** Path of the installed bundle, or null to use the bundle packaged in the APK. */
    @JvmStatic
    fun bundleFile(context: Context): String? {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val path = prefs.getString(KEY_ACTIVE, null) ?: return null
        val file = File(path)
        return if (file.exists() && file.length() > 0) file.absolutePath else null
    }

    @JvmStatic
    fun refreshAsync(context: Context) {
        val appContext = context.applicationContext
        executor.execute {
            try {
                refresh(appContext)
            } catch (error: Exception) {
                Log.w(TAG, "OTA check skipped: ${error.message}")
            }
        }
    }

    private fun refresh(context: Context) {
        val manifestUrl = BuildConfig.OTA_MANIFEST_URL
        if (manifestUrl.isBlank()) return

        val manifest = JSONObject(httpGet(manifestUrl))
        val remoteVersion = manifest.optInt("version", 0)
        val bundleUrl = manifest.optString("bundle")
        val expectedSha = manifest.optString("sha256")
        if (bundleUrl.isEmpty()) return

        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (remoteVersion <= prefs.getInt(KEY_VERSION, 0)) return

        val bytes = httpGetBytes(bundleUrl)
        if (bytes.isEmpty()) return
        if (expectedSha.isNotEmpty() && sha256(bytes) != expectedSha.lowercase()) {
            Log.w(TAG, "OTA bundle checksum mismatch, keeping current bundle")
            return
        }

        val dir = File(context.filesDir, DIR).apply { mkdirs() }
        val target = File(dir, "bundle-$remoteVersion.jsbundle")
        target.writeBytes(bytes)
        prefs.edit()
            .putString(KEY_ACTIVE, target.absolutePath)
            .putInt(KEY_VERSION, remoteVersion)
            .apply()
        dir.listFiles()?.forEach { file ->
            if (file.name != target.name) file.delete()
        }
        Log.i(TAG, "OTA bundle $remoteVersion installed, applies on next launch")
    }

    private fun httpGet(url: String): String = String(httpGetBytes(url), Charsets.UTF_8)

    private fun httpGetBytes(url: String): ByteArray {
        val connection = URL(url).openConnection() as HttpURLConnection
        connection.connectTimeout = 10_000
        connection.readTimeout = 30_000
        connection.requestMethod = "GET"
        connection.setRequestProperty("Cache-Control", "no-cache")
        try {
            if (connection.responseCode !in 200..299) {
                throw IllegalStateException("HTTP ${connection.responseCode}")
            }
            return connection.inputStream.use { it.readBytes() }
        } finally {
            connection.disconnect()
        }
    }

    private fun sha256(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
}
