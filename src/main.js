import { courses, groups, references } from "./catalog.js";
import { colors, escapeHTML, graphic } from "./shared/ui.js";
import { samples, signalPlot } from "./shared/graphics.js";
import { shelfResponse } from "./shared/electronics.js";

const content = document.getElementById("content");
const featured = courses.find(({ id }) => id === "elec-142");
let dispose = () => {};
let routeVersion = 0;
let filter = "All courses";
let query = "";

function featurePlot(position) {
  const response = shelfResponse(100, position);
  const canvas = document.getElementById("featured-scope");
  const radians = (t) => 2 * Math.PI * t / 10;
  signalPlot(canvas, {
    duration: 20, amplitude: .6,
    series: [
      { points: samples(0, 20, 260, (t) => .25 * Math.sin(radians(t))), color: colors.gold },
      { points: samples(0, 20, 260, (t) => .25 * response.gain * Math.sin(radians(t) + response.phase)), color: colors.mint },
    ],
  });
  document.getElementById("featured-out").textContent = `${(.5 * response.gain).toFixed(3)} Vpp`;
}

function courseCard(course) {
  return `<a class="course-card" data-group="${course.group}" href="#/${course.id}">
    <span class="course-code">${course.code}</span>
    <h3>${course.title}</h3>
    <p>${course.lab}</p>
    <span class="course-group">${course.group}</span>
  </a>`;
}

function updateCatalog() {
  const normalized = query.trim().toLowerCase().replaceAll("-", " ");
  const matches = courses.filter((course) => (filter === "All courses" || course.group === filter)
    && [course.code, course.title, course.lab, course.topics].join(" ").toLowerCase().replaceAll("-", " ").includes(normalized));
  document.getElementById("course-grid").innerHTML = matches.map(courseCard).join("");
  const result = document.getElementById("course-result");
  result.textContent = matches.length === 0 ? "No courses match your search." : `${matches.length} ${matches.length === 1 ? "course" : "courses"}`;
}

function renderHome() {
  content.innerHTML = `<section class="hero">
    <div class="hero-copy">
      <h1>Electrical Technology<br class="hero-break"> Lab</h1>
      <p>Practice circuits, PLCs, instrumentation, and programming with interactive simulations organized around Mott’s courses.</p>
      <a class="button primary" href="#/${featured.id}">Open the bass EQ lab</a>
    </div>
    <div class="hero-scope">
      <div class="hero-scope-head"><span>ELEC-142 · TL081 bass EQ</span><output id="featured-out">—</output></div>
      ${graphic("featured-scope", "Input and output oscilloscope traces at 100 Hz", { height: 178 })}
      <div class="hero-scope-foot"><span><i class="trace-gold"></i> CH1 Input</span><span><i class="trace-mint"></i> CH2 Output</span>
        <label class="sr-only" for="featured-knob">Bass EQ setting</label>
        <select id="featured-knob"><option value="0">Cut</option><option value="0.5">Center</option><option value="1" selected>Boost</option></select>
      </div>
    </div>
  </section>
  <section class="catalog" aria-labelledby="course-heading">
    <div class="catalog-heading">
      <div><h2 id="course-heading">Course modules</h2><p id="course-result" role="status"></p></div>
      <label class="search"><span class="sr-only">Search course modules</span><input id="course-search" type="search" placeholder="Search course name or code" autocomplete="off"></label>
    </div>
    <div class="filters" aria-label="Filter by subject">
      ${["All courses", ...groups].map((group) =>
        `<button class="filter" type="button" data-filter="${group}" aria-pressed="${group === filter}">${group}</button>`).join("")}
    </div>
    <div id="course-grid" class="course-grid"></div>
  </section>`;
  const search = document.getElementById("course-search");
  search.value = query;
  search.addEventListener("input", () => {
    query = search.value;
    updateCatalog();
  });
  for (const button of content.querySelectorAll("[data-filter]")) {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      for (const target of content.querySelectorAll("[data-filter]")) {
        target.setAttribute("aria-pressed", String(target.dataset.filter === filter));
      }
      updateCatalog();
    });
  }
  const knob = document.getElementById("featured-knob");
  const redraw = () => featurePlot(Number(knob.value));
  knob.addEventListener("input", redraw);
  const observer = new ResizeObserver(redraw);
  observer.observe(document.getElementById("featured-scope"));
  redraw();
  updateCatalog();
  return () => observer.disconnect();
}

function renderReferences() {
  content.innerHTML = `<a class="back-link" href="#/">All courses</a>
    <header class="module-header"><h1>Course references</h1>
    <p>The simulators are original practice exercises aligned with the listed course topics.</p></header>
    <div class="reference-list panel">
    <ul>${Object.values(references).map(({ title, url }) =>
      `<li><a href="${escapeHTML(url)}" rel="noopener noreferrer">${escapeHTML(title)}</a></li>`).join("")}</ul>
    <p>Available ELEC 141, ELEC 142, ELEC 143, ELEC 144 and MATH 116 course materials informed the exercise topics.</p>
    </div>`;
}

async function route() {
  const version = ++routeVersion;
  dispose();
  dispose = () => {};
  const id = location.hash.replace(/^#\/?/, "");
  if (id === "content") return;
  const home = id === "";
  document.title = home ? "Electrical Technology Lab" : "Electrical Technology Lab · Course modules";
  window.scrollTo(0, 0);
  if (home) {
    dispose = renderHome();
  } else if (id === "references") {
    renderReferences();
  } else {
    const course = courses.find((entry) => entry.id === id);
    if (!course) {
      content.innerHTML = '<header class="module-header"><h1>Course unavailable</h1><a class="button primary" href="#/">View courses</a></header>';
      return;
    }
    document.title = `${course.code} · ${course.lab}`;
    content.innerHTML = `<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/">All courses</a><span aria-hidden="true">/</span><span>${course.code}</span></nav>
      <header class="module-header">
        <p class="course-title">${course.title}</p><h1>${course.lab}</h1>
        <p>${course.description}</p>
        <div class="module-meta"><span>${course.topics}</span><button type="button" class="button secondary" id="reset-lab" disabled>Reset lab</button></div>
      </header>
      <div id="lab-host" aria-busy="true"><p class="loading">Opening lab…</p></div>
      <div class="module-reference"><a href="${escapeHTML(references[course.source].url)}" rel="noopener noreferrer">Mott course description</a></div>`;
    const host = document.getElementById("lab-host");
    try {
      const { mount } = await course.load();
      if (version !== routeVersion) return;
      const reset = document.getElementById("reset-lab");
      const start = () => {
        dispose();
        dispose = () => {};
        dispose = mount(host) || (() => {});
        host.setAttribute("aria-busy", "false");
      };
      reset.disabled = false;
      reset.addEventListener("click", start);
      start();
    } catch (error) {
      if (version !== routeVersion) return;
      console.error(error);
      host.setAttribute("aria-busy", "false");
      host.innerHTML = '<div class="panel"><p>The lab could not open. Reload this page to try again.</p></div>';
    }
  }
  content.focus({ preventScroll: true });
}

document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  content.focus();
});
window.addEventListener("hashchange", route);
route();
