// Download a report PDF with the phone token, save it, and open the share sheet. No new native module.

import { Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from './supabase';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export async function downloadReport(path: string, filename: string): Promise<void> {
  if (!BASE_URL) throw new Error('This build is missing its server address.');
  const { data: { session } } = await supabase.auth.getSession();
  const dest = `${FileSystem.cacheDirectory ?? ''}${filename}`;
  const result = await FileSystem.downloadAsync(`${BASE_URL}${path}`, dest, {
    headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
  });
  if (result.status !== 200) throw new Error('Could not prepare the report.');
  await Share.share({ url: result.uri, title: filename });
}

export async function shareReportBase64(filename: string, base64: string): Promise<void> {
  const dest = `${FileSystem.cacheDirectory ?? ''}${filename}`;
  await FileSystem.writeAsStringAsync(dest, base64, { encoding: FileSystem.EncodingType.Base64 });
  await Share.share({ url: dest, title: filename });
}
