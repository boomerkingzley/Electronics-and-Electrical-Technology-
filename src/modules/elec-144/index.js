import { bench, bind, button, colors, fixed, graphic, meter, onOff, panel, practice, readings, slider, toggle } from "../../shared/ui.js";
import { box, dot, label, line, schematic } from "../../shared/graphics.js";
import { conveyorStep, loadPart, newConveyor } from "../../shared/control.js";

function drawConveyor(canvas, state, signals) {
  schematic(canvas, 660, 235, (ctx) => {
    box(ctx, 38, 131, 583, 38, { fill: "#1b2b41", stroke: signals.motor ? colors.mint : colors.wire, radius: 12 });
    for (let x = 56; x < 615; x += 22) {
      const offset = signals.motor ? (signals.rollerOffset % 22) : 0;
      if (x + offset < 610) line(ctx, [[x + offset, 137], [x + offset, 163]], "#48617b", 1.5);
    }
    const stations = [[255, "Vision", signals.vision], [464, "Reject", signals.pusher]];
    for (const [x, name, on] of stations) {
      box(ctx, x - 34, 51, 68, 40, { stroke: on ? colors.gold : colors.edge });
      label(ctx, name, x, 71, { color: on ? colors.gold : colors.text, size: 12 });
      line(ctx, [[x, 92], [x, 119]], on ? colors.gold : colors.wire, 1.5);
      if (on) dot(ctx, x, 119, 4, colors.gold);
    }
    line(ctx, [[461, 169], [493, 213], [568, 213]], colors.wire, 2);
    label(ctx, "Reject chute", 513, 188, { size: 12 });
    label(ctx, "Infeed", 76, 188, { size: 12 });
    label(ctx, "Pass outfeed", 593, 188, { size: 12 });
    if (state.part) {
      const x = 55 + state.position * 538;
      const pulse = signals.pusher ? Math.min(1, state.elapsed / signals.pulseDuration) : 0;
      const y = 129 + pulse * 69;
      box(ctx, x - 13 + pulse * 25, y - 17, 27, 17, { fill: state.part === "good" ? "#185448" : "#6e3438",
        stroke: state.part === "good" ? colors.mint : colors.red, radius: 4 });
    }
    if (state.fault) label(ctx, "JAM FAULT", 330, 211, { color: colors.red });
  });
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Vision conveyor", graphic("conveyor", "Moving part on a conveyor with vision inspection and a reject chute", { height: 282 })
      + readings(meter("phase", "Sequence", "mint"), meter("motor", "Motor"), meter("passed", "Passed"), meter("rejected", "Rejected"))),
    controls: panel("Operator HMI", `<div class="control-fields">
      <div class="actions">${button("start", "Start conveyor", "primary")}${button("stop", "Stop", "danger")}</div>
      <div class="actions">${button("good", "Feed good part")}${button("defect", "Feed defective part")}</div>
      ${slider("inspect", "Inspection TON", { min: .4, max: 3, step: .1, value: 1, unit: "s" })}
      ${slider("pulse", "Reject TP", { min: .2, max: 2, step: .1, value: .8, unit: "s" })}
      ${toggle("jam", "Inject jam sensor")}
      ${button("reset", "Reset jam")}
      <p class="status" id="hmi-status" role="status"></p>
    </div>`),
    extra: `<div class="module-section">${panel("HMI tag monitor", `<div class="tag-list">
      <div class="tag"><span>RunCommand</span><output id="run-tag"></output></div>
      <div class="tag"><span>VisionActive</span><output id="vision-tag"></output></div>
      <div class="tag"><span>RejectPush</span><output id="pusher-tag"></output></div>
      <div class="tag"><span>Sequence elapsed</span><output id="elapsed-tag"></output></div>
    </div>`, { label: "Simulated Siemens-style tags" })}</div>`,
    guide: practice([
      "Start the conveyor and feed a good part. Note when the belt pauses and resumes.",
      "Feed a defective part and confirm that the pusher fires at the reject station.",
      "Inject a jam during transfer. Clear the sensor, reset the jam, and restart.",
    ], [
      ["What does the inspection TON do?", "It waits for the simulated vision processing delay. Transport resumes after inspection finishes."],
      ["What does the reject TP control?", "It holds the reject output on for a defined pulse once a defective part reaches the reject station."],
    ], "This training sequence simulates one part at a time. Tag state and HMI commands share the same process model."),
  });
  let state = newConveyor();
  let rollerOffset = 0;
  const inputs = () => ({ jam: ui.checked("jam"), inspectTime: ui.number("inspect"), rejectTime: ui.number("pulse") });
  const ui = bind(root, () => {
    const active = state.run && !state.fault;
    const motor = active && !["Inspect", "Reject pulse"].includes(state.phase);
    const vision = active && state.phase === "Inspect";
    const pusher = active && state.phase === "Reject pulse";
    ui.write("phase", state.fault ? "FAULT" : state.phase);
    ui.setLamp("motor", motor);
    ui.write("passed", state.passed);
    ui.write("rejected", state.rejected);
    ui.write("run-tag", onOff(state.run));
    ui.write("vision-tag", onOff(vision));
    ui.write("pusher-tag", onOff(pusher));
    ui.write("elapsed-tag", `${fixed(state.elapsed, 1)} s`);
    ui.get("start").disabled = state.run || state.fault || ui.checked("jam");
    ui.get("stop").disabled = !state.run;
    ui.get("good").disabled = !active || Boolean(state.part);
    ui.get("defect").disabled = !active || Boolean(state.part);
    ui.get("reset").disabled = !state.fault || ui.checked("jam");
    ui.get("hmi-status").dataset.error = String(state.fault);
    ui.write("hmi-status", state.fault ? "Jam latched. Clear sensor, then reset." : !active ? "Conveyor stopped" : state.part ? "Part in process" : "Ready for a part");
    drawConveyor(ui.get("conveyor"), state, { motor, vision, pusher, rollerOffset, pulseDuration: inputs().rejectTime });
  });
  ui.press("start", () => { state.run = true; ui.draw(); });
  ui.press("stop", () => { state.run = false; ui.draw(); });
  ui.press("reset", () => { state.fault = false; ui.draw(); });
  ui.press("good", () => { state = loadPart(state, "good"); ui.draw(); });
  ui.press("defect", () => { state = loadPart(state, "defective"); ui.draw(); });
  const timer = setInterval(() => {
    if (!state.run && (!ui.checked("jam") || state.fault)) return;
    state = conveyorStep(state, inputs(), .05);
    if (state.run && !["Inspect", "Reject pulse"].includes(state.phase)) rollerOffset = (rollerOffset + 4) % 22;
    ui.draw();
  }, 50);
  ui.draw();
  return () => { clearInterval(timer); ui.cleanup(); };
}
