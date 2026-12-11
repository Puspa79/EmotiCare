import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { colors, radius, spacing, typography } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

// ======================================================
// TYPES
// ======================================================

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

type FacilityCategory = "hospital" | "psychologist" | "psychiatrist";

interface HealthFacility {
  id: string;
  name: string;
  category: FacilityCategory;
  latitude: number;
  longitude: number;
  address: string;
  phone?: string;
  website?: string;
  distance: number;
  osmUrl: string;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

// ======================================================
// DUMMY CONTACTS
// ======================================================

const DUMMY_CONTACTS: EmergencyContact[] = [
  { id: "1", name: "Mama", phone: "081234567890" },
  { id: "2", name: "Sahabat - Rina", phone: "085678901234" },
];

// ======================================================
// CONFIGURATION
// ======================================================

// Radius pencarian awal. Koordinat pusat selalu berasal dari GPS pengguna.
const SEARCH_RADIUS = 20000;

// Supabase Edge Function menjadi perantara agar aplikasi tidak menghubungi
// Overpass secara langsung dari perangkat.

const CATEGORY_INFO = {
  hospital: {
    title: "Rumah Sakit Jiwa",
    subtitle: "Fasilitas kesehatan khusus kesehatan jiwa",
    icon: "business" as const,
    color: "#DB718E",
    background: "#FCE8EF",
  },
  psychologist: {
    title: "Psikolog",
    subtitle: "Layanan konseling dan psikologi",
    icon: "people" as const,
    color: "#658F7A",
    background: "#E8F2EC",
  },
  psychiatrist: {
    title: "Psikiater",
    subtitle: "Dokter spesialis kedokteran jiwa",
    icon: "medkit" as const,
    color: "#6388C7",
    background: "#EAF0FB",
  },
};

// ======================================================
// HELPER FUNCTIONS
// ======================================================

const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatDistance = (distance: number) => {
  if (distance < 1) {
    return `${Math.round(distance * 1000)} m`;
  }

  return `${distance.toFixed(1)} km`;
};

const getFacilityCoordinates = (element: OverpassElement) => {
  if (element.lat !== undefined && element.lon !== undefined) {
    return {
      latitude: element.lat,
      longitude: element.lon,
    };
  }

  if (element.center) {
    return {
      latitude: element.center.lat,
      longitude: element.center.lon,
    };
  }

  return null;
};

const classifyFacility = (
  tags: Record<string, string>,
): FacilityCategory | null => {
  const name = tags.name || "";
  const nameLower = name.toLowerCase();

  const healthcare = (tags.healthcare || "").toLowerCase();
  const speciality = (
    tags["healthcare:speciality"] ||
    tags["healthcare:specialty"] ||
    ""
  ).toLowerCase();

  const amenity = (tags.amenity || "").toLowerCase();

  // Rumah sakit jiwa
  const isMentalHospital =
    /rumah sakit jiwa|rsj\b|mental hospital|psychiatric hospital|psychiatric center|psychiatric centre/i.test(
      nameLower,
    );

  if (
    isMentalHospital ||
    (["hospital", "clinic"].includes(amenity) &&
      /psychiatr|mental_health/i.test(speciality)) ||
    (healthcare === "hospital" &&
      /psychiatr|mental_health/i.test(speciality)) ||
    /^(psychiatry|mental_health|psychiatric)$/i.test(healthcare)
  ) {
    return "hospital";
  }

  // Psikiater
  if (
    healthcare === "psychiatrist" ||
    (speciality.includes("psychiatr") &&
      healthcare !== "psychologist" &&
      healthcare !== "psychotherapist")
  ) {
    return "psychiatrist";
  }

  // Psikolog dan psikoterapis
  if (
    healthcare === "psychologist" ||
    healthcare === "psychotherapist" ||
    healthcare === "psychology"
  ) {
    return "psychologist";
  }

  return null;
};

const getFacilityAddress = (tags: Record<string, string>) => {
  if (tags["addr:full"]) return tags["addr:full"];

  const parts = [
    tags["addr:street"],
    tags["addr:suburb"],
    tags["addr:city"] || tags["addr:town"],
    tags["addr:postcode"],
  ].filter(Boolean);

  return parts.length
    ? parts.join(", ")
    : "Alamat belum tersedia di OpenStreetMap";
};

// ======================================================
// SUPABASE EDGE FUNCTION + OPENSTREETMAP OVERPASS
// ======================================================

/**
 * Aplikasi hanya memanggil Supabase Edge Function. Edge Function yang
 * menghubungi Overpass sehingga browser Expo Web tidak terkena CORS Overpass.
 * Kategori dikirim agar query yang dijalankan lebih ringan dan spesifik.
 */
const searchNearbyFacilities = async (
  location: Coordinates,
  category: FacilityCategory,
): Promise<HealthFacility[]> => {
  try {
    const { data, error } = await supabase.functions.invoke(
      "nearby-facilities",
      {
        body: {
          latitude: location.latitude,
          longitude: location.longitude,
          radius: SEARCH_RADIUS,
          category,
        },
      },
    );

    if (error) {
      let errorMessage = error.message;
      const context = (error as any).context;

      if (context instanceof Response) {
        try {
          const errorPayload = await context.clone().json();
          errorMessage = errorPayload.error || errorMessage;
        } catch {
          // Gunakan pesan error bawaan jika respons bukan JSON.
        }
      }

      throw new Error(errorMessage);
    }

    if (!data || data.success !== true) {
      throw new Error(data?.error || "Pencarian fasilitas tidak berhasil.");
    }

    if (!Array.isArray(data.elements)) {
      throw new Error("Respons pencarian tidak memiliki daftar fasilitas.");
    }

    const facilities: HealthFacility[] = [];

    for (const element of data.elements as OverpassElement[]) {
      if (!element.tags) continue;

      const detectedCategory = classifyFacility(element.tags);
      const coordinates = getFacilityCoordinates(element);

      if (!detectedCategory || detectedCategory !== category || !coordinates) {
        continue;
      }

      const distance = calculateDistance(
        location.latitude,
        location.longitude,
        coordinates.latitude,
        coordinates.longitude,
      );

      facilities.push({
        id: `${element.type}-${element.id}`,
        name: element.tags.name || "Fasilitas kesehatan tanpa nama",
        category: detectedCategory,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        address: getFacilityAddress(element.tags),
        phone: element.tags.phone || element.tags["contact:phone"],
        website: element.tags.website || element.tags["contact:website"],
        distance,
        osmUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
      });
    }

    // Hapus duplikat dan urutkan fasilitas dari yang paling dekat.
    return Array.from(
      new Map(facilities.map((item) => [item.id, item])).values(),
    ).sort((a, b) => a.distance - b.distance);
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat mencari fasilitas kesehatan.",
    );
  }
};

