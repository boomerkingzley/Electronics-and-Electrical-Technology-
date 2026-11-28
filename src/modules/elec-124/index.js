import { bench, bind, colors, fixed, graphic, meter, panel, practice, readings, select, toggle } from "../../shared/ui.js";
import { box, dot, label, line, schematic } from "../../shared/graphics.js";

function wiringDiagram(canvas, { feed, switched, returnWire, closed, live, fault }) {
  schematic(canvas, 580, 185, (ctx) => {
    const highlight = live ? colors.mint : colors.wire;
    box(ctx, 25, 40, 80, 106);
    label(ctx, "12 V DC", 65, 88);
    label(ctx, "+", 91, 60, { color: colors.gold });
    label(ctx, "−", 91, 125);
    const wire = (installed, points) => {
      if (installed) line(ctx, points, highlight, 3);
      else {
        ctx.setLineDash([5, 6]);
        line(ctx, points, fault === "off" ? colors.wire : colors.red, 2);
        ctx.setLineDash([]);
      }
    };
    wire(feed, [[105, 60], [245, 60]]);
    wire(switched, [[306, 60], [486, 60], [486, 71]]);
    wire(returnWire, [[486, 110], [486, 125], [105, 125]]);
    dot(ctx, 245, 60, 4, highlight);
    dot(ctx, 306, 60, 4, highlight);
    line(ctx, [[245, 60], [306, closed ? 60 : 36]], highlight, 3);
    label(ctx, "S1", 276, 89);
    dot(ctx, 486, 91, 18, live ? "#423926" : colors.panel);
    line(ctx, [[475, 81], [497, 102]], live ? colors.gold : colors.wire, 2.5);
    line(ctx, [[497, 81], [475, 102]], live ? colors.gold : colors.wire, 2.5);
    label(ctx, "L1 · 120 Ω", 486, 153);
    label(ctx, "Feed", 168, 34);
    label(ctx, "Switched lead", 388, 34);
    label(ctx, "Return", 280, 151);
  });
}

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Switch and lamp print", graphic("diagram", "Low-voltage wiring print with source, switch, lamp and return", { height: 228 })
      + readings(meter("lamp", "Lamp L1", "mint"), meter("current", "Source current"), meter("continuity", "Continuity meter", "gold"))),
    controls: panel("Training board", `<div class="control-fields">
      ${toggle("power", "12 V supply")}
      ${toggle("s1", "Close switch S1", true)}
      ${toggle("feed", "Install feed lead", true)}
      ${toggle("switched", "Install switched lead", true)}
      ${toggle("return", "Install return lead", true)}
      ${select("fault", "Inject an open", [["off", "None"], ["feed", "Feed lead"], ["switched", "Switched lead"], ["return", "Return lead"]])}
      ${select("probe", "Continuity test points", [["feed", "Source to switch"], ["switched", "Switch to lamp"], ["return", "Lamp to return"], ["switch", "Across switch S1"]])}
    </div>`, { label: "Virtual 12 V circuit" }),
    guide: practice([
      "Turn on the supply and use the print to trace the complete path through S1 and L1.",
      "Open S1. Compare the lamp state and the source current.",
      "Turn off the supply, inject an open lead, and use the continuity meter to isolate it.",
    ], [
      ["Why does the lamp go out with one lead open?", "The open breaks the only series path. Current falls to zero."],
      ["What current should flow through a 120 Ω lamp model at 12 V?", "I = V/R = 12/120 A = 100 mA."],
    ], "Simulation uses an ideal 12 V source and a fixed-resistance lamp model."),
  });
  const ui = bind(root, () => {
    const fault = ui.value("fault");
    const feed = ui.checked("feed") && fault !== "feed";
    const switched = ui.checked("switched") && fault !== "switched";
    const returnWire = ui.checked("return") && fault !== "return";
    const closed = ui.checked("s1");
    const power = ui.checked("power");
    const live = power && closed && feed && switched && returnWire;
    const continuity = { feed, switched, return: returnWire, switch: closed }[ui.value("probe")];
    ui.write("lamp", live ? "LIT" : "DARK");
    ui.write("current", `${fixed(live ? 100 : 0, 0)} mA`);
    ui.write("continuity", power ? "Power on" : continuity ? "CONTINUITY" : "OL · OPEN");
    wiringDiagram(ui.get("diagram"), { feed, switched, returnWire, closed, live, fault });
  });
  ui.draw();
  return ui.cleanup;
}
