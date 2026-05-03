import React, { useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet,
  TextInput, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function PrepGuide({ visible, planId, onClose }) {
  const [step, setStep] = useState('config');
  const [prepDay, setPrepDay] = useState('Saturday');
  const [prepStart, setPrepStart] = useState('10:00');
  const [prepDuration, setPrepDuration] = useState(90);
  const [guide, setGuide] = useState(null);
  const [error, setError] = useState(null);
  const [showDayPicker, setShowDayPicker] = useState(false);

  const canClose = step !== 'loading';

  async function generate() {
    setStep('loading');
    setError(null);
    try {
      const params = new URLSearchParams({
        prep_day: prepDay,
        prep_start: prepStart,
        prep_duration: prepDuration,
      });
      const res = await apiFetch(`/api/meal-plans/${planId}/prep-guide?${params}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setGuide(data);
      setStep('done');
    } catch (e) {
      setError(e.message);
      setStep('error');
    }
  }

  function handleClose() {
    setStep('config');
    setGuide(null);
    setError(null);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={canClose ? handleClose : undefined}
      >
        <TouchableOpacity style={styles.modal} activeOpacity={1} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>⚡ Batch Prep Scheduler</Text>
            {canClose && (
              <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>×</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
            {step === 'config' && (
              <>
                <Text style={styles.hint}>
                  Set your prep window — Claude will build a time-blocked schedule that fits,
                  considering parallel tasks, oven temps, and chopping order.
                </Text>

                <Text style={styles.fieldLabel}>Prep day</Text>
                <TouchableOpacity style={styles.selector} onPress={() => setShowDayPicker(true)}>
                  <Text style={styles.selectorText}>{prepDay}</Text>
                  <Text style={styles.selectorChevron}>▼</Text>
                </TouchableOpacity>

                {showDayPicker && (
                  <View style={styles.pickerDropdown}>
                    {DAYS.map(d => (
                      <TouchableOpacity key={d} style={styles.pickerOption}
                        onPress={() => { setPrepDay(d); setShowDayPicker(false); }}>
                        <Text style={[styles.pickerOptionText, d === prepDay && { color: colors.accent, fontWeight: '700' }]}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={styles.fieldLabel}>Start time (HH:MM)</Text>
                <TextInput
                  style={styles.input}
                  value={prepStart}
                  onChangeText={setPrepStart}
                  placeholder="10:00"
                  placeholderTextColor={colors.textDim}
                  keyboardType="numbers-and-punctuation"
                />

                <View style={styles.durationHeader}>
                  <Text style={styles.fieldLabel}>Prep window</Text>
                  <Text style={styles.durationValue}>{prepDuration} min</Text>
                </View>

                {/* Duration quick picks */}
                <View style={styles.durationPicker}>
                  {[30, 60, 90, 120, 150, 180, 210, 240].map(d => (
                    <TouchableOpacity key={d} style={[styles.durationChip, prepDuration === d && styles.durationChipActive]}
                      onPress={() => setPrepDuration(d)}>
                      <Text style={[styles.durationChipText, prepDuration === d && { color: colors.accent }]}>
                        {d < 60 ? `${d}m` : `${d / 60}h${d % 60 ? `${d % 60}m` : ''}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.primaryBtn} onPress={generate}>
                    <Text style={styles.primaryBtnText}>Generate Schedule</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {step === 'loading' && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={colors.accent} size="large" />
                <Text style={styles.loadingTitle}>Building your prep schedule…</Text>
                <Text style={styles.loadingSubtitle}>
                  Finding parallel tasks and fitting your {prepDuration}-minute window
                </Text>
              </View>
            )}

            {step === 'error' && (
              <View style={{ paddingVertical: 16 }}>
                <Text style={styles.errorText}>⚠️ {error}</Text>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setStep('config')}>
                  <Text style={styles.cancelBtnText}>← Back</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 'done' && guide && (
              <>
                <View style={styles.summaryCard}>
                  {[
                    { label: 'Day', value: guide.prep_day || prepDay },
                    { label: 'Start', value: guide.start_time || prepStart },
                    { label: 'Est. finish', value: guide.end_time || '—' },
                    { label: 'Active time', value: `${guide.estimated_total_min || '—'} min` },
                  ].map(({ label, value }) => (
                    <View key={label} style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{label}</Text>
                      <Text style={styles.summaryValue}>{value}</Text>
                    </View>
                  ))}
                </View>

                {guide.overage_warning && (
                  <View style={styles.overageWarning}>
                    <Text style={styles.overageText}>⚠️ {guide.overage_warning}</Text>
                  </View>
                )}

                {(guide.slots || []).map((slot, i) => (
                  <View key={i} style={styles.slotRow}>
                    <View style={styles.slotTime}>
                      <Text style={styles.slotTimeText}>{slot.time}</Text>
                      <Text style={styles.slotDuration}>{slot.duration_min}m</Text>
                    </View>
                    <View style={styles.slotContent}>
                      <Text style={styles.slotTask}>{slot.task}</Text>
                      {slot.used_in?.length > 0 && (
                        <Text style={styles.slotUsedIn}>For: {slot.used_in.join(', ')}</Text>
                      )}
                      {slot.tip && <Text style={styles.slotTip}>💡 {slot.tip}</Text>}
                    </View>
                  </View>
                ))}

                {guide.notes && (
                  <View style={styles.notesCard}>
                    <Text style={styles.notesTitle}>📝 Notes</Text>
                    <Text style={styles.notesText}>{guide.notes}</Text>
                  </View>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setStep('config')}>
                    <Text style={styles.cancelBtnText}>← Adjust</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
                    <Text style={styles.cancelBtnText}>Done</Text>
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
  hint: { color: colors.textDim, fontSize: 13, lineHeight: 20, marginBottom: 20 },
  fieldLabel: { color: colors.textDim, fontSize: 12, marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md,
  },
  selector: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, flexDirection: 'row', justifyContent: 'space-between',
  },
  selectorText: { color: colors.text, fontSize: 14 },
  selectorChevron: { color: colors.textDim, fontSize: 12 },
  pickerDropdown: {
    backgroundColor: '#1a1730', borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    marginBottom: 8,
  },
  pickerOption: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  pickerOptionText: { color: colors.textDim, fontSize: 14 },
  durationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  durationValue: { color: colors.accent, fontWeight: '700', fontSize: 14 },
  durationPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 24 },
  durationChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
  },
  durationChipActive: { borderColor: colors.accent, backgroundColor: 'rgba(124,111,247,0.12)' },
  durationChipText: { color: colors.textDim, fontSize: 13, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  cancelBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 15 },
  primaryBtn: { flex: 2, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  loadingContainer: { alignItems: 'center', paddingVertical: 32, gap: 16 },
  loadingTitle: { color: colors.text, fontWeight: '600', fontSize: 15 },
  loadingSubtitle: { color: colors.textDim, fontSize: 13, textAlign: 'center' },
  errorText: { color: colors.red, fontSize: 14, marginBottom: 16 },
  summaryCard: {
    backgroundColor: 'rgba(124,111,247,0.08)', borderWidth: 1, borderColor: 'rgba(124,111,247,0.2)',
    borderRadius: radius.md, padding: spacing.md, flexDirection: 'row', flexWrap: 'wrap',
    gap: 16, marginBottom: 20,
  },
  summaryItem: {},
  summaryLabel: { color: colors.textDim, fontSize: 11, marginBottom: 2 },
  summaryValue: { color: colors.text, fontWeight: '700', fontSize: 14 },
  overageWarning: {
    backgroundColor: 'rgba(250,204,21,0.08)', borderWidth: 1, borderColor: 'rgba(250,204,21,0.25)',
    borderRadius: radius.sm, padding: spacing.md, marginBottom: 16,
  },
  overageText: { color: colors.yellow, fontSize: 13 },
  slotRow: { flexDirection: 'row', gap: 14, marginBottom: 8, alignItems: 'flex-start' },
  slotTime: { width: 52, alignItems: 'flex-end', paddingTop: 10 },
  slotTimeText: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  slotDuration: { color: colors.textDim, fontSize: 11 },
  slotContent: {
    flex: 1, backgroundColor: colors.surface2, borderRadius: radius.sm, padding: spacing.md,
    borderLeftWidth: 3, borderLeftColor: colors.accent,
  },
  slotTask: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 2 },
  slotUsedIn: { color: colors.textDim, fontSize: 12, marginBottom: 2 },
  slotTip: { color: colors.accent, fontSize: 12 },
  notesCard: {
    backgroundColor: 'rgba(124,111,247,0.05)', borderWidth: 1, borderColor: 'rgba(124,111,247,0.2)',
    borderRadius: radius.md, padding: spacing.md, marginVertical: 16,
  },
  notesTitle: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 6 },
  notesText: { color: colors.textDim, fontSize: 13, lineHeight: 20 },
});
