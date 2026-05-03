import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';
import NutritionBar from '../components/NutritionBar';
import CookMode from '../components/CookMode';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MEAL_ICONS = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' };

function timeAgo(dateStr) {
  if (!dateStr) return null;
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export default function DashboardScreen({ navigation }) {
  const [nutrition, setNutrition] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cookingRecipe, setCookingRecipe] = useState(null);
  const [leftovers, setLeftovers] = useState([]);
  const [streak, setStreak] = useState(0);
  const [adultGoals, setAdultGoals] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [planRes, histRes, leftRes, streakRes, goalsRes] = await Promise.all([
        apiFetch('/api/meal-plans/current'),
        apiFetch('/api/cook-history?limit=5'),
        apiFetch('/api/leftovers'),
        apiFetch('/api/batch-streak'),
        apiFetch('/api/adult-goals'),
      ]);
      const plan = await planRes.json();
      const hist = await histRes.json();
      setCurrentPlan(plan);
      setHistory(hist);
      setLeftovers(await leftRes.json());
      const streakData = await streakRes.json();
      setStreak(streakData.streak || 0);
      setAdultGoals(await goalsRes.json());
      if (plan?.id) {
        const nutData = await apiFetch(`/api/meal-plans/${plan.id}/nutrition`).then(r => r.json());
        setNutrition(nutData);
      }
    } catch (e) {
      // silently fail; user will see empty state
    } finally {
      setLoading(false);
    }
  }

  const items = currentPlan?.items || [];
  const mealCount = items.length;

  const byDay = {};
  for (const item of items) {
    if (item.day_of_week != null) {
      if (!byDay[item.day_of_week]) byDay[item.day_of_week] = [];
      byDay[item.day_of_week].push(item);
    }
  }

  const todayIdx = new Date().getDay();
  const tonightMeals = byDay[todayIdx] || [];
  const tonightDinner = tonightMeals.find(m => m.meal_type === 'dinner') || tonightMeals[0];

  const warnings = [];
  if (nutrition) {
    if (nutrition.pct.iron_mg < 50) warnings.push({ level: 'red', text: '🩸 Iron critically low — add red meat or legumes' });
    else if (nutrition.pct.iron_mg < 75) warnings.push({ level: 'yellow', text: '🩸 Iron is low — add a lentil dish or lean beef' });
    if (nutrition.pct.dha_mg < 50) warnings.push({ level: 'red', text: '🐟 DHA critically low — add salmon or sardines' });
    else if (nutrition.pct.dha_mg < 75) warnings.push({ level: 'yellow', text: '🐟 DHA low — include oily fish this week' });
    if (nutrition.pct.calcium_mg < 75) warnings.push({ level: 'yellow', text: '🥛 Calcium low — add dairy or fortified foods' });
    if (nutrition.pct.vitamin_d_iu < 75) warnings.push({ level: 'yellow', text: '☀️ Vitamin D low — add eggs or fortified milk' });
  }
  if (items.some(i => (i.choking_hazards || []).length > 0)) {
    warnings.push({ level: 'yellow', text: '✂️ Some meals need toddler prep — check recipe notes' });
  }

  const expiringLeftovers = leftovers.filter(l => {
    const days = Math.ceil((new Date(l.use_by_date) - new Date()) / 86400000);
    return days <= 3;
  });

  if (cookingRecipe) {
    return <CookMode recipe={cookingRecipe} onClose={() => setCookingRecipe(null)} />;
  }

  if (loading) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>This Week</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.navigate('Plan')}>
            <Text style={styles.ghostBtnText}>Edit Plan</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tonight's meal */}
      {tonightDinner ? (
        <View style={styles.tonightCard}>
          <Text style={{ fontSize: 32 }}>🌙</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.tonightLabel}>Tonight</Text>
            <Text style={styles.tonightName}>{tonightDinner.name}</Text>
            <Text style={styles.tonightMeta}>
              {tonightDinner.cuisine} · {(tonightDinner.prep_time_min || 0) + (tonightDinner.cook_time_min || 0)} min
            </Text>
          </View>
          <TouchableOpacity style={styles.cookBtn} onPress={() => setCookingRecipe(tonightDinner)}>
            <Text style={styles.cookBtnText}>🍳 Cook</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.noMealCard}>
          <Text style={{ fontSize: 24 }}>📅</Text>
          <Text style={styles.noMealText}>No meal planned for today.</Text>
          <TouchableOpacity style={styles.ghostBtn} onPress={() => navigation.navigate('Plan')}>
            <Text style={styles.ghostBtnText}>Plan it</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Week grid */}
      <Text style={styles.sectionTitle}>Meal Plan</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.xxl }}>
        <View style={styles.weekGrid}>
          {DAYS.map((day, i) => {
            const dayMeals = byDay[i] || [];
            const isToday = i === todayIdx;
            return (
              <View key={i} style={[
                styles.dayCell,
                dayMeals.length > 0 && styles.dayCellHasMeal,
                isToday && styles.dayCellToday,
              ]}>
                <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>{day}</Text>
                {dayMeals.length > 0 ? (
                  dayMeals.map((meal, j) => (
                    <View key={j} style={{ marginTop: j === 0 ? 4 : 2 }}>
                      <Text style={styles.dayMealName} numberOfLines={2}>
                        {MEAL_ICONS[meal.meal_type]} {meal.name}
                      </Text>
                      {(meal.choking_hazards?.length > 0) && (
                        <View style={styles.prepBadge}><Text style={styles.prepBadgeText}>✂️ Prep</Text></View>
                      )}
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptySlot}>—</Text>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Nutrition */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Toddler Nutrition (weekly)</Text>
        {nutrition && mealCount > 0 ? (
          <>
            <NutritionBar label="Iron" value={nutrition.totals.iron_mg} max={nutrition.rdas.iron_mg} unit="mg" />
            <NutritionBar label="Calcium" value={nutrition.totals.calcium_mg} max={nutrition.rdas.calcium_mg} unit="mg" />
            <NutritionBar label="Vitamin D" value={nutrition.totals.vitamin_d_iu} max={nutrition.rdas.vitamin_d_iu} unit="IU" />
            <NutritionBar label="DHA/Omega-3" value={nutrition.totals.dha_mg} max={nutrition.rdas.dha_mg} unit="mg" />
            <NutritionBar label="Zinc" value={nutrition.totals.zinc_mg} max={nutrition.rdas.zinc_mg} unit="mg" />
            <NutritionBar label="Choline" value={nutrition.totals.choline_mg} max={nutrition.rdas.choline_mg} unit="mg" />
            <Text style={styles.nutritionNote}>Based on {mealCount} meal{mealCount !== 1 ? 's' : ''} planned</Text>
          </>
        ) : (
          <View>
            <Text style={styles.emptyText}>Add meals to your plan to see nutrition tracking.</Text>
            <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} onPress={() => navigation.navigate('Recipes')}>
              <Text style={styles.primaryBtnText}>Browse Recipes</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Alerts */}
      {warnings.length > 0 && (
        <View style={[styles.card, { borderColor: 'rgba(250,204,21,0.3)', marginTop: 12 }]}>
          <Text style={styles.sectionTitle}>Alerts</Text>
          {warnings.map((w, i) => (
            <Text key={i} style={{ color: w.level === 'red' ? colors.red : colors.yellow, fontSize: 13, marginBottom: 4 }}>
              {w.text}
            </Text>
          ))}
        </View>
      )}

      {/* Recently cooked */}
      {history.length > 0 && (
        <View style={[styles.card, { marginTop: 12 }]}>
          <Text style={styles.sectionTitle}>Recently Cooked</Text>
          {history.map(entry => (
            <View key={entry.id} style={styles.historyRow}>
              <Text style={{ fontSize: 16 }}>{MEAL_ICONS[entry.meal_type] || '🍽️'}</Text>
              <Text style={styles.historyName}>{entry.name}</Text>
              <Text style={styles.historyTime}>{timeAgo(entry.cooked_at)}</Text>
            </View>
          ))}
          <TouchableOpacity onPress={() => navigation.navigate('More', { screen: 'History' })}>
            <Text style={styles.viewAllBtn}>View all →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Leftovers expiring soon */}
      {expiringLeftovers.length > 0 && (
        <View style={[styles.card, { borderColor: 'rgba(249,115,22,0.35)', marginTop: 12 }]}>
          <Text style={styles.sectionTitle}>⏰ Use Up Soon</Text>
          {expiringLeftovers.map(l => {
            const days = Math.ceil((new Date(l.use_by_date) - new Date()) / 86400000);
            return (
              <View key={l.id} style={styles.leftoverRow}>
                <Text style={styles.leftoverName}>{l.recipe_name}</Text>
                <Text style={[styles.leftoverDays, { color: days <= 1 ? colors.red : colors.yellow }]}>
                  {days <= 0 ? 'Today!' : days === 1 ? 'Tomorrow' : `${days}d`}
                </Text>
                <Text style={styles.leftoverServings}>{l.servings_remaining} srv left</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Streak */}
      {streak > 0 && (
        <View style={[styles.card, { borderColor: 'rgba(74,222,128,0.2)', backgroundColor: 'rgba(74,222,128,0.04)', marginTop: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ fontSize: 28 }}>🔥</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.streakTitle}>{streak}-week streak</Text>
              <Text style={styles.streakSub}>Batch prep consistency</Text>
            </View>
            <Text style={styles.streakKeep}>KEEP IT UP</Text>
          </View>
        </View>
      )}

      {/* Adult nutrition */}
      {nutrition?.adult_totals && adultGoals?.calories && (
        <View style={[styles.card, { marginTop: 12 }]}>
          <Text style={styles.sectionTitle}>Your Nutrition (weekly avg)</Text>
          {[
            { label: 'Calories', actual: nutrition.adult_totals.calories, goal: adultGoals.calories * 7, unit: 'kcal' },
            { label: 'Protein', actual: nutrition.adult_totals.protein_g, goal: adultGoals.protein_g * 7, unit: 'g' },
            { label: 'Iron', actual: nutrition.adult_totals.iron_mg, goal: adultGoals.iron_mg * 7, unit: 'mg' },
            { label: 'Omega-3', actual: nutrition.adult_totals.dha_mg, goal: adultGoals.dha_mg * 7, unit: 'mg' },
          ].filter(r => r.goal > 0).map(row => {
            const pct = Math.min(100, Math.round((row.actual / row.goal) * 100));
            const barColor = pct >= 90 ? colors.green : pct >= 65 ? colors.yellow : colors.red;
            return (
              <View key={row.label} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                  <Text style={{ color: colors.textDim, fontSize: 12 }}>{row.label}</Text>
                  <Text style={{ fontWeight: '600', fontSize: 12, color: barColor }}>
                    {Math.round(row.actual)}<Text style={{ color: colors.textDim, fontWeight: '400' }}>/{Math.round(row.goal)} {row.unit}</Text>
                  </Text>
                </View>
                <View style={{ height: 4, backgroundColor: colors.surface2, borderRadius: 2, overflow: 'hidden' }}>
                  <View style={{ height: '100%', width: `${pct}%`, backgroundColor: barColor, borderRadius: 2 }} />
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Quick actions */}
      <View style={[styles.card, { marginTop: 12 }]}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        {[
          { label: '🍽️ Generate new meal options', screen: 'Recipes' },
          { label: '📅 Build this week\'s plan', screen: 'Plan' },
          { label: '🛒 View shopping list', screen: 'Shopping' },
          { label: '👶 First foods log', screen: 'FirstFoods' },
          { label: '🧪 Allergen tracker', screen: 'Allergens' },
        ].map(({ label, screen }) => (
          <TouchableOpacity key={label} style={styles.quickActionBtn}
            onPress={() => {
              if (screen === 'FirstFoods' || screen === 'Allergens') {
                navigation.navigate('More', { screen });
              } else {
                navigation.navigate(screen);
              }
            }}>
            <Text style={styles.quickActionText}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Week summary */}
      <View style={[styles.card, { marginTop: 12, marginBottom: 24 }]}>
        <Text style={styles.sectionTitle}>Week Summary</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text style={{ color: colors.textDim, fontSize: 14 }}>Meals planned:</Text>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{mealCount}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.textDim, fontSize: 14 }}>Status:</Text>
          <View style={[styles.statusBadge,
            mealCount >= 5 ? { backgroundColor: 'rgba(74,222,128,0.12)' } :
            mealCount > 0 ? { backgroundColor: 'rgba(250,204,21,0.12)' } :
            { backgroundColor: 'rgba(248,113,113,0.12)' }
          ]}>
            <Text style={[styles.statusBadgeText,
              mealCount >= 5 ? { color: colors.green } :
              mealCount > 0 ? { color: colors.yellow } :
              { color: colors.red }
            ]}>
              {mealCount >= 5 ? 'Complete' : mealCount > 0 ? 'In progress' : 'Empty'}
            </Text>
          </View>
        </View>
        {streak > 0 && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <Text style={{ color: colors.textDim, fontSize: 14 }}>Streak:</Text>
            <Text style={{ color: colors.green, fontWeight: '700', fontSize: 14 }}>🔥 {streak} weeks</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  center: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: colors.textDim, marginTop: 12, fontSize: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  ghostBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  ghostBtnText: { color: colors.text, fontSize: 13, fontWeight: '500' },
  tonightCard: {
    backgroundColor: 'rgba(124,111,247,0.05)',
    borderWidth: 1, borderColor: 'rgba(124,111,247,0.25)',
    borderRadius: radius.lg, padding: spacing.lg,
    flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: spacing.xxl,
  },
  tonightLabel: { color: colors.accent, fontWeight: '700', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  tonightName: { color: colors.text, fontWeight: '700', fontSize: 17 },
  tonightMeta: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  cookBtn: {
    backgroundColor: colors.accent, borderRadius: radius.sm,
    paddingHorizontal: 16, paddingVertical: 8, flexShrink: 0,
  },
  cookBtnText: { color: 'white', fontSize: 13, fontWeight: '600' },
  noMealCard: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: spacing.lg,
    flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.xxl,
  },
  noMealText: { flex: 1, color: colors.textDim, fontSize: 14 },
  sectionTitle: {
    color: colors.textDim, fontSize: 11, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 10,
  },
  weekGrid: { flexDirection: 'row', gap: 6 },
  dayCell: {
    width: 90,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: 8,
    minHeight: 80,
  },
  dayCellHasMeal: { borderColor: 'rgba(255,255,255,0.15)' },
  dayCellToday: { borderColor: colors.accent, backgroundColor: 'rgba(124,111,247,0.06)' },
  dayLabel: { color: colors.textDim, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  dayLabelToday: { color: colors.accent, fontWeight: '800' },
  dayMealName: { color: colors.text, fontSize: 11, lineHeight: 15 },
  emptySlot: { color: colors.border, fontSize: 14, marginTop: 8, textAlign: 'center' },
  prepBadge: {
    backgroundColor: 'rgba(250,204,21,0.12)', borderRadius: radius.full,
    paddingHorizontal: 6, paddingVertical: 1, alignSelf: 'flex-start', marginTop: 2,
  },
  prepBadgeText: { color: colors.yellow, fontSize: 9, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: spacing.lg,
  },
  nutritionNote: { color: colors.textDim, fontSize: 13, marginTop: 8 },
  emptyText: { color: colors.textDim, fontSize: 14, lineHeight: 21 },
  primaryBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  historyName: { flex: 1, color: colors.text, fontWeight: '600', fontSize: 13 },
  historyTime: { color: colors.textDim, fontSize: 11 },
  viewAllBtn: { color: colors.accent, fontSize: 12, marginTop: 4 },
  leftoverRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  leftoverName: { flex: 1, color: colors.text, fontWeight: '600', fontSize: 13 },
  leftoverDays: { fontWeight: '600', fontSize: 13, marginRight: 8 },
  leftoverServings: { color: colors.textDim, fontSize: 12 },
  streakTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  streakSub: { color: colors.textDim, fontSize: 12, marginTop: 1 },
  streakKeep: { color: colors.green, fontWeight: '700', fontSize: 11 },
  quickActionBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    padding: spacing.md, marginBottom: 8,
  },
  quickActionText: { color: colors.text, fontSize: 14 },
  statusBadge: { borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  statusBadgeText: { fontSize: 13, fontWeight: '600' },
});
