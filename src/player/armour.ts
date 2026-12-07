import type { Bone } from "three";
import type { Tailor, Surface } from "./skin";
import type { Rig } from "./rig";

const steel = "#8595a3",
  iron = "#495869",
  edge = "#bac3c6",
  bronze = "#b68a47",
  brass = "#e2bb72";
const leather = "#573228",
  strap = "#814d31",
  dark = "#231e22",
  teal = "#195762",
  mail = "#39434c";

export function dress(t: Tailor, r: Rig) {
  const { loft, oval, seam, patch } = t;
  const { spine: b, hips, head: h, sheath, sword } = r;
  function band(
    j: Bone,
    m: Surface,
    c: string,
    y: number,
    w: number,
    d: number,
    thick = 0.009,
    z = 0,
    n = 16,
  ) {
    loft(
      j,
      m,
      c,
      [
        [y, w, d, z],
        [y + thick, w, d, z],
      ],
      n,
    );
  }
  function stud(j: Bone, x: number, y: number, z: number, size = 0.007) {
    oval(j, "metal", brass, x, y, z, size, size, size, 6);
  }
  // Padded doublet, shaped cuirass and overlapping abdominal plates.
  loft(b, "cloth", mail, [
    [-0.09, 0.148, 0.099],
    [0.3, 0.201, 0.13],
    [0.433, 0.22, 0.117],
    [0.499, 0.105, 0.089],
    [0.628, 0.076, 0.077],
  ]);
  loft(
    b,
    "metal",
    steel,
    [
      [0.133, 0.156, 0.114],
      [0.22, 0.178, 0.136, -0.008],
      [0.335, 0.202, 0.157, -0.009],
      [0.409, 0.19, 0.138],
      [0.475, 0.135, 0.11],
    ],
    24,
  );
  seam(b, "metal", edge, 0.006, [
    [0, 0.147, -0.12],
    [0, 0.22, -0.147],
    [0, 0.335, -0.169],
    [0, 0.406, -0.141],
  ]);
  for (let i = 0; i < 3; i++) {
    const y = 0.016 + i * 0.05,
      w = 0.158 + 0.004 * i;
    loft(
      b,
      "metal",
      iron,
      [
        [y, w, 0.121],
        [y + 0.064, w - 0.008, 0.114],
      ],
      16,
    );
    band(b, "metal", i ? steel : bronze, y, w + 0.002, 0.122, 0.006);
  }
  loft(hips, "cloth", teal, [
    [-0.154, 0.207, 0.147],
    [-0.04, 0.18, 0.13],
    [0.115, 0.15, 0.103],
  ]);
  band(hips, "hide", leather, 0.044, 0.175, 0.134, 0.063);
  band(hips, "metal", bronze, 0.047, 0.177, 0.135, 0.004);
  oval(hips, "metal", bronze, 0, 0.077, -0.136, 0.046, 0.031, 0.011);
  oval(hips, "hide", dark, 0, 0.078, -0.145, 0.031, 0.021, 0.005);
  stud(hips, 0, 0.078, -0.151, 0.01);
  // Baldric contoured around the breastplate.
  const belt = [
    [-0.137, 0.019, -0.079],
    [-0.07, 0.13, -0.122],
    [0.005, 0.24, -0.158],
    [0.066, 0.327, -0.164],
    [0.138, 0.43, -0.103],
  ];
  patch(b, "hide", leather, 1, 4, (u, _, j) => {
    const [x, y, z] = belt[j];
    return [x + (u - 0.5) * 0.046, y, z - 0.01 + (u - 0.5) * x * 0.19];
  });
  for (const [x, y, z] of belt.slice(1, -1)) stud(b, x, y, z - 0.015);
  // Rolled cowl and shoulder clasps.
  for (let i = 0; i < 4; i++) {
    oval(
      b,
      "cloth",
      i % 2 ? teal : "#246974",
      0,
      0.454 + 0.027 * i,
      0.008,
      0.233 - 0.026 * i,
      0.055,
      0.164 - 0.008 * i,
      20,
    );
  }
  for (const s of [-1, 1]) {
    oval(b, "metal", bronze, s * 0.139, 0.437, -0.124, 0.028, 0.03, 0.01);
    stud(b, s * 0.139, 0.437, -0.139, 0.011);
  }
  patch(
    r.cloak,
    "cloak",
    "#ffffff",
    42,
    24,
    (u, v) => {
      const a = u * 2 - 1,
        l = 1 - v;
      const pleat = 0.018 * Math.cos(15 * a + 0.55 * l) + 0.008 * Math.sin(30 * a - l);
      return [
        a * (0.184 + 0.047 * l) + 0.041 * l,
        -l * (0.89 - 0.065 * a * a + 0.02 * Math.cos(a * 12)),
        0.056 + 0.17 * l - 0.068 * a * a + pleat * (0.45 + l),
      ];
    },
    r.hem,
    (v) => Math.min(1, Math.max(0, (0.74 - v) * 3)),
  );
  // Closed bascinet with separate raised brow, breathing slits and hinged visor.
  loft(
    h,
    "metal",
    steel,
    [
      [0, 0.102, 0.114],
      [0.05, 0.112, 0.119],
      [0.152, 0.116, 0.128],
      [0.201, 0.108, 0.12],
      [0.238, 0.084, 0.096],
      [0.26, 0.055, 0.066],
      [0.277, 0.008, 0.017],
    ],
    24,
  );
  band(h, "metal", iron, 0.006, 0.11, 0.12, 0.026);
  band(h, "metal", bronze, 0.006, 0.113, 0.123, 0.006);
  band(h, "metal", bronze, 0.149, 0.119, 0.132, 0.012);
  seam(h, "metal", edge, 0.008, [
    [0, 0.14, -0.132],
    [0, 0.213, -0.116],
    [0, 0.269, -0.048],
    [0, 0.28, 0],
    [0, 0.245, 0.087],
    [0, 0.185, 0.128],
    [0, 0.04, 0.126],
  ]);
  for (const s of [-1, 1]) {
    // Fold the visor down a central ridge.
    const rows = [
      [-0.018, -0.117],
      [0.066, -0.17],
      [0.119, -0.153],
      [0.136, -0.151],
      [0.148, -0.156],
      [0.18, -0.128],
    ];
    for (let j = 0; j < rows.length - 1; j++) {
      patch(h, j === 2 ? "cloth" : "metal", j === 2 ? "#090d12" : j === 3 ? edge : steel, 10, 1, (u, v) => {
        const [y, z] = rows[j + v];
        return [s * 0.116 * u, y + 0.014 * u, z + (0.124 * u * u + 0.019 * u)];
      });
    }
    for (let i = 1; i <= 4; i++) {
      const u = i * 0.142;
      seam(h, "hide", dark, 0.0035, [
        [s * 0.116 * u, 0.051 + 0.014 * u, -0.163 + 0.124 * u * u + 0.019 * u],
        [s * 0.116 * u, 0.07 + 0.014 * u, -0.171 + 0.124 * u * u + 0.019 * u],
      ]);
    }
    stud(h, s * 0.116, 0.146, -0.008, 0.016);
    for (let i = 1; i <= 3; i++)
      stud(h, s * 0.119 * Math.sin(i * 0.42), 0.155, 0.132 * Math.cos(i * 0.42), 0.005);
  }
  seam(h, "metal", bronze, 0.005, [
    [0, -0.014, -0.119],
    [0, 0.067, -0.171],
    [0, 0.15, -0.156],
    [0, 0.18, -0.13],
  ]);
  // Short tied horsehair crest.
  band(h, "metal", bronze, 0.261, 0.02, 0.022, 0.042, 0.014, 10);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.009;
    seam(h, "cloth", i % 2 ? "#772435" : "#963240", 0.012, [
      [0, 0.29, 0.014],
      [x, 0.324, 0.048],
      [x, 0.313, 0.106],
      [x, 0.263, 0.147],
      [x, 0.165 + Math.abs(x), 0.152],
    ]);
  }
  for (const { s, arm, elbow, hand, thigh, knee, foot } of r.sides) {
    loft(arm, "cloth", mail, [
      [-0.322, 0.044, 0.045],
      [-0.16, 0.063, 0.068],
      [0, 0.082, 0.081],
    ]);
    for (let i = 0; i < 3; i++) {
      const y = -0.149 + i * 0.049,
        w = 0.077 + 0.012 * i;
      loft(arm, "metal", i === 2 ? steel : iron, [
        [y, w, w * 1.18],
        [y + 0.045, w * 0.98, w * 1.16],
        [y + (i === 2 ? 0.107 : 0.064), w * 0.69, w * 0.8],
        [y + (i === 2 ? 0.123 : 0.069), w * 0.26, w * 0.3],
      ]);
      band(arm, "metal", i === 2 ? bronze : steel, y, w + 0.001, w * 1.19, 0.007);
      for (const d of [-1, 1]) stud(arm, s * w * 0.69, y + 0.021, d * w * 0.85);
    }
    band(arm, "hide", strap, -0.215, 0.061, 0.063, 0.024);
    oval(elbow, "metal", iron, 0, 0, 0.016, 0.058, 0.065, 0.05);
    loft(elbow, "hide", leather, [
      [-0.28, 0.038, 0.035],
      [-0.11, 0.056, 0.053],
      [0, 0.052, 0.047],
    ]);
    loft(elbow, "metal", steel, [
      [-0.207, 0.044, 0.047],
      [-0.09, 0.058, 0.059],
      [-0.052, 0.059, 0.057],
    ]);
    for (const y of [-0.205, -0.078]) {
      const w = y < -0.1 ? 0.049 : 0.061;
      band(elbow, "hide", strap, y, w, w, 0.021);
      stud(elbow, s * w, y + 0.012, 0);
    }
    band(hand, "hide", dark, 0, 0.046, 0.048, 0.036);
    oval(hand, "hide", leather, 0, -0.054, 0, 0.035, 0.073, 0.051);
    for (let i = 0; i < 4; i++) {
      const z = -0.032 + i * 0.021;
      seam(
        hand,
        "hide",
        leather,
        0.011,
        [
          [0, -0.085, z],
          [s * 0.006, -0.124, z],
          [-s * 0.017, -0.151 + i * 0.004, z],
          [-s * 0.03, -0.136 + i * 0.004, z],
        ],
        7,
      );
    }
    oval(hand, "hide", strap, -s * 0.026, -0.088, -0.034, 0.014, 0.042, 0.018);
    loft(thigh, "cloth", "#312e35", [
      [-0.46, 0.059, 0.064],
      [-0.302, 0.071, 0.078],
      [-0.113, 0.096, 0.107],
      [0, 0.102, 0.104],
    ]);
    for (let i = 0; i < 3; i++) {
      const y = -0.24 + i * 0.062;
      loft(thigh, "metal", i === 2 ? iron : steel, [
        [y, 0.089, 0.045, -0.08],
        [y + 0.079, 0.091, 0.045, -0.071],
      ]);
      stud(thigh, s * 0.052, y + 0.026, -0.113);
    }
    band(thigh, "hide", strap, -0.323, 0.074, 0.078, 0.028);
    oval(knee, "metal", iron, 0, -0.012, -0.045, 0.078, 0.091, 0.051, 14);
    oval(knee, "metal", steel, 0, 0, -0.073, 0.066, 0.071, 0.04, 14);
    loft(knee, "hide", leather, [
      [-0.46, 0.048, 0.057],
      [-0.32, 0.048, 0.052],
      [-0.15, 0.072, 0.076, 0.008],
      [0, 0.059, 0.061],
    ]);
    loft(knee, "metal", iron, [
      [-0.343, 0.043, 0.025, -0.042],
      [-0.152, 0.065, 0.035, -0.049],
      [-0.086, 0.059, 0.039, -0.051],
    ]);
    seam(knee, "metal", steel, 0.005, [
      [0, -0.327, -0.069],
      [0, -0.12, -0.091],
    ]);
    for (const y of [-0.358, -0.118]) {
      const w = y < -0.2 ? 0.054 : 0.073;
      band(knee, "hide", strap, y, w, w + 0.015, 0.027);
      stud(knee, s * w, y + 0.011, 0, 0.009);
    }
    loft(foot, "hide", leather, [
      [-0.069, 0.061, 0.136, -0.06],
      [-0.036, 0.062, 0.135, -0.06],
      [0.003, 0.052, 0.085, -0.017],
      [0.058, 0.05, 0.057],
    ]);
    band(foot, "hide", dark, -0.083, 0.063, 0.139, 0.02, -0.06);
    band(foot, "hide", strap, 0.018, 0.053, 0.067, 0.016, -0.005);
  }
  loft(sheath, "hide", leather, [
    [-0.836, 0.009, 0.009],
    [-0.73, 0.029, 0.016],
    [0, 0.042, 0.022],
  ]);
  loft(sheath, "metal", bronze, [
    [-0.849, 0.007, 0.007],
    [-0.766, 0.031, 0.018],
  ]);
  for (const y of [-0.16, -0.032]) band(sheath, "metal", bronze, y, 0.044, 0.024, 0.032);
  // Full diamond-section blade stays sheathed. Sword has its own socket.
  loft(
    sword,
    "metal",
    edge,
    [
      [-0.819, 0.001, 0.001],
      [-0.69, 0.023, 0.005],
      [0.019, 0.032, 0.007],
    ],
    4,
  );
  seam(
    sword,
    "metal",
    bronze,
    0.014,
    [
      [-0.112, -0.01, 0],
      [-0.098, 0.012, 0],
      [0, 0.026, 0],
      [0.098, 0.012, 0],
      [0.112, -0.01, 0],
    ],
    8,
  );
  band(sword, "hide", leather, 0.026, 0.018, 0.017, 0.173);
  for (let i = 0; i < 9; i++) band(sword, "hide", dark, 0.04 + i * 0.017, 0.019, 0.018, 0.004, 0, 10);
  oval(sword, "metal", bronze, 0, 0.218, 0, 0.034, 0.038, 0.017);
  stud(sword, 0, 0.218, 0.019, 0.013);
}
