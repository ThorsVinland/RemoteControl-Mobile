package com.adnane46.PCController

import android.Manifest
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
                return ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
            }
            return NotificationManagerCompat.from(context).areNotificationsEnabled()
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
    fun isIgnoringBatteryOptimizations(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val pm = reactContext.getSystemService(Context.POWER_SERVICE) as PowerManager
                promise.resolve(pm.isIgnoringBatteryOptimizations(reactContext.packageName))
            } else {
                promise.resolve(true)
            }
        } catch (_: Exception) {
            promise.resolve(false)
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
                try {
                    val details = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.parse("package:${reactContext.packageName}")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    reactContext.startActivity(details)
                } catch (_: Exception) {
                }
            }
        }
    }
}
