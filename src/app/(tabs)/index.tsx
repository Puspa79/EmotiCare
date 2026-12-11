import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { useLayout } from '@/hooks/useLayout';
import { supabase } from '@/lib/supabase';

// ==========================================
// 1. DESIGN SYSTEM
// ==========================================

type Mood = 'tenang' | 'stabil' | 'lelah' | 'sedih' | 'tertekan' | 'cemas' | 'kewalahan';
type SheetKind = 'notif' | 'ringkasan' | 'napas' | null;

const C = {
  background: '#FBF8F1',
  white: '#FFFFFF',
  lavender: '#F0EBF7',
  primary: '#8F80BC',
  primaryDark: '#625480',
  cream: '#F5F0E5',
  sage: '#E9F0E6',
  sageDark: '#607A62',
  rose: '#F5E5E7',
  text: '#38334B',
  muted: '#898694',
  border: '#EEEAF0',
  empty: '#EAE7ED',
  danger: '#D8757B',
};

const SOS_RED = '#E31B23'; // merah menyala khusus tombol darurat

const SHADOW: ViewStyle =
  Platform.OS === 'web'
    ? ({ boxShadow: '0 6px 18px rgba(98,84,128,0.08)' } as ViewStyle)
    : {
        shadowColor: '#625480',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      };

// 7 kondisi, diurutkan dari paling ringan (kuning) sampai paling berat (biru tua).
// Mengubah nama, emoji, warna, atau keterangan cukup dilakukan di sini.
const MOODS: {
  key: Mood;
  label: string;
  emoji: string;
  color: string;
  description: string;
}[] = [
  { key: 'tenang', label: 'Tenang', emoji: '☀️', color: '#FFDD55', description: 'Hatiku terasa damai.' },
  { key: 'stabil', label: 'Stabil', emoji: '☁️', color: '#FFA726', description: 'Hariku berjalan biasa saja.' },
  { key: 'lelah', label: 'Lelah', emoji: '🌫️', color: '#CC5500', description: 'Tenagaku terasa terkuras.' },
  { key: 'sedih', label: 'Sedih', emoji: '🌧️', color: '#800000', description: 'Hatiku terasa berat.' },
  { key: 'tertekan', label: 'Tertekan', emoji: '🌩️', color: '#3B0000', description: 'Banyak beban yang menumpuk.' },
  { key: 'cemas', label: 'Cemas', emoji: '⛈️', color: '#3A0030', description: 'Pikiranku sulit tenang.' },
  { key: 'kewalahan', label: 'Kewalahan', emoji: '🌪️', color: '#000B4A', description: 'Aku butuh dukungan sekarang.' },
];

const MOOD_MAP = Object.fromEntries(MOODS.map((m) => [m.key, m])) as Record<
  Mood,
  (typeof MOODS)[number]
>;

// Kondisi yang memunculkan kotak dukungan (napas dan SOS)
const PERLU_DUKUNGAN: Mood[] = ['tertekan', 'cemas', 'kewalahan'];

// Data jurnal sementara. Nantinya dihubungkan dengan tabel journals.
const JURNAL_CONTOH = [
  {
    kapan: 'HARI INI',
    judul: 'Hari yang penuh warna',
    isi: 'Aku merasa lebih tenang setelah berjalan sore dan melihat langit.',
  },
  {
    kapan: 'KEMARIN',
    judul: 'Hal kecil yang berarti',
    isi: 'Hari ini aku bersyukur untuk obrolan hangat dan secangkir teh.',
  },
];

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// Fase latihan napas 4-4-6
const FASE_NAPAS = [
  { label: 'Tarik napas', detik: 4, to: 1 },
  { label: 'Tahan', detik: 4, to: 1 },
  { label: 'Hembuskan', detik: 6, to: 0.6 },
];

// Tanggal lokal agar tidak bergeser karena timezone.
function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function sevenDays() {
  const list: { key: string; label: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    list.push({ key: localDateKey(d), label: HARI[d.getDay()] });
  }
  return list;
}

// ==========================================
// 2. KOMPONEN BANTU (di luar komponen utama)
// ==========================================

