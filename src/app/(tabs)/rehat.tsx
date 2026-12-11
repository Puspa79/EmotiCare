import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const C = {
  bg: "#FBF8F1",
  white: "#FFFFFF",
  text: "#38334B",
  muted: "#898694",
  border: "#EEEAF0",
  primary: "#8F80BC",
  primaryDark: "#625480",
  primaryLight: "#F0EBF7",
  sage: "#A9BDAA",
  sageDark: "#556B57",
  sageLight: "#E7F0E5",
  rose: "#D8757B",
  roseLight: "#FCECEE",
  creamLight: "#FDF5E6",
  amber: "#C48A3F",
};

type ActiveModal = "breathing" | "audio" | "meditation" | null;

interface BreathingPattern {
  id: string;
  name: string;
  tag: string;
  inhale: number;
  hold: number;
  exhale: number;
  cycles: number;
  desc: string;
}

const BREATHING_PATTERNS: BreathingPattern[] = [
  {
    id: "478",
    name: "Teknik 4-7-8",
    tag: "Redakan Cemas",
    inhale: 4,
    hold: 7,
    exhale: 8,
    cycles: 4,
    desc: "Menenangkan sistem saraf dan membantu meredakan detak jantung cepat.",
  },
  {
    id: "box",
    name: "Box Breathing 4-4-4",
    tag: "Fokus & Stabil",
    inhale: 4,
    hold: 4,
    exhale: 4,
    cycles: 4,
    desc: "Mengembalikan fokus dan keseimbangan emosi saat pikiran terasa penuh.",
  },
  {
    id: "quick",
    name: "Napas Dalam 4-2-6",
    tag: "Rileks Cepat",
    inhale: 4,
    hold: 2,
    exhale: 6,
    cycles: 5,
    desc: "Hembusan lebih panjang membantu tubuh melepaskan ketegangan seketika.",
  },
];

interface SoundTrack {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  freq: number;
  type: "rain" | "ocean" | "forest" | "tone";
}

const SOUND_TRACKS: SoundTrack[] = [
  {
    id: "rain",
    title: "Hujan Lembut",
    subtitle: "Rintik hujan menenangkan di jendela",
    emoji: "🌧️",
    freq: 180,
    type: "rain",
  },
  {
    id: "ocean",
    title: "Ombak Pantai",
    subtitle: "Deburan ombak pelan yang berirama",
    emoji: "🌊",
    freq: 120,
    type: "ocean",
  },
  {
    id: "forest",
    title: "Angin Hutan",
    subtitle: "Suasana teduh pepohonan di pagi hari",
    emoji: "🍃",
    freq: 240,
    type: "forest",
  },
  {
    id: "tone",
    title: "Nada Tenang 432Hz",
    subtitle: "Frekuensi harmonis untuk relaksasi dalam",
    emoji: "🔔",
    freq: 432,
    type: "tone",
  },
];

interface MeditationSession {
  id: string;
  title: string;
  durationLabel: string;
  emoji: string;
  steps: { title: string; guide: string; seconds: number }[];
}

