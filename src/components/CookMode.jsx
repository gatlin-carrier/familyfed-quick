import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

function parseTimerSeconds(text) {
  if (!text) return null;
  const match = text.match(/(\d+)[\s-]*(to[\s-]*\d+\s*)?(minute|min|second|sec)/i);
  if (!match) return null;
  const n = parseInt(match[1]);
  return match[3].toLowerCase().startsWith('s') ? n : n * 60;
}

function Timer({ seconds }) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    setRemaining(seconds);
    setRunning(false);
  }, [seconds]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const pct = seconds > 0 ? ((seconds - remaining) / seconds) * 100 : 0;
  const done = remaining === 0;

  return (
    <View style={[styles.timerBox, done && styles.timerDone, running && styles.timerRunning]}>
      <View style={styles.timerTop}>
        <Text style={[styles.timerDisplay, done && { color: colors.green }]}>
          {done ? '✓ Done!' : `${mins}:${String(secs).padStart(2, '0')}`}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {!done && (
            <TouchableOpacity style={styles.timerBtn} onPress={() => setRunning(r => !r)}>
              <Text style={styles.timerBtnText}>{running ? '⏸ Pause' : '▶ Start'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.timerBtn} onPress={() => { setRemaining(seconds); setRunning(false); }}>
            <Text style={styles.timerBtnText}>↺ Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.timerTrack}>
        <View style={[styles.timerFill, { width: `${pct}%`, backgroundColor: done ? colors.green : colors.accent }]} />
      </View>
    </View>
  );
}

