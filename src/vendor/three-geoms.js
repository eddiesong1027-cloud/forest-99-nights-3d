import { Vector3 } from "./three-math.js";

let _geomId = 1;

export class BufferGeometry {
  constructor() {
    this.id = _geomId++;
    this.positions = new Float32Array(0);
    this.normals = new Float32Array(0);
    this.uvs = new Float32Array(0);
    this.indices = new Uint16Array(0);
    this.boundingRadius = 1;
    this.parameters = {};
    this.userData = {};
    this._onDispose = null;
  }
  _finalize(pos, norm, uv, idx) {
    this.positions = pos instanceof Float32Array ? pos : new Float32Array(pos);
    this.normals = norm instanceof Float32Array ? norm : new Float32Array(norm);
    this.uvs = uv instanceof Float32Array ? uv : new Float32Array(uv);
    if (idx instanceof Uint16Array || idx instanceof Uint32Array) {
      this.indices = idx;
    } else {
      const maxIdx = this.positions.length / 3;
      this.indices = maxIdx > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
    }
    let maxR2 = 0;
    for (let i = 0; i < this.positions.length; i += 3) {
      const r2 =
        this.positions[i] * this.positions[i] +
        this.positions[i + 1] * this.positions[i + 1] +
        this.positions[i + 2] * this.positions[i + 2];
      if (r2 > maxR2) maxR2 = r2;
    }
    this.boundingRadius = Math.sqrt(maxR2) || 1;
  }
  dispose() {
    if (this._onDispose) this._onDispose(this);
  }
}

export class BoxGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, depth = 1) {
    super();
    this.parameters = { width, height, depth };
    const hw = width / 2, hh = height / 2, hd = depth / 2;
    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];
    function face(corners, n) {
      const base = pos.length / 3;
      const fuv = [[0, 1], [1, 1], [1, 0], [0, 0]];
      for (let i = 0; i < 4; i++) {
        pos.push(corners[i][0], corners[i][1], corners[i][2]);
        norm.push(n[0], n[1], n[2]);
        uv.push(fuv[i][0], fuv[i][1]);
      }
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
    // +X, -X, +Y, -Y, +Z, -Z (CCW when viewed from outside)
    face([[hw, hh, hd], [hw, hh, -hd], [hw, -hh, -hd], [hw, -hh, hd]], [1, 0, 0]);
    face([[-hw, hh, -hd], [-hw, hh, hd], [-hw, -hh, hd], [-hw, -hh, -hd]], [-1, 0, 0]);
    face([[-hw, hh, -hd], [hw, hh, -hd], [hw, hh, hd], [-hw, hh, hd]], [0, 1, 0]);
    face([[-hw, -hh, hd], [hw, -hh, hd], [hw, -hh, -hd], [-hw, -hh, -hd]], [0, -1, 0]);
    face([[-hw, hh, hd], [hw, hh, hd], [hw, -hh, hd], [-hw, -hh, hd]], [0, 0, 1]);
    face([[hw, hh, -hd], [-hw, hh, -hd], [-hw, -hh, -hd], [hw, -hh, -hd]], [0, 0, -1]);
    this._finalize(pos, norm, uv, idx);
  }
}

export class PlaneGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, widthSegments = 1, heightSegments = 1) {
    super();
    this.parameters = { width, height, widthSegments, heightSegments };
    const gridX = Math.max(1, Math.floor(widthSegments));
    const gridY = Math.max(1, Math.floor(heightSegments));
    const hw = width / 2, hh = height / 2;
    const segW = width / gridX, segH = height / gridY;
    const pos = [], norm = [], uv = [], idx = [];
    for (let iy = 0; iy <= gridY; iy++) {
      const y = hh - iy * segH;
      for (let ix = 0; ix <= gridX; ix++) {
        const x = -hw + ix * segW;
        pos.push(x, y, 0);
        norm.push(0, 0, 1);
        uv.push(ix / gridX, 1 - iy / gridY);
      }
    }
    const row = gridX + 1;
    for (let iy = 0; iy < gridY; iy++) {
      for (let ix = 0; ix < gridX; ix++) {
        const a = iy * row + ix;
        const b = (iy + 1) * row + ix;
        const c = (iy + 1) * row + ix + 1;
        const d = iy * row + ix + 1;
        idx.push(a, b, d, b, c, d);
      }
    }
    this._finalize(pos, norm, uv, idx);
  }
}

