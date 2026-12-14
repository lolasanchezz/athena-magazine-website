// Pin the Athena logo above the gap between the "h" and "e" of "athena".
const title = document.querySelector(".title");
const titleLogo = title.querySelector(".title__logo");
function pinLogo() {
  const text = [...title.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes("athena"));
  if (!text) return;
  const h = text.textContent.indexOf("athena") + 2;
  const range = document.createRange();
  range.setStart(text, h);
  range.setEnd(text, h + 1);
  const x = range.getBoundingClientRect().right - title.getBoundingClientRect().left;
  titleLogo.style.setProperty("--pin-x", `${x}px`);
}
pinLogo();
document.fonts.ready.then(pinLogo);
addEventListener("resize", pinLogo);

// Drag the stickers around the board (mouse, pen or touch).
const board = document.querySelector(".stickers");
let topZ = 10;

for (const sticker of board.querySelectorAll(".sticker")) {
  let grab = null; // pointer offset from the sticker's centre

  sticker.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const r = sticker.getBoundingClientRect();
    grab = { dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2) };
    sticker.setPointerCapture(e.pointerId);
    sticker.style.zIndex = ++topZ; // picked-up sticker goes on top
    sticker.classList.add("is-dragging");
  });

  sticker.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const b = board.getBoundingClientRect();
    // keep the centre on the board; store as % so it survives resizes
    const x = Math.min(Math.max(e.clientX - grab.dx - b.left, 0), b.width);
    const y = Math.min(Math.max(e.clientY - grab.dy - b.top, 0), b.height);
    sticker.style.left = `${(x / b.width) * 100}%`;
    sticker.style.top = `${(y / b.height) * 100}%`;
  });

  const drop = () => {
    if (!grab) return;
    grab = null;
    sticker.classList.remove("is-dragging");
  };
  sticker.addEventListener("pointerup", drop);
  sticker.addEventListener("pointercancel", drop);
}

// Ballpoint-pen ink trail behind the mouse: tapers and fades out.
// Mouse/pen only (no trail for touch) and off for reduced motion.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const INK = "37, 52, 148"; // ballpoint blue
  const LIFE = 550; // ms a bit of ink stays visible
  const canvas = document.createElement("canvas");
  canvas.className = "ink";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  let points = [];
  let drawing = false;

  const size = () => {
    const dpr = devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener("resize", size);

  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const now = performance.now();
    const evs = e.getCoalescedEvents?.(); for (const p of evs?.length ? evs : [e]) points.push({ x: p.clientX, y: p.clientY, t: now });
    if (!drawing) { drawing = true; requestAnimationFrame(draw); }
  });
  document.addEventListener("pointerleave", () => (points = []));

  function draw() {
    const now = performance.now();
    points = points.filter((p) => now - p.t < LIFE);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      const life = 1 - (now - b.t) / LIFE; // 1 = fresh, 0 = gone
      ctx.beginPath();
      ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
      ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
      ctx.strokeStyle = `rgba(${INK}, ${0.85 * life})`;
      ctx.lineWidth = 0.6 + 2.2 * life;
      ctx.stroke();
    }
    if (points.length) requestAnimationFrame(draw);
    else drawing = false;
  }
}
