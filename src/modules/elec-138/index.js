import { bench, bind, button, colors, fixed, graphic, meter, panel, practice, readings, select, toggle } from "../../shared/ui.js";
import { box, dot, label, line, schematic } from "../../shared/graphics.js";
import { hasConnection } from "../../shared/electronics.js";

const terminals = [
  ["positive", "PS1 +24 V"], ["zero", "PS1 0 V"], ["fuse-in", "F1 IN"], ["fuse-out", "F1 OUT"],
  ["pb-com", "S1 COM"], ["pb-no", "S1 NO"], ["input", "PLC I0.0"], ["common", "PLC COM"],
];
const locations = [[98, 65], [98, 130], [183, 65], [249, 65], [320, 65], [386, 65], [484, 65], [484, 130]];
const reference = [["positive", "fuse-in"], ["fuse-out", "pb-com"], ["pb-no", "input"], ["common", "zero"]];
const names = Object.fromEntries(terminals);
const positionByName = Object.fromEntries(terminals.map(([name], index) => [name, locations[index]]));

function panelDiagram(canvas, wires, system) {
  schematic(canvas, 620, 215, (ctx) => {
    const components = [[18, 35, 107, 124, "PS1"], [166, 37, 100, 57, "F1"], [303, 37, 100, 57, "S1"], [469, 34, 122, 126, "PLC"]];
    for (const [x, y, width, height, component] of components) {
      box(ctx, x, y, width, height);
      label(ctx, component, x + width / 2, y + height + 16);
    }
    for (const [index, [a, b]] of wires.entries()) {
      const [x1, y1] = positionByName[a];
      const [x2, y2] = positionByName[b];
      const mid = (x1 + x2) / 2 + index * 4;
      line(ctx, [[x1, y1], [mid, y1], [mid, y2], [x2, y2]], system.short ? colors.red : colors.blue, 2.5);
    }
    line(ctx, [[183, 65], [249, 65]], system.fuse ? colors.gold : colors.red, 3);
    line(ctx, [[320, 65], [386, system.pressed ? 65 : 51]], system.pressed ? colors.mint : colors.wire, 3);
    for (const [index, [id]] of terminals.entries()) {
      const [x, y] = locations[index];
      dot(ctx, x, y, 4.5, id === "input" && system.live ? colors.mint : colors.text);
    }
    label(ctx, "+24", 48, 65, { size: 12 });
    label(ctx, "0 V", 52, 130, { size: 12 });
    label(ctx, "I0.0", 536, 65, { size: 12, color: system.live ? colors.mint : colors.text });
    label(ctx, "COM", 536, 130, { size: 12 });
  });
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Panel print and terminals", graphic("panel-diagram", "24 V supply, fuse, pushbutton and digital input terminals", { height: 253 })
      + readings(meter("input-state", "PLC I0.0", "mint"), meter("powered", "Supply state"), meter("f1", "F1 continuity")))
      + panel("Wiring schedule", '<div id="wire-list" class="data-scroll"></div>'),
    controls: panel("Build and test", `<div class="control-fields">
      ${select("from", "Wire from", terminals)}
      ${select("to", "Wire to", [...terminals.slice(2), ...terminals.slice(0, 2)])}
      <div class="actions">${button("connect", "Connect wire", "primary")}${button("reference", "Load reference wiring")}</div>
      ${toggle("supply", "Enable virtual supply")}
      ${toggle("pushbutton", "Press S1")}
      ${toggle("fault", "Open fuse F1")}
      <p id="wiring-status" class="status" role="status">Start with the two installed reference leads.</p>
    </div>`),
    guide: practice([
      "Follow the print and wire F1 OUT to S1 COM, then S1 NO to I0.0.",
      "Enable the supply and press S1. Confirm the PLC input changes state.",
      "Open F1 to introduce a fault. Use the wiring list and fuse continuity reading to trace the break.",
    ], [
      ["Why does the input need COM tied to 0 V?", "The input circuit measures I0.0 relative to its common. The return completes the input current path."],
      ["What does the wiring schedule document?", "Each wire's two endpoints so assembly and troubleshooting can follow the same connection list."],
    ], "Generic 24 V input trainer. Terminals and wire colors in this simulation are schematic identifiers."),
  });
  let wires = [reference[0], reference[3]];
  let status = "Start with the two installed reference leads.";
  const ui = bind(root, () => {
    const fuse = !ui.checked("fault");
    const pressed = ui.checked("pushbutton");
    const enabled = ui.checked("supply");
    const edges = [...wires];
    if (fuse) edges.push(["fuse-in", "fuse-out"]);
    if (pressed) edges.push(["pb-com", "pb-no"]);
    const short = enabled && hasConnection(edges, "positive", "zero");
    const live = enabled && !short && hasConnection(edges, "positive", "input") && hasConnection(edges, "zero", "common");
    ui.setLamp("input-state", live);
    ui.write("powered", short ? "SHORT" : enabled ? "24 V ENABLED" : "OFF");
    ui.write("f1", fuse ? "CONTINUITY" : "OL · OPEN");
    ui.write("wiring-status", status);
    ui.get("wiring-status").dataset.error = String(short);
    panelDiagram(ui.get("panel-diagram"), wires, { fuse, pressed, short, live });
  });
  function listWires() {
    ui.get("wire-list").innerHTML = wires.length === 0 ? '<p class="empty">No leads installed.</p>' :
      `<table class="data"><thead><tr><th>Wire</th><th>From</th><th>To</th><th></th></tr></thead><tbody>
        ${wires.map(([a, b], i) => `<tr><td>W${i + 1}</td><td>${names[a]}</td><td>${names[b]}</td><td>
          <button class="button secondary" type="button" data-remove="${i}" aria-label="Remove wire ${i + 1}">Remove</button></td></tr>`).join("")}
      </tbody></table>`;
    ui.draw();
  }
  ui.get("wire-list").addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove]");
    if (!remove) return;
    wires.splice(Number(remove.dataset.remove), 1);
    status = "Lead removed.";
    listWires();
    ui.get("connect").focus();
  });
  ui.press("connect", () => {
    const a = ui.value("from");
    const b = ui.value("to");
    if (a === b) status = "Choose two different terminals.";
    else if (wires.some(([x, y]) => (a === x && b === y) || (a === y && b === x))) status = "That lead is already installed.";
    else {
      wires.push([a, b]);
      status = `Connected ${names[a]} to ${names[b]}.`;
    }
    listWires();
  });
  ui.press("reference", () => {
    wires = [...reference];
    status = "Reference leads installed.";
    listWires();
  });
  listWires();
  return ui.cleanup;
}
