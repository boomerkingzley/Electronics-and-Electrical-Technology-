import { bench, bind, button, colors, fixed, graphic, legend, meter, panel, practice, readings, slider } from "../../shared/ui.js";
import { plot } from "../../shared/graphics.js";

export function debounceCapture({ window, sampling, duty, pwmHz, duration = 100 }) {
  const samples = [];
  let rawSeen = false;
  let stable = false;
  let count = 0;
  let changedAt = 0;
  const cycles = [[12, true], [14, false], [18, true], [21, false], [24, true]];
  let output = false;
  let nextSample = 0;
  let qualifiedAt = null;
  for (let t = 0; t <= duration; t++) {
    const raw = cycles.findLast(([when]) => when <= t)?.[1] ?? false;
    if (t === nextSample) {
      if (raw !== rawSeen) {
        rawSeen = raw;
        changedAt = t;
      }
      if (rawSeen !== stable && t - changedAt >= window) {
        stable = rawSeen;
        if (stable) {
          count++;
          qualifiedAt ??= t;
          output = !output;
        }
      }
      nextSample += sampling;
    }
    const pwm = output && ((t / 1000 * pwmHz) % 1 < duty / 100);
    samples.push({ t, raw, stable, pwm, count });
  }
  return { samples, qualifiedAt, count };
}

function squarePoints(frames, key, offset) {
  const points = [[0, offset + (frames[0][key] ? .65 : 0)]];
  for (let i = 1; i < frames.length; i++) {
    const previous = frames[i - 1][key] ? .65 : 0;
    const value = frames[i][key] ? .65 : 0;
    const t = frames[i].t;
    if (previous !== value) points.push([t, offset + previous]);
    points.push([t, offset + value]);
  }
  return points;
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Logic analyzer", graphic("analyzer", "Stacked raw GPIO, debounced state and PWM output over a button capture", { height: 260 })
      + legend([["Raw GPIO", colors.gold], ["Debounced GPIO", colors.mint], ["PWM pin", colors.blue]])
      + readings(meter("edges", "Accepted presses", "mint"), meter("stable-at", "First accepted press"), meter("avg", "PWM average when on"), meter("cursor", "Cursor time"))),
    controls: panel("Microcontroller settings", `<div class="control-fields">
      ${slider("debounce", "Stable time", { min: 0, max: 25, value: 12, unit: "ms" })}
      ${slider("sample", "Read interval", { min: 1, max: 10, value: 1, unit: "ms" })}
      ${slider("duty", "PWM duty", { min: 0, max: 100, step: 5, value: 50, unit: "%" })}
      ${slider("frequency", "PWM frequency", { min: 25, max: 100, step: 5, value: 50, unit: "Hz" })}
      ${slider("time", "Capture cursor", { min: 0, max: 100, value: 100, unit: "ms" })}
      <div class="actions">${button("play", "Play button capture", "primary")}${button("pause", "Pause")}</div>
    </div>`),
    guide: practice([
      "Set stable time to 0 ms and read interval to 1 ms. Play the capture and count accepted presses.",
      "Set stable time to 12 ms. Identify which pulses disappeared from the debounced trace.",
      "Change duty cycle and compare pulse width. Calculate the modeled average for a 3.3 V output.",
    ], [
      ["What does debouncing do in firmware?", "It waits for the sampled input to stay unchanged long enough before updating the stable state."],
      ["What average corresponds to 25% duty at 3.3 V?", "3.3 × 0.25 = 0.825 V for an ideal pulse train while the output is enabled."],
    ], "One deterministic bounce capture is sampled at the selected read interval. Each debounced rising edge toggles the PWM enable."),
  });
  let clock;
  const ui = bind(root, () => {
    const duty = ui.number("duty");
    const ms = ui.number("time");
    const { samples, qualifiedAt } = debounceCapture({ window: ui.number("debounce"), sampling: ui.number("sample"), duty, pwmHz: ui.number("frequency") });
    const frame = samples[ms];
    plot(ui.get("analyzer"), {
      x: [0, 100], y: [-.15, 2.86], xLabel: "Time (ms)", yLabel: "Digital signals",
      yTicks: [0, 1, 2], yFormat: (value) => ["PWM", "Stable", "Raw"][value],
      series: [{ points: squarePoints(samples, "raw", 2), color: colors.gold },
        { points: squarePoints(samples, "stable", 1), color: colors.mint },
        { points: squarePoints(samples, "pwm", 0), color: colors.blue }],
      cursor: [ms],
    });
    ui.write("edges", frame.count);
    ui.write("stable-at", qualifiedAt !== null && qualifiedAt <= ms ? `${qualifiedAt} ms` : "—");
    ui.write("avg", `${fixed(3.3 * duty / 100, 3)} V`);
    ui.write("cursor", `${ms} ms`);
    ui.get("pause").disabled = clock === undefined;
  });
  function pause() {
    clearInterval(clock);
    clock = undefined;
    ui.draw();
  }
  ui.press("play", () => {
    clearInterval(clock);
    ui.get("time").value = 0;
    clock = setInterval(() => {
      const cursor = Math.min(100, ui.number("time") + 2);
      ui.get("time").value = cursor;
      if (cursor === 100) pause();
      else ui.draw();
    }, 30);
    ui.draw();
  });
  ui.press("pause", pause);
  ui.draw();
  return () => { clearInterval(clock); ui.cleanup(); };
}
