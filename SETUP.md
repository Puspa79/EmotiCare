# SETUP EMOTICARE

Panduan setup lengkap untuk development EmotiCare.

---

## 1. INSTALL DEPENDENCIES

```bash
# Install semua dependencies
npm install

# Install library tambahan yang dibutuhkan
npx expo install @supabase/supabase-js expo-sqlite expo-location @react-native-async-storage/async-storage
```

---

## 2. SETUP SUPABASE

### A. Buat Project Supabase

1. Buka [https://supabase.com](https://supabase.com)
2. Login atau Sign Up
3. Klik "New Project"
4. Isi:
   - Name: `emoticare`
   - Database Password: *buat password kuat*
   - Region: *pilih terdekat (Singapore recommended)*
5. Klik "Create new project" dan tunggu ~2 menit

### B. Copy Credentials

1. Di Supabase Dashboard, buka **Settings** → **API**
2. Copy:
   - **Project URL** (contoh: `https://abcdefgh.supabase.co`)
   - **anon public** key (yang panjang)

### C. Buat File .env

```bash
# Di root folder EmotiCare, buat file .env
cp .env.example .env
```

Edit `.env` dan isi:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

⚠️ **PENTING:** File `.env` sudah ada di `.gitignore`. JANGAN commit ke git!

---

## 3. CREATE DATABASE SCHEMA

### A. Buka SQL Editor

Di Supabase Dashboard:
1. Klik **SQL Editor** di sidebar kiri
2. Klik **New Query**

### B. Run Migration SQL

Copy dan paste isi file `supabase/migrations/001_initial_schema.sql` (lihat di bawah)

### C. Verify

Setelah run, cek di **Table Editor**:
- ✅ `profiles`
- ✅ `mood_entries`
- ✅ `journals`
- ✅ `emergency_contacts`
- ✅ `facilities`

---

## 4. RUN DEVELOPMENT SERVER

```bash
# Start Expo
npx expo start

# Kemudian pilih:
# - Press 'a' untuk Android emulator
# - Press 'i' untuk iOS simulator
# - Scan QR code untuk Expo Go di HP
```

---

## 5. TEST AUTH FLOW

1. Buka app → akan redirect ke **Login screen**
2. Klik "Daftar di sini"
3. Isi form registrasi:
   - Nama lengkap
   - Email
   - Password (min 8 char)
   - ✅ Setujui kebijakan privasi
4. Klik "Daftar"
5. Login dengan akun yang baru dibuat
6. Seharusnya masuk ke **Beranda**

---

## 6. VERIFY RLS (ROW LEVEL SECURITY)

### Test dengan 2 Akun:

1. Buat akun A (email: `testa@example.com`)
2. Login, buat mood entry
3. Logout
4. Buat akun B (email: `testb@example.com`)
5. Login
6. **Verify:** Akun B tidak bisa lihat mood entry akun A

Jika data akun A muncul di akun B → **RLS tidak berfungsi!**

---

## 7. TROUBLESHOOTING

### Error: "Supabase URL or Anon Key tidak ditemukan"

**Fix:** Pastikan file `.env` ada dan isinya benar. Restart Expo server.

```bash
# Stop server (Ctrl+C)
# Start ulang
npx expo start --clear
```

### Error: "Table 'profiles' does not exist"

**Fix:** Run migration SQL di Supabase SQL Editor.

### Error: "RLS policy violation"

**Fix:** Pastikan RLS policies sudah di-enable untuk semua tabel (lihat migration).

### App stuck di loading screen

**Fix:**
1. Check console log di terminal
2. Verify Supabase credentials di `.env`
3. Verify internet connection
4. Clear Expo cache: `npx expo start --clear`

---

## 8. NEXT STEPS

Setelah auth berfungsi:

1. ✅ Test Mood Check-in (simpan ke Supabase)
2. ✅ Test Jurnal (CRUD)
3. ✅ Implement offline SQLite
4. ✅ Implement SOS & pencarian fasilitas
5. ✅ Test di berbagai ukuran layar

---

## STRUKTUR PROJECT

```
EmotiCare/
├── src/
│   ├── app/
│   │   ├── (auth)/           # Login & Register
│   │   ├── (tabs)/           # 5 halaman utama
│   │   └── _layout.tsx       # Root + Auth protection
│   ├── components/           # Reusable components
│   ├── constants/            # Theme & design system
│   ├── contexts/             # AuthContext
│   ├── services/             # Supabase client
│   └── hooks/                # Custom hooks
├── .env                      # Environment variables (GITIGNORE)
├── .env.example              # Template
└── supabase/
    └── migrations/           # SQL migrations
```

---

**Happy Coding! 🚀**

Ada masalah? Check troubleshooting atau create issue.
