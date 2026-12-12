# SYS Electrical Work — Android APK जनरेशन गाइड

यह प्रोजेक्ट **PWA + Capacitor** आर्किटेक्चर पर तैयार किया गया है ताकि आप इसे तुरंत Web App की तरह चला सकें और Android Studio की मदद से **Release Android APK** बना सकें।

## 1. आवश्यक टूल्स
- Node.js 20+
- Android Studio (Android SDK 34+ एवं Java JDK 17+)

## 2. वेब बिल्ड एवं Capacitor Android प्रोजेक्ट जोड़ना
```bash
# 1. प्रोडक्शन वेब बंडल बनाएं
npm run build

# 2. Capacitor Android पैकेज इंस्टॉल करें (यदि पहले से न हो)
npm install @capacitor/core @capacitor/cli @capacitor/android

# 3. Android नेटिव प्रोजेक्ट जोड़ें और सिंक करें
npx cap add android
npx cap sync android
```

## 3. ऐप आइकॉन एवं प्रोडक्शन सर्वर URL
- `capacitor.config.json` में पैकेज आईडी `com.syselectrical.jaipur` सेट है।
- यदि आपका बैकएंड क्लाउड URL पर होस्टेड है, तो Android APK बिल्ड से पहले अपने API बेस URL या लाइव होस्टेड URL को `capacitor.config.json` के `server.url` में जोड़ें।

## 4. APK जनरेट करना
```bash
# Android Studio में खोलें:
npx cap open android

# या सीधे कमांड लाइन से Release/Debug APK बनाएं:
cd android && ./gradlew assembleDebug
```
बनने वाली APK फ़ाइल `android/app/build/outputs/apk/debug/app-debug.apk` में उपलब्ध होगी।

## 5. GitHub से डायरेक्ट APK डाउनलोड लिंक जनरेट करना (बिना Android Studio के)
1. इस प्रोजेक्ट को GitHub रिपॉजिटरी में अपलोड करें।
2. GitHub पर **Actions → Build SYS Electrical Work Android APK → Run workflow** चलाएं।
3. बिल्ड पूरा होने पर `.github/workflows/build-apk.yml` अपने-आप `SYS-Electrical-Work.apk` की GitHub Release पब्लिश कर देगा।
4. आपका सीधा APK डाउनलोड लिंक बन जाएगा:
   `https://github.com/<USERNAME>/<REPO>/releases/latest/download/SYS-Electrical-Work.apk`
5. ऐप में **मालिक लॉगिन (Admin) → APK व सुरक्षा** टैब में जाकर `<USERNAME>/<REPO>` दर्ज करें और लिंक सेव करें — इसके बाद सभी ग्राहकों को ऐप के नीचे और गाइड में **Android APK डाउनलोड करें** बटन दिखने लगेगा (`/api/apk/download`)।

यदि आप स्वयं बनाई हुई APK फ़ाइल सीधे सर्वर पर रखना चाहते हैं, तो उसे `.data/SYS-Electrical-Work.apk` पर रखें।
