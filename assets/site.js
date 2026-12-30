const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Reel: pointing at a project jumps to its part of the reel. Clicking goes to the project.
(() => {
  const video = document.getElementById("reel");
  const toggle = document.getElementById("reel-toggle");
  const items = [...document.querySelectorAll(".reel-index a")];
  const starts = items.map((a) => Number(a.dataset.at));

  const draw = () => {
    const end = video.duration || starts.at(-1) + 5.2;
    const t = video.currentTime;
    items.forEach((a, i) => {
      const from = starts[i];
      const to = starts[i + 1] ?? end;
      a.style.setProperty("--p", t >= from && t < to ? (t - from) / (to - from) : 0);
    });
  };
  const loop = () => {
    draw();
    if (!video.paused) requestAnimationFrame(loop);
  };
  const label = () => {
    toggle.textContent = video.paused ? "Play" : "Pause";
    toggle.setAttribute("aria-label", `${toggle.textContent} reel`);
  };

  video.addEventListener("play", () => { label(); loop(); });
  video.addEventListener("pause", label);
  video.addEventListener("seeked", draw);
  toggle.addEventListener("click", () => (video.paused ? video.play().catch(label) : video.pause()));
  items.forEach((a, i) => a.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") video.currentTime = starts[i] + 0.01;
  }));

  label();
  // Play only while the reel is on screen, and never against the visitor's own pause.
  if (!calm) {
    let left = true;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && left) { left = false; video.play().catch(label); }
      else if (!entry.isIntersecting && !video.paused) { left = true; video.pause(); }
    }, { threshold: 0.2 }).observe(video);
  }
})();

// Viewers: each .view in a .viewer becomes an entry in a list. Without JavaScript the views simply follow each other.
const openView = new Map();
document.querySelectorAll(".viewer").forEach((viewer) => {
  const views = [...viewer.querySelectorAll(".view")];
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.append(...views);
  const list = document.createElement("div");
  list.className = "tabs";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", `${viewer.dataset.label}: views`);

  const tabs = views.map((view) => {
    const video = view.querySelector("video");
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = `${view.id}-tab`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", view.id);
    view.setAttribute("role", "tabpanel");
    view.setAttribute("aria-labelledby", tab.id);
    const thumb = document.createElement("span");
    thumb.className = video ? "thumb video" : "thumb";
    const img = document.createElement("img");
    Object.assign(img, { alt: "", loading: "lazy", width: 320, height: 180, src: `assets/img/thumb/${view.id}.jpg` });
    thumb.append(img);
    const text = document.createElement("span");
    for (const [name, value] of [["t-name", view.dataset.title], ["t-note", view.dataset.note]]) {
      const line = document.createElement("span");
      line.className = name;
      line.textContent = value;
      line.style.display = name === "t-name" ? "block" : "";
      text.append(line);
    }
    tab.append(thumb, text);

    if (video) {
      const play = document.createElement("button");
      play.type = "button";
      play.className = "play";
      play.setAttribute("aria-label", `Play: ${view.dataset.title}`);
      play.addEventListener("click", () => { video.play(); video.focus(); });
      video.after(play);
      video.controls = false; // one big button until the first play
      video.addEventListener("play", () => {
        play.hidden = true;
        video.controls = true;
        const loop = () => {
          if (!view.hidden) tab.style.setProperty("--p", video.duration ? video.currentTime / video.duration : 0);
          if (!video.paused) requestAnimationFrame(loop);
        };
        loop();
      });
    }
    return tab;
  });

  const select = (i, { play = false, focus = false } = {}) => {
    views.forEach((view, k) => {
      const on = k === i;
      view.hidden = !on;
      tabs[k].setAttribute("aria-selected", on);
      tabs[k].tabIndex = on ? 0 : -1;
      const video = view.querySelector("video");
      if (!on) video?.pause();
      if (!on || !video) tabs[k].style.setProperty("--p", on ? 1 : 0);
      if (on && play) video?.play().catch(() => {});
    });
    if (focus) tabs[i].focus();
    // On small screens the list scrolls sideways: keep the chosen entry in sight without moving the page.
    if (list.scrollWidth > list.clientWidth)
      list.scrollTo({ left: tabs[i].offsetLeft - (list.clientWidth - tabs[i].offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
  };
  tabs.forEach((tab, i) => tab.addEventListener("click", () => {
    select(i, { play: true });
    history.replaceState(null, "", `#${views[i].id}`); // the address now leads straight to this view
  }));
  list.addEventListener("keydown", (e) => {
    const at = tabs.indexOf(document.activeElement);
    const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault();
    select((to + tabs.length) % tabs.length, { focus: true });
  });
  views.forEach((view, i) => openView.set(view.id, () => select(i)));

  list.append(...tabs);
  viewer.append(list, stage);
  viewer.classList.add("ready");
  select(0);
});

// A link such as #ecu-drive opens that view.
const follow = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!openView.has(id)) return;
  openView.get(id)();
  document.getElementById(id).closest(".viewer").scrollIntoView();
};
addEventListener("hashchange", follow);
follow();

// Only one project video plays at a time.
document.addEventListener("play", (e) => {
  if (e.target.id === "reel") return;
  document.querySelectorAll(".view video").forEach((v) => { if (v !== e.target) v.pause(); });
}, true);

// Pictures open large.
(() => {
  const dialog = document.getElementById("zoom");
  const large = dialog.querySelector("img");
  document.querySelectorAll("a.zoom").forEach((a) => a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    large.src = a.href;
    large.alt = a.querySelector("img").alt;
    dialog.showModal();
  }));
  dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target === large) dialog.close(); });
})();

