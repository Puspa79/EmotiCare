import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { colors, radius, shadows, spacing } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'lavender' | 'cream' | 'sage' | 'rose';
  padding?: keyof typeof spacing;
  style?: ViewStyle;
}

export function Card({
  children,
  variant = 'default',
  padding = 'lg',
  style,
}: CardProps) {
  return (
    <View
      style={[
        styles.base,
        styles[variant],
        { padding: spacing[padding] },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  default: {
    backgroundColor: colors.white,
    borderColor: colors.border,
  },
  lavender: {
    backgroundColor: colors.primaryLight,
    borderColor: '#E8E0F2',
  },
  cream: {
    backgroundColor: colors.cream,
    borderColor: '#EEE8D9',
  },
  sage: {
    backgroundColor: colors.sageLight,
    borderColor: '#DDE8D9',
  },
  rose: {
    backgroundColor: colors.roseLight,
    borderColor: '#EFDCDF',
  },
});
