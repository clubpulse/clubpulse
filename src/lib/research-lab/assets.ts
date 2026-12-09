// Where the private research files live. They are never in the repo: the signed-URL route hands out short-lived links.
export const RESEARCH_BUCKET = 'research-private';
export const CLIP_ID = 'bumrah-c01';
export const SIGNED_URL_SECONDS = 600;

export const ASSET_PATHS = {
  index: `${CLIP_ID}/index.json`,
  clip: `${CLIP_ID}/clip.mp4`,
  gvhmr: { manifest: `${CLIP_ID}/gvhmr/manifest.json`, verts: `${CLIP_ID}/gvhmr/verts.i16.bin`, faces: `${CLIP_ID}/gvhmr/faces.u16.bin` },
  anny: { manifest: `${CLIP_ID}/anny/manifest.json`, verts: `${CLIP_ID}/anny/verts.i16.bin`, faces: `${CLIP_ID}/anny/faces.u16.bin` },
} as const;

export type ModelUrls = { manifest: string; verts: string; faces: string };
export type AssetUrls = { index: string; clip: string; gvhmr: ModelUrls; anny: ModelUrls };
export type AssetsResponse = { expiresIn: number; urls: AssetUrls };

export const ALL_PATHS: string[] = [
  ASSET_PATHS.index, ASSET_PATHS.clip,
  ASSET_PATHS.gvhmr.manifest, ASSET_PATHS.gvhmr.verts, ASSET_PATHS.gvhmr.faces,
  ASSET_PATHS.anny.manifest, ASSET_PATHS.anny.verts, ASSET_PATHS.anny.faces,
];
