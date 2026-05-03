import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet, TextInput, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

function RDARow({ label, value, unit }) {
  return (
    <View style={styles.rdaRow}>
      <Text style={styles.rdaLabel}>{label}</Text>
      <Text style={styles.rdaValue}>{value} {unit}</Text>
    </View>
  );
}

export default function ChildProfile({ visible, onClose, showToast }) {
  const [profile, setProfile] = useState(null);
  const [dob, setDob] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      setLoading(true);
      apiFetch('/api/child-profile')
        .then(r => r.json())
        .then(p => {
          setProfile(p);
          if (p.dob) setDob(p.dob);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [visible]);

  async function save() {
    if (!dob) return;
    setSaving(true);
    try {
      const res = await apiFetch('/api/child-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dob }),
      });
      const data = await res.json();
      if (data.error) { showToast(`Error: ${data.error}`); return; }
      setProfile(data);
      showToast('Child profile saved — nutrition guidelines updated');
      onClose();
    } finally {
      setSaving(false);
    }
  }

  function formatAge(months) {
    if (months === null || months === undefined) return null;
    const years = Math.floor(months / 12);
    const mo = months % 12;
    if (years > 0) return `${years} year${years !== 1 ? 's' : ''}${mo > 0 ? `, ${mo} month${mo !== 1 ? 's' : ''}` : ''}`;
    return `${mo} month${mo !== 1 ? 's' : ''}`;
  }

  const rdas = profile?.rdas;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.modal} activeOpacity={1} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>👶 Child Profile</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
            <Text style={styles.hint}>
              Set your child's date of birth so nutrition guidelines automatically update as they grow.
            </Text>

            {loading ? (
              <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
            ) : (
              <>
                {profile && profile.age_months != null && (
                  <View style={styles.ageCard}>
                    <Text style={styles.ageText}>{formatAge(profile.age_months)} old</Text>
                    <View style={styles.ageBadge}>
                      <Text style={styles.ageBadgeText}>{profile.age_range} guideline</Text>
                    </View>
                    {profile.label && <Text style={styles.ageLabel}>{profile.label}</Text>}
                  </View>
                )}

                <Text style={styles.fieldLabel}>Date of birth (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  value={dob}
                  onChangeText={setDob}
                  placeholder="e.g. 2023-01-15"
                  placeholderTextColor={colors.textDim}
                  keyboardType="numbers-and-punctuation"
                />

                {rdas && (
                  <View style={{ marginBottom: 20 }}>
                    <Text style={styles.sectionTitle}>Active daily targets</Text>
                    <RDARow label="Calories" value={rdas.calories} unit="kcal" />
                    <RDARow label="Iron" value={rdas.iron_mg} unit="mg" />
                    <RDARow label="Zinc" value={rdas.zinc_mg} unit="mg" />
                    <RDARow label="Calcium" value={rdas.calcium_mg} unit="mg" />
                    <RDARow label="Vitamin D" value={rdas.vitamin_d_iu} unit="IU" />
                    <RDARow label="DHA" value={rdas.dha_mg} unit="mg" />
                    <RDARow label="Choline" value={rdas.choline_mg} unit="mg" />
                    <RDARow label="Sodium cap" value={rdas.sodium_mg} unit="mg" />
                    <RDARow label="Added sugar limit"
                      value={rdas.added_sugar_g === 0 ? 'None' : `<${rdas.added_sugar_g}`}
                      unit={rdas.added_sugar_g === 0 ? '' : 'g'} />
                  </View>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryBtn, (!dob || saving) && styles.disabled]}
                    onPress={save}
                    disabled={!dob || saving}
                  >
                    <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save'}</Text>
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
    maxHeight: '90%', borderWidth: 1, borderColor: colors.border,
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
  ageCard: {
    backgroundColor: colors.surface2, borderRadius: radius.md, padding: 14, marginBottom: 20,
  },
  ageText: { color: colors.text, fontWeight: '700', fontSize: 20, marginBottom: 8 },
  ageBadge: {
    backgroundColor: 'rgba(124,111,247,0.2)', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2,
    alignSelf: 'flex-start', marginBottom: 4,
  },
  ageBadgeText: { color: colors.accent, fontSize: 11, fontWeight: '700' },
  ageLabel: { color: colors.textDim, fontSize: 12 },
  fieldLabel: { color: colors.textDim, fontSize: 12, marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md, marginBottom: 16,
  },
  sectionTitle: {
    color: colors.textDim, fontSize: 11, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 10, marginTop: 4,
  },
  rdaRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  rdaLabel: { color: colors.textDim, fontSize: 13 },
  rdaValue: { color: colors.text, fontWeight: '600', fontSize: 13 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: {
    flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  cancelBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 15 },
  primaryBtn: { flex: 2, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.4 },
});
