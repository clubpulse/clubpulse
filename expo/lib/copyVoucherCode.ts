// Copy a revealed voucher code on the installed 1.1.0 production binary.
// That binary already includes React Native's Clipboard turbo module. If Clipboard is missing or throws,
// Share.share opens the native sheet, which includes Copy on iOS and Android.

export type CopyVoucherResult = 'copied' | 'shared';

export type ClipboardWriter = {
  setString: (value: string) => void;
};

export type ShareMessage = (content: { message: string }) => Promise<unknown>;

function copyWithBuiltinClipboard(code: string, readClipboard: () => ClipboardWriter | null | undefined): boolean {
  try {
    const clipboard = readClipboard();
    if (!clipboard || typeof clipboard.setString !== 'function') return false;
    clipboard.setString(code);
    return true;
  } catch {
    return false;
  }
}

export async function copyVoucherCode(
  code: string,
  readClipboard: () => ClipboardWriter | null | undefined,
  share: ShareMessage,
): Promise<CopyVoucherResult> {
  if (copyWithBuiltinClipboard(code, readClipboard)) return 'copied';
  try {
    await share({ message: code });
  } catch {
    // Sharing must never crash the Offers screen.
  }
  return 'shared';
}
