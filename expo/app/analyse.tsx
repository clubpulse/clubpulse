import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { TechniqueFrame } from '../components/TechniqueFrame';
import { NetLab } from '../components/net-lab/NetLab';
import { colors, radius } from '../constants/theme';

type Tab = 'technique' | 'net';

export default function AnalyseScreen() {
  const [tab, setTab] = useState<Tab>('technique');
  return (
    <View style={{ flex: 1, backgroundColor: tab === 'net' ? '#101211' : colors.background }}>
      <View style={{ flexDirection: 'row', gap: 6, padding: 8, backgroundColor: tab === 'net' ? '#101211' : colors.background }}>
        <TabButton label="Technique" icon="user" selected={tab === 'technique'} studio={tab === 'net'} onPress={() => setTab('technique')} />
        <TabButton label="Net Lab" icon="crosshair" selected={tab === 'net'} studio={tab === 'net'} onPress={() => setTab('net')} />
      </View>
      <View style={{ flex: 1 }}>
        {tab === 'technique' ? <TechniqueFrame /> : <NetLab />}
      </View>
    </View>
  );
}

function TabButton({ label, icon, selected, studio, onPress }: { label: string; icon: 'user' | 'crosshair'; selected: boolean; studio: boolean; onPress: () => void }) {
  const idle = studio ? 'rgba(245,244,239,0.72)' : colors.textMuted;
  const active = studio ? '#F5F4EF' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: selected ? (studio ? '#1b2420' : colors.surface2) : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Feather name={icon} size={16} color={selected ? (studio ? '#C6FF1A' : colors.forest) : idle} />
      <Text style={{ color: selected ? active : idle, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
