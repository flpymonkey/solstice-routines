const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const TEAM_ID = 'team_YVqvhdjN076VlxpoZUH7ynQF';
const TOKEN = process.env.VERCEL_TOKEN;

if (!TOKEN) {
  console.error('Missing VERCEL_TOKEN environment variable.');
  process.exit(1);
}

const flavor = (process.argv[2] || 'solstice').trim().toLowerCase();
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist', flavor);
const metaPath = path.join(rootDir, 'brands', flavor, 'app-meta.json');

if (!fs.existsSync(metaPath) || !fs.existsSync(distDir)) {
  console.error(`Missing brand or dist output for flavor "${flavor}". Run build:${flavor} first.`);
  process.exit(1);
}

const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
const projectName = meta.slug; // 'solstice-routines' or 'selah-devotions'

function walkFiles(dir, base = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.vercel') continue;
      results.push(...walkFiles(full, base));
    } else if (entry.isFile()) {
      const rel = path.relative(base, full).split(path.sep).join('/');
      results.push({ full, rel });
    }
  }
  return results;
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, json };
}

async function ensureProject() {
  const check = await apiJson(
    `https://api.vercel.com/v9/projects/${encodeURIComponent(projectName)}?teamId=${TEAM_ID}`
  );
  if (check.ok) {
    await apiJson(
      `https://api.vercel.com/v9/projects/${encodeURIComponent(projectName)}?teamId=${TEAM_ID}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          framework: null,
          buildCommand: null,
          outputDirectory: null,
        }),
      }
    );
    return check.json;
  }

  const created = await apiJson(
    `https://api.vercel.com/v10/projects?teamId=${TEAM_ID}`,
    {
      method: 'POST',
      body: JSON.stringify({
        name: projectName,
        framework: null,
      }),
    }
  );
  if (!created.ok) {
    throw new Error(
      `Failed to create Vercel project ${projectName} (${created.status}): ${JSON.stringify(created.json)}`
    );
  }
  return created.json;
}

async function uploadFile(fileInfo) {
  const data = fs.readFileSync(fileInfo.full);
  const sha = crypto.createHash('sha1').update(data).digest('hex');

  const res = await fetch(`https://api.vercel.com/v2/files?teamId=${TEAM_ID}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(data.length),
      'x-vercel-digest': sha,
    },
    body: data,
  });

  if (!res.ok && res.status !== 409) {
    const errText = await res.text();
    throw new Error(`Upload failed for ${fileInfo.rel} (${res.status}): ${errText}`);
  }

  return {
    file: fileInfo.rel,
    sha,
    size: data.length,
  };
}

async function main() {
  console.log(`Deploying "${meta.name}" (${projectName}) from ${distDir}...`);
  await ensureProject();

  const localFiles = walkFiles(distDir);
  const uploadedFiles = [];

  // Upload in small concurrent batches
  const batchSize = 6;
  for (let i = 0; i < localFiles.length; i += batchSize) {
    const batch = localFiles.slice(i, i + batchSize);
    const results = await Promise.all(batch.map(uploadFile));
    uploadedFiles.push(...results);
  }
  console.log(`Uploaded/verified ${uploadedFiles.length} files for ${projectName}.`);

  const createRes = await apiJson(
    `https://api.vercel.com/v13/deployments?teamId=${TEAM_ID}&skipAutoDetectionConfirmation=1`,
    {
      method: 'POST',
      body: JSON.stringify({
        name: projectName,
        project: projectName,
        target: 'production',
        files: uploadedFiles,
        projectSettings: {
          framework: null,
          buildCommand: null,
          outputDirectory: '.',
        },
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(
      `Deployment creation failed (${createRes.status}): ${JSON.stringify(createRes.json)}`
    );
  }

  const deploymentId = createRes.json.id;
  let state = createRes.json.readyState || createRes.json.status;
  let latest = createRes.json;

  const deadline = Date.now() + 180_000;
  while (state !== 'READY' && state !== 'ERROR' && state !== 'CANCELED') {
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for Vercel deployment ${deploymentId}`);
    }
    await new Promise((r) => setTimeout(r, 2500));
    const poll = await apiJson(
      `https://api.vercel.com/v13/deployments/${deploymentId}?teamId=${TEAM_ID}`
    );
    if (poll.ok) {
      latest = poll.json;
      state = latest.readyState || latest.status;
    }
  }

  if (state !== 'READY') {
    throw new Error(`Deployment ${deploymentId} ended in state ${state}: ${JSON.stringify(latest)}`);
  }

  const aliases = Array.isArray(latest.alias) ? latest.alias : [];
  const primaryDomain = aliases[0] || latest.url;
  console.log(`READY: https://${primaryDomain} (deployment: https://${latest.url})`);
  console.log(`ALIASES: ${aliases.map((a) => `https://${a}`).join(', ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
