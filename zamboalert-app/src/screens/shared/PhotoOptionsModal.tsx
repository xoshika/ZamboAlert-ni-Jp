// src/screens/shared/PhotoOptionsModal.tsx
//
// Popup opened by tapping the profile photo in Settings (citizen and rescuer):
// take a photo, choose one from the gallery, or remove the current one.
// Choosing an option closes the popup first and runs the action once it is
// gone, so the camera/gallery picker is not blocked by a closing modal.
import React, { useEffect, useMemo, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { typography, fontFamily } from '../../theme/typography';
import { scaleFont, scaleTypography } from '../../theme/fontScale';
import { useFontScale } from '../../context/FontScaleContext';

export type PhotoOption = 'camera' | 'library' | 'remove';

// Android has no onDismiss for Modal: wait out the fade before launching the picker.
const ANDROID_DISMISS_DELAY_MS = 250;

export default function PhotoOptionsModal({
  visible,
  canRemove,
  onClose,
  onSelect,
}: {
  visible: boolean;
  canRemove: boolean;
  onClose: () => void;
  onSelect: (option: PhotoOption) => void;
}) {
  const { scale } = useFontScale();
  const styles = useMemo(() => createStyles(scale), [scale]);
  const pending = useRef<PhotoOption | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function runPending() {
    const option = pending.current;
    pending.current = null;
    if (option) onSelectRef.current(option);
  }

  function choose(option: PhotoOption) {
    pending.current = option;
    onClose();
    if (Platform.OS !== 'ios') {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(runPending, ANDROID_DISMISS_DELAY_MS);
    }
    // iOS: runs from onDismiss once the modal has fully closed.
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      onDismiss={Platform.OS === 'ios' ? runPending : undefined}
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close photo options">
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title} accessibilityRole="header">Profile photo</Text>
          <OptionRow
            styles={styles}
            icon="camera-outline"
            label="Take photo"
            onPress={() => choose('camera')}
          />
          <OptionRow
            styles={styles}
            icon="images-outline"
            label="Choose from gallery"
            onPress={() => choose('library')}
          />
          {canRemove ? (
            <OptionRow
              styles={styles}
              icon="trash-outline"
              label="Remove photo"
              tint={colors.primary}
              onPress={() => choose('remove')}
            />
          ) : null}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, styles.cancelRow, pressed && styles.rowPressed]}
          >
            <Text style={[styles.label, styles.cancelLabel]}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function OptionRow({
  styles,
  icon,
  label,
  onPress,
  tint = colors.textPrimary,
}: {
  styles: ReturnType<typeof createStyles>;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  tint?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, styles.rowDivider, pressed && styles.rowPressed]}
    >
      <Ionicons name={icon} size={20} color={tint} style={styles.icon} />
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </Pressable>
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
      overflow: 'hidden',
    },
    title: { ...type.h2, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 12 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 52,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    rowPressed: { backgroundColor: colors.border },
    icon: { width: 22 },
    label: { fontFamily: fontFamily.medium, fontSize: scaleFont(15, scale), flexShrink: 1 },
    cancelRow: {
      justifyContent: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    cancelLabel: { color: colors.textSecondary },
  });
}
