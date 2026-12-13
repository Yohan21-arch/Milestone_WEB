# Humanoid Rig Standard V1

Accepted AssetLab reference • Experiment 013.1 • Rookie Swordsman

Use this rig for anatomically compatible playable classes and humanoid NPCs. The [machine-readable manifest](humanoid-v1.json) contains full precision local transforms, parent names, skin indices and clip durations. The accepted GLB supplies inverse bind matrices. Preserve exact case and hierarchy. Bind by name and remap indices when exporting a different skin. Treat proportions as the Rookie reference. Rebind and retarget for other body sizes.

## Bind pose and axes

Metres, right-handed glTF, +Y up, −Z forward, anatomical right +X. Under RookieSwordsman, Hips rests at approximately (0, 0.946, 0). Arms hang down, legs straight and parallel, feet below the hips. Shoulder centres are ±0.213 m from centre at 1.490 m high, wrists at 0.932 m, ankles at 0.078 m. Restore the unanimated node transforms before binding. Idle includes a wider stance and breathing. Blender uses Z up, so use the glTF axis conversion once. Preserve the skin inverse binds and normalize weights across all tiers.

## Hierarchy

68 skin joints comprise 65 weighted joints and three unweighted sockets. Seven extra transform markers are outside the skin. Numbers are zero-based skin indices, independent of tree order. Left and Right use the character’s perspective. Twist and armour helpers are side branches. Digit segments run proximal to distal.

```
RookieSwordsman
  Hips  #0 deform
    LeftThigh  #1 deform
      LeftShin  #2 deform
        LeftFoot  #3 deform
          LeftToe  #29 deform
      LeftThighTwist  #27 deform
    RightThigh  #4 deform
      RightShin  #5 deform
        RightFoot  #6 deform
          RightToe  #51 deform
      RightThighTwist  #49 deform
    Scabbard  #7 deform
      Sword  #8 deform
        Blade_Tip  marker
        Hand_Grip_Contact  marker
        Trail_Base  marker
      Belt_Loop_Centre  marker
      Scabbard_Mouth  marker
      Scabbard_Seat  marker
    Spine  #9 deform
      Chest  #22 deform
        BackSocket  #10 socket
        Mantle  #16 deform
          Hem  #17 deform
            LeftCape  #30 deform
            RightCape  #52 deform
        Neck  #23 deform
          Head  #11 deform
        LeftClavicle  #24 deform
          LeftArm  #12 deform
            LeftForearm  #13 deform
              LeftHand  #14 deform
                LeftGrip  #15 socket
                LeftLittle1  #31 deform
                  LeftLittle2  #32 deform
                    LeftLittle3  #33 deform
                LeftRing1  #34 deform
                  LeftRing2  #35 deform
                    LeftRing3  #36 deform
                LeftMiddle1  #37 deform
                  LeftMiddle2  #38 deform
                    LeftMiddle3  #39 deform
                LeftIndex1  #40 deform
                  LeftIndex2  #41 deform
                    LeftIndex3  #42 deform
                LeftThumb1  #43 deform
                  LeftThumb2  #44 deform
                    LeftThumb3  #45 deform
              LeftForearmTwist  #26 deform
            LeftPauldron  #28 deform
        RightClavicle  #46 deform
          RightArm  #18 deform
            RightForearm  #19 deform
              RightHand  #20 deform
                RightGrip  #21 socket
                  DrawnSocket  marker
                RightLittle1  #53 deform
                  RightLittle2  #54 deform
                    RightLittle3  #55 deform
                RightRing1  #56 deform
                  RightRing2  #57 deform
                    RightRing3  #58 deform
                RightMiddle1  #59 deform
                  RightMiddle2  #60 deform
                    RightMiddle3  #61 deform
                RightIndex1  #62 deform
                  RightIndex2  #63 deform
                    RightIndex3  #64 deform
                RightThumb1  #65 deform
                  RightThumb2  #66 deform
                    RightThumb3  #67 deform
              RightForearmTwist  #48 deform
            RightPauldron  #50 deform
    LeftHipFold  #25 deform
    RightHipFold  #47 deform
```

The Blender project adds IK_LeftHand, IK_RightHand, IK_LeftFoot and IK_RightFoot with zero initial influence. Bake posing to runtime bones and omit these controls on export.

## Attachment frames

Local translation in metres and quaternion in XYZW order, rounded for readability. Use the manifest values for implementation.

