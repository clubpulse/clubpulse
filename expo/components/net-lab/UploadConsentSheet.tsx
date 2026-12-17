import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { ActivityIndicator } from '../LogoLoader';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { api, ApiError } from '../../lib/api';
import { CONSENT_BOXES, CONSENT_HEADER, ROLE_LABELS, type UploaderRole, type UploadSurface } from '../../lib/uploadConsent';
import { colors, fonts, pillarDisplay, radius, spacing } from '../../constants/theme';

/** A consent does not expire; it holds until CONSENT_VERSION changes. */
const NO_EXPIRY = Number.MAX_SAFE_INTEGER;

type Info = { roles: UploaderRole[]; junior: boolean; consentId: string | null; expiresAt: string | null };

/** Every box of the role is ticked. Nothing starts ticked and there is no select-all. */
export const allTicked = (role: UploaderRole, ticked: Record<string, boolean>) => CONSENT_BOXES[role].every((b) => ticked[b.key] === true);

/**
 * The pre-upload safeguarding consent, as a sheet. `run(action)` does the action straight away when a
 * consent is held, and otherwise opens the sheet and does it once the consent is recorded on the server.
 */
export function useUploadConsent(surface: UploadSurface) {
  const [grant, setGrant] = useState<{ id: string; until: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  // Ask the server quietly on mount, so a returning person who has already consented never sees the sheet.
  useEffect(() => {
    let alive = true;
    api<Info>(`/api/upload-consent?surface=${surface}`)
      .then((data) => { if (alive && data.consentId) setGrant((g) => g ?? { id: data.consentId as string, until: NO_EXPIRY }); })
      .catch(() => { /* not signed in yet, or offline: the sheet opens when Upload is tapped */ });
    return () => { alive = false; };
  }, [surface]);

  const headers = useCallback((): Record<string, string> => (grant && grant.until > Date.now() ? { [CONSENT_HEADER]: grant.id } : {}), [grant]);
  const run = (action: () => void) => {
    if (grant && grant.until > Date.now()) { action(); return; }
    setPending(() => action);
    setOpen(true);
  };
  const granted = (id: string, expiresAt: string | null) => {
    setGrant({ id, until: expiresAt ? Date.parse(expiresAt) : NO_EXPIRY });
    setOpen(false);
    const action = pending; setPending(null);
    action?.();
  };
  const sheet = <UploadConsentSheet surface={surface} open={open} onClose={() => { setOpen(false); setPending(null); }} onConsented={granted} />;
  return { headers, run, sheet, ready: !!grant };
}

function UploadConsentSheet({ surface, open, onClose, onConsented }: { surface: UploadSurface; open: boolean; onClose: () => void; onConsented: (id: string, expiresAt: string | null) => void }) {
  const router = useRouter();
  const [info, setInfo] = useState<Info | null>(null);
  const [role, setRole] = useState<UploaderRole | null>(null);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    api<Info>(`/api/upload-consent?surface=${surface}`)
      .then((data) => {
        if (!alive) return;
        setError(null);
        if (data.consentId) { onConsented(data.consentId, data.expiresAt); return; }
        setInfo(data);
        setRole((r) => r ?? (data.roles.length === 1 ? data.roles[0] : null));
      })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : 'Something went wrong.'); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, surface]);

  const choose = (next: UploaderRole) => { setRole(next); setTicked({}); };
  const submit = async () => {
    if (!role || !allTicked(role, ticked)) return;
    setBusy(true); setError(null);
    try {
      const checkboxes = Object.fromEntries(CONSENT_BOXES[role].map((b) => [b.key, true]));
      const res = await api<{ consentId: string; expiresAt: string }>('/api/upload-consent', { method: 'POST', body: { role, surface, checkboxes } });
      onConsented(res.consentId, res.expiresAt);
    } catch (e) { setError(e instanceof ApiError || e instanceof Error ? e.message : 'Could not record your consent.'); }
    finally { setBusy(false); }
  };
  const openPage = (path: string, title: string) => { onClose(); router.push({ pathname: '/web', params: { path, title } }); };

  const boxes = role ? CONSENT_BOXES[role] : [];
  const ready = !!role && allTicked(role, ticked);
  return (
    <Modal visible={open} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,16,36,0.7)' }}>
        <View style={{ maxHeight: '90%', backgroundColor: colors.surface1, borderTopLeftRadius: radius.lg ?? 20, borderTopRightRadius: radius.lg ?? 20, padding: spacing.lg }}>
          <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.lg }}>
            <Text style={{ fontFamily: pillarDisplay.heavy, fontSize: 22, color: colors.white }}>Before you upload</Text>
            <Text style={fonts.small}>Tick each box to confirm. This is recorded against your account and is needed for every clip.</Text>
            {!info && !error && <ActivityIndicator size="large" color={colors.gold} />}
            {!!error && <Text style={{ color: colors.danger }}>{error}</Text>}
            {info?.junior && <Text style={fonts.regular}>Uploads are made by a parent or guardian on your behalf. Ask them to upload for you.</Text>}
            {info && !info.junior && info.roles.length === 0 && <Text style={fonts.regular}>Your account cannot upload clips yet.</Text>}
            {info && info.roles.length > 1 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {info.roles.map((r) => (
                  <Pressable key={r} accessibilityRole="button" accessibilityState={{ selected: role === r }} onPress={() => choose(r)}
                    style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: role === r ? colors.gold : colors.border, justifyContent: 'center' }}>
                    <Text style={{ color: colors.white, fontWeight: '700' }}>{ROLE_LABELS[r]}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {boxes.map((b) => {
              const on = ticked[b.key] === true;
              return (
                <Pressable key={b.key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setTicked((t) => ({ ...t, [b.key]: !on }))}
                  style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? colors.brandPrimary : colors.textMuted, backgroundColor: on ? colors.brandPrimary : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                    {on && <Feather name="check" size={16} color={colors.ink} />}
                  </View>
                  <Text style={[fonts.regular, { flex: 1 }]}>{b.label}</Text>
                </Pressable>
              );
            })}
            {!!role && (
              <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
                <Pressable accessibilityRole="link" onPress={() => openPage('/safeguarding', 'Safeguarding')}><Text style={{ color: colors.brandSky, fontWeight: '700' }}>Safeguarding Policy</Text></Pressable>
                <Pressable accessibilityRole="link" onPress={() => openPage('/privacy', 'Privacy')}><Text style={{ color: colors.brandSky, fontWeight: '700' }}>Privacy Policy</Text></Pressable>
                <Pressable accessibilityRole="link" onPress={() => openPage('/safeguarding/upload-consent', 'Why we ask')}><Text style={{ color: colors.brandSky, fontWeight: '700' }}>Why we ask</Text></Pressable>
              </View>
            )}
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: !ready || busy }} disabled={!ready || busy} onPress={submit}
              style={{ minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brandPrimary, opacity: ready && !busy ? 1 : 0.4 }}>
              <Text style={{ color: colors.ink, fontWeight: '800' }}>{busy ? 'Saving' : 'Continue to upload'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onClose} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.textMuted }}>Cancel</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
