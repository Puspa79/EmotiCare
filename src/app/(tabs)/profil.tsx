import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextStyle,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { colors, radius, spacing, typography } from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface MenuItem {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  variant?: "default" | "danger";
}

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, signOut } = useAuth();

  // Layout mengikuti lebar viewport agar adaptif di web, tablet, dan ponsel.
  const isDesktop = width >= 960;
  const isTablet = width >= 640 && width < 960;
  const horizontalPadding = isDesktop ? 32 : isTablet ? 28 : spacing.xl;

  const handleLogout = () => {
    const keluar = async () => {
      try {
        await signOut();
        router.replace("/(auth)/login");
      } catch (error) {
        console.error("Gagal keluar dari akun:", error);
        if (Platform.OS === "web") {
          window.alert("Gagal keluar dari akun. Silakan coba lagi.");
        } else {
          Alert.alert(
            "Gagal",
            "Tidak dapat keluar dari akun. Silakan coba lagi.",
          );
        }
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm("Yakin ingin keluar dari akun?")) {
        void keluar();
      }
    } else {
      Alert.alert("Keluar", "Yakin ingin keluar dari akun?", [
        { text: "Batal", style: "cancel" },
        { text: "Keluar", style: "destructive", onPress: () => void keluar() },
      ]);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "⚠️ Hapus Akun",
      "Tindakan ini PERMANEN dan tidak dapat dibatalkan. Semua data Anda (mood, jurnal, kontak darurat) akan dihapus selamanya.\n\nYakin ingin menghapus akun?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus Akun",
          style: "destructive",
          onPress: () => {
            Alert.alert(
              "Konfirmasi Akhir",
              'Ketik "HAPUS" untuk mengonfirmasi',
              [
                { text: "Batal", style: "cancel" },
                {
                  text: "Hapus",
                  style: "destructive",
                  onPress: async () => {
                    // TODO: Implementasikan penghapusan akun melalui Supabase Edge Function.
                    Alert.alert(
                      "Fitur Belum Aktif",
                      "Penghapusan akun akan diimplementasikan dengan Supabase Edge Function. Untuk sementara, hubungi admin.",
                    );
                  },
                },
              ],
            );
          },
        },
      ],
    );
  };

  const showInfo = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const accountMenus: MenuItem[] = [
    {
      icon: "person-outline",
      title: "Informasi Akun",
      subtitle: "Email dan data pribadi",
      onPress: () =>
        showInfo("Informasi Akun", "Fitur edit profil akan segera hadir."),
    },
    {
      icon: "lock-closed-outline",
      title: "Privasi & Keamanan",
      subtitle: "Ubah password dan pengaturan privasi",
      onPress: () =>
        showInfo("Privasi & Keamanan", "Fitur keamanan akan segera hadir."),
    },
  ];

  const supportMenus: MenuItem[] = [
    {
      icon: "help-circle-outline",
      title: "Pusat Bantuan",
      subtitle: "FAQ dan panduan penggunaan",
      onPress: () =>
        showInfo("Pusat Bantuan", "Pusat bantuan akan segera hadir."),
    },
    {
      icon: "document-text-outline",
      title: "Kebijakan Privasi",
      subtitle: "Baca kebijakan privasi EmotiCare",
      onPress: () =>
        showInfo(
          "Kebijakan Privasi",
          "EmotiCare menghormati privasi Anda. Semua data mood dan jurnal hanya dapat diakses oleh Anda sendiri.",
        ),
    },
    {
      icon: "information-circle-outline",
      title: "Tentang EmotiCare",
      subtitle: "Versi 1.0.0",
      onPress: () =>
        showInfo(
          "EmotiCare v1.0.0",
          "Aplikasi pendamping kesehatan mental untuk mahasiswa.\n\nDibuat dengan ❤️ untuk membantu kamu memahami dan mengelola emosi.",
        ),
    },
  ];

  const displayName = user?.email?.split("@")[0] || "User";

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, spacing.lg) + spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.lg) + 88,
            paddingHorizontal: horizontalPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.pageContent, isDesktop && styles.pageContentDesktop]}
        >
          {/* Header profil */}
          <View style={styles.pageHeading}>
            <Text style={styles.pageEyebrow}>PENGATURAN</Text>
            <Text style={styles.pageTitle}>Profil</Text>
            <Text style={styles.pageSubtitle}>
              Kelola akun dan preferensi EmotiCare kamu
            </Text>
          </View>

          <Card
            variant="lavender"
            style={StyleSheet.flatten([
              styles.profileCard,
              isDesktop && styles.profileCardDesktop,
            ])}
          >
            <View
              style={[
                styles.profileHeader,
                isDesktop && styles.profileHeaderDesktop,
              ]}
            >
              <View style={styles.avatar}>
                <Ionicons
                  name="person"
                  size={isDesktop ? 44 : 40}
                  color={colors.white}
                />
              </View>

              <View style={styles.profileInfo}>
                <Text style={styles.profileGreeting}>AKUN EMOTICARE</Text>
                <Text
                  style={styles.profileName}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {displayName}
                </Text>
                <Text
                  style={styles.profileEmail}
                  numberOfLines={2}
                  ellipsizeMode="middle"
                >
                  {user?.email || "user@emoticare.app"}
                </Text>
              </View>

              {isDesktop && (
                <View style={styles.profileStatus}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={17}
                    color={colors.primary}
                  />
                  <Text style={styles.profileStatusText}>Akun pribadi</Text>
                </View>
              )}
            </View>
          </Card>

          {/* Bagian pengaturan: dua kolom pada desktop, satu kolom di mobile */}
          <View
            style={[
              styles.sectionsGrid,
              isDesktop && styles.sectionsGridDesktop,
            ]}
          >
            <View
              style={[
                styles.sectionColumn,
                isDesktop && styles.sectionColumnDesktop,
              ]}
            >
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Akun</Text>
                <Text style={styles.sectionDescription}>
                  Informasi dan keamanan akunmu
                </Text>

                {accountMenus.map((menu) => (
                  <MenuItemCard key={menu.title} {...menu} />
                ))}
              </View>
            </View>

            <View
              style={[
                styles.sectionColumn,
                isDesktop && styles.sectionColumnDesktop,
              ]}
            >
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Bantuan & Info</Text>
                <Text style={styles.sectionDescription}>
                  Informasi dan dukungan penggunaan aplikasi
                </Text>

                {supportMenus.map((menu) => (
                  <MenuItemCard key={menu.title} {...menu} />
                ))}
              </View>
            </View>
          </View>

          {/* Zona bahaya */}
          <View style={styles.dangerSection}>
            <View style={styles.dangerHeading}>
              <View style={styles.dangerHeadingText}>
                <Text style={styles.sectionTitle}>Zona Bahaya</Text>
                <Text style={styles.sectionDescription}>
                  Tindakan berikut memengaruhi akses dan data akunmu
                </Text>
              </View>
              <Ionicons
                name="alert-circle-outline"
                size={22}
                color={colors.danger}
              />
            </View>

            <View
              style={[
                styles.dangerActions,
                isDesktop && styles.dangerActionsDesktop,
              ]}
            >
              <View style={styles.dangerButton}>
                <Button
                  title="Keluar dari Akun"
                  onPress={handleLogout}
                  variant="ghost"
                  icon="log-out-outline"
                  fullWidth
                />
              </View>
              <View style={styles.dangerButton}>
                <Button
                  title="Hapus Akun"
                  onPress={handleDeleteAccount}
                  variant="danger"
                  icon="trash-outline"
                  fullWidth
                />
              </View>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Made with ♡ EmotiCare</Text>
            <Text style={styles.footerSubtext}>
              Proyek Akhir Pemrograman Berbasis Platform
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function MenuItemCard({
  icon,
  title,
  subtitle,
  onPress,
  variant = "default",
}: MenuItem) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle || ""}`}
      style={({ pressed }) => [
        styles.menuPressable,
        pressed && styles.menuPressed,
      ]}
    >
      <Card style={styles.menuCard}>
        <View style={styles.menuRow}>
          <View
            style={[
              styles.menuIcon,
              variant === "danger" && styles.menuIconDanger,
            ]}
          >
            <Ionicons
              name={icon}
              size={23}
              color={variant === "danger" ? colors.danger : colors.primary}
            />
          </View>

          <View style={styles.menuContent}>
            <Text
              style={[
                styles.menuTitle,
                variant === "danger" && styles.menuTitleDanger,
              ]}
            >
              {title}
            </Text>

            {subtitle ? (
              <Text style={styles.menuSubtitle}>{subtitle}</Text>
            ) : null}
          </View>

          <Ionicons
            name="chevron-forward"
            size={19}
            color={colors.textSecondary}
          />
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
  },
  pageContent: {
    width: "100%",
    maxWidth: 720,
  },
  pageContentDesktop: {
    maxWidth: 1120,
  },

  pageHeading: {
    marginBottom: spacing.xl,
  },
  pageEyebrow: {
    ...(typography.caption as TextStyle),
    color: colors.primary,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },
  pageTitle: {
    ...(typography.h1 as TextStyle),
    color: colors.text,
    marginBottom: spacing.xs,
  },
  pageSubtitle: {
    ...(typography.body as TextStyle),
    color: colors.textSecondary,
  },

  profileCard: {
    marginBottom: spacing.xxl,
  },
  profileCardDesktop: {
    padding: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  profileHeaderDesktop: {
    gap: spacing.xl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
  },
  profileGreeting: {
    ...(typography.caption as TextStyle),
    color: colors.primary,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  profileName: {
    ...(typography.h2 as TextStyle),
    color: colors.text,
    marginBottom: spacing.xs,
    textTransform: "capitalize",
  },
  profileEmail: {
    ...(typography.body as TextStyle),
    color: colors.textSecondary,
  },
  profileStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.round,
    backgroundColor: colors.white,
  },
  profileStatusText: {
    ...(typography.caption as TextStyle),
    color: colors.primary,
    fontWeight: "700",
  },

  sectionsGrid: {
    width: "100%",
  },
  sectionsGridDesktop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xl,
  },
  sectionColumn: {
    width: "100%",
  },
  sectionColumnDesktop: {
    flex: 1,
    minWidth: 0,
  },
  section: {
    marginBottom: spacing.xxl,
    gap: spacing.sm,
  },
  sectionTitle: {
    ...(typography.h4 as TextStyle),
    color: colors.text,
    marginBottom: 2,
  },
  sectionDescription: {
    ...(typography.bodySmall as TextStyle),
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },

  menuPressable: {
    width: "100%",
    borderRadius: radius.lg,
  },
  menuPressed: {
    opacity: 0.82,
  },
  menuCard: {
    marginBottom: spacing.xs,
    minHeight: 82,
    justifyContent: "center",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  menuIconDanger: {
    backgroundColor: colors.dangerLight,
  },
  menuContent: {
    flex: 1,
    minWidth: 0,
  },
  menuTitle: {
    ...(typography.h4 as TextStyle),
    color: colors.text,
  },
  menuTitleDanger: {
    color: colors.danger,
  },
  menuSubtitle: {
    ...(typography.bodySmall as TextStyle),
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 18,
  },

  dangerSection: {
    width: "100%",
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.dangerLight,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    marginBottom: spacing.xl,
  },
  dangerHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  dangerHeadingText: {
    flex: 1,
  },
  dangerActions: {
    gap: spacing.sm,
  },
  dangerActionsDesktop: {
    flexDirection: "row",
    alignItems: "center",
  },
  dangerButton: {
    flex: 1,
    minWidth: 0,
  },

  footer: {
    alignItems: "center",
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    ...(typography.body as TextStyle),
    color: colors.textSecondary,
  },
  footerSubtext: {
    ...(typography.bodySmall as TextStyle),
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: "center",
  },
});