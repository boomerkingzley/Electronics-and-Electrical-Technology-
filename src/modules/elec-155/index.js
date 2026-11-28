import { bench, bind, button, colors, fixed, graphic, meter, modeSwitch, panel, practice, readings, select, slider } from "../../shared/ui.js";
import { box, label, line, schematic } from "../../shared/graphics.js";
import { motorEstimate, transformer } from "../../shared/electronics.js";

function mountTransformer(root) {
  root.innerHTML = bench({
    main: panel("Ideal transformer", graphic("xfmr", "Primary and secondary windings connected through a magnetic core", { height: 232 })
      + readings(meter("secondary", "Secondary voltage", "mint"), meter("sec-current", "Secondary current"), meter("pri-current", "Primary current"), meter("va", "Load VA"))),
    controls: panel("Nameplate and load", `<div class="control-fields">
      ${slider("supply", "Primary voltage", { min: 12, max: 240, step: 1, value: 120, unit: "Vrms" })}
      ${slider("np", "Primary turns", { min: 50, max: 500, step: 10, value: 200 })}
      ${slider("ns", "Secondary turns", { min: 10, max: 350, step: 10, value: 50 })}
      ${slider("rload", "Resistive load", { min: 10, max: 200, step: 5, value: 25, unit: "Ω" })}
      ${slider("rating", "Transformer rating", { min: 20, max: 300, step: 10, value: 100, unit: "VA" })}
      <p id="capacity" class="status" role="status"></p>
    </div>`),
    guide: practice(["Set 200 primary and 50 secondary turns at 120 Vrms. Predict secondary voltage before measuring.",
      "Reduce the load resistance and record what happens to secondary current, primary current and VA."],
    [["Why does the 4:1 turns ratio reduce voltage?", "For an ideal transformer Vsecondary/Vprimary = Nsecondary/Nprimary. Here the voltage is one-quarter of the primary."]],
    "Ideal single-phase model with a resistive load. Losses and voltage regulation are outside this model."),
  });
  const ui = bind(root, () => {
    const primaryV = ui.number("supply");
    const primaryTurns = ui.number("np");
    const secondaryTurns = ui.number("ns");
    const result = transformer({ primaryV, primaryTurns, secondaryTurns, load: ui.number("rload"), rating: ui.number("rating") });
    ui.write("secondary", `${fixed(result.voltage, 1)} Vrms`);
    ui.write("sec-current", `${fixed(result.secondaryA)} A`);
    ui.write("pri-current", `${fixed(result.primaryA)} A`);
    ui.write("va", `${fixed(result.apparent, 1)} VA`);
    ui.get("capacity").dataset.error = String(result.overloaded);
    ui.write("capacity", result.overloaded ? "Load exceeds the simulated VA rating" : "Load within the simulated VA rating");
    schematic(ui.get("xfmr"), 560, 207, (ctx) => {
      box(ctx, 50, 62, 113, 82);
      box(ctx, 398, 62, 113, 82);
      label(ctx, "Primary", 106, 85);
      label(ctx, "Secondary", 454, 85);
      label(ctx, `${primaryV} Vrms`, 106, 112, { color: colors.gold });
      label(ctx, `${fixed(result.voltage, 1)} Vrms`, 454, 112, { color: colors.mint });
      line(ctx, [[163, 77], [222, 77]], colors.gold);
      line(ctx, [[163, 126], [222, 126]], colors.gold);
      line(ctx, [[339, 77], [398, 77]], colors.mint);
      line(ctx, [[339, 126], [398, 126]], colors.mint);
      for (const x of [275, 286]) line(ctx, [[x, 59], [x, 142]], colors.wire, 3);
      for (const [x, color] of [[237, colors.gold], [325, colors.mint]]) {
        for (let y = 80; y < 121; y += 9) {
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      label(ctx, `${primaryTurns} : ${secondaryTurns} turns`, 280, 170);
    });
  });
  ui.draw();
  return ui.cleanup;
}

function mountMotor(root) {
  root.innerHTML = bench({
    main: panel("Motor operating point", graphic("motor-diagram", "Animated motor shaft and estimated operating point", { height: 236 })
      + readings(meter("amps", "Estimated line current", "mint"), meter("ns", "Synchronous speed"), meter("rpm", "Loaded speed"), meter("watts", "Input power"))),
    controls: panel("Supply and motor load", `<div class="control-fields">
      ${select("phases", "AC supply", [["three", "Three-phase · 230 V line-to-line"], ["one", "Single-phase · 120 V"]])}
      ${select("poles", "Poles", [[2, "2"], [4, "4"], [6, "6"], [8, "8"]])}
      ${slider("hz", "Frequency", { min: 30, max: 60, value: 60, unit: "Hz" })}
      ${slider("kw", "Shaft output", { min: .15, max: 2.2, step: .05, value: .75, unit: "kW" })}
      ${slider("eff", "Efficiency", { min: 55, max: 96, value: 85, unit: "%" })}
      ${slider("pf", "Power factor", { min: .5, max: 1, step: .01, value: .82 })}
      <div class="actions">${button("start", "Start model", "primary")}${button("stop", "Stop")}</div>
    </div>`),
    guide: practice(["Choose four poles at 60 Hz. Compare synchronous and loaded speed.", "Change shaft load or efficiency and compare line current."],
      [["Where does √3 appear?", "For a balanced three-phase supply, input real power is √3 × line-to-line voltage × line current × power factor."]],
      "Steady-state induction motor estimate with fixed 4% slip. Shaft animation is slowed for observation."),
  });
  let running = false;
  let angle = 0;
  const ui = bind(root, () => {
    const threePhase = ui.value("phases") === "three";
    const result = motorEstimate({ voltage: threePhase ? 230 : 120, hz: ui.number("hz"), poles: ui.number("poles"),
      shaftWatts: ui.number("kw") * 1000, efficiency: ui.number("eff") / 100, powerFactor: ui.number("pf"), threePhase, slip: .04 });
    ui.write("amps", `${fixed(result.current)} A`);
    ui.write("ns", `${fixed(result.synchronous, 0)} rpm`);
    ui.write("rpm", `${fixed(result.speed, 0)} rpm`);
    ui.write("watts", `${fixed(result.inputWatts, 0)} W`);
    ui.get("start").disabled = running;
    ui.get("stop").disabled = !running;
    schematic(ui.get("motor-diagram"), 515, 197, (ctx) => {
      box(ctx, 114, 32, 286, 133, { stroke: running ? colors.mint : colors.edge });
      for (let x = 122; x < 320; x += 14) line(ctx, [[x, 44], [x, 153]], "#344961", 2);
      const x = 340;
      const y = 99;
      ctx.beginPath();
      ctx.arc(x, y, 45, 0, Math.PI * 2);
      ctx.fillStyle = "#101824";
      ctx.fill();
      ctx.strokeStyle = colors.wire;
      ctx.stroke();
      line(ctx, [[x - 28 * Math.cos(angle), y - 28 * Math.sin(angle)], [x + 28 * Math.cos(angle), y + 28 * Math.sin(angle)]], colors.mint, 5);
      label(ctx, running ? "Running" : "Stopped", 250, 184, { color: running ? colors.mint : colors.muted });
    });
  });
  ui.get("poles").value = "4";
  ui.press("start", () => { running = true; ui.draw(); });
  ui.press("stop", () => { running = false; ui.draw(); });
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timer = setInterval(() => {
    if (!running || reducedMotion) return;
    angle = (angle + .013 * ui.number("hz") / ui.number("poles")) % (2 * Math.PI);
    ui.draw();
  }, 45);
  ui.draw();
  return () => { clearInterval(timer); ui.cleanup(); };
}

export function mount(root) {
  return modeSwitch(root, {
    transformer: { label: "Transformer ratio", mount: mountTransformer },
    motor: { label: "Motor sizing", mount: mountMotor },
  });
}
