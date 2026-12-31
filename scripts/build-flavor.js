const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const flavor = (process.argv[2] || process.env.APP_FLAVOR || 'solstice')
  .trim()
  .toLowerCase();
const brandDir = path.join(rootDir, 'brands', flavor);
const metaPath = path.join(brandDir, 'app-meta.json');

if (!fs.existsSync(metaPath)) {
  console.error(`Unknown flavor "${flavor}". Missing ${metaPath}`);
  process.exit(1);
}

const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
const outDir = path.join(rootDir, 'dist', flavor);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

console.log(`Building "${meta.name}" (flavor=${flavor}) -> ${outDir}`);
execFileSync(
  'npx',
  ['expo', 'export', '--platform', 'web', '--clear', '--output-dir', outDir],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      APP_FLAVOR: flavor,
    },
  }
);

// Replace copied public/scenes with strictly the active brand's core scenes so
// no skin ships another brand's media files.
const scenesTs = fs.readFileSync(path.join(brandDir, 'scenes.ts'), 'utf8');
const keyMatches = [...scenesTs.matchAll(/webVideoUri:\s*'\/scenes\/([a-z0-9_-]+)\.mp4'/g)];
const requiredKeys = [...new Set(keyMatches.map((m) => m[1]))];

const outScenesDir = path.join(outDir, 'scenes');
fs.rmSync(outScenesDir, { recursive: true, force: true });
fs.mkdirSync(outScenesDir, { recursive: true });

const brandScenesDir = path.join(brandDir, 'scenes');
const sharedScenesDir = path.join(rootDir, 'assets', 'scenes');

for (const key of requiredKeys) {
  for (const ext of ['.mp4', '.webp']) {
    const filename = `${key}${ext}`;
    const brandCandidate = path.join(brandScenesDir, filename);
    const sharedCandidate = path.join(sharedScenesDir, filename);
    const src = fs.existsSync(brandCandidate)
      ? brandCandidate
      : fs.existsSync(sharedCandidate)
        ? sharedCandidate
        : null;
    if (!src) {
      console.error(`Missing scene asset for flavor "${flavor}": ${filename}`);
      process.exit(1);
    }
    fs.copyFileSync(src, path.join(outScenesDir, filename));
  }
}

// Copy any rendered seasonal art packs belonging strictly to this flavor.
const packsRoot = path.join(brandDir, 'packs');
let copiedPackSummary = [];
if (fs.existsSync(packsRoot)) {
  for (const entry of fs.readdirSync(packsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const packId = entry.name;
    const packScenesDir = path.join(packsRoot, packId, 'scenes');
    if (!fs.existsSync(packScenesDir)) continue;
    const destPackDir = path.join(outScenesDir, 'packs', packId);
    fs.mkdirSync(destPackDir, { recursive: true });
    let count = 0;
    for (const file of fs.readdirSync(packScenesDir)) {
      if (file.endsWith('.mp4') || file.endsWith('.webp')) {
        fs.copyFileSync(path.join(packScenesDir, file), path.join(destPackDir, file));
        if (file.endsWith('.mp4')) count += 1;
      }
    }
    if (count > 0) {
      copiedPackSummary.push(`${packId}(${count})`);
    }
  }
}

fs.writeFileSync(
  path.join(outDir, 'brand-meta.json'),
  JSON.stringify(meta, null, 2) + '\n',
  'utf8'
);

const vercelJsonSrc = path.join(rootDir, 'vercel.json');
if (fs.existsSync(vercelJsonSrc)) {
  fs.copyFileSync(vercelJsonSrc, path.join(outDir, 'vercel.json'));
}

console.log(
  `Built "${meta.name}" cleanly with ${requiredKeys.length} core scenes` +
    (copiedPackSummary.length > 0
      ? ` + seasonal packs: ${copiedPackSummary.join(', ')}.`
      : '.')
);
