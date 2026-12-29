package com.meebrain3.khufuchess

import android.os.Bundle
import com.getcapacitor.BridgeActivity

/**
 * شطرنج الملك خوفو — نقطة الدخول الأصلية.
 * Capacitor بيشغّل واجهة React داخل WebView، والـOTA في OtaPlugin/OtaUpdateManager.
 */
class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(OtaPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
