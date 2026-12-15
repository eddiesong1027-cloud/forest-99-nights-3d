import { Vector2, Vector3, Euler, Quaternion, Matrix4, Color, DEG2RAD } from "./three-math.js";
import {
  BufferGeometry,
  BoxGeometry,
  PlaneGeometry,
  CircleGeometry,
  RingGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  TorusGeometry,
  OctahedronGeometry,
  IcosahedronGeometry,
  DodecahedronGeometry,
  Shape,
  ShapeGeometry,
} from "./three-geoms.js";

export {
  Vector2,
  Vector3,
  Euler,
  Quaternion,
  Matrix4,
  Color,
  BoxGeometry,
  PlaneGeometry,
  CircleGeometry,
  RingGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  TorusGeometry,
  OctahedronGeometry,
  IcosahedronGeometry,
  DodecahedronGeometry,
  Shape,
  ShapeGeometry,
};

export const FrontSide = 0;
export const BackSide = 1;
export const DoubleSide = 2;
export const RepeatWrapping = 1000;
export const ClampToEdgeWrapping = 1001;

let _objId = 1;
let _texId = 1;

export class Object3D {
  constructor() {
    this.id = _objId++;
    this.name = "";
    this.visible = true;
    this.position = new Vector3();
    this.rotation = new Euler();
    this.quaternion = new Quaternion();
    this.scale = new Vector3(1, 1, 1);
    this.matrix = new Matrix4();
    this.matrixWorld = new Matrix4();
    this.parent = null;
    this.children = [];
    this.userData = {};
    this.renderOrder = 0;

    let syncing = false;
    this.rotation._onChange(() => {
      if (syncing) return;
      syncing = true;
      this.quaternion.setFromEuler(this.rotation, false);
      syncing = false;
    });
    this.quaternion._onChange(() => {
      if (syncing) return;
      syncing = true;
      this.rotation.setFromQuaternion(this.quaternion, undefined, false);
      syncing = false;
    });
  }
  add(...objs) {
    for (const obj of objs) {
      if (!obj || obj === this) continue;
      if (obj.parent) obj.parent.remove(obj);
      obj.parent = this;
      this.children.push(obj);
    }
    return this;
  }
  remove(...objs) {
    for (const obj of objs) {
      const idx = this.children.indexOf(obj);
      if (idx >= 0) {
        obj.parent = null;
        this.children.splice(idx, 1);
      }
    }
    return this;
  }
  traverse(cb) {
    cb(this);
    for (let i = 0; i < this.children.length; i++) {
      this.children[i].traverse(cb);
    }
  }
  getObjectByName(name) {
    if (this.name === name) return this;
    for (let i = 0; i < this.children.length; i++) {
      const found = this.children[i].getObjectByName(name);
      if (found) return found;
    }
    return undefined;
  }
  updateMatrix() {
    this.matrix.compose(this.position, this.quaternion, this.scale);
  }
  updateMatrixWorld(force) {
    this.updateMatrix();
    if (this.parent) {
      this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    } else {
      this.matrixWorld.copy(this.matrix);
    }
    for (let i = 0; i < this.children.length; i++) {
      this.children[i].updateMatrixWorld(force);
    }
  }
  updateWorldMatrix(updateParents, updateChildren) {
    if (updateParents && this.parent) {
      this.parent.updateWorldMatrix(true, false);
    }
    this.updateMatrix();
    if (this.parent) {
      this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    } else {
      this.matrixWorld.copy(this.matrix);
    }
    if (updateChildren) {
      for (let i = 0; i < this.children.length; i++) {
        this.children[i].updateWorldMatrix(false, true);
      }
    }
  }
  getWorldPosition(target = new Vector3()) {
    this.updateWorldMatrix(true, false);
    const e = this.matrixWorld.elements;
    return target.set(e[12], e[13], e[14]);
  }
  _copyProps(src, recursive = true) {
    this.name = src.name;
    this.visible = src.visible;
    this.renderOrder = src.renderOrder;
    this.position.copy(src.position);
    this.rotation.copy(src.rotation);
    this.quaternion.copy(src.quaternion);
    this.scale.copy(src.scale);
    this.userData = { ...src.userData };
    if (recursive !== false) {
      for (let i = 0; i < src.children.length; i++) {
        this.add(src.children[i].clone(true));
      }
    }
    return this;
  }
  clone(recursive = true) {
    return new this.constructor()._copyProps(this, recursive);
  }
}

export class Group extends Object3D {
  constructor() {
    super();
    this.isGroup = true;
  }
}

export class Fog {
  constructor(color = 0xffffff, near = 1, far = 1000) {
    this.color = new Color(color);
    this.near = near;
    this.far = far;
  }
}

export class Scene extends Object3D {
  constructor() {
    super();
    this.isScene = true;
    this.background = null;
    this.fog = null;
  }
}

export class PerspectiveCamera extends Object3D {
  constructor(fov = 50, aspect = 1, near = 0.1, far = 2000) {
    super();
    this.isCamera = true;
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
    this.projectionMatrix = new Matrix4();
    this.matrixWorldInverse = new Matrix4();
    this.updateProjectionMatrix();
  }
  updateProjectionMatrix() {
    const near = this.near;
    const top = near * Math.tan(DEG2RAD * 0.5 * this.fov);
    const height = 2 * top;
    const width = this.aspect * height;
    const left = -0.5 * width;
    this.projectionMatrix.makePerspective(left, left + width, top, top - height, near, this.far);
  }
}

