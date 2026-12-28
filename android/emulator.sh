#!/bin/bash
# Installs the app on the emulator, runs the capture test and collects its pictures.
A=android/app/build/outputs/apk
adb install -r $A/debug/app-debug.apk && adb install -r $A/androidTest/debug/app-debug-androidTest.apk || exit 1
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell am instrument -w app.padi.test/androidx.test.runner.AndroidJUnitRunner | tee out/test.txt
adb pull /sdcard/Android/data/app.padi/files/. out/
adb logcat -d -s PADI chromium AndroidRuntime | tail -200 > out/logcat.txt
grep -q "^OK (" out/test.txt
