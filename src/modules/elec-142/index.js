import { bench, bind, button, colors, fixed, graphic, legend, meter, modeSwitch, panel, practice, readings, select, signed, slider, toggle } from "../../shared/ui.js";
import { capacitor, dot, label, line, plot, resistor, samples, schematic, signalPlot, terminal } from "../../shared/graphics.js";
import { degrees, shelfResponse } from "../../shared/electronics.js";

function eqDiagram(canvas, position, supplyOn) {
  schematic(canvas, 650, 202, (ctx) => {
    const state = supplyOn ? colors.mint : colors.wire;
    const start = 192;
    const end = 440;
    const wiper = start + (end - start) * (1 - position);
    terminal(ctx, 38, 82, "VIN", true);
    resistor(ctx, 38, start, 82, colors.gold);
    label(ctx, "R1 · 4.7 kΩ", 114, 106);
    resistor(ctx, start, end, 82, state);
    label(ctx, "P1 · 10 kΩ", 316, 104);
    line(ctx, [[start, 82], [start, 40]], state);
    line(ctx, [[end, 82], [end, 40]], state);
    capacitor(ctx, start, end, 40, state);
    label(ctx, "0.10 µF ∥ 0.10 µF", 316, 20);
    dot(ctx, start, 82, 4, state);
    dot(ctx, end, 82, 4, state);
    resistor(ctx, end, 601, 82, state);
    label(ctx, "R2 · 4.7 kΩ", 528, 105);
    terminal(ctx, 601, 82, "VOUT", supplyOn);
    line(ctx, [[wiper - 7, 109], [wiper, 95], [wiper + 7, 109]], state);
    const leadY = wiper > 372 ? 121 : 134;
    line(ctx, [[wiper, 95], [wiper, leadY], [408, leadY], [408, 133], [455, 133]], state);
    line(ctx, [[455, 115], [455, 172], [528, 144], [455, 115]], state);
    label(ctx, "−", 467, 133);
    label(ctx, "+", 467, 156);
    label(ctx, "TL081", 489, 145, { size: 12 });
    line(ctx, [[455, 156], [424, 156], [424, 185]], colors.wire);
    line(ctx, [[417, 185], [431, 185]], colors.wire);
    line(ctx, [[528, 144], [601, 144], [601, 82]], state);
    dot(ctx, 601, 82, 4, state);
    label(ctx, supplyOn ? "±12 V" : "Supply off", 496, 184, { color: state });
  });
}

