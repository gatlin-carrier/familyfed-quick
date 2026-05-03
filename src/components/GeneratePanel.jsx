import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { getBaseUrl } from '../api';

const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { key: 'lunch',     label: 'Lunch',     icon: '☀️' },
  { key: 'dinner',    label: 'Dinner',    icon: '🌙' },
  { key: 'snack',     label: 'Snacks',    icon: '🍎' },
];

function StatusIcon({ status }) {
  if (status === 'generating') return <ActivityIndicator size="small" color={colors.accent} />;
  if (status === 'done') return <Text style={{ color: colors.green, fontSize: 16 }}>✓</Text>;
  if (status === 'error') return <Text style={{ color: colors.red, fontSize: 16 }}>✕</Text>;
  return <Text style={{ color: colors.border, fontSize: 16 }}>○</Text>;
}

export default function GeneratePanel({ visible, onClose, onGenerated }) {
  const [counts, setCounts] = useState({ breakfast: 5, lunch: 5, dinner: 7, snack: 4 });
  const [mode, setMode] = useState('batch');
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(null);
  const [activeLLM, setActiveLLM] = useState(null);

  useEffect(() => {
    if (visible) {
      getBaseUrl().then(base => {
        fetch(`${base}/api/llm-configs`)
          .then(r => r.json())
          .then(configs => {
            const active = configs.find(c => c.is_active);
            if (active) setActiveLLM(active);
          })
          .catch(() => {});
      });
    }
  }, [visible]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const activeTypes = MEAL_TYPES.filter(m => counts[m.key] > 0);

  function resetState() {
    setGenerating(false);
    setDone(false);
    setError(null);
    setProgress(null);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  async function generate() {
    if (total === 0) return;
    setGenerating(true);
    setDone(false);
    setError(null);

    const initialSteps = {};
    for (const m of activeTypes) initialSteps[m.key] = 'pending';
    setProgress({ steps: initialSteps, generated: {}, totalGenerated: 0 });

    try {
      const base = await getBaseUrl();
      // Use XMLHttpRequest for SSE streaming since RN fetch doesn't support getReader()
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${base}/api/recipes/generate`);
      xhr.setRequestHeader('Content-Type', 'application/json');

      let buffer = '';

      xhr.onprogress = () => {
        const newText = xhr.responseText.slice(buffer.length);
        buffer = xhr.responseText;
        const parts = newText.split('\n\n');

        for (const part of parts) {
          const trimmed = part.trim();
          if (!trimmed.startsWith('data: ')) continue;
          let event;
          try { event = JSON.parse(trimmed.slice(6)); } catch { continue; }

          if (event.type === 'start') {
            setProgress(p => p ? ({ ...p, steps: { ...p.steps, [event.mealType]: 'generating' } }) : p);
          } else if (event.type === 'done') {
            setProgress(p => p ? ({
              ...p,
              steps: { ...p.steps, [event.mealType]: 'done' },
              generated: { ...p.generated, [event.mealType]: event.generated },
              totalGenerated: (p.totalGenerated || 0) + event.generated,
            }) : p);
          } else if (event.type === 'error') {
            setProgress(p => p ? ({ ...p, steps: { ...p.steps, [event.mealType]: 'error' } }) : p);
          } else if (event.type === 'complete') {
            setDone(true);
            setProgress(p => p ? ({ ...p, totalGenerated: event.totalGenerated }) : p);
            if (onGenerated) onGenerated({ generated: event.totalGenerated });
          }
        }
      };

      xhr.onload = () => {
        setGenerating(false);
      };

      xhr.onerror = () => {
        setError('Network error — check your server connection');
        setGenerating(false);
      };

      xhr.send(JSON.stringify({ ...counts, mode }));
    } catch (err) {
      setError(err.message);
      setGenerating(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={!generating ? handleClose : undefined}
      >
        <TouchableOpacity style={styles.modal} activeOpacity={1} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>✨ Generate Recipes</Text>
            {!generating && (
              <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>×</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 24 }}>
            {!generating && !done ? (
              <>
                <Text style={styles.hint}>
                  Choose how many recipes to generate per meal type.
                  {activeLLM && ` Using ${activeLLM.name} (${activeLLM.provider}).`}
                </Text>

                {/* Mode toggle */}
                <View style={styles.modeRow}>
                  {[
                    { key: 'batch', label: '🥘 Batch Prep', desc: 'Optimized for Sunday cook sessions' },
                    { key: 'quick', label: '⚡ Quick', desc: '30 min or under, any night' },
                  ].map(m => (
                    <TouchableOpacity key={m.key} onPress={() => setMode(m.key)}
                      style={[styles.modeBtn, mode === m.key && styles.modeBtnActive]}>
                      <Text style={[styles.modeBtnLabel, mode === m.key && { color: colors.accent }]}>{m.label}</Text>
                      <Text style={styles.modeBtnDesc}>{m.desc}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {MEAL_TYPES.map(({ key, label, icon }) => (
                  <View key={key} style={styles.countRow}>
                    <Text style={styles.countLabel}>{icon} {label}</Text>
                    <View style={styles.countControls}>
                      <TouchableOpacity style={styles.countBtn}
                        onPress={() => setCounts(c => ({ ...c, [key]: Math.max(0, c[key] - 1) }))}>
                        <Text style={styles.countBtnText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.countValue}>{counts[key]}</Text>
                      <TouchableOpacity style={styles.countBtn}
                        onPress={() => setCounts(c => ({ ...c, [key]: Math.min(20, c[key] + 1) }))}>
                        <Text style={styles.countBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                <Text style={styles.totalText}>
                  Total: <Text style={{ color: colors.text, fontWeight: '700' }}>{total} recipes</Text>
                  {total > 0 && <Text style={{ color: colors.textDim }}> · takes ~{Math.ceil(total / 3)}–{Math.ceil(total / 2)} min</Text>}
                </Text>

                {error && <Text style={styles.errorText}>⚠️ {error}</Text>}

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={handleClose}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.generateBtn, total === 0 && styles.disabled]}
                    onPress={generate}
                    disabled={total === 0}
                  >
                    <Text style={styles.generateBtnText}>Generate {total} Recipes</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : done ? (
              <>
                <View style={styles.doneCenter}>
                  <Text style={{ fontSize: 36, marginBottom: 10 }}>🎉</Text>
                  <Text style={styles.doneTitle}>{progress?.totalGenerated} recipes generated!</Text>
                  <Text style={styles.doneSubtitle}>Head to the Recipes tab to browse and add them to your plan.</Text>
                </View>
                {activeTypes.map(m => (
                  <View key={m.key} style={styles.progressItem}>
                    <StatusIcon status={progress?.steps[m.key]} />
                    <Text style={styles.progressLabel}>{m.icon} {m.label}</Text>
                    <Text style={styles.progressCount}>{progress?.generated[m.key] ?? 0} recipes</Text>
                  </View>
                ))}
                <TouchableOpacity style={styles.generateBtn} onPress={handleClose}>
                  <Text style={styles.generateBtnText}>Done</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.hint}>
                  {activeLLM ? `${activeLLM.name} (${activeLLM.provider}) is working…` : 'Generating…'} This takes a few minutes.
                </Text>

                {activeTypes.map(m => {
                  const status = progress?.steps[m.key] || 'pending';
                  const generated = progress?.generated[m.key];
                  const isGenerating = status === 'generating';
                  const isDone = status === 'done';
                  return (
                    <View key={m.key} style={[
                      styles.progressItem,
                      isGenerating && styles.progressItemGenerating,
                      isDone && styles.progressItemDone,
                    ]}>
                      <StatusIcon status={status} />
                      <Text style={styles.progressLabel}>{m.icon} {m.label}</Text>
                      <Text style={styles.progressCount}>
                        {isGenerating && 'Generating…'}
                        {isDone && `${generated} recipes ✓`}
                        {status === 'error' && <Text style={{ color: colors.red }}>Failed</Text>}
                        {status === 'pending' && `${counts[m.key]} requested`}
                      </Text>
                    </View>
                  );
                })}

                {progress && (
                  <View style={{ marginTop: 16 }}>
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressHeaderText}>Progress</Text>
                      <Text style={styles.progressHeaderText}>
                        {Object.values(progress.steps).filter(s => s === 'done' || s === 'error').length} of {activeTypes.length} batches
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, {
                        width: `${(Object.values(progress.steps).filter(s => s === 'done' || s === 'error').length / activeTypes.length) * 100}%`
                      }]} />
                    </View>
                  </View>
                )}

                {error && <Text style={styles.errorText}>⚠️ {error}</Text>}
              </>
            )}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end',
  },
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
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  modeBtn: {
    flex: 1, padding: spacing.md, borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  modeBtnActive: {
    backgroundColor: 'rgba(124,111,247,0.15)',
    borderColor: 'rgba(124,111,247,0.5)',
  },
  modeBtnLabel: { color: colors.textDim, fontWeight: '600', fontSize: 13, marginBottom: 2 },
  modeBtnDesc: { color: colors.textDim, fontSize: 11, opacity: 0.8 },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  countLabel: { color: colors.text, fontWeight: '500', fontSize: 15 },
  countControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  countBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 12, paddingVertical: 4,
  },
  countBtnText: { color: colors.text, fontSize: 18, fontWeight: '600' },
  countValue: { color: colors.text, fontWeight: '700', fontSize: 17, minWidth: 24, textAlign: 'center' },
  totalText: { color: colors.textDim, fontSize: 13, marginBottom: 20 },
  errorText: { color: colors.red, fontSize: 13, marginBottom: 16 },
  actionRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: {
    flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  cancelBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 15 },
  generateBtn: {
    flex: 2, backgroundColor: colors.accent, borderRadius: radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  generateBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  disabled: { opacity: 0.4 },
  doneCenter: { alignItems: 'center', paddingVertical: 16, marginBottom: 16 },
  doneTitle: { color: colors.text, fontWeight: '700', fontSize: 18, marginBottom: 6 },
  doneSubtitle: { color: colors.textDim, fontSize: 13, textAlign: 'center' },
  progressItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: spacing.md, borderRadius: radius.sm,
    backgroundColor: colors.surface2,
    borderWidth: 1, borderColor: colors.border,
    marginBottom: 8,
  },
  progressItemGenerating: {
    backgroundColor: 'rgba(124,111,247,0.08)', borderColor: 'rgba(124,111,247,0.3)',
  },
  progressItemDone: {
    backgroundColor: 'rgba(74,222,128,0.06)', borderColor: 'rgba(74,222,128,0.2)',
  },
  progressLabel: { color: colors.text, fontWeight: '500', fontSize: 14, flex: 1 },
  progressCount: { color: colors.textDim, fontSize: 13 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressHeaderText: { color: colors.textDim, fontSize: 12 },
  progressTrack: { height: 6, backgroundColor: colors.surface2, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: colors.accent },
});
