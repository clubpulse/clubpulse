import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { api, ApiError } from '../../lib/api';
import { CONSENTS } from '../../lib/consents';
import { colors, display, v7 } from '../../constants/theme';
import { EmptyState, LoadingState, Row, RowList, SectionLabel, StatusTag, WsPage } from '../../components/workspaces/Kit';

// A child is a record their parent manages, not an account of their own: they have no
// sign-in, steps or wallet. This screen shows the record and lets the parent give or
// withdraw each consent. Served by GET /api/juniors/:id, which only answers for a linked parent.

type ConsentState = 'granted' | 'withdrawn';

type Junior = {
  id: string;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  medical_notes: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  relationship: string;
  link_verified: boolean;
  consents: Record<string, ConsentState>;
};

function formatDate(iso: string | null): string {
  if (!iso) return 'Not given';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function JuniorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [junior, setJunior] = useState<Junior | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setJunior(await api<Junior>(`/api/juniors/${id}`));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? 'This junior is not linked to your account.' : 'Could not load this junior.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function setConsent(type: string, granted: boolean) {
    if (!junior) return;
    const action: ConsentState = granted ? 'granted' : 'withdrawn';
    const before = junior.consents;
    setSaving(type);
    setJunior({ ...junior, consents: { ...before, [type]: action } });
    try {
      await api('/api/club/consent', { method: 'POST', body: { childId: junior.id, consentType: type, action } });
    } catch (e) {
      // Put the switch back: a consent that didn't save must not look saved
      setJunior((current) => (current ? { ...current, consents: before } : current));
      Alert.alert('Not saved', e instanceof ApiError ? e.message : 'Check your connection and try again.');
    } finally {
      setSaving(null);
    }
  }

  const initials = junior?.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() ?? '?';

  return (
    <WsPage onRefresh={junior ? load : undefined}>
      <Stack.Screen
        options={{
          title: junior?.full_name ?? 'Junior',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.white,
        }}
      />

      {loading ? (
        <LoadingState label="Loading" />
      ) : !junior ? (
        <EmptyState title="Not available" body={error ?? undefined} />
      ) : (
        <>
          <View style={styles.profile}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name} accessibilityRole="header">{junior.full_name}</Text>
              <Text style={styles.meta}>Born {formatDate(junior.date_of_birth)}</Text>
              <StatusTag
                label={junior.link_verified ? `Verified ${junior.relationship}` : 'Waiting for your club to verify you'}
                tone={junior.link_verified ? 'good' : 'warn'}
              />
            </View>
          </View>

          <SectionLabel>Consents</SectionLabel>
          <RowList>
            {CONSENTS.map((c, index) => (
              <Row
                key={c.type} title={c.label} sub={c.detail} last={index === CONSENTS.length - 1}
                trailing={(
                  <Switch
                    value={junior.consents[c.type] === 'granted'}
                    onValueChange={(value) => setConsent(c.type, value)}
                    disabled={saving !== null}
                    accessibilityLabel={`${c.label}: ${junior.consents[c.type] === 'granted' ? 'given' : 'not given'}`}
                    trackColor={{ true: colors.success, false: colors.navyBorder }}
                  />
                )}
              />
            ))}
          </RowList>
          <Text style={styles.note}>
            Each change is recorded with the date and your name, and your club can see it. You can withdraw a consent at any time.
          </Text>

          <SectionLabel>Emergency contact</SectionLabel>
          <RowList>
            <Row last title={junior.emergency_contact_name ?? 'Not given'} sub={junior.emergency_contact_phone ?? undefined} />
          </RowList>

          <SectionLabel>Medical notes</SectionLabel>
          <RowList>
            <Row last title={junior.medical_notes?.trim() || 'None recorded'} />
          </RowList>
          <Text style={styles.note}>To change these details, contact your club.</Text>
        </>
      )}
    </WsPage>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: v7.graphite },
  avatarText: { fontFamily: display.heavy, color: colors.white, fontSize: 24 },
  name: { fontFamily: display.heavy, fontSize: 28, lineHeight: 30, color: colors.white },
  meta: { fontSize: 13, color: 'rgba(255,255,255,0.78)' },
  note: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