function mountEQ(root) {
  root.innerHTML = bench({
    main: panel("Oscilloscope", graphic("eq-scope", "Two-channel oscilloscope for the EQ input and output", { height: 266 })
      + legend([["CH1 · Input", colors.gold], ["CH2 · Output", colors.mint]])
      + readings(meter("vin", "CH1 amplitude", "gold"), meter("vout", "CH2 amplitude", "mint"),
        meter("gain", "Voltage gain"), meter("phase", "Phase, CH2 vs CH1"))),
    controls: panel("Function generator", `<div class="control-fields">
      ${slider("hz", "Sine frequency", { min: 20, max: 2000, value: 100, unit: "Hz" })}
      ${slider("vpp", "Input amplitude", { min: .1, max: 1, step: .01, value: .5, unit: "Vpp" })}
      <div class="actions">${button("bass", "100 Hz")}${button("treble", "1 kHz")}${button("top", "2 kHz")}</div>
    </div>`) + panel("Bass EQ and DC supply", `<div class="control-fields">
      ${slider("knob", "Bass knob · CCW to CW", { min: 0, max: 100, value: 50, unit: "%" })}
      <div class="actions">${button("cut", "Cut")}${button("center", "Center")}${button("boost", "Boost")}</div>
      ${toggle("supply", "Enable ±12 V supply", true)}
    </div>`),
    extra: `<div class="split module-section">
      ${panel("Gain vs frequency", graphic("sweep", "Logarithmic frequency response with selected frequency marked"), { label: "20 Hz to 2 kHz" })}
      ${panel("TL081 schematic", graphic("eq-diagram", "Inverting low-shelf topology with 4.7 kilo-ohm resistors, 10 kilo-ohm pot, and 0.20 microfarad bridging capacitance"), { label: "AC signal path" })}
    </div>`,
    guide: practice([
      "Set the source to 100 Hz and 0.500 Vpp. Record CH2 for cut, center, and boost.",
      "Repeat at 1 kHz and 2 kHz. Compare the change in amplitude with the 100 Hz measurements.",
      "Use both traces to identify phase inversion at the center setting. Calculate gain in dB from the Vpp readings.",
    ], [
      ["What does the model predict at 100 Hz?", "At 0.500 Vpp in, the calculated outputs are 0.238 Vpp cut, 0.500 Vpp center, and 1.049 Vpp boost."],
      ["Why do both extreme curves approach 0 dB at high frequency?", "The capacitor increasingly couples the ends of the pot. With equal input and feedback resistors, gain magnitude approaches unity."],
      ["What is the center-setting output phase?", "Approximately 180° in the ideal model, even though the magnitude is unity."],
    ], "The transfer function assumes an ideal inverting stage and nominal component values. Scope readings are calculated."),
  });
  const ui = bind(root, () => {
    const hz = ui.number("hz");
    const vpp = ui.number("vpp");
    const position = ui.number("knob") / 100;
    const supplyOn = ui.checked("supply");
    const response = shelfResponse(hz, position);
    const duration = 2000 / hz;
    const phaseAt = (ms) => 2 * Math.PI * hz * ms / 1000;
    const vout = supplyOn ? response.gain * vpp : 0;
    signalPlot(ui.get("eq-scope"), { duration, amplitude: Math.max(vpp, vout) * .58, series: [
      { points: samples(0, duration, 300, (ms) => vpp / 2 * Math.sin(phaseAt(ms))), color: colors.gold },
      { points: samples(0, duration, 300, (ms) => vout / 2 * Math.sin(phaseAt(ms) + response.phase)), color: colors.mint },
    ] });
    const sweep = (knob) => samples(Math.log(20), Math.log(2000), 150, (natural) => shelfResponse(Math.exp(natural), knob).db)
      .map(([natural, db]) => [Math.exp(natural), db]);
    plot(ui.get("sweep"), {
      x: [20, 2000], y: [-10, 10], logX: true, xTicks: [20, 50, 100, 250, 500, 1000, 2000],
      xFormat: (f) => f >= 1000 ? `${f / 1000}k` : String(f), yTicks: [-10, -5, 0, 5, 10],
      xLabel: "Frequency (Hz)", yLabel: "Gain (dB)",
      series: [
        { points: sweep(0), color: colors.wire, dash: [4, 4] },
        { points: sweep(1), color: colors.wire, dash: [4, 4] },
        ...(supplyOn ? [{ points: sweep(position), color: colors.mint }] : []),
      ],
      cursor: supplyOn ? [hz, response.db] : undefined,
    });
    eqDiagram(ui.get("eq-diagram"), position, supplyOn);
    ui.write("vin", `${fixed(vpp, 3)} Vpp`);
    ui.write("vout", `${fixed(vout, 3)} Vpp`);
    ui.write("gain", supplyOn ? `${signed(response.db)} dB` : "—");
    ui.write("phase", supplyOn ? `${fixed(degrees(response.phase), 1)}°` : "—");
  });
  for (const [id, control, value] of [
    ["bass", "hz", 100], ["treble", "hz", 1000], ["top", "hz", 2000],
    ["cut", "knob", 0], ["center", "knob", 50], ["boost", "knob", 100],
  ]) {
    ui.press(id, () => {
      ui.get(control).value = value;
      ui.draw();
    });
  }
  ui.draw();
  return ui.cleanup;
}

