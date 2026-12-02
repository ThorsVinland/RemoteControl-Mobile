package com.adnane46.PCController

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.IBinder
import android.util.Base64
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets

class RemoteNotificationCleanupService : Service() {

    companion object {
        @Volatile
        private var isPolling = false
        private var pollThread: Thread? = null

        @Synchronized
        fun startBackgroundPoll(appContext: Context, pcIp: String) {
            stopBackgroundPoll()
            if (pcIp.isBlank()) return
            isPolling = true
            pollThread = Thread {
                while (isPolling) {
                    try {
                        val command = fetchText("http://$pcIp:5000/poll", 2500)
                        when (command) {
                            "PULL_FILE_FROM_PC" -> {
                                val res = FileTransferHelper.downloadPendingFile(appContext, pcIp)
                                if (res.status == "success") {
                                    RemoteNotificationModule.notifyReceivedWithSound(
                                        appContext,
                                        "File received from PC",
                                        res.fileName ?: "Tap to open",
                                        res.uriString,
                                        res.mimeType
                                    )
                                }
                            }
                            "PULL_TEXT_FROM_PC", "PULL_FROM_PC" -> {
                                val text = fetchText("http://$pcIp:5000/clipboard/get", 2500)
                                if (!text.isNullOrEmpty()) {
                                    FileTransferHelper.trySetClipboardText(appContext, text)
                                    val preview = if (text.length > 80) text.substring(0, 80) + "..." else text
                                    RemoteNotificationModule.notifyReceivedWithSound(
                                        appContext,
                                        "Text received from PC",
                                        preview
                                    )
                                }
                            }
                            "PULL_IMAGE_FROM_PC" -> {
                                val jsonStr = fetchText("http://$pcIp:5000/clipboard/get-image", 6000)
                                if (!jsonStr.isNullOrBlank()) {
                                    val obj = JSONObject(jsonStr)
                                    val base64 = obj.optString("image", "")
                                    if (base64.isNotBlank() && base64 != "null") {
                                        val bytes = Base64.decode(base64, Base64.DEFAULT)
                                        val fileName = "PC_Image_${System.currentTimeMillis()}.png"
                                        val saved = FileTransferHelper.saveReceivedImageBytes(appContext, bytes, fileName)
                                        RemoteNotificationModule.notifyReceivedWithSound(
                                            appContext,
                                            "Image received from PC",
                                            fileName,
                                            saved.uriString,
                                            saved.mimeType
                                        )
                                    }
                                }
                            }
                        }
                    } catch (_: Exception) {
                        // Ignore transient poll errors in background
                    }
                    try {
                        Thread.sleep(2000)
                    } catch (_: InterruptedException) {
                        break
                    }
                }
            }.apply {
                isDaemon = true
                name = "RemotePC-BgPoll"
                start()
            }
        }

        @Synchronized
        fun stopBackgroundPoll() {
            isPolling = false
            pollThread?.interrupt()
            pollThread = null
        }

        private fun fetchText(urlStr: String, timeoutMs: Int): String? {
            var conn: HttpURLConnection? = null
            return try {
                conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = timeoutMs
                    readTimeout = timeoutMs
                }
                if (conn.responseCode in 200..299) {
                    conn.inputStream.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
                } else {
                    null
                }
            } finally {
                conn?.disconnect()
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_NOT_STICKY
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        stopBackgroundPoll()
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(RemoteNotificationModule.NOTIFICATION_ID)
        stopSelf()
        super.onTaskRemoved(rootIntent)
    }

    override fun onDestroy() {
        stopBackgroundPoll()
        super.onDestroy()
    }
}
