# Exploring Alderfall Valley

| Input | Action |
|---|---|
| W / A / S / D | Move forward, left, backward or right relative to the view |
| Hold Left Ctrl while moving | Sprint |
| Space | Jump from the ground |
| Tap Left Shift | Roll in the movement direction, or forward along the character's facing when stationary |
| First left click in the world | Capture the pointer for mouse look |
| X | Draw or sheathe the sword |
| Left mouse while captured | Strike toward the camera heading. Click again late in recovery to chain up to three different strikes |
| Hold F | Guard against frontal attacks with sword drawn |
| Q | Interrupting strike. Hit the wolf during its crouch to cancel the lunge |
| E | Gap-closing slash along the camera heading |
| Hold middle mouse and drag | Look without pointer capture. Right drag also works when sheathed |
| Wheel | Change camera distance |
| Right mouse | Press to parry with sword drawn. Hold to maintain guard and release to lower it |
| H | Drink a health potion |
| T | Talk, read or rest at the hunters’ fire. T, Escape or movement ends rest |
| L | Toggle mini-boss lock when the local encounter is available. Move relative to the target with WASD |
| M | Toggle the valley map |
| G | Hide or show the controls guide |
| Escape | Release the pointer and pause, or close settings |
| Settings button | Pause with a free pointer |

After resuming, click the world to capture again. Switching tabs or losing window focus pauses play and clears held inputs. Chrome and Edge can intercept Ctrl+W to close the tab before the game receives it. Hold W first, then press Left Ctrl. Release Ctrl before pressing W again. See the [Phase 2.4 notes](PHASE_2_4.md) for the proposed optional sprint rebind.

A roll lasts half a second, costs 24 stamina and can start once per second on the ground. Sprint costs 16 per second. Stamina recovers after a short delay. If exhausted while holding Ctrl, wait for 30 stamina or release Ctrl to recover and try again.

Settings offers graphics presets, mouse sensitivity, FPS, the controls guide and scene restart. Restart restores the player and view at the southern rise. Preferences survive restart but reset on page reload. A defeated player can choose **Retry encounter**. After a victory, **Restart scene** restores the wolf.

## Survival and defence

Three potions are available per attempt. A drink takes 1.5 seconds and restores up to 35 HP. Stand on the ground and finish your current action first. You can drink while under threat, but cannot move, defend or attack during the drink. A damaging hit, including one on the final tick, cancels the drink without consuming a bottle. Pausing freezes the timer. Full health prevents use.

Face the fire at Hunter’s camp from just outside the stone ring. When **T — Rest** appears, press T to sit. Safe rest restores 10 HP and 30 stamina per second. Leaving reach, taking damage, an active encounter or cancellation ends recovery. Rest leaves potion stocks and defeated enemies unchanged.

A fresh right press spends 8 stamina for a 200 ms frontal parry with a 0.8 s cooldown. The HUD countdown shows the remaining cooldown. A value of 0.5 s means half a second until the next attempt. A successful parry negates one wolf bite, Tusk Swipe or Tusk Uppercut and staggers that enemy for 0.8 s. Holding guard or using F never reopens the window. Guard still reduces frontal damage and costs stamina on impact. Raging Charge and Heavy Stomp cannot be parried.
