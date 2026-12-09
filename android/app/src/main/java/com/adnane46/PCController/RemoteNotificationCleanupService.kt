package com.adnane46.PCController

import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Base64
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets

class RemoteNotificationCleanupService : Service() {

    private var wakeLock: PowerManager.WakeLock? = null
    private var wifiLock: WifiManager.WifiLock? = null

    companion object {
        private const val EXTRA_TITLE = "extra_title"
        private const val EXTRA_BODY = "extra_body"
        private const val EXTRA_PC_IP = "extra_pc_ip"
        private const val ACTION_STOP = "com.adnane46.PCController.STOP_SESSION"
        private const val SYNC_PREFS_NAME = "remote_pc_sync_state"
        private const val PREF_PC_NAME = "active_pc_name"
        private const val PREF_PC_IP = "active_pc_ip"
        private const val PREF_WANT_FGS = "want_foreground_service"

        @Volatile
        private var isAppInForeground = true
        @Volatile
        private var isPolling = false
        private var pollThread: Thread? = null
        private var pollingIp: String? = null
        @Volatile
        private var activePollConnection: HttpURLConnection? = null
        @Volatile
        var lastSyncError: String? = null
        @Volatile
        var lastPollSuccessAt: Long = 0L
        @Volatile
        var pollSuccessCount: Long = 0L

        @Volatile
        private var activePcName: String? = null
        @Volatile
        private var activePcIp: String? = null
        @Volatile
        private var activeTitle: String = "Remote PC is running"
        @Volatile
        private var activeBody: String = "Tap to open"
        @Volatile
        private var wantForegroundService: Boolean = false

        @Volatile
        private var activeServiceRef: WeakReference<RemoteNotificationCleanupService>? = null

        fun isServiceRunning(): Boolean = activeServiceRef?.get() != null
        fun isPollActive(): Boolean = isPolling && pollThread?.isAlive == true
        fun getActivePcIp(): String? = activePcIp

        private fun persistSessionState(appContext: Context, pcName: String?, pcIp: String?, wantFgs: Boolean) {
            try {
                appContext.getSharedPreferences(SYNC_PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(PREF_PC_NAME, pcName)
                    .putString(PREF_PC_IP, pcIp)
                    .putBoolean(PREF_WANT_FGS, wantFgs)
                    .apply()
            } catch (_: Exception) {
            }
        }

        private fun restoreSessionStateIfNeeded(appContext: Context) {
            if (!activePcIp.isNullOrBlank() && wantForegroundService) return
            try {
                val prefs = appContext.getSharedPreferences(SYNC_PREFS_NAME, Context.MODE_PRIVATE)
                val savedWant = prefs.getBoolean(PREF_WANT_FGS, false)
                val savedIp = prefs.getString(PREF_PC_IP, null)
                val savedName = prefs.getString(PREF_PC_NAME, null)
                if (savedWant && !savedIp.isNullOrBlank()) {
                    wantForegroundService = true
                    activePcIp = savedIp
                    activePcName = savedName?.takeIf { it.isNotBlank() }
                    val safeName = activePcName ?: "PC"
                    activeTitle = "Connected to $safeName"
                    activeBody = savedIp
                }
            } catch (_: Exception) {
            }
        }

        @Synchronized
        fun startConnectedSession(appContext: Context, pcName: String?, pcIp: String?) {
            val cleanIp = pcIp?.takeIf { it.isNotBlank() }
            if (cleanIp == null) {
                clearSession(appContext)
                return
            }

            activePcName = pcName?.takeIf { it.isNotBlank() }
            activePcIp = cleanIp
            val safeName = activePcName ?: "PC"
            activeTitle = "Connected to $safeName"
            activeBody = cleanIp
            wantForegroundService = true
            persistSessionState(appContext, activePcName, cleanIp, true)

            RemoteNotificationModule.ensureChannels(appContext)

            val existing = activeServiceRef?.get()
            if (existing != null) {
                if (RemoteNotificationModule.hasNotificationPermission(appContext)) {
                    val notification = RemoteNotificationModule.buildSessionNotification(
                        appContext, activeTitle, activeBody, cleanIp
                    )
                    val manager = appContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                    manager.notify(RemoteNotificationModule.NOTIFICATION_ID, notification)
                }
                existing.acquireSyncLocks()
                startBackgroundPoll(appContext, cleanIp)
                return
            }

            val intent = Intent(appContext, RemoteNotificationCleanupService::class.java).apply {
                putExtra(EXTRA_TITLE, activeTitle)
                putExtra(EXTRA_BODY, activeBody)
                putExtra(EXTRA_PC_IP, cleanIp)
            }
            val canStartFgsNow = isAppInForeground || RemoteNotificationModule.isIgnoringBatteryOptimizationsInternal(appContext)
            if (canStartFgsNow) {
                try {
                    ContextCompat.startForegroundService(appContext, intent)
                } catch (e: Exception) {
                    lastSyncError = "FGS start failed: ${e.message}"
                    startBackgroundPoll(appContext, cleanIp)
                }
            } else {
                // Avoid ForegroundServiceStartNotAllowedException on Android 12+ if service was killed while backgrounded
                lastSyncError = "Service deferred until foreground or battery exemption"
                startBackgroundPoll(appContext, cleanIp)
            }
        }

        @Synchronized
        fun clearSession(appContext: Context) {
            activePcName = null
            activePcIp = null
            activeTitle = "Remote PC is running"
            activeBody = "Tap to open"
            wantForegroundService = false
            lastSyncError = null
            lastPollSuccessAt = 0L
            pollSuccessCount = 0L
            persistSessionState(appContext, null, null, false)
            stopBackgroundPoll()
            val svc = activeServiceRef?.get()
            if (svc != null) {
                try {
                    svc.releaseSyncLocks()
                    ServiceCompat.stopForeground(svc, ServiceCompat.STOP_FOREGROUND_REMOVE)
                    svc.stopSelf()
                } catch (_: Exception) {
                }
            }
            val manager = appContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.cancel(RemoteNotificationModule.NOTIFICATION_ID)
        }

        fun onActivityPaused(appContext: Context) {
            isAppInForeground = false
            val ip = activePcIp
            if (!ip.isNullOrBlank()) {
                startConnectedSession(appContext, activePcName, ip)
            } else if (RemoteNotificationModule.hasNotificationPermission(appContext)) {
                showIdleNotificationOnly(appContext, "Remote PC is running", "Tap to open")
            }
        }

        fun onActivityResumed(appContext: Context) {
            isAppInForeground = true
            if (activePcIp.isNullOrBlank()) {
                dismissIdleNotification(appContext)
            }
        }

        @Synchronized
        fun showIdleOrUpdateSession(appContext: Context, title: String, body: String, pcIp: String?) {
            val ip = pcIp?.takeIf { it.isNotBlank() } ?: activePcIp
            if (!ip.isNullOrBlank()) {
                startConnectedSession(appContext, activePcName, ip)
            } else {
                showIdleNotificationOnly(appContext, title, body)
            }
        }

        private fun showIdleNotificationOnly(appContext: Context, title: String, body: String) {
            if (!RemoteNotificationModule.hasNotificationPermission(appContext)) return
            val notification = RemoteNotificationModule.buildSessionNotification(appContext, title, body, null)
            val manager = appContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.notify(RemoteNotificationModule.NOTIFICATION_ID, notification)
        }

        @Synchronized
        fun dismissIdleNotification(appContext: Context) {
            if (!activePcIp.isNullOrBlank()) {
                return
            }
            val manager = appContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.cancel(RemoteNotificationModule.NOTIFICATION_ID)
        }

        @Synchronized
        fun startBackgroundPoll(appContext: Context, pcIp: String) {
            if (pcIp.isBlank()) return
            if (isPolling && pollingIp == pcIp && pollThread?.isAlive == true) {
                return
            }
            stopBackgroundPoll()
            isPolling = true
            pollingIp = pcIp
            pollThread = Thread {
                while (isPolling) {
                    val reqStart = System.currentTimeMillis()
                    try {
                        // Shorter 4s long-poll avoids stale dead-socket stalls while keeping instant wakeup
                        var command = fetchText("http://$pcIp:5000/poll?wait=4000", 2500, 6500, trackPoll = true)?.trim()
                        if (command != null) {
                            lastSyncError = null
                            lastPollSuccessAt = System.currentTimeMillis()
                            pollSuccessCount += 1L
                        }
                        if (command != null && command != "NONE" && command.isNotEmpty()) {
                            var handled = 0
                            while (isPolling && !command.isNullOrBlank() && command != "NONE" && handled < 8) {
                                handled++
                                try {
                                    handlePollCommand(appContext, pcIp, command)
                                } catch (cmdErr: Exception) {
                                    lastSyncError = cmdErr.message ?: "Sync command error"
                                }
                                command = fetchText("http://$pcIp:5000/poll", 2500, 3000, trackPoll = false)?.trim()
                            }
                        } else {
                            // Fallback pace only if an older PC server ignores ?wait and returns immediately
                            val elapsed = System.currentTimeMillis() - reqStart
                            if (elapsed < 700 && isPolling) {
                                Thread.sleep(1000)
                            }
                        }
                    } catch (e: InterruptedException) {
                        break
                    } catch (e: Exception) {
                        lastSyncError = e.message ?: "Poll failed"
                        try {
                            Thread.sleep(1200)
                        } catch (_: InterruptedException) {
                            break
                        }
                    }
                }
            }.apply {
                isDaemon = true
                name = "RemotePC-SyncService"
                start()
            }
        }

        private fun handlePollCommand(appContext: Context, pcIp: String, command: String) {
            when (command) {
                "PULL_FILE_FROM_PC" -> {
                    val res = FileTransferHelper.downloadPendingFile(appContext, pcIp)
                    if (res.status == "success") {
                        if (isAppInForeground) {
                            RemoteNotificationModule.emitSyncEvent("file", res.fileName)
                        } else if (RemoteNotificationModule.isIncomingAlertsEnabledInternal(appContext)) {
                            RemoteNotificationModule.notifyReceivedWithSound(
                                appContext,
                                "File received from PC",
                                res.fileName ?: "New file arrived",
                                res.uriString,
                                res.mimeType
                            )
                        }
                    }
                }
                "PULL_TEXT_FROM_PC", "PULL_FROM_PC" -> {
                    val text = fetchText("http://$pcIp:5000/clipboard/get", 3000, 4000)
                    if (!text.isNullOrEmpty()) {
                        if (isAppInForeground) {
                            FileTransferHelper.trySetClipboardText(appContext, text)
                            FileTransferHelper.consumePendingClipboardText(appContext)
                            RemoteNotificationModule.emitSyncEvent("text", null, text)
                        } else {
                            FileTransferHelper.trySetClipboardText(appContext, text)
                            if (RemoteNotificationModule.isIncomingAlertsEnabledInternal(appContext)) {
                                RemoteNotificationModule.notifyReceivedWithSound(
                                    appContext,
                                    "Text received from PC",
                                    "New text arrived"
                                )
                            }
                        }
                    }
                }
                "PULL_IMAGE_FROM_PC" -> {
                    val jsonStr = fetchText("http://$pcIp:5000/clipboard/get-image", 4000, 8000)
                    if (!jsonStr.isNullOrBlank()) {
                        val obj = JSONObject(jsonStr)
                        val base64 = obj.optString("image", "")
                        if (base64.isNotBlank() && base64 != "null") {
                            val bytes = Base64.decode(base64, Base64.DEFAULT)
                            val fileName = "PC_Image_${System.currentTimeMillis()}.png"
                            val saved = FileTransferHelper.saveReceivedImageBytes(appContext, bytes, fileName)
                            if (isAppInForeground) {
                                RemoteNotificationModule.emitSyncEvent("image", fileName)
                            } else if (RemoteNotificationModule.isIncomingAlertsEnabledInternal(appContext)) {
                                RemoteNotificationModule.notifyReceivedWithSound(
                                    appContext,
                                    "File received from PC",
                                    fileName,
                                    saved.uriString,
                                    saved.mimeType
                                )
                            }
                        }
                    }
                }
            }
        }

        @Synchronized
        fun stopBackgroundPoll() {
            isPolling = false
            pollingIp = null
            try {
                activePollConnection?.disconnect()
            } catch (_: Exception) {
            }
            activePollConnection = null
            pollThread?.interrupt()
            pollThread = null
        }

        private fun fetchText(
            urlStr: String,
            connectTimeoutMs: Int,
            readTimeoutMs: Int,
            trackPoll: Boolean = false
        ): String? {
            val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                useCaches = false
                setRequestProperty("Cache-Control", "no-store, no-cache")
                setRequestProperty("Connection", "close")
                connectTimeout = connectTimeoutMs
                readTimeout = readTimeoutMs
            }
            if (trackPoll) activePollConnection = conn
            return try {
                if (conn.responseCode in 200..299) {
                    conn.inputStream.bufferedReader(StandardCharsets.UTF_8).use { it.readText() }
                } else {
                    conn.errorStream?.close()
                    null
                }
            } finally {
                if (trackPoll && activePollConnection === conn) {
                    activePollConnection = null
                }
                try {
                    conn.disconnect()
                } catch (_: Exception) {
                }
            }
        }
    }

