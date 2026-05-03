import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
  Modal,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';
import RecipeModal from '../components/RecipeModal';
import PrepGuide from '../components/PrepGuide';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MEAL_SLOTS = [
  { key: 'breakfast', label: 'Breakfast', icon: '🌅', color: '#f59e0b' },
  { key: 'lunch',     label: 'Lunch',     icon: '☀️',  color: '#10b981' },
  { key: 'dinner',    label: 'Dinner',    icon: '🌙',  color: '#7c6ff7' },
  { key: 'snack',     label: 'Snack',     icon: '🍎',  color: '#ec4899' },
];

// Simple day/meal picker modal for assigning a slot
function SlotPicker({ item, plan, onAssign, onClose }) {
  return (
    <Modal visible animationType="slide" transparent>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.pickerModal} activeOpacity={1} onPress={() => {}}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Assign "{item.name}"</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.pickerClose}>×</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
            {DAYS.map((day, dayIdx) => (
              <View key={dayIdx}>
                <Text style={styles.pickerDayLabel}>{day}</Text>
                <View style={styles.pickerSlotRow}>
                  {MEAL_SLOTS.map(slot => {
                    const occupied = plan?.items?.some(
                      i => i.id !== item.id && i.day_of_week === dayIdx && i.meal_type === slot.key
                    );
                    return (
                      <TouchableOpacity
                        key={slot.key}
                        style={[styles.pickerSlotBtn, occupied && styles.pickerSlotOccupied]}
                        onPress={() => onAssign(item, dayIdx, slot.key)}
                        disabled={occupied}
                      >
                        <Text style={{ fontSize: 16 }}>{slot.icon}</Text>
                        <Text style={styles.pickerSlotText}>{slot.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export default function MealPlanScreen({ navigation }) {
  const [plan, setPlan] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPrepGuide, setShowPrepGuide] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => { loadPlan(); }, []);

  async function loadPlan() {
    setLoading(true);
    try {
      const res = await apiFetch('/api/meal-plans/current');
      const data = await res.json();
      setPlan(data);
    } finally {
      setLoading(false);
    }
  }

  async function removeItem(item) {
    await apiFetch(`/api/meal-plans/${plan.id}/items/${item.id}`, { method: 'DELETE' });
    showToast(`Removed "${item.name}"`);
    loadPlan();
  }

  async function assignSlot(item, day, mealType) {
    setAssigning(null);
    await apiFetch(`/api/meal-plans/${plan.id}/items/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day_of_week: day, meal_type: mealType, servings_adult: item.servings_adult, servings_toddler: item.servings_toddler }),
    });
    loadPlan();
  }

  async function generateShoppingList() {
    if (!plan?.items?.length) { showToast('Add some meals first'); return; }
    const res = await apiFetch('/api/shopping-lists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ meal_plan_id: plan.id }),
    });
    const data = await res.json();
    if (data.id) { showToast('Shopping list generated!'); navigation.navigate('Shopping'); }
  }

  if (loading) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const items = plan?.items || [];
  const unscheduled = items.filter(i => i.day_of_week == null || !i.meal_type);
  const scheduled = items.filter(i => i.day_of_week != null && i.meal_type);

  // Build grid
  const grid = {};
  for (const item of scheduled) {
    if (!grid[item.day_of_week]) grid[item.day_of_week] = {};
    grid[item.day_of_week][item.meal_type] = item;
  }

  const filledSlots = scheduled.length;

  // Batch prep hints
  const ingMap = {};
  for (const item of items) {
    for (const ing of (item.ingredients || [])) {
      const k = ing.name.toLowerCase();
      if (!ingMap[k]) ingMap[k] = [];
      if (!ingMap[k].includes(item.name)) ingMap[k].push(item.name);
    }
  }
  const shared = Object.entries(ingMap).filter(([, m]) => m.length > 1).slice(0, 5);

  return (
    <View style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Meal Plan</Text>
          <Text style={styles.subtitle}>{filledSlots} of 28 slots filled</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={styles.ghostBtn} onPress={() => setShowPrepGuide(true)} disabled={!items.length}>
            <Text style={[styles.ghostBtnText, !items.length && { opacity: 0.4 }]}>⚡ Prep</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.accentBtn} onPress={generateShoppingList} disabled={!items.length}>
            <Text style={[styles.accentBtnText, !items.length && { opacity: 0.4 }]}>🛒 List</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Unscheduled pool */}
        {unscheduled.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Unscheduled — tap to assign</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {unscheduled.map(item => (
                  <View key={item.id} style={styles.unscheduledCard}>
                    <Text style={[styles.unscheduledType, { color: MEAL_SLOTS.find(s => s.key === item.meal_type)?.color || colors.accent }]}>
                      {MEAL_SLOTS.find(s => s.key === item.meal_type)?.icon} {item.meal_type}
                    </Text>
                    <Text style={styles.unscheduledName} numberOfLines={2}>{item.name}</Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                      <TouchableOpacity style={styles.miniGhostBtn} onPress={() => setAssigning(item)}>
                        <Text style={styles.miniGhostBtnText}>Assign</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.miniDangerBtn} onPress={() => removeItem(item)}>
                        <Text style={styles.miniDangerBtnText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Week grid — horizontal scroll, each day is a column */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weekly Grid</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Day header row */}
              <View style={styles.gridHeaderRow}>
                <View style={styles.gridMealLabel} />
                {DAYS.map((d, i) => (
                  <View key={i} style={styles.gridDayHeader}>
                    <Text style={styles.gridDayText}>{d}</Text>
                  </View>
                ))}
              </View>
              {/* Meal rows */}
              {MEAL_SLOTS.map(slot => (
                <View key={slot.key} style={styles.gridRow}>
                  <View style={styles.gridMealLabel}>
                    <Text style={[styles.gridMealText, { color: slot.color }]}>{slot.icon}</Text>
                    <Text style={[styles.gridMealText, { color: slot.color, fontSize: 9 }]}>{slot.label}</Text>
                  </View>
                  {DAYS.map((day, dayIdx) => {
                    const cell = grid[dayIdx]?.[slot.key];
                    return (
                      <TouchableOpacity key={dayIdx} style={styles.gridCell}
                        onPress={cell ? () => setSelected(cell) : undefined}>
                        {cell ? (
                          <View style={styles.gridCellFilled}>
                            <Text style={styles.gridCellName} numberOfLines={2}>{cell.name}</Text>
                            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                              <TouchableOpacity onPress={() => setAssigning(cell)}>
                                <Text style={{ color: colors.textDim, fontSize: 10 }}>Move</Text>
                              </TouchableOpacity>
                              <TouchableOpacity onPress={() => removeItem(cell)}>
                                <Text style={{ color: colors.red, fontSize: 10 }}>✕</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <View style={styles.gridCellEmpty}>
                            <Text style={styles.gridCellPlus}>+</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Empty state */}
        {items.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={{ fontSize: 36, marginBottom: 12 }}>📅</Text>
            <Text style={styles.emptyTitle}>Nothing planned yet</Text>
            <Text style={styles.emptySubtitle}>Browse recipes and add them to your plan.</Text>
            <TouchableOpacity style={styles.accentBtn} onPress={() => navigation.navigate('Recipes')}>
              <Text style={styles.accentBtnText}>Browse Recipes</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Batch prep hints */}
        {shared.length > 0 && (
          <View style={[styles.card, styles.section, { borderColor: 'rgba(124,111,247,0.2)', backgroundColor: 'rgba(124,111,247,0.05)' }]}>
            <Text style={styles.batchTitle}>⚡ Batch Prep Opportunities</Text>
            {shared.map(([ing, meals]) => (
              <Text key={ing} style={styles.batchItem}>
                <Text style={{ fontWeight: '600' }}>{ing.charAt(0).toUpperCase() + ing.slice(1)}</Text>
                <Text style={{ color: colors.textDim }}> — {meals.join(', ')}</Text>
              </Text>
            ))}
          </View>
        )}
      </ScrollView>

      {assigning && (
        <SlotPicker
          item={assigning}
          plan={plan}
          onAssign={assignSlot}
          onClose={() => setAssigning(null)}
        />
      )}

      {selected && <RecipeModal recipe={selected} onClose={() => setSelected(null)} />}

      <PrepGuide
        visible={showPrepGuide}
        planId={plan?.id}
        onClose={() => setShowPrepGuide(false)}
      />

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
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md,
  },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  ghostBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  ghostBtnText: { color: colors.text, fontSize: 13, fontWeight: '500' },
  accentBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 8 },
  accentBtnText: { color: 'white', fontSize: 13, fontWeight: '600' },
  section: { paddingHorizontal: spacing.lg, marginBottom: spacing.xxl },
  sectionTitle: {
    color: colors.textDim, fontSize: 11, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 10,
  },
  unscheduledCard: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: 12, width: 140, minHeight: 90,
  },
  unscheduledType: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  unscheduledName: { color: colors.text, fontWeight: '600', fontSize: 13, lineHeight: 18 },
  miniGhostBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  miniGhostBtnText: { color: colors.textDim, fontSize: 11 },
  miniDangerBtn: {
    backgroundColor: 'rgba(248,113,113,0.12)', borderRadius: radius.sm,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  miniDangerBtnText: { color: colors.red, fontSize: 11, fontWeight: '700' },
  gridHeaderRow: { flexDirection: 'row', marginBottom: 2 },
  gridDayHeader: {
    width: 80, paddingVertical: 6,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    alignItems: 'center',
  },
  gridDayText: { color: colors.textDim, fontSize: 11, fontWeight: '700' },
  gridMealLabel: {
    width: 50, paddingRight: 4, paddingTop: 6,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    alignItems: 'center',
  },
  gridMealText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  gridRow: { flexDirection: 'row' },
  gridCell: {
    width: 80, minHeight: 64, padding: 4,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    borderLeftWidth: 1, borderLeftColor: colors.border,
  },
  gridCellFilled: {
    backgroundColor: colors.surface2, borderRadius: radius.sm,
    padding: 6, flex: 1,
  },
  gridCellName: { color: colors.text, fontSize: 10, fontWeight: '600', lineHeight: 14 },
  gridCellEmpty: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  gridCellPlus: { color: colors.border, fontSize: 20 },
  card: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg,
  },
  emptyCard: {
    margin: spacing.lg, alignItems: 'center', padding: 48,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
  },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 18, marginBottom: 8 },
  emptySubtitle: { color: colors.textDim, fontSize: 14, textAlign: 'center', marginBottom: 20 },
  batchTitle: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 10 },
  batchItem: { fontSize: 13, marginBottom: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  pickerModal: {
    backgroundColor: '#0E0B1E', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    maxHeight: '80%', borderWidth: 1, borderColor: colors.border, padding: spacing.lg,
  },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pickerTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  pickerClose: { color: colors.textDim, fontSize: 26 },
  pickerDayLabel: { color: colors.textDim, fontWeight: '700', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8, marginTop: 12 },
  pickerSlotRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pickerSlotBtn: {
    flex: 1, minWidth: 80,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.sm, padding: 10, alignItems: 'center', gap: 4,
  },
  pickerSlotOccupied: { opacity: 0.3 },
  pickerSlotText: { color: colors.textDim, fontSize: 11 },
  toast: {
    position: 'absolute', bottom: 80, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