export class AmbientLight extends Object3D {
  constructor(color = 0xffffff, intensity = 1) {
    super();
    this.isLight = true;
    this.lightType = "ambient";
    this.color = new Color(color);
    this.intensity = intensity;
  }
}

export class DirectionalLight extends Object3D {
  constructor(color = 0xffffff, intensity = 1) {
    super();
    this.isLight = true;
    this.lightType = "directional";
    this.color = new Color(color);
    this.intensity = intensity;
  }
}

export class PointLight extends Object3D {
  constructor(color = 0xffffff, intensity = 1, distance = 0, decay = 1) {
    super();
    this.isLight = true;
    this.lightType = "point";
    this.color = new Color(color);
    this.intensity = intensity;
    this.distance = distance;
    this.decay = decay;
  }
}

export class CanvasTexture {
  constructor(image) {
    this.id = _texId++;
    this.image = image;
    this.needsUpdate = true;
    this.anisotropy = 1;
    this.wrapS = ClampToEdgeWrapping;
    this.wrapT = ClampToEdgeWrapping;
    this.repeat = new Vector2(1, 1);
    this.userData = {};
    this._onDispose = null;
  }
  dispose() {
    if (this._onDispose) this._onDispose(this);
  }
}

class Material {
  constructor(kind, params = {}) {
    this.kind = kind;
    this.color = new Color(params.color !== undefined ? params.color : 0xffffff);
    this.emissive = new Color(params.emissive !== undefined ? params.emissive : 0x000000);
    this.map = params.map || null;
    this.transparent = !!params.transparent;
    this.opacity = params.opacity !== undefined ? params.opacity : 1;
    this.side = params.side !== undefined ? params.side : FrontSide;
    this.depthTest = params.depthTest !== undefined ? params.depthTest : true;
    this.depthWrite = params.depthWrite !== undefined ? params.depthWrite : true;
    this.fog = params.fog !== undefined ? params.fog : true;
    this.roughness = params.roughness !== undefined ? params.roughness : 0.5;
    this.metalness = params.metalness !== undefined ? params.metalness : 0;
    this.userData = {};
    this.needsUpdate = false;
  }
  clone() {
    const m = new this.constructor({
      color: this.color.getHex(),
      emissive: this.emissive.getHex(),
      map: this.map,
      transparent: this.transparent,
      opacity: this.opacity,
      side: this.side,
      depthTest: this.depthTest,
      depthWrite: this.depthWrite,
      fog: this.fog,
      roughness: this.roughness,
      metalness: this.metalness,
    });
    m.userData = { ...this.userData };
    return m;
  }
  dispose() {}
}

export class MeshBasicMaterial extends Material {
  constructor(params) {
    super("basic", params);
  }
}

export class MeshLambertMaterial extends Material {
  constructor(params) {
    super("lambert", params);
  }
}

export class MeshStandardMaterial extends Material {
  constructor(params) {
    super("standard", params);
  }
}

export class SpriteMaterial extends Material {
  constructor(params) {
    super("sprite", params);
  }
}

export class Mesh extends Object3D {
  constructor(geometry = new BufferGeometry(), material = new MeshBasicMaterial()) {
    super();
    this.isMesh = true;
    this.geometry = geometry;
    this.material = material;
  }
  clone(recursive = true) {
    const m = new Mesh(this.geometry, this.material);
    m._copyProps(this, recursive);
    return m;
  }
}

export class Sprite extends Object3D {
  constructor(material = new SpriteMaterial()) {
    super();
    this.isSprite = true;
    this.material = material;
  }
  clone(recursive = true) {
    const s = new Sprite(this.material);
    s._copyProps(this, recursive);
    return s;
  }
}

/* ---------------- Raycaster ---------------- */

const _rcInvProj = new Matrix4();
const _rcInvWorld = new Matrix4();
const _rcNear = new Vector3();
const _rcFar = new Vector3();
const _rcOrig = new Vector3();
const _rcFarW = new Vector3();
const _rcDir = new Vector3();
const _rcDirNorm = new Vector3();
const _v0 = new Vector3();
const _v1 = new Vector3();
const _v2 = new Vector3();
const _e1 = new Vector3();
const _e2 = new Vector3();
const _hVec = new Vector3();
const _sVec = new Vector3();
const _qVec = new Vector3();

