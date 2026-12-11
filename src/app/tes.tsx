import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ==========================================
// DATA TES
// Instrumen: PHQ-9 (suasana hati) dan GAD-7 (kecemasan).
// Keduanya alat skrining yang umum dipakai. Hasilnya BUKAN diagnosis.
// Terjemahan di bawah adalah terjemahan kerja: sebelum dipakai resmi,
// bandingkan dengan versi Bahasa Indonesia yang tervalidasi.
// ==========================================

const C = {
  background: '#FBF8F1',
  white: '#FFFFFF',
  lavender: '#F0EBF7',
  primary: '#8F80BC',
  primaryDark: '#625480',
  sage: '#E9F0E6',
  sageDark: '#607A62',
  rose: '#F5E5E7',
  text: '#38334B',
  muted: '#898694',
  border: '#EEEAF0',
  empty: '#EAE7ED',
  sos: '#E31B23',
};

type TesKey = 'phq9' | 'gad7';

const OPSI = [
  { label: 'Tidak pernah', v: 0 },
  { label: 'Beberapa hari', v: 1 },
  { label: 'Lebih dari separuh hari', v: 2 },
  { label: 'Hampir setiap hari', v: 3 },
];

const TES: Record<
  TesKey,
  {
    nama: string;
    judul: string;
    deskripsi: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    items: string[];
    kategori: { maks: number; label: string; warna: string; saran: string }[];
  }
> = {
  phq9: {
    nama: 'PHQ-9',
    judul: 'Suasana Hati',
    deskripsi: '9 pertanyaan tentang suasana hati dan energimu.',
    icon: 'partly-sunny-outline',
    items: [
      'Kurang berminat atau kurang senang dalam melakukan sesuatu',
      'Merasa murung, sedih, atau putus asa',
      'Sulit tidur, sering terbangun, atau tidur berlebihan',
      'Merasa lelah atau kurang bertenaga',
      'Nafsu makan berkurang atau makan berlebihan',
      'Merasa buruk tentang diri sendiri, merasa gagal, atau merasa telah mengecewakan diri sendiri dan keluarga',
      'Sulit berkonsentrasi, misalnya saat membaca atau menonton televisi',
      'Bergerak atau berbicara begitu lambat sampai orang lain menyadarinya; atau sebaliknya, sangat gelisah sehingga bergerak jauh lebih banyak dari biasanya',
      'Muncul pikiran bahwa lebih baik kamu tidak ada, atau pikiran untuk menyakiti diri sendiri',
    ],
    kategori: [
      { maks: 4, label: 'Minimal', warna: '#A9BDAA', saran: 'Gejalamu tergolong minimal. Teruskan kebiasaan baik dan tetap catat mood-mu.' },
      { maks: 9, label: 'Ringan', warna: '#E7C98B', saran: 'Ada beberapa gejala ringan. Jaga pola tidur, bergerak ringan, dan bercerita pada orang tepercaya. Ulangi tes dalam beberapa minggu.' },
      { maks: 14, label: 'Sedang', warna: '#FFA726', saran: 'Gejalamu cukup terasa. Sebaiknya berbicara dengan psikolog, dokter, atau layanan konseling kampus.' },
      { maks: 19, label: 'Cukup berat', warna: '#E0603A', saran: 'Gejalamu cukup berat. Kami menyarankan segera berkonsultasi dengan psikolog atau dokter.' },
      { maks: 27, label: 'Berat', warna: '#B3262E', saran: 'Gejalamu berat. Mohon segera hubungi psikolog, psikiater, atau dokter, dan jangan menghadapinya sendirian.' },
    ],
  },
  gad7: {
    nama: 'GAD-7',
    judul: 'Kecemasan',
    deskripsi: '7 pertanyaan tentang rasa cemas dan khawatir.',
    icon: 'thunderstorm-outline',
    items: [
      'Merasa gugup, cemas, atau tegang',
      'Tidak mampu menghentikan atau mengendalikan rasa khawatir',
      'Terlalu mengkhawatirkan berbagai hal',
      'Sulit untuk santai',
      'Sangat gelisah sehingga sulit duduk diam',
      'Mudah kesal atau mudah marah',
      'Merasa takut seolah-olah sesuatu yang buruk akan terjadi',
    ],
    kategori: [
      { maks: 4, label: 'Minimal', warna: '#A9BDAA', saran: 'Tingkat kecemasanmu tergolong minimal. Tetap jaga rutinitas yang membuatmu tenang.' },
      { maks: 9, label: 'Ringan', warna: '#E7C98B', saran: 'Ada kecemasan ringan. Coba latihan napas, atur waktu istirahat, dan ulangi tes dalam beberapa minggu.' },
      { maks: 14, label: 'Sedang', warna: '#FFA726', saran: 'Kecemasanmu cukup terasa. Sebaiknya berbicara dengan psikolog, dokter, atau layanan konseling kampus.' },
      { maks: 21, label: 'Berat', warna: '#B3262E', saran: 'Kecemasanmu tergolong berat. Mohon segera berkonsultasi dengan psikolog, psikiater, atau dokter.' },
    ],
  },
};

