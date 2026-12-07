import * as T from "three";
export function rig() {
  const root = new T.Group(),
    bones: T.Bone[] = [];
  function joint(name: string, parent: T.Object3D, x = 0, y = 0, z = 0) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  }
  const hips = joint("Hips", root, 0, 0.946),
    spine = joint("Spine", hips, 0, 0.075);
  const head = joint("Head", spine, 0, 0.57);
  const cloak = joint("Mantle", spine, 0, 0.464, 0.098),
    hem = joint("Hem", cloak, 0, -0.36);
  const sheath = joint("Scabbard", hips, -0.183, 0.067, 0.014);
  sheath.rotation.set(-0.7, 0, -0.16);
  const sword = joint("Sword", sheath);
  joint("BackSocket", spine, 0, 0.33, 0.13);
  const sides = [-1, 1].map((s) => {
    const side = s === 1 ? "Right" : "Left";
    const arm = joint(`${side}Arm`, spine, s * 0.217, 0.452);
    const elbow = joint(`${side}Forearm`, arm, 0, -0.301);
    const hand = joint(`${side}Hand`, elbow, 0, -0.261);
    const grip = joint(`${side}Grip`, hand, 0, -0.087);
    const thigh = joint(`${side}Thigh`, hips, s * 0.099);
    const knee = joint(`${side}Shin`, thigh, 0, -0.868 / 2);
    const foot = joint(`${side}Foot`, knee, 0, -0.868 / 2);
    return { s, arm, elbow, hand, grip, thigh, knee, foot };
  });
  return { root, bones, hips, spine, head, cloak, hem, sheath, sword, sides };
}
export type Rig = ReturnType<typeof rig>;
