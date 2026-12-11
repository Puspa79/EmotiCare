import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { colors, radius, spacing, typography } from '@/constants/theme';
import type { Mood } from '@/constants/theme';

interface Journal {
  id: string;
  title: string;
  body: string;
  mood: Mood | null;
  created_at: string;
}

const DUMMY_JOURNALS: Journal[] = [
  {
    id: '1',
    title: 'Hari yang penuh warna',
    body: 'Aku merasa lebih tenang setelah berjalan sore dan melihat langit. Ada sesuatu yang menenangkan dari warna senja hari ini. Mungkin karena aku bisa meluangkan waktu untuk diri sendiri.',
    mood: 'tenang',
    created_at: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Hal kecil yang berarti',
    body: 'Hari ini aku bersyukur untuk obrolan hangat dan secangkir teh. Kadang kebahagiaan ada di hal-hal sederhana.',
    mood: 'stabil',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: '3',
    title: 'Pikiran yang berkecamuk',
    body: 'Banyak hal yang membuatku khawatir hari ini. Tugas menumpuk dan aku merasa kewalahan.',
    mood: 'cemas',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

const MOOD_CONFIG: Record<
  Mood,
  { label: string; emoji: string; color: string; bg: string }
> = {
  tenang: {
    label: 'Tenang',
    emoji: '☀️',
    color: colors.barTenang,
    bg: colors.moodTenang,
  },
  stabil: {
    label: 'Stabil',
    emoji: '☁️',
    color: colors.barStabil,
    bg: colors.moodStabil,
  },
  cemas: {
    label: 'Cemas',
    emoji: '🌧️',
    color: colors.barCemas,
    bg: colors.moodCemas,
  },
};

export default function JurnalScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Breakpoint berdasarkan lebar layar, bukan jenis perangkat.
  const isDesktop = width >= 900;
  const isTablet = width >= 600 && width < 900;
  const horizontalPadding = isDesktop
    ? 32
    : isTablet
      ? 28
      : spacing.xl;

  const [journals, setJournals] = useState<Journal[]>(DUMMY_JOURNALS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedJournal, setSelectedJournal] = useState<Journal | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newMood, setNewMood] = useState<Mood | null>(null);

  const handleAddJournal = () => {
    if (!newTitle.trim() || !newBody.trim()) {
      Alert.alert('Jurnal belum lengkap', 'Judul dan isi jurnal tidak boleh kosong.');
      return;
    }

    const newJournal: Journal = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      body: newBody.trim(),
      mood: newMood,
      created_at: new Date().toISOString(),
    };

    setJournals((currentJournals) => [newJournal, ...currentJournals]);
    setNewTitle('');
    setNewBody('');
    setNewMood(null);
    setShowAddModal(false);

    Alert.alert('Berhasil!', 'Jurnal berhasil disimpan.');
  };

  const handleDeleteJournal = (id: string) => {
    Alert.alert(
      'Hapus Jurnal',
      'Apakah Anda yakin ingin menghapus jurnal ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            setJournals((currentJournals) =>
              currentJournals.filter((journal) => journal.id !== id),
            );
            setSelectedJournal(null);
            Alert.alert('Terhapus', 'Jurnal telah dihapus.');
          },
        },
      ],
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'HARI INI';
    }

    if (date.toDateString() === yesterday.toDateString()) {
      return 'KEMARIN';
    }

    return date
      .toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      .toUpperCase();
  };

  const openAddModal = () => setShowAddModal(true);
  const closeAddModal = () => setShowAddModal(false);

  const modalTopPadding = isDesktop ? spacing.lg : insets.top;
  const modalBottomPadding = isDesktop ? spacing.lg : insets.bottom;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, spacing.lg) + spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.lg) + 96,
            paddingHorizontal: horizontalPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.pageContent,
            isDesktop && styles.pageContentDesktop,
          ]}
        >
          {/* Hero */}
          <View
            style={[
              styles.hero,
              isDesktop && styles.heroDesktop,
            ]}
          >
            <View
              style={[
                styles.heroTextGroup,
                isDesktop && styles.heroTextGroupDesktop,
              ]}
            >
              <Text style={styles.heroEmoji}>📖</Text>
              <Text style={styles.title}>Ruang Ceritamu</Text>
              <Text
                style={[
                  styles.subtitle,
                  isDesktop && styles.subtitleDesktop,
                ]}
              >
                Tulis, simpan, dan kenali pola perasaanmu melalui jurnal harian
              </Text>
            </View>

            <View
              style={[
                styles.stats,
                isDesktop && styles.statsDesktop,
              ]}
            >
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{journals.length}</Text>
                <Text style={styles.statLabel}>Total Cerita</Text>
              </View>
            </View>
          </View>

          {/* Daftar jurnal */}
          {journals.length === 0 ? (
            <View style={styles.emptyStateWrapper}>
              <EmptyState
                emoji="✍️"
                title="Belum ada jurnal"
                description="Mulai tulis cerita pertamamu hari ini"
                actionLabel="Tulis Jurnal"
                onAction={openAddModal}
              />
            </View>
          ) : (
            <View
              style={[
                styles.journalList,
                isDesktop && styles.journalListDesktop,
              ]}
            >
              {journals.map((journal) => (
                <View
                  key={journal.id}
                  style={[
                    styles.journalCardWrapper,
                    isDesktop && styles.journalCardWrapperDesktop,
                  ]}
                >
                  <Pressable
                    onPress={() => setSelectedJournal(journal)}
                    accessibilityRole="button"
                    accessibilityLabel={`Buka jurnal ${journal.title}`}
                    style={({ pressed }) => [
                      styles.journalPressable,
                      pressed && styles.journalPressed,
                    ]}
                  >
                    <Card style={styles.journalCard}>
                      <View style={styles.journalHeader}>
                        <View style={styles.journalDateGroup}>
                          <View style={styles.journalDot} />
                          <Text style={styles.journalDate}>
                            {formatDate(journal.created_at)}
                          </Text>
                        </View>

                        {journal.mood && (
                          <View
                            style={[
                              styles.moodBadge,
                              { backgroundColor: MOOD_CONFIG[journal.mood].bg },
                            ]}
                          >
                            <Text style={styles.moodEmoji}>
                              {MOOD_CONFIG[journal.mood].emoji}
                            </Text>
                            <Text style={styles.moodLabel}>
                              {MOOD_CONFIG[journal.mood].label}
                            </Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.journalTitle} numberOfLines={2}>
                        {journal.title}
                      </Text>
                      <Text style={styles.journalPreview} numberOfLines={3}>
                        {journal.body}
                      </Text>

                      <View style={styles.journalFooter}>
                        <Text style={styles.readMore}>
                          Baca selengkapnya
                        </Text>
                        <Ionicons
                          name="arrow-forward"
                          size={15}
                          color={colors.primary}
                        />
                      </View>
                    </Card>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <Pressable
        style={[
          styles.fab,
          {
            right: isDesktop ? Math.max((width - 1120) / 2, 32) : horizontalPadding,
            bottom: Math.max(insets.bottom, spacing.lg) + 72,
          },
        ]}
        onPress={openAddModal}
        accessibilityRole="button"
        accessibilityLabel="Tulis jurnal baru"
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>

      {/* Modal tambah jurnal */}
      <Modal
        visible={showAddModal}
        animationType={isDesktop ? 'fade' : 'slide'}
        presentationStyle={isDesktop ? 'overFullScreen' : 'pageSheet'}
        transparent={isDesktop}
        onRequestClose={closeAddModal}
      >
        <View
          style={[
            styles.modalOuter,
            isDesktop && styles.modalOuterDesktop,
          ]}
        >
          <View
            style={[
              styles.modalContainer,
              isDesktop && styles.modalContainerDesktop,
              { paddingTop: modalTopPadding },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tulis Jurnal Baru</Text>
              <Pressable
                onPress={closeAddModal}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Tutup"
              >
                <Ionicons name="close" size={28} color={colors.text} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalContent}
              contentContainerStyle={styles.modalContentInner}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.inputLabel}>Judul</Text>
              <TextInput
                style={styles.input}
                placeholder="Berikan judul untuk jurnalmu..."
                value={newTitle}
                onChangeText={setNewTitle}
                placeholderTextColor={colors.textSecondary}
                maxLength={100}
              />

              <Text style={styles.inputLabel}>Ceritakan Harimu</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Tulis ceritamu di sini..."
                value={newBody}
                onChangeText={setNewBody}
                multiline
                numberOfLines={10}
                textAlignVertical="top"
                placeholderTextColor={colors.textSecondary}
              />

              <Text style={styles.inputLabel}>Bagaimana Perasaanmu?</Text>
              <View style={styles.moodSelector}>
                {(Object.keys(MOOD_CONFIG) as Mood[]).map((mood) => (
                  <Pressable
                    key={mood}
                    style={[
                      styles.moodOption,
                      { backgroundColor: MOOD_CONFIG[mood].bg },
                      newMood === mood && styles.moodOptionSelected,
                    ]}
                    onPress={() => setNewMood(mood)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: newMood === mood }}
                  >
                    <Text style={styles.moodOptionEmoji}>
                      {MOOD_CONFIG[mood].emoji}
                    </Text>
                    <Text style={styles.moodOptionLabel}>
                      {MOOD_CONFIG[mood].label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <View
              style={[
                styles.modalFooter,
                { paddingBottom: modalBottomPadding || spacing.lg },
              ]}
            >
              <Button
                title="Simpan Jurnal"
                onPress={handleAddJournal}
                fullWidth
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal detail jurnal */}
      <Modal
        visible={selectedJournal !== null}
        animationType={isDesktop ? 'fade' : 'slide'}
        presentationStyle={isDesktop ? 'overFullScreen' : 'pageSheet'}
        transparent={isDesktop}
        onRequestClose={() => setSelectedJournal(null)}
      >
        <View
          style={[
            styles.modalOuter,
            isDesktop && styles.modalOuterDesktop,
          ]}
        >
          {selectedJournal && (
            <View
              style={[
                styles.modalContainer,
                isDesktop && styles.modalContainerDesktop,
                { paddingTop: modalTopPadding },
              ]}
            >
              <View style={styles.modalHeader}>
                <Pressable
                  onPress={() => setSelectedJournal(null)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Kembali"
                >
                  <Ionicons name="arrow-back" size={28} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteJournal(selectedJournal.id)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus jurnal"
                >
                  <Ionicons
                    name="trash-outline"
                    size={24}
                    color={colors.danger}
                  />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalContent}
                contentContainerStyle={styles.detailContentInner}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.detailDate}>
                  {formatDate(selectedJournal.created_at)}
                </Text>

                {selectedJournal.mood && (
                  <View
                    style={[
                      styles.moodBadgeLarge,
                      { backgroundColor: MOOD_CONFIG[selectedJournal.mood].bg },
                    ]}
                  >
                    <Text style={styles.moodEmojiLarge}>
                      {MOOD_CONFIG[selectedJournal.mood].emoji}
                    </Text>
                    <Text style={styles.moodLabelLarge}>
                      {MOOD_CONFIG[selectedJournal.mood].label}
                    </Text>
                  </View>
                )}

                <Text style={styles.detailTitle}>
                  {selectedJournal.title}
                </Text>
                <Text style={styles.detailBody}>
                  {selectedJournal.body}
                </Text>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  pageContent: {
    width: '100%',
    maxWidth: 1120,
    minWidth: 0,
    alignSelf: 'center',
  },
  pageContentDesktop: {
    maxWidth: 1120,
  },

  // Hero: mobile ditumpuk, desktop menjadi dua area yang seimbang.
  hero: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  heroDesktop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    marginBottom: spacing.xl,
  },
  heroTextGroup: {
    alignItems: 'center',
    width: '100%',
  },
  heroTextGroupDesktop: {
    alignItems: 'flex-start',
    flex: 1,
    maxWidth: 650,
  },
  heroEmoji: {
    fontSize: 58,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    maxWidth: 440,
  },
  subtitleDesktop: {
    textAlign: 'left',
    marginBottom: 0,
    maxWidth: 520,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 150,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsDesktop: {
    minWidth: 180,
    minHeight: 100,
    marginLeft: spacing.xl,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    ...typography.h2,
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  // List jurnal: satu kolom di mobile, dua kolom di desktop.
  journalList: {
    width: '100%',
    gap: spacing.md,
  },
  journalListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  journalCardWrapper: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    minWidth: 0,
  },
  journalCardWrapperDesktop: {
    width: '48.8%',
    marginBottom: spacing.md,
  },
  journalPressable: {
    width: '100%',
    borderRadius: radius.lg,
    alignSelf: 'stretch',
  },
  journalPressed: {
    opacity: 0.86,
  },
  journalCard: {
    width: '100%',
    marginBottom: 0,
    alignSelf: 'stretch',
  },
  journalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  journalDateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  journalDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  journalDate: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '800',
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    marginLeft: 'auto',
  },
  moodEmoji: {
    fontSize: 14,
  },
  moodLabel: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '700',
  },
  journalTitle: {
    ...typography.h4,
    color: colors.text,
    marginBottom: spacing.sm,
    flexShrink: 1,
  },
  journalPreview: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
    flexShrink: 1,
  },
  journalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  readMore: {
    ...typography.label,
    color: colors.primary,
  },
  emptyStateWrapper: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },

  // Tombol tambah tetap mudah dijangkau pada mobile dan desktop.
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 8,
  },

  // Modal mobile memenuhi layar; desktop tampil sebagai dialog terpusat.
  modalOuter: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalOuterDesktop: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: 'rgba(35, 30, 45, 0.38)',
  },
  modalContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    backgroundColor: colors.background,
  },
  modalContainerDesktop: {
    flex: 0,
    width: '100%',
    maxWidth: 720,
    maxHeight: '88%',
    minHeight: 420,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  modalContentInner: {
    paddingBottom: spacing.xl,
  },
  inputLabel: {
    ...typography.label,
    color: colors.text,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  input: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 14,
    color: colors.text,
  },
  textArea: {
    minHeight: 200,
    paddingTop: spacing.md,
  },
  moodSelector: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  moodOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  moodOptionSelected: {
    borderColor: colors.primary,
  },
  moodOptionEmoji: {
    fontSize: 30,
    marginBottom: spacing.xs,
  },
  moodOptionLabel: {
    ...typography.label,
    color: colors.text,
  },
  modalFooter: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  // Detail jurnal
  detailContentInner: {
    paddingBottom: spacing.xxxl,
  },
  detailDate: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  moodBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    marginBottom: spacing.xl,
    alignSelf: 'flex-start',
  },
  moodEmojiLarge: {
    fontSize: 24,
  },
  moodLabelLarge: {
    ...typography.h4,
    color: colors.text,
  },
  detailTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  detailBody: {
    ...typography.bodyLarge,
    color: colors.text,
    lineHeight: 28,
  },
});
