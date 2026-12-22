DKD Fruits Android Launcher Icon Pack

Contents:
- mipmap-mdpi through mipmap-xxxhdpi: legacy launcher icons and round variants
- mipmap-anydpi-v26: Android adaptive icon XML files
- drawable-nodpi: adaptive icon foreground artwork
- values: white adaptive icon background color
- play_store_icon_512.png: 512 x 512 store listing icon

Install:
1. Back up your existing android/app/src/main/res launcher icon resources.
2. Copy the folders from this pack into android/app/src/main/res.
3. If Android Studio asks, merge/replace the matching icon files.
4. Confirm AndroidManifest.xml uses @mipmap/ic_launcher for android:icon.
5. Rebuild:
   cd C:\Users\lucif\DKDFruits
   cd android
   gradlew clean
   cd ..
   npx react-native run-android

The adaptive icon uses a white background and keeps the circular logo within
the central safe area to reduce clipping on different Android launchers.
