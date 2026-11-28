import { colors } from "./ui.js";

export function drawCanvas(canvas, draw, background = "#0b1523") {
  const box = canvas.getBoundingClientRect();
  const width = Math.round(box.width);
  const height = Math.round(box.height);
  if (width === 0 || height === 0) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  draw(ctx, width, height);
}

export function line(ctx, points, color = colors.wire, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function box(ctx, x, y, w, h, { fill = colors.panel, stroke = colors.edge, radius = 7 } = {}) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function dot(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

export function label(ctx, text, x, y, { color = colors.text, align = "center", size = 13, weight = 600 } = {}) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillText(text, x, y);
}

export function schematic(canvas, viewWidth, viewHeight, render) {
  drawCanvas(canvas, (ctx, width, height) => {
    const zoom = Math.min((width - 12) / viewWidth, (height - 10) / viewHeight);
    ctx.save();
    ctx.translate((width - viewWidth * zoom) / 2, (height - viewHeight * zoom) / 2);
    ctx.scale(zoom, zoom);
    render(ctx);
    ctx.restore();
  });
}

export function resistor(ctx, x1, x2, y, color = colors.wire) {
  const span = x2 - x1;
  const points = [[x1, y], [x1 + span * .15, y]];
  for (let index = 0; index < 7; index++) {
    points.push([x1 + span * (.2 + index * .10), y + (index % 2 === 0 ? -6 : 6)]);
  }
  points.push([x1 + span * .85, y], [x2, y]);
  line(ctx, points, color);
}

export function capacitor(ctx, x1, x2, y, color = colors.wire) {
  const center = (x1 + x2) / 2;
  line(ctx, [[x1, y], [center - 5, y]], color);
  line(ctx, [[center - 5, y - 10], [center - 5, y + 10]], color);
  line(ctx, [[center + 5, y - 10], [center + 5, y + 10]], color);
  line(ctx, [[center + 5, y], [x2, y]], color);
}

export function terminal(ctx, x, y, text, active = false) {
  dot(ctx, x, y, 4.5, active ? colors.mint : colors.wire);
  if (text) label(ctx, text, x, y - 16, { size: 13 });
}

export function samples(start, end, count, fn) {
  return Array.from({ length: count }, (_, index) => {
    const x = start + (end - start) * index / (count - 1);
    return [x, fn(x)];
  });
}

export function plot(canvas, config) {
  const {
    x, y, series, xLabel, yLabel, xTicks, yTicks,
    xFormat = (value) => String(Number(value.toFixed(2))),
    yFormat = (value) => String(Number(value.toFixed(2))),
    logX = false, cursor,
  } = config;
  const transform = logX ? Math.log : (value) => value;
  drawCanvas(canvas, (ctx, width, height) => {
    const left = width < 400 ? 45 : 53;
    const right = width - 16;
    const top = 22;
    const bottom = height - 42;
    const px = (value) => left + (transform(value) - transform(x[0])) /
      (transform(x[1]) - transform(x[0])) * (right - left);
    const py = (value) => bottom - (value - y[0]) / (y[1] - y[0]) * (bottom - top);
    const xt = xTicks || Array.from({ length: 5 }, (_, i) => x[0] + i * (x[1] - x[0]) / 4);
    const yt = yTicks || Array.from({ length: 5 }, (_, i) => y[0] + i * (y[1] - y[0]) / 4);

    for (const tick of xt) {
      line(ctx, [[px(tick), top], [px(tick), bottom]], "#26394e", 1);
      label(ctx, xFormat(tick), px(tick), bottom + 13, { color: colors.muted, size: 11 });
    }
    for (const tick of yt) {
      line(ctx, [[left, py(tick)], [right, py(tick)]], tick === 0 ? "#476179" : "#26394e", 1);
      label(ctx, yFormat(tick), left - 7, py(tick), { align: "right", color: colors.muted, size: 11 });
    }
    label(ctx, yLabel, left, 10, { align: "left", color: colors.muted, size: 11 });
    label(ctx, xLabel, (left + right) / 2, height - 9, { color: colors.muted, size: 11 });

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    for (const { points, color, dash = [], width: traceWidth = 2 } of series) {
      ctx.setLineDash(dash);
      line(ctx, points.map(([time, value]) => [px(time), py(value)]), color, traceWidth);
    }
    ctx.setLineDash([]);
    if (cursor) {
      line(ctx, [[px(cursor[0]), top], [px(cursor[0]), bottom]], colors.muted, 1);
      if (Number.isFinite(cursor[1])) dot(ctx, px(cursor[0]), py(cursor[1]), 4, colors.mint);
    }
    ctx.restore();
  });
}

export function signalPlot(canvas, { duration, amplitude, unit = "V", series, cursor }) {
  const max = Math.max(amplitude, 0.01);
  plot(canvas, {
    x: [0, duration], y: [-max, max], series, cursor, xLabel: "Time (ms)", yLabel: unit,
    yFormat: (value) => Math.abs(value) < .001 && value !== 0 ? value.toExponential(1) : Number(value.toFixed(3)).toString(),
  });
}