    @Synchronized
    fun acquireSyncLocks() {
        try {
            if (wakeLock == null) {
                val pm = applicationContext.getSystemService(Context.POWER_SERVICE) as? PowerManager
                wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "RemotePC:SyncWakeLock")?.apply {
                    setReferenceCounted(false)
                }
            }
            if (wakeLock?.isHeld == false) {
                wakeLock?.acquire(12 * 60 * 60 * 1000L)
            }
        } catch (_: Exception) {
        }
        try {
            if (wifiLock == null) {
                val wm = applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
                val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                } else {
                    @Suppress("DEPRECATION")
                    WifiManager.WIFI_MODE_FULL_HIGH_PERF
                }
                wifiLock = wm?.createWifiLock(mode, "RemotePC:SyncWifiLock")?.apply {
                    setReferenceCounted(false)
                }
            }
            if (wifiLock?.isHeld == false) {
                wifiLock?.acquire()
            }
        } catch (_: Exception) {
        }
    }

    @Synchronized
    fun releaseSyncLocks() {
        try {
            if (wifiLock?.isHeld == true) wifiLock?.release()
        } catch (_: Exception) {
        }
        try {
            if (wakeLock?.isHeld == true) wakeLock?.release()
        } catch (_: Exception) {
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        activeServiceRef = WeakReference(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        activeServiceRef = WeakReference(this)
        RemoteNotificationModule.ensureChannels(this)
        if (intent == null) {
            restoreSessionStateIfNeeded(applicationContext)
        }

        val title = intent?.getStringExtra(EXTRA_TITLE) ?: activeTitle
        val body = intent?.getStringExtra(EXTRA_BODY) ?: activeBody
        val pcIp = intent?.getStringExtra(EXTRA_PC_IP) ?: activePcIp

        val notification = RemoteNotificationModule.buildSessionNotification(this, title, body, pcIp)
        val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
        } else {
            0
        }
        try {
            ServiceCompat.startForeground(this, RemoteNotificationModule.NOTIFICATION_ID, notification, fgType)
        } catch (e: Exception) {
            lastSyncError = "startForeground failed: ${e.message}"
            stopSelf()
            return START_NOT_STICKY
        }

        if (intent?.action == ACTION_STOP || !wantForegroundService || pcIp.isNullOrBlank()) {
            releaseSyncLocks()
            stopBackgroundPoll()
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }

        acquireSyncLocks()
        startBackgroundPoll(applicationContext, pcIp)
        return START_STICKY
    }

    override fun onTimeout(startId: Int, fgsType: Int) {
        wantForegroundService = false
        persistSessionState(applicationContext, activePcName, activePcIp, false)
        releaseSyncLocks()
        stopBackgroundPoll()
        try {
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        } catch (_: Exception) {
        }
        stopSelf()
        super.onTimeout(startId, fgsType)
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        wantForegroundService = false
        activePcName = null
        activePcIp = null
        persistSessionState(applicationContext, null, null, false)
        releaseSyncLocks()
        stopBackgroundPoll()
        try {
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        } catch (_: Exception) {
        }
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(RemoteNotificationModule.NOTIFICATION_ID)
        stopSelf()
        super.onTaskRemoved(rootIntent)
    }

    override fun onDestroy() {
        releaseSyncLocks()
        stopBackgroundPoll()
        if (activeServiceRef?.get() === this) {
            activeServiceRef = null
        }
        super.onDestroy()
    }
}
