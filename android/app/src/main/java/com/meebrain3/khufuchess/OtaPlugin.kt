package com.meebrain3.khufuchess

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** OTA: يقرأ نسخة الواجهة المحفوظة ويبلّغ الواجهة بحالتها. */
@CapacitorPlugin(name = "KhufuOta")
class OtaPlugin : Plugin() {
    @PluginMethod
    fun current(call: PluginCall) {
        val info = OtaUpdateManager.currentInfo(context)
        val ret = JSObject()
        ret.put("version", info.first)
        ret.put("ready", info.second)
        call.resolve(ret)
    }

    @PluginMethod
    fun check(call: PluginCall) {
        val url = call.getString("manifestUrl") ?: return call.reject("manifestUrl required")
        OtaUpdateManager.checkAndDownload(context, url)
        call.resolve()
    }
}
