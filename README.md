# شطرنج الملك خوفو · Khufu Chess

لعبة شطرنج فرعونية: واجهة **React + Vite**، تطبيق أندرويد **Capacitor** (كوتلن أصلي)، قواعد شطرنج قياسية بمحرك مكتوب من الأول، وبناء APK/AAB موقّع على GitHub Actions.

## الشجرة

```
index.html            نقطة تحميل الويب
vite.config.ts        إعداد Vite (base './' عشان WebView)
capacitor.config.ts   إعداد Capacitor (appId: com.meebrain3.khufuchess)
src/
  game/               محرك الشطرنج: board, engine, ai, types
  ui/                 Board, pieces (SVG فرعوني), screens, theme, strings
  App.tsx, main.tsx, styles.css
scripts/              perft + اختبارات القواعد
android/              مشروع أندرويد كوتلن اللي Capacitor ولّده (متسجل في الريبو)
  app/src/main/java/com/meebrain3/khufuchess/
    MainActivity.kt        نقطة الدخول (Kotlin)
    OtaPlugin.kt           بلسن OTA للواجهة
    OtaUpdateManager.kt    تنزيل bundle جديد + تحقق SHA-256 + فك ضغط
.github/workflows/android.yml  بناء موقّع + رفع APK/AAB
```

## التطوير

```bash
npm install
npm run dev        # المتصفح
npm test           # اختبارات المحرك والقواعد
npm run build      # bundle الإنتاج في dist/
npx cap sync android
```

## البناء والتوقيع

البناء على GitHub Actions فقط. الأسرار المطلوبة في المستودع:
`ANDROID_KEYSTORE_BASE64`، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS`، `ANDROID_KEY_PASSWORD`.
المخرجات: `app-release.apk` و`app-release.aab` في artifacts (وعلى الـRelease لو الدفع tag).

## OTA للواجهة

`OtaUpdateManager` بينزّل `manifest.json` فيه `{version, url, sha256}`، ينزّل zip الواجهة،
يتأكد من البصمة، ويفك الضغط في `filesDir/ota/<version>`. النسخة الجاهزة بتتقرأ من `OtaPlugin`.
