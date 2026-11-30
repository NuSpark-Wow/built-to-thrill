/* The Science Park — ride physics engine (Nov 2026)
   Ten rides, each a small, honest physics model. The numbers on screen (speed, height, G-force)
   come from real formulas run right here in the browser, not from AI, so they are free and always
   add up. The models are simplified (no wind, simple friction), and the page says so.
   Units: feet, seconds, mph. G = how heavy you feel (1 G = normal sitting still). */
(function () {
  "use strict";
  var g = 32.174, MPH = 0.681818, D2R = Math.PI / 180;
  var W = 800, H = 500;

  /* ---------- small drawing helpers ---------- */
  function sky(c, top, bot) {
    var gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top || "#5aa9e6"); gr.addColorStop(1, bot || "#cfe9ff");
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,.85)";
    [[250, 62, 1], [470, 44, .8], [560, 112, .65]].forEach(function (k) { cloud(c, k[0], k[1], k[2]); });
  }
  function cloud(c, x, y, s) { c.beginPath(); c.arc(x, y, 18 * s, 0, 7); c.arc(x + 20 * s, y - 8 * s, 22 * s, 0, 7); c.arc(x + 44 * s, y, 18 * s, 0, 7); c.fill(); }
  function ground(c, y) {
    var gr = c.createLinearGradient(0, y, 0, H); gr.addColorStop(0, "#6cc070"); gr.addColorStop(1, "#3f8f4a");
    c.fillStyle = gr; c.fillRect(0, y, W, H - y);
    c.fillStyle = "rgba(0,0,0,.08)"; for (var i = 0; i < W; i += 26) c.fillRect(i, y, 13, 3);
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function arrow(c, x, y, ang, len, col, label) {
    if (len < 3) return;
    var ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
    c.beginPath(); c.moveTo(ex + Math.cos(ang) * 9, ey + Math.sin(ang) * 9);
    c.lineTo(ex + Math.cos(ang + 2.4) * 9, ey + Math.sin(ang + 2.4) * 9);
    c.lineTo(ex + Math.cos(ang - 2.4) * 9, ey + Math.sin(ang - 2.4) * 9); c.closePath(); c.fill();
    if (label) { c.font = "700 12px Inter, sans-serif"; c.lineWidth = 3; c.strokeStyle = "rgba(0,0,0,.55)"; c.strokeText(label, ex + 8, ey + 4); c.fillText(label, ex + 8, ey + 4); }
  }
  // gravity (always down) and the push from your seat (how heavy you feel)
  function forces(c, x, y, G, upAng) {
    arrow(c, x, y, Math.PI / 2, 26, "#ffd43b", "gravity");
    var len = Math.max(-80, Math.min(80, 26 * G));
    if (Math.abs(len) > 3) arrow(c, x, y, len > 0 ? upAng : upAng + Math.PI, Math.abs(len), "#69db7c", "seat push " + G.toFixed(1) + " G");
  }
  function person(c, x, y, s, col) {
    c.fillStyle = col || "#ff8787"; c.beginPath(); c.arc(x, y - 7 * s, 4.5 * s, 0, 7); c.fill();
    c.fillRect(x - 3 * s, y - 3 * s, 6 * s, 8 * s);
  }

  /* ---------- the dashboard drawn on top of every ride ---------- */
  function hud(c, s) {
    c.save();
    rr(c, 12, 12, 196, s.height != null ? 74 : 52, 12); c.fillStyle = "rgba(15,23,42,.78)"; c.fill();
    c.fillStyle = "#94a3b8"; c.font = "700 11px Inter, sans-serif"; c.fillText("SPEED", 26, 32);
    c.fillStyle = "#fff"; c.font = "800 22px Inter, sans-serif"; c.fillText(Math.round(Math.abs(s.v || 0) * MPH) + " mph", 26, 56);
    if (s.height != null) { c.fillStyle = "#94a3b8"; c.font = "700 11px Inter, sans-serif"; c.fillText("HEIGHT", 130, 32); c.fillStyle = "#fff"; c.font = "800 16px Inter, sans-serif"; c.fillText(Math.max(0, Math.round(s.height)) + " ft", 130, 54); }
    if (s.height != null && s.extra) { c.fillStyle = "#cbd5e1"; c.font = "600 11px Inter, sans-serif"; c.fillText(s.extra, 26, 76); }
    // G-meter
    var cx = 720, cy = 66, R = 46, Gv = s.G == null ? 1 : s.G, a0 = Math.PI, span = Math.PI;
    rr(c, 652, 12, 136, 98, 12); c.fillStyle = "rgba(15,23,42,.78)"; c.fill();
    var zones = [[-1, 0.4, "#74c0fc"], [0.4, 3.5, "#51cf66"], [3.5, 4.5, "#fcc419"], [4.5, 6, "#ff6b6b"]];
    zones.forEach(function (z) {
      c.strokeStyle = z[2]; c.lineWidth = 8; c.beginPath();
      c.arc(cx, cy + 10, R - 8, a0 + span * (z[0] + 1) / 7, a0 + span * (z[1] + 1) / 7); c.stroke();
    });
    var gv = Math.max(-1, Math.min(6, Gv)), na = a0 + span * (gv + 1) / 7;
    c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy + 10); c.lineTo(cx + Math.cos(na) * (R - 18), cy + 10 + Math.sin(na) * (R - 18)); c.stroke();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(cx, cy + 10, 4, 0, 7); c.fill();
    c.font = "800 17px Inter, sans-serif"; c.textAlign = "center"; c.fillText(Gv.toFixed(1) + " G", cx, cy + 36);
    c.font = "700 10px Inter, sans-serif"; c.fillStyle = "#94a3b8"; c.fillText("MAX " + (s.maxG || 1).toFixed(1) + " G", cx, 30);
    c.textAlign = "left";
    // what's happening right now
    if (s.say) {
      c.font = "800 17px Inter, sans-serif"; var tw = c.measureText(s.say).width + 34;
      rr(c, (W - tw) / 2, H - 52, tw, 36, 18); c.fillStyle = "rgba(15,23,42,.82)"; c.fill();
      c.fillStyle = "#ffe066"; c.textAlign = "center"; c.fillText(s.say, W / 2, H - 28); c.textAlign = "left";
    }
    if (s.fast) { c.font = "700 11px Inter, sans-serif"; c.fillStyle = "rgba(15,23,42,.7)"; c.fillText(s.fast, 14, H - 12); }
    c.restore();
  }
  // a plain-language label for how a G-force feels
  function feel(G) {
    if (G < -0.2) return "Pulled out of your seat (the lap bar holds you)";
    if (G < 0.3) return "Weightless! Floating out of your seat";
    if (G < 0.8) return "Feeling light, that's airtime";
    if (G < 1.4) return "";
    if (G < 3.2) return "Pressed into your seat";
    if (G < 4.6) return "Heavy! " + G.toFixed(1) + "x your weight";
    return "Crushing " + G.toFixed(1) + " G, too much!";
  }

  /* ---------- track rides: coaster, launch coaster, log flume, water slide ---------- */
  // A turtle walks the track: straight pieces and curves, one foot at a time.
  function turtle(segs) {
    var x = 0, y = 0, th = 0, pts = [{ x: 0, y: 0, th: 0, k: 0, mode: segs[0].mode }];
    segs.forEach(function (sg) {
      if (sg.len) { var n = Math.max(1, Math.round(sg.len)); for (var i = 0; i < n; i++) { x += Math.cos(th) * sg.len / n; y += Math.sin(th) * sg.len / n; pts.push({ x: x, y: y, th: th, k: 0, mode: sg.mode }); } }
      else if (sg.turn) { var L = Math.abs(sg.turn) * sg.r, m = Math.max(2, Math.round(L)), dth = sg.turn / m; for (var j = 0; j < m; j++) { th += dth; x += Math.cos(th) * L / m; y += Math.sin(th) * L / m; pts.push({ x: x, y: y, th: th, k: (sg.turn > 0 ? 1 : -1) / sg.r, mode: sg.mode }); } }
      else if (sg.loop) {   // a teardrop loop: tight at the top, gentle at the bottom (like real coasters)
        var kB = 1 / sg.rB, kT = 1 / sg.rT, steps = 720;
        for (var q = 0; q < steps; q++) { var ph = (q + 0.5) / steps * 2 * Math.PI, kk = kB + (kT - kB) * (1 - Math.cos(ph)) / 2, ds = (2 * Math.PI / steps) / kk; th += 2 * Math.PI / steps; x += Math.cos(th) * ds; y += Math.sin(th) * ds; pts.push({ x: x, y: y, th: th, k: kk, mode: sg.mode }); }
      }
    });
    var s = 0; pts[0].s = 0;
    for (var i2 = 1; i2 < pts.length; i2++) { s += Math.hypot(pts[i2].x - pts[i2 - 1].x, pts[i2].y - pts[i2 - 1].y); pts[i2].s = s; }
    return pts;
  }
  function loopSeg(height, mode) {   // scale a teardrop so its top sits at the chosen height
    var raw = turtle([{ loop: 1, rB: 4.0, rT: 0.45, mode: mode }]), top = 0;
    raw.forEach(function (p) { if (p.y > top) top = p.y; });
    var k = height / top; return { loop: 1, rB: 4.0 * k, rT: 0.45 * k, mode: mode };
  }
  function at(pts, s) {   // where the train is at distance s along the track
    if (s <= 0) return pts[0]; var last = pts[pts.length - 1]; if (s >= last.s) return last;
    var lo = 0, hi = pts.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (pts[m].s < s) lo = m; else hi = m; }
    var a = pts[lo], b = pts[hi], f = (s - a.s) / ((b.s - a.s) || 1);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, th: a.th + (b.th - a.th) * f, k: f < .5 ? a.k : b.k, mode: f < .5 ? a.mode : b.mode };
  }
  // one step of track physics; returns false when the ride is over
  function trackStep(st, dt) {
    var T = st.T, p = at(T.pts, st.s), end = T.pts[T.pts.length - 1].s, a = 0;
    st.mode = p.mode;
    if (p.mode === "lift") { st.v = T.liftV; st.fast = T.liftFast ? "⏩ Lift sped up so you don't wait" : ""; }
    else {
      st.fast = "";
      if (p.mode === "launch" && st.v < T.launchV) a = T.launchA;
      else if (p.mode === "brake") { a = st.v > T.brakeV ? -T.brakeA : (st.v < T.brakeV - 1 ? T.brakeA * 0.3 : 0); }
      else {
        var sign = st.v >= 0 ? 1 : -1;
        a = -g * Math.sin(p.th) - sign * (T.mu * g * Math.abs(Math.cos(p.th)) + T.air * st.v * st.v);
        if (p.mode === "water") a -= sign * T.waterDrag * st.v * st.v;
        if (p.mode === "current" && st.v < T.currentV) a += 6;
      }
      st.v += a * dt;
    }
    st.s += st.v * dt;
    if (st.s < 0) { st.s = 0; st.v = 0; }
    // anti-rollback: the lift's ratchet catches a train that rolls back onto it
    var p2 = at(T.pts, st.s);
    if (st.v < 0 && p2.mode === "lift") { st.v = 0; st.rolledBack = true; }
    if ((p2.mode === "water" || p2.mode === "current") && st.v < 0) st.v = 0;   // water never pushes you backward
    if (st.v < -0.5 && p2.mode === "free" && !st.rolledBack) { st.rolledBack = true; st.rollT = st.t; }
    if (st.rolledBack && st.t - st.rollT > 7) { st.stalled = true; return false; }   // it rolled back: show that, then end
    st.height = p2.y; st.th = p2.th;
    st.G = (st.v * st.v * p2.k) / g + Math.cos(p2.th);
    if (p.mode === "launch" && st.v < T.launchV) st.G = Math.hypot(1, T.launchA / g);   // launch pushes you back in your seat
    if (p.mode === "water" && Math.abs(st.v) > 3) st.G = Math.hypot(Math.cos(p2.th), T.waterDrag * st.v * st.v / g);
    if (p.mode === "brake" && st.v > T.brakeV) st.G = Math.hypot(1, T.brakeA / g);
    if (p.mode !== "lift" && p.mode !== "launch") { st.maxG = Math.max(st.maxG, st.G); st.minG = Math.min(st.minG, st.G); }
    st.topV = Math.max(st.topV, Math.abs(st.v));
    if (p2.mode === "free") {
      if (Math.abs(st.v) < 0.6) st.still = (st.still || 0) + dt; else st.still = 0;
      if (st.still > 1.5) { st.stalled = true; return false; }
    }
    st.t += dt;
    if (st.s >= end - 0.5 || st.t > 240) return false;
    return true;
  }
  function trackAnalyze(T) {
    var st = { s: 0, v: T.startV || 0, t: 0, maxG: 1, minG: 1, topV: 0, T: T, G: 1 }, n = 0;
    while (trackStep(st, 0.01) && n++ < 30000) {}
    return st;
  }
  function trackDraw(c, st, look) {
    var T = st.T, pts = T.pts, fit = T.fit;
    var X = function (x) { return fit.ox + x * fit.k; }, Y = function (y) { return fit.oy - y * fit.k; };
    sky(c, look.sky1, look.sky2); ground(c, fit.oy + 6);
    if (look.water) { c.fillStyle = "#4dabf7"; var wp = T.poolX; c.fillRect(X(wp[0]), fit.oy - 2, (wp[1] - wp[0]) * fit.k, 14); }
    // support columns
    c.strokeStyle = look.support || "#adb5bd"; c.lineWidth = 2;
    for (var i = 0; i < pts.length; i += 24) { var p = pts[i]; if (p.y > 6) { c.beginPath(); c.moveTo(X(p.x), Y(p.y) + 3); c.lineTo(X(p.x), fit.oy + 6); c.stroke(); } }
    // the track (two rails, colored by section)
    var col = { lift: "#495057", launch: "#7048e8", brake: "#f08c00", free: look.rail || "#e03131", water: "#1c7ed6", current: "#1c7ed6", station: "#495057" };
    for (var r = 0; r < 2; r++) {
      c.lineWidth = r ? 2 : 6; c.lineCap = "round";
      for (var j = 1; j < pts.length; j++) {
        var a = pts[j - 1], b = pts[j];
        c.strokeStyle = r ? "rgba(255,255,255,.55)" : (col[b.mode] || "#e03131");
        c.beginPath(); c.moveTo(X(a.x), Y(a.y)); c.lineTo(X(b.x), Y(b.y)); c.stroke();
      }
    }
    // name the parts of the ride right on the picture
    (T.labels || (T.labels = autoLabels(pts))).forEach(function (L) { var q = at(pts, L[0]); tag(c, L[1], X(q.x), Y(q.y) - (L[2] || 22)); });
    // the train (or boat, or rider)
    var cars = look.cars || 3, gap = look.gap || 14;
    for (var k = 0; k < cars; k++) {
      var q2 = at(pts, st.s - k * gap), cx = X(q2.x), cy = Y(q2.y);
      c.save(); c.translate(cx, cy); c.rotate(-q2.th);
      look.car(c, k);
      c.restore();
    }
    var me = at(pts, st.s), nx = -Math.sin(me.th), ny = Math.cos(me.th);
    forces(c, X(me.x) + nx * 18, Y(me.y) - ny * 18, st.G, Math.atan2(-ny, nx));
  }
  function tag(c, text, x, y) {
    c.save(); c.font = "800 12px Inter, sans-serif";
    var w = c.measureText(text).width + 14; x = Math.max(4, Math.min(W - w - 4, x - w / 2));
    rr(c, x, y - 15, w, 20, 10); c.fillStyle = "rgba(255,255,255,.88)"; c.fill();
    c.strokeStyle = "rgba(15,23,42,.25)"; c.lineWidth = 1; c.stroke();
    c.fillStyle = "#0f172a"; c.fillText(text, x + 7, y - 1); c.restore();
  }
  function autoLabels(pts) {
    var out = [], runs = [], cur = null;
    pts.forEach(function (p) { if (!cur || cur.mode !== p.mode) { cur = { mode: p.mode, a: p.s, b: p.s, maxY: p.y, maxS: p.s }; runs.push(cur); } cur.b = p.s; if (p.y > cur.maxY) { cur.maxY = p.y; cur.maxS = p.s; } });
    var name = { lift: "Lift hill (chain)", launch: "Launch track (motors)", brake: "Brake run (magnets)", water: "Splash pool" };
    var lift = runs.filter(function (r) { return r.mode === "lift"; }).sort(function (u, v) { return (v.b - v.a) - (u.b - u.a); })[0];
    if (lift && lift.b - lift.a > 60) out.push([(lift.a + lift.b) / 2, lift.maxY > 25 ? name.lift : "Station"]);
    runs.forEach(function (r) { if (r.mode !== "lift" && name[r.mode] && r.b - r.a > 30) out.push([(r.a + r.b) / 2, name[r.mode]]); });
    // the loop: a stretch where the track turns all the way over
    for (var i = 1; i < pts.length; i++) { if (pts[i].th > Math.PI * 0.95 && pts[i].th < Math.PI * 1.05 && pts[i].mode === "free") { out.push([pts[i].s, "Loop", 26]); break; } }
    // the first big drop
    var top = 0, topS = 0; pts.forEach(function (p) { if (p.y > top) { top = p.y; topS = p.s; } });
    for (var j = 0; j < pts.length; j++) { if (pts[j].s > topS && pts[j].th < -0.6 && pts[j].mode === "free") { out.push([pts[j].s + 10, "The drop", -26]); break; } }
    return out;
  }
  function fitTrack(pts, pad) {
    var x0 = 1e9, x1 = -1e9, y1 = 0;
    pts.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    var k = Math.min((W - 60) / (x1 - x0), (H - 130 - (pad || 0)) / Math.max(40, y1));
    return { k: k, ox: 30 - x0 * k + ((W - 60) - (x1 - x0) * k) / 2, oy: H - 60 };
  }
  function trainCar(color) {
    return function (c, k) {
      rr(c, -12, -12, 24, 10, 4); c.fillStyle = color; c.fill();
      c.fillStyle = "#222"; c.beginPath(); c.arc(-7, -1, 3, 0, 7); c.arc(7, -1, 3, 0, 7); c.fill();
      person(c, -2, -13, 0.9, k === 0 ? "#ffe066" : "#ffc9c9");
    };
  }
  function trackRide(cfg) {
    return {
      key: cfg.key, name: cfg.name, emoji: cfg.emoji, blurb: cfg.blurb, params: cfg.params, intro: cfg.intro,
      build: cfg.build,
      init: function (p) { var T = cfg.build(p); T.fit = fitTrack(T.pts, cfg.pad); return { T: T, s: 0, v: T.startV || 0, t: 0, G: 1, maxG: 1, minG: 1, topV: 0 }; },
      step: function (st, dt) {
        var mult = st.mode === "lift" ? (cfg.liftSpeedup || 3) : 1, ok = true;
        for (var i = 0; i < 4 && ok; i++) ok = trackStep(st, dt * mult / 4);
        st.say = cfg.say ? cfg.say(st) : feel(st.G);
        return ok;
      },
      draw: function (c, st) { trackDraw(c, st, cfg.look); hud(c, st); },
      analyze: function (p) { var T = cfg.build(p); return trackAnalyze(T); },
      verdict: cfg.verdict
    };
  }

  var RIDES = {};

  RIDES.coaster = trackRide({
    key: "coaster", name: "Roller Coaster", emoji: "🎢", blurb: "Gravity, G-forces and the loop",
    intro: "Set the lift hill, the curve at the bottom of the first drop, and the loop. Then test-ride your coaster.",
    params: [
      { id: "h", label: "Lift hill height", min: 80, max: 420, step: 10, def: 200, unit: "ft" },
      { id: "r", label: "Curve at the bottom of the drop", min: 40, max: 260, step: 10, def: 160, unit: "ft radius" },
      { id: "loop", label: "Loop height", min: 0, max: 170, step: 10, def: 130, unit: "ft", zero: "No loop" }
    ],
    build: function (p) {
      var H = p.h, R = Math.min(p.r, H * 1.6), crestR = Math.max(50, H * 0.25);
      // the chain pulls the train all the way over the top of the hill, then gravity takes over
      var dry = turtle([{ len: 40, mode: "lift" }, { turn: 30 * D2R, r: 40, mode: "lift" }, { turn: -30 * D2R, r: crestR, mode: "lift" }]);
      var arcRise = dry[dry.length - 1].y, liftLen = Math.max(10, (H - arcRise) / Math.sin(30 * D2R));
      var segs = [{ len: 40, mode: "lift" }, { turn: 30 * D2R, r: 40, mode: "lift" }, { len: liftLen, mode: "lift" }, { turn: -30 * D2R, r: crestR, mode: "lift" },
        // over the top, the curve opens up as you speed up (close to a parabola), so riders float, not fly out
        { turn: -15 * D2R, r: crestR * 0.6, mode: "free" }, { turn: -15 * D2R, r: crestR * 1.3, mode: "free" }, { turn: -15 * D2R, r: crestR * 2.4, mode: "free" }, { turn: -15 * D2R, r: crestR * 3.6, mode: "free" }];
      var t1 = turtle(segs), yTop = t1[t1.length - 1].y;
      R = Math.min(R, Math.max(20, (yTop - 4) * 2));   // the curve has to fit above the ground
      var dropLen = Math.max(1, (yTop - R * (1 - Math.cos(60 * D2R)) - 2) / Math.sin(60 * D2R));
      segs.push({ len: dropLen, mode: "free" }, { turn: 60 * D2R, r: R, mode: "free" }, { len: 70, mode: "free" });
      if (p.loop > 0) segs.push(loopSeg(p.loop, "free"), { len: 60, mode: "free" });
      segs.push({ len: 60, mode: "free" }, { len: 160, mode: "brake" }, { len: 30, mode: "lift" });
      var pts = turtle(segs);
      return { pts: pts, liftV: 13, liftFast: true, mu: 0.012, air: 0.00012, brakeV: 8, brakeA: 0.6 * g, startV: 13 };
    },
    look: { car: trainCar("#e03131"), cars: 3, gap: 13, labels: [] },
    say: function (st) {
      if (st.mode === "lift") return "Click-clack... the chain pulls you up the lift hill";
      if (st.mode === "brake") return "Magnetic brakes slow the train, no touching parts";
      if (st.rolledBack) return "Rolling back! Not enough energy to make it";
      return feel(st.G);
    },
    verdict: function (p, r) {
      var out = { stats: [["Top speed", Math.round(r.topV * MPH) + " mph"], ["Strongest push", r.maxG.toFixed(1) + " G"], ["Lightest moment", r.minG.toFixed(1) + " G"]] };
      if (r.stalled || r.rolledBack) return Object.assign(out, { level: "bad", title: "Didn't make it!", text: "The train ran out of energy and rolled back. A taller lift hill stores more energy, or try a smaller loop." });
      if (r.maxG > 5.5) return Object.assign(out, { level: "bad", title: "Too intense!", text: "Over 5.5 G can make riders gray out. Widen the curve at the bottom of the drop so the turn is gentler." });
      if (p.loop > 0 && r.minG < -0.3) return Object.assign(out, { level: "warn", title: "Hanging in the harness", text: "At the top of the loop riders would be pulled out of their seats. Real loops keep it just above zero." });
      if (r.maxG > 4.5) return Object.assign(out, { level: "warn", title: "Very intense", text: "Thrilling, but near the limit most designers use. A wider curve would make it smoother." });
      return Object.assign(out, { level: "good", title: "Smooth and thrilling!", text: r.minG < 0.4 ? "Great design, with real airtime where you float out of your seat." : "Great design. Riders get a strong push without going too far." });
    }
  });

  RIDES.launch = trackRide({
    key: "launch", name: "Launch Coaster", emoji: "🚀", blurb: "Zero to 100+ mph in seconds",
    intro: "Pick the launch speed and how tall the top-hat tower is. Can the train make it over the top?",
    params: [
      { id: "v", label: "Launch speed", min: 40, max: 130, step: 5, def: 110, unit: "mph" },
      { id: "h", label: "Top-hat tower height", min: 120, max: 460, step: 10, def: 320, unit: "ft" }
    ],
    build: function (p) {
      var V = p.v / MPH, L = 280, A = V * V / (2 * L), cr = 45, R = Math.min(p.h - cr - 10, Math.max(80, V * V / (3.2 * g)));
      var up = Math.max(10, p.h - 2 * R - cr);
      var segs = [{ len: 30, mode: "lift" }, { len: L, mode: "launch" }, { len: 30, mode: "free" }, { turn: 90 * D2R, r: R, mode: "free" },
        { len: up, mode: "free" }, { turn: -180 * D2R, r: cr, mode: "free" }, { len: up + R * 0, mode: "free" }, { turn: 90 * D2R, r: R, mode: "free" },
        { len: 200, mode: "free" }, { len: 220, mode: "brake" }, { len: 20, mode: "lift" }];
      // the top hat goes straight up and straight down, so draw the back half offset forward
      return { pts: turtle(segs), liftV: 5, mu: 0.012, air: 0.00012, launchV: V, launchA: A, brakeV: 8, brakeA: 0.65 * g, startV: 5 };
    },
    liftSpeedup: 1,
    look: { car: trainCar("#7048e8"), cars: 3, gap: 13, rail: "#7048e8" },
    say: function (st) {
      if (st.mode === "launch") return "LAUNCH! Linear motors push you back in your seat";
      if (st.mode === "brake") return "Magnetic brakes bring you home";
      if (st.v < 0) return "Rollback! Not enough speed to clear the top";
      return feel(st.G);
    },
    verdict: function (p, r) {
      var V = p.v / MPH, A = V * V / 560, need = Math.sqrt(2 * g * p.h) * MPH;
      var out = { stats: [["Launch push", (A / g).toFixed(1) + " G"], ["Top speed", Math.round(r.topV * MPH) + " mph"], ["Speed needed (no friction)", Math.round(need) + " mph"]] };
      if (r.rolledBack || r.stalled) return Object.assign(out, { level: "bad", title: "Rollback!", text: "The train couldn't clear the tower and rolled back down. It happens on real launch coasters too. Launch faster, or build a shorter tower." });
      if (r.maxG > 5.5) return Object.assign(out, { level: "bad", title: "Too intense!", text: "The curve into the tower pulls over 5.5 G at that speed." });
      if (r.maxG > 4.5) return Object.assign(out, { level: "warn", title: "Very intense", text: "It makes it over, but the pull-up into the tower is near the limit." });
      return Object.assign(out, { level: "good", title: "Clears the top!", text: "Smooth launch and a soaring trip over the top hat." });
    }
  });

  RIDES.flume = trackRide({
    key: "flume", name: "Log Flume", emoji: "🪵", blurb: "Pumps, a lift and the big splash",
    intro: "Set the drop height and how steep the chute is. How big is your splash?",
    params: [
      { id: "h", label: "Drop height", min: 15, max: 70, step: 5, def: 40, unit: "ft" },
      { id: "a", label: "Chute steepness", min: 20, max: 55, step: 5, def: 35, unit: "degrees" }
    ],
    build: function (p) {
      var A = p.a * D2R, R = 80;
      var base = [{ len: 50, mode: "current" }, { turn: 25 * D2R, r: 30, mode: "lift" }, { turn: -25 * D2R, r: 30, mode: "lift" }];
      var arcs = turtle(base), liftLen = Math.max(5, (p.h - arcs[arcs.length - 1].y) / Math.sin(25 * D2R));
      var segs = [base[0], base[1], { len: liftLen, mode: "lift" }, base[2], { len: 60, mode: "current" }, { turn: -p.a * D2R, r: 25, mode: "free" }];
      var t1 = turtle(segs), yTop = t1[t1.length - 1].y;
      var drop = Math.max(5, (yTop - R * (1 - Math.cos(A)) - 1) / Math.sin(A));
      segs.push({ len: drop, mode: "free" }, { turn: p.a * D2R, r: R, mode: "free" }, { len: 120, mode: "water" }, { len: 60, mode: "current" });
      var pts = turtle(segs), pool = pts.filter(function (q) { return q.mode === "water"; });
      return { pts: pts, liftV: 8, liftFast: true, mu: 0.02, air: 0.0002, waterDrag: 0.018, currentV: 8, startV: 8, poolX: [pool[0].x, pool[pool.length - 1].x] };
    },
    look: { car: function (c) { rr(c, -14, -10, 28, 10, 5); c.fillStyle = "#8d5a2b"; c.fill(); c.strokeStyle = "#5c3a1a"; c.lineWidth = 1.5; c.stroke(); person(c, -4, -11, 0.9, "#ffe066"); person(c, 5, -11, 0.9, "#ffc9c9"); }, cars: 1, water: true, rail: "#1c7ed6", sky1: "#4dabf7", sky2: "#d0ebff" },
    say: function (st) {
      if (st.mode === "lift") return "A conveyor belt carries your log up the hill";
      if (st.mode === "current") return st.t < 3 ? "Pumps push water so the log floats along" : "Floating along the flume";
      if (st.mode === "water") return Math.abs(st.v) > 20 ? "SPLASH! The water slows you down fast" : "Gliding through the splash pool";
      return feel(st.G) || "Down the chute!";
    },
    verdict: function (p, r) {
      var mph = r.topV * MPH, out = { stats: [["Speed at the splash", Math.round(mph) + " mph"], ["Splash push", r.maxG.toFixed(1) + " G"]] };
      if (r.maxG > 3) return Object.assign(out, { level: "bad", title: "Too harsh!", text: "Hitting the water that fast stops the log too suddenly. Make the drop smaller or the chute gentler." });
      if (mph > 36) return Object.assign(out, { level: "warn", title: "Soaked!", text: "A huge splash. Everyone in the log gets drenched." });
      if (mph < 15) return Object.assign(out, { level: "warn", title: "Just a sprinkle", text: "Barely a splash. Try a taller drop for more thrill." });
      return Object.assign(out, { level: "good", title: "Perfect splash!", text: "A big, fun splash with a gentle stop." });
    }
  });

  RIDES.slide = trackRide({
    key: "slide", name: "Water Slide", emoji: "🌊", blurb: "Friction, speed and splash zones",
    intro: "Set the tower height, the slope, and how much water flows. Too little water and you'll stop halfway!",
    params: [
      { id: "h", label: "Tower height", min: 15, max: 90, step: 5, def: 50, unit: "ft" },
      { id: "a", label: "Slide steepness", min: 10, max: 60, step: 5, def: 30, unit: "degrees" },
      { id: "w", label: "Water flow", min: 0, max: 10, step: 1, def: 7, unit: "", fmt: function (v) { return v <= 1 ? "Almost dry" : v <= 4 ? "A trickle" : v <= 7 ? "Good flow" : "Lots of water"; } }
    ],
    build: function (p) {
      var A = p.a * D2R, R = 50, mu = 0.35 - p.w * 0.033;   // more water = less friction
      var drop = Math.max(5, (p.h - R * (1 - Math.cos(A)) - 3) / Math.sin(A));
      var segs = [{ len: 20, mode: "lift" }, { turn: -p.a * D2R, r: 15, mode: "free" }, { len: drop, mode: "free" }, { turn: p.a * D2R, r: R, mode: "free" }, { len: 30, mode: "free" }, { len: 70, mode: "water" }];
      var pts = turtle(segs).map(function (q) { return { x: q.x, y: q.y + p.h - 0, th: q.th, k: q.k, mode: q.mode, s: q.s }; });
      var y0 = Math.min.apply(null, pts.map(function (q) { return q.y; }));
      pts.forEach(function (q) { q.y -= y0; });
      var pool = pts.filter(function (q) { return q.mode === "water"; });
      return { pts: pts, liftV: 3, mu: mu, air: 0.0004, waterDrag: 0.03, startV: 3, poolX: [pool[0].x, pool[pool.length - 1].x] };
    },
    liftSpeedup: 1,
    look: { car: function (c) { c.fillStyle = "#ffe066"; c.beginPath(); c.ellipse(0, -5, 10, 4, 0, 0, 7); c.fill(); c.fillStyle = "#ff8787"; c.beginPath(); c.arc(-11, -6, 4, 0, 7); c.fill(); }, cars: 1, water: true, rail: "#f76707", support: "#ced4da", sky1: "#339af0", sky2: "#e7f5ff" },
    say: function (st) { if (st.mode === "water") return "Splashdown!"; if (st.mode === "lift") return "Sit down, cross your arms, and go!"; return Math.abs(st.v) < 4 && st.t > 2 ? "Slowing down... is there enough water?" : (feel(st.G) || "Whoosh!"); },
    verdict: function (p, r) {
      var mph = r.topV * MPH, out = { stats: [["Top speed", Math.round(mph) + " mph"], ["Strongest push", r.maxG.toFixed(1) + " G"]] };
      if (r.stalled) return Object.assign(out, { level: "bad", title: "Stuck halfway!", text: "Too much friction: you'd stop on the slide. That's why slides need flowing water, which works like a slippery layer between you and the slide." });
      if (mph > 50) return Object.assign(out, { level: "bad", title: "Way too fast!", text: "Over 50 mph is extreme-slide territory. Lower the tower or the slope." });
      if (mph > 38) return Object.assign(out, { level: "warn", title: "Speed slide!", text: "Very fast. Great for thrill seekers, too much for a family slide." });
      return Object.assign(out, { level: "good", title: "Great slide!", text: "Fast, fun and a soft splashdown." });
    }
  });

  /* ---------- drop tower ---------- */
  RIDES.drop = {
    key: "drop", name: "Drop Tower", emoji: "🗼", blurb: "Free fall and magnetic brakes",
    intro: "Set the tower height and how long the magnetic brakes are. Longer brakes stop you more gently.",
    params: [
      { id: "h", label: "Tower height", min: 100, max: 420, step: 10, def: 230, unit: "ft" },
      { id: "b", label: "Brake zone length", min: 20, max: 160, step: 5, def: 80, unit: "ft" }
    ],
    calc: function (p) { var fall = Math.max(10, p.h - p.b - 10), v = Math.sqrt(2 * g * fall), a = v * v / (2 * p.b); return { fall: fall, v: v, a: a, G: 1 + a / g, tFree: Math.sqrt(2 * fall / g) }; },
    init: function (p) { return { p: p, y: 8, v: 0, phase: "lift", t: 0, hold: 0, G: 1, maxG: 1, minG: 1, topV: 0, c: this.calc(p) }; },
    step: function (st, dt) {
      var p = st.p, top = p.h - 8, bz = p.b + 10;
      st.fast = "";
      if (st.phase === "lift") { st.v = 0; st.y += 30 * dt; st.fast = "⏩ Lift sped up"; st.G = 1; st.say = "Rising slowly... enjoy the view"; if (st.y >= top) { st.y = top; st.phase = "hold"; } }
      else if (st.phase === "hold") { st.hold += dt; st.G = 1; st.say = "Hold on... the car is let go without warning!"; if (st.hold > 2.2) st.phase = "fall"; }
      else if (st.phase === "fall") { st.v -= g * dt; st.y += st.v * dt; st.G = 0; st.say = "FREE FALL! 0 G: you're weightless"; if (st.y <= bz) st.phase = "brake"; }
      else if (st.phase === "brake") { st.v += st.c.a * dt; st.y += st.v * dt; st.G = 1 + st.c.a / g; st.say = "Magnets slow you, with no touching parts"; if (st.v >= 0) { st.v = 0; st.phase = "done"; st.hold = 0; } }
      else { st.hold += dt; st.G = 1; st.say = "Safely down. Your legs might be wobbly!"; if (st.hold > 1.6) return false; }
      st.height = st.y; st.maxG = Math.max(st.maxG, st.G); st.minG = Math.min(st.minG, st.G); st.topV = Math.max(st.topV, Math.abs(st.v)); st.t += dt;
      st.extra = st.phase === "fall" ? "Falling for " + st.c.tFree.toFixed(1) + " s" : "";
      return true;
    },
    draw: function (c, st) {
      var p = st.p, k = (H - 150) / Math.max(200, p.h), gy = H - 60, X = W / 2 + 60;
      sky(c, "#4c6ef5", "#dbe4ff"); ground(c, gy);
      var topY = gy - p.h * k;
      c.fillStyle = "#adb5bd"; c.fillRect(X - 13, topY - 10, 26, gy - topY + 10);
      c.strokeStyle = "#868e96"; c.lineWidth = 1.5; for (var y = topY; y < gy; y += 14) { c.beginPath(); c.moveTo(X - 10, y); c.lineTo(X + 10, y + 14); c.stroke(); }
      c.fillStyle = "#e03131"; rr(c, X - 18, topY - 22, 36, 14, 4); c.fill();
      // the magnetic brake fins near the bottom
      var bTop = gy - (p.b + 10) * k, bBot = gy - 10 * k;
      c.fillStyle = st.phase === "brake" ? "#ffd43b" : "#495057";
      for (var f = 0; f < 6; f++) c.fillRect(X + 12 + (f % 2) * 4, bTop + f * (bBot - bTop) / 6, 6, (bBot - bTop) / 6 - 3);
      c.font = "700 12px Inter, sans-serif"; c.fillStyle = "#1e293b"; c.fillText("magnetic brakes", X + 30, (bTop + bBot) / 2);
      c.fillText(p.h + " ft", X + 24, topY - 4);
      // the ride car with riders, legs dangling
      var cy = gy - st.y * k;
      c.fillStyle = "#343a40"; rr(c, X - 34, cy - 10, 68, 12, 4); c.fill();
      for (var r = 0; r < 4; r++) { var rx = X - 26 + r * 17; person(c, rx, cy - 10, 1.4, r === 1 ? "#ffe066" : "#ffc9c9"); c.strokeStyle = "#495057"; c.lineWidth = 3; var sw = st.phase === "fall" ? Math.sin(st.t * 20 + r) * 3 : 0; c.beginPath(); c.moveTo(rx - 2, cy + 2); c.lineTo(rx - 3 + sw, cy + 14); c.moveTo(rx + 2, cy + 2); c.lineTo(rx + 3 - sw, cy + 14); c.stroke(); }
      forces(c, X - 90, cy, st.G, -Math.PI / 2);
      hud(c, st);
    },
    analyze: function (p) { var c = this.calc(p); return { maxG: c.G, minG: 0, topV: c.v, tFree: c.tFree }; },
    verdict: function (p, r) {
      var out = { stats: [["Free fall time", r.tFree.toFixed(1) + " s"], ["Speed at the brakes", Math.round(r.topV * MPH) + " mph"], ["Braking push", r.maxG.toFixed(1) + " G"]] };
      if (r.maxG > 4.5) return Object.assign(out, { level: "bad", title: "Brakes too harsh!", text: "Stopping that fast in so little space pushes over 4.5 G. Make the brake zone longer." });
      if (r.maxG > 3.5) return Object.assign(out, { level: "warn", title: "A hard stop", text: "Safe for a short moment, but it's a firm squeeze. A longer brake zone feels smoother." });
      return Object.assign(out, { level: "good", title: "Thrilling and smooth!", text: "Big free fall, gentle magnetic stop." });
    }
  };

  /* ---------- Ferris wheel ---------- */
  var FW_T = [10, 20, 30, 60, 120, 300, 600, 900, 1200, 1800];
  function fmtT(s) { return s < 60 ? s + " seconds" : (s / 60) + " min"; }
  RIDES.ferris = {
    key: "ferris", name: "Ferris Wheel", emoji: "🎡", blurb: "Circles, tension and slow motion",
    intro: "Set the wheel's size and how long one trip around takes. Spin it too fast and riders float at the top!",
    params: [
      { id: "d", label: "Wheel diameter", min: 50, max: 550, step: 10, def: 200, unit: "ft" },
      { id: "t", label: "Time for one trip around", min: 0, max: 9, step: 1, def: 6, unit: "", fmt: function (v) { return fmtT(FW_T[v]); } }
    ],
    calc: function (p) { var r = p.d / 2, w = 2 * Math.PI / FW_T[p.t], c = w * w * r / g; return { r: r, w: w, top: 1 - c, bot: 1 + c, v: w * r }; },
    init: function (p) { return { p: p, a: 0, t: 0, G: 1, maxG: 1, minG: 1, topV: 0, c: this.calc(p) }; },
    step: function (st, dt) {
      var spin = 2 * Math.PI / 12;   // the picture always goes around in about 12 seconds
      st.a += spin * dt; st.t += dt;
      var ph = st.a;   // 0 = bottom
      var cc = st.c.w * st.c.w * st.c.r / g;
      st.G = 1 + cc * Math.cos(ph);   // heavier at the bottom, lighter at the top
      st.v = st.c.v; st.height = st.c.r * (1 - Math.cos(ph)) + 8;
      st.maxG = Math.max(st.maxG, st.G); st.minG = Math.min(st.minG, st.G); st.topV = st.v;
      var real = FW_T[st.p.t];
      st.fast = real > 12 ? "⏩ Shown " + Math.round(real / 12) + "x faster than real life" : (real < 12 ? "⏪ Shown slower than real life" : "");
      st.say = Math.cos(ph) < -0.9 ? (st.G < 0.6 ? "At the top you'd float off your seat!" : "The top! Lighter for a moment") : Math.cos(ph) > 0.9 ? "Bottom: a tiny bit heavier" : "The gondola swings to stay level";
      return st.a < 2 * Math.PI + 0.3;
    },
    draw: function (c, st) {
      var p = st.p, gy = H - 60, R = Math.min(170, 60 + p.d * 0.22), cx = W / 2, cy = gy - R - 26;
      sky(c, "#f59f00", "#ffe8cc"); ground(c, gy);
      c.strokeStyle = "#495057"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx - R * 0.55, gy); c.lineTo(cx, cy); c.lineTo(cx + R * 0.55, gy); c.stroke();
      c.strokeStyle = "#e9ecef"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      var n = 12;
      for (var i = 0; i < n; i++) {
        var a = st.a + i * 2 * Math.PI / n, x = cx + Math.sin(a) * R, y = cy + Math.cos(a) * R;
        c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke();
        c.strokeStyle = "#868e96"; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 10); c.stroke();
        rr(c, x - 9, y + 10, 18, 14, 4); c.fillStyle = i === 0 ? "#e03131" : ["#4dabf7", "#ffd43b", "#69db7c"][i % 3]; c.fill();
        if (i === 0) person(c, x, y + 21, 0.8, "#ffe066");
      }
      c.fillStyle = "#343a40"; c.beginPath(); c.arc(cx, cy, 9, 0, 7); c.fill();
      c.font = "700 12px Inter, sans-serif"; c.fillStyle = "#1e293b"; c.fillText("Spokes pulled tight,", cx + R + 18, cy - 10); c.fillText("like a bicycle wheel", cx + R + 18, cy + 6);
      var mx = cx + Math.sin(st.a) * R, my = cy + Math.cos(st.a) * R + 17;
      forces(c, mx - 40, my, st.G, -Math.PI / 2);
      hud(c, st);
    },
    analyze: function (p) { var c = this.calc(p); return { maxG: c.bot, minG: c.top, topV: c.v }; },
    verdict: function (p, r) {
      var out = { stats: [["Rim speed", (r.topV * MPH).toFixed(r.topV * MPH < 10 ? 1 : 0) + " mph"], ["At the top", r.minG.toFixed(2) + " G"], ["At the bottom", r.maxG.toFixed(2) + " G"]] };
      if (r.minG < 0.5) return Object.assign(out, { level: "bad", title: "Way too fast!", text: "At the top, riders would be lifted out of their seats. Real wheels turn slowly, often 20 to 30 minutes for one trip." });
      if (r.minG < 0.85) return Object.assign(out, { level: "warn", title: "A floaty wheel", text: "Riders feel noticeably lighter at the top. Fun, but not a relaxing Ferris wheel." });
      if (r.topV * MPH > 1.5) return Object.assign(out, { level: "warn", title: "Hard to board", text: "Many big wheels keep turning while people get on. At this speed you'd have to stop the wheel for every gondola." });
      return Object.assign(out, { level: "good", title: "Smooth and scenic!", text: "Slow enough to step on while it turns, and riders barely feel the motion." });
    }
  };

  /* ---------- swing ride ---------- */
  RIDES.swing = {
    key: "swing", name: "Swing Ride", emoji: "🎪", blurb: "Why the seats fly outward",
    intro: "Set how fast it spins and how long the chains are. Watch the swings fly out.",
    params: [
      { id: "rpm", label: "Spin speed", min: 4, max: 18, step: 1, def: 10, unit: "turns per minute" },
      { id: "L", label: "Chain length", min: 10, max: 40, step: 2, def: 22, unit: "ft" }
    ],
    angle: function (w, L) { var R0 = 18, th = 0.5; for (var i = 0; i < 60; i++) th = Math.atan(w * w * (R0 + L * Math.sin(th)) / g); return th; },
    calc: function (p) { var w = p.rpm * 2 * Math.PI / 60, th = this.angle(w, p.L); return { th: th, G: 1 / Math.cos(th), v: w * (18 + p.L * Math.sin(th)) }; },
    init: function (p) { return { p: p, t: 0, a: 0, G: 1, maxG: 1, minG: 1, topV: 0, c: this.calc(p) }; },
    step: function (st, dt) {
      var p = st.p, ramp = Math.min(1, st.t / 4, Math.max(0, (16 - st.t) / 4)), w = ramp * p.rpm * 2 * Math.PI / 60;
      st.th = this.angle(w, p.L); st.a += w * dt; st.t += dt;
      st.G = 1 / Math.cos(st.th); st.v = w * (18 + p.L * Math.sin(st.th)); st.height = null;
      st.maxG = Math.max(st.maxG, st.G); st.minG = Math.min(st.minG, st.G); st.topV = Math.max(st.topV, st.v);
      st.say = st.t < 4 ? "Spinning up... the swings start to lean out" : st.t > 12 ? "Slowing down, the swings drop back" : "Flying out at " + Math.round(st.th / D2R) + "°, pushed into your seat";
      return st.t < 16.5;
    },
    draw: function (c, st) {
      var p = st.p, gy = H - 60, cx = W / 2, topY = 120, sc = 4.2, R0 = 18 * sc, L = p.L * sc;
      sky(c, "#be4bdb", "#f3d9fa"); ground(c, gy);
      c.fillStyle = "#adb5bd"; c.fillRect(cx - 9, topY, 18, gy - topY);
      var items = [];
      for (var i = 0; i < 10; i++) {
        var a = st.a + i * 2 * Math.PI / 10, rad = R0 + L * Math.sin(st.th || 0);
        items.push({ a: a, z: Math.sin(a), x0: cx + Math.cos(a) * R0, y0: topY + 20 + Math.sin(a) * 10, x1: cx + Math.cos(a) * rad, y1: topY + 20 + Math.sin(a) * 18 + L * Math.cos(st.th || 0), me: i === 0 });
      }
      items.sort(function (u, v) { return u.z - v.z; });
      var drawCanopy = function () { c.fillStyle = "#e64980"; c.beginPath(); c.ellipse(cx, topY + 18, R0 + 12, 18, 0, 0, 7); c.fill(); c.fillStyle = "#ffd43b"; c.beginPath(); c.moveTo(cx - R0 - 12, topY + 18); c.lineTo(cx, topY - 22); c.lineTo(cx + R0 + 12, topY + 18); c.closePath(); c.fill(); };
      var drew = false;
      items.forEach(function (it) {
        if (!drew && it.z > 0) { drawCanopy(); drew = true; }
        var s = 0.85 + it.z * 0.18;
        c.strokeStyle = "rgba(52,58,64,.8)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(it.x0, it.y0); c.lineTo(it.x1, it.y1); c.stroke();
        c.fillStyle = it.me ? "#e03131" : "#4dabf7"; rr(c, it.x1 - 7 * s, it.y1, 14 * s, 6 * s, 2); c.fill();
        person(c, it.x1, it.y1, s * 1.4, it.me ? "#ffe066" : "#ffc9c9");
        if (it.me) forces(c, it.x1, it.y1 - 4, st.G, -Math.PI / 2 + (Math.cos(it.a) > 0 ? -1 : 1) * (st.th || 0));
      });
      if (!drew) drawCanopy();
      hud(c, st);
    },
    analyze: function (p) { var c = this.calc(p); return { maxG: c.G, minG: 1, topV: c.v, th: c.th }; },
    verdict: function (p, r) {
      var out = { stats: [["Swing angle", Math.round(r.th / D2R) + "°"], ["Seat push", r.maxG.toFixed(1) + " G"], ["Your speed", Math.round(r.topV * MPH) + " mph"]] };
      if (r.th > 65 * D2R || r.maxG > 2.4) return Object.assign(out, { level: "bad", title: "Too extreme!", text: "The swings would fly almost sideways. Slow the spin down." });
      if (r.maxG > 1.7) return Object.assign(out, { level: "warn", title: "Big thrill", text: "Riders swing way out. Exciting, but it's a strong ride." });
      if (r.th < 20 * D2R) return Object.assign(out, { level: "warn", title: "A bit tame", text: "The swings barely lean out. Spin a little faster for that flying feeling." });
      return Object.assign(out, { level: "good", title: "Flying high!", text: "That classic flying-out feeling, safe and smooth." });
    }
  };

  /* ---------- bumper cars ---------- */
  RIDES.bumper = {
    key: "bumper", name: "Bumper Cars", emoji: "🚗", blurb: "Newton's laws, one crash at a time",
    intro: "Set the top speed and how thick the rubber bumper is. Thicker rubber squishes more and makes bumps gentler.",
    params: [
      { id: "v", label: "Car top speed", min: 2, max: 12, step: 1, def: 5, unit: "mph" },
      { id: "d", label: "Rubber bumper squish", min: 1, max: 12, step: 1, def: 6, unit: "inches" }
    ],
    calc: function (p) { var v = p.v / MPH, d = p.d / 12, a = v * v / (2 * d); return { v: v, G: a / g }; },
    init: function (p) { return { p: p, t: 0, x1: 110, x2: 450, v1: 0, v2: 0, G: 1, maxG: 0, minG: 0, topV: 0, c: this.calc(p), hit: 0, bumps: 0 }; },
    step: function (st, dt) {
      var V = st.c.v, ppf = 9;   // pixels per foot
      st.t += dt; st.G = 0;
      if (st.hit > 0) { st.hit -= dt; st.G = st.hit > 0.25 ? st.c.G : 0; }
      else { st.v1 = Math.min(V, st.v1 + 6 * dt); }
      st.x1 += st.v1 * ppf * dt; st.x2 += st.v2 * ppf * dt; st.v2 *= Math.pow(0.4, dt);
      if (st.x2 - st.x1 < 116 && st.hit <= 0 && st.v1 > st.v2) {
        var tmp = st.v1; st.v1 = st.v2 * 0.9; st.v2 = tmp * 0.9; st.hit = 0.6; st.bumps++;   // equal cars swap their speed
      }
      if (st.x2 > 700) { st.x2 = 700; st.v2 = -st.v2 * 0.5; }
      st.v = st.v1; st.maxG = Math.max(st.maxG, st.G); st.topV = Math.max(st.topV, st.v1); st.height = null;
      st.say = st.hit > 0.2 ? "BUMP! Your speed jumps to the other car" : (st.bumps ? "Your car stopped and theirs took off: momentum passed along!" : "Electricity flows from the ceiling, down the pole, to the motor");
      return st.t < 9;
    },
    draw: function (c, st) {
      c.fillStyle = "#212529"; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1; for (var x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (var y = 0; y < H; y += 30) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.fillStyle = "#c92a2a"; c.fillRect(0, 150, W, 8); c.fillRect(0, 380, W, 8);
      c.font = "700 12px Inter, sans-serif"; c.fillStyle = "#adb5bd"; c.fillText("Ceiling grid (seen from above): powered metal mesh", 20, 140);
      var car = function (x, col, me, squish) {
        var y = 270, s = squish;
        c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y);
        rr(c, x - 40, y - 26, 80, 52, 18); c.fillStyle = "#111"; c.fill();
        rr(c, x - 34 + (me ? 0 : s), y - 20, 68 - s, 40, 12); c.fillStyle = col; c.fill();
        c.fillStyle = "#ffe066"; c.beginPath(); c.arc(x - 4, y, 9, 0, 7); c.fill();
        c.strokeStyle = "#ced4da"; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 20, y - 60); c.stroke();
        if (Math.random() < 0.3) { c.fillStyle = "#74c0fc"; c.beginPath(); c.arc(x - 20 + (Math.random() - .5) * 8, y - 62, 3, 0, 7); c.fill(); }
        c.restore();
      };
      var sq = st.hit > 0 ? Math.min(14, st.p.d * 1.6) * (st.hit / 0.6) : 0;
      car(st.x1, "#e03131", true, sq); car(st.x2, "#1c7ed6", false, sq);
      if (st.hit > 0.3) { c.fillStyle = "#fff"; c.font = "900 30px Inter, sans-serif"; c.fillText("BUMP!", (st.x1 + st.x2) / 2 - 44, 200); }
      arrow(c, st.x1, 345, 0, Math.min(90, st.v1 * 8), "#ffd43b", "you " + Math.round(st.v1 * MPH) + " mph");
      arrow(c, st.x2, 365, st.v2 >= 0 ? 0 : Math.PI, Math.min(90, Math.abs(st.v2) * 8), "#74c0fc", "them " + Math.round(Math.abs(st.v2) * MPH) + " mph");
      hud(c, st);
    },
    analyze: function (p) { var c = this.calc(p); return { maxG: c.G, minG: 0, topV: c.v }; },
    verdict: function (p, r) {
      var out = { stats: [["Bump jolt", r.maxG.toFixed(1) + " G"], ["Car speed", p.v + " mph"]] };
      if (r.maxG > 4) return Object.assign(out, { level: "bad", title: "Ouch! Too hard", text: "Stopping that fast over so little rubber is a real jolt. Slow the cars or use a thicker bumper." });
      if (r.maxG > 2.5) return Object.assign(out, { level: "warn", title: "A hard bump", text: "It's a short jolt, but riders would feel it in their necks. A softer bumper helps." });
      if (p.v < 3) return Object.assign(out, { level: "warn", title: "Too slow to be fun", text: "Gentle, but the cars barely bump. A bit more speed adds the fun." });
      return Object.assign(out, { level: "good", title: "Bumping fun!", text: "Thick rubber spreads each crash over a few inches, so it's a jolt, not a jerk." });
    }
  };

  /* ---------- carousel ---------- */
  RIDES.carousel = {
    key: "carousel", name: "Carousel", emoji: "🎠", blurb: "Gears, cranks and circles",
    intro: "Set the spin speed and pick your horse: inside or outside. Outside horses travel much farther each turn.",
    params: [
      { id: "rpm", label: "Spin speed", min: 2, max: 10, step: 1, def: 5, unit: "turns per minute" },
      { id: "r", label: "Your horse's distance from the center", min: 8, max: 30, step: 1, def: 22, unit: "ft" }
    ],
    calc: function (p) { var w = p.rpm * 2 * Math.PI / 60; return { v: w * p.r, side: w * w * p.r / g, inner: w * 8 }; },
    init: function (p) { return { p: p, t: 0, a: 0, G: 1, maxG: 1, minG: 1, topV: 0, c: this.calc(p) }; },
    step: function (st, dt) {
      var ramp = Math.min(1, st.t / 3, Math.max(0, (15 - st.t) / 3)), w = ramp * st.p.rpm * 2 * Math.PI / 60;
      st.a += w * dt; st.t += dt; st.v = w * st.p.r; var side = w * w * st.p.r / g;
      st.G = Math.hypot(1, side); st.side = side; st.height = null;
      st.maxG = Math.max(st.maxG, st.G); st.topV = Math.max(st.topV, st.v);
      st.say = side > 0.3 ? "You'd slide right off your horse!" : "A crank overhead lifts each horse up and down";
      return st.t < 15.5;
    },
    draw: function (c, st) {
      var gy = H - 60, cx = W / 2, cy = 300, Rx = 300, Ry = 70;
      sky(c, "#2b8a3e", "#d3f9d8"); ground(c, gy);
      c.fillStyle = "#c92a2a"; c.beginPath(); c.moveTo(cx - Rx - 10, 140); c.lineTo(cx, 60); c.lineTo(cx + Rx + 10, 140); c.closePath(); c.fill();
      c.fillStyle = "#ffd43b"; c.fillRect(cx - Rx - 10, 140, 2 * Rx + 20, 14);
      c.fillStyle = "#ced4da"; c.beginPath(); c.ellipse(cx, cy + 40, Rx, Ry, 0, 0, 7); c.fill();
      c.fillStyle = "#adb5bd"; c.fillRect(cx - 10, 154, 20, cy + 40 - 154);
      var horses = [];
      for (var ring = 0; ring < 2; ring++) for (var i = 0; i < 8; i++) {
        var rr0 = ring ? 1 : 0.55, a = st.a + i * Math.PI / 4 + ring * 0.4;
        horses.push({ x: cx + Math.cos(a) * Rx * 0.9 * rr0, y: cy + 30 + Math.sin(a) * Ry * 0.9 * rr0, z: Math.sin(a), bob: Math.sin(st.a * 4 + i + ring) * 10, me: ring === 1 && i === 0, a: a });
      }
      horses.sort(function (u, v) { return u.z - v.z; });
      horses.forEach(function (h) {
        var s = 0.8 + h.z * 0.2, hy = h.y - 40 + h.bob;
        c.strokeStyle = "#ffd43b"; c.lineWidth = 2; c.beginPath(); c.moveTo(h.x, 154); c.lineTo(h.x, h.y); c.stroke();
        c.fillStyle = h.me ? "#e03131" : "#f8f9fa"; c.beginPath(); c.ellipse(h.x, hy, 16 * s, 8 * s, 0, 0, 7); c.fill();
        c.beginPath(); c.ellipse(h.x + (Math.cos(h.a) > 0 ? -14 : 14) * s, hy - 8 * s, 5 * s, 8 * s, 0, 0, 7); c.fill();
        if (h.me) { person(c, h.x, hy - 8, s, "#ffe066"); forces(c, h.x, hy - 14, st.G, -Math.PI / 2); }
      });
      c.font = "700 12px Inter, sans-serif"; c.fillStyle = "#1e293b"; c.fillText("Inside horse: " + (st.c.inner * MPH).toFixed(1) + " mph   ·   Your horse: " + (st.c.v * MPH).toFixed(1) + " mph", cx - 150, gy + 30);
      hud(c, st);
    },
    analyze: function (p) { var c = this.calc(p); return { maxG: Math.hypot(1, c.side), minG: 1, topV: c.v, side: c.side, inner: c.inner }; },
    verdict: function (p, r) {
      var out = { stats: [["Your speed", (r.topV * MPH).toFixed(1) + " mph"], ["Sideways pull", r.side.toFixed(2) + " G"], ["vs. an inside horse", (r.topV / r.inner).toFixed(1) + "x faster"]] };
      if (r.side > 0.35) return Object.assign(out, { level: "bad", title: "Hold on tight!", text: "The sideways pull is strong enough to slide you off your horse. Slow it down." });
      if (r.side > 0.2) return Object.assign(out, { level: "warn", title: "A wild carousel", text: "Fun, but riders feel pulled outward. Most carousels turn gently." });
      return Object.assign(out, { level: "good", title: "Classic carousel!", text: "Gentle and smooth. Notice how much faster the outside horses go." });
    }
  };

  /* ---------- funhouse ---------- */
  RIDES.funhouse = {
    key: "funhouse", name: "Funhouse", emoji: "🪞", blurb: "Tricks for your eyes and balance",
    intro: "Tilt the crooked room and spin the barrel. How much can your balance take?",
    params: [
      { id: "tilt", label: "Crooked room tilt", min: 0, max: 30, step: 1, def: 12, unit: "degrees" },
      { id: "rpm", label: "Spinning barrel speed", min: 0, max: 30, step: 1, def: 8, unit: "turns per minute" }
    ],
    calc: function (p) { var r = 4, v = p.rpm * 2 * Math.PI / 60 * r; return { v: v, mph: v * MPH }; },
    init: function (p) { return { p: p, t: 0, a: 0, G: 1, maxG: 1, minG: 1, topV: 0, c: this.calc(p) }; },
    step: function (st, dt) {
      st.t += dt; st.a += st.p.rpm * 2 * Math.PI / 60 * dt; st.v = st.c.v; st.G = 1; st.height = null; st.topV = st.v;
      st.say = st.t < 5 ? "Your eyes trust the room, so the floor feels flat and YOU feel tipped" : (st.c.mph > 3 ? "The barrel's floor moves faster than you can walk!" : "Walk against the spin to stay in place");
      return st.t < 11;
    },
    draw: function (c, st) {
      var p = st.p, gy = H - 60;
      c.fillStyle = "#3b1f5c"; c.fillRect(0, 0, W, H);
      // crooked room
      c.save(); c.translate(210, 300); c.rotate(p.tilt * D2R);
      c.fillStyle = "#f783ac"; c.fillRect(-140, -150, 280, 220); c.fillStyle = "#ffe066"; c.fillRect(-140, 70, 280, 18);
      c.fillStyle = "#845ef7"; c.fillRect(-100, -110, 60, 70); c.fillStyle = "#d0bfff"; c.fillRect(30, -120, 70, 90);
      c.restore();
      var lean = p.tilt * 0.7 * Math.min(1, st.t / 2);
      c.save(); c.translate(210, 360); c.rotate(-lean * D2R * 0.25); person(c, 0, 0, 3, "#ffe066"); c.restore();
      c.setLineDash([6, 6]); c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(210, 150); c.lineTo(210, 420); c.stroke();
      c.setLineDash([]); c.strokeStyle = "#ff6b6b"; c.save(); c.translate(210, 300); c.rotate(p.tilt * D2R); c.beginPath(); c.moveTo(0, -150); c.lineTo(0, 120); c.stroke(); c.restore();
      c.font = "700 12px Inter, sans-serif"; c.fillStyle = "#fff"; c.fillText("white = true down (gravity)", 70, 118); c.fillStyle = "#ff8787"; c.fillText("red = what your eyes say", 70, 134);
      // spinning barrel
      var bx = 600, by = 300, R = 120;
      c.fillStyle = "#1c1c2e"; c.beginPath(); c.arc(bx, by, R + 10, 0, 7); c.fill();
      for (var i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#fa5252" : "#fff"; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, R, st.a + i * Math.PI / 6, st.a + (i + 1) * Math.PI / 6); c.closePath(); c.fill(); }
      c.fillStyle = "#3b1f5c"; c.beginPath(); c.arc(bx, by, R - 22, 0, 7); c.fill();
      var tumble = st.c.mph > 3 ? Math.sin(st.t * 3) * 0.9 : Math.sin(st.t * 4) * 0.1;
      c.save(); c.translate(bx, by + R - 34); c.rotate(tumble); person(c, 0, 0, 3, "#ffe066"); c.restore();
      c.fillStyle = "#fff"; c.fillText("Barrel floor: " + st.c.mph.toFixed(1) + " mph  (walking is about 3 mph)", bx - 130, by - R - 24);
      hud(c, st);
    },
    analyze: function (p) { var c = this.calc(p); return { maxG: 1, minG: 1, topV: c.v, mph: c.mph }; },
    verdict: function (p, r) {
      var out = { stats: [["Room tilt", p.tilt + "°"], ["Barrel floor speed", r.mph.toFixed(1) + " mph"]] };
      if (p.tilt > 20 || r.mph > 4.5) return Object.assign(out, { level: "bad", title: "Everybody falls down!", text: p.tilt > 20 ? "A room tilted that much makes people stumble. Gentle tilts fool your brain without knocking you over." : "The barrel's floor moves faster than you can walk, so you'd tumble every time." });
      if (p.tilt > 15 || r.mph > 3) return Object.assign(out, { level: "warn", title: "Wobbly!", text: "Hard to stay on your feet. Funny to watch, tough to walk." });
      if (p.tilt < 5 && r.mph < 1) return Object.assign(out, { level: "warn", title: "Not very funny", text: "Barely tilted, barely spinning: no tricks for your brain yet." });
      return Object.assign(out, { level: "good", title: "Perfectly confusing!", text: "Enough to fool your eyes and test your balance, without knocking anyone over." });
    }
  };

  /* ---------- the engine that runs whichever ride is chosen ---------- */
  var ORDER = ["coaster", "launch", "drop", "ferris", "swing", "bumper", "flume", "carousel", "funhouse", "slide"];
  var S = { key: null, p: null, st: null, run: false, raf: 0, last: 0, paused: false, onEnd: null, cv: null, c: null };
  function defaults(key) { var o = {}; RIDES[key].params.forEach(function (q) { o[q.id] = q.def; }); return o; }
  function attach(canvas) { S.cv = canvas; S.c = canvas.getContext("2d"); }
  function frame() {
    if (!S.c || !S.st) return; S.c.setTransform(S.cv.width / W, 0, 0, S.cv.height / H, 0, 0); RIDES[S.key].draw(S.c, S.st);
    if (S.hl) {   // the walkthrough's spotlight on one part of the screen
      var h = S.hl, c = S.c; c.save();
      c.fillStyle = "rgba(15,23,42,.55)"; c.beginPath(); c.rect(0, 0, W, H); c.rect(h.x + h.w, h.y, -h.w, h.h); c.fill("evenodd");
      c.strokeStyle = "#ffd43b"; c.lineWidth = 4; rr(c, h.x, h.y, h.w, h.h, 12); c.stroke();
      if (h.text) {
        c.font = "800 16px Inter, sans-serif"; var lines = h.text.split("\n"), tw = 0; lines.forEach(function (l) { tw = Math.max(tw, c.measureText(l).width); });
        var bw = tw + 28, bh = 18 + lines.length * 22, bx = Math.max(10, Math.min(W - bw - 10, h.x + h.w / 2 - bw / 2)), by = h.y + h.h + 12 + bh > H - 6 ? h.y - bh - 12 : h.y + h.h + 12;
        rr(c, bx, by, bw, bh, 12); c.fillStyle = "#ffd43b"; c.fill(); c.fillStyle = "#0f172a";
        lines.forEach(function (l, i) { c.fillText(l, bx + 14, by + 26 + i * 22); });
      }
      c.restore();
    }
    if (S.onFrame) S.onFrame(S.st, S.key);
  }
  function load(key, p) { stop(); S.key = key; S.p = p || defaults(key); S.st = RIDES[key].init(S.p); frame(); }
  function loop(now) {
    if (!S.run) return;
    var dt = Math.min(0.05, (now - S.last) / 1000); S.last = now;
    if (!S.paused) {
      var ok = RIDES[S.key].step(S.st, dt);
      frame();
      if (!ok) { S.run = false; if (S.onEnd) S.onEnd(S.st); return; }
    }
    S.raf = requestAnimationFrame(loop);
  }
  function play() { if (!S.key) return; S.st = RIDES[S.key].init(S.p); S.run = true; S.paused = false; S.last = performance.now(); cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(loop); }
  function stop() { S.run = false; cancelAnimationFrame(S.raf); }
  function check(key, p) { var R = RIDES[key]; return R.verdict(p, R.analyze(p)); }

  window.ParkSim = {
    rides: RIDES, order: ORDER, defaults: defaults, attach: attach, load: load, play: play, stop: stop, check: check,
    pause: function () { S.paused = true; }, resume: function () { S.paused = false; S.last = performance.now(); },
    isRunning: function () { return S.run && !S.paused; }, state: function () { return S; },
    onEnd: function (f) { S.onEnd = f; }, redraw: frame,
    onFrame: function (f) { S.onFrame = f; }, highlight: function (h) { S.hl = h; frame(); },
    analyze: function (key, p) { return RIDES[key].analyze(p); }
  };
})();
