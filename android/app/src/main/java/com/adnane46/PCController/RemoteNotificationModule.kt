package com.adnane46.PCController

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class RemoteNotificationModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val CHANNEL_ID = "remote_pc_active_session"
        const val ALERT_CHANNEL_ID = "remote_pc_received_alerts"
        const val NOTIFICATION_ID = 5001

        fun ensureChannels(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                    val sessionChannel = NotificationChannel(
                        CHANNEL_ID,
                        "Remote PC Active Session",
                        NotificationManager.IMPORTANCE_LOW
                    ).apply {
                        description = "Keeps Remote PC accessible from the notification shade while running."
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
                        description = "Plays a notification sound when files or content arrive from the PC."
                        setSound(soundUri, audioAttrs)
                        enableVibration(true)
                    }
                    manager.createNotificationChannel(alertChannel)
                }
            }
        }

        fun notifyReceivedWithSound(
            context: Context,
            title: String,
            body: String,
            fileUriString: String? = null,
            mimeType: String? = null
        ) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val granted = ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
                if (!granted) return
            }

            ensureChannels(context)

            val tapIntent: Intent = if (!fileUriString.isNullOrBlank()) {
                Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(Uri.parse(fileUriString), mimeType ?: "*/*")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            } else {
                Intent(context, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
            }

            val pendingIntent = PendingIntent.getActivity(
                context,
                (System.currentTimeMillis() and 0x7FFF).toInt(),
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
                .setDefaults(NotificationCompat.DEFAULT_SOUND or NotificationCompat.DEFAULT_VIBRATE)
                .build()

            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.notify((System.currentTimeMillis() % 10000).toInt() + 6000, notification)
        }
    }

    override fun getName(): String = "RemoteNotification"

    @ReactMethod
    fun prepare() {
        ensureChannels(reactContext)
        try {
            val serviceIntent = Intent(reactContext, RemoteNotificationCleanupService::class.java)
            reactContext.startService(serviceIntent)
        } catch (_: Exception) {
        }
    }

    @ReactMethod
    fun show(title: String, body: String, pcIp: String?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                reactContext,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        ensureChannels(reactContext)

        val openIntent = Intent(reactContext, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPendingIntent = PendingIntent.getActivity(
            reactContext,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(reactContext, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(openPendingIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)

        if (!pcIp.isNullOrBlank()) {
            builder.addAction(0, "Vol -", createActionPendingIntent(1, pcIp, "volumedown"))
            builder.addAction(0, "Play/Pause", createActionPendingIntent(2, pcIp, "playpause"))
            builder.addAction(0, "Vol +", createActionPendingIntent(3, pcIp, "volumeup"))
        }

        val manager = reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, builder.build())

        if (!pcIp.isNullOrBlank()) {
            RemoteNotificationCleanupService.startBackgroundPoll(reactContext.applicationContext, pcIp)
        } else {
            RemoteNotificationCleanupService.stopBackgroundPoll()
        }
    }

    @ReactMethod
    fun dismiss() {
        RemoteNotificationCleanupService.stopBackgroundPoll()
        val manager = reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.cancel(NOTIFICATION_ID)
    }

    private fun createActionPendingIntent(requestCode: Int, pcIp: String, command: String): PendingIntent {
        val intent = Intent(reactContext, RemoteNotificationReceiver::class.java).apply {
            action = "com.adnane46.PCController.ACTION_$command"
            putExtra(RemoteNotificationReceiver.EXTRA_IP, pcIp)
            putExtra(RemoteNotificationReceiver.EXTRA_COMMAND, command)
        }
        return PendingIntent.getBroadcast(
            reactContext,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