const STEM = 'Dalam 2 minggu terakhir, seberapa sering kamu terganggu oleh masalah berikut?';

// ==========================================
// LAYAR
// ==========================================

export default function TesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [tes, setTes] = useState<TesKey | null>(null);
  const [idx, setIdx] = useState(0);
  const [jawaban, setJawaban] = useState<number[]>([]);
  const [selesai, setSelesai] = useState(false);

  const kembali = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const mulai = (k: TesKey) => {
    setTes(k);
    setIdx(0);
    setJawaban([]);
    setSelesai(false);
  };

  const ulang = () => {
    setTes(null);
    setIdx(0);
    setJawaban([]);
    setSelesai(false);
  };

  const jawab = (v: number) => {
    if (!tes) return;
    const next = [...jawaban.slice(0, idx), v];
    setJawaban(next);
    if (idx + 1 >= TES[tes].items.length) {
      setSelesai(true);
    } else {
      setIdx(idx + 1);
    }
  };

  const mundur = () => {
    if (idx > 0) setIdx(idx - 1);
    else ulang();
  };

  const data = tes ? TES[tes] : null;
  const total = jawaban.reduce((a, b) => a + b, 0);
  const hasil = data ? data.kategori.find((k) => total <= k.maks) ?? data.kategori[data.kategori.length - 1] : null;
  const maksSkor = data ? data.items.length * 3 : 0;

  // Pertanyaan 9 PHQ-9 (pikiran menyakiti diri) selalu diperlakukan serius,
  // berapa pun skor totalnya.
  const perluDukunganSegera = tes === 'phq9' && (jawaban[8] ?? 0) >= 1;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.top, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Pressable
          onPress={tes && !selesai ? mundur : kembali}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="chevron-back" size={22} color={C.primaryDark} />
        </Pressable>
        <Text style={styles.topTitle}>Tes Kesehatan Mental</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.wrap}>
          {/* ===== PILIH TES ===== */}
          {!tes && (
            <>
              <Text style={styles.heading}>Cek kondisimu</Text>
              <Text style={styles.lead}>
                Dua tes singkat yang umum dipakai untuk melihat gambaran suasana hati dan kecemasan
                selama 2 minggu terakhir. Jawab apa adanya, tidak ada jawaban benar atau salah.
              </Text>

              {(Object.keys(TES) as TesKey[]).map((k) => (
                <Pressable
                  key={k}
                  onPress={() => mulai(k)}
                  style={({ pressed }) => [styles.pilihCard, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <View style={styles.pilihIcon}>
                    <Ionicons name={TES[k].icon} size={26} color={C.primaryDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pilihNama}>
                      {TES[k].judul} <Text style={styles.pilihKode}>({TES[k].nama})</Text>
                    </Text>
                    <Text style={styles.pilihDesc}>{TES[k].deskripsi}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={C.muted} />
                </Pressable>
              ))}

              <View style={styles.noteBox}>
                <Ionicons name="shield-checkmark-outline" size={18} color={C.sageDark} />
                <Text style={styles.noteText}>
                  Ini alat skrining mandiri, bukan diagnosis. Jawabanmu hanya diproses di perangkatmu
                  dan tidak disimpan.
                </Text>
              </View>
            </>
          )}

          {/* ===== PERTANYAAN ===== */}
          {tes && data && !selesai && (
            <>
              <Text style={styles.kode}>
                {data.nama} · {data.judul}
              </Text>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${((idx + 1) / data.items.length) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                Pertanyaan {idx + 1} dari {data.items.length}
              </Text>

              <Text style={styles.stem}>{STEM}</Text>
              <View style={styles.qCard}>
                <Text style={styles.qText}>{data.items[idx]}</Text>
              </View>

              {OPSI.map((o) => {
                const dipilih = jawaban[idx] === o.v;
                return (
                  <Pressable
                    key={o.v}
                    onPress={() => jawab(o.v)}
                    style={({ pressed }) => [
                      styles.opsi,
                      dipilih && styles.opsiAktif,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.opsiText, dipilih && styles.opsiTextAktif]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </>
          )}

          {/* ===== HASIL ===== */}
          {tes && data && selesai && hasil && (
            <>
              <Text style={styles.kode}>
                Hasil {data.nama} · {data.judul}
              </Text>

              <View style={styles.hasilCard}>
                <Text style={styles.skor}>
                  {total}
                  <Text style={styles.skorMaks}> / {maksSkor}</Text>
                </Text>
                <View style={[styles.badge, { backgroundColor: hasil.warna }]}>
                  <Text style={styles.badgeText}>{hasil.label}</Text>
                </View>
                <View style={styles.skorTrack}>
                  <View
                    style={[
                      styles.skorFill,
                      { width: `${(total / maksSkor) * 100}%`, backgroundColor: hasil.warna },
                    ]}
                  />
                </View>
                <Text style={styles.saran}>{hasil.saran}</Text>
              </View>

              {perluDukunganSegera && (
                <View style={styles.krisisBox}>
                  <Text style={styles.krisisTitle}>Kamu tidak sendirian.</Text>
                  <Text style={styles.krisisText}>
                    Kamu menjawab bahwa ada pikiran untuk menyakiti diri sendiri atau merasa lebih
                    baik tidak ada. Terima kasih sudah jujur. Perasaan itu penting untuk dibicarakan
                    sekarang dengan orang yang kamu percaya, atau dengan tenaga profesional. Jika kamu
                    merasa dalam bahaya, segera hubungi layanan darurat 119.
                  </Text>
                  <View style={styles.krisisRow}>
                    <Pressable
                      onPress={() => router.push('/sos')}
                      style={({ pressed }) => [styles.krisisBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.krisisBtnText}>Buka halaman SOS</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => Linking.openURL('tel:119').catch(() => {})}
                      style={({ pressed }) => [styles.krisisBtn, styles.krisisBtnAlt, pressed && styles.pressed]}
                    >
                      <Text style={[styles.krisisBtnText, { color: C.sos }]}>Telepon 119</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              <View style={styles.noteBox}>
                <Ionicons name="information-circle-outline" size={18} color={C.sageDark} />
                <Text style={styles.noteText}>
                  Hasil ini hanya gambaran awal, bukan diagnosis. Hanya psikolog, psikiater, atau
                  dokter yang dapat menilai kondisimu secara menyeluruh.
                </Text>
              </View>

              <Pressable
                onPress={() => mulai(tes === 'phq9' ? 'gad7' : 'phq9')}
                style={({ pressed }) => [styles.btnUtama, pressed && styles.pressed]}
              >
                <Text style={styles.btnUtamaText}>
                  Lanjut tes {tes === 'phq9' ? 'Kecemasan (GAD-7)' : 'Suasana Hati (PHQ-9)'}
                </Text>
              </Pressable>

              <Pressable
                onPress={ulang}
                style={({ pressed }) => [styles.btnSekunder, pressed && styles.pressed]}
              >
                <Text style={styles.btnSekunderText}>Kembali ke daftar tes</Text>
              </Pressable>

              <Pressable
                onPress={kembali}
                style={({ pressed }) => [styles.btnSekunder, pressed && styles.pressed]}
              >
                <Text style={styles.btnSekunderText}>Selesai</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  pressed: { opacity: 0.75, transform: [{ scale: 0.985 }] },

  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 16, fontWeight: '800', color: C.text },

  scroll: { paddingHorizontal: 20, paddingTop: 6 },
  wrap: { width: '100%', maxWidth: 560, alignSelf: 'center' },

  heading: { fontSize: 24, fontWeight: '800', color: C.text, marginTop: 8 },
  lead: { fontSize: 13, color: C.muted, lineHeight: 20, marginTop: 6, marginBottom: 18 },

  pilihCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 12,
  },
  pilihIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: C.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilihNama: { fontSize: 15, fontWeight: '800', color: C.text },
  pilihKode: { fontSize: 12, fontWeight: '600', color: C.muted },
  pilihDesc: { fontSize: 12, color: C.muted, marginTop: 3, lineHeight: 17 },

  noteBox: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: C.sage,
    borderRadius: 14,
    padding: 13,
    marginTop: 8,
    marginBottom: 6,
  },
  noteText: { flex: 1, fontSize: 11, lineHeight: 17, color: C.sageDark },

  kode: { fontSize: 12, fontWeight: '800', color: C.primary, marginTop: 8, letterSpacing: 0.4 },
  progressTrack: {
    height: 8,
    borderRadius: 6,
    backgroundColor: C.empty,
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFill: { height: '100%', borderRadius: 6, backgroundColor: C.primary },
  progressText: { fontSize: 11, color: C.muted, marginTop: 6 },
  stem: { fontSize: 12, color: C.muted, lineHeight: 18, marginTop: 20 },
  qCard: {
    backgroundColor: C.lavender,
    borderRadius: 18,
    padding: 18,
    marginTop: 10,
    marginBottom: 16,
  },
  qText: { fontSize: 17, lineHeight: 25, fontWeight: '800', color: C.text },
  opsi: {
    backgroundColor: C.white,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  opsiAktif: { borderColor: C.primaryDark, backgroundColor: C.lavender },
  opsiText: { fontSize: 14, fontWeight: '700', color: C.text },
  opsiTextAktif: { color: C.primaryDark },

  hasilCard: {
    backgroundColor: C.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 20,
    marginTop: 12,
    alignItems: 'center',
  },
  skor: { fontSize: 44, fontWeight: '800', color: C.primaryDark },
  skorMaks: { fontSize: 18, fontWeight: '600', color: C.muted },
  badge: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6, marginTop: 6 },
  badgeText: { fontSize: 13, fontWeight: '800', color: C.white },
  skorTrack: {
    width: '100%',
    height: 10,
    borderRadius: 6,
    backgroundColor: C.empty,
    overflow: 'hidden',
    marginTop: 16,
  },
  skorFill: { height: '100%', borderRadius: 6 },
  saran: { fontSize: 13, lineHeight: 20, color: C.text, textAlign: 'center', marginTop: 16 },

  krisisBox: {
    backgroundColor: C.rose,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: C.sos,
    padding: 16,
    marginTop: 14,
  },
  krisisTitle: { fontSize: 15, fontWeight: '800', color: C.text },
  krisisText: { fontSize: 12, lineHeight: 19, color: C.text, marginTop: 6 },
  krisisRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  krisisBtn: {
    backgroundColor: C.sos,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  krisisBtnAlt: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.sos },
  krisisBtnText: { color: C.white, fontSize: 13, fontWeight: '800' },

  btnUtama: {
    backgroundColor: C.primaryDark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  btnUtamaText: { color: C.white, fontSize: 14, fontWeight: '800' },
  btnSekunder: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: C.white,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 10,
  },
  btnSekunderText: { color: C.primaryDark, fontSize: 14, fontWeight: '700' },
});