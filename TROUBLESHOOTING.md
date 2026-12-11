# TROUBLESHOOTING EMOTICARE

## Error: "Unable to resolve module '@supabase/supabase-js'"

### PENYEBAB:
Library `@supabase/supabase-js` belum terinstall.

### SOLUSI:

#### OPSI 1: Install Dependencies (Recommended untuk production)

```bash
# Stop Expo server terlebih dahulu (Ctrl+C)

# Install semua dependencies yang dibutuhkan
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage

# Optional: Install dependencies lain untuk fitur lengkap
npx expo install expo-sqlite expo-location

# Clear cache dan restart
npx expo start --clear
```

Setelah install:
1. Uncomment kode asli di `src/services/supabase.ts` (hapus mock version)
2. Setup Supabase project (ikuti SETUP.md)
3. Buat file `.env` dengan credentials Supabase
4. Restart Expo server

---

#### OPSI 2: Development Mode (Tanpa Backend)

Jika Anda ingin test UI dulu tanpa backend:

**Status saat ini:** ✅ SUDAH DI-FIX
- File `src/services/supabase.ts` sekarang menggunakan MOCK version
- App bisa jalan tanpa install Supabase
- Auth screens bisa diakses (tapi login/register tidak berfungsi)

**Apa yang bisa dilakukan:**
- ✅ Lihat Login screen
- ✅ Lihat Register screen  
- ✅ Navigasi antar halaman
- ❌ Login/Register tidak berfungsi (mock)
- ❌ Data tidak tersimpan

**Untuk enable full functionality:**
Follow OPSI 1 di atas.

---

## Error Lainnya

### Error: "process.env.EXPO_PUBLIC_SUPABASE_URL is undefined"

**Penyebab:** File `.env` belum dibuat atau tidak terbaca.

**Solusi:**
1. Copy `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` dan isi dengan credentials Supabase Anda:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://yourproject.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   ```

3. Restart Expo server:
   ```bash
   npx expo start --clear
   ```

---

### Error: "Table 'profiles' does not exist"

**Penyebab:** Database schema belum dibuat di Supabase.

**Solusi:**
1. Login ke Supabase Dashboard
2. Buka **SQL Editor**
3. Copy paste isi file `supabase/migrations/001_initial_schema.sql`
4. Klik "Run"
5. Verify di **Table Editor** → lihat 5 tabel

---

### Error: "Auth session not found"

**Penyebab:** User belum login atau session expired.

**Solusi:** Ini bukan error! App akan auto-redirect ke Login screen.

---

### Error: Build failed / Metro bundler crash

**Solusi:**
```bash
# Clear all caches
npx expo start --clear

# Jika masih error, hapus node_modules dan reinstall
rm -rf node_modules
npm install

# Start ulang
npx expo start
```

---

### Error: "Cannot find module 'expo-router'"

**Penyebab:** Dependencies korup atau tidak lengkap.

**Solusi:**
```bash
npm install
npx expo install --check
npx expo start --clear
```

---

## Quick Checklist

Sebelum run app, pastikan:

- [ ] `npm install` sudah dijalankan
- [ ] Jika mau full functionality: `npx expo install @supabase/supabase-js @react-native-async-storage/async-storage`
- [ ] File `.env` sudah dibuat (jika pakai Supabase)
- [ ] Supabase project sudah dibuat (jika pakai Supabase)
- [ ] SQL migration sudah dirun (jika pakai Supabase)
- [ ] Metro bundler running tanpa error

---

## Development Workflow

### Mode 1: UI Development Only (No Backend)
✅ Current state - app sudah di-fix untuk mode ini

```bash
npm install
npx expo start
```

**Bisa test:**
- UI semua halaman
- Navigasi
- Responsive layout
- Design system

**Tidak bisa:**
- Login/Register
- Save data
- API calls

---

### Mode 2: Full Development (With Backend)

```bash
# 1. Install dependencies
npm install
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage expo-sqlite expo-location

# 2. Setup Supabase
# - Buat project di supabase.com
# - Copy URL & anon key

# 3. Create .env
cp .env.example .env
# Edit .env dengan credentials Anda

# 4. Uncomment code di src/services/supabase.ts
# Hapus mock version, uncomment kode asli

# 5. Run SQL migration di Supabase Dashboard

# 6. Start app
npx expo start --clear
```

**Bisa test:**
- Semua fitur Mode 1
- Login/Register berfungsi
- Data tersimpan ke Supabase
- Auth protection works

---

## Kontak Support

Jika masih error:
1. Check error message di terminal/console
2. Cari di file ini apakah ada solusinya
3. Restart Expo server dengan `--clear` flag
4. Reinstall node_modules jika perlu

---

**Last Updated:** 9 November 2026
