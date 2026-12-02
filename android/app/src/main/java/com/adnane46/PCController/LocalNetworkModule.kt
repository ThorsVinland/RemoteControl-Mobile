package com.adnane46.PCController

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.net.Inet4Address
import java.net.NetworkInterface

class LocalNetworkModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "LocalNetwork"

    private fun isIgnoredInterface(name: String): Boolean {
        val lower = name.lowercase()
        if (lower == "lo") return true
        val ignoredPrefixes = listOf(
            "rmnet", "ccmni", "pdp", "wwan", "tun", "tap",
            "ppp", "dummy", "sit", "v4-rmnet", "ip6tnl", "clat", "ifb"
        )
        return ignoredPrefixes.any { lower.startsWith(it) || lower.contains("rmnet") }
    }

    @ReactMethod
    fun getLocalSubnets(promise: Promise) {
        try {
            val result = Arguments.createArray()
            val interfaces = NetworkInterface.getNetworkInterfaces()
            while (interfaces != null && interfaces.hasMoreElements()) {
                val iface = interfaces.nextElement()
                if (!iface.isUp || iface.isLoopback || isIgnoredInterface(iface.name)) {
                    continue
                }
                for (ifaceAddr in iface.interfaceAddresses) {
                    val addr = ifaceAddr.address
                    if (addr is Inet4Address && !addr.isLoopbackAddress && !addr.isLinkLocalAddress && addr.isSiteLocalAddress) {
                        val hostIp = addr.hostAddress ?: continue
                        val map = Arguments.createMap()
                        map.putString("interfaceName", iface.name)
                        map.putString("ip", hostIp)
                        map.putInt("prefixLength", ifaceAddr.networkPrefixLength.toInt())
                        result.pushMap(map)
                    }
                }
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("LOCAL_NETWORK_ERROR", e.message, e)
        }
    }
}