const MEDITATION_SESSIONS: MeditationSession[] = [
  {
    id: "grounding",
    title: "Grounding 5-4-3-2-1",
    durationLabel: "2 Menit • Atasi Panik",
    emoji: "🧭",
    steps: [
      {
        title: "Duduk Nyaman & Sadari Napas",
        guide:
          "Sandarkan punggungmu dengan nyaman. Tarik napas perlahan lewat hidung, lalu hembuskan lewat mulut.",
        seconds: 20,
      },
      {
        title: "5 Hal yang Bisa Kamu Lihat",
        guide:
          "Amati sekelilingmu. Sebutkan dalam hati 5 benda yang terlihat di dekatmu saat ini.",
        seconds: 25,
      },
      {
        title: "4 Hal yang Bisa Kamu Sentuh",
        guide:
          "Rasakan tekstur pakaianmu, permukaan kursi, atau hangatnya telapak tanganmu sendiri.",
        seconds: 25,
      },
      {
        title: "3 Suara & 2 Aroma",
        guide:
          "Dengarkan 3 suara lembut di kejauhan, lalu sadari 2 aroma di udara sekitarmu.",
        seconds: 25,
      },
      {
        title: "1 Hal Baik Tentang Dirimu",
        guide:
          "Tarik napas hangat dan ucapkan terima kasih pada dirimu karena sudah bertahan sejauh ini.",
        seconds: 25,
      },
    ],
  },
  {
    id: "bodyscan",
    title: "Body Scan Relaksasi",
    durationLabel: "2 Menit • Lepas Tegang",
    emoji: "✨",
    steps: [
      {
        title: "Kendurkan Area Wajah & Rahang",
        guide:
          "Pejamkan mata perlahan. Lemaskan dahi, kelopak mata, dan biarkan rahangmu rileks tanpa mengatup keras.",
        seconds: 30,
      },
      {
        title: "Turunkan Bahu yang Tegang",
        guide:
          "Tarik bahu sedikit ke atas saat menarik napas, lalu jatuhkan perlahan saat menghembuskan napas.",
        seconds: 30,
      },
      {
        title: "Ringankan Tangan & Dada",
        guide:
          "Biarkan kedua tangan beristirahat di pangkuan. Rasakan dadamu naik turun dengan tenang.",
        seconds: 30,
      },
      {
        title: "Tenangkan Seluruh Tubuh",
        guide:
          "Bayangkan rasa hangat mengalir dari kepala hingga ujung kaki, membawa pergi rasa lelah hari ini.",
        seconds: 30,
      },
    ],
  },
  {
    id: "compassion",
    title: "Berdamai dengan Perasaan",
    durationLabel: "90 Detik • Self-Compassion",
    emoji: "🤍",
    steps: [
      {
        title: "Akui Perasaan Saat Ini",
        guide:
          "Letakkan satu tangan di dada. Apa pun yang kamu rasakan hari ini—lelah, cemas, atau sedih—itu valid.",
        seconds: 30,
      },
      {
        title: "Kamu Tidak Sendirian",
        guide:
          "Banyak orang juga sedang belajar melewati hari yang berat. Tidak apa-apa untuk beristirahat sejenak.",
        seconds: 30,
      },
      {
        title: "Kalimat Penenang Hati",
        guide:
          'Ucapkan dalam hati: "Semoga aku diberi ketenangan, kesabaran, dan kelembutan terhadap diriku sendiri."',
        seconds: 30,
      },
    ],
  },
];