export class CircleGeometry extends BufferGeometry {
  constructor(radius = 1, segments = 8, thetaStart = 0, thetaLength = Math.PI * 2) {
    super();
    segments = Math.max(3, Math.floor(segments));
    this.parameters = { radius, segments, thetaStart, thetaLength };
    const pos = [0, 0, 0];
    const norm = [0, 0, 1];
    const uv = [0.5, 0.5];
    const idx = [];
    for (let s = 0; s <= segments; s++) {
      const a = thetaStart + (s / segments) * thetaLength;
      const vx = radius * Math.cos(a);
      const vy = radius * Math.sin(a);
      pos.push(vx, vy, 0);
      norm.push(0, 0, 1);
      uv.push(0.5 + (vx / radius) * 0.5, 0.5 + (vy / radius) * 0.5);
    }
    for (let s = 1; s <= segments; s++) {
      idx.push(s, s + 1, 0);
    }
    this._finalize(pos, norm, uv, idx);
  }
}

export class RingGeometry extends BufferGeometry {
  constructor(innerRadius = 0.5, outerRadius = 1, thetaSegments = 8) {
    super();
    thetaSegments = Math.max(3, Math.floor(thetaSegments));
    this.parameters = { innerRadius, outerRadius, thetaSegments };
    const pos = [], norm = [], uv = [], idx = [];
    const radii = [innerRadius, outerRadius];
    for (let j = 0; j < 2; j++) {
      const r = radii[j];
      for (let i = 0; i <= thetaSegments; i++) {
        const a = (i / thetaSegments) * Math.PI * 2;
        const x = r * Math.cos(a);
        const y = r * Math.sin(a);
        pos.push(x, y, 0);
        norm.push(0, 0, 1);
        uv.push((x / outerRadius + 1) * 0.5, (y / outerRadius + 1) * 0.5);
      }
    }
    const row = thetaSegments + 1;
    for (let i = 0; i < thetaSegments; i++) {
      const a = i;
      const b = i + row;
      const c = i + 1 + row;
      const d = i + 1;
      idx.push(a, b, d, b, c, d);
    }
    this._finalize(pos, norm, uv, idx);
  }
}

