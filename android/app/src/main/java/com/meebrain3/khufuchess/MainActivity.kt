package com.meebrain3.khufuchess

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin

/**
 * شطرنج الملك خوفو — نقطة الدخول الأصلية.
 * Capacitor بيشغّل واجهة React داخل WebView، والـOTA في OtaPlugin/OtaUpdateManager.
 *
 * بقالنا البلاجن ده بيقول للمكتبة إن الـMainActivity اتعدّلت عشان تسجيل الدخول
 * (المكتبة بترفض استخدام scopes لو العلامة دي مش موجودة).
 */
class MainActivity : BridgeActivity(), ModifiedMainActivityForSocialLoginPlugin {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(OtaPlugin::class.java)
        super.onCreate(savedInstanceState)
    }

    override fun IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {
        // مفيش كود مطلوب هنا — دي علامة بس للمكتبة.
    }
}