export class Raycaster {
  constructor() {
    this.ray = { origin: new Vector3(), direction: new Vector3(0, 0, -1) };
  }
  setFromCamera(coords, camera) {
    camera.updateWorldMatrix(true, false);
    _rcInvProj.copy(camera.projectionMatrix).invert();
    _rcNear.set(coords.x, coords.y, -1).applyMatrix4(_rcInvProj).applyMatrix4(camera.matrixWorld);
    _rcFar.set(coords.x, coords.y, 1).applyMatrix4(_rcInvProj).applyMatrix4(camera.matrixWorld);
    camera.getWorldPosition(this.ray.origin);
    this.ray.direction.subVectors(_rcFar, _rcNear).normalize();
  }
  _intersectMesh(mesh, hits) {
    if (!mesh.visible || !mesh.geometry || !mesh.geometry.indices || !mesh.geometry.indices.length) return;
    const geom = mesh.geometry;
    mesh.updateWorldMatrix(true, false);
    _rcInvWorld.copy(mesh.matrixWorld).invert();
    _rcOrig.copy(this.ray.origin).applyMatrix4(_rcInvWorld);
    _rcFarW.copy(this.ray.origin).add(this.ray.direction).applyMatrix4(_rcInvWorld);
    _rcDir.subVectors(_rcFarW, _rcOrig);
    const dirLen = _rcDir.length();
    if (dirLen < 1e-8) return;
    _rcDirNorm.copy(_rcDir).divideScalar(dirLen);

    // Quick bounding-sphere reject in local space
    const proj = -_rcOrig.dot(_rcDirNorm);
    const r = geom.boundingRadius * 1.05;
    if (proj < -r && _rcOrig.lengthSq() > r * r) return;
    const distSq = _rcOrig.lengthSq() - proj * proj;
    if (distSq > r * r) return;

    const pos = geom.positions;
    const idx = geom.indices;
    let bestLocalT = Infinity;

    for (let i = 0; i < idx.length; i += 3) {
      const i0 = idx[i] * 3;
      const i1 = idx[i + 1] * 3;
      const i2 = idx[i + 2] * 3;
      _v0.set(pos[i0], pos[i0 + 1], pos[i0 + 2]);
      _v1.set(pos[i1], pos[i1 + 1], pos[i1 + 2]);
      _v2.set(pos[i2], pos[i2 + 1], pos[i2 + 2]);
      _e1.subVectors(_v1, _v0);
      _e2.subVectors(_v2, _v0);
      _hVec.crossVectors(_rcDirNorm, _e2);
      const a = _e1.dot(_hVec);
      if (a > -1e-7 && a < 1e-7) continue;
      const f = 1 / a;
      _sVec.subVectors(_rcOrig, _v0);
      const u = f * _sVec.dot(_hVec);
      if (u < 0 || u > 1) continue;
      _qVec.crossVectors(_sVec, _e1);
      const v = f * _rcDirNorm.dot(_qVec);
      if (v < 0 || u + v > 1) continue;
      const t = f * _e2.dot(_qVec);
      if (t > 1e-5 && t < bestLocalT) {
        bestLocalT = t;
      }
    }

    if (bestLocalT < Infinity) {
      const hitPt = new Vector3().copy(_rcOrig).addScaledVector(_rcDirNorm, bestLocalT).applyMatrix4(mesh.matrixWorld);
      const dist = this.ray.origin.distanceTo(hitPt);
      hits.push({ distance: dist, point: hitPt, object: mesh });
    }
  }
  intersectObjects(objects, recursive = false) {
    const hits = [];
    const visit = (obj) => {
      if (!obj || !obj.visible) return;
      if (obj.isMesh) this._intersectMesh(obj, hits);
      if (recursive && obj.children) {
        for (let i = 0; i < obj.children.length; i++) visit(obj.children[i]);
      }
    };
    for (let i = 0; i < objects.length; i++) visit(objects[i]);
    hits.sort((a, b) => a.distance - b.distance);
    return hits;
  }
}

/* ---------------- WebGLRenderer ---------------- */

const MAX_POINT_LIGHTS = 10;

const MESH_VS = `
precision highp float;
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;

uniform mat4 uModel;
uniform mat3 uNormMat;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec2 uUvRepeat;

varying vec3 vWorldPos;
varying vec3 vWorldNorm;
varying vec2 vUv;
varying float vViewDepth;

void main() {
  vec4 worldPos = uModel * vec4(aPos, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNorm = normalize(uNormMat * aNorm);
  vUv = aUv * uUvRepeat;
  vec4 viewPos = uView * worldPos;
  vViewDepth = -viewPos.z;
  gl_Position = uProj * viewPos;
}
`;

const MESH_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec3 vWorldPos;
varying vec3 vWorldNorm;
varying vec2 vUv;
varying float vViewDepth;

uniform vec3 uColor;
uniform vec3 uEmissive;
uniform float uOpacity;
uniform float uUnlit;
uniform float uSpecStrength;
uniform float uShininess;
uniform float uHasMap;
uniform sampler2D uMap;

uniform vec3 uCamPos;
uniform vec3 uAmbient;
uniform vec3 uDirDir;
uniform vec3 uDirColor;

uniform int uPointCount;
uniform vec3 uPointPos[${MAX_POINT_LIGHTS}];
uniform vec3 uPointColor[${MAX_POINT_LIGHTS}];
uniform float uPointDist[${MAX_POINT_LIGHTS}];
uniform float uPointDecay[${MAX_POINT_LIGHTS}];

uniform float uUseFog;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

