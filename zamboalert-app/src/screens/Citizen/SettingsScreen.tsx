// src/screens/Citizen/SettingsScreen.tsx
//
// Citizen Settings tab: the app header above the shared account settings
// (profile photo, name and mobile number, text size, password, sign-in).
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import Header from '../../components/Header';
import SettingsContent from '../shared/SettingsContent';

export default function SettingsScreen() {
  return (
    <View style={styles.screen}>
      <Header statusLine={null} />
      <SettingsContent role="citizen" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
