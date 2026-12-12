// src/components/AlertBanner.js
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { scaleFont } from '../theme/fontScale';
import { useFontScale } from '../context/FontScaleContext';

type AlertBannerProps = {
  message?: string;
  onPress?: () => void;
};

export default function AlertBanner({ message, onPress }: AlertBannerProps) {
  const { scale } = useFontScale();
  const styles = useMemo(() => createStyles(scale), [scale]);
  if (!message) return null;

  return (
    <Pressable onPress={onPress} style={styles.banner}>
      <Ionicons name="warning" size={18} color={colors.textOnPrimary} />
      {/* Larger text gets a second line instead of cutting the message off. */}
      <Text style={styles.text} numberOfLines={scale > 1 ? 2 : 1}>
        {message}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textOnPrimary} />
    </Pressable>
  );
}

function createStyles(scale: number) {
  return StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primary,
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 10,
    },
    text: {
      flex: 1,
      color: colors.textOnPrimary,
      fontFamily: 'Inter_600SemiBold',
      fontSize: scaleFont(14, scale),
    },
  });
}