export class CylinderGeometry extends BufferGeometry {
  constructor(
    radiusTop = 1,
    radiusBottom = 1,
    height = 1,
    radialSegments = 8,
    heightSegments = 1,
    openEnded = false
  ) {
    super();
    radialSegments = Math.max(3, Math.floor(radialSegments));
    heightSegments = Math.max(1, Math.floor(heightSegments));
    this.parameters = { radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded };
    const pos = [], norm = [], uv = [], idx = [];
    const halfH = height / 2;
    const slope = (radiusBottom - radiusTop) / (height || 1);
    let index = 0;
    const grid = [];

    for (let y = 0; y <= heightSegments; y++) {
      const row = [];
      const v = y / heightSegments;
      const r = v * (radiusBottom - radiusTop) + radiusTop;
      for (let x = 0; x <= radialSegments; x++) {
        const u = x / radialSegments;
        const theta = u * Math.PI * 2;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        pos.push(r * sinT, -v * height + halfH, r * cosT);
        const nLen = Math.hypot(sinT, slope, cosT) || 1;
        norm.push(sinT / nLen, slope / nLen, cosT / nLen);
        uv.push(u, 1 - v);
        row.push(index++);
      }
      grid.push(row);
    }
    for (let x = 0; x < radialSegments; x++) {
      for (let y = 0; y < heightSegments; y++) {
        const a = grid[y][x];
        const b = grid[y + 1][x];
        const c = grid[y + 1][x + 1];
        const d = grid[y][x + 1];
        idx.push(a, b, d, b, c, d);
      }
    }

    const addCap = (top) => {
      const r = top ? radiusTop : radiusBottom;
      if (r <= 0) return;
      const sign = top ? 1 : -1;
      const centerIdx = index++;
      pos.push(0, halfH * sign, 0);
      norm.push(0, sign, 0);
      uv.push(0.5, 0.5);
      const startRing = index;
      for (let x = 0; x <= radialSegments; x++) {
        const u = x / radialSegments;
        const theta = u * Math.PI * 2;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        pos.push(r * sinT, halfH * sign, r * cosT);
        norm.push(0, sign, 0);
        uv.push(cosT * 0.5 + 0.5, sinT * 0.5 * sign + 0.5);
        index++;
      }
      for (let x = 0; x < radialSegments; x++) {
        const i1 = startRing + x;
        const i2 = startRing + x + 1;
        if (top) idx.push(i1, i2, centerIdx);
        else idx.push(i2, i1, centerIdx);
      }
    };
    if (!openEnded) {
      addCap(true);
      addCap(false);
    }
    this._finalize(pos, norm, uv, idx);
  }
}

export class ConeGeometry extends CylinderGeometry {
  constructor(radius = 1, height = 1, radialSegments = 8, heightSegments = 1, openEnded = false) {
    super(0, radius, height, radialSegments, heightSegments, openEnded);
    this.parameters = { radius, height, radialSegments, heightSegments, openEnded };
  }
}

export class SphereGeometry extends BufferGeometry {
  constructor(radius = 1, widthSegments = 8, heightSegments = 6) {
    super();
    widthSegments = Math.max(3, Math.floor(widthSegments));
    heightSegments = Math.max(2, Math.floor(heightSegments));
    this.parameters = { radius, widthSegments, heightSegments };
    const pos = [], norm = [], uv = [], idx = [];
    const grid = [];
    let index = 0;

    for (let iy = 0; iy <= heightSegments; iy++) {
      const row = [];
      const v = iy / heightSegments;
      const theta = v * Math.PI;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let ix = 0; ix <= widthSegments; ix++) {
        const u = ix / widthSegments;
        const phi = u * Math.PI * 2;
        const nx = -Math.cos(phi) * sinT;
        const ny = cosT;
        const nz = Math.sin(phi) * sinT;
        pos.push(radius * nx, radius * ny, radius * nz);
        norm.push(nx, ny, nz);
        uv.push(u, 1 - v);
        row.push(index++);
      }
      grid.push(row);
    }
    for (let iy = 0; iy < heightSegments; iy++) {
      for (let ix = 0; ix < widthSegments; ix++) {
        const a = grid[iy][ix + 1];
        const b = grid[iy][ix];
        const c = grid[iy + 1][ix];
        const d = grid[iy + 1][ix + 1];
        if (iy !== 0) idx.push(a, b, d);
        if (iy !== heightSegments - 1) idx.push(b, c, d);
      }
    }
    this._finalize(pos, norm, uv, idx);
  }
}

