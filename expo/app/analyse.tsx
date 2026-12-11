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
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', gap: 6, padding: 8 }}>
        <TabButton label="Technique" icon="user" selected={tab === 'technique'} onPress={() => setTab('technique')} />
        <TabButton label="Net Lab" icon="crosshair" selected={tab === 'net'} onPress={() => setTab('net')} />
      </View>
      <View style={{ flex: 1 }}>
        {tab === 'technique' ? <TechniqueFrame /> : <NetLab />}
      </View>
    </View>
  );
}

function TabButton({ label, icon, selected, onPress }: { label: string; icon: 'user' | 'crosshair'; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: selected ? colors.surface2 : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Feather name={icon} size={16} color={selected ? colors.brandSky : colors.textMuted} />
      <Text style={{ color: selected ? colors.white : colors.textMuted, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
