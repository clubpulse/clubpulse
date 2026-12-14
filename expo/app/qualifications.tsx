import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ActivityIndicator } from '../components/LogoLoader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, ApiError } from '../lib/api';
import { colors, fonts, radius, spacing } from '../constants/theme';

type Course = { id: string; name: string; category: string };
type Mine = { id: string; completed_date: string; course: { name: string } | { name: string }[] | null };
type Payload = { clubId: string | null; courses: Course[]; mine: Mine[]; unavailable: string | null };

export default function QualificationsScreen() {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [course, setCourse] = useState(0);
  const [date, setDate] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  function load() {
    api<Payload>('/api/qualifications').then(setData).catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load qualifications.'));
  }
  useEffect(load, []);

  async function log() {
    if (!data) return;
    setError(null); setNotice(null);
    try {
      await api('/api/qualifications', { method: 'POST', body: { courseTypeId: data.courses[course]?.id, completedDate: date } });
      setNotice('Saved.');
      setDate('');
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save that.');
    }
  }

  const nameOf = (q: Mine) => Array.isArray(q.course) ? q.course[0]?.name : q.course?.name;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={fonts.heading}>Qualifications</Text>
        <Text style={fonts.small}>Log a course you have completed.</Text>
        {data?.unavailable && <Text style={fonts.small}>{data.unavailable}</Text>}
        {!data?.clubId && data && <Text style={fonts.small}>Join a club before you log a qualification.</Text>}
        {!data && !error && <ActivityIndicator size="large" color={colors.gold} />}
        {error && <Text style={{ color: colors.danger }}>{error}</Text>}
        {notice && <Text style={{ color: colors.success }}>{notice}</Text>}
        <Text style={fonts.title}>Yours</Text>
        {(data?.mine ?? []).map((q) => <Text key={q.id} style={fonts.regular}>{nameOf(q) ?? 'Course'} · {q.completed_date}</Text>)}
        {(data?.mine ?? []).length === 0 && <Text style={fonts.small}>Nothing logged yet.</Text>}
        {!!data?.courses.length && (
          <View style={{ gap: 8 }}>
            <Text style={fonts.title}>Log one</Text>
            <Text style={fonts.regular}>{data.courses[course]?.name}</Text>
            <Pressable onPress={() => setCourse((n) => (n + 1) % data.courses.length)}><Text style={{ color: colors.brandSky }}>Next course</Text></Pressable>
            <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textSubtle} style={{ borderWidth: 1, borderColor: colors.navyBorder, borderRadius: radius.md, color: colors.text, padding: 10 }} />
            <Pressable onPress={log} style={{ backgroundColor: colors.gold, borderRadius: radius.md, padding: 12, alignItems: 'center' }}><Text style={{ fontWeight: '800', color: colors.background }}>Save</Text></Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
