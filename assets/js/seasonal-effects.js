import { seasonalParticleCount } from './seasonal-density.mjs';
const canvas = document.createElement("canvas");
canvas.className = "winter-snow";
canvas.setAttribute("aria-hidden", "true");
const context = canvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let flakes = [], frame = 0, previous = 0;
let configuration = '';
function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  flakes = Array.from({ length: seasonalParticleCount(innerWidth, document.documentElement.dataset.theme, document.documentElement.dataset.snowfall) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    radius: 1 + Math.random() * 2, speed: 10 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2, drift: 5 + Math.random() * 12,
    opacity: .18 + Math.random() * .32
  }));
}
function draw(time) {
  const delta = previous ? Math.min((time - previous) / 1000, .05) : 0;
  previous = time;
  context.clearRect(0, 0, innerWidth, innerHeight);
  const fall = document.documentElement.dataset.theme === "fall";
  for (const flake of flakes) {
    flake.y += flake.speed * delta;
    flake.x += Math.sin(time / 2600 + flake.phase) * flake.drift * delta;
    if (flake.y > innerHeight + 5) { flake.y = -5; flake.x = Math.random() * innerWidth; }
    if (fall) {
      context.save();
      context.translate(flake.x, flake.y);
      context.rotate(Math.sin(time / 2200 + flake.phase) * .9 + flake.phase);
      context.scale(Math.max(.3, Math.abs(Math.sin(time / 3500 + flake.phase))), 1);
      context.globalAlpha = flake.opacity + .12;
      context.fillStyle = ["#b46b3e", "#d5aa57", "#9f5548", "#a3a45b"][Math.floor(flake.phase * 2) % 4];
      context.beginPath();
      context.moveTo(0, -flake.radius * 3);
      context.bezierCurveTo(flake.radius * 4, -flake.radius, flake.radius * 2, flake.radius * 2, 0, flake.radius * 3);
      context.bezierCurveTo(-flake.radius * 3, flake.radius, -flake.radius * 2, -flake.radius, 0, -flake.radius * 3);
      context.fill();
      context.strokeStyle = "#e8d3a7"; context.lineWidth = .5;
      context.beginPath(); context.moveTo(0, -flake.radius * 2); context.lineTo(0, flake.radius * 3); context.stroke();
      context.restore();
      continue;
    }
    context.strokeStyle = `rgba(225,240,255,${flake.opacity})`;
    context.lineWidth = 1;
    context.beginPath();
    for (let arm = 0; arm < 3; arm++) {
      const angle = arm * Math.PI / 3 + flake.phase;
      const x = Math.cos(angle) * flake.radius, y = Math.sin(angle) * flake.radius;
      context.moveTo(flake.x - x, flake.y - y);
      context.lineTo(flake.x + x, flake.y + y);
    }
    context.stroke();
  }
  frame = requestAnimationFrame(draw);
}
function update() {
  cancelAnimationFrame(frame); previous = 0;
  const enabled = context && ["winter", "fall"].includes(document.documentElement.dataset.theme) && document.body.dataset.authReady && !reducedMotion.matches && document.documentElement.dataset.motion !== 'reduced' && !document.hidden;
  if (!enabled) { canvas.remove(); return; }
  const host = document.fullscreenElement || document.body;
  const nextConfiguration = [innerWidth, innerHeight, devicePixelRatio, document.documentElement.dataset.theme, document.documentElement.dataset.snowfall].join('|');
  const moved = canvas.parentElement !== host;
  if (canvas.parentElement !== host) host.appendChild(canvas);
  if (moved || configuration !== nextConfiguration) { resize(); configuration = nextConfiguration; }
  frame = requestAnimationFrame(draw);
}
new MutationObserver(update).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-motion", "data-snowfall"] });
new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ["data-auth-ready"] });
document.addEventListener("visibilitychange", update);
document.addEventListener('fullscreenchange', update);
reducedMotion.addEventListener("change", update);
window.addEventListener("resize", resize);
update();
