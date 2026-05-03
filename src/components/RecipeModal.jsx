import React, { useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import CookMode from './CookMode';

export default function RecipeModal({ recipe, onClose, onRate, onToggleRotation }) {
  const [cooking, setCooking] = useState(false);

  if (!recipe) return null;

  if (cooking) {
    return (
      <Modal visible animationType="slide">
        <CookMode recipe={recipe} onClose={() => setCooking(false)} />
      </Modal>
    );
  }

  const n = recipe.nutrition || {};
  const nutritionRows = [
    ['Calories', n.calories, 'kcal'],
    ['Protein', n.protein_g, 'g'],
    ['Fat', n.fat_g, 'g'],
    ['Carbs', n.carbs_g, 'g'],
    ['Iron', n.iron_mg, 'mg'],
    ['Calcium', n.calcium_mg, 'mg'],
    ['DHA', n.dha_mg, 'mg'],
    ['Vit D', n.vitamin_d_iu, 'IU'],
  ];

  return (
    <Modal visible={!!recipe} animationType="slide" transparent>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.modal} activeOpacity={1} onPress={() => {}}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{recipe.name}</Text>
              <Text style={styles.subtitle}>
                {recipe.cuisine} · {(recipe.prep_time_min || 0) + (recipe.cook_time_min || 0)} min total
              </Text>
            </View>
            <TouchableOpacity style={styles.cookBtn} onPress={() => setCooking(true)}>
              <Text style={styles.cookBtnText}>🍳 Cook</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 32 }}>
            <Text style={styles.desc}>{recipe.description}</Text>

            {/* Ingredients */}
            <Text style={styles.sectionTitle}>Ingredients (serves {recipe.servings_adult} adults)</Text>
            {(recipe.ingredients || []).map((ing, i) => (
              <Text key={i} style={styles.listItem}>• {ing.quantity} {ing.unit} {ing.name}</Text>
            ))}

            {/* Instructions */}
            <Text style={styles.sectionTitle}>Instructions</Text>
            {(recipe.instructions || []).map((stepText, i) => (
              <View key={i} style={styles.stepRow}>
                <Text style={styles.stepNum}>{i + 1}.</Text>
                <Text style={styles.stepText}>{stepText}</Text>
              </View>
            ))}

            {/* Toddler notes */}
            {recipe.toddler_notes && (
              <View style={styles.toddlerCard}>
                <Text style={styles.toddlerTitle}>👶 For your toddler</Text>
                <Text style={styles.toddlerText}>{recipe.toddler_notes}</Text>
                {(recipe.choking_hazards || []).length > 0 && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={styles.hazardTitle}>✂️ Preparation needed:</Text>
                    {recipe.choking_hazards.map((h, i) => (
                      <Text key={i} style={styles.hazardItem}>• {h}</Text>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Batch prep */}
            {recipe.batch_prep_notes && (
              <View style={styles.batchCard}>
                <Text style={styles.batchTitle}>⚡ Batch Prep Tip</Text>
                <Text style={styles.batchText}>{recipe.batch_prep_notes}</Text>
              </View>
            )}

            {/* Nutrition grid */}
            <Text style={styles.sectionTitle}>Nutrition (per adult serving)</Text>
            <View style={styles.nutritionGrid}>
              {nutritionRows.map(([label, val, unit]) => (
                <View key={label} style={styles.nutritionCell}>
                  <Text style={styles.nutritionVal}>{val ?? '—'}</Text>
                  <Text style={styles.nutritionLabel}>{label} {unit}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#0E0B1E',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '92%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 18, lineHeight: 24 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 4 },
  cookBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexShrink: 0,
  },
  cookBtnText: { color: 'white', fontWeight: '600', fontSize: 13 },
  closeBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  closeBtnText: { color: colors.textDim, fontSize: 26, lineHeight: 28 },
  body: { paddingHorizontal: spacing.lg },
  desc: { color: colors.textDim, fontSize: 14, lineHeight: 21, marginVertical: 16 },
  sectionTitle: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  listItem: { color: colors.text, fontSize: 14, marginBottom: 4, lineHeight: 20 },
  stepRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  stepNum: { color: colors.accent, fontWeight: '700', fontSize: 14, minWidth: 20 },
  stepText: { color: colors.text, fontSize: 14, lineHeight: 21, flex: 1 },
  toddlerCard: {
    backgroundColor: 'rgba(74,222,128,0.05)',
    borderWidth: 1, borderColor: 'rgba(74,222,128,0.2)',
    borderRadius: radius.md, padding: 14, marginTop: 16,
  },
  toddlerTitle: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 6 },
  toddlerText: { color: colors.textDim, fontSize: 13, lineHeight: 20 },
  hazardTitle: { color: colors.yellow, fontWeight: '600', fontSize: 13, marginBottom: 4 },
  hazardItem: { color: colors.yellow, fontSize: 13 },
  batchCard: {
    backgroundColor: 'rgba(124,111,247,0.05)',
    borderWidth: 1, borderColor: 'rgba(124,111,247,0.2)',
    borderRadius: radius.md, padding: 14, marginTop: 12,
  },
  batchTitle: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 6 },
  batchText: { color: colors.textDim, fontSize: 13, lineHeight: 20 },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  nutritionCell: {
    width: '23%',
    backgroundColor: colors.surface2,
    borderRadius: radius.sm,
    padding: 10,
    alignItems: 'center',
  },
  nutritionVal: { color: colors.text, fontWeight: '700', fontSize: 16 },
  nutritionLabel: { color: colors.textDim, fontSize: 10, marginTop: 2, textAlign: 'center' },
});
