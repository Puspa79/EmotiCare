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
  Alert,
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

const C = {
  bg: '#FBF8F1', primary: '#8F80BC', primaryDark: '#625480',
  primaryLight: '#F0EBF7', primaryMid: '#D4CCE8',
  text: '#38334B', muted: '#898694', border: '#EEEAF0',
  white: '#FFFFFF', danger: '#D8757B',
  sage: '#A9BDAA', sageLight: '#DCE9D8', inputBg: '#FDFCFF',
};

// Field ditaruh DI LUAR RegisterScreen supaya tidak dibuat ulang setiap kali mengetik
function Field({
  label, icon, placeholder, value, onChangeText, secure, keyboard, editable = true,
}: {
  label: string; icon: any; placeholder: string;
  value: string; onChangeText: (t: string) => void;
  secure?: boolean; keyboard?: any; editable?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputBox, focus && styles.inputBoxFocus]}>
        <Pressable
          onPress={() => inputRef.current?.focus()}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', height: '100%' }}
        >
          <Ionicons
            name={icon} size={18}
            color={focus ? C.primary : C.muted}
            style={{ marginRight: 10 }}
          />
          <TextInput
            ref={inputRef}
            style={[styles.inputText, { flex: 1 }]}
            placeholder={placeholder}
            placeholderTextColor={C.muted}
            value={value}
            onChangeText={onChangeText}
            secureTextEntry={!!secure && !show}
            keyboardType={keyboard || 'default'}
            autoCapitalize={keyboard === 'email-address' ? 'none' : 'sentences'}
            autoCorrect={false}
            editable={editable}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
          />
        </Pressable>
        {secure && (
          <Pressable onPress={() => setShow(!show)} hitSlop={8} style={{ padding: 4 }}>
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={C.muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();
  const { width } = useWindowDimensions();

  const isMobile = width < 640;
  const isDesktop = width >= 1024;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [fontsLoaded] = useFonts({
    Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold,
  });

  useEffect(() => { if (fontsLoaded) SplashScreen.hideAsync(); }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  const handleRegister = async () => {
    setError('');
    if (!fullName || !email || !password || !confirmPassword) {
      setError('Semua field harus diisi'); return;
    }
    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter'); return;
    }
    if (password !== confirmPassword) {
      setError('Kata sandi dan konfirmasi tidak cocok'); return;
    }
    if (!agreed) {
      setError('Anda harus menyetujui kebijakan privasi'); return;
    }

    setLoading(true);
    const { error: authError } = await signUp(email, password, fullName);
    setLoading(false);

    if (authError) {
      setError(authError.message || 'Pendaftaran gagal. Coba lagi.');
    } else {
      const pesan = 'Akun berhasil dibuat. Silakan masuk.';
      router.replace('/(auth)/login');

      if (Platform.OS === 'web') {
        setTimeout(() => window.alert(pesan), 100);
      } else {
        setTimeout(() => Alert.alert('Berhasil! 🎉', pesan), 100);
      }
    }
  };

  const formPanel = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={[
          styles.formScroll,
          isMobile && { paddingTop: Math.max(insets.top + 28, 44), paddingBottom: Math.max(insets.bottom + 24, 40) },
          !isMobile && { justifyContent: 'center', flexGrow: 1 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[
          styles.formInner,
          !isMobile && { maxWidth: 440, alignSelf: 'center' },
        ]}>
          {/* Logo — hanya non-desktop */}
          {!isDesktop && (
            <View style={{ alignItems: 'center', marginBottom: 8 }}>
              <View style={[styles.logoRing, { borderColor: '#C8DBC9', backgroundColor: C.sageLight }]}>
                <View style={styles.logoInner}>
                  <Text style={{ fontSize: isMobile ? 30 : 38 }}>🌱</Text>
                </View>
              </View>
              <Text style={[styles.brand, { fontSize: isMobile ? 21 : 26 }]}>EmotiCare</Text>
              <Text style={styles.tagline}>Mulai perjalanan menuju ketenangan</Text>
            </View>
          )}

          {/* Heading */}
          <View style={{ marginBottom: 4 }}>
            <Text style={[styles.headingTitle, { fontSize: isMobile ? 19 : 22 }]}>
              Buat akun baru ✨
            </Text>
            <Text style={styles.headingSubtitle}>Isi form di bawah untuk mendaftar</Text>
          </View>

          <Field
            label="Nama Lengkap" icon="person-outline" placeholder="Nama lengkapmu"
            value={fullName} onChangeText={(t) => { setFullName(t); setError(''); }}
            editable={!loading}
          />
          <Field
            label="Email" icon="mail-outline" placeholder="nama@email.com" keyboard="email-address"
            value={email} onChangeText={(t) => { setEmail(t); setError(''); }}
            editable={!loading}
          />
          <Field
            label="Kata Sandi" icon="lock-closed-outline" placeholder="Minimal 8 karakter" secure
            value={password} onChangeText={(t) => { setPassword(t); setError(''); }}
            editable={!loading}
          />
          <Field
            label="Konfirmasi Kata Sandi" icon="shield-checkmark-outline" placeholder="Ulangi kata sandi" secure
            value={confirmPassword} onChangeText={(t) => { setConfirmPassword(t); setError(''); }}
            editable={!loading}
          />

          {/* Privacy consent */}
          <Pressable onPress={() => setAgreed(!agreed)} style={styles.checkRow}>
            <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
              {agreed && <Ionicons name="checkmark" size={14} color={C.white} />}
            </View>
            <Text style={styles.checkLabel}>
              Saya menyetujui{' '}
              <Text style={{ fontFamily: 'Poppins_600SemiBold', color: C.primary }}>
                kebijakan privasi
              </Text>
              {' '}EmotiCare
            </Text>
          </Pressable>

          {/* Error */}
          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={C.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Submit */}
          <Pressable
            onPress={handleRegister} disabled={loading}
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
              loading && { opacity: 0.6 },
            ]}
          >
            {loading
              ? <ActivityIndicator color={C.white} />
              : <>
                  <Text style={styles.submitText}>Daftar Sekarang</Text>
                  <Ionicons name="arrow-forward" size={18} color={C.white} />
                </>
            }
          </Pressable>

          {/* Footer */}
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Poppins_400Regular', fontSize: 13, color: C.muted }}>
              Sudah punya akun?{' '}
            </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={{ fontFamily: 'Poppins_700Bold', fontSize: 13, color: C.primary }}>
                  Masuk di sini
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Mobile & Tablet
  if (!isDesktop) {
    return (
      <View style={[styles.root, { backgroundColor: C.bg }]}>
        <View
          pointerEvents="none"
          style={[styles.blob, { top: -90, right: -70, width: 260, height: 260, backgroundColor: C.primaryLight, opacity: 0.5 }]}
        />
        <View
          pointerEvents="none"
          style={[styles.blob, { bottom: -70, left: -70, width: 210, height: 210, backgroundColor: C.sageLight, opacity: 0.5 }]}
        />
        {formPanel}
      </View>
    );
  }

  // Desktop — dua kolom (kiri hijau sage, kanan form)
  return (
    <View style={styles.root}>
      <View style={[styles.leftPanel, { backgroundColor: '#607A62' }]}>
        <View
          pointerEvents="none"
          style={[styles.blob, { top: -100, right: -100, width: 350, height: 350, backgroundColor: 'rgba(255,255,255,0.10)' }]}
        />
        <View
          pointerEvents="none"
          style={[styles.blob, { bottom: -60, left: -60, width: 260, height: 260, backgroundColor: 'rgba(255,255,255,0.07)' }]}
        />
        <View style={styles.leftContent}>
          <View style={[styles.leftLogoRing, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
            <Text style={{ fontSize: 60 }}>🌱</Text>
          </View>
          <Text style={styles.leftBrand}>EmotiCare</Text>
          <Text style={styles.leftTagline}>
            Mulai perjalanan menuju{'\n'}ketenangan dan pemahaman diri
          </Text>
          <View style={styles.featureList}>
            {[
              { icon: '📖', text: 'Jurnal harian untuk merefleksi diri' },
              { icon: '📊', text: 'Pantau mood 7 hari terakhir' },
              { icon: '🆘', text: 'Akses bantuan darurat kapan saja' },
            ].map(f => (
              <View key={f.text} style={styles.featureItem}>
                <Text style={{ fontSize: 18 }}>{f.icon}</Text>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      <View style={styles.rightPanel}>{formPanel}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row', backgroundColor: '#FBF8F1' },
  blob: { position: 'absolute', borderRadius: 999 },

  leftPanel: {
    width: '42%', overflow: 'hidden',
    justifyContent: 'center', alignItems: 'center',
  },
  leftContent: { alignItems: 'center', paddingHorizontal: 40, zIndex: 1 },
  leftLogoRing: {
    width: 110, height: 110, borderRadius: 55,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)',
  },
  leftBrand: {
    fontFamily: 'Poppins_700Bold', fontSize: 32,
    color: '#FFFFFF', letterSpacing: 0.5, marginBottom: 10,
  },
  leftTagline: {
    fontFamily: 'Poppins_400Regular', fontSize: 15,
    color: 'rgba(255,255,255,0.8)', textAlign: 'center',
    lineHeight: 24, marginBottom: 36,
  },
  featureList: { gap: 14, width: '100%' },
  featureItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  featureText: {
    fontFamily: 'Poppins_400Regular', fontSize: 13,
    color: 'rgba(255,255,255,0.9)', flex: 1,
  },

  rightPanel: { flex: 1, backgroundColor: '#FBF8F1' },

  formScroll: { flexGrow: 1, paddingHorizontal: 24 },
  formInner: { gap: 16, width: '100%' },

  logoRing: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 10, borderWidth: 3,
  },
  logoInner: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  brand: { fontFamily: 'Poppins_700Bold', color: '#8F80BC', letterSpacing: 0.4, marginBottom: 3 },
  tagline: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#898694', textAlign: 'center' },

  headingTitle: { fontFamily: 'Poppins_700Bold', color: '#38334B', marginBottom: 3 },
  headingSubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#898694' },

  fieldGroup: { gap: 5 },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#38334B', letterSpacing: 0.2 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FDFCFF', borderRadius: 14,
    borderWidth: 1.5, borderColor: '#EEEAF0',
    paddingHorizontal: 14, height: 50,
  },
  inputBoxFocus: {
    borderColor: '#8F80BC', backgroundColor: '#FFFFFF',
  },
  inputText: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#38334B', flex: 1, height: '100%' },

  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2,
    borderColor: '#EEEAF0', alignItems: 'center', justifyContent: 'center', marginTop: 1,
  },
  checkboxOn: { backgroundColor: '#8F80BC', borderColor: '#8F80BC' },
  checkLabel: {
    fontFamily: 'Poppins_400Regular', fontSize: 12,
    color: '#898694', flex: 1, lineHeight: 20,
  },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FFF0F1', paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 10, borderWidth: 1, borderColor: '#F5D4D6',
  },
  errorText: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#D8757B', flex: 1 },

  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#8F80BC', borderRadius: 14, height: 52,
    shadowColor: '#625480', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 12, elevation: 6,
  },
  submitText: { fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#FFFFFF', letterSpacing: 0.3 },
});