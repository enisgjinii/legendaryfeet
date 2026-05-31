/**
 * Aligns crayon/marker rows in ASSET.glb: parallel orientation, even spacing, level ruler.
 * Run: node scripts/polish-asset-glb.mjs
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INPUT = join(ROOT, 'public/model/ASSET.glb');
const OUTPUT = join(ROOT, 'public/model/ASSET.glb');

const ROW_MESHES = [
  { name: 'CRAYONS', count: 24, axis: [1, 0, 0] },
  { name: 'MARKERS', count: 20, axis: [1, 0, 0] },
];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len3 = (v) => Math.hypot(v[0], v[1], v[2]);
const norm3 = (v) => {
  const l = len3(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale3 = (v, s) => [v[0] * s, v[1] * s, v[2] * s];

const quatFromUnitVectors = (from, to) => {
  const a = norm3(from);
  const b = norm3(to);
  const c = dot(a, b) + 1;
  if (c < 1e-6) {
    const axis = Math.abs(a[0]) > 0.5 ? [0, 1, 0] : [1, 0, 0];
    const v = norm3(cross(a, axis));
    return [v[0], v[1], v[2], 0];
  }
  const v = cross(a, b);
  const q = [v[0], v[1], v[2], c];
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
};

const rotateByQuat = (v, q) => {
  const [qx, qy, qz, qw] = q;
  const ix = qw * v[0] + qy * v[2] - qz * v[1];
  const iy = qw * v[1] + qz * v[0] - qx * v[2];
  const iz = qw * v[2] + qx * v[1] - qy * v[0];
  const iw = -qx * v[0] - qy * v[1] - qz * v[2];
  return [
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  ];
};

const principalAxis = (points) => {
  if (points.length === 0) {
    return { mean: [0, 0, 0], axis: [1, 0, 0] };
  }
  const n = points.length;
  const mean = [0, 0, 0];
  for (const p of points) {
    mean[0] += p[0];
    mean[1] += p[1];
    mean[2] += p[2];
  }
  mean[0] /= n;
  mean[1] /= n;
  mean[2] /= n;

  if (n < 3) {
    return { mean, axis: [1, 0, 0] };
  }

  let axis = [1, 0, 0];
  for (let iter = 0; iter < 24; iter += 1) {
    const next = [0, 0, 0];
    for (const p of points) {
      const d = sub3(p, mean);
      const proj = dot(d, axis);
      next[0] += proj * d[0];
      next[1] += proj * d[1];
      next[2] += proj * d[2];
    }
    const nextLen = len3(next);
    if (nextLen < 1e-8) break;
    axis = norm3(next);
  }
  return { mean, axis: norm3(axis) };
};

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
    centers = sums.map((s, i) => (
      s[2] > 0 ? [s[0] / s[2], s[1] / s[2]] : centers[i]
    ));
  }
  return { assign, centers };
};

const polishRowMesh = (mesh, count, targetAxis) => {
  const prim = mesh.listPrimitives()[0];
  const pos = prim.getAttribute('POSITION');
  const arr = pos.getArray();

  const pts = [];
  for (let i = 0; i < arr.length; i += 3) {
    pts.push([arr[i], arr[i + 1], arr[i + 2]]);
  }

  const { assign, centers } = kmeansXZ(
    pts.map((p) => [p[0], p[2]]),
    count,
  );

  /** @type {number[][][]} */
  const clusters = Array.from({ length: count }, () => []);
  /** @type {number[]} */
  const clusterIndices = Array.from({ length: count }, () => []);
  for (let i = 0; i < pts.length; i += 1) {
    clusters[assign[i]].push(pts[i]);
    clusterIndices[assign[i]].push(i);
  }

  const clusterMeta = clusters
    .map((points, index) => {
      if (points.length === 0) return null;
      const { mean, axis } = principalAxis(points);
      const sign = dot(axis, targetAxis) < 0 ? -1 : 1;
      return {
        vertexIndices: clusterIndices[index],
        mean,
        axis: scale3(axis, sign),
      };
    })
    .filter(Boolean);

  clusterMeta.sort((a, b) => a.mean[0] - b.mean[0]);
  const activeCount = clusterMeta.length;
  if (activeCount === 0) return;

  const minX = clusterMeta[0].mean[0];
  const maxX = clusterMeta[activeCount - 1].mean[0];
  const pitch = activeCount > 1 ? (maxX - minX) / (activeCount - 1) : 0;
  const targetZ = clusterMeta.reduce((s, c) => s + c.mean[2], 0) / activeCount;
  const targetY = clusterMeta.reduce((s, c) => s + c.mean[1], 0) / activeCount;

  clusterMeta.forEach((cluster, sorted) => {
    const targetCenter = [
      activeCount > 1 ? minX + pitch * sorted : minX,
      targetY,
      targetZ,
    ];
    const clusterQuat = quatFromUnitVectors(cluster.axis, targetAxis);

    for (const vertexIndex of cluster.vertexIndices) {
      const p = pts[vertexIndex];
      const local = sub3(p, cluster.mean);
      const rotated = rotateByQuat(local, clusterQuat);
      const placed = add3(rotated, targetCenter);
      const base = vertexIndex * 3;
      arr[base] = placed[0];
      arr[base + 1] = placed[1];
      arr[base + 2] = placed[2];
    }
  });

  pos.setArray(arr);
  recomputePositionBounds(pos);
};

