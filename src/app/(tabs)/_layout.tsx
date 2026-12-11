import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Warna disamakan dengan Beranda
const C = {
  background: '#FBF8F1',
  pill: '#E4DAF4', // lebih pekat dari latar agar tanda aktif terlihat jelas
  primaryDark: '#625480',
  muted: '#898694',
  border: '#EEEAF0',
  sosPill: '#FADADD',
  sos: '#E31B23',
  sosSoft: '#E98A8F',
};

type IconName = ComponentProps<typeof Ionicons>['name'];

// Satu gaya ikon untuk semua tab:
// tidak aktif = garis (outline) abu-ungu, aktif = terisi + latar pil.
function TabIcon({
  focused,
  color,
  active,
  inactive,
  pill = C.pill,
}: {
  focused: boolean;
  color: ColorValue;
  active: IconName;
  inactive: IconName;
  pill?: string;
}) {
  return (
    <View style={[styles.pill, focused && { backgroundColor: pill }]}>
      <Ionicons name={focused ? active : inactive} size={24} color={color as string} />
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primaryDark,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelPosition: 'below-icon', // label di bawah ikon, juga di layar lebar
        tabBarLabelStyle: styles.label,
        tabBarStyle: {
          backgroundColor: C.background,
          borderTopWidth: 1,
          borderTopColor: C.border,
          height: 64 + Math.max(insets.bottom, 6),
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} color={color} active="home" inactive="home-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="jurnal"
        options={{
          title: 'Jurnal',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} color={color} active="book" inactive="book-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="rehat"
        options={{
          title: 'Rehat',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} color={color} active="leaf" inactive="leaf-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="sos"
        options={{
          title: 'SOS',
          // Warna SOS diatur di sini saja (bukan lewat tabBarActiveTintColor),
          // karena pengaturan itu akan mewarnai SEMUA tab saat SOS terbuka.
          tabBarLabel: ({ focused }) => (
            <Text style={[styles.label, { color: focused ? C.sos : C.sosSoft }]}>SOS</Text>
          ),
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              color={focused ? C.sos : C.sosSoft}
              active="medical"
              inactive="medical-outline"
              pill={C.sosPill}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} color={color} active="person" inactive="person-outline" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 64,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});