export class TorusGeometry extends BufferGeometry {
  constructor(radius = 1, tube = 0.4, radialSegments = 8, tubularSegments = 6, arc = Math.PI * 2) {
    super();
    radialSegments = Math.max(3, Math.floor(radialSegments));
    tubularSegments = Math.max(3, Math.floor(tubularSegments));
    this.parameters = { radius, tube, radialSegments, tubularSegments, arc };
    const pos = [], norm = [], uv = [], idx = [];
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cosV = Math.cos(v), sinV = Math.sin(v);
      for (let i = 0; i <= tubularSegments; i++) {
        const u = (i / tubularSegments) * arc;
        const cosU = Math.cos(u), sinU = Math.sin(u);
        const x = (radius + tube * cosV) * cosU;
        const y = (radius + tube * cosV) * sinU;
        const z = tube * sinV;
        pos.push(x, y, z);
        norm.push(cosV * cosU, cosV * sinU, sinV);
        uv.push(i / tubularSegments, j / radialSegments);
      }
    }
    const stride = tubularSegments + 1;
    for (let j = 1; j <= radialSegments; j++) {
      for (let i = 1; i <= tubularSegments; i++) {
        const a = stride * j + i - 1;
        const b = stride * (j - 1) + i - 1;
        const c = stride * (j - 1) + i;
        const d = stride * j + i;
        idx.push(a, b, d, b, c, d);
      }
    }
    this._finalize(pos, norm, uv, idx);
  }
}

function buildPolyhedron(baseVerts, baseFaces, radius, detail) {
  const divs = Math.min(2, Math.max(0, Math.floor(detail || 0)));
  let tris = [];
  const normV = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  for (let i = 0; i < baseFaces.length; i += 3) {
    tris.push([
      normV(baseVerts[baseFaces[i]]),
      normV(baseVerts[baseFaces[i + 1]]),
      normV(baseVerts[baseFaces[i + 2]]),
    ]);
  }
  for (let d = 0; d < divs; d++) {
    const next = [];
    for (const [a, b, c] of tris) {
      const ab = normV([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]);
      const bc = normV([(b[0] + c[0]) * 0.5, (b[1] + c[1]) * 0.5, (b[2] + c[2]) * 0.5]);
      const ca = normV([(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5, (c[2] + a[2]) * 0.5]);
      next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
    tris = next;
  }
  const pos = [], norm = [], uv = [], idx = [];
  const pA = new Vector3(), pB = new Vector3(), pC = new Vector3();
  const abV = new Vector3(), acV = new Vector3(), fn = new Vector3();
  let k = 0;
  for (const [a, b, c] of tris) {
    pA.set(a[0] * radius, a[1] * radius, a[2] * radius);
    pB.set(b[0] * radius, b[1] * radius, b[2] * radius);
    pC.set(c[0] * radius, c[1] * radius, c[2] * radius);
    abV.subVectors(pB, pA);
    acV.subVectors(pC, pA);
    fn.crossVectors(abV, acV).normalize();
    pos.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z, pC.x, pC.y, pC.z);
    norm.push(fn.x, fn.y, fn.z, fn.x, fn.y, fn.z, fn.x, fn.y, fn.z);
    uv.push(0, 0, 1, 0, 0.5, 1);
    idx.push(k, k + 1, k + 2);
    k += 3;
  }
  return { pos, norm, uv, idx };
}

export class OctahedronGeometry extends BufferGeometry {
  constructor(radius = 1, detail = 0) {
    super();
    this.parameters = { radius, detail };
    const verts = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const faces = [
      0, 2, 4, 0, 4, 3, 0, 3, 5, 0, 5, 2,
      1, 2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2,
    ];
    const g = buildPolyhedron(verts, faces, radius, detail);
    this._finalize(g.pos, g.norm, g.uv, g.idx);
  }
}

export class IcosahedronGeometry extends BufferGeometry {
  constructor(radius = 1, detail = 0) {
    super();
    this.parameters = { radius, detail };
    const t = (1 + Math.sqrt(5)) / 2;
    const verts = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ];
    const faces = [
      0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11,
      1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
      3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
      4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
    ];
    const g = buildPolyhedron(verts, faces, radius, detail);
    this._finalize(g.pos, g.norm, g.uv, g.idx);
  }
}

