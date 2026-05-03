import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator,
} from 'react-native';
import { colors, radius, spacing } from '../theme';
import { apiFetch } from '../api';

const PROVIDERS = [
  { key: 'anthropic', label: 'Claude (Anthropic)',    needsKey: true,  defaultModel: 'claude-haiku-4-5-20251001' },
  { key: 'openai',    label: 'OpenAI',                needsKey: true,  defaultModel: 'gpt-4o-mini' },
  { key: 'google',    label: 'Google Gemini',         needsKey: true,  defaultModel: 'gemini-1.5-flash' },
  { key: 'ollama',    label: 'Ollama (local)',         needsKey: false, defaultModel: 'gemma3:12b' },
  { key: 'lmstudio',  label: 'LM Studio (local)',     needsKey: false, defaultModel: 'local-model' },
  { key: 'custom',    label: 'Custom (OpenAI-compat)', needsKey: false, defaultModel: '' },
];

const PROVIDER_COLORS = {
  anthropic: '#c97a5c', openai: '#10b981', google: '#4285f4',
  ollama: '#7c6ff7', lmstudio: '#f59e0b', custom: '#8b91b5',
};

const BLANK_FORM = { name: '', provider: 'anthropic', model: '', api_key: '', base_url: '' };

export default function LLMSettingsScreen() {
  const [configs, setConfigs] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [testStatus, setTestStatus] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showProviderPicker, setShowProviderPicker] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch('/api/llm-configs');
      setConfigs(await res.json());
    } catch {}
    finally { setLoading(false); }
  }

  function startAdd() { setForm(BLANK_FORM); setEditingId('new'); }
  function startEdit(cfg) {
    setForm({ name: cfg.name, provider: cfg.provider, model: cfg.model, api_key: '', base_url: cfg.base_url || '' });
    setEditingId(cfg.id);
  }
  function cancelEdit() { setEditingId(null); setForm(BLANK_FORM); }

  const providerMeta = PROVIDERS.find(p => p.key === form.provider) || PROVIDERS[0];

  async function save() {
    if (!form.name.trim() || !form.provider) return;
    setSaving(true);
    try {
      if (editingId === 'new') {
        await apiFetch('/api/llm-configs', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, make_active: configs.length === 0 }),
        });
      } else {
        await apiFetch(`/api/llm-configs/${editingId}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      }
      cancelEdit();
      load();
    } finally { setSaving(false); }
  }

  async function activate(id) {
    await apiFetch(`/api/llm-configs/${id}/activate`, { method: 'POST' });
    load();
  }

  async function remove(id) {
    await apiFetch(`/api/llm-configs/${id}`, { method: 'DELETE' });
    load();
  }

  async function test(cfg) {
    setTestStatus(s => ({ ...s, [cfg.id]: 'testing' }));
    try {
      const res = await apiFetch(`/api/llm-configs/${cfg.id}/test`, { method: 'POST' });
      const data = await res.json();
      setTestStatus(s => ({ ...s, [cfg.id]: data.ok ? `ok:${data.response}` : `err:${data.error}` }));
    } catch (e) {
      setTestStatus(s => ({ ...s, [cfg.id]: `err:${e.message}` }));
    }
  }

  if (loading) return <View style={[styles.page, styles.center]}><ActivityIndicator color={colors.accent} size="large" /></View>;

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 60 }}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>🤖 AI Model Settings</Text>
      </View>

      {/* Config list */}
      {configs.map(cfg => {
        const ts = testStatus[cfg.id];
        const color = PROVIDER_COLORS[cfg.provider] || colors.textDim;
        return (
          <View key={cfg.id} style={styles.configRow}>
            <TouchableOpacity onPress={() => activate(cfg.id)} style={styles.activeBtn}>
              <Text style={[styles.activeDot, { color: cfg.is_active ? colors.accent : colors.border }]}>
                {cfg.is_active ? '●' : '○'}
              </Text>
            </TouchableOpacity>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={styles.cfgName}>{cfg.name}</Text>
                <View style={[styles.providerBadge, { backgroundColor: color + '20' }]}>
                  <Text style={[styles.providerBadgeText, { color }]}>{cfg.provider}</Text>
                </View>
              </View>
              <Text style={styles.cfgModel}>{cfg.model || 'default model'}</Text>
              {ts && (
                <Text style={[styles.testResult, {
                  color: ts === 'testing' ? colors.textDim : ts.startsWith('ok') ? colors.green : colors.red
                }]}>
                  {ts === 'testing' && '⏳ Testing…'}
                  {ts.startsWith('ok:') && `✓ Connected — "${ts.slice(3)}"`}
                  {ts.startsWith('err:') && `✗ ${ts.slice(4)}`}
                </Text>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity style={styles.miniBtn} onPress={() => test(cfg)} disabled={ts === 'testing'}>
                <Text style={styles.miniBtnText}>Test</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.miniBtn} onPress={() => startEdit(cfg)}>
                <Text style={styles.miniBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.miniDangerBtn} onPress={() => remove(cfg.id)}>
                <Text style={styles.miniDangerBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      {configs.length === 0 && editingId === null && (
        <Text style={styles.emptyText}>No models configured yet. Add one to get started.</Text>
      )}

      {/* Add/Edit form */}
      {editingId !== null ? (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{editingId === 'new' ? 'Add model' : 'Edit model'}</Text>

          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput style={styles.input} value={form.name}
            onChangeText={v => setForm(f => ({ ...f, name: v }))}
            placeholder="e.g. Claude Haiku, Local Gemma"
            placeholderTextColor={colors.textDim} />

          <Text style={styles.fieldLabel}>Provider</Text>
          <TouchableOpacity style={styles.selector} onPress={() => setShowProviderPicker(true)}>
            <Text style={styles.selectorText}>{PROVIDERS.find(p => p.key === form.provider)?.label || 'Select provider'}</Text>
          </TouchableOpacity>

          {showProviderPicker && (
            <View style={styles.providerList}>
              {PROVIDERS.map(p => (
                <TouchableOpacity key={p.key} style={styles.providerItem}
                  onPress={() => { setForm(f => ({ ...f, provider: p.key, model: '', base_url: '' })); setShowProviderPicker(false); }}>
                  <Text style={[styles.providerItemText, p.key === form.provider && { color: colors.accent, fontWeight: '700' }]}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.fieldLabel}>Model</Text>
          <TextInput style={styles.input} value={form.model}
            onChangeText={v => setForm(f => ({ ...f, model: v }))}
            placeholder={`default: ${providerMeta.defaultModel}`}
            placeholderTextColor={colors.textDim} />

          {providerMeta.needsKey && (
            <>
              <Text style={styles.fieldLabel}>API Key{editingId !== 'new' ? ' (leave blank to keep existing)' : ''}</Text>
              <TextInput style={styles.input} value={form.api_key}
                onChangeText={v => setForm(f => ({ ...f, api_key: v }))}
                placeholder={editingId !== 'new' ? '••••••••' : 'sk-ant-…'}
                placeholderTextColor={colors.textDim}
                secureTextEntry />
            </>
          )}

          {!providerMeta.needsKey && (
            <>
              <Text style={styles.fieldLabel}>Base URL</Text>
              <TextInput style={styles.input} value={form.base_url}
                onChangeText={v => setForm(f => ({ ...f, base_url: v }))}
                placeholder={form.provider === 'ollama' ? 'http://172.17.0.1:11434/v1' : 'http://localhost:1234/v1'}
                placeholderTextColor={colors.textDim} />
            </>
          )}

          <View style={styles.formActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={cancelEdit} disabled={saving}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, saving && styles.disabled]} onPress={save} disabled={saving || !form.name.trim()}>
              <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : editingId === 'new' ? 'Add Model' : 'Save Changes'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.addModelBtn} onPress={startAdd}>
          <Text style={styles.addModelBtnText}>+ Add Model</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.hint}>
        The active model (●) is used for all recipe generation. Tap ○ on any model to switch.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md },
  pageTitle: { color: colors.text, fontWeight: '800', fontSize: 24 },
  configRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: spacing.lg, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  activeBtn: { padding: 4 },
  activeDot: { fontSize: 20 },
  cfgName: { color: colors.text, fontWeight: '700', fontSize: 14 },
  providerBadge: { borderRadius: radius.full, paddingHorizontal: 7, paddingVertical: 1 },
  providerBadgeText: { fontSize: 11, fontWeight: '700' },
  cfgModel: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  testResult: { fontSize: 12, marginTop: 3 },
  miniBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  miniBtnText: { color: colors.textDim, fontSize: 12 },
  miniDangerBtn: { backgroundColor: 'rgba(248,113,113,0.12)', borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  miniDangerBtnText: { color: colors.red, fontSize: 12, fontWeight: '700' },
  emptyText: { color: colors.textDim, fontSize: 14, textAlign: 'center', padding: 30 },
  formCard: {
    marginHorizontal: spacing.lg, marginVertical: spacing.md,
    backgroundColor: colors.surface2, borderRadius: radius.md, padding: 16,
  },
  formTitle: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 14 },
  fieldLabel: { color: colors.textDim, fontSize: 12, marginBottom: 4, marginTop: 10 },
  input: {
    backgroundColor: colors.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    color: colors.text, fontSize: 14, padding: spacing.md,
  },
  selector: {
    backgroundColor: colors.surface, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    padding: spacing.md,
  },
  selectorText: { color: colors.text, fontSize: 14 },
  providerList: {
    backgroundColor: '#1a1730', borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, marginTop: 4,
  },
  providerItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  providerItemText: { color: colors.textDim, fontSize: 14 },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 14 },
  primaryBtn: { flex: 2, backgroundColor: colors.accent, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.4 },
  addModelBtn: {
    marginHorizontal: spacing.lg, marginTop: spacing.md,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingVertical: 14, alignItems: 'center',
  },
  addModelBtnText: { color: colors.textDim, fontWeight: '600', fontSize: 14 },
  hint: { color: colors.textDim, fontSize: 12, lineHeight: 18, padding: spacing.lg, marginTop: 8 },
});
