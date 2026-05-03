import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { BarCodeScanner } from 'expo-barcode-scanner';
import { colors, radius, spacing } from '../theme';
import { getBaseUrl } from '../api';

export default function BarcodeScanner({ onScanned, onClose }) {
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    BarCodeScanner.requestPermissionsAsync().then(({ status }) => {
      setHasPermission(status === 'granted');
    });
  }, []);

  async function handleBarCodeScanned({ data }) {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);
    try {
      const base = await getBaseUrl();
      const res = await fetch(`${base}/api/barcode/${encodeURIComponent(data)}`);
      const result = await res.json();
      if (result.name) {
        onScanned(result);
      } else {
        // Barcode not found — return the raw barcode as the name
        onScanned({ name: data, category: 'pantry' });
      }
    } catch {
      onScanned({ name: data, category: 'pantry' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📷 Scan Barcode</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>×</Text>
        </TouchableOpacity>
      </View>

      {hasPermission === null && (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.hint}>Requesting camera permission…</Text>
        </View>
      )}

      {hasPermission === false && (
        <View style={styles.center}>
          <Text style={styles.errorText}>Camera permission denied.</Text>
          <Text style={styles.hint}>Enable camera access in your device settings.</Text>
          <TouchableOpacity style={styles.closeFullBtn} onPress={onClose}>
            <Text style={styles.closeFullBtnText}>Close</Text>
          </TouchableOpacity>
        </View>
      )}

      {hasPermission === true && (
        <>
          <BarCodeScanner
            onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
            style={styles.scanner}
          />
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator color={colors.accent} size="large" />
              <Text style={styles.loadingText}>Looking up product…</Text>
            </View>
          )}
          <View style={styles.overlay}>
            <View style={styles.scanFrame} />
            <Text style={styles.overlayHint}>Point camera at barcode</Text>
          </View>
          {scanned && !loading && (
            <TouchableOpacity style={styles.rescanBtn} onPress={() => setScanned(false)}>
              <Text style={styles.rescanBtnText}>Tap to scan again</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 400,
    backgroundColor: '#000',
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.7)',
    zIndex: 10,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 15 },
  closeBtn: { padding: 4 },
  closeBtnText: { color: colors.textDim, fontSize: 24 },
  scanner: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 20 },
  hint: { color: colors.textDim, fontSize: 13, textAlign: 'center' },
  errorText: { color: colors.red, fontWeight: '700', fontSize: 15 },
  closeFullBtn: { marginTop: 16, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 20, paddingVertical: 10 },
  closeFullBtnText: { color: colors.textDim, fontSize: 14 },
  loadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center', alignItems: 'center', gap: 12, zIndex: 20,
  },
  loadingText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center',
  },
  scanFrame: {
    width: 220, height: 140, borderWidth: 2, borderColor: colors.accent,
    borderRadius: radius.sm, backgroundColor: 'transparent',
  },
  overlayHint: {
    color: 'white', marginTop: 16, fontSize: 13,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.sm,
  },
  rescanBtn: {
    position: 'absolute', bottom: 20, left: 0, right: 0, alignItems: 'center',
  },
  rescanBtnText: {
    color: colors.accent, fontWeight: '700', fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full,
  },
});