// Drive replay: the ECU's own output, one row per second, from assets/data/urban38.json.
(() => {
  const root = document.getElementById("drive");
  const canvas = root.querySelector("canvas");
  const button = root.querySelector("button");
  const slider = root.querySelector("input");
  const status = root.querySelector(".status");
  status.textContent = "Loading the drive…";
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const SPEED = 60; // seconds of driving per second of replay
  const AFTER = 45; // how long the result of a signal loss stays on screen, in seconds of driving
  let data = null, t = 0, playing = false, last = 0, untouched = true;

  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const row = (i) => [data.rows[3 * i] / 10, data.rows[3 * i + 1] / 10, data.rows[3 * i + 2] / 10];

  const draw = () => {
    if (!data || !canvas.clientWidth) return;
    const w = canvas.clientWidth, h = canvas.clientHeight, d = devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const g = canvas.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    const { x0, x1, y0, y1 } = data.box;
    const k = Math.min((w - 48) / (x1 - x0), (h - 48) / (y1 - y0));
    const X = (x) => w / 2 + (x - (x0 + x1) / 2) * k;
    const Y = (y) => h / 2 - (y - (y0 + y1) / 2) * k;
    const path = (from, to, color, width) => {
      g.beginPath();
      for (let i = from; i <= to; i++) { const [x, y] = row(i); g.lineTo(X(x), Y(y)); }
      Object.assign(g, { strokeStyle: color, lineWidth: width, lineJoin: "round", lineCap: "round" });
      g.stroke();
    };
    const now = Math.min(data.last, Math.floor(t));
    path(0, data.last, css("--line"), 2);
    path(0, now, css("--ref"), 2.5);
    for (const [from, to] of data.gaps) if (now > from) path(from, Math.min(to, now), css("--mine"), 4);

    const [x, y, bound] = row(now);
    g.beginPath(); g.arc(X(x), Y(y), Math.max(bound * k, 0.1), 0, 7);
    Object.assign(g, { fillStyle: css("--mine"), strokeStyle: css("--mine"), lineWidth: 1.5 });
    g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.stroke();
    g.beginPath(); g.arc(X(x), Y(y), 6, 0, 7);
    Object.assign(g, { fillStyle: css("--ink"), strokeStyle: css("--paper"), lineWidth: 2 });
    g.fill(); g.stroke();

    // scale bar
    Object.assign(g, { strokeStyle: css("--ink-2"), fillStyle: css("--ink-2"), lineWidth: 2, font: `13px ${getComputedStyle(root).fontFamily}`, textAlign: "right" });
    g.beginPath(); g.moveTo(w - 1 - 200 * k, h - 2); g.lineTo(w - 1, h - 2); g.stroke();
    g.fillText("200 m", w - 1, h - 9);

    const gap = data.gaps.find(([from, to]) => now > from && now < to);
    const done = data.gaps.findLast(([, to]) => now >= to && now - to < AFTER);
    status.textContent = untouched ? "The whole 35-minute drive. Press Play to follow the car." : `${clock(now)}  ` + (gap
      ? `No signal for ${clock(now - gap[0])}. The ECU says it is within ${bound.toFixed(1)} m.`
      : done
        ? `Signal back after ${done[2].toLocaleString("en")} m: ${done[3].toFixed(2)} m off, ${done[3] > done[4] ? "outside" : "inside"} the declared ${done[4].toFixed(2)} m.`
        : `Satellite signal. The ECU says it is within ${bound.toFixed(1)} m.`);
    slider.value = now;
    slider.setAttribute("aria-valuetext", `${clock(now)} of ${clock(data.last)}`);
  };
  const set = (on) => { playing = on; button.textContent = on ? "Pause" : "Play"; };
  const tick = (ms) => {
    if (!playing) return;
    if (!canvas.clientWidth) return set(false); // another view was opened
    t = Math.min(data.last, t + Math.min(0.1, (ms - last) / 1000) * SPEED);
    last = ms;
    if (t >= data.last) set(false);
    draw();
    requestAnimationFrame(tick);
  };
  button.addEventListener("click", () => {
    if (!data) return;
    if (playing) return set(false);
    if (t >= data.last) t = 0;
    untouched = false;
    set(true);
    last = performance.now();
    requestAnimationFrame(tick);
  });
  slider.addEventListener("input", () => { untouched = false; set(false); t = Number(slider.value); draw(); });
  new ResizeObserver(draw).observe(canvas);

  new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
      const got = await (await fetch("assets/data/urban38.json")).json();
      const xs = got.rows.filter((_, i) => i % 3 === 0), ys = got.rows.filter((_, i) => i % 3 === 1);
      data = { ...got, last: got.rows.length / 3 - 1, box: { x0: Math.min(...xs) / 10, x1: Math.max(...xs) / 10, y0: Math.min(...ys) / 10, y1: Math.max(...ys) / 10 } };
      slider.max = t = data.last;
      draw();
    } catch {
      status.textContent = "The drive could not be loaded. Reload the page to try again.";
    }
  }, { rootMargin: "600px" }).observe(root);
})();

