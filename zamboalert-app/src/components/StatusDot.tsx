// src/components/StatusDot.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useScaledTypography } from '../context/FontScaleContext';

type StatusDotProps = {
  color: string;
  label?: string;
  size?: number;
};

export default function StatusDot({ color, label, size = 10 }: StatusDotProps) {
  const type = useScaledTypography();
  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]} />
      {label ? <Text style={type.meta}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {},
});
