// The line for today, under the role title on Home. The same words on the website.

import { StyleSheet, Text, View } from 'react-native';
import { quoteFor } from '../../src/lib/cricket/quotes';

export function DailyQuote() {
  const quote = quoteFor();
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`Quote of the day. ${quote.text} ${quote.author}`}>
      <Text style={styles.text}>{quote.text}</Text>
      <Text style={styles.author}>{quote.author}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14, gap: 6 },
  text: { fontSize: 15, lineHeight: 21, color: 'rgba(255,255,255,0.88)' },
  author: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3, color: 'rgba(255,255,255,0.55)' },
});
