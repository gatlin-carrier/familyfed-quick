import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput,
  ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const STATUS_META = {
  not_introduced: { label: 'Not introduced', color: colors.border,  bg: colors.surface2,              dot: '○' },
  introduced:     { label: 'Introduced',     color: colors.accent,  bg: 'rgba(124,111,247,0.08)',     dot: '●' },
  passed:         { label: 'Passed ✓',        color: colors.green,   bg: 'rgba(74,222,128,0.08)',      dot: '●' },
  reaction:       { label: 'Reaction ⚠️',     color: colors.red,     bg: 'rgba(239,68,68,0.08)',       dot: '●' },
};

const REACTION_LEVELS = [
  { key: '',         label: 'None' },
  { key: 'mild',     label: 'Mild' },
  { key: 'moderate', label: 'Moderate' },
  { key: 'severe',   label: 'Severe — consult doctor' },
];

function AllergenCard({ item, onUpdate }) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState(item.status || 'not_introduced');
  const [date, setDate] = useState(item.first_introduced_date || new Date().toISOString().slice(0, 10));
  const [reaction, setReaction] = useState(item.reaction || '');
  const [notes, setNotes] = useState(item.notes || '');
  const [saving, setSaving] = useState(false);

  const meta = STATUS_META[status] || STATUS_META.not_introduced;

  async function save() {
    setSaving(true);
    await apiFetch('/api/allergens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        allergen: item.allergen,
        status,
        first_introduced_date: status !== 'not_introduced' ? date : null,
        reaction: reaction || null,
        notes: notes || null,
      }),
    });
    setSaving(false);
    setExpanded(false);
    onUpdate();
  }

  async function reset() {
    await apiFetch(`/api/allergens/${encodeURIComponent(item.allergen)}`, { method: 'DELETE' });
    setStatus('not_introduced');
    setReaction('');
    setNotes('');
    setExpanded(false);
    onUpdate();
  }

  return (
    <TouchableOpacity
      style={[styles.allergenCard, { backgroundColor: meta.bg, borderColor: meta.color + '33' }]}
      onPress={() => setExpanded(e => !e)}
      activeOpacity={0.8}
    >
      <View style={styles.allergenTop}>
        <Text style={[styles.allergenDot, { color: meta.color }]}>{meta.dot}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.allergenName}>{item.allergen}</Text>
          <Text style={[styles.allergenStatus, { color: meta.color }]}>{meta.label}</Text>
          {item.first_introduced_date && (
            <Text style={styles.allergenDate}>
              First: {new Date(item.first_introduced_date + 'T12:00:00').toLocaleDateString()}
            </Text>
          )}
        </View>
        <Text style={styles.allergenChevron}>{expanded ? '▲' : '▼'}</Text>
      </View>

      {expanded && (
        <View style={styles.allergenExpanded}>
          <Text style={styles.fieldLabel}>Status</Text>
          <View style={styles.statusRow}>
            {Object.entries(STATUS_META).map(([key, m]) => (
              <TouchableOpacity key={key}
                style={[styles.statusChip, { backgroundColor: status === key ? meta.color : colors.surface2 }]}
                onPress={() => setStatus(key)}>
                <Text style={[styles.statusChipText, { color: status === key ? 'white' : colors.textDim }]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {status !== 'not_introduced' && (
            <>
              <Text style={styles.fieldLabel}>First introduced date</Text>
              <TextInput
                style={styles.input}
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textDim}
                keyboardType="numbers-and-punctuation"
              />

              <Text style={styles.fieldLabel}>Reaction level</Text>
              <View style={styles.reactionLevelRow}>
                {REACTION_LEVELS.map(r => (
                  <TouchableOpacity key={r.key}
                    style={[styles.reactionLevelChip, reaction === r.key && styles.reactionLevelChipActive]}
                    onPress={() => setReaction(r.key)}>
                    <Text style={[styles.reactionLevelText, reaction === r.key && { color: colors.accent }]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Notes</Text>
              <TextInput
                style={styles.input}
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. 2 tsp peanut butter in oatmeal, no reaction"
                placeholderTextColor={colors.textDim}
              />
            </>
          )}

          <View style={styles.allergenActions}>
            {item.status && item.status !== 'not_introduced' && (
              <TouchableOpacity style={styles.ghostBtn} onPress={reset}>
                <Text style={styles.ghostBtnText}>Reset</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }, saving && styles.disabled]} onPress={save} disabled={saving}>
              <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function AllergenScreen({ navigation }) {
  const [allergens, setAllergens] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch('/api/allergens');
      setAllergens(await res.json());
    } catch {}
    finally { setLoading(false); }
  }

  const introduced = allergens.filter(a => a.status !== 'not_introduced').length;
  const passed = allergens.filter(a => a.status === 'passed').length;
  const reactions = allergens.filter(a => a.status === 'reaction').length;

  if (loading) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Allergen Tracker</Text>
          <Text style={styles.subtitle}>
            {introduced}/{allergens.length} introduced · {passed} passed · {reactions > 0 ? `${reactions} reaction` : 'no reactions'}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            Track allergen introduction for your toddler. The American Academy of Pediatrics recommends
            introducing common allergens early and regularly (2–3×/week) to reduce allergy risk.
            Tap any allergen to log an introduction.
          </Text>
        </View>

        {allergens.map(item => (
          <AllergenCard key={item.allergen} item={item} onUpdate={load} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md,
  },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  infoCard: {
    marginHorizontal: spacing.lg, marginBottom: spacing.xl,
    backgroundColor: 'rgba(124,111,247,0.04)', borderWidth: 1, borderColor: 'rgba(124,111,247,0.2)',
    borderRadius: radius.md, padding: spacing.md,
  },
  infoText: { color: colors.textDim, fontSize: 13, lineHeight: 20 },
  allergenCard: {
    marginHorizontal: spacing.lg, marginBottom: 10,
    borderRadius: radius.md, borderWidth: 1, padding: 14,
  },
  allergenTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  allergenDot: { fontSize: 22, lineHeight: 26 },
  allergenName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  allergenStatus: { fontSize: 12, marginTop: 2 },
  allergenDate: { color: colors.textDim, fontSize: 11, marginTop: 1 },
  allergenChevron: { color: colors.textDim, fontSize: 16 },
  allergenExpanded: {
    marginTop: 14, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)',
  },
  fieldLabel: { color: colors.textDim, fontSize: 11, marginBottom: 6, marginTop: 10, fontWeight: '600' },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full },
  statusChipText: { fontSize: 12, fontWeight: '600' },
  input: {
    backgroundColor: colors.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md, marginBottom: 4,
  },
  reactionLevelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reactionLevelChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
  },
  reactionLevelChipActive: { borderColor: colors.accent, backgroundColor: 'rgba(124,111,247,0.12)' },
  reactionLevelText: { color: colors.textDim, fontSize: 12 },
  allergenActions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  ghostBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center',
  },
  ghostBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 13 },
  primaryBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center', paddingHorizontal: 14 },
  primaryBtnText: { color: 'white', fontWeight: '700', fontSize: 13 },
  disabled: { opacity: 0.4 },
});
