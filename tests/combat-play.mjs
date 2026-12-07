// Runs inside the production page. Observe the scene and send ordinary controller events.
export function playEncounter({ strategy = "duel", capture = false, sideView = false } = {}) {
  return new Promise((resolve, reject) => {
    const { hero, scene, renderer } = window.rig,
      wolf = scene.getObjectByName("Forest Wolf"),
      canvas = renderer.domElement;
    const held = new Set(),
      images = {},
      activity = [],
      counts = {};
    window.dispatchEvent(new MouseEvent("mousemove", { movementY: sideView ? 320 : 165, buttons: 2 }));
    let lastState = "",
      lastSwing = "",
      lastFeedback = "",
      yaw = 0,
      started,
      armed = false,
      stage = 0,
      stateSince = 0,
      startedNear = false,
      lastClick = -1000;
    function key(code, down) {
      if (held.has(code) === down) return;
      if (down) held.add(code);
      else held.delete(code);
      window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, cancelable: true }));
    }
    function tap(code) {
      key(code, true);
      key(code, false);
    }
    function snapshot(label) {
      if (!capture || images[label]) return;
      images[label] = {
        png: canvas.toDataURL("image/png"),
        hero: hero.userData.combat,
        locomotion: hero.userData.animation,
        wolf: wolf.userData.state,
        feedback: hero.userData.feedback,
        health: wolf.userData.health,
        swingAge: hero.userData.age,
        atMs: performance.now(),
      };
    }
    function sample(time) {
      started ??= time;
      const data = hero.userData,
        state = wolf.userData.state,
        p = hero.position,
        w = wolf.position;
      function finish(error) {
        for (const k of [...held]) key(k, false);
        const result = {
          activity,
          counts,
          images,
          elapsed: (time - started) / 1000,
          outcome: state === "defeat" ? "victory" : "defeat",
          swings: data.swings,
          hits: data.hits,
          bites: data.bites,
          blocks: data.blocks,
          evades: data.evades,
          interrupts: data.interrupts,
          finalHealth: document.querySelector('meter[aria-label="Health"]').value,
          wolfHP: wolf.userData.health,
        };
        if (error)
          reject(Error(`${error} ${JSON.stringify({ ...result, images: [], player: p, wolf: w, state })}`));
        else resolve(result);
      }
      if (time - started > 45000) return finish("Encounter timed out");
      if (document.querySelector("dialog")) return finish("Unexpected pause");
      if (state !== lastState) {
        activity.push([Math.round(time - started), state]);
        lastState = state;
        stateSince = time;
      }
      if (data.combat !== lastSwing) {
        counts[data.combat] = (counts[data.combat] ?? 0) + 1;
        lastSwing = data.combat;
      }
      if (data.feedback && data.feedback !== lastFeedback) {
        activity.push([Math.round(time - started), data.feedback]);
      }
      lastFeedback = data.feedback;
      if (!armed) {
        tap("KeyX");
        armed = true;
      }
      const distance = Math.hypot(w.x - p.x, w.z - p.z);
      // Approach from the clear southern side of the eastern trail.
      const waypoint = p.x < 5.6 && !startedNear ? { x: 6, z: 21.9 } : w;
      if (p.x >= 5.6) startedNear = true;
      const targetYaw =
        Math.atan2(p.x - waypoint.x, p.z - waypoint.z) + (sideView && distance < 2.9 ? 0.66 : 0);
      const movementX = Math.round(
        -Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw)) / 0.0024,
      );
      if (movementX) {
        window.dispatchEvent(new MouseEvent("mousemove", { movementX, buttons: 2 }));
        yaw -= movementX * 0.0024;
      }
      key("KeyW", distance > 1.6 && state !== "defeat" && data.combat !== "Defeated");
      if (data.combat === "Armed" && distance < 4) snapshot("drawn");
      if (state === "anticipation" && time - stateSince > 280) snapshot("anticipation");
      if (state === "lunge" && time - stateSince > 55) snapshot("lunge");
      if (data.combat === "Blocking" && state === "anticipation") snapshot("block");
      if (data.feedback === "Evaded") snapshot("dodge");
      if (data.feedback === "Interrupted") snapshot("interrupt");
      if (
        ["slash", "reverse", "finish", "gap"].includes(data.combat) &&
        data.age >= { slash: 14, reverse: 16, finish: 21, gap: 17 }[data.combat] &&
        hero.getObjectByName("Sword trail")?.visible
      )
        snapshot(data.combat);
      if (state === "defeat") {
        snapshot("victory");
        return finish();
      }
      if (data.combat === "Defeated") {
        snapshot("defeat");
        return finish();
      }
      if (strategy === "duel") {
        if (stage === 0 && data.blocks) stage = 1;
        if (stage === 1 && data.evades) stage = 2;
        if (stage === 2 && data.interrupts) stage = 3;
        key("KeyF", stage === 0 && distance < 3);
        if (stage === 1 && state === "anticipation" && time - stateSince >= 610 && data.animation !== "dodge")
          tap("ControlLeft");
        if (stage === 2 && state === "anticipation" && distance <= 2.17) tap("KeyQ");
        if (
          stage === 3 &&
          (data.combat === "Armed" || ["slash", "reverse", "finish"].includes(data.combat)) &&
          distance < 2.03 &&
          time - lastClick > 125
        ) {
          canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }));
          lastClick = time;
        }
      } else if (strategy === "assault" && distance <= 3.5) {
        if (!data.swings) tap("KeyE");
        if (state === "anticipation" && distance <= 2.1) tap("KeyQ");
        if (distance < 2.01 && time - lastClick > 150) {
          canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }));
          lastClick = time;
        }
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
}