void main() {
  vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
  vec3 base = uColor * tex.rgb;
  float alpha = uOpacity * tex.a;
  if (alpha < 0.01) discard;

  vec3 lit;
  if (uUnlit > 0.5) {
    lit = base;
  } else {
    vec3 N = normalize(vWorldNorm);
    if (!gl_FrontFacing) N = -N;

    float hemi = N.y * 0.5 + 0.5;
    vec3 ambFill = mix(vec3(0.56, 0.54, 0.50), vec3(1.06, 1.09, 1.14), hemi) * uAmbient;
    float dirNdl = max(dot(N, uDirDir), 0.0);
    vec3 irradiance = ambFill * 0.74 + uDirColor * (0.86 * dirNdl);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 specCol = vec3(0.0);

    if (uSpecStrength > 0.001 && dirNdl > 0.0) {
      vec3 H = normalize(uDirDir + V);
      float spec = pow(max(dot(N, H), 0.0001), uShininess);
      specCol = uDirColor * spec * uSpecStrength * 0.80;
    }

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rimPow = pow(max(0.0001, 1.0 - ndv), 3.2);
    vec3 rimCol = (uDirColor * 0.24 + uAmbient * 0.14) * rimPow * (0.35 + 0.65 * hemi);

    for (int i = 0; i < ${MAX_POINT_LIGHTS}; i++) {
      if (i >= uPointCount) break;
      vec3 toL = uPointPos[i] - vWorldPos;
      float d = length(toL);
      float maxD = uPointDist[i];
      if (maxD <= 0.0 || d < maxD) {
        float clampedD = min(d, 200.0);
        float atten = maxD > 0.0
          ? pow(clamp(1.0 - d / maxD, 0.0, 1.0), max(0.01, uPointDecay[i]))
          : (1.0 / (1.0 + 0.06 * clampedD * clampedD));
        vec3 L = toL / max(d, 0.0001);
        float ndl = max(dot(N, L), 0.0);
        irradiance += uPointColor[i] * (0.65 * ndl * atten);
      }
    }
    vec3 toneIrr = irradiance / (1.0 + 0.52 * irradiance);
    lit = base * toneIrr + uEmissive + specCol + rimCol;
  }

  if (uUseFog > 0.5) {
    float fogFactor = clamp((vViewDepth - uFogNear) / max(0.001, uFogFar - uFogNear), 0.0, 1.0);
    lit = mix(lit, uFogColor, fogFactor);
  }

  gl_FragColor = vec4(clamp(lit, 0.0, 1.0), alpha);
}
`;

const SPRITE_VS = `
precision highp float;
attribute vec2 aCorner;
attribute vec2 aUv;

uniform mat4 uView;
uniform mat4 uProj;
uniform vec3 uWorldPos;
uniform vec2 uScale;

varying vec2 vUv;

