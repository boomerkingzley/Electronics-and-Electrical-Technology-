import { bench, bind, colors, fixed, graphic, meter, modeSwitch, panel, practice, readings, slider } from "../../shared/ui.js";
import { label, line, plot, samples, schematic, signalPlot } from "../../shared/graphics.js";

function mountSine(root) {
  root.innerHTML = bench({
    main: panel("Sine wave", graphic("sine", "One or two sine cycles with adjustable phase, frequency and amplitude")
      + readings(meter("period", "Period T", "mint"), meter("rms", "RMS for sine"), meter("vpp", "Peak-to-peak"), meter("omega", "Angular frequency"))),
    controls: panel("Wave parameters", `<div class="control-fields">
      ${slider("f", "Frequency", { min: 10, max: 200, value: 60, unit: "Hz" })}
      ${slider("peak", "Peak amplitude", { min: 1, max: 20, value: 10, unit: "V" })}
      ${slider("phase", "Phase", { min: -180, max: 180, step: 5, value: 0, unit: "°" })}
    </div>`),
    guide: practice(["Compare the period at 60 Hz and 120 Hz.", "Set phase to 90°. Explain the value of the wave at t = 0."],
      [["How are peak, peak-to-peak and RMS related for this waveform?", "Peak-to-peak is 2 × peak. RMS is peak divided by √2 for a zero-offset sine wave."]]),
  });
  const ui = bind(root, () => {
    const hz = ui.number("f");
    const peak = ui.number("peak");
    const phase = ui.number("phase") * Math.PI / 180;
    const period = 1000 / hz;
    signalPlot(ui.get("sine"), { duration: 2 * period, amplitude: peak * 1.17, series: [
      { points: samples(0, 2 * period, 260, (ms) => peak * Math.sin(2 * Math.PI * hz * ms / 1000 + phase)), color: colors.mint },
    ] });
    ui.write("period", `${fixed(period, 2)} ms`);
    ui.write("rms", `${fixed(peak / Math.SQRT2)} V`);
    ui.write("vpp", `${2 * peak} V`);
    ui.write("omega", `${fixed(2 * Math.PI * hz, 1)} rad/s`);
  });
  ui.draw();
  return ui.cleanup;
}

function mountAlgebra(root, quadratic) {
  root.innerHTML = bench({
    main: panel(quadratic ? "Quadratic graph" : "Linear graph", graphic("algebra", "Adjustable equation plotted against x")
      + '<p class="copy-line" id="expression"></p>'
      + readings(meter("solution", quadratic ? "Real roots" : "x-intercept", "mint"),
        meter("secondary", quadratic ? "Discriminant" : "Slope"),
        meter("third", quadratic ? "Vertex" : "y-intercept"))),
    controls: panel("Coefficients", `<div class="control-fields">
      ${quadratic ? slider("a", "a · x² term", { min: -3, max: 3, step: .25, value: 1 }) : ""}
      ${slider("b", quadratic ? "b · x term" : "m · slope", { min: -8, max: 8, step: .25, value: quadratic ? -2 : 2 })}
      ${slider("c", quadratic ? "c · constant" : "b · intercept", { min: -10, max: 10, step: .25, value: quadratic ? -3 : 4 })}
    </div>`),
    guide: practice(quadratic ? ["Find the roots of x² − 2x − 3 in the plot.", "Change the constant until the graph no longer crosses the x-axis."]
      : ["Change the slope while keeping the intercept fixed.", "Use the graph to check where y becomes zero."],
    [quadratic ? ["What does a negative discriminant mean?", "The quadratic has no real roots, so its graph does not intersect the x-axis."]
      : ["What happens when slope is zero?", "The graph is horizontal. It crosses the x-axis only when the intercept is zero."]]),
  });
  const ui = bind(root, () => {
    const a = quadratic ? ui.number("a") : 0;
    const b = ui.number("b");
    const c = ui.number("c");
    const d = b * b - 4 * a * c;
    const fn = (x) => a * x * x + b * x + c;
    let roots;
    if (a === 0) roots = b !== 0 ? fixed(-c / b) : c === 0 ? "All real x" : "No real roots";
    else if (d < 0) roots = "No real roots";
    else if (d === 0) roots = fixed(-b / (2 * a));
    else roots = [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].sort((x, y) => x - y).map((x) => fixed(x)).join(", ");
    const vertex = a !== 0 ? -b / (2 * a) : null;
    const points = samples(-8, 8, 241, fn);
    const values = points.map(([, y]) => y);
    plot(ui.get("algebra"), { x: [-8, 8], y: [Math.min(0, ...values) - 2, Math.max(0, ...values) + 2],
      xLabel: "x", yLabel: "y", series: [
        { points: [[-8, 0], [8, 0]], color: colors.wire, dash: [4, 4] },
        { points, color: colors.mint },
      ] });
    ui.write("expression", `y = ${quadratic ? a + "x² + " : ""}(${b})x + (${c})`);
    ui.write("solution", roots);
    ui.write("secondary", quadratic ? a !== 0 ? fixed(d) : "Linear case" : fixed(b));
    ui.write("third", quadratic ? vertex !== null ? `(${fixed(vertex)}, ${fixed(fn(vertex))})` : "—" : fixed(c));
  });
  ui.draw();
  return ui.cleanup;
}