// GNSS outages: [drive, distance without signal (m), duration (s), error (m), error bound the ECU declared (m)]
// Source: docs/generated/eval_urban{38,32,18}.md in the ECU repository.
const OUTAGES = [
  ["urban38", 1605, 327, 5.58, 31.62], ["urban38", 219, 92, 1.25, 1.15], ["urban38", 443, 65, 1.85, 6.62],
  ["urban38", 227, 29, 0.42, 1.19], ["urban38", 1390, 194, 2.47, 6.67], ["urban38", 198, 17, 0.2, 0.8],
  ["urban38", 1475, 191, 3.36, 21.2], ["urban38", 481, 102, 0.52, 3.19], ["urban38", 721, 116, 0.29, 5.5],
  ["urban38", 136, 23, 0.15, 0.82], ["urban38", 649, 206, 2.26, 6.38],
  ["urban32", 210, 16, 0.21, 0.73], ["urban32", 63, 12, 0.05, 0.24], ["urban32", 58, 5, 0.05, 0.24],
  ["urban32", 272, 20, 0.14, 1.15], ["urban32", 132, 13, 0.15, 0.55], ["urban32", 265, 27, 1.17, 2.21],
  ["urban32", 164, 15, 0.22, 0.73], ["urban32", 31, 78, 0.05, 0.13], ["urban32", 120, 19, 0.23, 0.46],
  ["urban32", 42, 15, 0.02, 0.21], ["urban32", 535, 88, 2.4, 3.05], ["urban32", 342, 31, 0.66, 1.71],
  ["urban18", 113, 5, 0.43, 0.39], ["urban18", 2290, 92, 4.53, 30.65],
];

