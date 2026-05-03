import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';
import RecipeCard from '../components/RecipeCard';
import RecipeModal from '../components/RecipeModal';
import GeneratePanel from '../components/GeneratePanel';

const MEAL_TYPES = [
  { key: '', label: 'All' },
  { key: 'breakfast', label: '🌅 Breakfast' },
  { key: 'lunch', label: '☀️ Lunch' },
  { key: 'dinner', label: '🌙 Dinner' },
  { key: 'snack', label: '🍎 Snacks' },
];

const SORT_OPTIONS = [
  { key: 'created_at', label: 'Newest' },
  { key: 'recommended', label: '⭐ Recommended' },
  { key: 'rating', label: 'Top Rated' },
];

export default function RecipesScreen({ navigation }) {
  const [recipes, setRecipes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [filter, setFilter] = useState({ meal_type: '', sort: 'recommended' });
  const [planItemCount, setPlanItemCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [showSortPicker, setShowSortPicker] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    loadCurrentPlan();
    loadRecipes();
  }, []);

  useEffect(() => {
    loadRecipes();
  }, [filter]);

  async function loadCurrentPlan() {
    try {
      const res = await apiFetch('/api/meal-plans/current');
      const plan = await res.json();
      setCurrentPlan(plan);
      if (plan?.items) setPlanItemCount(plan.items.length);
    } catch {}
  }

  async function loadRecipes() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter.meal_type) params.set('meal_type', filter.meal_type);
      if (filter.sort) params.set('sort', filter.sort);
      const res = await apiFetch('/api/recipes?' + params);
      setRecipes(await res.json());
    } catch {}
    finally { setLoading(false); }
  }

  async function addToPlan(recipe) {
    if (!currentPlan?.id) { showToast('No active plan — go to Meal Plan tab'); return; }
    await apiFetch(`/api/meal-plans/${currentPlan.id}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipe_id: recipe.id, meal_type: recipe.meal_type, servings_adult: 2, servings_toddler: 1 }),
    });
    setPlanItemCount(c => c + 1);
    showToast(`Added "${recipe.name}" to this week`);
    loadRecipes();
  }

  async function rateRecipe(recipe, stars) {
    const res = await apiFetch(`/api/recipes/${recipe.id}/rate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stars }),
    });
    const data = await res.json();
    setRecipes(rs => rs.map(r => r.id === recipe.id
      ? { ...r, star_rating: data.star_rating, rating_count: data.rating_count, in_rotation: data.in_rotation }
      : r));
    showToast(`Rated "${recipe.name}" ${stars}★`);
  }

  async function toggleRotation(recipe) {
    const newState = recipe.in_rotation ? 0 : 1;
    await apiFetch(`/api/recipes/${recipe.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ in_rotation: newState }),
    });
    setRecipes(rs => rs.map(r => r.id === recipe.id ? { ...r, in_rotation: newState } : r));
    showToast(newState ? `"${recipe.name}" back in rotation` : `"${recipe.name}" paused`);
  }

  async function discard(recipe) {
    await apiFetch(`/api/recipes/${recipe.id}`, { method: 'DELETE' });
    setRecipes(rs => rs.filter(r => r.id !== recipe.id));
    showToast('Recipe deleted');
  }

  const renderRecipe = ({ item, index }) => {
    // For 2-column layout, skip every other item in left column
    if (index % 2 !== 0) return null; // handled by FlatList numColumns
    return (
      <RecipeCard
        recipe={item}
        selected={selected?.id === item.id}
        onClick={() => setSelected(item)}
        onAdd={() => addToPlan(item)}
        onDiscard={() => discard(item)}
        onRate={(stars) => rateRecipe(item, stars)}
        planItemCount={planItemCount}
      />
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Recipes</Text>
        <TouchableOpacity style={styles.generateBtn} onPress={() => setShowGenerate(true)}>
          <Text style={styles.generateBtnText}>✨ Generate</Text>
        </TouchableOpacity>
      </View>

      {/* Meal type filter chips */}
      <View style={styles.filterRow}>
        {MEAL_TYPES.map(mt => (
          <TouchableOpacity
            key={mt.key}
            style={[styles.filterChip, filter.meal_type === mt.key && styles.filterChipActive]}
            onPress={() => setFilter(f => ({ ...f, meal_type: mt.key }))}
          >
            <Text style={[styles.filterChipText, filter.meal_type === mt.key && styles.filterChipTextActive]}>
              {mt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sort picker row */}
      <View style={styles.sortRow}>
        <TouchableOpacity style={styles.sortBtn} onPress={() => setShowSortPicker(s => !s)}>
          <Text style={styles.sortBtnText}>
            {SORT_OPTIONS.find(s => s.key === filter.sort)?.label || 'Sort'} ▾
          </Text>
        </TouchableOpacity>
        <Text style={styles.recipeCount}>{recipes.length} recipe{recipes.length !== 1 ? 's' : ''}</Text>
      </View>

      {showSortPicker && (
        <View style={styles.sortDropdown}>
          {SORT_OPTIONS.map(s => (
            <TouchableOpacity key={s.key} style={styles.sortOption}
              onPress={() => { setFilter(f => ({ ...f, sort: s.key })); setShowSortPicker(false); }}>
              <Text style={[styles.sortOptionText, filter.sort === s.key && { color: colors.accent, fontWeight: '700' }]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : recipes.length === 0 ? (
        <View style={[styles.card, styles.emptyCard]}>
          <Text style={{ fontSize: 40, marginBottom: 16 }}>🍽️</Text>
          <Text style={styles.emptyTitle}>No recipes yet</Text>
          <Text style={styles.emptySubtitle}>Generate meal options with Claude AI to get started.</Text>
          <TouchableOpacity style={styles.accentBtn} onPress={() => setShowGenerate(true)}>
            <Text style={styles.accentBtnText}>✨ Generate Recipes</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={recipes}
          numColumns={2}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => (
            <RecipeCard
              recipe={item}
              selected={selected?.id === item.id}
              onClick={() => setSelected(item)}
              onAdd={() => addToPlan(item)}
              onDiscard={() => discard(item)}
              onRate={(stars) => rateRecipe(item, stars)}
              planItemCount={planItemCount}
            />
          )}
          contentContainerStyle={{ padding: spacing.xs, paddingBottom: 100 }}
          columnWrapperStyle={{ gap: 0 }}
        />
      )}

      {selected && (
        <RecipeModal
          recipe={selected}
          onClose={() => setSelected(null)}
          onRate={(stars) => rateRecipe(selected, stars)}
          onToggleRotation={() => toggleRotation(selected)}
        />
      )}

      <GeneratePanel
        visible={showGenerate}
        onClose={() => setShowGenerate(false)}
        onGenerated={(data) => {
          setShowGenerate(false);
          showToast(`Generated ${data.generated} recipes`);
          loadRecipes();
        }}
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
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md,
  },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  generateBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 8 },
  generateBtnText: { color: 'white', fontSize: 13, fontWeight: '600' },
  filterRow: {
    flexDirection: 'row', paddingHorizontal: spacing.lg, gap: 6, marginBottom: spacing.sm,
    flexWrap: 'wrap',
  },
  filterChip: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.full,
    paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.surface,
  },
  filterChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterChipText: { color: colors.textDim, fontSize: 13, fontWeight: '500' },
  filterChipTextActive: { color: 'white' },
  sortRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, marginBottom: spacing.sm,
  },
  sortBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.surface,
  },
  sortBtnText: { color: colors.textDim, fontSize: 13 },
  recipeCount: { color: colors.textDim, fontSize: 13 },
  sortDropdown: {
    marginHorizontal: spacing.lg, backgroundColor: '#1a1730', borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.border, marginBottom: 8,
  },
  sortOption: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  sortOptionText: { color: colors.textDim, fontSize: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: spacing.lg,
  },
  emptyCard: {
    margin: spacing.lg, alignItems: 'center', padding: 48,
  },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 18, marginBottom: 8 },
  emptySubtitle: { color: colors.textDim, fontSize: 14, textAlign: 'center', marginBottom: 24 },
  accentBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 20, paddingVertical: 12 },
  accentBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  toast: {
    position: 'absolute', bottom: 80, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
