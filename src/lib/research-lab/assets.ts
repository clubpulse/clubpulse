// Where the private research files live. They are never in the repo: the signed-URL routes hand out short-lived links.
export const RESEARCH_BUCKET = 'research-private';
export const CATALOG_PATH = 'catalog.json';
export const DEFAULT_CLIP_ID = 'bumrah-c01';
export const SIGNED_URL_SECONDS = 600;
export const MODEL_IDS = ['gvhmr', 'anny'] as const;
export type ModelId = (typeof MODEL_IDS)[number];

const CLIP_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const isValidClipId = (id: unknown): id is string => typeof id === 'string' && id.length <= 40 && CLIP_ID_RE.test(id);

export type CatalogClip = {
  id: string;
  title: string;
  discipline: string; // bowling or batting
  view: string; // front-on or side-on
  viewNote?: string;
  player: string;
  credit: string;
  order: number;
  models: ModelId[];
  modelNotes?: Record<string, string>;
  eventLabel?: string;
  frames?: number;
  fps?: number;
};
export type Catalog = { private?: boolean; mark?: string; clips: CatalogClip[] };

export type ModelUrls = { manifest: string; verts: string; faces: string };
export type AssetUrls = { index: string; clip: string; gvhmr?: ModelUrls; anny?: ModelUrls };
export type AssetsResponse = { expiresIn: number; clipId: string; models: ModelId[]; urls: AssetUrls };

export const modelPaths = (clipId: string, model: ModelId): [string, string, string] => [
  `${clipId}/${model}/manifest.json`, `${clipId}/${model}/verts.i16.bin`, `${clipId}/${model}/faces.u16.bin`,
];

/** index.json and clip.mp4 for the clip, then the three files of each listed model. */
export function pathsFor(clipId: string, models: readonly ModelId[]): string[] {
  return [`${clipId}/index.json`, `${clipId}/clip.mp4`, ...models.flatMap((m) => modelPaths(clipId, m))];
}
