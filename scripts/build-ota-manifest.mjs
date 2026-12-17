/**
 * Builds an expo-updates protocol manifest from an expo export directory.
 *
 * Usage: node scripts/build-ota-manifest.mjs <export-dir>
 *
 * The manifest follows the expo-updates "manifest protocol v1": it lists
 * the launch asset (the Hermes bundle) plus every exported asset, each with
 * its SHA-256 hash and an absolute URL. CI publishes the whole directory
 * (including this manifest) as GitHub release assets on the `ota-latest`
 * tag, so every URL is the release download URL of that same file.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';

const dir = process.argv[2] ?? 'ota-export';
const version = JSON.parse(readFileSync('app.json', 'utf8')).expo.version;

function walk(current) {
  const files = [];
  for (const entry of readdirSync(current)) {
    const full = join(current, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const OWNER = 'dexteromgen-rgb';
const REPO = 'CINE-Releases';
const TAG = 'ota-latest';
const baseUrl = `https://github.com/${OWNER}/${REPO}/releases/download/${TAG}`;

const CONTENT_TYPES = {
  '.js': 'application/javascript',
  '.hbc': 'application/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ttf': 'application/octet-stream',
  '.otf': 'application/octet-stream',
  '.json': 'application/json',
};

const all = walk(dir).filter((file) => basename(file) !== 'ota-manifest.json');
const assetFor = (file) => {
  const rel = relative(dir, file).split('\\').join('/');
  const contentType = CONTENT_TYPES[rel.slice(rel.lastIndexOf('.'))] ?? 'application/octet-stream';
  const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
  return {
    key: rel,
    contentType,
    hash,
    url: `${baseUrl}/${encodeURIComponent(rel)}`,
  };
};

const launch = all
  .filter((file) => /\.hbc$|\/bundle_[^/]*\.js$|_bundle\.js$/.test(file))
  .sort((a, b) => b.length - a.length)[0];
if (!launch) throw new Error('No launch bundle found in export');

const manifest = {
  id: createHash('sha256').update(String(Date.now())).digest('hex').slice(0, 32),
  createdAt: new Date().toISOString(),
  runtimeVersion: version,
  launchAsset: assetFor(launch),
  assets: all.filter((file) => file !== launch).map(assetFor),
  extra: {
    expoClient: JSON.parse(readFileSync('app.json', 'utf8')).expo,
  },
};

writeFileSync(join(dir, 'ota-manifest.json'), JSON.stringify(manifest));
console.log(`OTA manifest written: ${manifest.assets.length + 1} assets, runtime ${version}`);
