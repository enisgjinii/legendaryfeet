/**
 * Slightly widens marker spacing in ASSET.glb (translation only, preserves mesh indices).
 * Run: node scripts/polish-markers-spacing.mjs
 */
import { execSync } from 'node:child_process';
import { copyFileSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INPUT = join(ROOT, 'public/model/ASSET.glb');
const OUTPUT = join(ROOT, 'public/model/ASSET.glb');
const MARKER_COUNT = 20;
/** Extra space between marker centers (1 = unchanged). */
const SPACING_GAIN = 1.14;
/** Minimum gap between adjacent marker bounds as a fraction of marker width. */
const MIN_GAP_RATIO = 0.18;
/** Shift entire marker row left in local mesh space (negative X). */
const ROW_SHIFT_X = -0.012;

const kmeansXZ = (pts, k) => {
  const xs = pts.map((p) => p[0]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  let centers = Array.from({ length: k }, (_, i) => [
    minX + ((maxX - minX) * (i + 0.5)) / k,
    pts.reduce((s, p) => s + p[2], 0) / pts.length,
  ]);
  const assign = new Int32Array(pts.length);

  for (let iter = 0; iter < 32; iter += 1) {
    const sums = Array.from({ length: k }, () => [0, 0, 0]);
    for (let i = 0; i < pts.length; i += 1) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c += 1) {
        const dx = pts[i][0] - centers[c][0];
        const dz = pts[i][2] - centers[c][1];
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      assign[i] = best;
      sums[best][0] += pts[i][0];
      sums[best][1] += pts[i][2];
      sums[best][2] += 1;
    }
    centers = sums.map((s, i) => (s[2] > 0 ? [s[0] / s[2], s[1] / s[2]] : centers[i]));
  }
  return { assign, centers };
};

const widenMarkers = (mesh) => {
  const prim = mesh.listPrimitives()[0];
  const pos = prim.getAttribute('POSITION');
  const arr = pos.getArray();

  const pts = [];
  for (let i = 0; i < arr.length; i += 3) {
    pts.push([arr[i], arr[i + 1], arr[i + 2]]);
  }

  const { assign } = kmeansXZ(
    pts.map((p) => [p[0], p[2]]),
    MARKER_COUNT,
  );

  const clusters = Array.from({ length: MARKER_COUNT }, () => ({
    indices: [],
    minX: Infinity,
    maxX: -Infinity,
    sumX: 0,
    sumY: 0,
    sumZ: 0,
  }));

  for (let i = 0; i < pts.length; i += 1) {
    const c = clusters[assign[i]];
    c.indices.push(i);
    c.minX = Math.min(c.minX, pts[i][0]);
    c.maxX = Math.max(c.maxX, pts[i][0]);
    c.sumX += pts[i][0];
    c.sumY += pts[i][1];
    c.sumZ += pts[i][2];
  }

  const active = clusters
    .filter((c) => c.indices.length > 0)
    .map((c) => ({
      ...c,
      centerX: c.sumX / c.indices.length,
      width: c.maxX - c.minX,
    }))
    .sort((a, b) => a.centerX - b.centerX);

  const n = active.length;
  const rowMid = (active[0].centerX + active[n - 1].centerX) / 2;
  const avgWidth = active.reduce((s, c) => s + c.width, 0) / n;
  const naturalPitch = n > 1 ? (active[n - 1].centerX - active[0].centerX) / (n - 1) : 0;
  const minPitch = avgWidth * (1 + MIN_GAP_RATIO);
  const pitch = Math.max(naturalPitch * SPACING_GAIN, minPitch);
  const halfSpan = n > 1 ? (pitch * (n - 1)) / 2 : 0;

  active.forEach((cluster, index) => {
    const targetX = (n > 1 ? rowMid - halfSpan + pitch * index : rowMid) + ROW_SHIFT_X;
    const deltaX = targetX - cluster.centerX;

    for (const vertexIndex of cluster.indices) {
      const base = vertexIndex * 3;
      arr[base] += deltaX;
    }
  });

  for (let i = 0; i < arr.length; i += 1) {
    if (!Number.isFinite(arr[i])) throw new Error('NaN in position buffer after polish');
  }
  pos.setArray(arr);
};

const tmp = mkdtempSync(join(tmpdir(), 'lf-markers-'));
const decoded = join(tmp, 'decoded.glb');
const polished = join(tmp, 'polished.glb');

try {
  copyFileSync(INPUT, `${INPUT}.pre-markers.bak`);

  console.log('Decoding…');
  execSync(
    `npx --yes @gltf-transform/cli optimize "${INPUT}" "${decoded}" --compress false --texture-compress false --flatten false --join false --instance false --simplify false`,
    { stdio: 'inherit', cwd: ROOT },
  );

  const io = new NodeIO();
  const doc = await io.read(decoded);
  const markers = doc.getRoot().listMeshes().find((m) => m.getName() === 'MARKERS');
  if (!markers) throw new Error('MARKERS mesh not found');

  console.log(`Widening ${MARKER_COUNT} markers (spacing ×${SPACING_GAIN})…`);
  widenMarkers(markers);

  await io.write(polished, doc);
  const welded = join(tmp, 'welded.glb');
  execSync(`npx --yes @gltf-transform/cli weld "${polished}" "${welded}"`, { stdio: 'inherit', cwd: ROOT });
  execSync(`npx --yes @gltf-transform/cli validate "${welded}"`, { stdio: 'inherit', cwd: ROOT });

  console.log('Compressing…');
  execSync(`npx --yes @gltf-transform/cli draco "${welded}" "${OUTPUT}"`, { stdio: 'inherit', cwd: ROOT });
  execSync(`npx --yes @gltf-transform/cli validate "${OUTPUT}"`, { stdio: 'inherit', cwd: ROOT });

  console.log(`Done → ${OUTPUT}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