(() => {
  const root = document.getElementById("outages");
  const canvas = root.querySelector(".canvas");
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  };
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.hidden = true;

  const draw = () => {
    const W = Math.max(300, canvas.clientWidth);
    const H = W < 520 ? 280 : Math.max(280, Math.min(360, W * 0.44));
    const m = { l: 44, r: 16, t: 14, b: 44 };
    const x = (v) => m.l + (v / 2500) * (W - m.l - m.r);
    const y = (v) => H - m.b - (v / 6) * (H - m.t - m.b);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": "Scatter plot of 25 outages. The same numbers are in the table below." });
    for (const v of [0, 2, 4, 6]) {
      svg.append(el("line", { class: "grid", x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
      svg.append(el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, v === 6 ? "6 m" : v));
    }
    for (const v of W < 520 ? [0, 1000, 2000] : [0, 500, 1000, 1500, 2000, 2500])
      svg.append(el("text", { x: x(v), y: H - m.b + 20, "text-anchor": "middle" }, v.toLocaleString("en")));
    svg.append(el("text", { x: W - m.r, y: H - 4, "text-anchor": "end" }, "metres driven without signal"));

    for (const [drive, dist, secs, err, bound] of OUTAGES) {
      const out = err > bound;
      const g = el("g", { tabindex: 0, role: "img", "aria-label": `${err} m error after ${dist} m and ${secs} s, declared bound ${bound} m` });
      const cx = x(dist), cy = y(err);
      g.append(el("circle", { class: "hit", cx, cy, r: 13 }));
      g.append(out
        ? el("rect", { class: "mark out", x: cx - 5.5, y: cy - 5.5, width: 11, height: 11, transform: `rotate(45 ${cx} ${cy})` })
        : el("circle", { class: "mark", cx, cy, r: 6 }));
      const show = () => {
        const head = document.createElement("strong");
        head.textContent = `${err} m error`;
        tip.replaceChildren(head, `after ${dist.toLocaleString("en")} m and ${secs} s. Declared bound: ${bound} m. Drive: ${drive}`);
        tip.hidden = false;
        const s = canvas.clientWidth / W;
        tip.style.left = `${Math.max(0, Math.min(cx * s + 14, canvas.clientWidth - tip.offsetWidth))}px`;
        tip.style.top = `${Math.max(0, cy * s - tip.offsetHeight - 12)}px`;
      };
      const hide = () => { tip.hidden = true; };
      g.addEventListener("pointerenter", show);
      g.addEventListener("pointerleave", hide);
      g.addEventListener("focus", show);
      g.addEventListener("blur", hide);
      svg.append(g);
    }
    svg.append(el("text", { class: "callout", x: x(1605) - 13, y: y(5.58) + 4, "text-anchor": "end" }, "5.6 m after 1.6 km"));
    svg.append(el("text", { class: "callout", x: x(2290) - 13, y: y(4.53) + 4, "text-anchor": "end" }, "4.5 m after 2.3 km"));
    canvas.replaceChildren(svg, tip);
  };

  const table = document.createElement("table");
  table.className = "data";
  const row = (cells, tag) => {
    const tr = document.createElement("tr");
    for (const c of cells) { const n = document.createElement(tag); n.textContent = c; tr.append(n); }
    return tr;
  };
  table.createTHead().append(row(["Drive", "Distance (m)", "Time (s)", "Error (m)", "Bound (m)", "Within bound"], "th"));
  const body = table.createTBody();
  for (const [d, dist, secs, err, bound] of OUTAGES)
    body.append(row([d, dist.toLocaleString("en"), secs, err.toFixed(2), bound.toFixed(2), err <= bound ? "yes" : "no"], "td"));
  document.getElementById("outage-table").append(table);

  let width = 0;
  new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientWidth !== width) { width = canvas.clientWidth; draw(); } }).observe(canvas);
})();
