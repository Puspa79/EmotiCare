import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';

SplashScreen.preventAutoHideAsync();

// Ubah ke false kalau login Supabase sudah berjalan.
const DEV_BYPASS = true;

const C = {
  bg: '#FBF8F1',
  primary: '#8F80BC',
  primaryDark: '#625480',
  primaryLight: '#F0EBF7',
  primaryMid: '#D4CCE8',
  text: '#38334B',
  muted: '#898694',
  border: '#EEEAF0',
  white: '#FFFFFF',
  danger: '#D8757B',
  sage: '#A9BDAA',
  inputBg: '#FDFCFF',
};

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const { width } = useWindowDimensions();

  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Breakpoints
  const isMobile = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const isDesktop = width >= 1024;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailFocus, setEmailFocus] = useState(false);
  const [passFocus, setPassFocus] = useState(false);

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  const handleLogin = async () => {
    setError('');
    // Dev bypass: form kosong → langsung masuk
    if (DEV_BYPASS && !email && !password) {
      router.replace('/(tabs)');
      return;
    }
    if (!email || !password) {
      setError('Email dan kata sandi tidak boleh kosong');
      return;
    }
    setLoading(true);
    const { error: authError } = await signIn(email, password);
    setLoading(false);
    if (authError) {
      const msg = (authError.message || '').toLowerCase();
      if (msg.includes('invalid login')) {
        setError('Email atau kata sandi salah. Silakan coba lagi.');
      } else if (msg.includes('not confirmed')) {
        setError('Email belum dikonfirmasi. Cek kotak masuk emailmu.');
      } else {
        setError(authError.message || 'Gagal masuk. Coba lagi.');
      }
    } else {
      router.replace('/(tabs)');
    }
  };

  // ── FORM PANEL (sama untuk semua ukuran) ──────────────
  const formPanel = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={[
          styles.formScroll,
          isMobile && {
            paddingTop: Math.max(insets.top + 32, 48),
            paddingBottom: Math.max(insets.bottom + 24, 40),
          },
          !isMobile && { justifyContent: 'center', flexGrow: 1 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[
          styles.formInner,
          isMobile && styles.formInnerMobile,
          isTablet && styles.formInnerTablet,
          isDesktop && styles.formInnerDesktop,
        ]}>

          {/* Logo — hanya di mobile/tablet (desktop ada di panel kiri) */}
          {!isDesktop && (
            <View style={styles.logoWrap}>
              <View style={styles.logoRing}>
                <View style={styles.logoInner}>
                  <Text style={{ fontSize: isMobile ? 32 : 40 }}>☁️</Text>
                </View>
              </View>
              <Text style={[styles.brand, { fontSize: isMobile ? 22 : 28 }]}>EmotiCare</Text>
              <Text style={styles.tagline}>Temukan ketenangan dalam setiap langkah</Text>
            </View>
          )}

          {/* Heading */}
          <View style={styles.heading}>
            <Text style={[styles.headingTitle, { fontSize: isMobile ? 20 : 24 }]}>
              Selamat datang kembali 👋
            </Text>
            <Text style={styles.headingSubtitle}>
              Masuk untuk melanjutkan perjalananmu
            </Text>
          </View>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <Pressable
              onPress={() => emailRef.current?.focus()}
              style={[styles.inputBox, emailFocus && styles.inputBoxFocus]}
            >
              <Ionicons
                name="mail-outline" size={18}
                color={emailFocus ? C.primary : C.muted}
                style={{ marginRight: 10 }}
              />
              <TextInput
                ref={emailRef}
                style={styles.inputText}
                placeholder="nama@email.com"
                placeholderTextColor={C.muted}
                value={email}
                onChangeText={t => { setEmail(t); setError(''); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                onFocus={() => setEmailFocus(true)}
                onBlur={() => setEmailFocus(false)}
              />
            </Pressable>
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Kata Sandi</Text>
            <View style={[styles.inputBox, passFocus && styles.inputBoxFocus]}>
              <Pressable
                onPress={() => passwordRef.current?.focus()}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', height: '100%' }}
              >
                <Ionicons
                  name="lock-closed-outline" size={18}
                  color={passFocus ? C.primary : C.muted}
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  ref={passwordRef}
                  style={[styles.inputText, { flex: 1 }]}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={C.muted}
                  value={password}
                  onChangeText={t => { setPassword(t); setError(''); }}
                  secureTextEntry={!showPass}
                  editable={!loading}
                  onFocus={() => setPassFocus(true)}
                  onBlur={() => setPassFocus(false)}
                />
              </Pressable>
              <Pressable onPress={() => setShowPass(!showPass)} hitSlop={8} style={{ padding: 4 }}>
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.muted} />
              </Pressable>
            </View>
          </View>

          {/* Error */}
          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={C.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Dev hint */}
          {DEV_BYPASS && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, opacity: 0.65 }}>
              <Ionicons name="information-circle-outline" size={13} color={C.sage} />
              <Text style={{ fontFamily: 'Poppins_400Regular', fontSize: 11, color: C.sage }}>
                Mode dev: kosongkan form lalu tekan masuk
              </Text>
            </View>
          )}

          {/* Submit */}
          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
              loading && { opacity: 0.6 },
            ]}
          >
            {loading
              ? <ActivityIndicator color={C.white} />
              : <>
                  <Text style={styles.submitText}>Masuk Sekarang</Text>
                  <Ionicons name="arrow-forward" size={18} color={C.white} />
                </>
            }
          </Pressable>

          {/* Footer */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Poppins_400Regular', fontSize: 13, color: C.muted }}>
              Belum punya akun?{' '}
            </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text style={{ fontFamily: 'Poppins_700Bold', fontSize: 13, color: C.primary }}>
                  Daftar di sini
                </Text>
              </Pressable>
            </Link>
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // ── MOBILE & TABLET ────────────────────────────────────
  if (!isDesktop) {
    return (
      <View style={[styles.root, { backgroundColor: C.bg }]}>
        {/* Blob dekorasi */}
        <View
          pointerEvents="none"
          style={[styles.blob, {
            top: -100, right: -80, width: 280, height: 280,
            backgroundColor: C.primaryLight, opacity: 0.55,
          }]}
        />
        <View
          pointerEvents="none"
          style={[styles.blob, {
            bottom: -80, left: -80, width: 220, height: 220,
            backgroundColor: '#EAE5F4', opacity: 0.45,
          }]}
        />
        {formPanel}
      </View>
    );
  }

  // ── DESKTOP — dua kolom ────────────────────────────────
  return (
    <View style={styles.root}>
      {/* Kolom kiri — branding */}
      <View style={styles.leftPanel}>
        {/* Gradien visual dengan blob */}
        <View
          pointerEvents="none"
          style={[styles.blob, {
            top: -120, right: -120, width: 400, height: 400,
            backgroundColor: 'rgba(255,255,255,0.12)',
          }]}
        />
        <View
          pointerEvents="none"
          style={[styles.blob, {
            bottom: -80, left: -80, width: 300, height: 300,
            backgroundColor: 'rgba(255,255,255,0.08)',
          }]}
        />

        {/* Konten branding */}
        <View style={styles.leftContent}>
          <View style={styles.leftLogoRing}>
            <Text style={{ fontSize: 64 }}>☁️</Text>
          </View>
          <Text style={styles.leftBrand}>EmotiCare</Text>
          <Text style={styles.leftTagline}>
            Temukan ketenangan{'\n'}dalam setiap langkah
          </Text>

          {/* Ilustrasi mood pills */}
          <View style={styles.moodPills}>
            {[
              { emoji: '☀️', label: 'Tenang', bg: 'rgba(255,255,255,0.25)' },
              { emoji: '☁️', label: 'Stabil', bg: 'rgba(255,255,255,0.18)' },
              { emoji: '🌧️', label: 'Cemas', bg: 'rgba(255,255,255,0.18)' },
            ].map(m => (
              <View key={m.label} style={[styles.moodPill, { backgroundColor: m.bg }]}>
                <Text style={{ fontSize: 20 }}>{m.emoji}</Text>
                <Text style={styles.moodPillLabel}>{m.label}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.leftQuote}>
            "Setiap perasaan punya cerita.{'\n'}Yuk kenali dirimu lebih dalam."
          </Text>
        </View>
      </View>

      {/* Kolom kanan — form */}
      <View style={styles.rightPanel}>
        {formPanel}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FBF8F1',
  },
  blob: {
    position: 'absolute',
    borderRadius: 999,
  },

  // ── Left panel (desktop only) ──
  leftPanel: {
    width: '45%',
    backgroundColor: '#8F80BC',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftContent: {
    alignItems: 'center',
    paddingHorizontal: 48,
    zIndex: 1,
  },
  leftLogoRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  leftBrand: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 36,
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  leftTagline: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 16,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 40,
  },
  moodPills: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 40,
  },
  moodPill: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  moodPillLabel: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  leftQuote: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 22,
  },

  // ── Right panel / mobile full screen ──
  rightPanel: {
    flex: 1,
    backgroundColor: '#FBF8F1',
  },

  // ── Form scroll ──
  formScroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  formInner: {
    gap: 18,
    width: '100%',
  },
  formInnerMobile: {
    // full width, sudah oke
  },
  formInnerTablet: {
    maxWidth: 440,
    alignSelf: 'center',
  },
  formInnerDesktop: {
    maxWidth: 420,
    alignSelf: 'center',
  },

  // ── Logo (mobile/tablet only) ──
  logoWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logoRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#F0EBF7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#D4CCE8',
  },
  logoInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    fontFamily: 'Poppins_700Bold',
    color: '#8F80BC',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  tagline: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 12,
    color: '#898694',
    textAlign: 'center',
  },

  // ── Heading ──
  heading: {
    marginBottom: 4,
  },
  headingTitle: {
    fontFamily: 'Poppins_700Bold',
    color: '#38334B',
    marginBottom: 4,
  },
  headingSubtitle: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
    color: '#898694',
  },

  // ── Fields ──
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12,
    color: '#38334B',
    letterSpacing: 0.2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDFCFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#EEEAF0',
    paddingHorizontal: 14,
    height: 52,
  },
  inputBoxFocus: {
    borderColor: '#8F80BC',
    backgroundColor: '#FFFFFF',
  },
  inputText: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 14,
    color: '#38334B',
    flex: 1,
    height: '100%',
  },

  // ── Error ──
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF0F1',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F5D4D6',
  },
  errorText: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 12,
    color: '#D8757B',
    flex: 1,
  },

  // ── Submit ──
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#8F80BC',
    borderRadius: 14,
    height: 54,
    shadowColor: '#625480',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  submitText: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});