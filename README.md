# Web Upload & Download Terintegrasi Google Drive

Fitur:
- Login Google Drive OAuth
- Upload file ke Google Drive
- Lihat daftar file
- Download file
- Hapus file dari Drive
- Bisa diarahkan ke folder Google Drive tertentu

## Cara Menjalankan

1. Install Node.js
2. Ekstrak project ini
3. Buka terminal di folder project
4. Jalankan:

```bash
npm install
cp .env.example .env
npm start
```

5. Buka:

```text
http://localhost:3000
```

## Setup Google Drive API

1. Buka Google Cloud Console
2. Buat project baru
3. Aktifkan Google Drive API
4. Masuk ke menu OAuth Consent Screen
5. Buat OAuth Client ID tipe Web Application
6. Tambahkan Authorized redirect URI:

```text
http://localhost:3000/oauth2callback
```

7. Salin Client ID dan Client Secret ke file `.env`

Contoh:

```env
PORT=3000
GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxxxxx
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback
DRIVE_FOLDER_ID=
```

## Upload ke Folder Tertentu

Buka folder Google Drive, ambil ID dari URL:

```text
https://drive.google.com/drive/folders/ID_FOLDER_DI_SINI
```

Masukkan ke `.env`:

```env
DRIVE_FOLDER_ID=ID_FOLDER_DI_SINI
```

## Catatan

- File `token.json` akan dibuat otomatis setelah login Google Drive.
- Jangan upload `.env` dan `token.json` ke GitHub publik.
- Scope yang dipakai adalah `drive.file`, jadi aplikasi hanya mengelola file yang dibuat/dipilih oleh aplikasi.
