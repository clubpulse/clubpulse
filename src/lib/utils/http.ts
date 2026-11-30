import { NextResponse } from 'next/server';
import type { z } from 'zod';

// Maps a service-layer error message to an HTTP status
export function statusForError(error: string): number {
  if (/not authenticated/i.test(error)) return 401;
  if (/access to this club|only platform admins|forbidden/i.test(error)) return 403;
  if (/not found/i.test(error)) return 404;
  return 400;
}

export function fail(error: string, status = statusForError(error)) {
  return NextResponse.json({ error }, { status });
}

export const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

/**
 * Reads a JSON body and checks it against a Zod schema. Unknown keys are dropped, wrong types and
 * missing fields give a 400 with `message` (or the first problem). Use the returned data, never the raw body.
 */
export async function parseBody<T extends z.ZodType>(
  req: Request,
  schema: T,
  message?: string,
): Promise<{ data: z.infer<T> } | { response: NextResponse }> {
  const parsed = schema.safeParse(await readJson(req));
  if (parsed.success) return { data: parsed.data };
  return { response: fail(message ?? parsed.error.issues[0]?.message ?? 'Invalid request body', 400) };
}
