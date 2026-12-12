import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Clock } from 'lucide-react-native';
import { useAuthStyles } from '../screens/Auth.styles';

// ── SessionTimeoutOverlay Component ──────────────────────────────────────────
// Renders when inactivity timeout is about to trigger, offering an extend button.
interface SessionTimeoutOverlayProps {
  expiresAt: number;
  onRenew: () => void;
  onExpire: () => void;
}

export function SessionTimeoutOverlay({
  expiresAt,
  onRenew,
  onExpire,
}: SessionTimeoutOverlayProps) {
  const styles = useAuthStyles();
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    const checkTime = () => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) {
        onExpire();
      }
    };

    checkTime();
    const interval = setInterval(checkTime, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  // Only show when under 30 seconds
  if (timeLeft > 30 || timeLeft <= 0) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.alertCard}>
        <Clock size={28} color="#f59e0b" style={{ marginBottom: 12 }} />
        <Text style={styles.alertTitle}>Session Inactivity Warning</Text>
        <Text style={styles.alertDesc}>
          Due to inactivity, your secure session will expire and automatically log out in:
        </Text>
        <Text style={styles.alertTimer}>{timeLeft} seconds</Text>

        <TouchableOpacity onPress={onRenew} style={styles.renewBtn}>
          <Text style={styles.renewBtnText}>Keep Session Active</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}