// Styles for the rescuer form and session components. fontSize and
// lineHeight follow the Text size setting; at scale 1 they are the literals.
import { useMemo } from 'react';
import { StyleSheet, Platform } from 'react-native';
import { scaleFont } from '../../theme/fontScale';
import { useFontScale } from '../../context/FontScaleContext';

function buildAuthStyles(scale: number) {
  const f = (size: number) => scaleFont(size, scale);
  return StyleSheet.create({
    container: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: 20,
      paddingVertical: 40,
      backgroundColor: "#f9fafb",
    },
    bannerContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fef2f2",
      borderColor: "#fca5a5",
      borderWidth: 1,
      borderRadius: 8,
      padding: 10,
      marginBottom: 20,
    },
    bannerText: {
      flex: 1,
      fontSize: f(11),
      color: "#b91c1c",
      fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
      fontWeight: "600",
    },
    bannerCloseBtn: {
      padding: 2,
      marginLeft: 4,
    },
    authCard: {
      backgroundColor: "#ffffff",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: "rgba(0,0,0,0.08)",
      padding: 24,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 2,
    },
    cardHeader: {
      alignItems: "center",
      marginBottom: 24,
    },
    headerTitle: {
      fontSize: f(20),
      fontWeight: "bold",
      color: "#111827",
      marginTop: 12,
    },
    headerSubtitle: {
      fontSize: f(12),
      color: "#6b7280",
      textAlign: "center",
      marginTop: 6,
      lineHeight: f(16),
    },
    formContainer: {
      width: "100%",
    },
    inputWrapper: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#f3f4f6",
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 48,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: "rgba(0,0,0,0.03)",
    },
    inputIcon: {
      marginRight: 10,
    },
    input: {
      flex: 1,
      fontSize: f(14),
      color: "#111827",
      height: "100%",
    },
    rightBtn: {
      padding: 8,
    },
    forgotBtn: {
      alignSelf: "flex-end",
      marginBottom: 18,
    },
    forgotText: {
      fontSize: f(12),
      color: "#2563eb",
      fontWeight: "500",
    },
    primaryBtn: {
      backgroundColor: "#dc2626",
      borderRadius: 10,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    disabledBtn: {
      backgroundColor: "#fca5a5",
    },
    primaryBtnText: {
      color: "#ffffff",
      fontSize: f(14),
      fontWeight: "bold",
    },
    divider: {
      height: 1,
      backgroundColor: "#e5e7eb",
      marginVertical: 20,
    },
    secondaryBtn: {
      backgroundColor: "#ffffff",
      borderColor: "#e5e7eb",
      borderWidth: 1,
      borderRadius: 10,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryBtnText: {
      color: "#374151",
      fontSize: f(14),
      fontWeight: "600",
    },
    backLink: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 18,
    },
    backLinkText: {
      color: "#4b5563",
      fontSize: f(13),
      fontWeight: "600",
    },
    lockoutBadge: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fff5f5",
      borderColor: "#feb2b2",
      borderWidth: 1,
      borderRadius: 8,
      padding: 10,
      marginBottom: 16,
    },
    lockoutText: {
      fontSize: f(12),
      color: "#c53030",
      fontWeight: "600",
      flex: 1,
    },
    strengthMeterContainer: {
      marginBottom: 16,
      backgroundColor: "#f9fafb",
      padding: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "#e5e7eb",
    },
    strengthTextRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    strengthTextLabel: {
      fontSize: f(11),
      color: "#4b5563",
    },
    strengthValueLabel: {
      fontSize: f(11),
      fontWeight: "bold",
    },
    strengthProgressBarOuter: {
      height: 6,
      backgroundColor: "#e5e7eb",
      borderRadius: 3,
      marginBottom: 12,
      overflow: "hidden",
    },
    strengthProgressBarInner: {
      height: "100%",
      borderRadius: 3,
    },
    checklistContainer: {
      gap: 6,
    },
    reqRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    reqDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 8,
    },
    reqDotMet: {
      backgroundColor: "#22c55e",
    },
    reqDotUnmet: {
      backgroundColor: "#9ca3af",
    },
    reqText: {
      fontSize: f(11),
    },
    reqTextMet: {
      color: "#166534",
    },
    reqTextUnmet: {
      color: "#6b7280",
    },
    instructionCard: {
      backgroundColor: "#eff6ff",
      borderColor: "#bfdbfe",
      borderWidth: 1,
      borderRadius: 10,
      padding: 12,
      alignItems: "center",
      marginBottom: 16,
    },
    instructionText: {
      fontSize: f(12),
      color: "#1e3a8a",
      textAlign: "center",
      lineHeight: f(16),
    },
    textHighlight: {
      fontWeight: "bold",
      color: "#2563eb",
    },
    resendBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 10,
      marginTop: 8,
    },
    resendBtnText: {
      color: "#2563eb",
      fontSize: f(12),
      fontWeight: "600",
    },
    overlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 99999,
      paddingHorizontal: 24,
    },
    alertCard: {
      backgroundColor: "#ffffff",
      borderRadius: 16,
      padding: 24,
      alignItems: "center",
      width: "100%",
      maxWidth: 320,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 10,
    },
    alertTitle: {
      fontSize: f(16),
      fontWeight: "bold",
      color: "#111827",
      marginBottom: 8,
    },
    alertDesc: {
      fontSize: f(12),
      color: "#4b5563",
      textAlign: "center",
      lineHeight: f(16),
      marginBottom: 16,
    },
    alertTimer: {
      fontSize: f(32),
      fontWeight: "bold",
      color: "#dc2626",
      marginBottom: 20,
    },
    renewBtn: {
      backgroundColor: "#2563eb",
      borderRadius: 10,
      height: 44,
      paddingHorizontal: 20,
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
    },
    renewBtnText: {
      color: "#ffffff",
      fontSize: f(14),
      fontWeight: "bold",
    },
  });
}

export type AuthStyles = ReturnType<typeof buildAuthStyles>;

const cache = new Map<number, AuthStyles>();

/** The styles with text at the given scale. */
export function createAuthStyles(scale: number): AuthStyles {
  let found = cache.get(scale);
  if (!found) {
    found = buildAuthStyles(scale);
    cache.set(scale, found);
  }
  return found;
}

/** The styles at the current Text size setting (1.0 outside a signed-in session). */
export function useAuthStyles(): AuthStyles {
  const { scale } = useFontScale();
  return useMemo(() => createAuthStyles(scale), [scale]);
}