function mountAmplifier(root) {
  root.innerHTML = bench({
    main: panel("Oscilloscope", graphic("amp-scope", "Input and output of an op-amp with rail clipping")
      + legend([["CH1 · Input", colors.gold], ["CH2 · Amplified", colors.mint]])
      + readings(meter("ideal-gain", "Closed-loop gain", "mint"), meter("actual-vpp", "Output amplitude"), meter("clipping", "Signal state"))),
    controls: panel("Feedback network", `<div class="control-fields">
      ${select("amp-mode", "Configuration", [["inverting", "Inverting"], ["non-inverting", "Non-inverting"]])}
      ${slider("rin", "Input or ground resistor", { min: 1, max: 25, value: 10, unit: "kΩ" })}
      ${slider("rf", "Feedback resistor", { min: 1, max: 100, value: 47, unit: "kΩ" })}
      ${slider("amp-in", "500 Hz input", { min: .2, max: 8, step: .1, value: .5, unit: "Vpp" })}
      ${slider("rails", "Symmetric supply magnitude", { min: 5, max: 15, value: 12, unit: "V" })}
    </div>`),
    guide: practice(["Set Rf to 47 kΩ and the input resistor to 10 kΩ. Compare magnitude and phase in both configurations.", "Raise input amplitude until clipping is visible."],
      [["Why does the non-inverting amplifier have a +1 term?", "The feedback divider applies a fraction of Vout to the inverting input. The loop drives that node to Vin, so Vout/Vin = 1 + Rf/Rg."]],
      "The model limits output to 3 V inside each supply rail. Real swing depends on device, load and supplies."),
  });
  const ui = bind(root, () => {
    const ratio = ui.number("rf") / ui.number("rin");
    const gain = ui.value("amp-mode") === "inverting" ? -ratio : 1 + ratio;
    const source = ui.number("amp-in") / 2;
    const limit = ui.number("rails") - 3;
    const input = (ms) => source * Math.sin(Math.PI * ms);
    const output = (ms) => Math.max(-limit, Math.min(limit, gain * input(ms)));
    signalPlot(ui.get("amp-scope"), { duration: 4, amplitude: Math.max(source, Math.min(limit, Math.abs(gain) * source)) * 1.13, series: [
      { points: samples(0, 4, 280, input), color: colors.gold },
      { points: samples(0, 4, 280, output), color: colors.mint },
    ] });
    ui.write("ideal-gain", `${signed(gain)} V/V`);
    ui.write("actual-vpp", `${fixed(2 * Math.min(limit, Math.abs(gain) * source), 3)} Vpp`);
    ui.write("clipping", Math.abs(gain) * source > limit ? "CLIPPING" : "LINEAR");
  });
  ui.draw();
  return ui.cleanup;
}

function mountSCR(root) {
  root.innerHTML = bench({
    main: panel("SCR load circuit", graphic("scr", "A gate pulse latches a simulated SCR load on")
      + readings(meter("scr-state", "SCR state", "mint"), meter("scr-current", "Load current"), meter("gate-state", "Gate event"))),
    controls: panel("DC trigger", `<div class="control-fields">
      ${toggle("scr-supply", "12 V load supply", true)}
      ${slider("scr-load", "Load resistance", { min: 100, max: 2400, step: 25, value: 275, unit: "Ω" })}
      ${button("pulse", "Pulse gate", "primary")}
    </div>`),
    guide: practice(["Pulse the gate and observe whether current continues when the pulse ends.", "Turn off the supply or increase load resistance until current falls below the holding current."],
      [["What turns an SCR off in this DC model?", "Anode current falling below its holding current. Removing the gate drive by itself does not turn a latched SCR off."]],
      "The device uses simplified thresholds of 15 mA latching current and 8 mA holding current with a 1 V on-state drop."),
  });
  let latched = false;
  let gateEvent = "Ready";
  const available = () => ui.checked("scr-supply") ? 11000 / ui.number("scr-load") : 0;
  const ui = bind(root, () => {
    const availableMA = available();
    if (latched && availableMA < 8) latched = false;
    ui.write("scr-state", latched ? "LATCHED" : "BLOCKING");
    ui.write("scr-current", `${fixed(latched ? availableMA : 0, 1)} mA`);
    ui.write("gate-state", gateEvent);
    schematic(ui.get("scr"), 520, 175, (ctx) => {
      const wire = latched ? colors.mint : colors.wire;
      terminal(ctx, 45, 70, "+12 V", ui.checked("scr-supply"));
      resistor(ctx, 45, 220, 70, wire);
      line(ctx, [[220, 70], [270, 70]], wire);
      line(ctx, [[269, 53], [301, 70], [269, 87], [269, 53]], wire);
      line(ctx, [[303, 52], [303, 88]], wire);
      line(ctx, [[303, 70], [465, 70]], wire);
      line(ctx, [[285, 83], [255, 121], [210, 121]], colors.gold);
      terminal(ctx, 465, 70, "0 V");
      label(ctx, "Gate", 181, 121, { color: colors.gold });
      label(ctx, "Load", 139, 101);
      label(ctx, "SCR", 286, 38, { color: wire });
    });
  });
  ui.press("pulse", () => {
    latched = latched || available() >= 15;
    gateEvent = latched ? "Pulse applied" : "Below latch current";
    ui.draw();
  });
  ui.draw();
  return ui.cleanup;
}

export function mount(root) {
  return modeSwitch(root, {
    eq: { label: "Low-shelf EQ", mount: mountEQ },
    feedback: { label: "Op-amp feedback", mount: mountAmplifier },
    scr: { label: "SCR latch", mount: mountSCR },
  });
}
