export const HASH_PREVIEW_ROUTES = {
  'ewagsuhr-original-v2-04d543b9f2622700': { folder: 'preview-ewagsuhr-original-v2', kind: 'v2' },
  'ewagsuhr-modern-v2-b458d9cb919b9238': { folder: 'preview-ewagsuhr-modern-v2', kind: 'v2' },
  'ewagsuhr-original-f-bf3e65d9aa180800': { folder: 'preview-ewagsuhr-original', kind: 'full_share' },
  'ewagsuhr-modern-f-de6e94d2e3e21a72': { folder: 'preview-ewagsuhr-modern', kind: 'full_share' }
};

export const PROTECTED_PREVIEW_FOLDERS = new Set([
  'preview-ewagsuhr-original',
  'preview-ewagsuhr-modern',
  'preview-ewagsuhr-original-v2',
  'preview-ewagsuhr-modern-v2'
]);

export const BLOCKED_PREVIEW_META_FILES = new Set([
  'company.json', 'config.json', 'bilder.json', 'stellen.json',
  'announcements.json', 'cockpit_log.md', 'bilder_verzeichnis.md',
  'site.json', 'design-vibe.json', 'source_visual_dna.json', 'before.json'
]);
