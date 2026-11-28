import { bench, bind, button, colors, graphic, meter, modeSwitch, onOff, panel, practice, readings, slider, toggle } from "../../shared/ui.js";
import { box, dot, label, line, schematic } from "../../shared/graphics.js";
import { newPLC, plcScan } from "../../shared/control.js";

function rungDiagram(canvas, state, inputs) {
  schematic(canvas, 660, 220, (ctx) => {
    line(ctx, [[32, 26], [32, 204]], colors.wire, 3);
    line(ctx, [[628, 26], [628, 204]], colors.wire, 3);
    const active = (value) => value ? colors.mint : colors.wire;
    function contact(x, y, tag, closed, inverted) {
      line(ctx, [[x - 33, y], [x - 10, y]], active(closed));
      line(ctx, [[x + 10, y], [x + 33, y]], active(closed));
      line(ctx, [[x - 10, y - 10], [x - 10, y + 10]], active(closed), 2.5);
      line(ctx, [[x + 10, y - 10], [x + 10, y + 10]], active(closed), 2.5);
      if (inverted) line(ctx, [[x - 13, y + 12], [x + 13, y - 12]], active(closed), 1.5);
      label(ctx, tag, x, y - 19, { size: 12 });
    }
    line(ctx, [[32, 54], [76, 54]], colors.wire);
    contact(109, 54, "StopPressed", !inputs.stop, true);
    line(ctx, [[142, 54], [225, 54]], active(!inputs.stop));
    line(ctx, [[202, 54], [202, 99], [225, 99]], active(!inputs.stop));
    contact(258, 54, "Start", inputs.start, false);
    contact(258, 99, "Run", state.sealed, false);
    line(ctx, [[291, 99], [350, 99], [350, 54]], active(state.sealed));
    line(ctx, [[291, 54], [463, 54]], active(state.sealed));
    dot(ctx, 202, 54, 3.5, active(!inputs.stop));
    dot(ctx, 350, 54, 3.5, active(state.sealed));
    box(ctx, 463, 38, 100, 32, { stroke: active(state.sealed) });
    label(ctx, "OTE Run", 513, 54, { color: active(state.sealed), size: 12 });
    line(ctx, [[563, 54], [628, 54]], active(state.sealed));
    const blocks = [
      [138, "TON · MotorDelay", `ET ${state.timer} ms`, state.motor],
      [386, "CTU · Parts", `ACC ${state.count}`, state.countRung],
    ];
    for (const [x, title, value, on] of blocks) {
      box(ctx, x, 143, 155, 52, { stroke: active(on) });
      label(ctx, title, x + 77, 160, { size: 12 });
      label(ctx, value, x + 77, 178, { size: 12, color: active(on) });
    }
    line(ctx, [[32, 169], [138, 169]], active(state.sealed));
    line(ctx, [[293, 169], [386, 169]], active(state.motor));
    line(ctx, [[541, 169], [628, 169]], active(state.countRung));
  });
}

