/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { copyVoucherCode } from '../../expo/lib/copyVoucherCode';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('copyVoucherCode on the 1.1.0 binary', () => {
  it('copies with the React Native Clipboard already in the 1.1.0 binary', async () => {
    const setString = jest.fn();
    const share = jest.fn(async () => ({ action: 'sharedAction' }));
    await expect(copyVoucherCode('SAVE20', () => ({ setString }), share)).resolves.toBe('copied');
    expect(setString).toHaveBeenCalledWith('SAVE20');
    expect(share).not.toHaveBeenCalled();
  });

  it('opens Share.share when Clipboard throws, and never crashes', async () => {
    const share = jest.fn(async () => ({ action: 'sharedAction' }));
    await expect(copyVoucherCode('SAVE20', () => {
      throw new Error("TurboModuleRegistry.getEnforcing(...): 'Clipboard' could not be found.");
    }, share)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ message: 'SAVE20' });
  });

  it('opens Share.share when setString throws, and never crashes', async () => {
    const share = jest.fn(async () => ({ action: 'sharedAction' }));
    await expect(copyVoucherCode('SAVE20', () => ({
      setString: () => { throw new Error('Clipboard unavailable'); },
    }), share)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ message: 'SAVE20' });
  });

  it('swallows a Share.share failure so the Offers screen stays up', async () => {
    const share = jest.fn(async () => { throw new Error('share failed'); });
    await expect(copyVoucherCode('SAVE20', () => null, share)).resolves.toBe('shared');
  });

  it('keeps the missing clipboard package out of the Expo app', () => {
    const pkg = JSON.parse(read('expo/package.json')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies['expo-clipboard']).toBeUndefined();
    expect(read('expo/package-lock.json')).not.toMatch(/expo-clipboard|ExpoClipboard/);
    expect(read('expo/components/OfferCard.tsx')).not.toMatch(/expo-clipboard|ExpoClipboard/);
    expect(read('expo/components/OfferUnlockSheet.tsx')).not.toMatch(/expo-clipboard|ExpoClipboard/);
    expect(read('expo/lib/copyVoucherCode.ts')).not.toMatch(/expo-clipboard|ExpoClipboard/);
    expect(read('expo/components/OfferUnlockSheet.tsx')).toContain('selectable={true}');
    expect(read('expo/components/OfferUnlockSheet.tsx')).toContain('ReactNative.Clipboard');
    expect(read('expo/lib/copyVoucherCode.ts')).toContain('share({ message: code })');
  });
});
