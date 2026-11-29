/** Off unless NEXT_PUBLIC_ACTION_CHANGE_ENABLED is exactly "true". */
export const ACTION_CHANGE_FLAG = 'NEXT_PUBLIC_ACTION_CHANGE_ENABLED';

export function actionChangeEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env[ACTION_CHANGE_FLAG] === 'true';
}
