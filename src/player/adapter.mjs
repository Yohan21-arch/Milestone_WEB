// Standalone proposal. Call after evaluating a visual pose and updating world matrices.
export function visualSwordTrail(character, worldBase, worldTip, active) {
  if (!active) return false;
  const base = character.getObjectByName('Trail_Base');
  const tip = character.getObjectByName('Blade_Tip');
  if (!base || !tip) return false;
  base.getWorldPosition(worldBase);
  tip.getWorldPosition(worldTip);
  return true;
}
// Distinct actions have authored stride lengths in metres and are sampled in place.
// Blend the renderer's playback rate using actual horizontal speed at the interpolated step.
export function locomotionTimeScale(clip, horizontalMetresPerSecond) {
  const speed = {Walk:1.2, Run:3.6, Sprint:7}[clip];
  return speed ? Math.max(0, horizontalMetresPerSecond) / speed : 1;
}
