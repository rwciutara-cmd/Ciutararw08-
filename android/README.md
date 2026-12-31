# Aplikasi WARGA RW 08 CIUTARA

Aplikasi Android pendamping yang membuka website resmi RW 08 Ciutara melalui WebView. Proyek ini berada di folder `android/` dan cabang terpisah, sehingga tidak mengubah sumber website.

## Membuat APK
GitHub Actions workflow `.github/workflows/android-apk.yml` akan membangun APK debug setiap ada perubahan pada folder android atau saat dijalankan manual. APK tersedia sebagai artifact bernama `warga-rw08-ciutara-apk`.

APK debug cocok untuk uji coba dan pemasangan langsung. Untuk rilis Google Play, siapkan kunci penandatanganan rilis, kebijakan privasi, dan Android App Bundle (AAB), lalu ikuti persyaratan Play Console.
