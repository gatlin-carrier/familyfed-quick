import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput,
  ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const REACTIONS = [
  { key: 'none',     label: 'No reaction',  color: colors.green,  bg: 'rgba(74,222,128,0.12)'  },
  { key: 'mild',     label: 'Mild',         color: colors.yellow, bg: 'rgba(250,204,21,0.12)'  },
  { key: 'moderate', label: 'Moderate',     color: '#f97316',     bg: 'rgba(249,115,22,0.12)'  },
  { key: 'severe',   label: 'Severe',       color: colors.red,    bg: 'rgba(248,113,113,0.12)' },
];

const QUICK_FOODS = [
  'Egg (scrambled)', 'Peanut butter', 'Avocado', 'Banana', 'Sweet potato',
  'Oatmeal', 'Yogurt (plain)', 'Salmon', 'Chicken', 'Lentils',
  'Blueberries', 'Broccoli', 'Cheese', 'Beef (ground)', 'Tofu',
];

function reactionInfo(key) {
  return REACTIONS.find(r => r.key === key) || REACTIONS[0];
}

export default function FirstFoodsScreen({ navigation }) {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newFood, setNewFood] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newReaction, setNewReaction] = useState('none');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch('/api/first-foods');
      setFoods(await res.json());
    } catch {}
    finally { setLoading(false); }
  }

  async function addFood() {
    if (!newFood.trim()) return;
    setSaving(true);
    await apiFetch('/api/first-foods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ food_name: newFood.trim(), date_tried: newDate, reaction: newReaction, notes: newNotes }),
    });
    const added = newFood;
    setNewFood(''); setNewNotes(''); setNewReaction('none');
    setShowAdd(false);
    setSaving(false);
    showToast(`${added} logged!`);
    load();
  }

  async function removeFood(id, name) {
    await apiFetch(`/api/first-foods/${id}`, { method: 'DELETE' });
    setFoods(f => f.filter(i => i.id !== id));
    showToast(`Removed ${name}`);
  }

  const filtered = filter === 'all' ? foods : foods.filter(f => f.reaction === filter);
  const counts = { none: 0, mild: 0, moderate: 0, severe: 0 };
  for (const f of foods) counts[f.reaction] = (counts[f.reaction] || 0) + 1;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>First Foods</Text>
          <Text style={styles.subtitle}>
            {foods.length} food{foods.length !== 1 ? 's' : ''} introduced
            {counts.severe > 0 ? ` · ${counts.severe} severe reaction${counts.severe > 1 ? 's' : ''}` : ''}
          </Text>
        </View>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowAdd(true)}>
          <Text style={styles.primaryBtnText}>+ Log Food</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Stats row */}
        <View style={styles.statsRow}>
          {REACTIONS.map(r => (
            <TouchableOpacity key={r.key} style={[styles.statCard, { borderColor: counts[r.key] > 0 ? r.color + '55' : colors.border }]}
              onPress={() => setFilter(filter === r.key ? 'all' : r.key)}>
              <Text style={[styles.statCount, { color: r.color }]}>{counts[r.key]}</Text>
              <Text style={styles.statLabel}>{r.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Add form */}
        {showAdd && (
          <View style={styles.addCard}>
            <Text style={styles.addTitle}>Log a new food</Text>

            <Text style={styles.quickPicksLabel}>Quick picks</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {QUICK_FOODS.map(f => (
                  <TouchableOpacity key={f} style={[styles.quickPick, newFood === f && styles.quickPickSelected]}
                    onPress={() => setNewFood(f)}>
                    <Text style={[styles.quickPickText, newFood === f && { color: colors.accent }]}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TextInput
              style={styles.input}
              value={newFood}
              onChangeText={setNewFood}
              placeholder="Food name"
              placeholderTextColor={colors.textDim}
            />
            <TextInput
              style={styles.input}
              value={newDate}
              onChangeText={setNewDate}
              placeholder="Date (YYYY-MM-DD)"
              placeholderTextColor={colors.textDim}
              keyboardType="numbers-and-punctuation"
            />

            <View style={styles.reactionRow}>
              {REACTIONS.map(r => (
                <TouchableOpacity key={r.key}
                  style={[styles.reactionBtn, { backgroundColor: newReaction === r.key ? r.bg : 'rgba(255,255,255,0.04)', borderColor: newReaction === r.key ? r.color + '55' : 'rgba(255,255,255,0.08)' }]}
                  onPress={() => setNewReaction(r.key)}>
                  <Text style={[styles.reactionBtnText, { color: newReaction === r.key ? r.color : colors.textDim }]}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.input, { marginBottom: 12 }]}
              value={newNotes}
              onChangeText={setNewNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={colors.textDim}
            />

            <View style={styles.addActionRow}>
              <TouchableOpacity style={styles.ghostBtn} onPress={() => setShowAdd(false)}>
                <Text style={styles.ghostBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, (!newFood.trim() || saving) && styles.disabled]}
                onPress={addFood}
                disabled={!newFood.trim() || saving}
              >
                <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Log Food'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={{ fontSize: 36, marginBottom: 12 }}>👶</Text>
            <Text style={styles.emptyTitle}>
              {filter === 'all' ? 'No foods logged yet' : `No ${reactionInfo(filter).label.toLowerCase()} reactions`}
            </Text>
            <Text style={styles.emptySubtitle}>Log each new food as you introduce it.</Text>
          </View>
        ) : (
          filtered.map(food => {
            const r = reactionInfo(food.reaction);
            return (
              <View key={food.id} style={styles.foodCard}>
                <View style={[styles.reactionDot, { backgroundColor: r.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{food.food_name}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
                    <Text style={styles.foodDate}>{food.date_tried}</Text>
                    <Text style={[styles.foodReaction, { color: r.color }]}>{r.label}</Text>
                  </View>
                  {food.notes && <Text style={styles.foodNotes}>{food.notes}</Text>}
                </View>
                <TouchableOpacity onPress={() => removeFood(food.id, food.food_name)}>
                  <Text style={styles.removeBtn}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md,
  },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  primaryBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 8 },
  primaryBtnText: { color: 'white', fontWeight: '600', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: spacing.lg, marginBottom: spacing.xl },
  statCard: {
    flex: 1, borderWidth: 1, borderRadius: radius.md,
    backgroundColor: colors.surface, padding: 12, alignItems: 'center',
  },
  statCount: { fontSize: 22, fontWeight: '700' },
  statLabel: { color: colors.textDim, fontSize: 11, marginTop: 2, textAlign: 'center' },
  addCard: {
    marginHorizontal: spacing.lg, marginBottom: 20,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: 'rgba(124,111,247,0.25)',
    borderRadius: radius.lg, padding: spacing.lg,
  },
  addTitle: { color: colors.text, fontWeight: '700', fontSize: 15, marginBottom: 14 },
  quickPicksLabel: { color: colors.textDim, fontSize: 12, marginBottom: 8 },
  quickPick: {
    backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 5,
  },
  quickPickSelected: { backgroundColor: 'rgba(124,111,247,0.2)', borderColor: 'rgba(124,111,247,0.4)' },
  quickPickText: { color: colors.textDim, fontSize: 12 },
  input: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md, marginBottom: 10,
  },
  reactionRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  reactionBtn: { flex: 1, padding: 8, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center' },
  reactionBtnText: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  addActionRow: { flexDirection: 'row', gap: 8 },
  ghostBtn: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' },
  ghostBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 14 },
  disabled: { opacity: 0.4 },
  center: { padding: 40, alignItems: 'center' },
  emptyCard: {
    marginHorizontal: spacing.lg, padding: 48, alignItems: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
  },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 8 },
  emptySubtitle: { color: colors.textDim, fontSize: 13, textAlign: 'center' },
  foodCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14,
    marginHorizontal: spacing.lg, marginBottom: 8,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
  },
  reactionDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5, flexShrink: 0 },
  foodName: { color: colors.text, fontWeight: '700', fontSize: 14 },
  foodDate: { color: colors.textDim, fontSize: 12 },
  foodReaction: { fontSize: 12, fontWeight: '600' },
  foodNotes: { color: colors.textDim, fontSize: 12, marginTop: 4, lineHeight: 18 },
  removeBtn: { color: colors.textDim, fontSize: 18, paddingHorizontal: 4 },
  toast: {
    position: 'absolute', bottom: 80, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
