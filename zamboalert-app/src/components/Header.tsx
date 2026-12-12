import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { scaleFont, scaleTypography } from '../theme/fontScale';
import { useFontScale } from '../context/FontScaleContext';

type HeaderProps = {
  statusLine?: string | null;
  statusDotColor?: string;
  onSettingsPress?: () => void;
};

export default function Header({ statusLine, statusDotColor = colors.primary, onSettingsPress }: HeaderProps) {
  const insets = useSafeAreaInsets();
  const { scale } = useFontScale();
  const styles = useMemo(() => createStyles(scale), [scale]);
  return (
    <View style={[styles.wrap, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={styles.logoChip}>
            <Image source={require('../assets/zamboalert.png')} style={styles.logoImage} />
          </View>
          <Text style={styles.title}>ZamboAlert</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>citizen</Text>
          </View>
        </View>

        {onSettingsPress ? (
          <Pressable onPress={onSettingsPress} style={styles.settingsBtn} hitSlop={8}>
            <Ionicons name="settings-outline" size={20} color={colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>

      {statusLine ? (
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: statusDotColor }]} />
          <Text style={styles.statusText}>{statusLine}</Text>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(scale: number) {
  const type = scaleTypography(typography, scale);
  return StyleSheet.create({
    wrap: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 12,
      backgroundColor: colors.background,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      flexShrink: 1,
      gap: 8,
    },
    logoChip: {
      width: 32,
      height: 32,
      borderRadius: 9,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
    },
    logoImage: {
      width: 28,
      height: 28,
      resizeMode: 'contain',
    },
    title: {
      ...type.appTitle,
      marginLeft: 2,
    },
    roleBadge: {
      backgroundColor: colors.primary,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
      marginLeft: 4,
    },
    roleBadgeText: {
      color: colors.textOnPrimary,
      fontFamily: 'Inter_600SemiBold',
      fontSize: scaleFont(12, scale),
    },
    settingsBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 8,
    },
    statusText: {
      ...type.meta,
      flexShrink: 1,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
  });
}
