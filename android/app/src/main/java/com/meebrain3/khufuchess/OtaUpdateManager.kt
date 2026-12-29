package com.meebrain3.khufuchess

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.zip.ZipInputStream

/**
 * تحديث الواجهة بدون تحديث التطبيق (OTA):
 * بينزّل manifest.json فيه {version, url, sha256}، ينزّل الـzip، يتأكد من البصمة،
 * ويفك الضغط في filesDir/ota/<version>. الواجهة بعد كده تقرأ النسخة الجاهزة.
 */
object OtaUpdateManager {

    private const val DIR = "ota"
    private const val TIMEOUT = 15000

    private fun root(context: Context): File = File(context.filesDir, DIR).apply { mkdirs() }

    fun currentVersion(context: Context): String {
        val f = File(root(context), "current.txt")
        return if (f.exists()) f.readText().trim() else "bundled"
    }

    fun currentInfo(context: Context): Pair<String, Boolean> {
        val version = currentVersion(context)
        return version to File(File(root(context), version), "index.html").exists()
    }

    fun bundleDir(context: Context): File? {
        val (version, ready) = currentInfo(context)
        return if (ready) File(root(context), version) else null
    }

    fun checkAndDownload(context: Context, manifestUrl: String) {
        Thread {
            runCatching {
                val manifest = JSONObject(fetch(manifestUrl))
                val version = manifest.getString("version")
                val url = manifest.getString("url")
                val sha = manifest.optString("sha256", "")
                if (version == currentVersion(context)) return@runCatching

                val zip = File(root(context), "$version.zip")
                File(root(context), version).deleteRecursively()
                zip.writeBytes(fetchBytes(url))
                if (sha.isNotEmpty() && sha != sha256(zip)) {
                    zip.delete()
                    return@runCatching
                }
                val target = File(root(context), version).apply { mkdirs() }
                unzip(zip, target)
                zip.delete()
                File(root(context), "current.txt").writeText(version)
                cleanOld(context, version)
            }
        }.start()
    }

    private fun cleanOld(context: Context, keep: String) {
        root(context).listFiles()?.forEach { f ->
            if (f.name != keep && f.name != "current.txt") f.deleteRecursively()
        }
    }

    private fun fetch(url: String): String = fetchBytes(url).toString(Charsets.UTF_8)

    private fun fetchBytes(url: String): ByteArray {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = TIMEOUT
        conn.readTimeout = TIMEOUT
        conn.requestMethod = "GET"
        return conn.inputStream.use { it.readBytes() }
    }

    private fun sha256(file: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(8192)
            while (true) {
                val n = input.read(buf)
                if (n <= 0) break
                md.update(buf, 0, n)
            }
        }
        return md.digest().joinToString("") { "%02x".format(it) }
    }

    private fun unzip(zip: File, target: File) {
        ZipInputStream(zip.inputStream()).use { zis ->
            while (true) {
                val entry = zis.nextEntry ?: break
                val out = File(target, entry.name)
                if (!out.canonicalPath.startsWith(target.canonicalPath)) continue
                if (entry.isDirectory) out.mkdirs()
                else {
                    out.parentFile?.mkdirs()
                    out.outputStream().use { zis.copyTo(it) }
                }
                zis.closeEntry()
            }
        }
    }
}
