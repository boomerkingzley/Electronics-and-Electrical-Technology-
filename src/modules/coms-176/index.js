import { bench, bind, button, downloadText, fixed, meter, panel, practice, readings, select, slider } from "../../shared/ui.js";

const devices = [
  { id: "TK-01", name: "Tank level", unit: "%", value: 56, limit: 72 },
  { id: "PT-02", name: "Air pressure", unit: "kPa", value: 525, limit: 600 },
  { id: "TT-03", name: "Panel temperature", unit: "°C", value: 28, limit: 38 },
];
const code = `record Device(string Id, double Value, double Limit)
{
    public bool InAlarm() => Value >= Limit;
}

var alarmList = devices.Where(device => device.InAlarm())
                       .OrderBy(device => device.Id)
                       .ToList();`;
const example = new URL("../../../examples/dotnet/Program.cs", import.meta.url).href;

export function mount(root) {
  root.innerHTML = bench({
    main: panel("Device records", '<div class="data-scroll"><table class="data"><thead><tr><th>Device</th><th>Value</th><th>High limit</th><th>State</th></tr></thead><tbody id="devices"></tbody></table></div>'
      + '<p class="empty" id="empty" hidden>No devices match the alarm filter.</p>'
      + readings(meter("selected-value", "Selected value", "mint"), meter("alarms", "Active alarms"), meter("records", "Records shown")))
      + panel("C# · Class method and list filter", `<pre class="code"><code>${code.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</code></pre><div class="panel-body"><a href="${example}" download="Program.cs">Download C# example</a></div>`),
    controls: panel("Edit a device record", `<div class="control-fields">
      ${select("device", "Device", devices.map((item) => [item.id, `${item.id} · ${item.name}`]))}
      ${slider("reading", "Value", { min: 0, max: 100, value: 56, unit: "%" })}
      ${slider("high", "High limit", { min: 0, max: 100, value: 72, unit: "%" })}
      ${button("filter", "Show alarms only")}
      ${button("csv", "Export visible records")}
    </div>`),
    guide: practice([
      "Select Tank Level and move its value up to its high limit. Compare the method and the status in the table.",
      "Select a different device. Change its value and filter the list to show active alarms.",
      "Study the C# record and compare its method and list query with what the browser table displays.",
    ], [
      ["Why use a method for alarm evaluation?", "One method defines the threshold comparison for every device, so the table and a filtered list use the same rule."],
      ["What type holds the numeric reading?", "The example uses double so readings may include a fractional part."],
    ], "The browser runs the device model locally. The downloadable C# example illustrates the equivalent .NET data processing."),
  });
  const model = devices.map((item) => ({ ...item }));
  let active = model[0];
  let alarmsOnly = false;
  let visible = [];
  function alarm(item) { return item.value >= item.limit; }
  const ui = bind(root, () => {
    if (active.id !== ui.value("device")) {
      active = model.find(({ id }) => id === ui.value("device"));
      const max = active.unit === "kPa" ? 800 : 100;
      for (const [id, value] of [["reading", active.value], ["high", active.limit]]) {
        const field = ui.get(id);
        field.max = String(max);
        field.value = String(value);
        field.dataset.unit = active.unit;
        root.querySelector(`[data-slider="${id}"]`).textContent = `${value} ${active.unit}`;
      }
    }
    active.value = ui.number("reading");
    active.limit = ui.number("high");
    visible = model.filter((item) => !alarmsOnly || alarm(item));
    ui.get("devices").innerHTML = visible.map((item) => `<tr class="${item.id === active.id ? "current" : ""}"><td>${item.id} · ${item.name}</td>
      <td class="number">${fixed(item.value, 0)} ${item.unit}</td><td class="number">${fixed(item.limit, 0)} ${item.unit}</td>
      <td class="${alarm(item) ? "bad-value" : ""}">${alarm(item) ? "HIGH ALARM" : "NORMAL"}</td></tr>`).join("");
    ui.get("empty").hidden = visible.length > 0;
    ui.get("csv").disabled = visible.length === 0;
    ui.write("selected-value", `${active.value} ${active.unit}`);
    ui.write("alarms", model.filter(alarm).length);
    ui.write("records", visible.length);
    ui.write("filter", alarmsOnly ? "Show all devices" : "Show alarms only");
    ui.get("filter").setAttribute("aria-pressed", String(alarmsOnly));
  });
  ui.press("filter", () => { alarmsOnly = !alarmsOnly; ui.draw(); });
  ui.press("csv", () => downloadText("coms-176-devices.csv", ["id,reading,limit,unit,alarm",
    ...visible.map((item) => `${item.id},${item.value},${item.limit},${item.unit},${alarm(item)}`)].join("\n") + "\n", "text/csv;charset=utf-8"));
  ui.draw();
  return ui.cleanup;
}
