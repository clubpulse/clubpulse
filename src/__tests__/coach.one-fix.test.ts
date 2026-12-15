import { defaultOneFix, oneFixFor, oneFixPrompt, parseOneFix, plainText, whyBullets } from '@/lib/coach/one-fix';

const good = { title: 'Front arm hold', why: 'A steady front arm keeps your head still as the ball arrives.', cue: '"Quiet front arm"', drill: 'Ten slow shadow shots in front of a mirror.' };

describe('one fix card', () => {
  it('accepts a valid answer and strips the quotes from the cue', () => {
    expect(parseOneFix(good)).toMatchObject({ title: 'Front arm hold', cue: 'Quiet front arm' });
    expect(parseOneFix(JSON.stringify(good))).not.toBeNull();
    expect(parseOneFix('```json\n' + JSON.stringify(good) + '\n```')).not.toBeNull();
  });
  it('rejects a title over 4 words, a why over 18 words or with a number, a cue over 6 words', () => {
    expect(parseOneFix({ ...good, title: 'One two three four five' })).toBeNull();
    expect(parseOneFix({ ...good, why: 'It matters because your balance and your timing both depend on the front arm staying quiet through the swing.' })).toBeNull();
    expect(parseOneFix({ ...good, why: 'Your score fell from 89 to 63.' })).toBeNull();
    expect(parseOneFix({ ...good, cue: 'one two three four five six seven' })).toBeNull();
  });
  it('rejects markdown, arrows and two sentences', () => {
    expect(parseOneFix({ ...good, title: '**Front arm**' })).toBeNull();
    expect(parseOneFix({ ...good, why: 'Head moves → ball missed.' })).toBeNull();
    expect(parseOneFix({ ...good, why: 'Keep it quiet. Then swing through.' })).toBeNull();
  });
  it('never returns raw text: bad input shows the safe default', () => {
    for (const bad of ['**Your head** moves a lot. 89→63', null, undefined, 42, '{not json', { title: 'x' }]) {
      const card = oneFixFor(bad, 'Front arm hold');
      expect(card.title).toBe('Front arm hold');
      expect(JSON.stringify(card)).not.toMatch(/[*→\d]/);
    }
    expect(defaultOneFix(null).title).toBe('Your next clip');
  });
  it('plainText removes markdown symbols and arrows', () => {
    expect(plainText('**Head** is _still_ `now` 89→63')).toBe('Head is still now 89 to 63');
    expect(plainText('[a link](https://x.y) text')).toBe('a link text');
  });
  it('the Why sheet has 3 to 4 short plain bullets', () => {
    const bullets = whyBullets(good, 'Your head moves early. That pulls the bat off line. Score 89 now.');
    expect(bullets.length).toBeGreaterThanOrEqual(3);
    expect(bullets.length).toBeLessThanOrEqual(4);
    for (const b of bullets) expect(b).not.toMatch(/[*→]/);
    expect(bullets.some((b) => /\d/.test(b.replace('Try this: ', '').replace(good.drill, '')))).toBe(false);
  });
  it('the prompt asks for JSON only', () => {
    expect(oneFixPrompt({ discipline: 'batting', shot: 'drive', weakest: 'Front elbow', strongest: 'Head' })).toContain('ONLY a JSON object');
  });
});
