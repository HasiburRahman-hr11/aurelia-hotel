import * as THREE from "three";

export interface SceneAnchor {
  id: string;
  pos: [number, number, number];
  target: [number, number, number];
}

// ONE-SHOT CONTINUOUS CINEMATIC HOTEL TOUR
// Every room sits physically adjacent to the next in exact story order:
//   01 Arrival (0, 5.2, 42) -> 02 Lobby (0, 3.0, -4) -> 03 Fine Dining (-18, 2.5, -5)
//   -> 04 Infinity Pool (-18, 3.1, -21) -> 05 Spa & Wellness (0, 2.4, -22)
//   -> 06 Fitness Center (18, 2.5, -22) -> 07 Conference & Events (18, 3.6, -39)
//   -> 08 Signature Suite (18, 12.2, -39) [smooth upward penthouse lift!]
//
// Using strictly equal 0.125 scroll slices with smooth continuous Hermite/Catmull-Rom
// interpolation BETWEEN adjacent anchors guarantees:
//   1. ZERO sudden cuts or teleporting — feels like one unbroken cinema drone take.
//   2. EXACT 1:1 sync between every scene's headline and the 3D room on screen.

const CAMERA_PATH: Array<{
  t: number;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  // 01 — Exterior Arrival (0.000 -> 0.125)
  { t: 0.0, pos: [0, 5.2, 42.0], target: [0, 10.2, -5.0] },
  { t: 0.065, pos: [0, 4.0, 26.5], target: [0, 6.8, -5.0] },
  { t: 0.125, pos: [0, 3.1, 10.5], target: [0, 3.5, -6.5] },

  // 02 — Entrance & Grand Atrium Lobby (0.125 -> 0.250)
  { t: 0.185, pos: [0, 3.0, 1.5], target: [0, 3.2, -10.5] },
  { t: 0.25, pos: [-6.5, 2.8, -3.2], target: [-18.0, 1.8, -6.5] },

  // 03 — Fine Dining Restaurant (0.250 -> 0.375)
  { t: 0.315, pos: [-15.2, 2.5, -2.0], target: [-18.5, 1.5, -8.5] },
  { t: 0.375, pos: [-18.0, 2.7, -12.0], target: [-18.0, 1.5, -25.0] },

  // 04 — Infinity Swimming Pool Terrace (0.375 -> 0.500)
  { t: 0.44, pos: [-18.0, 3.2, -18.5], target: [-18.0, 1.2, -26.5] },
  { t: 0.5, pos: [-9.5, 2.8, -22.2], target: [0.0, 1.6, -26.5] },

  // 05 — Spa & Wellness Thermal Sanctuary (0.500 -> 0.625)
  { t: 0.565, pos: [-2.0, 2.5, -21.2], target: [0.5, 1.5, -28.0] },
  { t: 0.625, pos: [8.8, 2.5, -21.8], target: [18.0, 1.6, -26.5] },

  // 06 — Fitness Center (0.625 -> 0.750)
  { t: 0.69, pos: [16.8, 2.5, -21.0], target: [18.5, 1.6, -29.0] },
  { t: 0.75, pos: [18.0, 3.2, -32.8], target: [18.0, 2.8, -46.0] },

  // 07 — Conference & Events Ballroom (0.750 -> 0.875)
  { t: 0.815, pos: [15.5, 3.8, -37.5], target: [18.0, 2.8, -49.5] },
  { t: 0.875, pos: [18.0, 9.2, -39.5], target: [18.0, 11.2, -46.5] },

  // 08 — Signature Suite Interior Sanctuary (0.875 -> 1.000)
  { t: 0.94, pos: [16.2, 12.6, -38.8], target: [18.2, 11.4, -46.8] },
  { t: 1.0, pos: [20.4, 12.2, -39.4], target: [17.8, 11.4, -47.0] },
];

// Cubic smooth interpolation between adjacent waypoints (continuous velocity feel)
function smoothstep(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _p3 = new THREE.Vector3();

function catmullRomPoint(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  t: number,
  out: THREE.Vector3
): void {
  const t2 = t * t;
  const t3 = t2 * t;
  out.set(
    0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    0.5 *
      (2 * p1.z +
        (-p0.z + p2.z) * t +
        (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
        (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3)
  );
}

export function sampleCameraAtProgress(
  progress: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
): void {
  const clamped = THREE.MathUtils.clamp(progress, 0, 1);

  let i = 0;
  for (let idx = 0; idx < CAMERA_PATH.length - 1; idx++) {
    if (clamped >= CAMERA_PATH[idx].t && clamped <= CAMERA_PATH[idx + 1].t) {
      i = idx;
      break;
    }
  }

  const a = CAMERA_PATH[i];
  const b = CAMERA_PATH[Math.min(CAMERA_PATH.length - 1, i + 1)];
  const prev = CAMERA_PATH[Math.max(0, i - 1)];
  const next = CAMERA_PATH[Math.min(CAMERA_PATH.length - 1, i + 2)];

  const span = Math.max(0.0001, b.t - a.t);
  const localT = smoothstep((clamped - a.t) / span);

  _p0.set(...prev.pos);
  _p1.set(...a.pos);
  _p2.set(...b.pos);
  _p3.set(...next.pos);
  catmullRomPoint(_p0, _p1, _p2, _p3, localT, outPos);

  _p0.set(...prev.target);
  _p1.set(...a.target);
  _p2.set(...b.target);
  _p3.set(...next.target);
  catmullRomPoint(_p0, _p1, _p2, _p3, localT, outTarget);
}
