import { fallbackSimpleRead, firstSentence, oneFixOf, parseSimpleRead, shortNote, simpleReadPrompt, twoLines } from '@/lib/coach/simple-read';

const good = { wentWell: 'Your head stayed nice and still.', oneFix: 'Let your front elbow lead the swing.', nextDrill: 'Ten slow shadow swings in front of a mirror.' };

describe('simple read', () => {
  it('accepts a short plain read, as an object or JSON text', () => {
    expect(parseSimpleRead(good)).toEqual(good);
    expect(parseSimpleRead('```json\n' + JSON.stringify(good) + '\n```')).toEqual(good);
    expect(parseSimpleRead({ ...good, progress: 'Up on last time.' })?.progress).toBe('Up on last time.');
    expect(parseSimpleRead({ ...good, progress: '' })?.progress).toBeUndefined();
  });
  it('rejects raw decimals, markup and long lines', () => {
    expect(parseSimpleRead({ ...good, oneFix: 'Your elbow was at 0.51 here.' })).toBeNull();
    expect(parseSimpleRead({ ...good, wentWell: '**Good** head' })).toBeNull();
    expect(parseSimpleRead({ ...good, wentWell: 'one two three four five six seven eight nine ten eleven twelve thirteen' })).toBeNull();
    expect(parseSimpleRead({ ...good, oneFix: 'a b c d e f g h i j k l m n o' })).toBeNull();
    expect(parseSimpleRead({ ...good, nextDrill: 'a b c d e f g h i j k l m n o p q' })).toBeNull();
    expect(parseSimpleRead('not json')).toBeNull();
  });
  it('saves a clean two-line summary', () => {
    expect(twoLines(good)).toBe('Your head stayed nice and still.\nLet your front elbow lead the swing.');
  });
  it('builds a calm fallback from measure names only', () => {
    const f = fallbackSimpleRead('Front elbow angle', 'Head stability');
    expect(parseSimpleRead(f)).toEqual(f);
    expect(f.oneFix).toContain('front elbow angle');
  });
  it('never dumps an old wall of text: it keeps the first sentence, cut short', () => {
    const wall = 'You have a strong base. '.padEnd(600, 'And then a very long run of words about measured position 0.51 and mechanics. ');
    expect(firstSentence(wall)).toBe('You have a strong base.');
    const long = 'word '.repeat(60).trim() + '.';
    expect((firstSentence(long, 22) ?? '').split(/\s+/).length).toBeLessThanOrEqual(22);
    expect(shortNote({ coaching_paragraph: wall })).toBe('You have a strong base.');
  });
  it('prefers the structured summary, then the card, then the legacy paragraph', () => {
    expect(shortNote({ result_json: { summary: good }, coaching_paragraph: 'Old long text. More.' })).toBe(twoLines(good));
    expect(shortNote({ result_json: { oneFix: { why: 'This is the part with most to gain.' } }, coaching_paragraph: 'Old.' })).toBe('This is the part with most to gain.');
    expect(shortNote({ result_json: null, coaching_paragraph: null })).toBeNull();
    expect(oneFixOf({ result_json: { summary: good } })).toBe('Let your front elbow lead the swing.');
  });
  it('prompts for JSON only, about 40 words, no decimals', () => {
    const p = simpleReadPrompt({ who: 'a batter', what: 'a drive', facts: 'Overall: 60 out of 100.', progress: 'Up from 55.' });
    expect(p).toContain('ONLY a JSON object');
    expect(p).toContain('about 40 words');
    expect(p).toContain('"progress"');
    expect(simpleReadPrompt({ who: 'a bowler', what: 'x', facts: 'y' })).not.toContain('"progress"');
  });
});
