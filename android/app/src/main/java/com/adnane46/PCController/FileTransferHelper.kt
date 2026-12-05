package com.adnane46.PCController

import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets

object FileTransferHelper {
    private const val PREFS_NAME = "remote_pc_transfer_prefs"
    private const val KEY_CUSTOM_TREE_URI = "custom_download_tree_uri"
    private const val KEY_CUSTOM_FOLDER_LABEL = "custom_download_label"
    private const val KEY_RECEIVED_FILES_JSON = "received_files_json"
    private const val KEY_PENDING_CLIPBOARD_TEXT = "pending_clipboard_text"
    private const val DEFAULT_FOLDER_LABEL = "Downloads/RemotePC"

    data class DownloadResult(
        val status: String,
        val fileName: String? = null,
        val uriString: String? = null,
        val mimeType: String? = null,
        val bytesTransferred: Long = 0L
    )

    private data class OutputTarget(
        val outputStream: OutputStream,
        val contentUri: Uri
    )

    fun getDownloadFolderLabel(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val treeUri = prefs.getString(KEY_CUSTOM_TREE_URI, null)
        if (!treeUri.isNullOrBlank()) {
            return prefs.getString(KEY_CUSTOM_FOLDER_LABEL, null) ?: "Custom Folder"
        }
        return DEFAULT_FOLDER_LABEL
    }

