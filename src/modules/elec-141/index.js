import { bench, bind, colors, fixed, graphic, legend, meter, panel, practice, readings, select, slider, toggle } from "../../shared/ui.js";
import { box, label, line, schematic, signalPlot, terminal } from "../../shared/graphics.js";
import { rectifiedSignal } from "../../shared/electronics.js";

function rectifierDiagram(canvas, fullWave, filtered, polarity) {
  schematic(canvas, 552, 162, (ctx) => {
    const data = [
      [25, "AC input", polarity > 0 ? "+" : "−"],
      [194, fullWave ? "Bridge rectifier" : "Single diode", fullWave ? "4 diodes" : "1 diode"],
      [380, "DC load", filtered ? "C ∥ RL" : "RL only"],
    ];
    for (const [x, name, detail] of data) {
      box(ctx, x, 43, 142, 74);
      label(ctx, name, x + 71, 69);
      label(ctx, detail, x + 71, 95, { color: colors.mint });
    }
    line(ctx, [[167, 69], [194, 69]], colors.gold, 3);
    line(ctx, [[336, 69], [380, 69]], colors.mint, 3);
    line(ctx, [[167, 95], [194, 95]], colors.wire);
    line(ctx, [[336, 95], [380, 95]], colors.wire);
    terminal(ctx, 350, 69, "");
  });
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Oscilloscope",
      graphic("rect-trace", "AC input and rectified load-voltage waveforms")
      + legend([["CH1 · AC input", colors.gold], ["CH2 · Load voltage", colors.mint]])
      + readings(meter("dc", "Average DC", "mint"), meter("ripple", "Ripple p-p", "blue"),
        meter("peak", "Output peak"), meter("pulses", "Rectified pulses"))),
    controls: panel("Rectifier circuit", `<div class="control-fields">
      ${select("topology", "Topology", [["half", "Half-wave · single diode"], ["full", "Full-wave · bridge"]])}
      ${slider("freq", "Generator frequency", { min: 20, max: 250, value: 60, unit: "Hz" })}
      ${slider("input", "Input amplitude", { min: 2, max: 24, step: .5, value: 12, unit: "Vpp" })}
      ${slider("load", "Load resistance", { min: 100, max: 4700, step: 100, value: 1000, unit: "Ω" })}
      ${toggle("filter", "Connect filter capacitor", true)}
      ${slider("cap", "Filter capacitance", { min: 1, max: 470, value: 100, unit: "µF" })}
    </div>`),
    extra: `<div class="module-section">${panel("Signal path", graphic("path", "Source, rectifier and load signal path", { height: 160 }))}</div>`,
    guide: practice([
      "Disconnect the capacitor. Count the load-voltage pulses with the single diode and the bridge.",
      "Reconnect the capacitor and compare ripple when you change capacitance or load resistance.",
      "Take a peak-to-peak reading on CH2 and a DC average reading. Explain what each measurement captures.",
    ], [
      ["What changes when the bridge replaces the single diode?", "The bridge makes both half-cycles positive at the load. Two diode drops appear in the conduction path."],
      ["Why does a larger filter capacitor reduce ripple?", "It discharges more slowly into the load between peaks."],
    ], "Model uses a fixed 0.67 V forward drop per conducting diode, an ideal generator and exponential capacitor discharge."),
  });
  const ui = bind(root, () => {
    const fullWave = ui.value("topology") === "full";
    const hz = ui.number("freq");
    const vpp = ui.number("input");
    const filtered = ui.checked("filter");
    const waveform = rectifiedSignal({
      hz, vpp, fullWave, drop: .67, ohms: ui.number("load"), farads: filtered ? ui.number("cap") * 1e-6 : 0,
    });
    ui.get("cap").disabled = !filtered;
    signalPlot(ui.get("rect-trace"), { duration: 2000 / hz, amplitude: vpp * .56, series: [
      { points: waveform.input, color: colors.gold },
      { points: waveform.output, color: colors.mint },
    ] });
    rectifierDiagram(ui.get("path"), fullWave, filtered, 1);
    ui.write("dc", `${fixed(waveform.average)} V`);
    ui.write("ripple", `${fixed(waveform.ripple)} Vpp`);
    ui.write("peak", `${fixed(waveform.peak)} V`);
    ui.write("pulses", `${hz * (fullWave ? 2 : 1)} Hz`);
  });
  ui.draw();
  return ui.cleanup;
}
