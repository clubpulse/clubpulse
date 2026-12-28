// The phone can now add a date of birth where it is asked for: on every Community screen when the server says
// needs_dob, and on the Profile screen. One shared entry (DobEntry), saved through POST /api/account/date-of-birth.
import fs from 'fs';
import path from 'path';
import { HOLD_NEEDS_DOB } from '@/lib/community/age';
import { HOLD_NEEDS_DOB as PHONE_HOLD, needsDob } from '../../expo/lib/community';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');

describe('what the server says', () => {
  it('the phone matches the server wording exactly, so it can tell needs_dob apart', () => {
    expect(PHONE_HOLD).toBe(HOLD_NEEDS_DOB);
  });
  it('needsDob is true only for that message', () => {
    expect(needsDob(HOLD_NEEDS_DOB)).toBe(true);
    expect(needsDob('Could not load the feed.')).toBe(false);
    expect(needsDob(null)).toBe(false);
    expect(needsDob(undefined)).toBe(false);
  });
});

describe('the shared entry', () => {
  const entry = read('components/DobEntry.tsx');
  it('keeps the existing rules: DD/MM/YYYY, a real date, a guardian email under 13', () => {
    expect(entry).toContain('Date of birth (DD/MM/YYYY)');
    expect(entry).toMatch(/!isPlausibleIso\(iso\)/);
    expect(entry).toMatch(/under13 && !looksLikeEmail\(guardianEmail\)/);
    expect(entry).toContain("'/api/account/date-of-birth'");
    expect(entry).toContain('onSaved()');
  });
  it('is used, not copied: the locked screen imports it and has no entry of its own', () => {
    const locked = read('components/LockedScreen.tsx');
    expect(locked).toContain("import { DobEntry } from './DobEntry'");
    expect(locked).not.toContain('function DobEntry');
    expect(locked).not.toContain('/api/account/date-of-birth');
  });
});

describe('Community screens show the form when the server says needs_dob', () => {
  const bits = read('components/CommunityBits.tsx');
  it('CommunityError renders the entry for the needs_dob message and plain red text for anything else', () => {
    const fn = bits.slice(bits.indexOf('export function CommunityError'), bits.indexOf('/** Shown when a post'));
    expect(fn).toMatch(/if \(needsDob\(message\)\)/);
    expect(fn).toContain('<DobEntry onSaved={onSaved} />');
    expect(fn).toMatch(/color: colors\.danger/);
  });
  const screens = [
    'app/community/feed.tsx', 'app/community/approvals.tsx', 'app/community/sessions.tsx', 'app/community/clubs-nearby.tsx',
    'app/community/notifications.tsx', 'app/community/shortages.tsx', 'app/community/club-page.tsx', 'app/community/profile.tsx',
    'app/community/chat/[id].tsx', 'components/FindAPartner.tsx', 'components/MyPartnerships.tsx',
  ];
  it.each(screens)('%s shows the entry through CommunityError and reloads after saving', (file) => {
    const src = read(file);
    expect(src).toContain('<CommunityError message={error} onSaved={load}');
    expect(src).toMatch(/import \{[^}]*CommunityError[^}]*\} from '[./]+\/(components\/)?CommunityBits'|from '\.\/CommunityBits'/);
    // no screen prints the raw error in red any more
    expect(src).not.toMatch(/\{error\}<\/Text>/);
  });
});

describe('Profile screen', () => {
  const profile = read('app/(tabs)/profile.tsx');
  it('shows the entry when no date of birth is saved', () => {
    expect(profile).toMatch(/data\.hasDateOfBirth === false && \(/);
    expect(profile).toContain('<DobEntry onSaved={load} />');
  });
  it('shows it as saved and private, with no edit, when one exists', () => {
    const saved = profile.slice(profile.indexOf('data.hasDateOfBirth === true'), profile.indexOf('data.hasDateOfBirth === false'));
    expect(saved).toContain('Saved and private');
    expect(saved).toContain('To change it, contact support or your club.');
    expect(saved).not.toMatch(/DobEntry|TextInput|Pressable|onPress/);
  });
  it('never shows the date itself', () => {
    expect(profile).not.toMatch(/date_of_birth|dateOfBirth\b/);
  });
  it('has no emoji in the new copy', () => {
    for (const f of ['components/DobEntry.tsx', 'components/CommunityBits.tsx']) expect(read(f)).not.toMatch(/\p{Extended_Pictographic}/u);
    const row = profile.slice(profile.indexOf('Date of birth.'), profile.indexOf('Which role Home'));
    expect(row).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});

describe('Profile reloads when it comes into focus', () => {
  const profile = read('app/(tabs)/profile.tsx');
  it('loads with useFocusEffect, not a one-time useEffect', () => {
    expect(profile).toMatch(/import \{[^}]*useFocusEffect[^}]*\} from 'expo-router'/);
    expect(profile).toMatch(/useFocusEffect\(useCallback\(\(\) => \{ load\(\); \}, \[load\]\)\)/);
    expect(profile).not.toMatch(/useEffect/);
  });
  it('still reloads after saving the date of birth', () => {
    expect(profile).toContain('<DobEntry onSaved={load} />');
  });
  it('keeps what is shown on a refocus: the spinner only shows with no data, and a failed refresh leaves the screen alone', () => {
    expect(profile).toMatch(/!data \? \(\s*<StateNotice kind="loading"/);
    expect(profile).toMatch(/if \(!shown\.current\) setError/);
    expect(profile).toMatch(/setData\(d\); setError\(null\)/);
  });
});
