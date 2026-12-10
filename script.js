(() => {
  const track = document.getElementById("track");
  const pages = [...document.querySelectorAll(".page")];
  const dots = [...document.querySelectorAll(".dot")];
  const crumb = document.getElementById("crumb");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index = 0;
  let lock = false;
  let drag = null;

  function go(i) {
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (i === index && pages[i].classList.contains("is-active")) return;
    index = i;
    /* One page = 100% of the viewport-sized track, not 100% of every page combined. */
    track.style.transform = `translateX(-${i * 100}%)`;
    pages.forEach((p, n) => p.classList.toggle("is-active", n === i));
    dots.forEach((d, n) => {
      const on = n === i;
      d.classList.toggle("active", on);
      if (on) d.setAttribute("aria-current", "true");
      else d.removeAttribute("aria-current");
    });
    crumb.style.opacity = "0";
    setTimeout(() => {
      crumb.textContent = pages[i].dataset.title;
      crumb.style.opacity = "1";
    }, reduce ? 0 : 180);
    pages[i].scrollTop = 0;
    runCounters(pages[i]);
    history.replaceState(null, "", "#" + i);
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) go(+b.dataset.go);
  });

  addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    if (e.key === "ArrowRight") go(index + 1);
    if (e.key === "ArrowLeft") go(index - 1);
  });

  const vp = document.getElementById("viewport");
  vp.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
  });
  addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const elapsed = Date.now() - drag.t;
    drag = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && elapsed < 700)
      go(index + (dx < 0 ? 1 : -1));
  });
  addEventListener("pointercancel", () => {
    drag = null;
  });

  vp.addEventListener(
    "wheel",
    (e) => {
      if (lock || Math.abs(e.deltaX) < 30 || Math.abs(e.deltaX) < Math.abs(e.deltaY))
        return;
      lock = true;
      go(index + (e.deltaX > 0 ? 1 : -1));
      setTimeout(() => {
        lock = false;
      }, 700);
    },
    { passive: true },
  );

  document.querySelectorAll(".btn").forEach((b) =>
    b.addEventListener("pointerdown", (e) => {
      const r = b.getBoundingClientRect();
      const s = Math.max(r.width, r.height);
      const el = document.createElement("span");
      el.className = "ripple";
      el.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      b.appendChild(el);
      setTimeout(() => el.remove(), 650);
    }),
  );

  function runCounters(page) {
    page.querySelectorAll("[data-count]").forEach((el) => {
      const token = (el._token = (el._token || 0) + 1);
      const end = +el.dataset.count;
      const dec = +(el.dataset.dec || 0);
      const pre = el.dataset.prefix || "";
      const suf = el.dataset.suffix || "";
      const t0 = performance.now();
      const dur = reduce ? 1 : 1200;
      (function tick(t) {
        if (el._token !== token) return;
        const p = Math.min(1, (t - t0) / dur);
        const v = end * (1 - Math.pow(1 - p, 3));
        el.textContent =
          pre +
          v.toLocaleString("en-US", {
            minimumFractionDigits: dec,
            maximumFractionDigits: dec,
          }) +
          suf;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }

  const bars = document.getElementById("bars");
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function drawBars() {
    if (!bars) return;
    bars.innerHTML = days
      .map((d, n) => {
        const v = 30 + Math.round(Math.random() * 65);
        const orders = v * 3;
        return `<div class="bar-col"><span class="bar-val">${orders}</span><div class="bar-track"><div class="bar-fill" style="--h:${v}%;--d:${n * 55}ms"></div></div><span class="bar-day">${d}</span></div>`;
      })
      .join("");
  }

  drawBars();
  document.getElementById("shuffle")?.addEventListener("click", () => {
    if (!bars) return;
    bars.classList.add("is-reset");
    setTimeout(() => {
      drawBars();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => bars.classList.remove("is-reset"));
      });
    }, reduce ? 0 : 280);
  });

  const line = document.getElementById("line");
  if (line) {
    const data = [22, 28, 26, 34, 40, 38, 47, 52, 49, 58, 63, 71];
    const W = 600;
    const H = 200;
    const max = 80;
    const pts = data.map((v, i) => [
      i * (W / (data.length - 1)),
      H - 8 - (v / max) * (H - 16),
    ]);
    const d = pts
      .map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
    const grid = [0.25, 0.5, 0.75].map((g) => {
      const y = (H * g).toFixed(1);
      return `<line class="line-grid" x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
    }).join("");
    const dotsSvg = pts
      .map(
        (p, i) =>
          `<circle class="line-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" style="transition-delay:${180 + i * 35}ms"/>`,
      )
      .join("");
    line.innerHTML =
      `<defs><linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(142,234,215,0.38)"/><stop offset="100%" stop-color="rgba(142,234,215,0)"/></linearGradient></defs>` +
      grid +
      `<path class="line-area" d="${d} L${W} ${H} L0 ${H} Z"/>` +
      `<path class="line-path" pathLength="1" d="${d}"/>` +
      dotsSvg;
  }

  const cv = document.getElementById("glow");
  const ctx = cv.getContext("2d");
  let w;
  let h;
  let dpr;
  const parts = [];
  let mx = -100;
  let my = -100;
  let gx = -100;
  let gy = -100;
  let active = false;
  const MAIN = "142,234,215";

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  addEventListener("resize", size);

  function spawn(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const s = Math.random() * 1.2 + 0.2;
      parts.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.15,
        r: Math.random() * 2.6 + 1,
        life: 1,
        decay: Math.random() * 0.014 + 0.01,
      });
    }
    if (parts.length > 220) parts.splice(0, parts.length - 220);
  }

  addEventListener("pointermove", (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!active) {
      gx = mx;
      gy = my;
      active = true;
    }
    if (!reduce) spawn(mx, my, e.pointerType === "mouse" ? 2 : 3);
  });
  addEventListener("pointerdown", (e) => {
    if (!reduce) spawn(e.clientX, e.clientY, 14);
  });
  document.addEventListener("pointerleave", () => {
    active = false;
  });

  function frame() {
    ctx.clearRect(0, 0, w, h);
    if (!reduce) {
      if (active) {
        gx += (mx - gx) * 0.18;
        gy += (my - gy) * 0.18;
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 90);
        g.addColorStop(0, `rgba(${MAIN},.18)`);
        g.addColorStop(1, `rgba(${MAIN},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(gx - 90, gy - 90, 180, 180);
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.life -= p.decay;
        if (p.life <= 0) {
          parts.splice(i, 1);
          continue;
        }
        const rad = p.r * 4;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        g.addColorStop(0, `rgba(${MAIN},${p.life * 0.55})`);
        g.addColorStop(1, `rgba(${MAIN},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, 6.283);
        ctx.fill();
      }
    }
    requestAnimationFrame(frame);
  }
  frame();

  const start = parseInt(location.hash.slice(1), 10);
  index = -1;
  go(Number.isNaN(start) ? 0 : start);
})();