void main() {
  vUv = aUv;
  vec4 viewCenter = uView * vec4(uWorldPos, 1.0);
  viewCenter.xy += aCorner * uScale;
  gl_Position = uProj * viewCenter;
}
`;

const SPRITE_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uHasMap;
uniform sampler2D uMap;

void main() {
  vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
  vec4 col = vec4(uColor * tex.rgb, uOpacity * tex.a);
  if (col.a < 0.02) discard;
  gl_FragColor = col;
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const msg = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error("Shader compile error: " + msg);
  }
  return s;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const msg = gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw new Error("Program link error: " + msg);
  }
  return p;
}

export function computeNormalMatrix3(m, out9) {
  const e = m.elements;
  const a00 = e[0], a01 = e[1], a02 = e[2];
  const a10 = e[4], a11 = e[5], a12 = e[6];
  const a20 = e[8], a21 = e[9], a22 = e[10];
  const b01 = a22 * a11 - a12 * a21;
  const b11 = -a22 * a10 + a12 * a20;
  const b21 = a21 * a10 - a11 * a20;
  let det = a00 * b01 + a01 * b11 + a02 * b21;
  if (Math.abs(det) < 1e-8) {
    out9[0] = 1; out9[1] = 0; out9[2] = 0;
    out9[3] = 0; out9[4] = 1; out9[5] = 0;
    out9[6] = 0; out9[7] = 0; out9[8] = 1;
    return out9;
  }
  det = 1 / det;
  // Column-major 3x3 inverse-transpose of upper-left 3x3: cofactor(A) / det
  out9[0] = b01 * det;
  out9[1] = b11 * det;
  out9[2] = b21 * det;
  out9[3] = (-a22 * a01 + a02 * a21) * det;
  out9[4] = (a22 * a00 - a02 * a20) * det;
  out9[5] = (-a21 * a00 + a01 * a20) * det;
  out9[6] = (a12 * a01 - a02 * a11) * det;
  out9[7] = (-a12 * a00 + a02 * a10) * det;
  out9[8] = (a11 * a00 - a01 * a10) * det;
  return out9;
}

export class WebGLRenderer {
  constructor(opts = {}) {
    this.domElement = document.createElement("canvas");
    this._pixelRatio = 1;
    this._width = 800;
    this._height = 520;
    const ctxOpts = {
      antialias: opts.antialias !== false,
      alpha: false,
      powerPreference: opts.powerPreference || "default",
    };
    const gl =
      this.domElement.getContext("webgl", ctxOpts) ||
      this.domElement.getContext("experimental-webgl", ctxOpts);
    if (!gl) {
      throw new Error("此裝置或瀏覽器環境不支援 WebGL 3D 繪圖。");
    }
    this.gl = gl;
    this._uint32Ext = gl.getExtension("OES_element_index_uint");

    this._meshProg = createProgram(gl, MESH_VS, MESH_FS);
    this._spriteProg = createProgram(gl, SPRITE_VS, SPRITE_FS);

    this._mLoc = {
      aPos: gl.getAttribLocation(this._meshProg, "aPos"),
      aNorm: gl.getAttribLocation(this._meshProg, "aNorm"),
      aUv: gl.getAttribLocation(this._meshProg, "aUv"),
      uModel: gl.getUniformLocation(this._meshProg, "uModel"),
      uNormMat: gl.getUniformLocation(this._meshProg, "uNormMat"),
      uView: gl.getUniformLocation(this._meshProg, "uView"),
      uProj: gl.getUniformLocation(this._meshProg, "uProj"),
      uUvRepeat: gl.getUniformLocation(this._meshProg, "uUvRepeat"),
      uColor: gl.getUniformLocation(this._meshProg, "uColor"),
      uEmissive: gl.getUniformLocation(this._meshProg, "uEmissive"),
      uOpacity: gl.getUniformLocation(this._meshProg, "uOpacity"),
      uUnlit: gl.getUniformLocation(this._meshProg, "uUnlit"),
      uSpecStrength: gl.getUniformLocation(this._meshProg, "uSpecStrength"),
      uShininess: gl.getUniformLocation(this._meshProg, "uShininess"),
      uHasMap: gl.getUniformLocation(this._meshProg, "uHasMap"),
      uMap: gl.getUniformLocation(this._meshProg, "uMap"),
      uCamPos: gl.getUniformLocation(this._meshProg, "uCamPos"),
      uAmbient: gl.getUniformLocation(this._meshProg, "uAmbient"),
      uDirDir: gl.getUniformLocation(this._meshProg, "uDirDir"),
      uDirColor: gl.getUniformLocation(this._meshProg, "uDirColor"),
      uPointCount: gl.getUniformLocation(this._meshProg, "uPointCount"),
      uUseFog: gl.getUniformLocation(this._meshProg, "uUseFog"),
      uFogColor: gl.getUniformLocation(this._meshProg, "uFogColor"),
      uFogNear: gl.getUniformLocation(this._meshProg, "uFogNear"),
      uFogFar: gl.getUniformLocation(this._meshProg, "uFogFar"),
      uPointPos: [],
      uPointColor: [],
      uPointDist: [],
      uPointDecay: [],
    };
    for (let i = 0; i < MAX_POINT_LIGHTS; i++) {
      this._mLoc.uPointPos.push(gl.getUniformLocation(this._meshProg, `uPointPos[${i}]`));
      this._mLoc.uPointColor.push(gl.getUniformLocation(this._meshProg, `uPointColor[${i}]`));
      this._mLoc.uPointDist.push(gl.getUniformLocation(this._meshProg, `uPointDist[${i}]`));
      this._mLoc.uPointDecay.push(gl.getUniformLocation(this._meshProg, `uPointDecay[${i}]`));
    }

    this._sLoc = {
      aCorner: gl.getAttribLocation(this._spriteProg, "aCorner"),
      aUv: gl.getAttribLocation(this._spriteProg, "aUv"),
      uView: gl.getUniformLocation(this._spriteProg, "uView"),
      uProj: gl.getUniformLocation(this._spriteProg, "uProj"),
      uWorldPos: gl.getUniformLocation(this._spriteProg, "uWorldPos"),
      uScale: gl.getUniformLocation(this._spriteProg, "uScale"),
      uColor: gl.getUniformLocation(this._spriteProg, "uColor"),
      uOpacity: gl.getUniformLocation(this._spriteProg, "uOpacity"),
      uHasMap: gl.getUniformLocation(this._spriteProg, "uHasMap"),
      uMap: gl.getUniformLocation(this._spriteProg, "uMap"),
    };

    // Static sprite quad VBO
    const quadData = new Float32Array([
      -0.5, -0.5, 0, 0,
       0.5, -0.5, 1, 0,
       0.5,  0.5, 1, 1,
      -0.5, -0.5, 0, 0,
       0.5,  0.5, 1, 1,
      -0.5,  0.5, 0, 1,
    ]);
    this._spriteVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this._spriteVbo);
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

    this._geomCache = new Map();
    this._texCache = new Map();
    this._normMat = new Float32Array(9);
    this._camPos = new Vector3();
    this._dirVec = new Vector3();
    this._lightWorldPos = new Vector3();
    this._pPosArr = new Float32Array(MAX_POINT_LIGHTS * 3);
    this._pColArr = new Float32Array(MAX_POINT_LIGHTS * 3);
    this._pDistArr = new Float32Array(MAX_POINT_LIGHTS);
    this._pDecayArr = new Float32Array(MAX_POINT_LIGHTS);
  }
  setPixelRatio(r) {
    this._pixelRatio = Math.max(0.5, r || 1);
    this.setSize(this._width, this._height);
  }
  setSize(w, h) {
    this._width = Math.max(1, w || 1);
    this._height = Math.max(1, h || 1);
    this.domElement.width = Math.round(this._width * this._pixelRatio);
    this.domElement.height = Math.round(this._height * this._pixelRatio);
    this.domElement.style.width = this._width + "px";
    this.domElement.style.height = this._height + "px";
    this.gl.viewport(0, 0, this.domElement.width, this.domElement.height);
  }
  _getGeomBuffers(geom) {
    let entry = this._geomCache.get(geom.id);
    if (entry) return entry;
    const gl = this.gl;
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geom.uvs, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    let indices = geom.indices;
    let idxType = gl.UNSIGNED_SHORT;
    if (indices instanceof Uint32Array) {
      if (this._uint32Ext) {
        idxType = gl.UNSIGNED_INT;
      } else {
        indices = new Uint16Array(indices);
      }
    }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    entry = { posBuf, normBuf, uvBuf, idxBuf, idxCount: indices.length, idxType };
    this._geomCache.set(geom.id, entry);
    geom._onDispose = (g) => {
      const e = this._geomCache.get(g.id);
      if (!e) return;
      gl.deleteBuffer(e.posBuf);
      gl.deleteBuffer(e.normBuf);
      gl.deleteBuffer(e.uvBuf);
      gl.deleteBuffer(e.idxBuf);
      this._geomCache.delete(g.id);
    };
    return entry;
  }
  _bindTexture(tex) {
    const gl = this.gl;
    let glTex = this._texCache.get(tex.id);
    if (!glTex) {
      glTex = gl.createTexture();
      this._texCache.set(tex.id, glTex);
      tex.needsUpdate = true;
      tex._onDispose = (t) => {
        const gt = this._texCache.get(t.id);
        if (gt) {
          gl.deleteTexture(gt);
          this._texCache.delete(t.id);
        }
      };
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    if (tex.needsUpdate && tex.image) {
      const w = tex.image.width || 0;
      const h = tex.image.height || 0;
      const isPOT = w > 0 && h > 0 && (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
      const wrapS = isPOT && tex.wrapS === RepeatWrapping ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      const wrapT = isPOT && tex.wrapT === RepeatWrapping ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      const wantMip = isPOT && (tex.wrapS === RepeatWrapping || tex.wrapT === RepeatWrapping);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex.image);
      if (wantMip) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      tex.needsUpdate = false;
    }
  }
  _disableMeshAttribs() {
    const gl = this.gl;
    if (this._mLoc.aPos >= 0) gl.disableVertexAttribArray(this._mLoc.aPos);
    if (this._mLoc.aNorm >= 0) gl.disableVertexAttribArray(this._mLoc.aNorm);
    if (this._mLoc.aUv >= 0) gl.disableVertexAttribArray(this._mLoc.aUv);
  }
  _disableSpriteAttribs() {
    const gl = this.gl;
    if (this._sLoc.aCorner >= 0) gl.disableVertexAttribArray(this._sLoc.aCorner);
    if (this._sLoc.aUv >= 0) gl.disableVertexAttribArray(this._sLoc.aUv);
  }
  render(scene, camera) {
    const gl = this.gl;
    scene.updateMatrixWorld(true);
    camera.updateWorldMatrix(true, false);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camera.getWorldPosition(this._camPos);

    const bg = scene.background;
    if (bg) gl.clearColor(bg.r, bg.g, bg.b, 1);
    else gl.clearColor(0, 0, 0, 1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const ve = camera.matrixWorldInverse.elements;
    const near = camera.near;
    const far = camera.far;
    const tanY = Math.tan(camera.fov * DEG2RAD * 0.5);
    const tanX = tanY * camera.aspect;
    const secY = Math.hypot(1, tanY);
    const secX = Math.hypot(1, tanX);
    const isSphereVisible = (cx, cy, cz, r) => {
      const vx = ve[0] * cx + ve[4] * cy + ve[8] * cz + ve[12];
      const vy = ve[1] * cx + ve[5] * cy + ve[9] * cz + ve[13];
      const vz = ve[2] * cx + ve[6] * cy + ve[10] * cz + ve[14];
      const zFwd = -vz;
      if (zFwd + r < near || zFwd - r > far) return false;
      if (Math.abs(vx) > zFwd * tanX + r * secX) return false;
      if (Math.abs(vy) > zFwd * tanY + r * secY) return false;
      return true;
    };

    const opaque = [];
    const transparent = [];
    const pointLights = [];
    let ambR = 0, ambG = 0, ambB = 0;
    let dirR = 0, dirG = 0, dirB = 0;
    this._dirVec.set(0.4, 0.8, 0.3).normalize();

    const collect = (node) => {
      if (!node.visible) return;
      if (node.isLight) {
        if (node.lightType === "ambient") {
          const p = node.position;
          let weight = 1;
          // Localized zone ambient lights (hellAmbient, caveAmbient) fade smoothly by distance
          if (p.x * p.x + p.y * p.y + p.z * p.z > 1) {
            const d = Math.hypot(p.x - this._camPos.x, p.z - this._camPos.z);
            weight = d < 95 ? Math.max(0, 1 - d / 95) : 0;
          }
          ambR += node.color.r * node.intensity * weight;
          ambG += node.color.g * node.intensity * weight;
          ambB += node.color.b * node.intensity * weight;
        } else if (node.lightType === "directional") {
          dirR += node.color.r * node.intensity;
          dirG += node.color.g * node.intensity;
          dirB += node.color.b * node.intensity;
          node.getWorldPosition(this._dirVec).normalize();
        } else if (node.lightType === "point") {
          if (node.intensity > 0.001) {
            node.getWorldPosition(this._lightWorldPos);
            const dx = this._lightWorldPos.x - this._camPos.x;
            const dy = this._lightWorldPos.y - this._camPos.y;
            const dz = this._lightWorldPos.z - this._camPos.z;
            const distSq = dx * dx + dy * dy + dz * dz;
            const maxRange = node.distance > 0 ? node.distance + far : far + 60;
            if (distSq <= maxRange * maxRange) {
              pointLights.push({
                x: this._lightWorldPos.x,
                y: this._lightWorldPos.y,
                z: this._lightWorldPos.z,
                r: node.color.r * node.intensity,
                g: node.color.g * node.intensity,
                b: node.color.b * node.intensity,
                distance: node.distance,
                decay: node.decay,
                distSq,
              });
            }
          }
        }
      } else if (node.isSprite) {
        const me = node.matrixWorld.elements;
        const cx = me[12], cy = me[13], cz = me[14];
        const sx = Math.hypot(me[0], me[1], me[2]);
        const sy = Math.hypot(me[4], me[5], me[6]);
        const zFwd = -(ve[2] * cx + ve[6] * cy + ve[10] * cz + ve[14]);
        if (zFwd > near && isSphereVisible(cx, cy, cz, 0.75 * Math.max(sx, sy))) {
          const dx = cx - this._camPos.x;
          const dy = cy - this._camPos.y;
          const dz = cz - this._camPos.z;
          transparent.push({
            kind: "sprite",
            obj: node,
            renderOrder: node.renderOrder || 0,
            distSq: dx * dx + dy * dy + dz * dz,
          });
        }
      } else if (node.isMesh && node.geometry && node.geometry.indices.length > 0) {
        const me = node.matrixWorld.elements;
        const cx = me[12], cy = me[13], cz = me[14];
        const sx2 = me[0] * me[0] + me[1] * me[1] + me[2] * me[2];
        const sy2 = me[4] * me[4] + me[5] * me[5] + me[6] * me[6];
        const sz2 = me[8] * me[8] + me[9] * me[9] + me[10] * me[10];
        const worldR = (node.geometry.boundingRadius || 1) * Math.sqrt(Math.max(sx2, sy2, sz2));
        if (isSphereVisible(cx, cy, cz, worldR)) {
          const mat = node.material;
          const isTrans = !!(mat && (mat.transparent || mat.opacity < 0.999));
          if (isTrans) {
            const dx = cx - this._camPos.x;
            const dy = cy - this._camPos.y;
            const dz = cz - this._camPos.z;
            transparent.push({
              kind: "mesh",
              obj: node,
              renderOrder: node.renderOrder || 0,
              distSq: dx * dx + dy * dy + dz * dz,
            });
          } else {
            opaque.push(node);
          }
        }
      }
      for (let i = 0; i < node.children.length; i++) {
        collect(node.children[i]);
      }
    };
    collect(scene);

    pointLights.sort((a, b) => a.distSq - b.distSq);
    const pCount = Math.min(MAX_POINT_LIGHTS, pointLights.length);

    gl.useProgram(this._meshProg);
    const loc = this._mLoc;
    gl.uniformMatrix4fv(loc.uView, false, camera.matrixWorldInverse.elements);
    gl.uniformMatrix4fv(loc.uProj, false, camera.projectionMatrix.elements);
    gl.uniform3f(loc.uCamPos, this._camPos.x, this._camPos.y, this._camPos.z);
    gl.uniform3f(loc.uAmbient, Math.min(1.05, ambR), Math.min(1.05, ambG), Math.min(1.05, ambB));
    gl.uniform3f(loc.uDirDir, this._dirVec.x, this._dirVec.y, this._dirVec.z);
    gl.uniform3f(loc.uDirColor, dirR, dirG, dirB);
    gl.uniform1i(loc.uPointCount, pCount);
    for (let i = 0; i < pCount; i++) {
      const pl = pointLights[i];
      gl.uniform3f(loc.uPointPos[i], pl.x, pl.y, pl.z);
      gl.uniform3f(loc.uPointColor[i], pl.r, pl.g, pl.b);
      gl.uniform1f(loc.uPointDist[i], pl.distance);
      gl.uniform1f(loc.uPointDecay[i], pl.decay);
    }

    const fog = scene.fog;
    if (fog) {
      gl.uniform3f(loc.uFogColor, fog.color.r, fog.color.g, fog.color.b);
      gl.uniform1f(loc.uFogNear, fog.near);
      gl.uniform1f(loc.uFogFar, fog.far);
    }

    const drawMesh = (mesh) => {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!mat) return;
      const g = this._getGeomBuffers(mesh.geometry);
      if (!g || g.idxCount === 0) return;

      if (mat.depthTest === false) gl.disable(gl.DEPTH_TEST);
      else gl.enable(gl.DEPTH_TEST);
      gl.depthMask(mat.depthWrite !== false);

      if (mat.side === DoubleSide) {
        gl.disable(gl.CULL_FACE);
      } else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(mat.side === BackSide ? gl.FRONT : gl.BACK);
      }

      gl.uniformMatrix4fv(loc.uModel, false, mesh.matrixWorld.elements);
      computeNormalMatrix3(mesh.matrixWorld, this._normMat);
      gl.uniformMatrix3fv(loc.uNormMat, false, this._normMat);

      gl.uniform3f(loc.uColor, mat.color.r, mat.color.g, mat.color.b);
      gl.uniform3f(loc.uEmissive, mat.emissive.r, mat.emissive.g, mat.emissive.b);
      gl.uniform1f(loc.uOpacity, mat.opacity);
      gl.uniform1f(loc.uUnlit, mat.kind === "basic" ? 1 : 0);
      gl.uniform1f(loc.uUseFog, fog && mat.fog !== false ? 1 : 0);

      if (mat.kind === "standard") {
        const spec = Math.max(0.05, 1.0 - mat.roughness) * (0.35 + mat.metalness * 0.65);
        gl.uniform1f(loc.uSpecStrength, spec);
        gl.uniform1f(loc.uShininess, 8 + (1 - mat.roughness) * 72);
      } else {
        gl.uniform1f(loc.uSpecStrength, 0);
        gl.uniform1f(loc.uShininess, 16);
      }

      if (mat.map && mat.map.image) {
        this._bindTexture(mat.map);
        gl.uniform1f(loc.uHasMap, 1);
        gl.uniform1i(loc.uMap, 0);
        const rep = mat.map.repeat;
        gl.uniform2f(loc.uUvRepeat, rep ? rep.x : 1, rep ? rep.y : 1);
      } else {
        gl.uniform1f(loc.uHasMap, 0);
        gl.uniform2f(loc.uUvRepeat, 1, 1);
      }

      if (loc.aPos >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.posBuf);
        gl.enableVertexAttribArray(loc.aPos);
        gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
      }

      if (loc.aNorm >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.normBuf);
        gl.enableVertexAttribArray(loc.aNorm);
        gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);
      }

      if (loc.aUv >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.uvBuf);
        gl.enableVertexAttribArray(loc.aUv);
        gl.vertexAttribPointer(loc.aUv, 2, gl.FLOAT, false, 0, 0);
      }

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idxBuf);
      gl.drawElements(gl.TRIANGLES, g.idxCount, g.idxType, 0);
    };

    gl.disable(gl.BLEND);
    for (let i = 0; i < opaque.length; i++) {
      drawMesh(opaque[i]);
    }

    let currentProg = "mesh";
    if (transparent.length > 0) {
      transparent.sort((a, b) => a.renderOrder - b.renderOrder || b.distSq - a.distSq);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      for (let i = 0; i < transparent.length; i++) {
        const item = transparent[i];
        if (item.kind === "mesh") {
          if (currentProg !== "mesh") {
            this._disableSpriteAttribs();
            gl.useProgram(this._meshProg);
            currentProg = "mesh";
          }
          drawMesh(item.obj);
        } else {
          if (currentProg !== "sprite") {
            this._disableMeshAttribs();
            gl.useProgram(this._spriteProg);
            currentProg = "sprite";
            gl.uniformMatrix4fv(this._sLoc.uView, false, camera.matrixWorldInverse.elements);
            gl.uniformMatrix4fv(this._sLoc.uProj, false, camera.projectionMatrix.elements);
            gl.bindBuffer(gl.ARRAY_BUFFER, this._spriteVbo);
            if (this._sLoc.aCorner >= 0) {
              gl.enableVertexAttribArray(this._sLoc.aCorner);
              gl.vertexAttribPointer(this._sLoc.aCorner, 2, gl.FLOAT, false, 16, 0);
            }
            if (this._sLoc.aUv >= 0) {
              gl.enableVertexAttribArray(this._sLoc.aUv);
              gl.vertexAttribPointer(this._sLoc.aUv, 2, gl.FLOAT, false, 16, 8);
            }
          }
          const sp = item.obj;
          const mat = sp.material;
          if (!mat) continue;
          if (mat.depthTest === false) gl.disable(gl.DEPTH_TEST);
          else gl.enable(gl.DEPTH_TEST);
          gl.depthMask(false);
          gl.disable(gl.CULL_FACE);

          const me = sp.matrixWorld.elements;
          const sx = Math.hypot(me[0], me[1], me[2]);
          const sy = Math.hypot(me[4], me[5], me[6]);
          gl.uniform3f(this._sLoc.uWorldPos, me[12], me[13], me[14]);
          gl.uniform2f(this._sLoc.uScale, sx, sy);
          gl.uniform3f(this._sLoc.uColor, mat.color.r, mat.color.g, mat.color.b);
          gl.uniform1f(this._sLoc.uOpacity, mat.opacity);
          if (mat.map && mat.map.image) {
            this._bindTexture(mat.map);
            gl.uniform1f(this._sLoc.uHasMap, 1);
            gl.uniform1i(this._sLoc.uMap, 0);
          } else {
            gl.uniform1f(this._sLoc.uHasMap, 0);
          }
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }
      gl.disable(gl.BLEND);
    }

    if (currentProg === "sprite") this._disableSpriteAttribs();
    else this._disableMeshAttribs();

    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
  }
  dispose() {
    const gl = this.gl;
    this._geomCache.forEach((e) => {
      gl.deleteBuffer(e.posBuf);
      gl.deleteBuffer(e.normBuf);
      gl.deleteBuffer(e.uvBuf);
      gl.deleteBuffer(e.idxBuf);
    });
    this._geomCache.clear();
    this._texCache.forEach((t) => gl.deleteTexture(t));
    this._texCache.clear();
    gl.deleteBuffer(this._spriteVbo);
    gl.deleteProgram(this._meshProg);
    gl.deleteProgram(this._spriteProg);
  }
}