export default function RehatScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Breakpoint: mobile < 768, tablet 768–1023, desktop >= 1024.
  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [completedSessions, setCompletedSessions] = useState(0);

  // BREATHING
  const [selectedPattern, setSelectedPattern] = useState<BreathingPattern>(
    BREATHING_PATTERNS[0],
  );
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathPhase, setBreathPhase] = useState<
    "idle" | "inhale" | "hold" | "exhale" | "done"
  >("idle");
  const [phaseSeconds, setPhaseSeconds] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(1);
  const circleScale = useRef(new Animated.Value(0.72)).current;

  // AUDIO
  const [selectedTrack, setSelectedTrack] = useState<SoundTrack>(
    SOUND_TRACKS[0],
  );
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState<number>(10);
  const [audioRemainingSec, setAudioRemainingSec] = useState<number>(10 * 60);
  const audioCtxRef = useRef<any>(null);
  const audioNodeRef = useRef<any>(null);
  const waveAnim = useRef(new Animated.Value(0.4)).current;

  // MEDITATION
  const [selectedMeditation, setSelectedMeditation] =
    useState<MeditationSession>(MEDITATION_SESSIONS[0]);
  const [meditationStepIdx, setMeditationStepIdx] = useState(0);
  const [meditationRunning, setMeditationRunning] = useState(false);
  const [meditationSecLeft, setMeditationSecLeft] = useState(
    MEDITATION_SESSIONS[0].steps[0].seconds,
  );
  const [meditationDone, setMeditationDone] = useState(false);

  const animateCircle = (toValue: number, durationSec: number) => {
    Animated.timing(circleScale, {
      toValue,
      duration: durationSec * 1000,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const startBreathing = (pattern = selectedPattern) => {
    setCurrentCycle(1);
    setBreathPhase("inhale");
    setPhaseSeconds(pattern.inhale);
    setBreathRunning(true);
    animateCircle(1.12, pattern.inhale);
    if (Platform.OS !== "web") Vibration.vibrate(40);
  };

  const stopBreathing = () => {
    setBreathRunning(false);
    setBreathPhase("idle");
    setPhaseSeconds(0);
    setCurrentCycle(1);
    circleScale.stopAnimation();
    circleScale.setValue(0.72);
  };

  useEffect(() => {
    if (!breathRunning) return;

    if (phaseSeconds > 0) {
      const timer = setTimeout(() => {
        setPhaseSeconds((seconds) => Math.max(0, seconds - 1));
      }, 1000);
      return () => clearTimeout(timer);
    }

    if (breathPhase === "inhale") {
      if (selectedPattern.hold > 0) {
        setBreathPhase("hold");
        setPhaseSeconds(selectedPattern.hold);
      } else {
        setBreathPhase("exhale");
        setPhaseSeconds(selectedPattern.exhale);
        animateCircle(0.72, selectedPattern.exhale);
      }
      if (Platform.OS !== "web") Vibration.vibrate(30);
      return;
    }

    if (breathPhase === "hold") {
      setBreathPhase("exhale");
      setPhaseSeconds(selectedPattern.exhale);
      animateCircle(0.72, selectedPattern.exhale);
      if (Platform.OS !== "web") Vibration.vibrate(30);
      return;
    }

    if (breathPhase === "exhale") {
      if (currentCycle < selectedPattern.cycles) {
        setCurrentCycle((cycle) => cycle + 1);
        setBreathPhase("inhale");
        setPhaseSeconds(selectedPattern.inhale);
        animateCircle(1.12, selectedPattern.inhale);
        if (Platform.OS !== "web") Vibration.vibrate(40);
      } else {
        setBreathRunning(false);
        setBreathPhase("done");
        setPhaseSeconds(0);
        setCompletedSessions((sessions) => sessions + 1);
        circleScale.stopAnimation();
        circleScale.setValue(0.72);
        if (Platform.OS !== "web") Vibration.vibrate([0, 60, 80, 60]);
      }
    }
  }, [
    breathRunning,
    breathPhase,
    phaseSeconds,
    currentCycle,
    selectedPattern,
    circleScale,
  ]);

  // WEB AUDIO
  const stopWebAudio = () => {
    if (audioNodeRef.current) {
      try {
        audioNodeRef.current.stop?.();
      } catch {}
      try {
        audioNodeRef.current.disconnect?.();
      } catch {}
      audioNodeRef.current = null;
    }

    if (audioCtxRef.current) {
      try {
        const context = audioCtxRef.current;
        audioCtxRef.current = null;
        if (context.state !== "closed") void context.close?.();
      } catch {}
    }
  };

  const startWebAudio = (track: SoundTrack) => {
    stopWebAudio();
    if (Platform.OS !== "web") return;

    try {
      const AudioCtx =
        (globalThis as any).AudioContext ||
        (globalThis as any).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      if (ctx.state === "suspended") void ctx.resume?.();
      const gainNode = ctx.createGain();
      gainNode.gain.value = 0.06;
      gainNode.connect(ctx.destination);

      if (track.type === "tone") {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = track.freq;
        osc.connect(gainNode);
        osc.start();
        audioNodeRef.current = osc;
      } else {
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 2.5;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = track.freq * 2.2;

        whiteNoise.connect(filter);
        filter.connect(gainNode);
        whiteNoise.start(0);
        audioNodeRef.current = whiteNoise;
      }

      audioCtxRef.current = ctx;
    } catch {
      // Tetap sediakan timer dan tampilan jika audio browser tidak tersedia.
    }
  };

  const toggleAudioPlay = (track = selectedTrack) => {
    if (isPlayingAudio) {
      setIsPlayingAudio(false);
      stopWebAudio();
    } else {
      if (audioRemainingSec <= 0) setAudioRemainingSec(sleepMinutes * 60);
      setIsPlayingAudio(true);
      startWebAudio(track);
      if (Platform.OS !== "web") Vibration.vibrate(25);
    }
  };

  const handleSelectTrack = (track: SoundTrack) => {
    setSelectedTrack(track);
    if (isPlayingAudio) startWebAudio(track);
  };

  useEffect(() => {
    if (!isPlayingAudio) {
      waveAnim.setValue(0.4);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0.45,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isPlayingAudio, waveAnim]);

  useEffect(() => {
    if (!isPlayingAudio) return;

    if (audioRemainingSec <= 0) {
      setIsPlayingAudio(false);
      stopWebAudio();
      setAudioRemainingSec(sleepMinutes * 60);
      setCompletedSessions((sessions) => sessions + 1);
      return;
    }

    const timer = setTimeout(() => {
      setAudioRemainingSec((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [isPlayingAudio, audioRemainingSec, sleepMinutes]);

  // MEDITATION
  const selectMeditationSession = (session: MeditationSession) => {
    setSelectedMeditation(session);
    setMeditationStepIdx(0);
    setMeditationSecLeft(session.steps[0].seconds);
    setMeditationRunning(false);
    setMeditationDone(false);
  };

  useEffect(() => {
    if (!meditationRunning) return;

    if (meditationSecLeft > 0) {
      const timer = setTimeout(() => {
        setMeditationSecLeft((seconds) => Math.max(0, seconds - 1));
      }, 1000);
      return () => clearTimeout(timer);
    }

    const nextIdx = meditationStepIdx + 1;
    if (nextIdx < selectedMeditation.steps.length) {
      setMeditationStepIdx(nextIdx);
      setMeditationSecLeft(selectedMeditation.steps[nextIdx].seconds);
      if (Platform.OS !== "web") Vibration.vibrate(30);
    } else {
      setMeditationRunning(false);
      setMeditationDone(true);
      setMeditationSecLeft(0);
      setCompletedSessions((sessions) => sessions + 1);
      if (Platform.OS !== "web") Vibration.vibrate([0, 60, 80, 60]);
    }
  }, [
    meditationRunning,
    meditationSecLeft,
    meditationStepIdx,
    selectedMeditation,
  ]);

  useEffect(() => {
    return () => stopWebAudio();
  }, []);

  const closeModal = () => {
    stopBreathing();
    setIsPlayingAudio(false);
    stopWebAudio();
    setMeditationRunning(false);
    setActiveModal(null);
  };

  const formatTime = (totalSec: number) => {
    const safeSeconds = Math.max(0, totalSec);
    const m = Math.floor(safeSeconds / 60);
    const s = safeSeconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (!fontsLoaded) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  const currentMedStep = selectedMeditation.steps[meditationStepIdx];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 20) + (isDesktop ? 28 : 16),
            paddingBottom: Math.max(insets.bottom, 20) + 90,
            paddingHorizontal: isDesktop ? 36 : isTablet ? 28 : 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.innerWrapper,
            isDesktop && styles.innerWrapperDesktop,
            isTablet && styles.innerWrapperTablet,
          ]}
        >
          {/* HEADER */}
          <View style={[styles.header, isDesktop && styles.headerDesktop]}>
            <View style={styles.headerIconBadge}>
              <Text style={styles.headerIconEmoji}>🌿</Text>
            </View>
            <Text style={[styles.title, isDesktop && styles.titleDesktop]}>
              Ruang Rehatmu
            </Text>
            <Text style={styles.subtitle}>
              Berhenti sejenak, tarik napas perlahan, dan pulihkan ketenanganmu
            </Text>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>3</Text>
                <Text style={styles.statLabel}>Teknik Relaksasi</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{completedSessions}</Text>
                <Text style={styles.statLabel}>Sesi Selesai</Text>
              </View>
            </View>
          </View>

          {/* HERO */}
          <View style={[styles.heroCard, isDesktop && styles.heroCardDesktop]}>
            <View
              style={[
                styles.heroContent,
                isDesktop && styles.heroContentDesktop,
              ]}
            >
              <View style={styles.heroBadge}>
                <Ionicons
                  name="sparkles-outline"
                  size={13}
                  color={C.sageDark}
                />
                <Text style={styles.heroBadgeText}>JEDA SEJENAK</Text>
              </View>
              <Text
                style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop]}
              >
                Ruang untuk Beristirahat
              </Text>
              <Text
                style={[
                  styles.heroDescription,
                  isDesktop && styles.heroDescriptionDesktop,
                ]}
              >
                Luangkan 1–2 menit untuk menenangkan pikiran dan meredakan
                ketegangan tubuhmu.
              </Text>
              <Pressable
                onPress={() => {
                  setActiveModal("breathing");
                  startBreathing(selectedPattern);
                }}
                style={({ pressed }) => [
                  styles.heroButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Ionicons name="play" size={16} color={C.white} />
                <Text style={styles.heroButtonText}>Mulai Napas Tenang</Text>
              </Pressable>
            </View>
            {isDesktop && (
              <View style={styles.heroDecoration}>
                <Text style={styles.heroDecorationEmoji}>🌿</Text>
                <Text style={styles.heroDecorationText}>
                  Berikan ruang untuk dirimu bernapas.
                </Text>
              </View>
            )}
          </View>

          {/* FEATURES */}
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Pilih Aktivitas Rehat</Text>
              <Text style={styles.sectionHint}>Ketuk kartu untuk mulai</Text>
            </View>
          </View>

          <View
            style={[
              styles.featureGrid,
              isTablet && styles.featureGridTablet,
              isDesktop && styles.featureGridDesktop,
            ]}
          >
            <Pressable
              onPress={() => setActiveModal("breathing")}
              style={({ pressed }) => [
                styles.featureCard,
                isTablet && styles.featureCardTablet,
                isDesktop && styles.featureCardDesktop,
                { backgroundColor: C.primaryLight, borderColor: "#E1D8F2" },
                pressed && styles.cardPressed,
              ]}
            >
              <View
                style={[
                  styles.featureHeader,
                  isDesktop && styles.featureHeaderDesktop,
                ]}
              >
                <View style={styles.featureEmojiBox}>
                  <Text style={styles.featureEmoji}>🧘‍♀️</Text>
                </View>
                <View style={styles.featureContent}>
                  <View style={styles.featureTitleRow}>
                    <Text style={styles.featureTitle}>Latihan Pernapasan</Text>
                    <View
                      style={[styles.pillTag, { backgroundColor: "#E3DAF4" }]}
                    >
                      <Text
                        style={[styles.pillTagText, { color: C.primaryDark }]}
                      >
                        Interaktif
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.featureDescription}>
                    Teknik pernapasan terpandu 4-7-8 & Box Breathing untuk
                    menenangkan pikiran
                  </Text>
                </View>
                {!isDesktop && (
                  <View style={styles.actionCircle}>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={C.primaryDark}
                    />
                  </View>
                )}
              </View>
              {isDesktop && (
                <Text style={styles.desktopCardAction}>
                  Mulai aktivitas{" "}
                  <Ionicons
                    name="arrow-forward"
                    size={13}
                    color={C.primaryDark}
                  />
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => setActiveModal("audio")}
              style={({ pressed }) => [
                styles.featureCard,
                isTablet && styles.featureCardTablet,
                isDesktop && styles.featureCardDesktop,
                { backgroundColor: C.roseLight, borderColor: "#F6D8DC" },
                pressed && styles.cardPressed,
              ]}
            >
              <View
                style={[
                  styles.featureHeader,
                  isDesktop && styles.featureHeaderDesktop,
                ]}
              >
                <View style={styles.featureEmojiBox}>
                  <Text style={styles.featureEmoji}>🎵</Text>
                </View>
                <View style={styles.featureContent}>
                  <View style={styles.featureTitleRow}>
                    <Text style={styles.featureTitle}>Audio Relaksasi</Text>
                    <View
                      style={[styles.pillTag, { backgroundColor: "#F9DCE0" }]}
                    >
                      <Text style={[styles.pillTagText, { color: "#A34E54" }]}>
                        4 Suara
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.featureDescription}>
                    Suara hujan, ombak pantai, angin hutan, dan nada tenang
                    432Hz
                  </Text>
                </View>
                {!isDesktop && (
                  <View style={styles.actionCircle}>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#A34E54"
                    />
                  </View>
                )}
              </View>
              {isDesktop && (
                <Text style={styles.desktopCardAction}>
                  Mulai aktivitas{" "}
                  <Ionicons name="arrow-forward" size={13} color="#A34E54" />
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => setActiveModal("meditation")}
              style={({ pressed }) => [
                styles.featureCard,
                isTablet && styles.featureCardTablet,
                isDesktop && styles.featureCardDesktop,
                { backgroundColor: C.creamLight, borderColor: "#F3E5C8" },
                pressed && styles.cardPressed,
              ]}
            >
              <View
                style={[
                  styles.featureHeader,
                  isDesktop && styles.featureHeaderDesktop,
                ]}
              >
                <View style={styles.featureEmojiBox}>
                  <Text style={styles.featureEmoji}>💭</Text>
                </View>
                <View style={styles.featureContent}>
                  <View style={styles.featureTitleRow}>
                    <Text style={styles.featureTitle}>Meditasi Terpandu</Text>
                    <View
                      style={[styles.pillTag, { backgroundColor: "#F7E7C6" }]}
                    >
                      <Text style={[styles.pillTagText, { color: C.amber }]}>
                        3 Sesi
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.featureDescription}>
                    Panduan langkah demi langkah untuk grounding, body scan, dan
                    penerimaan diri
                  </Text>
                </View>
                {!isDesktop && (
                  <View style={styles.actionCircle}>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={C.amber}
                    />
                  </View>
                )}
              </View>
              {isDesktop && (
                <Text style={styles.desktopCardAction}>
                  Mulai aktivitas{" "}
                  <Ionicons name="arrow-forward" size={13} color={C.amber} />
                </Text>
              )}
            </Pressable>
          </View>

          {/* FOOTER */}
          <View style={styles.footerMessage}>
            <Text style={styles.footerEmoji}>✨</Text>
            <Text style={styles.footerText}>
              Tidak perlu terburu-buru. Ambil jeda kapan pun kamu membutuhkannya
              sebelum kembali beraktivitas.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* MODAL BREATHING */}
      <Modal
        visible={activeModal === "breathing"}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalSheet, isDesktop && styles.modalSheetDesktop]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🧘‍♀️ Latihan Pernapasan</Text>
              <Pressable onPress={closeModal} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={C.text} />
              </Pressable>
            </View>

            <View style={styles.chipRow}>
              {BREATHING_PATTERNS.map((item) => {
                const active = item.id === selectedPattern.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      stopBreathing();
                      setSelectedPattern(item);
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {item.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.modalDesc}>{selectedPattern.desc}</Text>

            <View style={styles.breathCircleWrap}>
              <Animated.View
                style={[
                  styles.breathCircleOuter,
                  { transform: [{ scale: circleScale }] },
                ]}
              >
                <View style={styles.breathCircleInner}>
                  <Text style={styles.breathPhaseLabel}>
                    {breathPhase === "idle" && "Siap"}
                    {breathPhase === "inhale" && "Tarik Napas"}
                    {breathPhase === "hold" && "Tahan"}
                    {breathPhase === "exhale" && "Hembuskan"}
                    {breathPhase === "done" && "Selesai! 🎉"}
                  </Text>
                  {breathRunning && (
                    <Text style={styles.breathTimerText}>{phaseSeconds}d</Text>
                  )}
                </View>
              </Animated.View>
            </View>

            <Text style={styles.cycleInfo}>
              {breathPhase === "done"
                ? "Hebat! Pikiranmu kini lebih tenang."
                : `Siklus ${currentCycle} dari ${selectedPattern.cycles} • (${selectedPattern.inhale}d tarik - ${selectedPattern.hold}d tahan - ${selectedPattern.exhale}d hembus)`}
            </Text>

            <View style={styles.modalActions}>
              {!breathRunning ? (
                <Pressable
                  onPress={() => startBreathing(selectedPattern)}
                  style={styles.primaryModalBtn}
                >
                  <Ionicons name="play" size={18} color={C.white} />
                  <Text style={styles.primaryModalBtnText}>
                    {breathPhase === "done" ? "Ulangi Sesi" : "Mulai Latihan"}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={stopBreathing}
                  style={styles.secondaryModalBtn}
                >
                  <Ionicons name="refresh" size={18} color={C.primaryDark} />
                  <Text style={styles.secondaryModalBtnText}>
                    Hentikan & Reset
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL AUDIO */}
      <Modal
        visible={activeModal === "audio"}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalSheet, isDesktop && styles.modalSheetDesktop]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🎵 Audio Relaksasi</Text>
              <Pressable onPress={closeModal} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={C.text} />
              </Pressable>
            </View>

            <View style={styles.trackList}>
              {SOUND_TRACKS.map((track) => {
                const active = track.id === selectedTrack.id;
                return (
                  <Pressable
                    key={track.id}
                    onPress={() => handleSelectTrack(track)}
                    style={[styles.trackRow, active && styles.trackRowActive]}
                  >
                    <Text style={styles.trackEmoji}>{track.emoji}</Text>
                    <View style={styles.trackContent}>
                      <Text style={styles.trackTitle}>{track.title}</Text>
                      <Text style={styles.trackSub}>{track.subtitle}</Text>
                    </View>
                    {active && (
                      <Ionicons
                        name={
                          isPlayingAudio ? "volume-high" : "checkmark-circle"
                        }
                        size={20}
                        color={C.primary}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.timerSelectorRow}>
              <View style={styles.timerLabelRow}>
                <Ionicons name="time-outline" size={16} color={C.muted} />
                <Text style={styles.timerLabel}>Timer Otomatis:</Text>
              </View>
              <View style={styles.miniChipRow}>
                {[5, 10, 15].map((mins) => (
                  <Pressable
                    key={mins}
                    onPress={() => {
                      setSleepMinutes(mins);
                      setAudioRemainingSec(mins * 60);
                    }}
                    style={[
                      styles.miniChip,
                      sleepMinutes === mins && styles.miniChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.miniChipText,
                        sleepMinutes === mins && styles.miniChipTextActive,
                      ]}
                    >
                      {mins}m
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.playerBox}>
              <Animated.View style={{ transform: [{ scale: waveAnim }] }}>
                <Text style={styles.playerEmoji}>{selectedTrack.emoji}</Text>
              </Animated.View>
              <View style={styles.playerContent}>
                <Text style={styles.playerNowTitle}>{selectedTrack.title}</Text>
                <Text style={styles.playerNowTime}>
                  {isPlayingAudio
                    ? `Sedang diputar • Sisa ${formatTime(audioRemainingSec)}`
                    : `Siap diputar • Durasi ${formatTime(audioRemainingSec)}`}
                </Text>
              </View>
              <Pressable
                onPress={() => toggleAudioPlay()}
                style={styles.playPauseCircle}
              >
                <Ionicons
                  name={isPlayingAudio ? "pause" : "play"}
                  size={22}
                  color={C.white}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL MEDITATION */}
      <Modal
        visible={activeModal === "meditation"}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[styles.modalSheet, isDesktop && styles.modalSheetDesktop]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>💭 Meditasi Terpandu</Text>
              <Pressable onPress={closeModal} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={C.text} />
              </Pressable>
            </View>

            <View style={styles.chipRow}>
              {MEDITATION_SESSIONS.map((session) => {
                const active = session.id === selectedMeditation.id;
                return (
                  <Pressable
                    key={session.id}
                    onPress={() => selectMeditationSession(session)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {session.emoji} {session.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.meditationMeta}>
              {selectedMeditation.durationLabel}
            </Text>

            <View style={styles.meditationCard}>
              {meditationDone ? (
                <View style={styles.meditationDone}>
                  <Text style={styles.meditationDoneEmoji}>🌿</Text>
                  <Text style={styles.medStepTitle}>Sesi Meditasi Selesai</Text>
                  <Text style={styles.medStepGuide}>
                    Terima kasih sudah meluangkan waktu untuk merawat ketenangan
                    dirimu hari ini.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.medProgressRow}>
                    <Text style={styles.medStepBadge}>
                      Langkah {meditationStepIdx + 1} /{" "}
                      {selectedMeditation.steps.length}
                    </Text>
                    <Text style={styles.medCountdown}>
                      {formatTime(meditationSecLeft)}
                    </Text>
                  </View>
                  <Text style={styles.medStepTitle}>
                    {currentMedStep.title}
                  </Text>
                  <Text style={styles.medStepGuide}>
                    {currentMedStep.guide}
                  </Text>
                </>
              )}
            </View>

            <View style={styles.medControls}>
              <Pressable
                disabled={meditationStepIdx === 0 || meditationDone}
                onPress={() => {
                  const prev = Math.max(0, meditationStepIdx - 1);
                  setMeditationStepIdx(prev);
                  setMeditationSecLeft(selectedMeditation.steps[prev].seconds);
                }}
                style={[
                  styles.navStepBtn,
                  (meditationStepIdx === 0 || meditationDone) &&
                    styles.disabledControl,
                ]}
              >
                <Ionicons name="play-skip-back" size={18} color={C.text} />
              </Pressable>

              <Pressable
                onPress={() => {
                  if (meditationDone) {
                    selectMeditationSession(selectedMeditation);
                    setMeditationRunning(true);
                  } else {
                    setMeditationRunning((running) => !running);
                  }
                }}
                style={[styles.primaryModalBtn, styles.medPlayButton]}
              >
                <Ionicons
                  name={
                    meditationDone
                      ? "refresh"
                      : meditationRunning
                        ? "pause"
                        : "play"
                  }
                  size={18}
                  color={C.white}
                />
                <Text style={styles.primaryModalBtnText}>
                  {meditationDone
                    ? "Ulangi Sesi"
                    : meditationRunning
                      ? "Jeda Panduan"
                      : "Mulai Panduan"}
                </Text>
              </Pressable>

              <Pressable
                disabled={meditationDone}
                onPress={() => {
                  const next = meditationStepIdx + 1;
                  if (next < selectedMeditation.steps.length) {
                    setMeditationStepIdx(next);
                    setMeditationSecLeft(
                      selectedMeditation.steps[next].seconds,
                    );
                  } else {
                    setMeditationRunning(false);
                    setMeditationDone(true);
                    setCompletedSessions((sessions) => sessions + 1);
                  }
                }}
                style={[
                  styles.navStepBtn,
                  meditationDone && styles.disabledControl,
                ]}
              >
                <Ionicons name="play-skip-forward" size={18} color={C.text} />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
  },
  innerWrapper: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  innerWrapperTablet: {
    maxWidth: 900,
  },
  innerWrapperDesktop: {
    maxWidth: 1160,
  },

  // HEADER
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  headerDesktop: {
    marginBottom: 32,
  },
  headerIconBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: C.sageLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "#D2E3CE",
  },
  headerIconEmoji: {
    fontSize: 34,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 26,
    color: C.text,
    textAlign: "center",
    marginBottom: 4,
  },
  titleDesktop: {
    fontSize: 32,
  },
  subtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: C.muted,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 520,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 20,
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontFamily: "Poppins_700Bold",
    fontSize: 18,
    color: C.primary,
  },
  statLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: C.muted,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: C.border,
  },

  // HERO
  heroCard: {
    backgroundColor: C.sageLight,
    borderRadius: 22,
    padding: 22,
    marginBottom: 26,
    borderWidth: 1.5,
    borderColor: "#CFE0CC",
  },
  heroCardDesktop: {
    paddingHorizontal: 34,
    paddingVertical: 30,
    minHeight: 220,
    justifyContent: "center",
  },
  heroContent: {
    alignItems: "center",
  },
  heroContentDesktop: {
    alignItems: "flex-start",
    maxWidth: 720,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.75)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  heroBadgeText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10,
    color: C.sageDark,
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 20,
    color: C.text,
    textAlign: "center",
    marginBottom: 6,
  },
  heroTitleDesktop: {
    textAlign: "left",
    fontSize: 25,
  },
  heroDescription: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: C.sageDark,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 440,
    marginBottom: 18,
  },
  heroDescriptionDesktop: {
    textAlign: "left",
    maxWidth: 620,
    fontSize: 14,
    lineHeight: 23,
  },
  heroButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.sageDark,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  heroButtonText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: C.white,
  },
  heroDecoration: {
    position: "absolute",
    right: 42,
    top: 0,
    bottom: 0,
    width: 260,
    alignItems: "center",
    justifyContent: "center",
  },
  heroDecorationEmoji: {
    fontSize: 64,
  },
  heroDecorationText: {
    fontFamily: "Poppins_500Medium",
    color: C.sageDark,
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
  },

  // SECTION & FEATURE CARDS
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 17,
    color: C.text,
  },
  sectionHint: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  featureGrid: {
    width: "100%",
    flexDirection: "column",
    gap: 0,
  },
  featureGridTablet: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  featureGridDesktop: {
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "stretch",
    gap: 18,
  },
  featureCard: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
  },
  featureCardTablet: {
    width: "48%",
    flexGrow: 0,
  },
  featureCardDesktop: {
    flex: 1,
    minWidth: 0,
    minHeight: 190,
    marginBottom: 0,
    justifyContent: "space-between",
    padding: 20,
  },
  cardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  featureHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureHeaderDesktop: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 12,
  },
  featureEmojiBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureEmoji: {
    fontSize: 28,
  },
  featureContent: {
    flex: 1,
    minWidth: 0,
  },
  featureTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    marginBottom: 3,
  },
  featureTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 15,
    color: C.text,
    flexShrink: 1,
  },
  pillTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pillTagText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10,
  },
  featureDescription: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: C.muted,
    lineHeight: 18,
  },
  actionCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  desktopCardAction: {
    fontFamily: "Poppins_600SemiBold",
    color: C.primaryDark,
    fontSize: 12,
    marginTop: 18,
  },

  // FOOTER
  footerMessage: {
    marginTop: 26,
    alignItems: "center",
    paddingHorizontal: 16,
  },
  footerEmoji: {
    fontSize: 24,
    marginBottom: 6,
  },
  footerText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: C.muted,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 520,
  },

  // MODALS
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(56, 51, 75, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalSheet: {
    width: "100%",
    maxWidth: 480,
    maxHeight: "90%",
    backgroundColor: C.bg,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: C.border,
  },
  modalSheetDesktop: {
    maxWidth: 620,
    padding: 28,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 18,
    color: C.text,
    flex: 1,
    paddingRight: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  chipText: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: C.text,
  },
  chipTextActive: {
    color: C.white,
  },
  modalDesc: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: C.muted,
    lineHeight: 18,
    marginBottom: 12,
  },

  // BREATHING
  breathCircleWrap: {
    height: 190,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  breathCircleOuter: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: C.primaryLight,
    borderWidth: 3,
    borderColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  breathCircleInner: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },
  breathPhaseLabel: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    color: C.primaryDark,
  },
  breathTimerText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 22,
    color: C.primary,
    marginTop: 2,
  },
  cycleInfo: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: C.muted,
    textAlign: "center",
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  primaryModalBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: C.primary,
    height: 48,
    borderRadius: 14,
  },
  primaryModalBtnText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    color: C.white,
  },
  secondaryModalBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: C.primaryLight,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D4CCE8",
  },
  secondaryModalBtnText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: C.primaryDark,
  },

  // AUDIO
  trackList: {
    gap: 10,
    marginBottom: 16,
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.white,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
  },
  trackRowActive: {
    borderColor: C.primary,
    backgroundColor: C.primaryLight,
  },
  trackEmoji: {
    fontSize: 26,
  },
  trackContent: {
    flex: 1,
    minWidth: 0,
  },
  trackTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: C.text,
  },
  trackSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: C.muted,
  },
  timerSelectorRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  timerLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timerLabel: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: C.muted,
  },
  miniChipRow: {
    flexDirection: "row",
    gap: 8,
  },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  miniChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  miniChipText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: C.text,
  },
  miniChipTextActive: {
    color: C.white,
  },
  playerBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.white,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  playerEmoji: {
    fontSize: 32,
  },
  playerContent: {
    flex: 1,
    minWidth: 0,
  },
  playerNowTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    color: C.text,
  },
  playerNowTime: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: C.muted,
  },
  playPauseCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  // MEDITATION
  meditationMeta: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: C.primary,
    marginBottom: 10,
  },
  meditationCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
    minHeight: 150,
    justifyContent: "center",
  },
  meditationDone: {
    alignItems: "center",
    paddingVertical: 16,
  },
  meditationDoneEmoji: {
    fontSize: 44,
    marginBottom: 8,
  },
  medProgressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  medStepBadge: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: C.primaryDark,
    backgroundColor: C.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  medCountdown: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    color: C.primary,
  },
  medStepTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 16,
    color: C.text,
    marginBottom: 6,
  },
  medStepGuide: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: C.muted,
    lineHeight: 20,
  },
  medControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  medPlayButton: {
    flex: 1,
  },
  navStepBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  disabledControl: {
    opacity: 0.4,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});