const recomputePositionBounds = (accessor) => {
  const arr = accessor.getArray();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < arr.length; i += 3) {
    for (let j = 0; j < 3; j += 1) {
      const v = arr[i + j];
      if (!Number.isFinite(v)) continue;
      min[j] = Math.min(min[j], v);
      max[j] = Math.max(max[j], v);
    }
  }
  accessor.setMin(min);
  accessor.setMax(max);
};

const alignRuler = (mesh) => {
  const prim = mesh.listPrimitives()[0];
  const pos = prim.getAttribute('POSITION');
  const arr = pos.getArray();
  const pts = [];
  for (let i = 0; i < arr.length; i += 3) {
    pts.push([arr[i], arr[i + 1], arr[i + 2]]);
  }
  const { mean, axis } = principalAxis(pts);
  const targetAxis = [0, 1, 0];
  const sign = dot(axis, targetAxis) < 0 ? -1 : 1;
  const q = quatFromUnitVectors(scale3(axis, sign), targetAxis);

  for (let i = 0; i < arr.length; i += 3) {
    const local = sub3([arr[i], arr[i + 1], arr[i + 2]], mean);
    const rotated = rotateByQuat(local, q);
    const placed = add3(rotated, mean);
    arr[i] = placed[0];
    arr[i + 1] = placed[1];
    arr[i + 2] = placed[2];
  }
  pos.setArray(arr);
  recomputePositionBounds(pos);
};

const tmp = mkdtempSync(join(tmpdir(), 'lf-polish-'));
const decoded = join(tmp, 'decoded.glb');
const polished = join(tmp, 'polished.glb');

try {
  console.log('Decoding Draco…');
  execSync(
    `npx --yes @gltf-transform/cli optimize "${INPUT}" "${decoded}" --compress false --texture-compress false --flatten false --join false --instance false --simplify false`,
    { stdio: 'inherit', cwd: ROOT },
  );

  const io = new NodeIO();
  const doc = await io.read(decoded);
  const meshes = doc.getRoot().listMeshes();

  for (const spec of ROW_MESHES) {
    const mesh = meshes.find((m) => m.getName() === spec.name);
    if (!mesh) throw new Error(`Missing mesh: ${spec.name}`);
    console.log(`Polishing ${spec.name} (${spec.count} items)…`);
    polishRowMesh(mesh, spec.count, spec.axis);
  }

  const ruler = meshes.find((m) => m.getName() === 'Ruler');
  if (ruler) {
    console.log('Aligning Ruler…');
    alignRuler(ruler);
  }

  await io.write(polished, doc);

  console.log('Validating polished geometry…');
  execSync(
    `npx --yes @gltf-transform/cli validate "${polished}"`,
    { stdio: 'inherit', cwd: ROOT },
  );

  console.log('Compressing with Draco…');
  execSync(
    `npx --yes @gltf-transform/cli draco "${polished}" "${OUTPUT}"`,
    { stdio: 'inherit', cwd: ROOT },
  );

  execSync(
    `npx --yes @gltf-transform/cli validate "${OUTPUT}"`,
    { stdio: 'inherit', cwd: ROOT },
  );

  const sizeMb = (readFileSync(OUTPUT).length / 1e6).toFixed(2);
  console.log(`Done → ${OUTPUT} (${sizeMb} MB)`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
