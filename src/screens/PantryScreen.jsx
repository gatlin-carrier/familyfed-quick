import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
  TextInput, Modal,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';
import BarcodeScanner from '../components/BarcodeScanner';

const FOOD_CATEGORIES = [
  { key: 'produce',  label: '🥦 Produce' },
  { key: 'meat',     label: '🥩 Meat & Poultry' },
  { key: 'seafood',  label: '🐟 Seafood' },
  { key: 'dairy',    label: '🧀 Dairy & Eggs' },
  { key: 'pantry',   label: '🫙 Pantry & Dry Goods' },
  { key: 'frozen',   label: '🧊 Frozen' },
  { key: 'bakery',   label: '🍞 Bakery' },
];

const COMMON_UNITS = ['', 'g', 'kg', 'oz', 'lb', 'cup', 'tbsp', 'tsp', 'ml', 'L', 'can', 'bunch', 'head', 'piece', 'pkg'];

function AddFoodForm({ onAdd, prefill, onScanRequest }) {
  const [name, setName] = useState(prefill?.name || '');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('');
  const [category, setCategory] = useState(prefill?.category || 'pantry');
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showCatPicker, setShowCatPicker] = useState(false);

  useEffect(() => {
    if (prefill?.name) { setName(prefill.name); setCategory(prefill.category || 'pantry'); }
  }, [prefill]);

  function submit() {
    if (!name.trim()) return;
    onAdd({ ingredient_name: name.trim(), quantity: qty ? parseFloat(qty) : null, unit, category });
    setName(''); setQty(''); setUnit(''); setCategory('pantry');
  }

  return (
    <View style={styles.addForm}>
      <Text style={styles.formTitle}>Add Item</Text>
      <View style={styles.formRow}>
        <TextInput
          style={[styles.input, { flex: 2 }]}
          value={name}
          onChangeText={setName}
          placeholder="Item name"
          placeholderTextColor={colors.textDim}
        />
        <TextInput
          style={[styles.input, { width: 70 }]}
          value={qty}
          onChangeText={setQty}
          placeholder="Qty"
          placeholderTextColor={colors.textDim}
          keyboardType="numeric"
        />
      </View>
      <View style={styles.formRow}>
        <TouchableOpacity style={[styles.selector, { flex: 1 }]} onPress={() => setShowUnitPicker(true)}>
          <Text style={styles.selectorText}>{unit || 'Unit'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.selector, { flex: 2 }]} onPress={() => setShowCatPicker(true)}>
          <Text style={styles.selectorText} numberOfLines={1}>
            {FOOD_CATEGORIES.find(c => c.key === category)?.label || 'Category'}
          </Text>
        </TouchableOpacity>
        {onScanRequest && (
          <TouchableOpacity style={styles.scanBtn} onPress={onScanRequest}>
            <Text style={{ fontSize: 18 }}>📷</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.addBtn} onPress={submit} disabled={!name.trim()}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Unit picker */}
      {showUnitPicker && (
        <Modal visible transparent animationType="fade">
          <TouchableOpacity style={styles.pickerBackdrop} activeOpacity={1} onPress={() => setShowUnitPicker(false)}>
            <View style={styles.pickerBox}>
              <ScrollView>
                {COMMON_UNITS.map(u => (
                  <TouchableOpacity key={u} style={styles.pickerItem}
                    onPress={() => { setUnit(u); setShowUnitPicker(false); }}>
                    <Text style={[styles.pickerItemText, u === unit && { color: colors.accent }]}>{u || '— none —'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* Category picker */}
      {showCatPicker && (
        <Modal visible transparent animationType="fade">
          <TouchableOpacity style={styles.pickerBackdrop} activeOpacity={1} onPress={() => setShowCatPicker(false)}>
            <View style={styles.pickerBox}>
              {FOOD_CATEGORIES.map(c => (
                <TouchableOpacity key={c.key} style={styles.pickerItem}
                  onPress={() => { setCategory(c.key); setShowCatPicker(false); }}>
                  <Text style={[styles.pickerItemText, c.key === category && { color: colors.accent }]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>
      )}
    </View>
  );
}

export default function PantryScreen() {
  const [tab, setTab] = useState('food');
  const [food, setFood] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [freezer, setFreezer] = useState([]);
  const [newFreezerName, setNewFreezerName] = useState('');
  const [newFreezerServings, setNewFreezerServings] = useState('2');
  const [newEquipName, setNewEquipName] = useState('');
  const [newEquipNotes, setNewEquipNotes] = useState('');
  const [search, setSearch] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [scanPrefill, setScanPrefill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    Promise.all([loadFood(), loadEquipment(), loadFreezer()])
      .finally(() => setLoading(false));
  }, []);

  async function loadFood() {
    try { const res = await apiFetch('/api/pantry'); setFood(await res.json()); } catch {}
  }
  async function loadEquipment() {
    try { const res = await apiFetch('/api/equipment'); setEquipment(await res.json()); } catch {}
  }
  async function loadFreezer() {
    try { const res = await apiFetch('/api/freezer'); setFreezer(await res.json()); } catch {}
  }

  async function addFood(item) {
    const res = await apiFetch('/api/pantry', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item),
    });
    if (res.ok) { loadFood(); showToast(`Added ${item.ingredient_name}`); }
  }

  async function removeFood(id, name) {
    await apiFetch(`/api/pantry/${id}`, { method: 'DELETE' });
    setFood(f => f.filter(i => i.id !== id));
    showToast(`Removed ${name}`);
  }

  async function addEquipment() {
    if (!newEquipName.trim()) return;
    const res = await apiFetch('/api/equipment', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newEquipName.trim(), notes: newEquipNotes }),
    });
    if (res.ok) {
      loadEquipment();
      setNewEquipName(''); setNewEquipNotes('');
      showToast(`Added ${newEquipName}`);
    }
  }

  async function removeEquipment(id, name) {
    await apiFetch(`/api/equipment/${id}`, { method: 'DELETE' });
    setEquipment(e => e.filter(i => i.id !== id));
    showToast(`Removed ${name}`);
  }

  async function addFreezerItem() {
    if (!newFreezerName.trim()) return;
    await apiFetch('/api/freezer', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipe_name: newFreezerName.trim(), servings: parseInt(newFreezerServings) || 2 }),
    });
    setNewFreezerName(''); setNewFreezerServings('2');
    loadFreezer();
    showToast('Added to freezer');
  }

  async function removeFreezerItem(id, name) {
    await apiFetch(`/api/freezer/${id}`, { method: 'DELETE' });
    setFreezer(f => f.filter(i => i.id !== id));
    showToast(`Removed ${name}`);
  }

  const filteredFood = food.filter(i => !search || i.ingredient_name.toLowerCase().includes(search.toLowerCase()));
  const byCategory = {};
  for (const item of filteredFood) {
    const cat = item.category || 'pantry';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(item);
  }

  const filteredEquipment = equipment.filter(e => !search || e.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <View style={[styles.page, styles.center]}><ActivityIndicator color={colors.accent} size="large" /></View>;

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <View>
          <Text style={styles.pageTitle}>Pantry</Text>
          <Text style={styles.subtitle}>{food.length} food · {equipment.length} equipment</Text>
        </View>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search…"
          placeholderTextColor={colors.textDim}
        />
      </View>

      {/* Tab switcher */}
      <View style={styles.tabRow}>
        {[{ key: 'food', label: '🥫 Food' }, { key: 'freezer', label: '🧊 Freezer' }, { key: 'equipment', label: '🔧 Equipment' }].map(t => (
          <TouchableOpacity key={t.key} style={[styles.tabBtn, tab === t.key && styles.tabBtnActive]}
            onPress={() => setTab(t.key)}>
            <Text style={[styles.tabBtnText, tab === t.key && styles.tabBtnTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {tab === 'food' && (
          <View style={styles.tabContent}>
            <AddFoodForm
              onAdd={addFood}
              prefill={scanPrefill}
              onScanRequest={() => setShowScanner(true)}
            />
            {showScanner && (
              <BarcodeScanner
                onScanned={result => { setScanPrefill(result); setShowScanner(false); showToast(`Found: ${result.name}`); }}
                onClose={() => setShowScanner(false)}
              />
            )}
            {Object.keys(byCategory).length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={{ fontSize: 32, marginBottom: 10 }}>🫙</Text>
                <Text style={styles.emptyTitle}>Pantry is empty</Text>
                <Text style={styles.emptySubtitle}>Add staples — the shopping list will subtract them.</Text>
              </View>
            ) : (
              FOOD_CATEGORIES.filter(c => byCategory[c.key]?.length).map(cat => (
                <View key={cat.key} style={{ marginBottom: 20 }}>
                  <Text style={styles.catTitle}>{cat.label}</Text>
                  {byCategory[cat.key].map(item => (
                    <View key={item.id} style={styles.foodRow}>
                      <Text style={styles.foodName}>{item.ingredient_name}</Text>
                      <Text style={styles.foodQty}>
                        {item.quantity != null ? `${item.quantity} ${item.unit || ''}`.trim() : '—'}
                      </Text>
                      <TouchableOpacity onPress={() => removeFood(item.id, item.ingredient_name)}>
                        <Text style={styles.removeBtn}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ))
            )}
          </View>
        )}

        {tab === 'freezer' && (
          <View style={styles.tabContent}>
            <View style={styles.freezerForm}>
              <TextInput
                style={[styles.input, { flex: 2 }]}
                value={newFreezerName}
                onChangeText={setNewFreezerName}
                placeholder="Recipe name (e.g. Turkey Meatballs)"
                placeholderTextColor={colors.textDim}
              />
              <TextInput
                style={[styles.input, { width: 70 }]}
                value={newFreezerServings}
                onChangeText={setNewFreezerServings}
                placeholder="Srv"
                placeholderTextColor={colors.textDim}
                keyboardType="numeric"
              />
              <TouchableOpacity style={styles.addBtn} onPress={addFreezerItem} disabled={!newFreezerName.trim()}>
                <Text style={styles.addBtnText}>+ Freeze</Text>
              </TouchableOpacity>
            </View>

            {freezer.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={{ fontSize: 32, marginBottom: 10 }}>🧊</Text>
                <Text style={styles.emptyTitle}>Freezer is empty</Text>
                <Text style={styles.emptySubtitle}>Log batch-cooked meals you've frozen.</Text>
              </View>
            ) : (
              freezer.map(item => {
                const daysLeft = Math.ceil((new Date(item.use_by_date) - new Date()) / 86400000);
                const urgent = daysLeft <= 14;
                return (
                  <View key={item.id} style={[styles.freezerRow, urgent && { borderColor: 'rgba(250,204,21,0.3)' }]}>
                    <Text style={{ fontSize: 22 }}>🧊</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.freezerName}>{item.recipe_name}</Text>
                      <Text style={styles.freezerMeta}>
                        {item.servings} serving{item.servings !== 1 ? 's' : ''} · {item.frozen_date}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                      <Text style={[styles.freezerDays, { color: urgent ? colors.yellow : colors.textDim }]}>
                        {daysLeft > 0 ? `${daysLeft}d left` : 'Expired'}
                      </Text>
                      <Text style={{ color: colors.textDim, fontSize: 11 }}>use by {item.use_by_date}</Text>
                    </View>
                    <TouchableOpacity onPress={() => removeFreezerItem(item.id, item.recipe_name)}>
                      <Text style={styles.removeBtn}>✕</Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </View>
        )}

        {tab === 'equipment' && (
          <View style={styles.tabContent}>
            <View style={styles.freezerForm}>
              <TextInput
                style={[styles.input, { flex: 2 }]}
                value={newEquipName}
                onChangeText={setNewEquipName}
                placeholder="Equipment name"
                placeholderTextColor={colors.textDim}
              />
              <TextInput
                style={[styles.input, { flex: 2 }]}
                value={newEquipNotes}
                onChangeText={setNewEquipNotes}
                placeholder="Notes (optional)"
                placeholderTextColor={colors.textDim}
              />
              <TouchableOpacity style={styles.addBtn} onPress={addEquipment} disabled={!newEquipName.trim()}>
                <Text style={styles.addBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>

            {filteredEquipment.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={{ fontSize: 32, marginBottom: 10 }}>🔧</Text>
                <Text style={styles.emptyTitle}>No equipment logged</Text>
                <Text style={styles.emptySubtitle}>Add appliances and tools — Claude will suggest recipes that use them.</Text>
              </View>
            ) : (
              filteredEquipment.map(item => (
                <View key={item.id} style={styles.equipRow}>
                  <Text style={{ fontSize: 20 }}>🔧</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.equipName}>{item.name}</Text>
                    {item.notes && <Text style={styles.equipNotes}>{item.notes}</Text>}
                  </View>
                  <TouchableOpacity onPress={() => removeEquipment(item.id, item.name)}>
                    <Text style={styles.removeBtn}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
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
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md,
  },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 26 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  searchInput: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 13, padding: 10, width: 140,
  },
  tabRow: {
    flexDirection: 'row', gap: 4, backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    margin: spacing.lg, padding: 4,
  },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.accent },
  tabBtnText: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  tabBtnTextActive: { color: 'white' },
  tabContent: { paddingHorizontal: spacing.lg },
  addForm: { marginBottom: 20 },
  formTitle: { color: colors.textDim, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  formRow: { flexDirection: 'row', gap: 8, marginBottom: 8, flexWrap: 'wrap' },
  input: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: 10,
  },
  selector: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    padding: 10,
  },
  selectorText: { color: colors.text, fontSize: 13 },
  scanBtn: {
    backgroundColor: colors.surface2, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    padding: 10, alignItems: 'center', justifyContent: 'center',
  },
  addBtn: {
    backgroundColor: colors.accent, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: 'white', fontWeight: '700', fontSize: 13 },
  emptyCard: {
    alignItems: 'center', padding: 40,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
    marginBottom: 20,
  },
  emptyTitle: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  emptySubtitle: { color: colors.textDim, fontSize: 13, textAlign: 'center' },
  catTitle: { color: colors.textDim, fontWeight: '700', fontSize: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.6 },
  foodRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  foodName: { flex: 1, color: colors.text, fontWeight: '500', fontSize: 14 },
  foodQty: { color: colors.textDim, fontSize: 13 },
  removeBtn: { color: colors.textDim, fontSize: 16, paddingHorizontal: 6 },
  freezerForm: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 20 },
  freezerRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, marginBottom: 8,
  },
  freezerName: { color: colors.text, fontWeight: '600', fontSize: 14 },
  freezerMeta: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  freezerDays: { fontSize: 12, fontWeight: '600' },
  equipRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  equipName: { color: colors.text, fontWeight: '600', fontSize: 14 },
  equipNotes: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  pickerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 30 },
  pickerBox: {
    backgroundColor: '#1a1730', borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    maxHeight: 300,
  },
  pickerItem: { padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  pickerItemText: { color: colors.textDim, fontSize: 15 },
  toast: {
    position: 'absolute', bottom: 80, left: spacing.lg, right: spacing.lg,
    backgroundColor: 'rgba(30,27,48,0.97)', borderRadius: radius.md,
    paddingVertical: 12, paddingHorizontal: spacing.lg,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center',
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
