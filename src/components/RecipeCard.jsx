import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme';

const MEAL_TYPE_ICONS = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' };
const MEAL_TYPE_COLORS = { breakfast: '#f59e0b', lunch: '#10b981', dinner: '#7c6ff7', snack: '#ec4899' };

function StarRating({ rating, count, onRate }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {stars.map(s => (
        <TouchableOpacity key={s} onPress={onRate ? () => onRate(s) : undefined} disabled={!onRate}>
          <Text style={{ fontSize: 16, color: s <= Math.round(rating || 0) ? '#facc15' : colors.border }}>★</Text>
        </TouchableOpacity>
      ))}
      {count > 0 && (
        <Text style={{ fontSize: 11, color: colors.textDim, marginLeft: 4 }}>
          {(rating || 0).toFixed(1)} ({count})
        </Text>
      )}
    </View>
  );
}

export { StarRating };

export default function RecipeCard({ recipe, selected, onClick, onAdd, onDiscard, onRate, planItemCount }) {
  const n = recipe.nutrition || {};
  const hasHazards = (recipe.choking_hazards || []).length > 0;
  const mealType = recipe.meal_type || 'dinner';
  const color = MEAL_TYPE_COLORS[mealType];

  return (
    <TouchableOpacity
      style={[styles.card, selected && styles.selected]}
      onPress={onClick}
      activeOpacity={0.85}
    >
      <View style={styles.topRow}>
        <Text style={styles.name} numberOfLines={2}>{recipe.name}</Text>
        <View style={[styles.badge, { backgroundColor: color + '20' }]}>
          <Text style={[styles.badgeText, { color }]}>
            {MEAL_TYPE_ICONS[mealType]} {mealType}
          </Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.meta}>🌍 {recipe.cuisine}</Text>
        <Text style={styles.meta}>⏱ {(recipe.prep_time_min || 0) + (recipe.cook_time_min || 0)}m</Text>
        {n.iron_mg > 3 && <Text style={[styles.meta, { color: colors.green }]}>🩸 Iron</Text>}
        {n.dha_mg > 50 && <Text style={[styles.meta, { color: colors.accent }]}>🐟 DHA</Text>}
      </View>

      <Text style={styles.desc} numberOfLines={2}>{recipe.description}</Text>

      <View style={styles.ratingRow}>
        <StarRating rating={recipe.star_rating} count={recipe.rating_count || 0} onRate={onRate} />
        {recipe.in_rotation === 0 && (
          <View style={styles.pausedBadge}>
            <Text style={styles.pausedText}>paused</Text>
          </View>
        )}
      </View>

      <View style={styles.footerRow}>
        {recipe.toddler_safe ? (
          <View style={styles.greenBadge}><Text style={styles.greenBadgeText}>👶 Toddler OK</Text></View>
        ) : (
          <View style={styles.redBadge}><Text style={styles.redBadgeText}>⚠️ Modify</Text></View>
        )}
        {hasHazards && (
          <View style={styles.yellowBadge}><Text style={styles.yellowBadgeText}>✂️ Prep</Text></View>
        )}
        {(recipe.tags || []).slice(0, 1).map(t => (
          <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
        ))}
      </View>

      {(onAdd || onDiscard) && (
        <View style={styles.actionRow}>
          {onAdd && (
            <TouchableOpacity
              style={[styles.addBtn, (planItemCount >= 35) && styles.disabled]}
              onPress={onAdd}
              disabled={planItemCount >= 35}
            >
              <Text style={styles.addBtnText}>+ Add to Week</Text>
            </TouchableOpacity>
          )}
          {onDiscard && (
            <TouchableOpacity style={styles.discardBtn} onPress={onDiscard}>
              <Text style={styles.discardBtnText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    margin: spacing.xs,
    flex: 1,
  },
  selected: {
    borderColor: colors.accent,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 6,
  },
  name: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  meta: {
    fontSize: 11,
    color: colors.textDim,
  },
  desc: {
    fontSize: 12,
    color: colors.textDim,
    lineHeight: 17,
    marginBottom: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  pausedBadge: {
    backgroundColor: 'rgba(248,113,113,0.1)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pausedText: {
    fontSize: 11,
    color: colors.red,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 10,
  },
  greenBadge: {
    backgroundColor: 'rgba(74,222,128,0.12)',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  greenBadgeText: { fontSize: 11, color: colors.green, fontWeight: '600' },
  redBadge: {
    backgroundColor: 'rgba(248,113,113,0.12)',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  redBadgeText: { fontSize: 11, color: colors.red, fontWeight: '600' },
  yellowBadge: {
    backgroundColor: 'rgba(250,204,21,0.12)',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  yellowBadgeText: { fontSize: 11, color: colors.yellow, fontWeight: '600' },
  tag: {
    backgroundColor: colors.surface2,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagText: { fontSize: 11, color: colors.textDim },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingVertical: 8,
    alignItems: 'center',
  },
  addBtnText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.4,
  },
  discardBtn: {
    backgroundColor: 'rgba(248,113,113,0.15)',
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardBtnText: {
    color: colors.red,
    fontSize: 14,
    fontWeight: '700',
  },
});
