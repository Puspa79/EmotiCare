// EmotiCare Design System - Sesuai Proposal
// Soft Minimalist - Calm, Comforting, Professional

export const colors = {
  // Primary Palette
  primary: '#8F80BC',        // Primary Lavender
  primaryDark: '#625480',    // Darker shade untuk contrast
  primaryLight: '#F0EBF7',   // Soft Lavender
  
  // Neutrals
  background: '#FBF8F1',     // Warm Cream background
  white: '#FFFFFF',
  text: '#38334B',           // Deep Plum
  textSecondary: '#898694',  // Secondary Text
  border: '#EEEAF0',
  
  // Accent Colors
  sage: '#A9BDAA',           // Sage Green
  sageLight: '#E9F0E6',
  sageDark: '#607A62',
  
  rose: '#D9A9AE',           // Dusty Rose
  roseLight: '#F5E5E7',
  
  cream: '#F5F0E5',          // Cream variant
  lavender: '#F0EBF7',       // Lavender variant
  
  // Mood Colors (sesuai proposal)
  moodTenang: '#DCE9D8',     // Calm - sage tint
  moodStabil: '#F3E6C8',     // Stable - warm beige
  moodCemas: '#EAE5F4',      // Anxious - lavender tint
  
  // Mood Bar Colors (lebih saturated untuk visualisasi)
  barTenang: '#A9BDAA',
  barStabil: '#E7C98B',
  barCemas: '#A99BD5',
  barEmpty: '#EAE7ED',
  
  // Functional Colors
  danger: '#D8757B',
  dangerLight: '#F5E5E7',
  success: '#A9BDAA',
  warning: '#E7C98B',
  info: '#8F80BC',
};

export type Mood = 'tenang' | 'stabil' | 'cemas';

// Typography Scale
export const typography = {
  h1: { fontSize: 28, fontWeight: '800', lineHeight: 36 },
  h2: { fontSize: 24, fontWeight: '800', lineHeight: 32 },
  h3: { fontSize: 20, fontWeight: '800', lineHeight: 28 },
  h4: { fontSize: 16, fontWeight: '800', lineHeight: 24 },
  body: { fontSize: 13, fontWeight: '400', lineHeight: 20 },
  bodyLarge: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodySmall: { fontSize: 11, fontWeight: '400', lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  caption: { fontSize: 10, fontWeight: '600', lineHeight: 16 },
};

// Spacing Scale (8px base)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

// Border Radius
export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  round: 999,
};

// Shadows
export const shadows = {
  sm: {
    shadowColor: '#38334B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#38334B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#38334B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
};