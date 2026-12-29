import { Pressable, Text, View } from 'react-native';
import { LENGTHS, LENGTH_LABEL, LINES, LINE_LABEL, groupCount, wagonEnd, type Hand, type NetLabBall } from '../../lib/net-lab';
import { fonts } from '../../constants/theme';

export function PitchMap({ balls, hand, selected, onSelect }: {
  balls: NetLabBall[];
  hand: Hand;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const lineText = groupCount(balls.map((ball) => ball.line), LINES, (key) => LINE_LABEL[key as keyof typeof LINE_LABEL]);
  const lengthText = groupCount(balls.map((ball) => ball.length), LENGTHS, (key) => LENGTH_LABEL[key as keyof typeof LENGTH_LABEL]);
  return (
    <View style={card}>
      <Text style={heading}>Pitch map</Text>
      <View accessibilityLabel={`Pitch map for a ${hand}`} style={pitch}>
        <View style={stripTop} />
        <View style={stripBottom} />
        <Text style={endLabel}>Batter</Text>
        {balls.filter((ball) => ball.pitch).map((ball) => (
          <Pressable
            key={ball.id}
            accessibilityRole="button"
            accessibilityLabel={`${ball.label}, ${ball.wicket ? 'wicket' : `${ball.scoredRuns} runs`}`}
            onPress={() => onSelect(ball.id)}
            style={{
              position: 'absolute',
              left: `${ball.pitch!.x * 100}%`,
              top: `${ball.pitch!.y * 100}%`,
              width: ball.id === selected ? 22 : 16,
              height: ball.id === selected ? 22 : 16,
              marginLeft: -8,
              marginTop: -8,
              borderRadius: 11,
              backgroundColor: ball.colour,
              borderWidth: ball.id === selected ? 2 : 0,
              borderColor: '#fff',
            }}
          />
        ))}
      </View>
      <Text style={fonts.small}>{lineText || 'Line appears as each ball is read.'}</Text>
      <Text style={fonts.small}>{lengthText || 'Length appears as each ball is read.'}</Text>
      {hand === 'LHB' && <Text style={fonts.small}>Left-hander: off side is on the right.</Text>}
    </View>
  );
}

export function WagonWheel({ balls, hand, selected, onSelect }: {
  balls: NetLabBall[];
  hand: Hand;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const shots = balls.filter((ball) => ball.wagonDeg !== null);
  return (
    <View style={card}>
      <Text style={heading}>Wagon wheel</Text>
      <View accessibilityLabel="Wagon wheel. Simulated, projected shots." style={ground}>
        <View style={inner} />
        <View style={pitchMark} />
        <Text style={[endLabel, { top: 8 }]}>Straight</Text>
        {shots.map((ball) => {
          const end = wagonEnd(ball.wagonDeg!, hand, 96);
          const length = Math.hypot(end.x, end.y);
          const angle = Math.atan2(end.y, end.x);
          return (
            <View key={ball.id} pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
              <View pointerEvents="none" style={{
                position: 'absolute',
                left: 110,
                top: 109,
                width: length,
                height: ball.id === selected ? 3 : 2,
                backgroundColor: ball.colour,
                transformOrigin: 'left center',
                transform: [{ rotate: `${angle}rad` }],
              }} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ball.label}
                onPress={() => onSelect(ball.id)}
                style={{
                  position: 'absolute',
                  left: 110 + end.x - 12,
                  top: 110 + end.y - 12,
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: ball.colour,
                  borderWidth: ball.id === selected ? 2 : 0,
                  borderColor: '#fff',
                }}
              />
            </View>
          );
        })}
      </View>
      <Text style={[fonts.small, { color: 'rgba(245,244,239,0.74)' }]}>Simulated / projected</Text>
    </View>
  );
}

const card = { backgroundColor: '#161816', borderRadius: 4, borderWidth: 1, borderColor: 'rgba(245,244,239,0.16)', padding: 12, gap: 8 } as const;
const heading = { fontFamily: 'BarlowCondensed_700Bold', color: '#F5F4EF', fontSize: 15 } as const;
const pitch = { height: 260, borderRadius: 4, backgroundColor: 'rgba(198,255,26,0.08)', borderWidth: 1, borderColor: 'rgba(245,244,239,0.16)', overflow: 'hidden' as const };
const stripTop = { position: 'absolute' as const, left: 0, right: 0, top: 36, height: 1, backgroundColor: 'rgba(245,244,239,0.16)' };
const stripBottom = { position: 'absolute' as const, left: 0, right: 0, bottom: 36, height: 1, backgroundColor: 'rgba(245,244,239,0.16)' };
const endLabel = { position: 'absolute' as const, top: 6, left: 0, right: 0, textAlign: 'center' as const, color: 'rgba(245,244,239,0.74)', fontSize: 11 };
const ground = { width: 220, height: 220, alignSelf: 'center' as const, borderRadius: 110, backgroundColor: 'rgba(198,255,26,0.06)', borderWidth: 1, borderColor: 'rgba(245,244,239,0.16)', overflow: 'hidden' as const };
const inner = { position: 'absolute' as const, left: 48, right: 48, top: 28, bottom: 28, borderRadius: 80, borderWidth: 1, borderColor: 'rgba(245,244,239,0.16)' };
const pitchMark = { position: 'absolute' as const, left: 100, top: 78, width: 20, height: 64, borderRadius: 3, backgroundColor: 'rgba(198,255,26,0.18)' };
