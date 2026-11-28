export const colors = {
  mint: "#59e6b2",
  gold: "#fbc46d",
  blue: "#84abff",
  red: "#ff858a",
  text: "#dce8f6",
  muted: "#abbed3",
  wire: "#6c829a",
  panel: "#142235",
  edge: "#2d4159",
};

export const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

export const fixed = (value, decimals = 2) => Number.isFinite(value) ? value.toFixed(decimals) : "—";
export const signed = (value, decimals = 2) => `${value >= 0 ? "+" : "−"}${fixed(Math.abs(value), decimals)}`;
export const onOff = (on) => on ? "ON" : "OFF";
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function slider(id, label, { min, max, step = 1, value, unit = "" }) {
  return `<label class="field slider" for="${id}">
    <span>${label}<output data-slider="${id}">${value}${unit ? " " + unit : ""}</output></span>
    <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${unit}">
  </label>`;
}

export function select(id, label, options) {
  return `<label class="field" for="${id}"><span>${label}</span><select id="${id}">
    ${options.map(([value, text]) => `<option value="${value}">${text}</option>`).join("")}
  </select></label>`;
}

export function toggle(id, label, checked = false) {
  return `<label class="toggle"><input id="${id}" type="checkbox" ${checked ? "checked" : ""}><span>${label}</span></label>`;
}

export function button(id, label, style = "secondary") {
  return `<button type="button" id="${id}" class="button ${style}">${label}</button>`;
}

export function meter(id, label, tone = "") {
  return `<div class="meter ${tone}"><span>${label}</span><output id="${id}">—</output></div>`;
}

export function readings(...meters) {
  return `<div class="meters">${meters.join("")}</div>`;
}

export function graphic(id, label, { height = 250, classes = "" } = {}) {
  return `<canvas id="${id}" class="graphic ${classes}" style="--graphic-height:${height}px" role="img" aria-label="${escapeHTML(label)}">${escapeHTML(label)}</canvas>`;
}

export function panel(title, body, { label = "", classes = "" } = {}) {
  return `<section class="panel ${classes}">
    <div class="panel-head"><h2>${title}</h2>${label ? `<span>${label}</span>` : ""}</div>
    ${body}
  </section>`;
}

export function legend(items) {
  return `<div class="legend">${items.map(([label, color]) =>
    `<span><i style="--key:${color}"></i>${label}</span>`).join("")}</div>`;
}

export function practice(steps, checks, note = "") {
  return `<section class="practice">
    <div class="panel"><div class="panel-head"><h2>Procedure</h2></div>
      <ol>${steps.map((step) => `<li>${step}</li>`).join("")}</ol>
      ${note ? `<p class="model-note">${note}</p>` : ""}
    </div>
    <div class="panel"><div class="panel-head"><h2>Check your understanding</h2></div>
      ${checks.map(([question, answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join("")}
    </div>
  </section>`;
}

export function bench({ main, controls, extra = "", guide = "" }) {
  return `<div class="bench"><div class="bench-main">${main}</div><aside class="bench-controls">${controls}</aside></div>${extra}${guide}`;
}

export function bind(root, update) {
  const get = (id) => root.querySelector(`#${id}`);
  const write = (id, value) => {
    const node = get(id);
    if (node && node.textContent !== String(value)) node.textContent = value;
  };
  const setLamp = (id, on) => {
    write(id, onOff(on));
    get(id).classList.toggle("active-value", on);
  };
  const press = (id, handler) => get(id).addEventListener("click", handler);
  const draw = () => {
    for (const input of root.querySelectorAll('input[type="range"]')) {
      const label = root.querySelector(`[data-slider="${input.id}"]`);
      const value = `${input.value}${input.dataset.unit ? " " + input.dataset.unit : ""}`;
      if (label && label.textContent !== value) label.textContent = value;
    }
    update();
  };
  root.addEventListener("input", draw);
  const observer = new ResizeObserver(draw);
  observer.observe(root);

  return {
    get, write, setLamp, press, draw,
    number: (id) => Number(get(id).value),
    value: (id) => get(id).value,
    checked: (id) => get(id).checked,
    cleanup: () => {
      observer.disconnect();
      root.removeEventListener("input", draw);
    },
  };
}

export function modeSwitch(root, modes, initial = Object.keys(modes)[0]) {
  let dispose = () => {};
  root.innerHTML = `<div class="tab-list" aria-label="Experiments">
    ${Object.entries(modes).map(([key, { label }]) =>
      `<button type="button" class="tab" data-mode="${key}" aria-pressed="false">${label}</button>`).join("")}
  </div><div data-experiment></div>`;
  const host = root.querySelector("[data-experiment]");
  function show(key) {
    dispose();
    for (const tab of root.querySelectorAll("[data-mode]")) {
      tab.setAttribute("aria-pressed", String(tab.dataset.mode === key));
    }
    dispose = modes[key].mount(host) || (() => {});
  }
  for (const tab of root.querySelectorAll("[data-mode]")) {
    tab.addEventListener("click", () => {
      if (tab.getAttribute("aria-pressed") !== "true") show(tab.dataset.mode);
    });
  }
  show(initial);
  return () => dispose();
}

export function downloadText(name, text, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
