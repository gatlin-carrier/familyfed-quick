import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

export default function NtfySettingsScreen() {
  const [url, setUrl] = useState('');
  const [topic, setTopic] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    apiFetch('/api/settings')
      .then(r => r.json())
      .then(s => {
        setUrl(s.ntfy_url || '');
        setTopic(s.ntfy_topic || '');
      })
      .catch(() => {});
  }, []);

  async function save() {
    setSaving(true);
    await apiFetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ntfy_url: url.trim(), ntfy_topic: topic.trim() }),
    });
    setSaving(false);
    showToast('Notification settings saved');
  }

  async function test() {
    setTesting(true);
    try {
      await apiFetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ntfy_url: url.trim(), ntfy_topic: topic.trim() }),
      });
      const res = await apiFetch('/api/notify/test', { method: 'POST' });
      const data = await res.json();
      showToast(data.ok ? '✓ Test notification sent!' : `Failed: ${data.error}`);
    } catch {
      showToast('Failed to send test');
    }
    setTesting(false);
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 60 }}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>🔔 Notifications</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.hint}>
          Connect ntfy to get push notifications when recipes are generated. A weekly cron runs every Sunday at 6pm
          and auto-generates new options.
        </Text>

        <Text style={styles.fieldLabel}>ntfy server URL</Text>
        <TextInput
          style={styles.input}
          value={url}
          onChangeText={setUrl}
          placeholder="https://ntfy.sh"
          placeholderTextColor={colors.textDim}
          autoCapitalize="none"
          keyboardType="url"
        />
        <Text style={styles.fieldHint}>Use ntfy.sh or your self-hosted instance</Text>

        <Text style={styles.fieldLabel}>Topic</Text>
        <TextInput
          style={styles.input}
          value={topic}
          onChangeText={setTopic}
          placeholder="meal-planner-gatlin"
          placeholderTextColor={colors.textDim}
          autoCapitalize="none"
        />
        <Text style={styles.fieldHint}>Subscribe to this topic in the ntfy app</Text>

        <View style={styles.scheduleCard}>
          <Text style={styles.scheduleTitle}>📅 Weekly schedule</Text>
          <Text style={styles.scheduleText}>
            Every Sunday at 6pm CT — generates 2 breakfasts, 2 lunches, 3 dinners, 2 snacks and sends
            a push notification linking back to the app.
          </Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.ghostBtn, (!url.trim() || !topic.trim() || testing) && styles.disabled]}
            onPress={test}
            disabled={testing || !url.trim() || !topic.trim()}
          >
            <Text style={styles.ghostBtnText}>{testing ? 'Sending…' : '🔔 Send Test'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, saving && styles.disabled]}
            onPress={save}
            disabled={saving}
          >
            <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 24 },
  section: { paddingHorizontal: spacing.lg },
  hint: { color: colors.textDim, fontSize: 13, lineHeight: 20, marginBottom: 20 },
  fieldLabel: { color: colors.textDim, fontSize: 12, marginBottom: 6, marginTop: 14 },
  fieldHint: { color: colors.textDim, fontSize: 11, marginTop: 4, marginBottom: 4 },
  input: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md,
  },
  scheduleCard: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, padding: 14, marginVertical: 20,
  },
  scheduleTitle: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 6 },
  scheduleText: { color: colors.textDim, fontSize: 13, lineHeight: 20 },
  actionRow: { flexDirection: 'row', gap: 8 },
  ghostBtn: {
    flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  ghostBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 14 },
  primaryBtn: { flex: 2, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.4 },
  toast: {
    position: 'absolute', bottom: 20, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
