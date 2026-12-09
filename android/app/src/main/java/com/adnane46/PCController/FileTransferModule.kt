package com.adnane46.PCController

import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import android.provider.Settings
import android.util.Base64
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class FileTransferModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val PICK_FILE_REQUEST = 9101
        private const val PICK_FOLDER_REQUEST = 9102
        private const val PROGRESS_EVENT = "FileTransferProgress"
    }

    private var pendingPromise: Promise? = null
    private var pendingTargetIp: String? = null
    private var pendingFolderPromise: Promise? = null

    private val activityEventListener: ActivityEventListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode == PICK_FILE_REQUEST) {
                val promise = pendingPromise
                val targetIp = pendingTargetIp
                pendingPromise = null
                pendingTargetIp = null
                if (promise == null) return

                if (resultCode != Activity.RESULT_OK || data?.data == null || targetIp.isNullOrBlank()) {
                    val res = Arguments.createMap().apply { putString("status", "cancelled") }
                    promise.resolve(res)
                    return
                }
                val fileUri = data.data!!
                Thread { uploadFileUri(targetIp, fileUri, promise) }.start()
                return
            }

            if (requestCode == PICK_FOLDER_REQUEST) {
                val promise = pendingFolderPromise
                pendingFolderPromise = null
                if (promise == null) return

                if (resultCode != Activity.RESULT_OK || data?.data == null) {
                    val res = Arguments.createMap().apply { putString("status", "cancelled") }
                    promise.resolve(res)
                    return
                }
                try {
                    val treeUri = data.data!!
                    val flags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    reactContext.contentResolver.takePersistableUriPermission(treeUri, flags)
                    val label = extractReadableTreeLabel(treeUri)
                    FileTransferHelper.setCustomFolder(reactContext, treeUri, label)
                    val res = Arguments.createMap().apply {
                        putString("status", "success")
                        putString("label", label)
                    }
                    promise.resolve(res)
                } catch (e: Exception) {
                    promise.reject("FOLDER_PICK_ERROR", e.message, e)
                }
            }
        }
    }

    init {
        reactContext.addActivityEventListener(activityEventListener)
    }

    override fun getName(): String = "FileTransfer"

    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}

    @ReactMethod
    fun pickAndSendFile(pcIp: String, promise: Promise) {
        val activity = reactContext.currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Current activity is unavailable")
            return
        }
        if (pendingPromise != null) {
            promise.reject("BUSY", "File picker is already open")
            return
        }
        pendingPromise = promise
        pendingTargetIp = pcIp
        try {
            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
            }
            activity.startActivityForResult(intent, PICK_FILE_REQUEST)
        } catch (e: Exception) {
            pendingPromise = null
            pendingTargetIp = null
            promise.reject("PICKER_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun downloadPendingFile(pcIp: String, promise: Promise) {
        Thread {
            try {
                val result = FileTransferHelper.downloadPendingFile(reactContext, pcIp) { name, transferred, total, pct ->
                    emitProgress("download", name, transferred, total, pct)
                }
                val res = Arguments.createMap().apply {
                    putString("status", result.status)
                    if (result.fileName != null) putString("fileName", result.fileName)
                    if (result.uriString != null) putString("uri", result.uriString)
                    putDouble("bytesTransferred", result.bytesTransferred.toDouble())
                }
                promise.resolve(res)
            } catch (e: Exception) {
                promise.reject("DOWNLOAD_EXCEPTION", e.message, e)
            }
        }.start()
    }

    @ReactMethod
    fun pickDownloadFolder(promise: Promise) {
        val activity = reactContext.currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Current activity is unavailable")
            return
        }
        if (pendingFolderPromise != null) {
            promise.reject("BUSY", "Folder picker is already open")
            return
        }
        pendingFolderPromise = promise
        try {
            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
            }
            activity.startActivityForResult(intent, PICK_FOLDER_REQUEST)
        } catch (e: Exception) {
            pendingFolderPromise = null
            promise.reject("FOLDER_PICKER_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getDownloadFolderLabel(promise: Promise) {
        promise.resolve(FileTransferHelper.getDownloadFolderLabel(reactContext))
    }

    @ReactMethod
    fun resetDownloadFolder(promise: Promise) {
        FileTransferHelper.resetCustomFolder(reactContext)
        promise.resolve(FileTransferHelper.getDownloadFolderLabel(reactContext))
    }

    @ReactMethod
    fun getReceivedFiles(promise: Promise) {
        try {
            val jsonArr = FileTransferHelper.getReceivedFilesJson(reactContext)
            val result = Arguments.createArray()
            for (i in 0 until jsonArr.length()) {
                val obj = jsonArr.getJSONObject(i)
                val map = Arguments.createMap().apply {
                    putString("id", obj.optString("id"))
                    putString("fileName", obj.optString("fileName"))
                    putString("uri", obj.optString("uri"))
                    putString("mimeType", obj.optString("mimeType"))
                    putDouble("size", obj.optDouble("size", 0.0))
                    putDouble("receivedAt", obj.optDouble("receivedAt", 0.0))
                }
                result.pushMap(map)
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("RECEIVED_FILES_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun clearReceivedFiles(promise: Promise) {
        FileTransferHelper.clearReceivedFiles(reactContext)
        promise.resolve(true)
    }

    @ReactMethod
    fun openFile(uriString: String, mimeType: String?, promise: Promise) {
        try {
            FileTransferHelper.openReceivedFile(reactContext, uriString, mimeType)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("OPEN_FILE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun consumePendingClipboardText(promise: Promise) {
        promise.resolve(FileTransferHelper.consumePendingClipboardText(reactContext))
    }

    @ReactMethod
    fun prepareClipboardImage(uriString: String, promise: Promise) {
        Thread {
            var bitmap: Bitmap? = null
            try {
                val uri = Uri.parse(uriString)
                val maxDimension = 1920

                bitmap = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    val source = ImageDecoder.createSource(reactContext.contentResolver, uri)
                    ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
                        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                        val w = info.size.width
                        val h = info.size.height
                        if (w > maxDimension || h > maxDimension) {
                            val scale = minOf(maxDimension.toFloat() / w, maxDimension.toFloat() / h)
                            decoder.setTargetSize(
                                (w * scale).toInt().coerceAtLeast(1),
                                (h * scale).toInt().coerceAtLeast(1)
                            )
                        }
                    }
                } else {
                    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                    reactContext.contentResolver.openInputStream(uri)?.use {
                        BitmapFactory.decodeStream(it, null, bounds)
                    }
                    var sampleSize = 1
                    while (bounds.outWidth / sampleSize > maxDimension || bounds.outHeight / sampleSize > maxDimension) {
                        sampleSize *= 2
                    }
                    val opts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
                    val decoded = reactContext.contentResolver.openInputStream(uri)?.use {
                        BitmapFactory.decodeStream(it, null, opts)
                    } ?: throw IllegalStateException("Could not decode selected image")
                    if (decoded.width > maxDimension || decoded.height > maxDimension) {
                        val scale = minOf(maxDimension.toFloat() / decoded.width, maxDimension.toFloat() / decoded.height)
                        val scaled = Bitmap.createScaledBitmap(
                            decoded,
                            (decoded.width * scale).toInt().coerceAtLeast(1),
                            (decoded.height * scale).toInt().coerceAtLeast(1),
                            true
                        )
                        if (scaled !== decoded) decoded.recycle()
                        scaled
                    } else {
                        decoded
                    }
                }

                val baos = ByteArrayOutputStream()
                if (bitmap.hasAlpha()) {
                    bitmap.compress(Bitmap.CompressFormat.PNG, 100, baos)
                } else {
                    bitmap.compress(Bitmap.CompressFormat.JPEG, 88, baos)
                }
                val encoded = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
                promise.resolve(encoded)
            } catch (e: Exception) {
                promise.reject("PREPARE_IMAGE_ERROR", e.message, e)
            } finally {
                try {
                    bitmap?.recycle()
                } catch (_: Exception) {
                }
            }
        }.start()
    }

    private fun uploadFileUri(pcIp: String, uri: Uri, promise: Promise) {
        var conn: HttpURLConnection? = null
        try {
            val (fileName, fileSize) = queryFileMeta(uri)
            val encodedName = URLEncoder.encode(fileName, "UTF-8")

            conn = (URL("http://$pcIp:5000/file/upload").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 5000
                readTimeout = 30000
                doOutput = true
                setRequestProperty("Content-Type", "application/octet-stream")
                setRequestProperty("X-File-Name", encodedName)
                if (fileSize > 0) {
                    setRequestProperty("X-File-Size", fileSize.toString())
                    setFixedLengthStreamingMode(fileSize)
                } else {
                    setChunkedStreamingMode(65536)
                }
            }

            val inputStream = reactContext.contentResolver.openInputStream(uri)
                ?: throw IllegalStateException("Cannot open selected file")

            inputStream.use { inStream ->
                conn.outputStream.use { outStream ->
                    val buffer = ByteArray(65536)
                    var sent = 0L
                    var read: Int
                    var lastEmit = 0L
                    emitProgress("upload", fileName, 0L, fileSize, 0)
                    while (inStream.read(buffer).also { read = it } != -1) {
                        outStream.write(buffer, 0, read)
                        sent += read
                        val now = System.currentTimeMillis()
                        if (now - lastEmit >= 60) {
                            lastEmit = now
                            val pct = if (fileSize > 0) ((sent * 100L) / fileSize).toInt().coerceIn(0, 99) else 0
                            emitProgress("upload", fileName, sent, fileSize, pct)
                        }
                    }
                    outStream.flush()
                }
            }

            val status = conn.responseCode
            if (status in 200..299) {
                emitProgress("upload", fileName, fileSize, fileSize, 100)
                val res = Arguments.createMap().apply {
                    putString("status", "success")
                    putString("fileName", fileName)
                    putDouble("bytesTransferred", fileSize.toDouble())
                }
                promise.resolve(res)
            } else {
                promise.reject("UPLOAD_ERROR", "Server returned HTTP $status")
            }
        } catch (e: Exception) {
            promise.reject("UPLOAD_EXCEPTION", e.message, e)
        } finally {
            conn?.disconnect()
        }
    }

    private fun queryFileMeta(uri: Uri): Pair<String, Long> {
        var name = "shared_file"
        var size = -1L
        reactContext.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeIndex = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (nameIndex >= 0) {
                    val foundName = cursor.getString(nameIndex)
                    if (!foundName.isNullOrBlank()) name = foundName
                }
                if (sizeIndex >= 0 && !cursor.isNull(sizeIndex)) {
                    size = cursor.getLong(sizeIndex)
                }
            }
        }
        return Pair(name, size)
    }

    @ReactMethod
    fun getSystemDeviceName(promise: Promise) {
        try {
            var name: String? = null
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N_MR1) {
                name = Settings.Global.getString(reactContext.contentResolver, Settings.Global.DEVICE_NAME)
            }
            if (name.isNullOrBlank()) {
                val manufacturer = Build.MANUFACTURER?.trim().orEmpty()
                val model = Build.MODEL?.trim().orEmpty()
                name = when {
                    model.isEmpty() -> manufacturer
                    manufacturer.isEmpty() -> model
                    model.startsWith(manufacturer, ignoreCase = true) -> model
                    else -> "${manufacturer.replaceFirstChar { it.uppercase() }} $model"
                }
            }
            promise.resolve(if (!name.isNullOrBlank()) name else "Android Phone")
        } catch (_: Exception) {
            val fallback = Build.MODEL?.trim().orEmpty()
            promise.resolve(fallback.ifEmpty { "Android Phone" })
        }
    }

    private fun extractReadableTreeLabel(treeUri: Uri): String {
        val last = treeUri.lastPathSegment ?: return "Custom Folder"
        return last.removePrefix("primary:").ifBlank { "Internal Storage" }
    }

    private fun emitProgress(direction: String, fileName: String, transferred: Long, total: Long, percent: Int) {
        val map = Arguments.createMap().apply {
            putString("direction", direction)
            putString("fileName", fileName)
            putDouble("bytesTransferred", transferred.toDouble())
            putDouble("totalBytes", total.toDouble())
            putInt("percent", percent)
        }
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(PROGRESS_EVENT, map)
    }
}
