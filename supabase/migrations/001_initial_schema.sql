-- EmotiCare Database Schema
-- Migration 001: Initial Tables + RLS Policies (versi perbaikan)
-- Aman dijalankan berulang kali (policy di-drop dulu sebelum dibuat ulang).

-- ============================================
-- 1. CREATE TABLES
-- ============================================

-- Table: profiles
-- Menyimpan informasi user
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  privacy_consent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: mood_entries
-- Catatan mood harian (max 1 per hari per user)
CREATE TABLE IF NOT EXISTS mood_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  mood TEXT NOT NULL CHECK (mood IN ('tenang', 'stabil', 'cemas')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- UNIQUE constraint: satu user hanya bisa punya 1 mood per tanggal
  UNIQUE(user_id, entry_date)
);

-- Table: journals
-- Jurnal harian user
CREATE TABLE IF NOT EXISTS journals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  mood TEXT CHECK (mood IN ('tenang', 'stabil', 'cemas')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: emergency_contacts
-- Kontak darurat (max 3 per user)
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: facilities
-- Fasilitas kesehatan jiwa (kurasi admin)
CREATE TABLE IF NOT EXISTS facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('psikolog', 'psikiater', 'rs_jiwa', 'rs_umum', 'puskesmas', 'klinik')),
  tier INTEGER NOT NULL CHECK (tier IN (1, 2, 3)),
  address TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  source_url TEXT,
  verified_at TIMESTAMP WITH TIME ZONE,
  osm_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 2. CREATE INDEXES
-- ============================================

-- Index untuk query performa
CREATE INDEX IF NOT EXISTS idx_mood_entries_user_date ON mood_entries(user_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_journals_user_created ON journals(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user ON emergency_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_facilities_location ON facilities(lat, lng);
CREATE INDEX IF NOT EXISTS idx_facilities_type_tier ON facilities(type, tier);

-- ============================================
-- 3. ENABLE ROW LEVEL SECURITY (setelah tabel dibuat)
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE facilities ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. RLS POLICIES
-- ============================================

-- PROFILES: User hanya bisa akses/update profile sendiri
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- MOOD_ENTRIES: User hanya bisa CRUD mood entries sendiri
DROP POLICY IF EXISTS "Users can view own mood entries" ON mood_entries;
CREATE POLICY "Users can view own mood entries"
  ON mood_entries FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own mood entries" ON mood_entries;
CREATE POLICY "Users can insert own mood entries"
  ON mood_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own mood entries" ON mood_entries;
CREATE POLICY "Users can update own mood entries"
  ON mood_entries FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own mood entries" ON mood_entries;
CREATE POLICY "Users can delete own mood entries"
  ON mood_entries FOR DELETE
  USING (auth.uid() = user_id);

-- JOURNALS: User hanya bisa CRUD journals sendiri
DROP POLICY IF EXISTS "Users can view own journals" ON journals;
CREATE POLICY "Users can view own journals"
  ON journals FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own journals" ON journals;
CREATE POLICY "Users can insert own journals"
  ON journals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own journals" ON journals;
CREATE POLICY "Users can update own journals"
  ON journals FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own journals" ON journals;
CREATE POLICY "Users can delete own journals"
  ON journals FOR DELETE
  USING (auth.uid() = user_id);

-- EMERGENCY_CONTACTS: User hanya bisa CRUD kontak sendiri
DROP POLICY IF EXISTS "Users can view own emergency contacts" ON emergency_contacts;
CREATE POLICY "Users can view own emergency contacts"
  ON emergency_contacts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own emergency contacts" ON emergency_contacts;
CREATE POLICY "Users can insert own emergency contacts"
  ON emergency_contacts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own emergency contacts" ON emergency_contacts;
CREATE POLICY "Users can update own emergency contacts"
  ON emergency_contacts FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own emergency contacts" ON emergency_contacts;
CREATE POLICY "Users can delete own emergency contacts"
  ON emergency_contacts FOR DELETE
  USING (auth.uid() = user_id);

-- FACILITIES: Semua user bisa READ, hanya admin bisa WRITE
DROP POLICY IF EXISTS "Anyone can view facilities" ON facilities;
CREATE POLICY "Anyone can view facilities"
  ON facilities FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Only admins can insert facilities" ON facilities;
CREATE POLICY "Only admins can insert facilities"
  ON facilities FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Only admins can update facilities" ON facilities;
CREATE POLICY "Only admins can update facilities"
  ON facilities FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Only admins can delete facilities" ON facilities;
CREATE POLICY "Only admins can delete facilities"
  ON facilities FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- 5. FUNCTIONS & TRIGGERS
-- ============================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-update updated_at di profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Auto-update updated_at di journals
DROP TRIGGER IF EXISTS update_journals_updated_at ON journals;
CREATE TRIGGER update_journals_updated_at
  BEFORE UPDATE ON journals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 6. SEED DATA (OPTIONAL)
-- ============================================

-- Contoh seed data facilities (Pekalongan area)
-- Uncomment jika ingin populate sample data

/*
INSERT INTO facilities (name, type, tier, address, lat, lng, verified_at) VALUES
('RSUD Bendan Kota Pekalongan', 'rs_umum', 2, 'Jl. Dr. Sutomo No.61, Bendan', -6.8872, 109.6666, NOW()),
('Puskesmas Pekalongan Utara', 'puskesmas', 3, 'Jl. Pantai Barat No.23', -6.8700, 109.6600, NOW()),
('Puskesmas Kajen', 'puskesmas', 3, 'Jl. Raya Kajen', -6.9036, 109.6503, NOW());
*/

-- ============================================
-- 7. VERIFICATION
-- ============================================

-- Semua baris di bawah ini harus rowsecurity = true
SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- ============================================
-- DONE! 🎉
-- ============================================

-- Next steps:
-- 1. Verify di Supabase Dashboard → Table Editor
-- 2. Test insert data di SQL Editor
-- 3. Verify RLS dengan 2 user berbeda
