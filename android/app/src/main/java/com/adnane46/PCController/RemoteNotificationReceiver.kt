package com.adnane46.PCController

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets

class RemoteNotificationReceiver : BroadcastReceiver() {

    companion object {
        const val EXTRA_IP = "extra_ip"
        const val EXTRA_COMMAND = "extra_command"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val ip = intent.getStringExtra(EXTRA_IP) ?: return
        val command = intent.getStringExtra(EXTRA_COMMAND) ?: return
        if (ip.isBlank() || command.isBlank()) return

        val pendingResult = goAsync()
        Thread {
            var connection: HttpURLConnection? = null
            try {
                val url = URL("http://$ip:5000/command")
                connection = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 2500
                    readTimeout = 2500
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                    setRequestProperty("Accept", "text/plain")
                }
                OutputStreamWriter(connection.outputStream, StandardCharsets.UTF_8).use { writer ->
                    writer.write("{\"command\":\"$command\"}")
                    writer.flush()
                }
                connection.responseCode
            } catch (_: Exception) {
                // Ignore transient network errors when triggered from shade
            } finally {
                connection?.disconnect()
                pendingResult.finish()
            }
        }.start()
    }
}
