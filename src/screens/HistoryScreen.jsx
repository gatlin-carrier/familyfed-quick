import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const MEAL_ICONS = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' };

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export default function HistoryScreen() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/cook-history?limit=50')
      .then(r => r.json())
      .then(data => { setHistory(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Cook History</Text>
        <Text style={styles.subtitle}>{history.length} sessions logged</Text>
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={{ fontSize: 36, marginBottom: 12 }}>📖</Text>
          <Text style={styles.emptyTitle}>No cook history yet</Text>
          <Text style={styles.emptySubtitle}>When you finish a recipe in Cook Mode, it gets logged here.</Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={item => String(item.id)}
          renderItem={({ item: entry }) => (
            <View style={styles.historyRow}>
              <Text style={styles.historyIcon}>{MEAL_ICONS[entry.meal_type] || '🍽️'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.historyName}>{entry.name}</Text>
                <Text style={styles.historyMeta}>
                  {entry.cuisine} · {(entry.prep_time_min || 0) + (entry.cook_time_min || 0)} min
                  {entry.notes ? ` · ${entry.notes}` : ''}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.historyTime}>{timeAgo(entry.cooked_at)}</Text>
                <Text style={styles.historyCount}>cooked {entry.cook_count}×</Text>
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md,
  },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  emptyCard: {
    margin: spacing.lg, padding: 48, alignItems: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
  },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 8 },
  emptySubtitle: { color: colors.textDim, fontSize: 13, textAlign: 'center' },
  historyRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.lg, paddingVertical: 12,
  },
  historyIcon: { fontSize: 24, width: 32, textAlign: 'center', flexShrink: 0 },
  historyName: { color: colors.text, fontWeight: '600', fontSize: 14 },
  historyMeta: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  historyTime: { color: colors.textDim, fontSize: 13 },
  historyCount: { color: colors.border, fontSize: 11, marginTop: 2 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: spacing.lg },
});
