export const HASH_PREVIEW_ROUTES = {
  'ewagsuhr-original-v2-04d543b9f2622700': { folder: 'preview-ewagsuhr-original-v2', kind: 'v2' },
  'ewagsuhr-modern-v2-b458d9cb919b9238': { folder: 'preview-ewagsuhr-modern-v2', kind: 'v2' },
  'ewagsuhr-original-f-bf3e65d9aa180800': { folder: 'preview-ewagsuhr-original', kind: 'full_share' },
  'ewagsuhr-modern-f-de6e94d2e3e21a72': { folder: 'preview-ewagsuhr-modern', kind: 'full_share' },
  'hochuli-original-v2-47008dcaf0970236': { folder: 'preview-hochuli-original-v2', kind: 'v2' },
  'hochuli-modern-v2-a43df9925b71374c': { folder: 'preview-hochuli-modern-v2', kind: 'v2' },
  'hochuli-original-f-d14e55c6d3f6a80f': { folder: 'preview-hochuli-original', kind: 'full_share' },
  'hochuli-modern-f-c2c0890bcb08e93c': { folder: 'preview-hochuli-modern', kind: 'full_share' }
};

export const PROTECTED_PREVIEW_FOLDERS = new Set([
  'preview-ewagsuhr-original',
  'preview-ewagsuhr-modern',
  'preview-ewagsuhr-original-v2',
  'preview-ewagsuhr-modern-v2',
  'preview-hochuli-original',
  'preview-hochuli-modern',
  'preview-hochuli-original-v2',
  'preview-hochuli-modern-v2'
]);

export const BLOCKED_PREVIEW_META_FILES = new Set([
  'company.json', 'config.json', 'bilder.json', 'stellen.json',
  'announcements.json', 'cockpit_log.md', 'bilder_verzeichnis.md',
  'site.json', 'design-vibe.json', 'source_visual_dna.json', 'before.json', 'site-knowledge.json', 'hidden-pages.json', 'tracking-config.json'
]);