export class DodecahedronGeometry extends BufferGeometry {
  constructor(radius = 1, detail = 0) {
    super();
    this.parameters = { radius, detail };
    const t = (1 + Math.sqrt(5)) / 2;
    const r = 1 / t;
    const verts = [
      [-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1],
      [1, -1, -1], [1, -1, 1], [1, 1, -1], [1, 1, 1],
      [0, -r, -t], [0, -r, t], [0, r, -t], [0, r, t],
      [-r, -t, 0], [-r, t, 0], [r, -t, 0], [r, t, 0],
      [-t, 0, -r], [t, 0, -r], [-t, 0, r], [t, 0, r],
    ];
    const faces = [
      3, 11, 7, 3, 7, 15, 3, 15, 13,
      7, 19, 17, 7, 17, 6, 7, 6, 15,
      17, 4, 8, 17, 8, 10, 17, 10, 6,
      8, 0, 16, 8, 16, 2, 8, 2, 10,
      0, 12, 1, 0, 1, 18, 0, 18, 16,
      6, 10, 2, 6, 2, 13, 6, 13, 15,
      2, 16, 18, 2, 18, 3, 2, 3, 13,
      18, 1, 9, 18, 9, 11, 18, 11, 3,
      4, 14, 12, 4, 12, 0, 4, 0, 8,
      11, 9, 5, 11, 5, 19, 11, 19, 7,
      19, 5, 14, 19, 14, 4, 19, 4, 17,
      1, 12, 14, 1, 14, 5, 1, 5, 9,
    ];
    const g = buildPolyhedron(verts, faces, radius, detail);
    this._finalize(g.pos, g.norm, g.uv, g.idx);
  }
}

export class Shape {
  constructor() {
    this.points = [];
  }
  moveTo(x, y) {
    this.points = [[x, y]];
    return this;
  }
  lineTo(x, y) {
    this.points.push([x, y]);
    return this;
  }
}

function triangulatePolygon2D(pts) {
  const clean = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-6) {
      clean.push(p);
    }
  }
  if (clean.length > 2) {
    const first = clean[0], last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6) clean.pop();
  }
  const n = clean.length;
  if (n < 3) return { pts: clean, idx: [] };

  // Compute signed area to enforce CCW winding
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = clean[i];
    const [x2, y2] = clean[(i + 1) % n];
    area += x1 * y2 - x2 * y1;
  }
  const ordered = area < 0 ? clean.slice().reverse() : clean;
  const indices = ordered.map((_, i) => i);
  const out = [];

  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTri = (p, a, b, c) => {
    const c1 = cross(a, b, p);
    const c2 = cross(b, c, p);
    const c3 = cross(c, a, p);
    return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
  };

  let guard = 0;
  while (indices.length > 3 && guard++ < n * n) {
    let clipped = false;
    for (let i = 0; i < indices.length; i++) {
      const iPrev = indices[(i - 1 + indices.length) % indices.length];
      const iCurr = indices[i];
      const iNext = indices[(i + 1) % indices.length];
      const a = ordered[iPrev], b = ordered[iCurr], c = ordered[iNext];
      if (cross(a, b, c) <= 1e-9) continue;
      let contains = false;
      for (let j = 0; j < indices.length; j++) {
        const idxJ = indices[j];
        if (idxJ === iPrev || idxJ === iCurr || idxJ === iNext) continue;
        if (inTri(ordered[idxJ], a, b, c)) {
          contains = true;
          break;
        }
      }
      if (!contains) {
        out.push(iPrev, iCurr, iNext);
        indices.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (indices.length === 3) out.push(indices[0], indices[1], indices[2]);
  return { pts: ordered, idx: out };
}

export class ShapeGeometry extends BufferGeometry {
  constructor(shape) {
    super();
    const { pts, idx } = triangulatePolygon2D((shape && shape.points) || []);
    const pos = [], norm = [], uv = [];
    for (let i = 0; i < pts.length; i++) {
      pos.push(pts[i][0], pts[i][1], 0);
      norm.push(0, 0, 1);
      uv.push(pts[i][0] * 0.05 + 0.5, pts[i][1] * 0.05 + 0.5);
    }
    this._finalize(pos, norm, uv, idx);
  }
}
