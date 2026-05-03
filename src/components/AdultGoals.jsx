import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet,
  TextInput, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const GOAL_FIELDS = [
  { key: 'calories',  label: 'Calories',     unit: 'kcal', placeholder: '2000', keyboardType: 'numeric' },
  { key: 'protein_g', label: 'Protein',       unit: 'g',    placeholder: '150',  keyboardType: 'numeric' },
  { key: 'iron_mg',   label: 'Iron',          unit: 'mg',   placeholder: '18',   keyboardType: 'numeric' },
  { key: 'dha_mg',    label: 'Omega-3 / DHA', unit: 'mg',   placeholder: '250',  keyboardType: 'numeric' },
];

const PRESETS = [
  { label: 'Moderate (2000 kcal)', values: { calories: 2000, protein_g: 100, iron_mg: 18, dha_mg: 250 } },
  { label: 'Active (2500 kcal)',   values: { calories: 2500, protein_g: 150, iron_mg: 18, dha_mg: 500 } },
  { label: 'High protein (2200 kcal)', values: { calories: 2200, protein_g: 200, iron_mg: 18, dha_mg: 500 } },
];

export default function AdultGoals({ visible, onClose, showToast }) {
  const [goals, setGoals] = useState({ calories: '', protein_g: '', iron_mg: '', dha_mg: '' });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      apiFetch('/api/adult-goals')
        .then(r => r.json())
        .then(data => {
          setGoals({
            calories:  data.calories  != null ? String(data.calories)  : '',
            protein_g: data.protein_g != null ? String(data.protein_g) : '',
            iron_mg:   data.iron_mg   != null ? String(data.iron_mg)   : '',
            dha_mg:    data.dha_mg    != null ? String(data.dha_mg)    : '',
          });
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [visible]);

  function applyPreset(preset) {
    setGoals(Object.fromEntries(Object.entries(preset.values).map(([k, v]) => [k, String(v)])));
  }

  async function save() {
    const payload = {};
    for (const f of GOAL_FIELDS) {
      const val = parseFloat(goals[f.key]);
      if (!isNaN(val)) payload[f.key] = val;
    }
    if (Object.keys(payload).length === 0) return;
    setSaving(true);
    try {
      const res = await apiFetch('/api/adult-goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) { showToast('Error saving goals'); return; }
      showToast('Adult nutrition goals saved');
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.modal} activeOpacity={1} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>💪 Adult Nutrition Goals</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
            <Text style={styles.hint}>
              Set weekly per-adult targets. The dashboard will show how your meal plan stacks up.
            </Text>

            <Text style={styles.sectionTitle}>Quick presets (per day)</Text>
            <View style={styles.presetRow}>
              {PRESETS.map(p => (
                <TouchableOpacity key={p.label} style={styles.presetChip} onPress={() => applyPreset(p)}>
                  <Text style={styles.presetText}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {loading ? (
              <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
            ) : (
              <>
                {GOAL_FIELDS.map(f => (
                  <View key={f.key} style={styles.fieldContainer}>
                    <View style={styles.fieldHeader}>
                      <Text style={styles.fieldLabel}>{f.label}</Text>
                      <Text style={styles.fieldUnit}>{f.unit} / day</Text>
                    </View>
                    <TextInput
                      style={styles.input}
                      value={goals[f.key]}
                      onChangeText={v => setGoals(g => ({ ...g, [f.key]: v }))}
                      placeholder={f.placeholder}
                      placeholderTextColor={colors.textDim}
                      keyboardType={f.keyboardType}
                    />
                  </View>
                ))}

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, saving && styles.disabled]}
                    onPress={save}
                    disabled={saving}
                  >
                    <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save Goals'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: '#0E0B1E', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    maxHeight: '88%', borderWidth: 1, borderColor: colors.border,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  closeBtn: { padding: 4 },
  closeBtnText: { color: colors.textDim, fontSize: 26 },
  body: { padding: spacing.lg },
  hint: { color: colors.textDim, fontSize: 13, lineHeight: 20, marginBottom: 16 },
  sectionTitle: {
    color: colors.textDim, fontSize: 11, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 8,
  },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  presetChip: {
    backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6,
  },
  presetText: { color: colors.textDim, fontSize: 12 },
  fieldContainer: { marginBottom: 14 },
  fieldHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  fieldLabel: { color: colors.text, fontWeight: '600', fontSize: 13 },
  fieldUnit: { color: colors.textDim, fontSize: 12 },
  input: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md,
  },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  cancelBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 15 },
  primaryBtn: { flex: 2, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.4 },
});