| Frame | Parent | Translation | Quaternion |
|---|---|---|---|
| Blade_Tip | Sword | 0, -0.902, 0 | 0, 0, 0, 1 |
| Hand_Grip_Contact | Sword | 0, 0.103, 0 | 0, 0, 0, 1 |
| Trail_Base | Sword | 0, -0.3, 0 | 0, 0, 0, 1 |
| Sword | Scabbard | 0, 0, 0 | 0, 0, 0, 1 |
| Belt_Loop_Centre | Scabbard | 0.041, -0.158, 0.009 | 0, 0, 0, 1 |
| Scabbard_Mouth | Scabbard | 0, -0.009, 0 | 0, 0, 0, 1 |
| Scabbard_Seat | Scabbard | 0, 0, 0 | 0, 0, 0, 1 |
| Scabbard | Hips | -0.183, 0.067, 0.014 | -0.341801, -0.027403, -0.07507, 0.936368 |
| BackSocket | Chest | 0, 0.092, 0.13 | 0, 0, 0, 1 |
| LeftGrip | LeftHand | 0, -0.087, 0 | 0, 0, 0, 1 |
| DrawnSocket | RightGrip | 0, 0.055, -0.085 | 0.457339, 0, 0, 0.889293 |
| RightGrip | RightHand | 0, -0.087, 0 | 0, 0, 0, 1 |

Use LeftGrip and RightGrip for hand equipment and BackSocket for back attachments. DrawnSocket is the right-hand equipped target. Hand_Grip_Contact is the item reference. Belt_Loop_Centre, Scabbard_Mouth and Scabbard_Seat locate the carrier and stowed item. Trail_Base and Blade_Tip supply visual endpoints. Keep the animated Sword child under Scabbard throughout transfers to avoid applying motion twice. Use separate item offsets for future equipment. Keep unused sockets available for shared clips. Class-specific meshes can be hidden or omitted.

## Animation interface

Exact PascalCase clip keys, no LOD suffix. Share one clip library across tiers. Left and Right prefixes apply to bones. Runtime state labels are separate from clip names. Use seconds from the GLB for playback and simulation ticks for gameplay eligibility.

- Blend Idle, Walk, Run and Sprint by phase. ArmedReady and ArmedRun supply armed locomotion. ArmedWalk is a runtime blend label.
- Takeoff, Airborne and Landing follow ground state. Dodge and ArmedRoll depend on equipment. Draw and Sheathe handle transfer.
- RaisedGuard and GuardImpact cover defence. Hit and Stagger cover reactions. Defeat is terminal until reset.
- The accepted state map uses slash → CutIn, reverse → CutOut, finish → Drive, gap → Overhead and interrupt → QuickPoint. Keep Slash, Reverse, Finish, Gap, Interrupt and Block as legacy keys. Use the explicit map in src/combat/blade.ts.

| Clip | Seconds, rounded |
|---|---:|
| Airborne | 0.6333 |
| Block | 0.6667 |
| Defeat | 1.0833 |
| Dodge | 0.5000 |
| Draw | 0.4333 |
| Finish | 0.8333 |
| Gap | 0.7833 |
| Hit | 0.2333 |
| Idle | 11.4667 |
| Interrupt | 0.5333 |
| Landing | 0.2167 |
| Reverse | 0.6167 |
| Run | 0.7333 |
| Sheathe | 0.4333 |
| Slash | 0.5500 |
| Sprint | 0.6000 |
| Takeoff | 0.1333 |
| Walk | 1.4000 |
| CutIn | 0.7667 |
| CutOut | 0.8000 |
| Drive | 0.6833 |
| Overhead | 0.7333 |
| QuickPoint | 0.3833 |
| ArmedRun | 0.7333 |
| ArmedRoll | 0.5000 |
| ArmedReady | 2.0000 |
| RaisedGuard | 0.4000 |
| GuardImpact | 0.4000 |
| Stagger | 0.4000 |

## Integration

The default model is `public/models/rookie-013-1.glb`. Use `?stage1` for the original character. Loading or preparing the new GLB can also fall back automatically. The loader prepares the new clips once before mixer creation. The movement adapter restores split joint rotations before sampling and redistributes after live pose adjustments. Physics owns travel.

Keep the 11 modular parts per tier in the source asset. The renderer batches them by material. Check cape and skirt contact in deep poses and foot slip on slopes when retargeting. See [asset terms](ASSET_LICENSES.md).
