package com.adnane46.PCController

import android.Manifest
import android.app.ActivityManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Color
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.ConnectivityManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.lang.ref.WeakReference
import java.util.concurrent.atomic.AtomicInteger

class RemoteNotificationModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    init {
        activeReactContext = WeakReference(reactContext)
    }

    override fun initialize() {
        super.initialize()
        activeReactContext = WeakReference(reactContext)
    }

    companion object {
        const val CHANNEL_ID = "remote_pc_active_session"
        const val ALERT_CHANNEL_ID = "remote_pc_received_alerts"
        const val NOTIFICATION_ID = 5001
        const val SYNC_EVENT = "RemotePCSyncEvent"
        private const val SYNC_PREFS_NAME = "remote_pc_sync_state"
        private const val PREF_INCOMING_ALERTS_ENABLED = "incoming_alerts_enabled"

        fun isIncomingAlertsEnabledInternal(context: Context): Boolean {
            return try {
                context.getSharedPreferences(SYNC_PREFS_NAME, Context.MODE_PRIVATE)
                    .getBoolean(PREF_INCOMING_ALERTS_ENABLED, true)
            } catch (_: Exception) {
                true
            }
        }

        fun setIncomingAlertsEnabledInternal(context: Context, enabled: Boolean) {
            try {
                context.getSharedPreferences(SYNC_PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putBoolean(PREF_INCOMING_ALERTS_ENABLED, enabled)
                    .apply()
            } catch (_: Exception) {
            }
        }

        private val alertNotificationSeq = AtomicInteger(6000)
        @Volatile
        private var activeReactContext: WeakReference<ReactApplicationContext>? = null

        fun emitSyncEvent(type: String, fileName: String? = null, text: String? = null) {
            try {
                val ctx = activeReactContext?.get() ?: return
                if (!ctx.hasActiveReactInstance()) return
                val map = Arguments.createMap().apply {
                    putString("type", type)
                    if (fileName != null) putString("fileName", fileName)
                    if (text != null) putString("text", text)
                }
                ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit(SYNC_EVENT, map)
            } catch (_: Exception) {
            }
        }

        fun hasNotificationPermission(context: Context): Boolean {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val postGranted = ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
                if (!postGranted) return false
            }
            return NotificationManagerCompat.from(context).areNotificationsEnabled()
        }

        fun isIgnoringBatteryOptimizationsInternal(context: Context): Boolean {
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
                    pm.isIgnoringBatteryOptimizations(context.packageName)
                } else {
                    true
                }
            } catch (_: Exception) {
                false
            }
        }

        fun ensureChannels(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                    val sessionChannel = NotificationChannel(
                        CHANNEL_ID,
                        "Remote PC Active Session",
                        NotificationManager.IMPORTANCE_LOW
                    ).apply {
                        description = "Keeps Remote PC connected in the background."
                        setShowBadge(false)
                        enableVibration(false)
                        setSound(null, null)
                    }
                    manager.createNotificationChannel(sessionChannel)
                }
                if (manager.getNotificationChannel(ALERT_CHANNEL_ID) == null) {
                    val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                    val audioAttrs = AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                    val alertChannel = NotificationChannel(
                        ALERT_CHANNEL_ID,
                        "Received Files & Alerts",
                        NotificationManager.IMPORTANCE_HIGH
                    ).apply {
                        description = "Alerts with sound when a file or text arrives from the PC."
                        setSound(soundUri, audioAttrs)
                        enableVibration(true)
                    }
                    manager.createNotificationChannel(alertChannel)
                }
            }
        }

        fun buildSessionNotification(
            context: Context,
            title: String,
            body: String,
            pcIp: String?
        ): Notification {
            ensureChannels(context)

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_NEW_TASK
            }
            val openPendingIntent = PendingIntent.getActivity(
                context,
                0,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val isNight = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
                Configuration.UI_MODE_NIGHT_YES
            val primaryColor = if (isNight) Color.parseColor("#F9FAFB") else Color.parseColor("#111827")
            val secondaryColor = if (isNight) Color.parseColor("#9CA3AF") else Color.parseColor("#4B5563")
            val iconColor = if (isNight) Color.parseColor("#F9FAFB") else Color.parseColor("#1F2937")

            val remoteViews = RemoteViews(context.packageName, R.layout.notification_session_controls).apply {
                setTextViewText(R.id.notif_title, title)
                setTextViewText(R.id.notif_subtitle, body)
                setTextColor(R.id.notif_title, primaryColor)
                setTextColor(R.id.notif_subtitle, secondaryColor)

                if (!pcIp.isNullOrBlank()) {
                    setViewVisibility(R.id.notif_controls_row, View.VISIBLE)
                    setInt(R.id.btn_vol_down, "setColorFilter", iconColor)
                    setInt(R.id.btn_play_pause, "setColorFilter", iconColor)
                    setInt(R.id.btn_vol_up, "setColorFilter", iconColor)
                    setOnClickPendingIntent(R.id.btn_vol_down, createActionPendingIntent(context, 1, pcIp, "volumedown"))
                    setOnClickPendingIntent(R.id.btn_play_pause, createActionPendingIntent(context, 2, pcIp, "playpause"))
                    setOnClickPendingIntent(R.id.btn_vol_up, createActionPendingIntent(context, 3, pcIp, "volumeup"))
                } else {
                    setViewVisibility(R.id.notif_controls_row, View.GONE)
                }
            }

            return NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title)
                .setContentText(body)
                .setContentIntent(openPendingIntent)
                .setCustomContentView(remoteViews)
                .setCustomBigContentView(remoteViews)
                .setStyle(NotificationCompat.DecoratedCustomViewStyle())
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .build()
        }

        private fun createActionPendingIntent(
            context: Context,
            requestCode: Int,
            pcIp: String,
            command: String
        ): PendingIntent {
            val intent = Intent(context, RemoteNotificationReceiver::class.java).apply {
                action = "com.adnane46.PCController.ACTION_$command"
                putExtra(RemoteNotificationReceiver.EXTRA_IP, pcIp)
                putExtra(RemoteNotificationReceiver.EXTRA_COMMAND, command)
            }
            return PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        fun notifyReceivedWithSound(
            context: Context,
            title: String,
            body: String,
            fileUriString: String? = null,
            mimeType: String? = null
        ) {
            if (!hasNotificationPermission(context)) return
            ensureChannels(context)

            val nextId = 6000 + (alertNotificationSeq.incrementAndGet() % 1000)

            val tapIntent: Intent = if (!fileUriString.isNullOrBlank()) {
                Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(Uri.parse(fileUriString), mimeType ?: "*/*")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            } else {
                Intent(context, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_NEW_TASK
                }
            }

            val pendingIntent = PendingIntent.getActivity(
                context,
                nextId,
                tapIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val notification = NotificationCompat.Builder(context, ALERT_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title)
                .setContentText(body)
                .setContentIntent(pendingIntent)
                .setAutoCancel(true)
                .setSound(soundUri)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_SOUND or NotificationCompat.DEFAULT_VIBRATE)
                .build()

            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.notify(nextId, notification)
        }
    }

    override fun getName(): String = "RemoteNotification"

    @ReactMethod
    fun prepare() {
        activeReactContext = WeakReference(reactContext)
        ensureChannels(reactContext)
    }

    @ReactMethod
    fun setSession(pcName: String?, pcIp: String?) {
        activeReactContext = WeakReference(reactContext)
        RemoteNotificationCleanupService.startConnectedSession(
            reactContext.applicationContext,
            pcName,
            pcIp
        )
    }

    @ReactMethod
    fun clearSession() {
        RemoteNotificationCleanupService.clearSession(reactContext.applicationContext)
    }

    @ReactMethod
    fun show(title: String, body: String, pcIp: String?) {
        RemoteNotificationCleanupService.showIdleOrUpdateSession(
            reactContext.applicationContext,
            title,
            body,
            pcIp
        )
    }

    @ReactMethod
    fun dismiss() {
        RemoteNotificationCleanupService.dismissIdleNotification(reactContext.applicationContext)
    }

    @ReactMethod
    fun setIncomingAlertsEnabled(enabled: Boolean) {
        setIncomingAlertsEnabledInternal(reactContext.applicationContext, enabled)
    }

    @ReactMethod
    fun isIncomingAlertsEnabled(promise: Promise) {
        promise.resolve(isIncomingAlertsEnabledInternal(reactContext.applicationContext))
    }

    @ReactMethod
    fun isIgnoringBatteryOptimizations(promise: Promise) {
        promise.resolve(isIgnoringBatteryOptimizationsInternal(reactContext))
    }

    @ReactMethod
    fun getPermissionsStatus(promise: Promise) {
        try {
            val list = Arguments.createArray()

            fun addEntry(
                id: String,
                title: String,
                description: String,
                granted: Boolean,
                actionType: String,
                manifestPermission: String? = null
            ) {
                list.pushMap(Arguments.createMap().apply {
                    putString("id", id)
                    putString("title", title)
                    putString("description", description)
                    putBoolean("granted", granted)
                    putString("actionType", actionType)
                    if (manifestPermission != null) {
                        putString("manifestPermission", manifestPermission)
                    } else {
                        putNull("manifestPermission")
                    }
                })
            }

            // 1. Notifications
            val notifGranted = hasNotificationPermission(reactContext)
            addEntry(
                id = "notifications",
                title = "Notifications",
                description = "Receive alerts when files or text arrive from PC",
                granted = notifGranted,
                actionType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(reactContext, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                ) "runtime_permission" else "notification_settings",
                manifestPermission = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) Manifest.permission.POST_NOTIFICATIONS else null
            )

            // 2. Battery Optimization (Unrestricted)
            addEntry(
                id = "battery_optimization",
                title = "Unrestricted Battery",
                description = "Keep background sync & low ping when switching apps",
                granted = isIgnoringBatteryOptimizationsInternal(reactContext),
                actionType = "battery_optimization"
            )

            // 3. Background Activity (Android P+ App Info -> Battery -> Unrestricted)
            val bgAllowed: Boolean = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                try {
                    val am = reactContext.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
                    val restricted = am.isBackgroundRestricted
                    !restricted
                } catch (_: Exception) {
                    true
                }
            } else {
                true
            }
            addEntry(
                id = "background_activity",
                title = "Background Activity",
                description = "Prevent Android from restricting background execution",
                granted = bgAllowed,
                actionType = "app_settings"
            )

            // 4. Background Data / Data Saver
            val bgDataAllowed = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                try {
                    val cm = reactContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
                    cm.restrictBackgroundStatus != ConnectivityManager.RESTRICT_BACKGROUND_STATUS_ENABLED
                } catch (_: Exception) {
                    true
                }
            } else {
                true
            }
            addEntry(
                id = "background_data",
                title = "Background Network",
                description = "Allow sync traffic when Data Saver is enabled",
                granted = bgDataAllowed,
                actionType = "background_data"
            )

            // 5. Location (for local Wi-Fi scan)
            val locationGranted = ContextCompat.checkSelfPermission(
                reactContext,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED || ContextCompat.checkSelfPermission(
                reactContext,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            addEntry(
                id = "location",
                title = "Location (Network Scan)",
                description = "Scan local Wi-Fi subnet for available PCs",
                granted = locationGranted,
                actionType = "runtime_permission",
                manifestPermission = Manifest.permission.ACCESS_FINE_LOCATION
            )

            // 6. Camera (QR Scanner)
            val cameraGranted = ContextCompat.checkSelfPermission(
                reactContext,
                Manifest.permission.CAMERA
            ) == PackageManager.PERMISSION_GRANTED
            addEntry(
                id = "camera",
                title = "Camera (QR Scanner)",
                description = "Scan pairing QR codes from the PC application",
                granted = cameraGranted,
                actionType = "runtime_permission",
                manifestPermission = Manifest.permission.CAMERA
            )

            // 7. Storage / Files (Android <= 12 uses runtime storage permission; Android 13+ uses MediaStore & Photo Picker)
            val storageGranted = when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> true
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> ContextCompat.checkSelfPermission(
                    reactContext,
                    Manifest.permission.READ_EXTERNAL_STORAGE
                ) == PackageManager.PERMISSION_GRANTED
                else -> ContextCompat.checkSelfPermission(
                    reactContext,
                    Manifest.permission.WRITE_EXTERNAL_STORAGE
                ) == PackageManager.PERMISSION_GRANTED && ContextCompat.checkSelfPermission(
                    reactContext,
                    Manifest.permission.READ_EXTERNAL_STORAGE
                ) == PackageManager.PERMISSION_GRANTED
            }
            addEntry(
                id = "storage",
                title = "Files & Media",
                description = "Save received files and pick media to send to PC",
                granted = storageGranted,
                actionType = if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) "runtime_permission" else "app_settings",
                manifestPermission = when {
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> null
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> Manifest.permission.READ_EXTERNAL_STORAGE
                    else -> Manifest.permission.WRITE_EXTERNAL_STORAGE
                }
            )

            promise.resolve(list)
        } catch (e: Exception) {
            promise.reject("PERMISSIONS_CHECK_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getSyncDiagnostics(promise: Promise) {
        try {
            val lastAt = RemoteNotificationCleanupService.lastPollSuccessAt
            val lastAge = if (lastAt > 0L) (System.currentTimeMillis() - lastAt) else -1L
            val map = Arguments.createMap().apply {
                putBoolean("serviceRunning", RemoteNotificationCleanupService.isServiceRunning())
                putBoolean("pollRunning", RemoteNotificationCleanupService.isPollActive())
                val ip = RemoteNotificationCleanupService.getActivePcIp()
                if (ip != null) putString("pcIp", ip) else putNull("pcIp")
                putDouble("pollCount", RemoteNotificationCleanupService.pollSuccessCount.toDouble())
                putDouble("lastPollAgeMs", lastAge.toDouble())
                val err = RemoteNotificationCleanupService.lastSyncError
                if (err != null) putString("lastError", err) else putNull("lastError")
            }
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("DIAGNOSTICS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun openNotificationSettings() {
        try {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                    putExtra(Settings.EXTRA_APP_PACKAGE, reactContext.packageName)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            } else {
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            }
            reactContext.startActivity(intent)
        } catch (_: Exception) {
            openAppSettings()
        }
    }

    @ReactMethod
    fun openBackgroundDataSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            try {
                val intent = Intent(Settings.ACTION_IGNORE_BACKGROUND_DATA_RESTRICTIONS_SETTINGS).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(intent)
                return
            } catch (_: Exception) {
            }
        }
        openAppSettings()
    }

    @ReactMethod
    fun openAppSettings() {
        try {
            val details = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(details)
        } catch (_: Exception) {
        }
    }

    @ReactMethod
    fun requestIgnoreBatteryOptimizations() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(intent)
            } catch (_: Exception) {
                openAppSettings()
            }
        }
    }
}