function mountLadder(root) {
  root.innerHTML = bench({
    main: panel("Rockwell-style ladder trainer", graphic("ladder", "Start and seal-in branch, stop contact, on-delay timer and counter", { height: 276 })
      + readings(meter("run-led", "Seal-in Run", "mint"), meter("motor", "Motor output"), meter("elapsed", "TON accumulated"), meter("count", "CTU accumulated"), meter("scan", "PLC scans"))),
    controls: panel("Inputs and scan control", `<div class="control-fields">
      <div class="actions">${button("start", "Pulse Start", "primary")}${button("stop", "Pulse Stop", "danger")}</div>
      ${toggle("sensor", "Part sensor")}
      ${slider("delay", "TON preset", { min: 200, max: 3000, step: 100, value: 1000, unit: "ms" })}
      ${slider("target", "CTU preset", { min: 1, max: 10, value: 3 })}
      <div class="actions">${button("step", "Step one scan")}${button("auto", "Run scans")}</div>
      ${button("reset-count", "Reset counter")}
      <p id="plc-status" class="status" role="status">Scans paused</p>
    </div>`),
    guide: practice([
      "Pulse Start. Step forward until the TON reaches its preset, or run scans continuously.",
      "With the motor on, switch the part sensor on, scan, and scan again without changing the sensor.",
      "Switch the sensor off for one scan before switching it back on. Compare the two CTU readings.",
    ], [
      ["How does Run stay on after Start is released?", "The Run contact bypasses Start on subsequent scans when the stop condition is clear."],
      ["Why does holding the sensor ON count only once?", "The counter adds one on a false-to-true transition of its rung condition."],
    ], "Each simulated scan advances time by 100 ms. The lower row summarizes the timer and counter; their enables are Run and Motor AND PartSensor."),
  });
  let state = newPLC();
  let timer;
  let last = { start: false, stop: false };
  const ui = bind(root, () => {
    ui.setLamp("run-led", state.sealed);
    ui.setLamp("motor", state.motor);
    ui.write("elapsed", `${state.timer} ms`);
    ui.write("count", `${state.count} / ${ui.number("target")}`);
    ui.write("scan", state.scans);
    const status = timer === undefined ? "Scans paused" : "Scans running";
    ui.write("plc-status", state.done ? `${status} · CTU preset reached` : status);
    rungDiagram(ui.get("ladder"), state, last);
  });
  const step = (start = false, stop = false, reset = false) => {
    last = { start, stop };
    state = plcScan(state, {
      ...last, reset, sensor: ui.checked("sensor"), delay: ui.number("delay"), target: ui.number("target"),
    });
    ui.draw();
  };
  ui.press("start", () => step(true));
  ui.press("stop", () => step(false, true));
  ui.press("reset-count", () => step(false, false, true));
  ui.press("step", () => step());
  ui.press("auto", () => {
    if (timer === undefined) timer = setInterval(step, 100);
    else {
      clearInterval(timer);
      timer = undefined;
    }
    ui.write("auto", timer === undefined ? "Run scans" : "Pause scans");
    ui.draw();
  });
  ui.draw();
  return () => {
    clearInterval(timer);
    ui.cleanup();
  };
}

const digits = ["1111110", "0110000", "1101101", "1111001"];
function mountDecoder(root) {
  const heading = "<tr><th>A</th><th>B</th><th>Value</th>" + [..."abcdefg"].map((s) => `<th>${s}</th>`).join("") + "</tr>";
  const rows = digits.map((segments, index) =>
    `<tr data-digit="${index}"><td>${index >> 1}</td><td>${index & 1}</td><td>${index}</td>${[...segments].map((bit) => `<td>${bit}</td>`).join("")}</tr>`).join("");
  root.innerHTML = bench({
    main: panel("Seven-segment display", graphic("seven", "Two-bit value drives seven individual display segments", { height: 206 })
      + `<div class="data-scroll"><table class="data"><thead>${heading}</thead><tbody>${rows}</tbody></table></div>`
      + readings(meter("binary", "Binary A B"), meter("decimal", "Decimal value", "mint"))),
    controls: panel("Digital inputs", `<div class="control-fields">${toggle("bit-a", "A · most significant bit")}${toggle("bit-b", "B · least significant bit")}</div>`),
    guide: practice(["Test all four input combinations and compare the lit segments with each row.", "Find an output that changes when B changes while A is low."],
      [["How do the switch values form a number?", "A contributes two and B contributes one. For example, 10₂ represents 2."]]),
  });
  const ui = bind(root, () => {
    const a = Number(ui.checked("bit-a"));
    const b = Number(ui.checked("bit-b"));
    const value = 2 * a + b;
    ui.write("binary", `${a} ${b}`);
    ui.write("decimal", value);
    for (const row of root.querySelectorAll("[data-digit]")) {
      row.classList.toggle("current", Number(row.dataset.digit) === value);
    }
    schematic(ui.get("seven"), 290, 200, (ctx) => {
      box(ctx, 77, 12, 135, 176, { fill: "#101c29" });
      const segments = [
        [[113, 37], [177, 37]], [[182, 45], [182, 93]], [[182, 107], [182, 155]],
        [[113, 163], [177, 163]], [[107, 107], [107, 155]], [[107, 45], [107, 93]], [[113, 100], [177, 100]],
      ];
      for (const [index, points] of segments.entries()) {
        line(ctx, points, digits[value][index] === "1" ? colors.gold : "#28364b", 9);
      }
      label(ctx, `A ${onOff(a)}`, 26, 66, { size: 12 });
      label(ctx, `B ${onOff(b)}`, 26, 132, { size: 12 });
    });
  });
  ui.draw();
  return ui.cleanup;
}

export function mount(root) {
  return modeSwitch(root, {
    plc: { label: "PLC ladder", mount: mountLadder },
    digital: { label: "Binary and seven-segment", mount: mountDecoder },
  });
}
