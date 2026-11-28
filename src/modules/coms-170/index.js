import { bench, bind, button, colors, escapeHTML, fixed, graphic, meter, panel, practice, readings, slider } from "../../shared/ui.js";
import { plot } from "../../shared/graphics.js";

const code = [
  "def count_crossings(samples, limit):",
  "    count = 0",
  "    was_high = False",
  "    for index, sample in enumerate(samples):",
  "        is_high = sample >= limit",
  "        if is_high and not was_high:",
  "            count += 1",
  "        was_high = is_high",
  "    return count",
];

export function parseSamples(text) {
  const parts = text.trim().split(",").map((token) => token.trim());
  if (parts.length < 2 || parts.length > 20 || parts.some((token) =>
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(token) || Math.abs(Number(token)) > 1000)) {
    throw new Error("Enter 2–20 comma-separated numbers between −1000 and 1000.");
  }
  return parts.map(Number);
}

export function crossingTrace(samples, limit) {
  let count = 0;
  let wasHigh = false;
  const frames = [{ line: 1, index: -1, count, high: false, wasHigh }];
  for (const [index, sample] of samples.entries()) {
    const high = sample >= limit;
    frames.push({ line: 3, index, count, high, wasHigh });
    frames.push({ line: 4, index, count, high, wasHigh });
    frames.push({ line: 5, index, count, high, wasHigh });
    if (high && !wasHigh) {
      count++;
      frames.push({ line: 6, index, count, high, wasHigh });
    }
    wasHigh = high;
    frames.push({ line: 7, index, count, high, wasHigh });
  }
  frames.push({ line: 8, index: -1, count, high: false, wasHigh });
  return frames;
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Sample values", graphic("samples-plot", "Editable sensor samples compared with the threshold", { height: 202 })
      + readings(meter("sample-index", "Index"), meter("sample-value", "Sample"), meter("above", "At or above limit"), meter("crossings", "Rising crossings", "mint")))
      + panel("Program trace · Python", `<pre class="code" aria-label="Program steps">${code.map((line, index) =>
        `<span class="code-line" data-line="${index}">${escapeHTML(line)}</span>`).join("")}</pre>`),
    controls: panel("Function inputs", `<div class="control-fields">
      <label class="field" for="sample-list"><span>Sensor samples</span><textarea id="sample-list" spellcheck="false">12, 18, 33, 36, 21, 40, 16</textarea></label>
      ${slider("limit", "Threshold", { min: -50, max: 100, value: 30 })}
      <div class="actions">${button("step", "Next statement", "primary")}${button("run", "Run to return")}${button("reset", "Reset trace")}</div>
      <p id="trace-status" class="status" role="status"></p>
    </div>`),
    guide: practice([
      "Predict the number of rising crossings for the default samples with a threshold of 30.",
      "Step through the loop. Look for the condition where the current sample is high and the previous sample was low.",
      "Enter your own list and compare two consecutive high readings with two separate crossings.",
    ], [
      ["What is returned for the default list?", "2. The samples 33 and 40 each begin a new run of values at or above 30."],
      ["What would a simple count of high readings return?", "3. It would count 33, 36 and 40 regardless of the previous state."],
    ], "The function starts with the previous state below the limit."),
  });
  let pointer = 0;
  let previousInputs = "";
  let frames = [];
  const ui = bind(root, () => {
    const input = ui.value("sample-list");
    const limit = ui.number("limit");
    const key = `${input}\n${limit}`;
    let samples;
    let message = "";
    try {
      samples = parseSamples(input);
    } catch (error) {
      message = error.message;
    }
    if (key !== previousInputs) {
      previousInputs = key;
      pointer = 0;
      frames = samples ? crossingTrace(samples, limit) : [];
    }
    const frame = frames[pointer];
    ui.get("step").disabled = !frame || pointer === frames.length - 1;
    ui.get("run").disabled = ui.get("step").disabled;
    ui.get("trace-status").dataset.error = String(Boolean(message));
    ui.write("trace-status", message || (pointer === frames.length - 1 ? `Returned ${frame?.count}` : "Step through the function or run to its return value."));
    ui.write("sample-index", frame?.index >= 0 ? frame.index : "—");
    ui.write("sample-value", frame?.index >= 0 ? fixed(samples[frame.index], 1) : "—");
    ui.write("above", frame?.index >= 0 && frame.line >= 4 ? (frame.high ? "TRUE" : "FALSE") : "—");
    ui.write("crossings", frame?.count ?? "—");
    for (const line of root.querySelectorAll("[data-line]")) line.classList.toggle("active", Number(line.dataset.line) === frame?.line);

    const values = samples || [];
    const y = [Math.min(limit, ...values) - 5, Math.max(limit, ...values) + 5];
    const right = Math.max(1, values.length - 1);
    const ticks = Math.min(7, right + 1);
    plot(ui.get("samples-plot"), {
      x: [0, right], y, xLabel: "Sample index", yLabel: "Reading",
      xTicks: Array.from({ length: ticks }, (_, i) => Math.round(i * right / (ticks - 1))),
      series: [
        { points: values.map((sample, index) => [index, sample]), color: colors.mint },
        { points: [[0, limit], [right, limit]], color: colors.gold, dash: [4, 4] },
      ],
      cursor: frame?.index >= 0 ? [frame.index, values[frame.index]] : undefined,
    });
  });
  ui.press("step", () => { pointer++; ui.draw(); });
  ui.press("run", () => { pointer = frames.length - 1; ui.draw(); });
  ui.press("reset", () => { pointer = 0; ui.draw(); });
  ui.draw();
  return ui.cleanup;
}