    fun setCustomFolder(context: Context, treeUri: Uri, label: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_CUSTOM_TREE_URI, treeUri.toString())
            .putString(KEY_CUSTOM_FOLDER_LABEL, label)
            .apply()
    }

    fun resetCustomFolder(context: Context) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_CUSTOM_TREE_URI)
            .remove(KEY_CUSTOM_FOLDER_LABEL)
            .apply()
    }

    fun guessMimeType(fileName: String): String {
        val dot = fileName.lastIndexOf('.')
        if (dot >= 0 && dot < fileName.length - 1) {
            val ext = fileName.substring(dot + 1).lowercase()
            val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
            if (!mime.isNullOrBlank()) return mime
        }
        return "application/octet-stream"
    }

    @Synchronized
    fun downloadPendingFile(
        context: Context,
        pcIp: String,
        onProgress: ((String, Long, Long, Int) -> Unit)? = null
    ): DownloadResult {
        var metaConn: HttpURLConnection? = null
        var dlConn: HttpURLConnection? = null
        try {
            metaConn = (URL("http://$pcIp:5000/file/pending").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 4000
                readTimeout = 4000
            }
            if (metaConn.responseCode != 200) {
                throw IllegalStateException("Server returned ${metaConn.responseCode}")
            }
            val metaJson = metaConn.inputStream.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
            metaConn.disconnect()
            metaConn = null

            val json = JSONObject(metaJson)
            if (json.isNull("id")) {
                return DownloadResult("empty")
            }

            val fileId = json.getString("id")
            val fileName = json.optString("name", "downloaded_file").ifBlank { "downloaded_file" }
            val totalSize = json.optLong("size", -1L)
            val mimeType = guessMimeType(fileName)

            dlConn = (URL("http://$pcIp:5000/file/download?id=$fileId").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 5000
                readTimeout = 20000
            }
            if (dlConn.responseCode != 200) {
                throw IllegalStateException("Download failed (${dlConn.responseCode})")
            }

            val contentLength = if (totalSize > 0) totalSize else dlConn.contentLengthLong
            val input: InputStream = BufferedInputStream(dlConn.inputStream)
            val outTarget = openOutputTarget(context, fileName, mimeType)

            var downloaded = 0L
            input.use { inStream ->
                outTarget.outputStream.use { outStream ->
                    val buffer = ByteArray(65536)
                    var read: Int
                    var lastEmit = 0L
                    onProgress?.invoke(fileName, 0L, contentLength, 0)
                    while (inStream.read(buffer).also { read = it } != -1) {
                        outStream.write(buffer, 0, read)
                        downloaded += read
                        val now = System.currentTimeMillis()
                        if (now - lastEmit >= 60) {
                            lastEmit = now
                            val pct = if (contentLength > 0) ((downloaded * 100L) / contentLength).toInt().coerceIn(0, 99) else 0
                            onProgress?.invoke(fileName, downloaded, contentLength, pct)
                        }
                    }
                    outStream.flush()
                    onProgress?.invoke(fileName, downloaded, contentLength, 100)
                }
            }

            recordReceivedFile(context, fileName, outTarget.contentUri.toString(), mimeType, downloaded)
            return DownloadResult("success", fileName, outTarget.contentUri.toString(), mimeType, downloaded)
        } finally {
            metaConn?.disconnect()
            dlConn?.disconnect()
        }
    }

    fun saveReceivedImageBytes(context: Context, pngBytes: ByteArray, fileName: String): DownloadResult {
        val mimeType = "image/png"
        val outTarget = openOutputTarget(context, fileName, mimeType)
        outTarget.outputStream.use { out ->
            out.write(pngBytes)
            out.flush()
        }
        val size = pngBytes.size.toLong()
        recordReceivedFile(context, fileName, outTarget.contentUri.toString(), mimeType, size)
        return DownloadResult("success", fileName, outTarget.contentUri.toString(), mimeType, size)
    }

    private fun openOutputTarget(context: Context, fileName: String, mimeType: String): OutputTarget {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val customTreeStr = prefs.getString(KEY_CUSTOM_TREE_URI, null)
        if (!customTreeStr.isNullOrBlank()) {
            try {
                val treeUri = Uri.parse(customTreeStr)
                val parentDocId = DocumentsContract.getTreeDocumentId(treeUri)
                val parentDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, parentDocId)
                val docUri = DocumentsContract.createDocument(context.contentResolver, parentDocUri, mimeType, fileName)
                    ?: throw IllegalStateException("Failed to create file in selected folder")
                val os = context.contentResolver.openOutputStream(docUri)
                    ?: throw IllegalStateException("Failed to open output stream for custom folder")
                return OutputTarget(os, docUri)
            } catch (_: Exception) {
                // Fall back to default Downloads/RemotePC if custom folder permission was revoked
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                put(MediaStore.Downloads.MIME_TYPE, mimeType)
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/RemotePC")
            }
            val resolver = context.contentResolver
            val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IllegalStateException("Failed to create file in Downloads/RemotePC")
            val os = resolver.openOutputStream(uri)
                ?: throw IllegalStateException("Failed to open Downloads output stream")
            return OutputTarget(os, uri)
        } else {
            val downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            val dir = File(downloads, "RemotePC")
            if (!dir.exists()) dir.mkdirs()
            var target = File(dir, fileName)
            if (target.exists()) {
                val dot = fileName.lastIndexOf('.')
                val base = if (dot > 0) fileName.substring(0, dot) else fileName
                val ext = if (dot > 0) fileName.substring(dot) else ""
                target = File(dir, "${base}_${System.currentTimeMillis()}$ext")
            }
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.remotepc.fileprovider", target)
            return OutputTarget(FileOutputStream(target), uri)
        }
    }

    @Synchronized
    fun recordReceivedFile(context: Context, fileName: String, uriString: String, mimeType: String, size: Long) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val existingStr = prefs.getString(KEY_RECEIVED_FILES_JSON, "[]") ?: "[]"
        val existing = try { JSONArray(existingStr) } catch (_: Exception) { JSONArray() }

        val updated = JSONArray()
        val entry = JSONObject().apply {
            put("id", "${System.currentTimeMillis()}_${fileName.hashCode()}")
            put("fileName", fileName)
            put("uri", uriString)
            put("mimeType", mimeType)
            put("size", size)
            put("receivedAt", System.currentTimeMillis())
        }
        updated.put(entry)
        val maxKeep = 30
        for (i in 0 until minOf(existing.length(), maxKeep - 1)) {
            updated.put(existing.getJSONObject(i))
        }

        prefs.edit().putString(KEY_RECEIVED_FILES_JSON, updated.toString()).apply()
    }

    @Synchronized
    fun getReceivedFilesJson(context: Context): JSONArray {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_RECEIVED_FILES_JSON, "[]") ?: "[]"
        return try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
    }

    @Synchronized
    fun clearReceivedFiles(context: Context) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_RECEIVED_FILES_JSON, "[]")
            .apply()
    }

    fun openReceivedFile(context: Context, uriString: String, mimeType: String?) {
        val uri = Uri.parse(uriString)
        val resolvedMime = if (!mimeType.isNullOrBlank()) mimeType else (context.contentResolver.getType(uri) ?: "*/*")
        val viewIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, resolvedMime)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val chooser = Intent.createChooser(viewIntent, "Open File").apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
    }

    fun trySetClipboardText(context: Context, text: String) {
        try {
            val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("RemotePC", text))
        } catch (_: Exception) {
            // Android 10+ may restrict background clipboard writes; pending copy handles it on app return
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_PENDING_CLIPBOARD_TEXT, text)
            .apply()
    }

    fun consumePendingClipboardText(context: Context): String? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val text = prefs.getString(KEY_PENDING_CLIPBOARD_TEXT, null)
        if (text != null) {
            prefs.edit().remove(KEY_PENDING_CLIPBOARD_TEXT).apply()
        }
        return text
    }
}
