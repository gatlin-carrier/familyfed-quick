import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import ChildProfile from '../components/ChildProfile';
import AdultGoals from '../components/AdultGoals';

const MENU_ITEMS = [
  { id: 'allergens',    label: 'Allergen Tracker', icon: '🧪', screen: 'Allergens',    desc: 'Track allergen introduction' },
  { id: 'history',     label: 'Cook History',     icon: '📖', screen: 'History',      desc: 'View all cooked meals' },
  { id: 'firstfoods',  label: 'First Foods Log',  icon: '👶', screen: 'FirstFoods',   desc: 'Baby food introduction log' },
  { id: 'llmsettings', label: 'AI Model',         icon: '🤖', screen: 'LLMSettings',  desc: 'Configure AI provider' },
  { id: 'ntfy',        label: 'Notifications',    icon: '🔔', screen: 'NtfySettings', desc: 'Push notification settings' },
];

export default function MoreScreen({ navigation }) {
  const [showChildProfile, setShowChildProfile] = useState(false);
  const [showAdultGoals, setShowAdultGoals] = useState(false);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>More</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Nav items */}
        {MENU_ITEMS.map(item => (
          <TouchableOpacity
            key={item.id}
            style={styles.menuItem}
            onPress={() => navigation.navigate(item.screen)}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuDesc}>{item.desc}</Text>
            </View>
            <Text style={styles.menuChevron}>›</Text>
          </TouchableOpacity>
        ))}

        <View style={styles.divider} />

        {/* Modal openers */}
        <TouchableOpacity style={styles.menuItem} onPress={() => setShowAdultGoals(true)}>
          <Text style={styles.menuIcon}>💪</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>Adult Goals</Text>
            <Text style={styles.menuDesc}>Set your nutrition targets</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setShowChildProfile(true)}>
          <Text style={styles.menuIcon}>🧒</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>Child Profile</Text>
            <Text style={styles.menuDesc}>Update date of birth, view RDAs</Text>
          </View>
          <Text style={styles.menuChevron}>›</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* App info */}
        <View style={styles.infoSection}>
          <Text style={styles.infoTitle}>FamilyFed Quick</Text>
          <Text style={styles.infoVersion}>Version 1.0.0</Text>
          <Text style={styles.infoDesc}>
            A family meal planning companion with toddler nutrition tracking, recipe generation,
            and batch prep scheduling.
          </Text>
        </View>
      </ScrollView>

      <ChildProfile
        visible={showChildProfile}
        onClose={() => setShowChildProfile(false)}
        showToast={showToast}
      />

      <AdultGoals
        visible={showAdultGoals}
        onClose={() => setShowAdultGoals(false)}
        showToast={showToast}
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
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: spacing.lg, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  menuIcon: { fontSize: 22, width: 30, textAlign: 'center' },
  menuLabel: { color: colors.text, fontWeight: '600', fontSize: 15 },
  menuDesc: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  menuChevron: { color: colors.textDim, fontSize: 20, fontWeight: '300' },
  divider: { height: 8, backgroundColor: colors.surface2, marginVertical: 8 },
  infoSection: { padding: spacing.lg, marginTop: 8 },
  infoTitle: { color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 4 },
  infoVersion: { color: colors.textDim, fontSize: 12, marginBottom: 12 },
  infoDesc: { color: colors.textDim, fontSize: 13, lineHeight: 20 },
  toast: {
    position: 'absolute', bottom: 80, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
