# البناء والنشر

## أندرويد
- البناء يحدث على GitHub Actions فقط (`.github/workflows/android.yml`) على كل دفع إلى `main`.
- المخرجات: `app-release.apk` (32+64 بت) و`app-release.aab` موقّعان.
- التوقيع يعتمد على الأسرار: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- ملاحظات توافق: `react-native-svg@15.11.x` مع `newArchEnabled=false` (المعمارية الجديدة تسبب فشل codegen مع RN 0.76).

## المعاينة على الويب
- `cd web-preview && npm i && npm run dev` يعرض لوحة اللعب في المتصفح عبر react-native-web، بوضع البداية القياسي.