async function markCooked(recipeId) {
  try {
    await apiFetch(`/api/recipes/${recipeId}/cooked`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch {}
}

export default function CookMode({ recipe, onClose }) {
  const [phase, setPhase] = useState('mise');
  const [step, setStep] = useState(0);
  const [checkedIngredients, setCheckedIngredients] = useState(new Set());
  const [doneSteps, setDoneSteps] = useState(new Set());

  const steps = recipe.instructions || [];
  const ingredients = recipe.ingredients || [];
  const totalSteps = steps.length;
  const currentStep = steps[step] || '';
  const timerSeconds = parseTimerSeconds(currentStep);

  function toggleIngredient(i) {
    setCheckedIngredients(s => {
      const n = new Set(s);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });
  }

  function markDone() {
    setDoneSteps(s => new Set([...s, step]));
    if (step < totalSteps - 1) setStep(s => s + 1);
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.recipeName} numberOfLines={1}>{recipe.name}</Text>
            <Text style={styles.recipeMeta}>
              {recipe.prep_time_min}m prep · {recipe.cook_time_min}m cook · {recipe.cuisine}
            </Text>
          </View>
          <View style={styles.phaseTabs}>
            {['mise', 'cook'].map(p => (
              <TouchableOpacity key={p} onPress={() => { setPhase(p); if (p === 'cook') setStep(0); }}
                style={[styles.phaseTab, phase === p && styles.phaseTabActive]}>
                <Text style={[styles.phaseTabText, phase === p && styles.phaseTabTextActive]}>
                  {p === 'mise' ? 'Ingredients' : 'Steps'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Body */}
        <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 120 }}>
          {phase === 'mise' ? (
            <>
              <Text style={styles.hint}>Check off everything before you start cooking.</Text>
              {ingredients.map((ing, i) => (
                <TouchableOpacity key={i} onPress={() => toggleIngredient(i)}
                  style={[styles.ingredientRow, { opacity: checkedIngredients.has(i) ? 0.4 : 1 }]}>
                  <View style={[styles.checkbox, checkedIngredients.has(i) && styles.checkboxChecked]}>
                    {checkedIngredients.has(i) && <Text style={{ color: 'white', fontSize: 14 }}>✓</Text>}
                  </View>
                  <Text style={styles.ingName}>{ing.name}</Text>
                  <Text style={styles.ingQty}>{ing.quantity} {ing.unit}</Text>
                </TouchableOpacity>
              ))}
              {recipe.toddler_notes && (
                <View style={styles.toddlerNote}>
                  <Text style={styles.toddlerNoteTitle}>👶 Toddler prep</Text>
                  <Text style={styles.toddlerNoteText}>{recipe.toddler_notes}</Text>
                </View>
              )}
              <TouchableOpacity style={styles.startBtn} onPress={() => setPhase('cook')}>
                <Text style={styles.startBtnText}>Start Cooking →</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Progress dots */}
              <View style={styles.progressRow}>
                {steps.map((_, i) => (
                  <TouchableOpacity key={i} style={{ flex: 1, height: 4, borderRadius: 2, marginHorizontal: 1,
                    backgroundColor: doneSteps.has(i) ? colors.green : i === step ? colors.accent : colors.surface2 }}
                    onPress={() => setStep(i)} />
                ))}
              </View>
              <Text style={styles.stepCounter}>Step {step + 1} of {totalSteps}</Text>
              <Text style={styles.stepText}>{currentStep}</Text>
              {timerSeconds && <Timer key={`${step}-${timerSeconds}`} seconds={timerSeconds} />}
              {step < totalSteps - 1 && (
                <View style={styles.nextPreview}>
                  <Text style={styles.nextLabel}>NEXT</Text>
                  <Text style={styles.nextText}>{steps[step + 1]}</Text>
                </View>
              )}
              {step === totalSteps - 1 && doneSteps.has(step) && (
                <View style={styles.finishBanner}>
                  <Text style={{ fontSize: 40, marginBottom: 8 }}>🎉</Text>
                  <Text style={styles.finishText}>Enjoy your meal!</Text>
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* Footer for cook phase */}
        {phase === 'cook' && (
          <View style={styles.footer}>
            <TouchableOpacity style={[styles.footerBtn, styles.footerGhost]}
              onPress={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
              <Text style={[styles.footerBtnText, { color: colors.textDim }]}>← Back</Text>
            </TouchableOpacity>
            {step < totalSteps - 1 ? (
              <TouchableOpacity style={[styles.footerBtn, styles.footerPrimary]} onPress={markDone}>
                <Text style={[styles.footerBtnText, { color: 'white' }]}>Done → Next</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.footerBtn, { backgroundColor: colors.green }]}
                onPress={() => { setDoneSteps(s => new Set([...s, step])); markCooked(recipe.id); }}>
                <Text style={[styles.footerBtnText, { color: 'white' }]}>✓ Finish</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: colors.bg,
    zIndex: 300,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 4 },
  backBtnText: { color: colors.textDim, fontSize: 22 },
  recipeName: { color: colors.text, fontWeight: '700', fontSize: 15 },
  recipeMeta: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  phaseTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface2,
    borderRadius: radius.full,
    padding: 4,
  },
  phaseTab: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  phaseTabActive: { backgroundColor: colors.accent },
  phaseTabText: { color: colors.textDim, fontSize: 11, fontWeight: '600' },
  phaseTabTextActive: { color: 'white' },
  body: { flex: 1, paddingHorizontal: spacing.lg },
  hint: { color: colors.textDim, fontSize: 13, marginTop: spacing.xl, marginBottom: spacing.xl },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  checkbox: {
    width: 24, height: 24, borderRadius: 6,
    backgroundColor: colors.surface2,
    borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
  ingName: { flex: 1, color: colors.text, fontWeight: '600', fontSize: 16 },
  ingQty: { color: colors.textDim, fontSize: 14 },
  toddlerNote: {
    marginTop: 24,
    padding: 16,
    backgroundColor: 'rgba(74,222,128,0.06)',
    borderWidth: 1, borderColor: 'rgba(74,222,128,0.2)',
    borderRadius: radius.md,
  },
  toddlerNoteTitle: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 6 },
  toddlerNoteText: { color: colors.textDim, fontSize: 14, lineHeight: 22 },
  startBtn: {
    backgroundColor: colors.accent, borderRadius: radius.md,
    padding: 14, alignItems: 'center', marginTop: 24,
  },
  startBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  progressRow: { flexDirection: 'row', marginTop: spacing.xxl, marginBottom: spacing.xxl },
  stepCounter: { color: colors.textDim, fontSize: 13, marginBottom: 12 },
  stepText: { color: colors.text, fontSize: 20, lineHeight: 32, fontWeight: '500', marginBottom: 8 },
  timerBox: {
    marginTop: 16, padding: 14,
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
  },
  timerDone: { borderColor: colors.green },
  timerRunning: { borderColor: colors.accent },
  timerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  timerDisplay: { color: colors.text, fontWeight: '700', fontSize: 28 },
  timerBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 14, paddingVertical: 6,
  },
  timerBtnText: { color: colors.textDim, fontSize: 13 },
  timerTrack: { height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  timerFill: { height: '100%', borderRadius: 2 },
  nextPreview: {
    marginTop: 24, padding: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.border,
  },
  nextLabel: { color: colors.textDim, fontSize: 11, fontWeight: '700', marginBottom: 6, letterSpacing: 1 },
  nextText: { color: colors.textDim, fontSize: 14, lineHeight: 21 },
  finishBanner: {
    marginTop: 24, padding: 24,
    backgroundColor: 'rgba(74,222,128,0.07)',
    borderRadius: radius.lg,
    borderWidth: 1, borderColor: 'rgba(74,222,128,0.2)',
    alignItems: 'center',
  },
  finishText: { color: colors.text, fontWeight: '700', fontSize: 18 },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerBtn: { flex: 1, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  footerGhost: { borderWidth: 1, borderColor: colors.border },
  footerPrimary: { backgroundColor: colors.accent, flex: 2 },
  footerBtnText: { fontSize: 16, fontWeight: '700' },
});
