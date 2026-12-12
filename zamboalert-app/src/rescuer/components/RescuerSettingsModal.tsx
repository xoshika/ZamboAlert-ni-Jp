// Full-screen Settings for the rescuer app, opened from the header gear:
// the same account settings as the citizen Settings tab (photo, name and
// mobile number, text size, password, sign-in) under a "Settings" top bar.
import React, { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { scaleTypography } from '../../theme/fontScale';
import { useFontScale } from '../../context/FontScaleContext';
import SettingsContent from '../../screens/shared/SettingsContent';

export function RescuerSettingsModal({
  visible,
  onClose,
  onLogout,
}: {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { scale } = useFontScale();
  const styles = useMemo(() => createStyles(scale), [scale]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 8) }]}>
          <Text style={styles.title} accessibilityRole="header">Settings</Text>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.closeBtnPressed]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close settings"
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>
        <SettingsContent role="rescuer" onLogout={onLogout} />
      </View>
    </Modal>
  );
}

function createStyles(scale: number) {
  const type = scaleTypography(typography, scale);
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      paddingHorizontal: 16,
      paddingBottom: 12,
      backgroundColor: colors.background,
    },
    title: { ...type.appTitle, flexShrink: 1 },
    closeBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    closeBtnPressed: { backgroundColor: colors.border },
  });
}
