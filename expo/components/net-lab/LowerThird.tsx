// The native lower-third scoreboard strip: a flat dark band with a hairline top rule and a 3px Amber bar, the numbers in the
// scoreboard face. Release speed is the instantaneous speed at release, never an average. Anything with no reading is left out.

import { StyleSheet, Text, View } from 'react-native';
import { display, statNum, tabularNums, v7 } from '../../constants/theme';

export function LowerThird({ releaseKph, mark }: { releaseKph?: number | null; mark?: number | null }) {
  const hasSpeed = typeof releaseKph === 'number' && Number.isFinite(releaseKph);
  const hasMark = typeof mark === 'number' && Number.isFinite(mark);
  if (!hasSpeed && !hasMark) return null;
  return (
    <View style={styles.band} accessibilityRole="summary" accessibilityLabel={hasSpeed ? `Release speed ${Math.round(releaseKph as number)} kilometres per hour` : 'Scoreboard'}>
      {hasSpeed && (
        <View style={styles.stat}>
          <Text style={styles.label}>Release speed</Text>
          <Text style={styles.value}><Text style={[statNum, tabularNums, styles.num]}>{Math.round(releaseKph as number)}</Text><Text style={styles.unit}> km/h</Text></Text>
        </View>
      )}
      {hasMark && (
        <View style={styles.stat}>
          <Text style={styles.label}>Mark</Text>
          <Text style={[statNum, tabularNums, styles.num]}>{Math.round(mark as number)}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { flexDirection: 'row', gap: 28, backgroundColor: v7.carbon, borderTopWidth: 1, borderTopColor: v7.rule, borderLeftWidth: 3, borderLeftColor: '#FBBF24', paddingVertical: 10, paddingHorizontal: 14 },
  stat: { gap: 0 },
  label: { fontFamily: display.bold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: 'rgba(245,244,239,0.74)' },
  value: { color: '#FFFFFF' },
  num: { fontFamily: display.heavy, fontSize: 38, lineHeight: 40, color: '#FFFFFF' },
  unit: { fontSize: 13, color: 'rgba(245,244,239,0.74)' },
});