function mountExponential(root) {
  root.innerHTML = bench({
    main: panel("RC charging model", graphic("expo", "Exponential curve with a percentage target and solution point")
      + '<p class="copy-line">t = −τ × ln(1 − target fraction)</p>'
      + readings(meter("target-v", "Target voltage"), meter("target-time", "Time to target", "mint"), meter("factor", "Natural logarithm"))),
    controls: panel("Model and target", `<div class="control-fields">
      ${slider("vin", "Final voltage", { min: 1, max: 24, value: 12, unit: "V" })}
      ${slider("tau", "Time constant τ", { min: 10, max: 600, step: 10, value: 100, unit: "ms" })}
      ${slider("target", "Final-voltage percentage", { min: 10, max: 99, value: 90, unit: "%" })}
    </div>`),
    guide: practice(["Set the target to 90% and read the time. Repeat at 99%.", "Double the time constant and compare the time to the same percentage."],
      [["Why does a natural logarithm appear?", "The unknown time is in the exponent. Taking ln of both sides of the remaining fraction brings the exponent down."]]),
  });
  const ui = bind(root, () => {
    const vin = ui.number("vin");
    const tau = ui.number("tau");
    const target = ui.number("target") / 100;
    const log = Math.log1p(-target);
    const time = -tau * log;
    plot(ui.get("expo"), {
      x: [0, 5 * tau], y: [0, vin * 1.09], xLabel: "Time (ms)", yLabel: "Voltage (V)",
      series: [
        { points: [[0, vin * target], [5 * tau, vin * target]], color: colors.gold, dash: [4, 4] },
        { points: samples(0, 5 * tau, 240, (ms) => vin * (1 - Math.exp(-ms / tau))), color: colors.mint },
      ], cursor: [time, vin * target],
    });
    ui.write("target-v", `${fixed(vin * target)} V`);
    ui.write("target-time", `${fixed(time, 1)} ms`);
    ui.write("factor", fixed(log, 3));
  });
  ui.draw();
  return ui.cleanup;
}

function mountTriangle(root) {
  root.innerHTML = bench({
    main: panel("Right triangle", graphic("triangle", "Right triangle with adjustable angle and adjacent side")
      + readings(meter("rise", "Opposite side", "mint"), meter("hyp", "Hypotenuse"), meter("rad", "Angle in radians"), meter("slope", "Rise / run"))),
    controls: panel("Dimensions", `<div class="control-fields">
      ${slider("angle", "Angle", { min: 5, max: 80, value: 30, unit: "°" })}
      ${slider("run", "Adjacent side", { min: 1, max: 20, value: 6, unit: "m" })}
    </div>`),
    guide: practice(["Choose 45° and compare rise and run.", "Change the angle to 30° and compute the opposite side from tan(30°)."],
      [["When should you use tangent?", "Use tangent when you need the relationship between the opposite and adjacent sides."]]),
  });
  const ui = bind(root, () => {
    const angle = ui.number("angle") * Math.PI / 180;
    const run = ui.number("run");
    const rise = run * Math.tan(angle);
    const hyp = Math.hypot(run, rise);
    schematic(ui.get("triangle"), 490, 217, (ctx) => {
      const scale = Math.min(276 / run, 135 / rise);
      const w = run * scale;
      const h = rise * scale;
      const x = (490 - w) / 2;
      const y = 172;
      line(ctx, [[x, y], [x + w, y], [x + w, y - h], [x, y]], colors.mint, 3);
      const mark = Math.min(11, h * .35, w * .25);
      line(ctx, [[x + w - mark, y], [x + w - mark, y - mark], [x + w, y - mark]], colors.wire, 1.5);
      label(ctx, `${fixed(run, 1)} m`, x + w / 2, y + 22);
      label(ctx, `${fixed(rise, 1)} m`, x + w + 12, y - h / 2, { align: "left" });
      label(ctx, `${ui.number("angle")}°`, x + 16, y + 22, { color: colors.gold });
    });
    ui.write("rise", `${fixed(rise)} m`);
    ui.write("hyp", `${fixed(hyp)} m`);
    ui.write("rad", `${fixed(angle, 3)} rad`);
    ui.write("slope", `${fixed(100 * rise / run, 1)}%`);
  });
  ui.draw();
  return ui.cleanup;
}

export function mount(root) {
  return modeSwitch(root, {
    sine: { label: "Sine wave", mount: mountSine },
    linear: { label: "Linear", mount: (host) => mountAlgebra(host, false) },
    quadratic: { label: "Quadratic", mount: (host) => mountAlgebra(host, true) },
    exponential: { label: "Exponential and log", mount: mountExponential },
    triangle: { label: "Right triangle", mount: mountTriangle },
  });
}
