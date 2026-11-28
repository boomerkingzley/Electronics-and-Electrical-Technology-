import { bench, bind, button, colors, downloadText, fixed, graphic, legend, meter, panel, practice, readings, slider } from "../../shared/ui.js";
import { box, label, line, plot, schematic } from "../../shared/graphics.js";

function dataFlow(canvas, active, alarm) {
  schematic(canvas, 672, 123, (ctx) => {
    const blocks = [["Acquire", "Analog input"], ["Scale", "V × 100 → °C"], ["Compare", "High limit"], ["Display and log", "Chart / CSV"]];
    for (const [index, [title, detail]] of blocks.entries()) {
      const x = 12 + index * 164;
      const color = alarm && index === 2 ? colors.red : active ? colors.mint : colors.wire;
      box(ctx, x, 28, 147, 64, { stroke: color });
      label(ctx, title, x + 74, 49, { size: 13 });
      label(ctx, detail, x + 74, 72, { color, size: 12 });
      if (index < blocks.length - 1) line(ctx, [[x + 147, 61], [x + 164, 61]], color, 2.5);
    }
  });
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Temperature trend", graphic("trend", "Acquired samples, temperature chart and high alarm threshold", { height: 275 })
      + legend([["Acquired temperature", colors.mint], ["High alarm limit", colors.gold]])
      + readings(meter("temperature", "Latest measurement", "mint"), meter("raw", "Analog input"), meter("marks", "Samples"), meter("alarm", "High alarm"))),
    controls: panel("DAQ front panel", `<div class="control-fields">
      ${slider("ambient", "Simulated temperature", { min: 5, max: 85, value: 24, unit: "°C" })}
      ${slider("rate", "Sample rate", { min: 1, max: 20, value: 5, unit: "Hz" })}
      ${slider("limit", "High alarm limit", { min: 10, max: 85, value: 35, unit: "°C" })}
      <div class="actions">${button("begin", "Start acquisition", "primary")}${button("pause", "Pause")}</div>
      <div class="actions">${button("clear", "Clear samples")}${button("export", "Export CSV")}</div>
    </div>`),
    extra: `<div class="module-section">${panel("Data-flow diagram", graphic("flow", "Acquire analog voltage, scale, compare and display or log", { height: 135 }))}</div>`,
    guide: practice([
      "Start acquiring and raise the simulated temperature above the alarm threshold.",
      "Change the sample rate. Compare how many samples the chart shows over the same time window.",
      "Pause acquisition and export the logged data. Identify the timestamp, input voltage and scaled temperature columns.",
    ], [
      ["How does the modeled sensor scale voltage?", "It produces 10 mV per degree Celsius. Multiplying volts by 100 gives degrees Celsius."],
      ["Where is the alarm evaluated?", "After scaling. The sample in degrees Celsius is compared with the high-limit setting."],
    ], "Browser simulation uses a deterministic small sensor variation. The log retains the latest 2,400 samples."),
  });
  let recording = false;
  let log = [];
  let clock = 0;
  let next = 0;
  let count = 0;
  const ui = bind(root, () => {
    const latest = log.at(-1);
    const limit = ui.number("limit");
    const alarm = Boolean(latest && latest[2] >= limit);
    const right = Math.max(8, clock);
    const left = right - 8;
    plot(ui.get("trend"), {
      x: [left, right], y: [0, 90], yTicks: [0, 20, 40, 60, 80], xLabel: "Elapsed time (s)", yLabel: "Temperature (°C)",
      series: [
        { points: [[left, limit], [right, limit]], color: colors.gold, dash: [5, 4] },
        { points: log.filter(([sampleTime]) => sampleTime >= left - 1).map(([time, , temp]) => [time, temp]), color: colors.mint },
      ],
    });
    ui.write("temperature", latest ? `${fixed(latest[2], 1)} °C` : "—");
    ui.write("raw", latest ? `${fixed(latest[1], 3)} V` : "—");
    ui.write("marks", count);
    ui.setLamp("alarm", alarm);
    ui.get("begin").disabled = recording;
    ui.get("pause").disabled = !recording;
    ui.get("clear").disabled = log.length === 0;
    ui.get("export").disabled = log.length === 0;
    dataFlow(ui.get("flow"), recording, alarm);
  });
  ui.press("begin", () => { recording = true; ui.draw(); });
  ui.press("pause", () => { recording = false; ui.draw(); });
  ui.press("clear", () => { log = []; count = 0; clock = 0; next = 0; ui.draw(); });
  ui.press("export", () => {
    const rows = log.map(([time, volts, temp]) => [fixed(time, 3), fixed(volts, 5), fixed(temp, 3)].join(","));
    downloadText("elec-231-temperature.csv", ["time_s,volts,temperature_c", ...rows].join("\n") + "\n", "text/csv;charset=utf-8");
  });
  const timer = setInterval(() => {
    if (!recording) return;
    clock += .05;
    const period = 1 / ui.number("rate");
    while (next <= clock + 1e-9) {
      const temperature = ui.number("ambient") + .27 * Math.sin(next * 6.7) + .16 * Math.cos(next * 2.1);
      log.push([next, temperature / 100, temperature]);
      if (log.length > 2400) log.shift();
      count++;
      next += period;
    }
    ui.draw();
  }, 50);
  ui.draw();
  return () => { clearInterval(timer); ui.cleanup(); };
}