// ======================================================
// LEAFLET MAP HTML
// ======================================================

const createMapHTML = (location: Coordinates, facilities: HealthFacility[]) => {
  const safeData = JSON.stringify(facilities).replace(/</g, "\\u003c");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body, #map {
          width: 100%;
          height: 100%;
          font-family: Arial, sans-serif;
        }
        .leaflet-popup-content {
          font-size: 13px;
          line-height: 1.6;
        }
        .user-marker {
          background: #D96B8C;
          border: 3px solid white;
          border-radius: 50%;
          width: 18px;
          height: 18px;
          box-shadow: 0 2px 8px rgba(0,0,0,.3);
        }
        .facility-marker {
          border: 2px solid white;
          border-radius: 50%;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 14px;
          box-shadow: 0 2px 6px rgba(0,0,0,.25);
        }
        .map-link {
          color: #C75F80;
          font-weight: bold;
          text-decoration: none;
        }
      </style>
    </head>

    <body>
      <div id="map"></div>

      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

      <script>
        const userLocation = ${JSON.stringify(location)};
        const facilities = ${safeData};

        const map = L.map('map').setView(
          [userLocation.latitude, userLocation.longitude],
          13
        );

        L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19
          }
        ).addTo(map);

        function escapeHTML(value) {
          return String(value).replace(/[&<>"']/g, function(char) {
            return {
              '&': '&amp;',
              '<': '&lt;',
              '>': '&gt;',
              '"': '&quot;',
              "'": '&#039;'
            }[char];
          });
        }

        L.marker(
          [userLocation.latitude, userLocation.longitude],
          {
            icon: L.divIcon({
              className: '',
              html: '<div class="user-marker"></div>',
              iconSize: [18, 18],
              iconAnchor: [9, 9]
            })
          }
        ).addTo(map).bindPopup('Lokasi Anda');

        const categoryColors = {
          hospital: '#DB718E',
          psychologist: '#658F7A',
          psychiatrist: '#6388C7'
        };

        const bounds = [
          [userLocation.latitude, userLocation.longitude]
        ];

        facilities.forEach(function(item) {
          const lat = Number(item.latitude);
          const lon = Number(item.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

          const color = categoryColors[item.category] || '#D96B8C';

          // Circle marker lebih konsisten tampil di WebView dan browser.
          const marker = L.circleMarker([lat, lon], {
            radius: 10,
            color: '#FFFFFF',
            weight: 3,
            fillColor: color,
            fillOpacity: 1
          }).addTo(map);

          marker.bindPopup(
            '<strong>' + escapeHTML(item.name) + '</strong><br>' +
            escapeHTML(item.address) + '<br>' +
            escapeHTML(Number(item.distance || 0).toFixed(1)) + ' km dari Anda<br>' +
            '<a class="map-link" target="_blank" rel="noopener" href="' +
            'https://www.openstreetmap.org/?mlat=' +
            lat + '&mlon=' + lon +
            '#map=17/' + lat + '/' + lon +
            '">Lihat di OpenStreetMap</a>'
          );

          bounds.push([lat, lon]);
        });

        if (bounds.length > 1) {
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
        } else {
          map.setView(
            [userLocation.latitude, userLocation.longitude],
            13
          );
        }

        // WebView/iframe terkadang menghitung ukuran peta sebelum layout selesai.
        setTimeout(function() { map.invalidateSize(); }, 250);
      </script>
    </body>
    </html>
  `;
};

// ======================================================
// MAIN SCREEN
// ======================================================

export default function SOSScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Gunakan breakpoint yang lebih tegas agar tablet tidak dipaksa menjadi desktop.
  const isDesktop = width >= 1024;
  const isWideDesktop = width >= 1440;

  const [contacts, setContacts] = useState<EmergencyContact[]>(DUMMY_CONTACTS);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  // Facility states
  const [selectedCategory, setSelectedCategory] =
    useState<FacilityCategory>("hospital");

  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [facilities, setFacilities] = useState<HealthFacility[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [showMap, setShowMap] = useState(true);

  // ====================================================
  // EMERGENCY HANDLERS
  // ====================================================

  const handleSOS = () => {
    Alert.alert(
      "⚠️ Panggilan Darurat",
      "Anda akan menghubungi layanan darurat medis 119. Lanjutkan?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hubungi Sekarang",
          onPress: () => Linking.openURL("tel:119"),
        },
      ],
    );
  };

  const handleCallContact = (contact: EmergencyContact) => {
    Alert.alert(
      "Hubungi Kontak Darurat",
      `Anda akan menghubungi ${contact.name} (${contact.phone}). Lanjutkan?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hubungi",
          onPress: () => Linking.openURL(`tel:${contact.phone}`),
        },
      ],
    );
  };

  const handleDeleteContact = (id: string) => {
    Alert.alert("Hapus Kontak", "Yakin ingin menghapus kontak darurat ini?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          setContacts((prev) => prev.filter((c) => c.id !== id));
        },
      },
    ]);
  };

  const handleAddContact = () => {
    if (!newName.trim() || !newPhone.trim()) {
      Alert.alert("Error", "Nama dan nomor telepon harus diisi");
      return;
    }

    if (contacts.length >= 3) {
      Alert.alert("Batas Maksimal", "Maksimal 3 kontak darurat");
      return;
    }

    setContacts((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        name: newName.trim(),
        phone: newPhone.trim(),
      },
    ]);

    setNewName("");
    setNewPhone("");
    setShowAddModal(false);

    Alert.alert("Berhasil", "Kontak darurat berhasil ditambahkan");
  };

  // ====================================================
  // SEARCH FACILITIES
  // ====================================================

  const handleSearchFacilities = async () => {
    if (isSearching) return;

    setIsSearching(true);
    setSearchError("");
    setHasSearched(false);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        throw new Error(
          "Izin lokasi belum diberikan. Aktifkan akses lokasi agar EmotiCare dapat mencari fasilitas di sekitar posisi Anda.",
        );
      }

      // Ambil posisi aktual perangkat; tidak menggunakan koordinat kota tetap.
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coordinates: Coordinates = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };

      if (
        !Number.isFinite(coordinates.latitude) ||
        !Number.isFinite(coordinates.longitude) ||
        coordinates.latitude < -90 ||
        coordinates.latitude > 90 ||
        coordinates.longitude < -180 ||
        coordinates.longitude > 180
      ) {
        throw new Error(
          "Koordinat lokasi tidak valid. Periksa GPS perangkat Anda.",
        );
      }

      setUserLocation(coordinates);

      const results = await searchNearbyFacilities(
        coordinates,
        selectedCategory,
      );

      setFacilities(results);
      setHasSearched(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan ketika mencari fasilitas.";

      setFacilities([]);
      setSearchError(message);
      setHasSearched(true);
    } finally {
      setIsSearching(false);
    }
  };

  // ====================================================
  // FILTER FACILITIES
  // ====================================================

  const filteredFacilities = useMemo(
    () =>
      facilities
        .filter((item) => item.category === selectedCategory)
        .sort((a, b) => a.distance - b.distance),
    [facilities, selectedCategory],
  );

  const mapHTML = useMemo(() => {
    if (!userLocation) return "";

    return createMapHTML(userLocation, filteredFacilities);
  }, [userLocation, filteredFacilities]);

  // ====================================================
  // MAP / DIRECTION HANDLERS
  // ====================================================

  const handleOpenMap = (facility: HealthFacility) => {
    const url =
      `https://www.openstreetmap.org/?mlat=${facility.latitude}` +
      `&mlon=${facility.longitude}` +
      `#map=17/${facility.latitude}/${facility.longitude}`;

    Linking.openURL(url);
  };

  const handleDirection = (facility: HealthFacility) => {
    if (!userLocation) {
      handleOpenMap(facility);
      return;
    }

    const url =
      `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car` +
      `&route=${userLocation.latitude}%2C${userLocation.longitude}` +
      `%3B${facility.latitude}%2C${facility.longitude}`;

    Linking.openURL(url);
  };

  const handleCallFacility = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  // ====================================================
  // REUSABLE COMPONENTS
  // ====================================================

  const EmergencyNumberCard = ({
    title,
    number,
    icon,
    iconColor,
  }: {
    title: string;
    number: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconColor: string;
  }) => (
    <Card style={styles.emergencyCard}>
      <View style={styles.emergencyRow}>
        <View style={styles.emergencyIcon}>
          <Ionicons name={icon} size={24} color={iconColor} />
        </View>

        <View style={styles.emergencyContent}>
          <Text style={styles.emergencyTitle}>{title}</Text>
          <Text style={styles.emergencyNumber}>{number}</Text>
        </View>

        <Pressable
          style={styles.callButton}
          onPress={() => Linking.openURL(`tel:${number}`)}
        >
          <Ionicons name="call" size={20} color={colors.primary} />
        </Pressable>
      </View>
    </Card>
  );

  const CategoryButton = ({ category }: { category: FacilityCategory }) => {
    const info = CATEGORY_INFO[category];
    const active = selectedCategory === category;

    return (
      <Pressable
        onPress={() => {
          setSelectedCategory(category);
          setFacilities([]);
          setSearchError("");
          setHasSearched(false);
        }}
        style={[
          styles.categoryButton,
          active && {
            backgroundColor: info.background,
            borderColor: info.color,
          },
        ]}
      >
        <View
          style={[styles.categoryIcon, { backgroundColor: info.background }]}
        >
          <Ionicons name={info.icon} size={23} color={info.color} />
        </View>

        <View style={styles.categoryText}>
          <Text style={[styles.categoryTitle, active && { color: info.color }]}>
            {info.title}
          </Text>

          <Text style={styles.categorySubtitle}>{info.subtitle}</Text>
        </View>

        <Ionicons
          name={active ? "radio-button-on" : "radio-button-off"}
          size={21}
          color={active ? info.color : colors.textSecondary}
        />
      </Pressable>
    );
  };

  const FacilityCard = ({ facility }: { facility: HealthFacility }) => {
    const info = CATEGORY_INFO[facility.category];

    return (
      <Card style={styles.facilityCard}>
        <View style={styles.facilityHeader}>
          <View
            style={[styles.facilityIcon, { backgroundColor: info.background }]}
          >
            <Ionicons name={info.icon} size={25} color={info.color} />
          </View>

          <View style={styles.facilityTitleContainer}>
            <Text style={styles.facilityName}>{facility.name}</Text>

            <Text style={[styles.facilityCategory, { color: info.color }]}>
              {info.title}
            </Text>
          </View>
        </View>

        <View style={styles.facilityDetails}>
          <View style={styles.facilityDetailRow}>
            <Ionicons
              name="location-outline"
              size={17}
              color={colors.textSecondary}
            />

            <Text style={styles.facilityAddress}>{facility.address}</Text>
          </View>

          <View style={styles.facilityDetailRow}>
            <Ionicons
              name="navigate-outline"
              size={17}
              color={colors.textSecondary}
            />

            <Text style={styles.facilityDistance}>
              {formatDistance(facility.distance)} dari lokasi Anda
            </Text>
          </View>
        </View>

        <View style={styles.facilityActions}>
          <Pressable
            style={styles.facilitySecondaryButton}
            onPress={() => handleOpenMap(facility)}
          >
            <Ionicons name="map-outline" size={17} color={colors.primary} />
            <Text style={styles.facilitySecondaryText}>Lihat Peta</Text>
          </Pressable>

          <Pressable
            style={styles.facilityPrimaryButton}
            onPress={() => handleDirection(facility)}
          >
            <Ionicons name="navigate" size={17} color={colors.white} />
            <Text style={styles.facilityPrimaryText}>Petunjuk Arah</Text>
          </Pressable>
        </View>

        {facility.phone && (
          <Pressable
            style={styles.facilityPhone}
            onPress={() => handleCallFacility(facility.phone!)}
          >
            <Ionicons name="call-outline" size={17} color={colors.primary} />
            <Text style={styles.facilityPhoneText}>{facility.phone}</Text>
          </Pressable>
        )}
      </Card>
    );
  };

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, spacing.lg) + spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.lg) + 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.mainContent,
            {
              maxWidth: isWideDesktop ? 1240 : isDesktop ? 1120 : 600,
            },
          ]}
        >
          {/* ==========================================
              HEADER
          ========================================== */}

          <View
            style={[styles.pageHeader, isDesktop && styles.pageHeaderDesktop]}
          >
            <Text style={styles.heroEmoji}>🆘</Text>

            <View
              style={[
                styles.heroTextContainer,
                isDesktop && { alignItems: "flex-start" },
              ]}
            >
              <Text style={styles.title}>Bantuan Darurat</Text>

              <Text
                style={[styles.subtitle, isDesktop && { textAlign: "left" }]}
              >
                Kamu tidak sendiri. Hubungi bantuan darurat atau orang
                terdekatmu kapan saja.
              </Text>
            </View>
          </View>

          {/* ==========================================
              SOS + EMERGENCY NUMBERS
          ========================================== */}

          <View style={[styles.topGrid, isDesktop && styles.topGridDesktop]}>
            <View style={styles.desktopColumn}>
              <Card variant="rose" style={styles.sosCard}>
                <View style={styles.sosContent}>
                  <View style={styles.sosIcon}>
                    <Ionicons
                      name="heart-half-outline"
                      size={32}
                      color={colors.danger}
                    />
                  </View>

                  <View style={styles.sosText}>
                    <Text style={styles.sosTitle}>Butuh Bantuan Segera?</Text>

                    <Text style={styles.sosDescription}>
                      Tekan tombol di bawah untuk menghubungi layanan darurat
                      medis.
                    </Text>
                  </View>
                </View>

                <Button
                  title="Hubungi Darurat 119"
                  onPress={handleSOS}
                  variant="danger"
                  size="lg"
                  icon="call"
                  fullWidth
                />
              </Card>
            </View>

            <View style={styles.desktopColumn}>
              <Text style={styles.sectionTitle}>Nomor Darurat Resmi</Text>

              <EmergencyNumberCard
                title="Darurat Medis"
                number="119"
                icon="medical"
                iconColor={colors.danger}
              />

              <EmergencyNumberCard
                title="Polisi"
                number="110"
                icon="shield-checkmark"
                iconColor="#2563EB"
              />

              <EmergencyNumberCard
                title="Pemadam Kebakaran"
                number="113"
                icon="flame"
                iconColor="#EA580C"
              />
            </View>
          </View>

          {/* ==========================================
              NEARBY HEALTH FACILITIES
          ========================================== */}

          <View style={styles.facilitySection}>
            <View style={styles.facilitySectionHeader}>
              <View style={styles.facilityHeadingIcon}>
                <Ionicons
                  name="medical-outline"
                  size={26}
                  color={colors.primary}
                />
              </View>

              <View style={styles.facilityHeadingText}>
                <Text style={styles.sectionTitle}>
                  Temukan Bantuan Profesional
                </Text>

                <Text style={styles.sectionSubtitle}>
                  Temukan rumah sakit jiwa, psikolog, dan psikiater yang berada
                  di sekitar lokasimu.
                </Text>
              </View>
            </View>

            {/* CATEGORY SELECTOR */}

            <View
              style={[
                styles.categoryList,
                isDesktop && styles.categoryListDesktop,
              ]}
            >
              <CategoryButton category="hospital" />
              <CategoryButton category="psychologist" />
              <CategoryButton category="psychiatrist" />
            </View>

            {/* SEARCH BUTTON */}

            <View style={styles.searchContainer}>
              <Button
                title={
                  isSearching
                    ? "Sedang mencari fasilitas..."
                    : `Cari ${CATEGORY_INFO[selectedCategory].title} Terdekat`
                }
                onPress={handleSearchFacilities}
                variant="primary"
                size="lg"
                icon="location"
                fullWidth
                loading={isSearching}
              />

              <Text style={styles.searchHint}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={13}
                  color={colors.textSecondary}
                />{" "}
                Pencarian menggunakan GPS perangkat dengan radius hingga 20 km.
                Lokasi tidak disimpan.
              </Text>
            </View>

            {/* LOADING */}

            {isSearching && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />

                <Text style={styles.loadingText}>
                  Mencari fasilitas kesehatan di sekitar Anda...
                </Text>
              </View>
            )}

            {/* ERROR */}

            {!!searchError && !isSearching && (
              <Card style={styles.errorCard}>
                <Ionicons
                  name="alert-circle-outline"
                  size={26}
                  color={colors.danger}
                />

                <View style={styles.errorContent}>
                  <Text style={styles.errorTitle}>
                    Pencarian belum berhasil
                  </Text>

                  <Text style={styles.errorText}>{searchError}</Text>

                  <Pressable onPress={handleSearchFacilities}>
                    <Text style={styles.retryText}>Coba cari kembali</Text>
                  </Pressable>
                </View>
              </Card>
            )}

            {/* RESULTS */}

            {hasSearched && !isSearching && !searchError && (
              <View style={styles.resultsSection}>
                <View style={styles.resultsHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultsTitle}>Hasil Pencarian</Text>

                    <Text style={styles.resultsSubtitle}>
                      {CATEGORY_INFO[selectedCategory].title}
                    </Text>
                  </View>

                  <Pressable onPress={handleSearchFacilities}>
                    <Ionicons
                      name="refresh-circle-outline"
                      size={29}
                      color={colors.primary}
                    />
                  </Pressable>
                </View>

                {/* MAP */}

                {userLocation && (
                  <View style={styles.mapSection}>
                    <View style={styles.mapHeader}>
                      <View style={styles.mapTitleContainer}>
                        <Ionicons name="map" size={20} color={colors.primary} />

                        <Text style={styles.mapTitle}>
                          Peta Lokasi Fasilitas
                        </Text>
                      </View>

                      <Pressable onPress={() => setShowMap(!showMap)}>
                        <Text style={styles.mapToggle}>
                          {showMap ? "Sembunyikan" : "Tampilkan"}
                        </Text>
                      </Pressable>
                    </View>

                    {showMap && (
                      <View
                        style={[
                          styles.mapContainer,
                          {
                            height: isWideDesktop ? 460 : isDesktop ? 400 : 300,
                          },
                        ]}
                      >
                        {Platform.OS === "web" ? (
                          React.createElement("iframe" as any, {
                            srcDoc: mapHTML,
                            title: "Peta fasilitas kesehatan OpenStreetMap",
                            style: {
                              width: "100%",
                              height: "100%",
                              border: 0,
                            },
                            loading: "lazy",
                          })
                        ) : (
                          <WebView
                            source={{ html: mapHTML }}
                            originWhitelist={["*"]}
                            javaScriptEnabled
                            domStorageEnabled
                            style={styles.webview}
                            scrollEnabled={false}
                          />
                        )}
                      </View>
                    )}

                    <View style={styles.mapAttribution}>
                      <Ionicons
                        name="information-circle-outline"
                        size={14}
                        color={colors.textSecondary}
                      />

                      <Text style={styles.mapAttributionText}>
                        © OpenStreetMap contributors
                      </Text>
                    </View>
                  </View>
                )}

                {/* FACILITY LIST */}

                <View style={styles.facilityResultsHeader}>
                  <Text style={styles.resultsTitle}>Daftar Fasilitas</Text>

                  <Text style={styles.resultCount}>
                    {filteredFacilities.length} ditemukan
                  </Text>
                </View>

                {filteredFacilities.length === 0 ? (
                  <EmptyState
                    icon="search-outline"
                    title="Fasilitas belum ditemukan"
                    description="Belum ada data kategori ini dalam radius 20 km dari lokasi Anda. Coba kategori lain atau cari kembali. Data bergantung pada kelengkapan OpenStreetMap."
                  />
                ) : (
                  <View
                    style={[
                      styles.facilityResultsList,
                      isDesktop && styles.facilityResultsDesktop,
                    ]}
                  >
                    {filteredFacilities.map((facility) => (
                      <View
                        key={facility.id}
                        style={[
                          styles.facilityResultItem,
                          isDesktop && styles.facilityResultItemDesktop,
                        ]}
                      >
                        <FacilityCard facility={facility} />
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* INITIAL STATE */}

            {!hasSearched && !isSearching && (
              <Card style={styles.initialStateCard}>
                <View style={styles.initialStateIcon}>
                  <Ionicons
                    name="location-outline"
                    size={38}
                    color={colors.primary}
                  />
                </View>

                <Text style={styles.initialStateTitle}>
                  Temukan Bantuan di Sekitarmu
                </Text>

                <Text style={styles.initialStateDescription}>
                  Pilih kategori fasilitas kesehatan, kemudian tekan tombol
                  pencarian untuk melihat lokasi fasilitas terdekat melalui
                  OpenStreetMap.
                </Text>
              </Card>
            )}
          </View>

          {/* ==========================================
              PERSONAL EMERGENCY CONTACTS
          ========================================== */}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Kontak Darurat Pribadi</Text>

              {contacts.length < 3 && (
                <Pressable
                  onPress={() => setShowAddModal(true)}
                  style={styles.addButton}
                >
                  <Ionicons
                    name="add-circle"
                    size={28}
                    color={colors.primary}
                  />

                  {isDesktop && (
                    <Text style={styles.addButtonText}>Tambah Kontak</Text>
                  )}
                </Pressable>
              )}
            </View>

            <Text style={styles.sectionSubtitle}>
              Simpan maksimal 3 kontak orang terdekat yang bisa dihubungi saat
              darurat.
            </Text>

            {contacts.length === 0 ? (
              <EmptyState
                icon="people-outline"
                title="Belum ada kontak darurat"
                description="Tambahkan kontak orang terdekat yang bisa kamu hubungi"
                actionLabel="Tambah Kontak"
                onAction={() => setShowAddModal(true)}
              />
            ) : (
              <View
                style={[
                  styles.contactList,
                  isDesktop && styles.contactListDesktop,
                ]}
              >
                {contacts.map((contact) => (
                  <Card
                    key={contact.id}
                    style={[
                      styles.contactCard,
                      isDesktop && styles.contactCardDesktop,
                    ]}
                  >
                    <View style={styles.contactRow}>
                      <View style={styles.contactIcon}>
                        <Ionicons
                          name="person"
                          size={24}
                          color={colors.primary}
                        />
                      </View>

                      <View style={styles.contactContent}>
                        <Text style={styles.contactName}>{contact.name}</Text>

                        <Text style={styles.contactPhone}>{contact.phone}</Text>
                      </View>

                      <View style={styles.contactActions}>
                        <Pressable
                          style={styles.contactActionButton}
                          onPress={() => handleCallContact(contact)}
                        >
                          <Ionicons
                            name="call"
                            size={20}
                            color={colors.primary}
                          />
                        </Pressable>

                        <Pressable
                          style={styles.contactActionButton}
                          onPress={() => handleDeleteContact(contact.id)}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={20}
                            color={colors.danger}
                          />
                        </Pressable>
                      </View>
                    </View>
                  </Card>
                ))}
              </View>
            )}
          </View>

          {/* ==========================================
              INFORMATION
          ========================================== */}

          <Card variant="sage" style={styles.infoCard}>
            <Ionicons
              name="information-circle"
              size={25}
              color={colors.sageDark}
            />

            <Text style={styles.infoText}>
              <Text style={styles.infoBold}>Tentang Data Fasilitas. </Text>
              Informasi lokasi diperoleh dari OpenStreetMap. Kelengkapan data
              bergantung pada informasi yang telah dipetakan oleh kontributor.
              Pastikan ketersediaan layanan melalui fasilitas terkait sebelum
              berkunjung.
            </Text>
          </Card>
        </View>
      </ScrollView>

      {/* ==========================================
          ADD CONTACT MODAL
      ========================================== */}

      <Modal
        visible={showAddModal}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View
          style={[
            styles.modalContainer,
            {
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Tambah Kontak Darurat</Text>

            <Pressable onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={28} color={colors.text} />
            </Pressable>
          </View>

          <View
            style={[
              styles.modalContent,
              {
                maxWidth: isDesktop ? 600 : undefined,
                width: "100%",
              },
            ]}
          >
            <Input
              label="Nama Kontak"
              placeholder="Contoh: Mama, Sahabat, dll"
              value={newName}
              onChangeText={setNewName}
              icon="person-outline"
            />

            <Input
              label="Nomor Telepon"
              placeholder="08xxxxxxxxxx"
              value={newPhone}
              onChangeText={setNewPhone}
              keyboardType="phone-pad"
              icon="call-outline"
            />

            <View style={styles.contactLimit}>
              <Text style={styles.contactLimitText}>
                {contacts.length}/3 kontak tersimpan
              </Text>
            </View>
          </View>

          <View style={styles.modalFooter}>
            <View
              style={{
                width: "100%",
                maxWidth: isDesktop ? 600 : undefined,
                alignSelf: "center",
              }}
            >
              <Button
                title="Simpan Kontak"
                onPress={handleAddContact}
                fullWidth
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    width: "100%",
    flexGrow: 1,
  },

  mainContent: {
    width: "100%",
    maxWidth: 1240,
    alignSelf: "center",
    minWidth: 0,
  },

  // HEADER
  pageHeader: {
    alignItems: "center",
    marginBottom: spacing.xxl,
  },

  pageHeaderDesktop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: spacing.lg,
    alignSelf: "stretch",
  },

  heroEmoji: {
    fontSize: 58,
    marginBottom: spacing.sm,
  },

  heroTextContainer: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },

  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.xs,
  },

  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 550,
    lineHeight: 24,
  },

  // MAIN GRID
  topGrid: {
    width: "100%",
  },

  topGridDesktop: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: spacing.xl,
    marginBottom: spacing.xxl,
  },

  // Penting: jangan gunakan width 100% pada dua kolom dalam baris desktop.
  desktopColumn: {
    flex: 1,
    minWidth: 0,
    width: undefined,
  },

  // SOS
  sosCard: {
    marginBottom: spacing.xxl,
    padding: spacing.xl,
  },

  sosContent: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  sosIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },

  sosText: {
    flex: 1,
    minWidth: 0,
  },

  sosTitle: {
    ...typography.h4,
    color: colors.text,
    marginBottom: spacing.xs,
  },

  sosDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // SECTION
  section: {
    width: "100%",
    marginBottom: spacing.xxl,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },

  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },

  sectionSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },

  // EMERGENCY NUMBERS
  emergencyCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },

  emergencyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  emergencyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  emergencyContent: {
    flex: 1,
  },

  emergencyTitle: {
    ...typography.h4,
    color: colors.text,
  },

  emergencyNumber: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
    fontWeight: "700",
    marginTop: spacing.xs,
  },

  callButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  // FACILITY SECTION
  facilitySection: {
    width: "100%",
    marginBottom: spacing.xxl,
  },

  facilitySectionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  facilityHeadingIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  facilityHeadingText: {
    flex: 1,
  },

  categoryList: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },

  categoryListDesktop: {
    flexDirection: "row",
    alignItems: "stretch",
    flexWrap: "nowrap",
  },

  categoryButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },

  categoryIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  categoryText: {
    flex: 1,
    minWidth: 0,
  },

  categoryTitle: {
    ...typography.label,
    color: colors.text,
    fontWeight: "700",
  },

  categorySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 3,
  },

  searchContainer: {
    marginBottom: spacing.lg,
  },

  searchHint: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing.sm,
  },

  loadingContainer: {
    paddingVertical: spacing.xxl,
    alignItems: "center",
    gap: spacing.md,
  },

  loadingText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: "center",
  },

  errorCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
  },

  errorContent: {
    flex: 1,
  },

  errorTitle: {
    ...typography.h4,
    color: colors.danger,
  },

  errorText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: 20,
  },

  retryText: {
    ...typography.label,
    color: colors.primary,
    marginTop: spacing.md,
  },

  // RESULTS
  resultsSection: {
    width: "100%",
  },

  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },

  resultsTitle: {
    ...typography.h4,
    color: colors.text,
  },

  resultsSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  // MAP
  mapSection: {
    marginBottom: spacing.xl,
  },

  mapHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },

  mapTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  mapTitle: {
    ...typography.h4,
    color: colors.text,
  },

  mapToggle: {
    ...typography.label,
    color: colors.primary,
  },

  mapContainer: {
    width: "100%",
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.border,
  },

  webview: {
    flex: 1,
    backgroundColor: colors.background,
  },

  mapAttribution: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: spacing.xs,
  },

  mapAttributionText: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  facilityResultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },

  resultCount: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  facilityResultsList: {
    width: "100%",
    gap: spacing.md,
  },

  facilityResultsDesktop: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "stretch",
  },

  facilityResultItem: {
    width: "100%",
    minWidth: 0,
  },

  facilityResultItemDesktop: {
    width: "48.8%",
  },

  // FACILITY CARD
  facilityCard: {
    padding: spacing.lg,
    marginBottom: spacing.xs,
  },

  facilityHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  facilityIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  facilityTitleContainer: {
    flex: 1,
    minWidth: 0,
  },

  facilityName: {
    ...typography.h4,
    color: colors.text,
  },

  facilityCategory: {
    ...typography.caption,
    fontWeight: "700",
    marginTop: 4,
  },

  facilityDetails: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },

  facilityDetailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },

  facilityAddress: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 20,
  },

  facilityDistance: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  facilityActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },

  facilitySecondaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },

  facilitySecondaryText: {
    ...typography.label,
    color: colors.primary,
  },

  facilityPrimaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },

  facilityPrimaryText: {
    ...typography.label,
    color: colors.white,
  },

  facilityPhone: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  facilityPhoneText: {
    ...typography.bodySmall,
    color: colors.primary,
  },

  // INITIAL STATE
  initialStateCard: {
    alignItems: "center",
    padding: spacing.xxl,
    marginBottom: spacing.lg,
  },

  initialStateIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },

  initialStateTitle: {
    ...typography.h4,
    color: colors.text,
    textAlign: "center",
  },

  initialStateDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 21,
    marginTop: spacing.sm,
  },

  // CONTACTS
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  addButtonText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: "600",
  },

  contactList: {
    gap: spacing.sm,
  },

  contactListDesktop: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "stretch",
  },

  contactCard: {
    width: "100%",
    padding: spacing.md,
  },

  contactCardDesktop: {
    width: "48.8%",
    marginBottom: spacing.sm,
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  contactIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  contactContent: {
    flex: 1,
    minWidth: 0,
  },

  contactName: {
    ...typography.h4,
    color: colors.text,
  },

  contactPhone: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  contactActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  contactActionButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  // INFORMATION
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },

  infoText: {
    ...typography.body,
    color: colors.sageDark,
    flex: 1,
    lineHeight: 22,
  },

  infoBold: {
    fontWeight: "700",
  },

  // MODAL
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.lg,
  },

  modalFooter: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  contactLimit: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    alignItems: "center",
  },

  contactLimitText: {
    ...typography.label,
    color: colors.primary,
  },
});
