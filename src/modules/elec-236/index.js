import { bench, bind, button, colors, fixed, graphic, legend, meter, panel, practice, readings, slider, toggle } from "../../shared/ui.js";
import { box, dot, label, line, plot, schematic } from "../../shared/graphics.js";
import { newTank, tankSensors, tankStep } from "../../shared/control.js";

function tankDiagram(canvas, state, settings, sensor) {
  schematic(canvas, 590, 256, (ctx) => {
    const filling = state.run && state.phase === "Fill";
    const draining = state.run && state.phase === "Drain";
    box(ctx, 209, 30, 175, 190, { fill: "#112131", stroke: colors.wire, radius: 12 });
    const depth = 174 * state.level / 100;
    ctx.fillStyle = "#174e63";
    ctx.fillRect(217, 212 - depth, 159, depth);
    line(ctx, [[217, 212 - depth], [376, 212 - depth]], colors.mint, 2);
    line(ctx, [[82, 93], [160, 93], [160, 52], [210, 52]], filling ? colors.mint : colors.wire, 4);
    line(ctx, [[297, 222], [297, 240], [505, 240], [505, 200]], draining ? colors.blue : colors.wire, 4);
    box(ctx, 28, 71, 55, 44, { stroke: filling ? colors.mint : colors.edge });
    label(ctx, "Pump", 55, 92, { size: 12 });
    box(ctx, 467, 154, 75, 46, { stroke: draining ? colors.blue : colors.edge });
    label(ctx, "Drain", 504, 177, { size: 12 });
    for (const [limit, title, active] of [[settings.low, "LSL", sensor.low], [settings.high, "LSH", sensor.high], [95, "LSHH", sensor.highHigh]]) {
      const y = 212 - 174 * limit / 100;
      dot(ctx, 384, y, 5, active ? colors.gold : colors.wire);
      label(ctx, title, 414, y, { align: "left", size: 12, color: active ? colors.gold : colors.muted });
    }
    label(ctx, `${fixed(state.level, 1)}%`, 296, 121, { size: 24 });
  });
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Process tank", graphic("tank", "Tank level, fill pump and drain valve with three level switches", { height: 280 })
      + readings(meter("level", "Actual level", "mint"), meter("phase", "PLC state"), meter("pump", "Fill pump"), meter("valve", "Drain valve"))),
    controls: panel("Process HMI", `<div class="control-fields">
      <div class="actions">${button("start", "Start auto", "primary")}${button("stop", "Stop", "danger")}</div>
      ${slider("low", "Low level switch", { min: 10, max: 40, value: 25, unit: "%" })}
      ${slider("high", "High level switch", { min: 50, max: 85, value: 75, unit: "%" })}
      ${slider("flow-in", "Fill rate", { min: 5, max: 24, value: 18, unit: "%/s" })}
      ${slider("flow-out", "Drain rate", { min: 5, max: 24, value: 15, unit: "%/s" })}
      ${toggle("fail", "High level switch stuck off")}
      <div class="actions">${button("recover", "Reset fault and drain")}</div>
      <p id="alarm" class="status" role="status"></p>
    </div>`),
    extra: `<div class="split module-section">
      ${panel("Sensor I/O", readings(meter("low-led", "LSL"), meter("high-led", "LSH"), meter("hh-led", "LSHH"), meter("cycles", "Cycles")))}
      ${panel("Level history", graphic("history", "Actual tank level over simulation time", { height: 190 })
        + legend([["Actual level", colors.mint], ["Normal high switch", colors.gold]]))}
    </div>`,
    guide: practice([
      "Start auto and watch the PLC fill to LSH, then drain until LSL clears.",
      "Inject the high-switch fault during filling. Compare actual level with the LSH input.",
      "After the high-high limit trips, clear the fault input and use the recovery control before restarting.",
    ], [
      ["Why did filling continue past the normal high switch?", "The simulated LSH tag stayed false despite the actual level reaching its switching point."],
      ["What ends filling if the normal high switch fails in this model?", "A separate high-high input latches a fault and stops the sequence at about 95%."],
    ], "The recovery control lowers the model level to 22% and clears the simulated latch after the stuck input is cleared."),
  });
  let state = newTank();
  let history = [[0, state.level]];
  const settings = () => ({
    low: ui.number("low"), high: ui.number("high"), fill: ui.number("flow-in"), drain: ui.number("flow-out"), stuck: ui.checked("fail"),
  });
  const ui = bind(root, () => {
    const values = settings();
    const signals = tankSensors(state.level, values);
    ui.write("level", `${fixed(state.level, 1)}%`);
    ui.write("phase", state.fault ? "FAULT" : state.run ? state.phase.toUpperCase() : "STOPPED");
    ui.setLamp("pump", state.run && state.phase === "Fill");
    ui.setLamp("valve", state.run && state.phase === "Drain");
    ui.setLamp("low-led", signals.low);
    ui.setLamp("high-led", signals.high);
    ui.setLamp("hh-led", signals.highHigh);
    ui.write("cycles", state.cycles);
    ui.write("alarm", state.fault ? "High-high trip latched" : "No active fault");
    ui.get("alarm").dataset.error = String(Boolean(state.fault));
    ui.get("start").disabled = state.run || Boolean(state.fault);
    ui.get("stop").disabled = !state.run;
    ui.get("recover").disabled = !state.fault || values.stuck;
    tankDiagram(ui.get("tank"), state, values, signals);
    const right = Math.max(10, state.time);
    plot(ui.get("history"), {
      x: [right - 10, right], y: [0, 100], xLabel: "Elapsed time (s)", yLabel: "Level (%)",
      series: [
        { points: history, color: colors.mint },
        { points: [[right - 10, values.high], [right, values.high]], color: colors.gold, dash: [4, 4] },
      ],
    });
  });
  ui.press("start", () => { state.run = true; ui.draw(); });
  ui.press("stop", () => { state.run = false; ui.draw(); });
  ui.press("recover", () => {
    state = { ...newTank(), cycles: state.cycles, time: state.time };
    history.push([state.time, state.level]);
    ui.draw();
  });
  const timer = setInterval(() => {
    if (!state.run) return;
    state = tankStep(state, settings(), .075);
    history.push([state.time, state.level]);
    if (history.length > 220) history.shift();
    ui.draw();
  }, 75);
  ui.draw();
  return () => { clearInterval(timer); ui.cleanup(); };
}