function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { isWide } = useLayout();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, { justifyContent: isWide ? 'center' : 'flex-end' }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.sheet, isWide ? styles.sheetWide : styles.sheetMobile]}
          onPress={() => {}}
        >
          <View style={styles.sheetTop}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Tutup"
              style={({ pressed }) => [styles.sheetClose, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={C.primaryDark} />
            </Pressable>
          </View>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Breathing() {
  const scale = useRef(new Animated.Value(0.6)).current;
  const [fase, setFase] = useState(0);

  useEffect(() => {
    const f = FASE_NAPAS[fase];
    Animated.timing(scale, {
      toValue: f.to,
      duration: f.detik * 1000,
      useNativeDriver: false,
    }).start();
    const t = setTimeout(() => setFase((p) => (p + 1) % FASE_NAPAS.length), f.detik * 1000);
    return () => clearTimeout(t);
  }, [fase, scale]);

  return (
    <View style={styles.breathWrap}>
      <View style={styles.breathArea}>
        <Animated.View style={[styles.breathCircle, { transform: [{ scale }] }]} />
      </View>
      <Text style={styles.breathLabel}>{FASE_NAPAS[fase].label}</Text>
      <Text style={styles.breathHint}>
        Ikuti lingkaran: tarik napas 4 detik, tahan 4 detik, hembuskan 6 detik.
      </Text>
    </View>
  );
}

// ==========================================
// 3. LAYAR UTAMA
// ==========================================

export default function BerandaScreen() {
  const insets = useSafeAreaInsets();
  const { isWide } = useLayout();
  const router = useRouter();
  const { user } = useAuth();

  const days = sevenDays();
  const todayKey = localDateKey(new Date());

  const [entries, setEntries] = useState<Record<string, Mood>>({});
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [saveNote, setSaveNote] = useState('');
  const [gridW, setGridW] = useState(0);
  const [pilihan, setPilihan] = useState<Mood | null>(null); // dipilih, belum disimpan
  const [menyimpan, setMenyimpan] = useState(false);

  const cols = isWide ? 7 : 4;
  const GAP = 10;
  const tileW = gridW > 0 ? Math.floor((gridW - GAP * (cols - 1)) / cols) : 0;

  const selectedMood = entries[todayKey];
  const aktif = pilihan ?? selectedMood; // yang tampil terpilih di layar
  const selectedMoodData = aktif ? MOOD_MAP[aktif] : undefined;

  const nama =
    ((user?.user_metadata?.full_name as string | undefined) ?? '').split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'Kamu';

  // Muat mood 7 hari terakhir dari Supabase
  useEffect(() => {
    if (!user) return;
    let batal = false;

    (async () => {
      const { data, error } = await supabase
        .from('mood_entries')
        .select('entry_date, mood')
        .eq('user_id', user.id)
        .gte('entry_date', sevenDays()[0].key);

      if (batal) return;
      if (error) {
        setSaveNote('Mood belum bisa dimuat dari akunmu.');
        return;
      }

      const next: Record<string, Mood> = {};
      (data ?? []).forEach((r) => {
        if (MOOD_MAP[r.mood as Mood]) next[r.entry_date as string] = r.mood as Mood;
      });
      setEntries((prev) => ({ ...prev, ...next }));
    })();

    return () => {
      batal = true;
    };
  }, [user]);

  // Langkah 1: memilih perasaan (belum disimpan)
  const pilihMood = (m: Mood) => {
    setPilihan(m);
    setSaveNote('');
  };

  // Langkah 2: menekan tombol Check-in untuk menyimpan
  const checkIn = async () => {
    if (!pilihan || menyimpan) return;
    const m = pilihan;

    setMenyimpan(true);
    setEntries((prev) => ({ ...prev, [todayKey]: m }));
    setSelectedDay(todayKey);
    setPilihan(null);

    if (!user) {
      setSaveNote('Masuk dulu agar check-in tersimpan di akunmu.');
      setMenyimpan(false);
      return;
    }

    const { error } = await supabase
      .from('mood_entries')
      .upsert(
        { user_id: user.id, entry_date: todayKey, mood: m },
        { onConflict: 'user_id,entry_date' }
      );

    setSaveNote(error ? 'Check-in belum tersimpan ke akun. Cek database.' : 'Check-in tersimpan ✓');
    setMenyimpan(false);
  };

  const bukaSheet = (k: SheetKind) => setSheet(k);
  const tutupSheet = () => setSheet(null);

  const recordedDays = days.filter((d) => entries[d.key]).length;
  const calmDays = days.filter((d) => entries[d.key] === 'tenang').length;
  const moodCount = MOODS.map((m) => ({
    ...m,
    n: days.filter((d) => entries[d.key] === m.key).length,
  }));

  const detailDay = days.find((d) => d.key === selectedDay);
  const detailMood = MOODS.find((m) => m.key === entries[selectedDay]);

  // ==========================================
  // 4. HEADER
  // ==========================================

  const header = (
    <View style={[styles.headerOuter, { paddingTop: Math.max(insets.top, 12) + 10 }]}>
      <View style={styles.headerInner}>
        <Pressable
          style={({ pressed }) => [styles.headerLeft, pressed && styles.pressed]}
          onPress={() => router.push('/profil')}
          accessibilityRole="button"
          accessibilityLabel="Buka profil"
        >
          <View style={styles.avatar}>
            <Ionicons name="person" size={21} color={C.white} />
          </View>
          <View>
            <Text style={styles.headerGreeting}>Halo, {nama}!</Text>
            <Text style={styles.headerSub}>Senang bertemu kembali ♡</Text>
          </View>
        </Pressable>

        {isWide && (
          <View style={styles.brandContainer} pointerEvents="none">
            <Text style={styles.brand}>EmotiCare</Text>
          </View>
        )}

        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            onPress={() => bukaSheet('notif')}
            accessibilityRole="button"
            accessibilityLabel="Notifikasi"
          >
            <Ionicons name="notifications-outline" size={21} color={C.primaryDark} />
            {!selectedMood && <View style={styles.badgeDot} />}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            onPress={() => router.push('/profil')}
            accessibilityRole="button"
            accessibilityLabel="Pengaturan dan profil"
          >
            <Ionicons name="settings-outline" size={21} color={C.primaryDark} />
          </Pressable>
        </View>
      </View>
    </View>
  );

  // ==========================================
  // 5. SAPAAN
  // ==========================================

  const greetingBlock = (
    <View style={styles.greetingBlock}>
      <Text style={styles.dateText}>
        {new Date().toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
      </Text>
      <Text style={[styles.greetTitle, isWide && { fontSize: 30, lineHeight: 38 }]}>
        Setiap perasaan punya cerita.
      </Text>
      <Text style={styles.greetSubtitle}>
        Luangkan sedikit waktu untuk memahami dirimu hari ini.
      </Text>
    </View>
  );

  // ==========================================
  // 6. MOOD CHECK-IN
  // ==========================================

  const moodBlock = (
    <View style={styles.moodCard}>
      <View style={styles.cardHeading}>
        <View style={{ flex: 1 }}>
          <Text style={styles.question}>Bagaimana perasaanmu hari ini?</Text>
          <Text style={styles.cardDescription}>
            Tidak ada perasaan yang salah. Kenali apa yang kamu rasakan.
          </Text>
        </View>
        <View style={styles.moodDecoration}>
          <Text style={{ fontSize: 29 }}>☁️</Text>
        </View>
      </View>

      <View
        style={styles.moodGrid}
        onLayout={(e) => setGridW(e.nativeEvent.layout.width)}
      >
        {tileW > 0 &&
          MOODS.map((m) => {
            const selected = aktif === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => pilihMood(m.key)}
                accessibilityRole="button"
                accessibilityLabel={`Pilih mood ${m.label}`}
                style={({ pressed }) => [
                  styles.moodTile,
                  { width: tileW, height: Math.round(tileW * 1.15), backgroundColor: m.color },
                  selected && styles.moodSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={{ fontSize: Math.round(tileW * 0.42) }}>{m.emoji}</Text>
                <View style={styles.moodPill}>
                  <Text
                    style={[styles.moodLabel, { fontSize: isWide ? 12 : 9 }]}
                    numberOfLines={1}
                  >
                    {m.label}
                  </Text>
                </View>
                {selected && (
                  <View style={styles.selectedCheck}>
                    <Ionicons name="checkmark" size={12} color={C.white} />
                  </View>
                )}
              </Pressable>
            );
          })}
      </View>

      <View style={styles.moodFooter}>
        <Ionicons name="heart-outline" size={17} color={C.primaryDark} />
        <Text style={styles.moodFooterText}>
          {selectedMoodData ? selectedMoodData.description : 'Bagaimana keadaan hatimu saat ini?'}
        </Text>
      </View>
      {pilihan && pilihan !== selectedMood ? (
        <Pressable
          onPress={checkIn}
          disabled={menyimpan}
          accessibilityRole="button"
          style={({ pressed }) => [styles.checkinBtn, (pressed || menyimpan) && styles.pressed]}
        >
          <Ionicons name="checkmark-circle-outline" size={20} color={C.white} />
          <Text style={styles.checkinText}>
            {menyimpan
              ? 'Menyimpan...'
              : selectedMood
                ? `Ubah check-in jadi ${MOOD_MAP[pilihan].label}`
                : `Check-in: ${MOOD_MAP[pilihan].label}`}
          </Text>
        </Pressable>
      ) : (
        <Text style={styles.checkinHint}>
          {selectedMood
            ? '✓ Kamu sudah check-in hari ini. Pilih perasaan lain jika ingin mengubahnya.'
            : 'Pilih satu perasaan, lalu tekan Check-in.'}
        </Text>
      )}

      {!!saveNote && <Text style={styles.saveNote}>{saveNote}</Text>}

      {aktif && PERLU_DUKUNGAN.includes(aktif) && (
        <View style={styles.supportBox}>
          <Text style={styles.supportTitle}>
            Terima kasih sudah jujur pada dirimu. Kamu tidak sendiri.
          </Text>
          <Text style={styles.supportText}>
            Coba tarik napas perlahan, atau hubungi orang yang kamu percaya. Kalau terasa sangat
            berat, bantuan tersedia.
          </Text>
          <View style={styles.supportRow}>
            <Pressable
              style={({ pressed }) => [styles.supportBtn, pressed && styles.pressed]}
              onPress={() => bukaSheet('napas')}
            >
              <Text style={styles.supportBtnText}>Latihan napas</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.supportBtn, styles.supportBtnSos, pressed && styles.pressed]}
              onPress={() => router.push('/sos')}
            >
              <Text style={[styles.supportBtnText, { color: C.white }]}>Butuh bantuan (SOS)</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Text style={styles.disclaimer}>
        Pilihan ini untuk refleksi dirimu, bukan diagnosis medis.
      </Text>
    </View>
  );

  // ==========================================
  // 7. AKSES CEPAT
  // ==========================================

  const quickBlock = (
    <View style={styles.quickSection}>
      <Text style={styles.sectionTitle}>Jelajahi EmotiCare</Text>

      <View style={styles.quickRow}>
        <Pressable
          style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
          onPress={() => router.push('/jurnal')}
          accessibilityRole="button"
        >
          <View style={[styles.quickIcon, { backgroundColor: C.lavender }]}>
            <Ionicons name="book-outline" size={23} color={C.primaryDark} />
          </View>
          <View style={styles.quickContent}>
            <Text style={styles.quickTitle}>Jurnal Harian</Text>
            <Text style={styles.quickDescription}>Ceritakan harimu</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.muted} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.quickBtn, pressed && styles.pressed]}
          onPress={() => bukaSheet('ringkasan')}
          accessibilityRole="button"
        >
          <View style={[styles.quickIcon, { backgroundColor: C.sage }]}>
            <Ionicons name="pie-chart-outline" size={23} color={C.sageDark} />
          </View>
          <View style={styles.quickContent}>
            <Text style={styles.quickTitle}>Ringkasan Mood</Text>
            <Text style={styles.quickDescription}>Perjalanan emosimu</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.muted} />
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [styles.quickWide, pressed && styles.pressed]}
        onPress={() => router.push('/tes')}
        accessibilityRole="button"
      >
        <View style={[styles.quickIcon, { backgroundColor: C.rose }]}>
          <Ionicons name="clipboard-outline" size={23} color={SOS_RED} />
        </View>
        <View style={styles.quickContent}>
          <Text style={styles.quickTitle}>Tes Kesehatan Mental</Text>
          <Text style={styles.quickDescription}>PHQ-9 dan GAD-7 · sekitar 3 menit</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={C.muted} />
      </Pressable>
    </View>
  );

  // ==========================================
  // 8. MOOD JOURNEY MINGGUAN
  // ==========================================

  const weekBlock = (
    <View style={styles.weekCard}>
      <View style={styles.weekHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Mood Journey</Text>
          <Text style={styles.cardDescription}>Perjalanan perasaanmu selama 7 hari.</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.weekIcon, pressed && styles.pressed]}
          onPress={() => bukaSheet('ringkasan')}
          accessibilityLabel="Lihat ringkasan mood"
        >
          <Ionicons name="calendar-outline" size={21} color={C.primaryDark} />
        </Pressable>
      </View>

      <View style={styles.weekSummary}>
        <Text style={styles.weekNumber}>
          {recordedDays}
          <Text style={styles.weekNumberSmall}>/7 hari</Text>
        </Text>
        <Text style={styles.weekSummaryText}>sudah melakukan mood check-in</Text>
      </View>

      <View style={styles.weekBars}>
        {days.map((d) => {
          const mood = entries[d.key];
          const isToday = d.key === todayKey;
          const active = d.key === selectedDay;

          return (
            <Pressable
              key={d.key}
              style={({ pressed }) => [styles.barCol, pressed && styles.pressed]}
              onPress={() => setSelectedDay(d.key)}
              accessibilityRole="button"
              accessibilityLabel={`Lihat mood hari ${d.label}`}
            >
              <View
                style={[
                  styles.bar,
                  { backgroundColor: mood ? MOOD_MAP[mood].color : C.empty },
                  isToday && styles.todayBar,
                  active && styles.activeBar,
                ]}
              >
                {mood && <Text style={{ fontSize: 15 }}>{MOOD_MAP[mood].emoji}</Text>}
              </View>
              <Text style={[styles.barLabel, (isToday || active) && styles.todayLabel]}>
                {d.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.dayDetail}>
        {detailDay
          ? `${detailDay.label}${detailDay.key === todayKey ? ' (hari ini)' : ''}: ${
              detailMood ? `${detailMood.emoji} ${detailMood.label}` : 'belum dicatat'
            }`
          : ''}
      </Text>

      <View style={styles.legendRow}>
        {MOODS.map((m) => (
          <View key={m.key} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: m.color }]} />
            <Text style={styles.legendText}>{m.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  // ==========================================
  // 9. STATISTIK MINGGUAN
  // ==========================================

  const statisticsBlock = (
    <View style={styles.statsCard}>
      <Text style={styles.sectionTitle}>Catatan Perjalananmu</Text>
      <Text style={styles.cardDescription}>Ringkasan check-in selama tujuh hari terakhir.</Text>

      <View style={styles.statsRow}>
        {[
          { icon: 'calendar-outline' as const, bg: C.lavender, color: C.primaryDark, n: recordedDays, label: 'Check-in' },
          { icon: 'sunny-outline' as const, bg: C.sage, color: C.sageDark, n: calmDays, label: 'Mood Tenang' },
          { icon: 'heart-outline' as const, bg: C.rose, color: C.danger, n: 7 - recordedDays, label: 'Belum dicatat' },
        ].map((s) => (
          <Pressable
            key={s.label}
            style={({ pressed }) => [styles.statItem, pressed && styles.pressed]}
            onPress={() => bukaSheet('ringkasan')}
            accessibilityRole="button"
          >
            <View style={[styles.statIcon, { backgroundColor: s.bg }]}>
              <Ionicons name={s.icon} size={20} color={s.color} />
            </View>
            <Text style={styles.statNumber}>{s.n}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  // ==========================================
  // 10. RUANG UNTUK DIRIMU
  // ==========================================

  const selfCareBlock = (
    <Pressable
      style={({ pressed }) => [styles.selfCareCard, pressed && styles.pressed]}
      onPress={() => bukaSheet('napas')}
      accessibilityRole="button"
      accessibilityLabel="Mulai latihan napas"
    >
      <View style={styles.selfCareIcon}>
        <Text style={{ fontSize: 30 }}>🌿</Text>
      </View>
      <View style={styles.selfCareContent}>
        <Text style={styles.selfCareLabel}>RUANG UNTUK DIRIMU</Text>
        <Text style={styles.selfCareTitle}>Beri dirimu waktu untuk beristirahat.</Text>
        <Text style={styles.selfCareDescription}>
          Tarik napas perlahan, lepaskan sejenak hal-hal yang membebani pikiranmu.
        </Text>
        <Text style={styles.selfCareCta}>Mulai latihan napas →</Text>
      </View>
    </Pressable>
  );

  // ==========================================
  // 11. CERITA TERBARU
  // ==========================================

  const jurnalBlock = (
    <View style={styles.jurnalCard}>
      <View style={styles.jurnalHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>Cerita Terbaru</Text>
          <Text style={styles.cardDescription}>Potongan cerita dari jurnal harianmu.</Text>
        </View>
        <Pressable
          onPress={() => router.push('/jurnal')}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.seeAll}>Lihat semua →</Text>
        </Pressable>
      </View>

      {JURNAL_CONTOH.map((j) => (
        <Pressable
          key={j.judul}
          style={({ pressed }) => [styles.jurnalItem, pressed && styles.pressed]}
          onPress={() => router.push('/jurnal')}
          accessibilityRole="button"
        >
          <View style={styles.jurnalItemTop}>
            <View style={styles.jurnalDot} />
            <Text style={styles.jurnalWhen}>{j.kapan}</Text>
          </View>
          <Text style={styles.jurnalJudul}>{j.judul}</Text>
          <Text style={styles.jurnalIsi} numberOfLines={2}>
            {j.isi}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  // ==========================================
  // 12. SOS / BANTUAN
  // ==========================================

  const helpBlock = (
    <View style={styles.helpCard}>
      <View style={styles.helpIcon}>
        <Ionicons name="heart-half-outline" size={25} color={C.danger} />
      </View>

      <View style={styles.helpContent}>
        <Text style={styles.helpTitle}>Kamu tidak sendiri.</Text>
        <Text style={styles.helpText}>Butuh bantuan atau seseorang untuk dihubungi?</Text>
        <Pressable
          onPress={() => Linking.openURL('tel:119').catch(() => {})}
          style={({ pressed }) => pressed && styles.pressed}
          accessibilityRole="link"
        >
          <Text style={styles.helpNumber}>Layanan darurat medis: 119 (ketuk untuk menelepon)</Text>
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [styles.sosBtn, pressed && styles.pressed]}
        onPress={() => router.push('/sos')}
        accessibilityRole="button"
        accessibilityLabel="Buka halaman SOS"
      >
        <Text style={styles.sosText}>SOS</Text>
      </Pressable>
    </View>
  );

  // ==========================================
  // 13. LEMBAR (MODAL)
  // ==========================================

  const notifSheet = (
    <Sheet visible={sheet === 'notif'} title="Notifikasi" onClose={tutupSheet}>
      {!selectedMood && (
        <Pressable
          style={({ pressed }) => [styles.notifItem, pressed && styles.pressed]}
          onPress={tutupSheet}
        >
          <View style={[styles.notifIcon, { backgroundColor: C.lavender }]}>
            <Ionicons name="happy-outline" size={20} color={C.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.notifTitle}>Belum check-in hari ini</Text>
            <Text style={styles.notifText}>Pilih mood-mu di bagian atas beranda.</Text>
          </View>
        </Pressable>
      )}

      <Pressable
        style={({ pressed }) => [styles.notifItem, pressed && styles.pressed]}
        onPress={() => {
          tutupSheet();
          router.push('/jurnal');
        }}
      >
        <View style={[styles.notifIcon, { backgroundColor: C.cream }]}>
          <Ionicons name="book-outline" size={20} color={C.primaryDark} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.notifTitle}>Tulis jurnal hari ini</Text>
          <Text style={styles.notifText}>Ceritakan harimu dalam beberapa kalimat.</Text>
        </View>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.notifItem, pressed && styles.pressed]}
        onPress={() => setSheet('napas')}
      >
        <View style={[styles.notifIcon, { backgroundColor: C.sage }]}>
          <Ionicons name="leaf-outline" size={20} color={C.sageDark} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.notifTitle}>Latihan napas 1 menit</Text>
          <Text style={styles.notifText}>Beri jeda untuk dirimu sebentar.</Text>
        </View>
      </Pressable>
    </Sheet>
  );

  const ringkasanSheet = (
    <Sheet visible={sheet === 'ringkasan'} title="Ringkasan Mood 7 Hari" onClose={tutupSheet}>
      <Text style={styles.sheetDesc}>
        {recordedDays > 0
          ? `Kamu sudah check-in ${recordedDays} dari 7 hari terakhir.`
          : 'Belum ada mood yang tercatat minggu ini.'}
      </Text>

      {moodCount.map((m) => (
        <View key={m.key} style={styles.sumRow}>
          <Text style={styles.sumLabel}>
            {m.emoji} {m.label}
          </Text>
          <View style={styles.sumTrack}>
            <View
              style={[
                styles.sumFill,
                { width: `${(m.n / 7) * 100}%`, backgroundColor: m.color },
              ]}
            />
          </View>
          <Text style={styles.sumNum}>{m.n}</Text>
        </View>
      ))}

      <Pressable
        style={({ pressed }) => [styles.sheetBtn, pressed && styles.pressed]}
        onPress={() => {
          tutupSheet();
          router.push('/jurnal');
        }}
      >
        <Text style={styles.sheetBtnText}>Tulis jurnal</Text>
      </Pressable>
    </Sheet>
  );

  const napasSheet = (
    <Sheet visible={sheet === 'napas'} title="Latihan Napas" onClose={tutupSheet}>
      <Breathing />
    </Sheet>
  );

  // ==========================================
  // 14. TATA LETAK UTAMA
  // ==========================================

  return (
    <View style={styles.root}>
      {header}

      <ScrollView
        style={styles.panel}
        contentContainerStyle={[styles.panelContent, isWide && styles.desktopContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentWrapper}>
          {greetingBlock}

          {isWide ? (
            <View style={styles.desktopColumns}>
              <View style={styles.mainColumn}>
                {moodBlock}
                {quickBlock}
                {statisticsBlock}
                {jurnalBlock}
              </View>

              <View style={styles.sideColumn}>
                {weekBlock}
                {selfCareBlock}
                {helpBlock}
              </View>
            </View>
          ) : (
            <View style={styles.mobileColumn}>
              {moodBlock}
              {quickBlock}
              {weekBlock}
              {selfCareBlock}
              {statisticsBlock}
              {jurnalBlock}
              {helpBlock}
            </View>
          )}

          <Text style={styles.footerText}>Made With Care ♡ EmotiCare - Puspa Dwi</Text>
        </View>
      </ScrollView>

      {notifSheet}
      {ringkasanSheet}
      {napasSheet}
    </View>
  );
}

// ==========================================
// 15. STYLES
// ==========================================

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },

  pressed: { opacity: 0.75, transform: [{ scale: 0.985 }] },

  // Header
  headerOuter: {
    backgroundColor: C.background,
    paddingBottom: 14,
    paddingHorizontal: 20,
  },
  headerInner: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 11, zIndex: 1 },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: C.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerGreeting: { fontSize: 15, fontWeight: '800', color: C.text },
  headerSub: { fontSize: 11, color: C.muted, marginTop: 2 },
  brandContainer: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  brand: { fontSize: 23, fontWeight: '800', color: C.primaryDark },
  headerActions: { flexDirection: 'row', gap: 9, zIndex: 1 },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: C.danger,
    borderWidth: 1.5,
    borderColor: C.white,
  },

  // Panel
  panel: { flex: 1, backgroundColor: C.background },
  panelContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 100 },
  desktopContent: { paddingHorizontal: 30, paddingTop: 18, paddingBottom: 60 },
  contentWrapper: { width: '100%', maxWidth: 1320, alignSelf: 'center' },

  greetingBlock: { marginBottom: 6 },
  dateText: { fontSize: 12, fontWeight: '600', color: C.primary, textTransform: 'capitalize' },
  greetTitle: { fontSize: 24, lineHeight: 32, fontWeight: '800', color: C.text, marginTop: 7 },
  greetSubtitle: { fontSize: 13, color: C.muted, marginTop: 4, lineHeight: 20 },

  desktopColumns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  mainColumn: { flex: 1.4, minWidth: 0 },
  sideColumn: { flex: 1, minWidth: 0 },
  mobileColumn: { width: '100%' },

  // Mood
  moodCard: {
    backgroundColor: C.lavender,
    borderRadius: 24,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E8E0F2',
    ...SHADOW,
  },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  question: { fontSize: 20, fontWeight: '800', lineHeight: 27, color: C.text },
  cardDescription: { fontSize: 12, color: C.muted, lineHeight: 19, marginTop: 4 },
  moodDecoration: { width: 45, height: 45, alignItems: 'center', justifyContent: 'center' },
  moodRow: { flexDirection: 'row', gap: 10 },
  moodBtn: {
    flex: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
    gap: 5,
  },
  moodSelected: { borderColor: C.primaryDark },
  moodEmoji: { fontSize: 31 },
  moodLabel: { fontSize: 12, fontWeight: '800', color: C.text },
  selectedCheck: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: C.white,
    backgroundColor: C.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodFooter: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 15 },
  moodFooterText: { fontSize: 11, color: C.primaryDark, flex: 1 },
  saveNote: { fontSize: 10, color: C.muted, marginTop: 8 },
  checkinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: C.primaryDark,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 14,
  },
  checkinText: { color: C.white, fontSize: 14, fontWeight: '800' },
  checkinHint: { fontSize: 11, color: C.primaryDark, marginTop: 14 },
  disclaimer: { fontSize: 10, color: C.muted, marginTop: 10, fontStyle: 'italic' },

  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  moodTile: {
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  moodPill: {
    backgroundColor: C.white,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 2,
    maxWidth: '92%',
  },

  supportBox: {
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#EFDCDF',
  },
  supportTitle: { fontSize: 13, fontWeight: '800', color: C.text, lineHeight: 19 },
  supportText: { fontSize: 11, color: C.muted, lineHeight: 17, marginTop: 4 },
  supportRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  supportBtn: {
    backgroundColor: C.lavender,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  supportBtnSos: { backgroundColor: SOS_RED },
  supportBtnText: { fontSize: 12, fontWeight: '800', color: C.primaryDark },

  // Akses cepat
  quickSection: { marginTop: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: C.text },
  quickRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  quickBtn: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    ...SHADOW,
  },
  quickWide: {
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    ...SHADOW,
  },
  quickIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  quickContent: { flex: 1, minWidth: 0 },
  quickTitle: { fontSize: 12, fontWeight: '800', color: C.text },
  quickDescription: { fontSize: 10, color: C.muted, marginTop: 3 },

  // Mood journey
  weekCard: {
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 18,
    marginTop: 16,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW,
  },
  weekHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weekIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: C.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekSummary: { marginTop: 18, marginBottom: 13 },
  weekNumber: { fontSize: 25, fontWeight: '800', color: C.primaryDark },
  weekNumberSmall: { fontSize: 14, fontWeight: '600', color: C.muted },
  weekSummaryText: { fontSize: 11, color: C.muted, marginTop: 2 },
  weekBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FAF9FC',
    borderRadius: 15,
    paddingVertical: 13,
    paddingHorizontal: 8,
  },
  barCol: { alignItems: 'center', gap: 7, flex: 1 },
  bar: {
    width: '65%',
    maxWidth: 34,
    height: 76,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBar: { borderWidth: 2, borderColor: C.primaryDark },
  activeBar: { borderWidth: 2, borderColor: C.primary },
  barLabel: { fontSize: 10, color: C.muted, fontWeight: '600' },
  todayLabel: { color: C.primaryDark, fontWeight: '800' },
  dayDetail: { fontSize: 12, fontWeight: '700', color: C.primaryDark, marginTop: 12 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 5 },
  legendText: { fontSize: 10, color: C.muted },

  // Statistik
  statsCard: {
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW,
  },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 17 },
  statItem: { flex: 1, alignItems: 'center', gap: 5 },
  statIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statNumber: { fontSize: 21, fontWeight: '800', color: C.text },
  statLabel: { fontSize: 10, color: C.muted, textAlign: 'center' },

  // Self care
  selfCareCard: {
    backgroundColor: C.sage,
    borderRadius: 22,
    padding: 18,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    borderWidth: 1,
    borderColor: '#DDE8D9',
  },
  selfCareIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selfCareContent: { flex: 1 },
  selfCareLabel: { fontSize: 10, letterSpacing: 0.8, fontWeight: '800', color: C.sageDark },
  selfCareTitle: { fontSize: 15, lineHeight: 21, fontWeight: '800', color: C.text, marginTop: 6 },
  selfCareDescription: { fontSize: 11, lineHeight: 18, color: C.sageDark, marginTop: 5 },
  selfCareCta: { fontSize: 11, fontWeight: '800', color: C.sageDark, marginTop: 8 },

  // Jurnal
  jurnalCard: {
    backgroundColor: C.cream,
    borderRadius: 22,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#EEE8D9',
  },
  jurnalHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  seeAll: { fontSize: 11, fontWeight: '800', color: C.primaryDark },
  jurnalItem: { backgroundColor: C.white, borderRadius: 15, padding: 14, marginTop: 11 },
  jurnalItemTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  jurnalDot: { width: 7, height: 7, borderRadius: 5, backgroundColor: C.primary },
  jurnalWhen: { fontSize: 10, fontWeight: '800', color: C.primaryDark, letterSpacing: 0.5 },
  jurnalJudul: { fontSize: 14, fontWeight: '800', color: C.text, marginTop: 7 },
  jurnalIsi: { fontSize: 11, color: C.muted, lineHeight: 18, marginTop: 4 },

  // SOS
  helpCard: {
    backgroundColor: C.rose,
    borderRadius: 22,
    padding: 15,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#EFDCDF',
  },
  helpIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpContent: { flex: 1, minWidth: 0 },
  helpTitle: { fontSize: 13, fontWeight: '800', color: C.text },
  helpText: { fontSize: 10, lineHeight: 15, color: C.muted, marginTop: 3 },
  helpNumber: { fontSize: 10, fontWeight: '700', color: SOS_RED, marginTop: 4 },
  sosBtn: {
    backgroundColor: SOS_RED,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 4px 14px rgba(227,27,35,0.45)' } as ViewStyle)
      : {
          shadowColor: SOS_RED,
          shadowOpacity: 0.45,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
          elevation: 5,
        }),
  },
  sosText: { color: C.white, fontSize: 13, fontWeight: '800' },

  footerText: { fontSize: 10, color: C.muted, textAlign: 'center', marginTop: 25, marginBottom: 10 },

  // Modal / lembar
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(56,51,75,0.45)',
    alignItems: 'center',
  },
  sheet: { backgroundColor: C.white, padding: 20, width: '100%' },
  sheetMobile: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingBottom: 32 },
  sheetWide: { maxWidth: 460, borderRadius: 26 },
  sheetTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: C.text },
  sheetClose: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetDesc: { fontSize: 13, color: C.muted, lineHeight: 20, marginBottom: 14 },
  sheetBtn: {
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 8,
  },
  sheetBtnText: { color: C.white, fontSize: 14, fontWeight: '800' },

  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#FAF9FC',
    marginBottom: 10,
  },
  notifIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  notifTitle: { fontSize: 13, fontWeight: '800', color: C.text },
  notifText: { fontSize: 11, color: C.muted, marginTop: 2 },

  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  sumLabel: { width: 118, fontSize: 13, fontWeight: '700', color: C.text },
  sumTrack: { flex: 1, height: 12, borderRadius: 8, backgroundColor: C.empty, overflow: 'hidden' },
  sumFill: { height: '100%', borderRadius: 8 },
  sumNum: { width: 20, textAlign: 'right', fontSize: 13, fontWeight: '800', color: C.primaryDark },

  breathWrap: { alignItems: 'center', paddingVertical: 8 },
  breathArea: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  breathCircle: { width: 200, height: 200, borderRadius: 100, backgroundColor: '#C9C0E3' },
  breathLabel: { fontSize: 20, fontWeight: '800', color: C.primaryDark, marginTop: 6 },
  breathHint: { fontSize: 12, color: C.muted, textAlign: 'center', marginTop: 8, lineHeight: 18 },
});