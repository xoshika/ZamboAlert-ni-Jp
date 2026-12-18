// src/components/ConfirmDialog.tsx
//
// "Are you sure?" popup in the app's own look (white card, red icon and main
// button, grey cancel button, Inter text), in place of the phone's plain
// system alert. Used for cancelling an SOS and for logging out. The phone's
// Back button and a tap outside the card cancel.
import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { scaleTypography } from '../theme/fontScale';
import { useFontScale } from '../context/FontScaleContext';
import { PrimaryButton, SecondaryButton } from './Button';

type Props = {
  visible: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  /** The red button: the action being confirmed. */
  confirmLabel: string;
  /** The grey button: keep things as they are. */
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  visible,
  icon,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: Props) {
  const { scale } = useFontScale();
  const styles = useMemo(() => createStyles(scale), [scale]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel={cancelLabel}>
        {/* Taps on the card itself must not close it. */}
        <Pressable style={styles.card} onPress={() => {}} accessibilityViewIsModal>
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={28} color={colors.primary} />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.buttons}>
            <PrimaryButton label={confirmLabel} onPress={onConfirm} />
            <SecondaryButton label={cancelLabel} onPress={onCancel} fullWidth />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(scale: number) {
  const type = scaleTypography(typography, scale);
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.45)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    card: {
      width: '100%',
      maxWidth: 400,
      borderRadius: 16,
      backgroundColor: colors.surface,
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 20,
      alignItems: 'center',
    },
    iconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: { ...type.h2, textAlign: 'center' },
    message: { ...type.body, color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
    buttons: { alignSelf: 'stretch', gap: 10, marginTop: 22 },
  });
}
