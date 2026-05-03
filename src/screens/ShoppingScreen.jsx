import React, { useState, useEffect } from 'react';
import {
  View, Text, SectionList, TouchableOpacity, StyleSheet, ActivityIndicator,
  Share,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const CATEGORY_LABELS = {
  produce:  '🥦 Produce',
  meat:     '🥩 Meat & Poultry',
  seafood:  '🐟 Seafood',
  dairy:    '🧀 Dairy & Eggs',
  frozen:   '🧊 Frozen',
  bakery:   '🍞 Bakery',
  pantry:   '🫙 Pantry & Dry Goods',
};

export default function ShoppingScreen({ navigation }) {
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    loadCurrentPlan();
  }, []);

  async function loadCurrentPlan() {
    try {
      const res = await apiFetch('/api/meal-plans/current');
      const plan = await res.json();
      setCurrentPlan(plan);
      if (plan?.id) {
        loadList(plan.id);
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }

  async function loadList(planId) {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/shopping-lists/for-plan/${planId}`);
      setList(await res.json());
    } catch {}
    finally { setLoading(false); }
  }

  async function generate() {
    if (!currentPlan?.id) { showToast('No active meal plan'); return; }
    setGenerating(true);
    try {
      await apiFetch('/api/shopping-lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meal_plan_id: currentPlan.id }),
      });
      loadList(currentPlan.id);
      showToast('Shopping list generated!');
    } catch {
      showToast('Failed to generate list');
    } finally {
      setGenerating(false);
    }
  }

  async function toggleItem(item) {
    const newChecked = !item.checked;
    await apiFetch(`/api/shopping-lists/${list.id}/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checked: newChecked }),
    });
    setList(l => ({
      ...l,
      items: l.items.map(i => i.id === item.id ? { ...i, checked: newChecked } : i),
    }));
  }

  async function shareList() {
    if (!list) return;
    try {
      const res = await apiFetch(`/api/shopping-lists/${list.id}/export`);
      const text = await res.text();
      await Share.share({ message: text });
    } catch {
      showToast('Failed to export list');
    }
  }

  if (loading) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (!currentPlan?.id) {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Shopping List</Text>
        </View>
        <View style={styles.emptyCard}>
          <Text style={{ fontSize: 36, marginBottom: 12 }}>🛒</Text>
          <Text style={styles.emptyTitle}>No active meal plan</Text>
          <Text style={styles.emptySubtitle}>Build a meal plan first, then generate your shopping list here.</Text>
          <TouchableOpacity style={styles.accentBtn} onPress={() => navigation.navigate('Plan')}>
            <Text style={styles.accentBtnText}>Go to Meal Plan</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!list) {
    return (
      <View style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Shopping List</Text>
        </View>
        <View style={styles.emptyCard}>
          <Text style={{ fontSize: 36, marginBottom: 12 }}>🛒</Text>
          <Text style={styles.emptyTitle}>No shopping list yet</Text>
          <Text style={styles.emptySubtitle}>Generate a shopping list from your meal plan.</Text>
          <TouchableOpacity style={styles.accentBtn} onPress={generate} disabled={generating}>
            <Text style={styles.accentBtnText}>{generating ? 'Generating...' : 'Generate Shopping List'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Group by category
  const grouped = {};
  for (const item of list.items) {
    const cat = item.category || 'pantry';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  }

  const sections = Object.entries(grouped).map(([cat, items]) => ({
    title: CATEGORY_LABELS[cat] || cat,
    data: items,
  }));

  const total = list.items.length;
  const checked = list.items.filter(i => i.checked).length;
  const allDone = total > 0 && checked === total;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Shopping List</Text>
          <Text style={styles.subtitle}>{checked}/{total} items checked</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={styles.ghostBtn} onPress={shareList}>
            <Text style={styles.ghostBtnText}>📋 Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.ghostBtn} onPress={generate} disabled={generating}>
            <Text style={styles.ghostBtnText}>{generating ? '…' : '🔄'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {allDone && (
        <View style={styles.allDoneCard}>
          <Text style={{ fontSize: 24, marginBottom: 6 }}>🎉</Text>
          <Text style={styles.allDoneText}>All done! Happy cooking.</Text>
        </View>
      )}

      <SectionList
        sections={sections}
        keyExtractor={item => String(item.id)}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>{title}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.shoppingItem, item.checked && styles.shoppingItemChecked]}
            onPress={() => toggleItem(item)}>
            <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
              {item.checked && <Text style={{ color: 'white', fontSize: 12 }}>✓</Text>}
            </View>
            <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
              {item.ingredient_name}
            </Text>
            <Text style={styles.itemQty}>
              {item.quantity ? `${item.quantity} ${item.unit || ''}`.trim() : ''}
            </Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingBottom: 100 }}
        stickySectionHeadersEnabled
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
    paddingHorizontal: 12, paddingVertical: 8,
  },
  ghostBtnText: { color: colors.text, fontSize: 13, fontWeight: '500' },
  accentBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 20, paddingVertical: 12, marginTop: 16 },
  accentBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  emptyCard: {
    margin: spacing.lg, alignItems: 'center', padding: 48,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
  },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 18, marginBottom: 8 },
  emptySubtitle: { color: colors.textDim, fontSize: 14, textAlign: 'center' },
  allDoneCard: {
    marginHorizontal: spacing.lg, marginBottom: 12,
    backgroundColor: 'rgba(74,222,128,0.08)', borderWidth: 1, borderColor: 'rgba(74,222,128,0.3)',
    borderRadius: radius.md, padding: 14, alignItems: 'center',
  },
  allDoneText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  sectionHeader: {
    backgroundColor: colors.bg, paddingHorizontal: spacing.lg,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  sectionHeaderText: { color: colors.textDim, fontWeight: '700', fontSize: 13 },
  shoppingItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: spacing.lg, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  shoppingItemChecked: { opacity: 0.5 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, flexShrink: 0,
    backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
  itemName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '500' },
  itemNameChecked: { textDecorationLine: 'line-through', color: colors.textDim },
  itemQty: { color: colors.textDim, fontSize: 13 },
  toast: {
    position: 'absolute', bottom: 80, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
