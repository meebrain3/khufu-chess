# شطرنج الملك خوفو · Khufu Chess

لعبة شطرنج بقواعد قياسية وروح مصر القديمة: لوحة 2D مرسومة، وقطع فرعونية (فرعون، وزير، فيل، حصان، مركب، جندي).

- **أندرويد**: React Native (واجهة ريكت حقيقية) + مشروع كوتلن تحتها، APK واحد لـ 32 و 64 بت، توقيع من أسرار GitHub، وتحديث OTA للواجهة.
- **الباك إند**: مستودع مستقل [`khufu-chess-api`](https://github.com/meebrain3/khufu-chess-api) — Cloudflare Worker + Durable Object لكل غرفة مباراة (WebSocket)، ومخطط نيون مستقل لكل لاعب يتفتح أول دخول بجوجل.
- **المعاينة**: `web-preview/` بيشغّل نفس مكوّنات الواجهة على المتصفح.

## التشغيل

```bash
npm install
npm test            # اختبارات القواعد: perft + كش مات + تبييت + ترقية + تعادل
npm run typecheck
npm start           # Metro
npm run android     # على جهاز/محاكي أندرويد
```

معاينة الواجهة في المتصفح:

```bash
cd web-preview
npm install
npm run dev
```

## البناء والتوقيع

`.github/workflows/android.yml` بيبني APK و AAB على GitHub Actions من الريبو نفسه.
الأسرار المطلوبة في المستودع:

| السر | القيمة |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | ملف الـ keystore بترميز base64 |
| `ANDROID_KEYSTORE_PASSWORD` | كلمة سر الـ keystore |
| `ANDROID_KEY_ALIAS` | اسم المفتاح |
| `ANDROID_KEY_PASSWORD` | كلمة سر المفتاح |

من غير السر، البناء بيطلع نسخة release غير موقّعة مع تحذير.

## الحالة

- [x] محرّك شطرنج كامل ومختبر (perft حتى العمق 4)
- [x] لوحة 2D وقطع فرعونية + شاشة لعب (محلي/مع الكمبيوتر) + ترقية + تراجع + تدوين النقلات
- [x] مشروع أندرويد كوتلن + OTA + بناء وتوقيع على Actions
- [ ] الدخول بجوجل (محتاج OAuth client لـ `com.meebrain3.khufuchess`)
- [ ] الباك إند أونلاين + اسكيما نيون لكل لاعب
- [ ] 3D لاحقًا
