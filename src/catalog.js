export const references = {
  electrical: {
    title: "Mott MyBackpack · Electronics course descriptions",
    url: "https://colss-prod.mottcsaas.elluciancloud.com/Student/Student/Courses/Search?Subjects=ELEC&QuantityPerPage=30&SearchResultsView=0",
  },
  programming: {
    title: "Mott Information Technology · COMS course objectives",
    url: "https://www.mcc.edu/infotech/includes/course-descriptions-rb.php",
  },
  math: {
    title: "Mott MyBackpack · Mathematics course descriptions",
    url: "https://colss-prod.mottcsaas.elluciancloud.com/Student/Student/Courses/Search?subjects=MATH",
  },
  program: {
    title: "Mott Electronics and Electrical Technology A.A.S.",
    url: "https://www.mcc.edu/degree-pathway/ELEC.shtml",
  },
};

export const groups = ["Electronics", "Controls", "Programming", "Math"];

const modules = [
  ["ELEC-124", "Electrical Wiring Fundamentals", "Electronics", "Switch and lamp wiring",
    "Read a wiring print, assemble a low-voltage trainer, and isolate an open with a continuity meter.",
    "Print reading · Ohm’s law · Wiring and troubleshooting", "electrical", () => import("./modules/elec-124/index.js")],
  ["ELEC-134", "Electronic Circuits", "Electronics", "DC, RC and RLC bench",
    "Measure a loaded voltage divider, an RC step, and a series RLC circuit.",
    "DC and AC theory · Bench measurement · Reactance", "electrical", () => import("./modules/elec-134/index.js")],
  ["ELEC-138", "Control Panel Building", "Controls", "Control panel checkout",
    "Wire a 24 V training panel, inspect the wire list, and troubleshoot a PLC input.",
    "Panel documentation · Cable assembly · Checkout", "electrical", () => import("./modules/elec-138/index.js")],
  ["ELEC-141", "Introduction to Semiconductors", "Electronics", "Rectifiers and filter ripple",
    "Compare a single-diode rectifier and a bridge, then measure capacitor-filtered DC.",
    "Diodes · DC power supplies · Oscilloscope measurements", "electrical", () => import("./modules/elec-141/index.js")],
  ["ELEC-142", "Semiconductor Applications", "Electronics", "TL081 low-shelf EQ",
    "Turn the bass knob on the active EQ and measure cut, boost, and unity magnitude.",
    "Operational amplifiers · Signal conditioning · SCR power control", "electrical", () => import("./modules/elec-142/index.js")],
  ["ELEC-143", "Programmable Logic Controls I", "Controls", "Rockwell ladder and digital logic",
    "Trace a start, stop and seal-in rung, a TON and a CTU, or a binary seven-segment decoder.",
    "Digital logic · Industrial I/O · Rockwell PLC basics", "electrical", () => import("./modules/elec-143/index.js")],
  ["ELEC-144", "Programmable Logic Control II", "Controls", "Siemens conveyor and HMI",
    "Inspect moving parts using timed vision and reject stations with operator controls and tag feedback.",
    "Siemens TIA Portal concepts · HMI tags · TON and TP", "electrical", () => import("./modules/elec-144/index.js")],
  ["ELEC-155", "Electric Motors, Transformers", "Electronics", "Transformer and motor sizing",
    "Compare transformer ratios, load current, and motor power and speed.",
    "Transformation · Polyphase power · Motor selection", "electrical", () => import("./modules/elec-155/index.js")],
  ["ELEC-231", "Fundamentals of LabVIEW", "Controls", "Temperature acquisition",
    "Acquire a scaled sensor signal, trend readings, apply an alarm, and log measurements.",
    "Data flow · Acquisition · Analysis and logging", "electrical", () => import("./modules/elec-231/index.js")],
  ["ELEC-233", "Embedded Controllers", "Programming", "GPIO, debounce and PWM",
    "Capture switch bounce, compare software debounce settings, and drive a PWM output.",
    "Microcontroller I/O · Sampling · Embedded control", "electrical", () => import("./modules/elec-233/index.js")],
  ["ELEC-236", "Industrial Automation/Control", "Controls", "Tank process control",
    "Run a fill and drain sequence and troubleshoot a stuck level switch from the HMI.",
    "Sensing · PLC sequencing · Fault diagnosis", "electrical", () => import("./modules/elec-236/index.js")],
  ["COMS-170", "Introduction to Programming", "Programming", "Sensor program trace",
    "Validate a list of sensor samples and step through variables, a function, and a loop.",
    "Numeric input · Decisions · Loops and functions", "programming", () => import("./modules/coms-170/index.js")],
  ["COMS-176", "Intro to .NET Programming", "Programming", "Device records and alarms",
    "Use typed records, a threshold method, a list and a filter to build a device-status view.",
    ".NET methods · Classes and collections · Structured records", "programming", () => import("./modules/coms-176/index.js")],
  ["MATH-116", "Technical Mathematics", "Math", "Technical equations and graphs",
    "Work through linear, quadratic and exponential models, right triangles, and a sine wave.",
    "Equations · Logarithms · Geometry and trigonometry", "math", () => import("./modules/math-116/index.js")],
];

export const courses = modules.map(([code, title, group, lab, description, topics, source, load]) =>
  ({ id: code.toLowerCase(), code, title, group, lab, description, topics, source, load }),
);
