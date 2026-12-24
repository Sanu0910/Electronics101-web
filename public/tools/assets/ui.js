/* Electronics 101 tools: shared interface. Forms, units, results and share links. */
(function (g) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg", root = document.documentElement;
  const $ = q => document.querySelector(q);
  function h(tag, at, ...kids) {
    const e = document.createElement(tag);
    for (const k in at || {}) {
      const v = at[k];
      if (v == null || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "text") e.textContent = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    e.append(...kids.filter(k => k != null));
    return e;
  }
  function s(tag, at, ...kids) {
    const e = document.createElementNS(NS, tag);
    for (const k in at || {}) if (at[k] != null) e.setAttribute(k, at[k]);
    e.append(...kids);
    return e;
  }
  const css = v => getComputedStyle(root).getPropertyValue(v).trim();
  const redraw = new Set(); // figures that repaint when the theme changes

  /* number formats */
  function sig(x, n) {
    if (x == null || !isFinite(x)) return "–";
    if (x === 0) return "0";
    const a = Math.abs(x);
    if (a >= 1e6 || a < 1e-4) return x.toExponential((n || 4) - 1).replace("e", "×10^").replace("^+", "^");
    const d = Math.max(0, (n || 4) - 1 - Math.floor(Math.log10(a)));
    return x.toFixed(Math.min(d, 6)).replace("-", "−");
  }
  const PRE = [[1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"]];
  function eng(x, unit, n) {
    if (x == null || !isFinite(x)) return ["–", ""];
    if (x === 0) return ["0", unit];
    const a = Math.abs(x) * (1 + 1e-9), p = PRE.find(q => a >= q[0]) || PRE[PRE.length - 1];
    return [sig(x / p[0], n || 4), p[1] + unit];
  }
  const engs = (x, u, n) => eng(x, u, n).join(" ").trim();

  function toast(m) {
    let t = $("#toast");
    if (!t) { t = h("div", { id: "toast", role: "status" }); document.body.append(t); }
    t.textContent = m; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2200);
  }
  async function copy(text, m) {
    try { await navigator.clipboard.writeText(text); toast(m); }
    catch { toast("The browser blocked the clipboard."); }
  }
  function save(name, text, type) {
    const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: type || "text/plain" })), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function setQuery(change) {
    const p = new URLSearchParams(location.search);
    change(p);
    const x = p.toString();
    try { history.replaceState(null, "", x ? "?" + x : location.pathname); } catch { /* file: pages */ }
  }

  /* Form fields:
     {id, label, type: num (default) | select | seg | check, val, unit, len (value in mm, shown in mm or mil),
      min, max, int, slider: [from, to, log], help, chips: [[label, value]], opts: [[value, label]],
      more (goes under "Advanced settings"), show(state)} */
  function form(el, fields, onChange, opt) {
    opt = opt || {};
    const st = {}, ui = {}, q = new URLSearchParams(location.search), pre = opt.prefix || "";
    let units = q.get("units") === "mil" ? "mil" : "mm";
    fields.forEach(f => {
      let v = f.val;
      const p = q.get(pre + f.id);
      if (p != null) {
        if (f.type === "check") v = p === "1";
        else if (f.opts) { const o = f.opts.find(o => String(o[0]) === p); if (o) v = o[0]; }
        else if (p !== "" && isFinite(+p)) v = Math.min(f.max ?? Infinity, Math.max(f.min ?? -Infinity, +p));
      }
      st[f.id] = v;
    });
    const K = f => f.len && units === "mil" ? 0.0254 : 1;
    const shown = (f, v) => String(+(v / K(f)).toPrecision(5));
    const box = h("div", { class: "form" }), more = h("div", { class: "form" });

    function sync(skip) {
      fields.forEach(f => {
        const u = ui[f.id], v = st[f.id];
        if (f.show) u.box.hidden = !f.show(st);
        if (f.type === "check") u.in.checked = v;
        else if (f.type === "select") u.in.value = v;
        else if (f.type === "seg") u.btn.forEach(([o, b]) => b.setAttribute("aria-pressed", String(o === v)));
        else {
          if (skip !== u.in) u.in.value = shown(f, v);
          if (u.sl && skip !== u.sl) {
            const [a, b, lg] = f.slider;
            u.sl.value = (lg ? Math.log(Math.max(v, a) / a) / Math.log(b / a) : (v - a) / (b - a)) * 1000;
          }
          u.unit.textContent = f.len ? units : f.unit || "";
        }
      });
    }
    function url() {
      setQuery(p => {
        fields.forEach(f => {
          const v = st[f.id], k = pre + f.id;
          if (v === f.val) p.delete(k);
          else p.set(k, f.type === "check" ? (v ? "1" : "0") : typeof v === "number" ? String(+v.toPrecision(6)) : v);
        });
        if (units === "mil") p.set("units", "mil"); else p.delete("units");
      });
    }
    let tm;
    function fire(skip, id) {
      if (opt.link) opt.link(st, id);
      sync(skip); clearTimeout(tm); tm = setTimeout(url, 250);
      onChange(st, id);
    }
    const help = (f, id) => { const p = h("p", { class: "help", id, text: f.help || "" }); p.hidden = !f.help; return p; };

    fields.forEach(f => {
      const u = ui[f.id] = {}, id = pre + "f-" + f.id;
      if (f.type === "check") {
        u.in = h("input", { type: "checkbox", id, onchange: () => { st[f.id] = u.in.checked; fire(null, f.id); } });
        u.box = h("div", { class: "f" }, h("label", { class: "check" }, u.in, f.label), help(f));
      } else if (f.type === "seg") {
        u.btn = f.opts.map(([o, l]) => [o, h("button", { type: "button", text: l, onclick: () => { st[f.id] = o; fire(null, f.id); } })]);
        u.box = h("div", { class: "f" }, h("div", { class: "l", text: f.label }), h("div", { class: "seg", role: "group", "aria-label": f.label }, ...u.btn.map(b => b[1])), help(f));
      } else if (f.type === "select") {
        u.in = h("select", { id, onchange: () => { st[f.id] = f.opts.find(o => String(o[0]) === u.in.value)[0]; fire(null, f.id); } }, ...f.opts.map(([o, l]) => h("option", { value: o, text: l })));
        u.box = h("div", { class: "f" }, h("label", { class: "l", for: id, text: f.label }), u.in, help(f));
      } else {
        const hp = help(f, id + "-h"), lo = f.min ?? -Infinity, hi = f.max ?? Infinity;
        u.unit = h("span", { class: "u" });
        u.in = h("input", {
          type: "number", id, step: "any", inputmode: "decimal", "aria-describedby": id + "-h",
          oninput: () => {
            const v = parseFloat(u.in.value) * K(f), ok = isFinite(v) && v >= lo - Math.abs(lo) * 1e-9 && v <= hi + Math.abs(hi) * 1e-9;
            u.box.classList.toggle("err", !ok); u.in.setAttribute("aria-invalid", String(!ok));
            hp.textContent = ok ? f.help || "" : `Enter a value from ${sig(lo / K(f), 3)} to ${sig(hi / K(f), 3)}.`;
            hp.hidden = !hp.textContent;
            if (ok) { st[f.id] = f.int ? Math.round(v) : v; fire(u.in, f.id); }
          },
          onblur: () => { u.box.classList.remove("err"); u.in.removeAttribute("aria-invalid"); hp.textContent = f.help || ""; hp.hidden = !f.help; sync(); }
        });
        if (f.slider) u.sl = h("input", {
          type: "range", min: 0, max: 1000, "aria-label": f.label + " slider",
          oninput: () => {
            const [a, b, lg] = f.slider, t = u.sl.value / 1000, v = lg ? a * Math.pow(b / a, t) : a + (b - a) * t;
            st[f.id] = f.int ? Math.round(v) : +(v / K(f)).toPrecision(3) * K(f);
            fire(u.sl, f.id);
          }
        });
        const chips = f.chips ? h("div", { class: "chips" }, ...f.chips.map(([l, v]) => h("button", { type: "button", text: l, onclick: () => { st[f.id] = v; fire(null, f.id); } }))) : null;
        u.box = h("div", { class: "f" }, h("label", { class: "l", for: id }, h("span", { text: f.label }), u.unit), u.in, u.sl, chips, hp);
      }
      (f.more ? more : box).append(u.box);
    });
    if (more.children.length) box.append(h("details", { class: "more", open: fields.some(f => f.more && st[f.id] !== f.val) }, h("summary", { text: "Advanced settings" }), more));
    el.append(box);
    sync();
    return {
      st,
      get units() { return units; },
      set(o) { Object.assign(st, o); fire(); },
      reset() { fields.forEach(f => { st[f.id] = f.val; }); fire(); },
      refresh() { sync(); },
      setUnits(x) { units = x; sync(); url(); onChange(st); },
      len(mm, n) { return units === "mil" ? [sig(mm / 0.0254, n || 4), "mil"] : Math.abs(mm) < 0.01 && mm !== 0 ? [sig(mm * 1e3, n || 4), "µm"] : [sig(mm, n || 4), "mm"]; }
    };
  }

  /* o: {forms: () => [form], units, text(), reset()} */
  function toolbar(el, o) {
    if (o.units) {
      const b = ["mm", "mil"].map(u => h("button", { type: "button", text: u, onclick: () => { o.forms().forEach(f => f.setUnits(u)); mark(); } }));
      const mark = () => b.forEach(x => x.setAttribute("aria-pressed", String(x.textContent === o.forms()[0].units)));
      el.append(h("div", { class: "seg", role: "group", "aria-label": "Length unit" }, ...b)); mark();
    }
    el.append(
      h("button", { class: "btn", type: "button", text: "Copy link", onclick: () => copy(location.href, o.linkMsg || "Link copied. It opens this exact design.") }),
      h("button", { class: "btn", type: "button", text: "Copy results", onclick: () => copy(o.text(), "Results copied.") }),
      h("button", { class: "btn", type: "button", text: "Reset", onclick: () => o.reset ? o.reset() : o.forms().forEach(f => f.reset()) }),
      h("button", { class: "btn", type: "button", text: "Report an error", onclick: () => report(o.text) }));
    const old = document.querySelector('.foot a[href$="/contact/"]'); // the footer link opens the same form
    if (old) old.addEventListener("click", e => { e.preventDefault(); report(o.text); });
  }

  /* "Report an error": sends to the website contact service (careers worker, /contact). */
  const REPORT_API = "https://e101-careers.sanuroybhs.workers.dev/contact";
  function report(getText) {
    const tool = $("h1").textContent, opened = Date.now();
    let details = location.href;
    try { details = getText(); } catch { /* no valid result: the link still has the inputs */ }
    const field = (label, el) => h("label", { class: "f" }, h("span", { class: "l", text: label }), el);
    const what = h("textarea", { required: true, minlength: 10, maxlength: 2000, rows: 4, placeholder: "Which value looks wrong, and what did you expect?" });
    const name = h("input", { type: "text", required: true, minlength: 2, maxlength: 80, autocomplete: "name" });
    const email = h("input", { type: "email", required: true, maxlength: 254, autocomplete: "email" });
    const hp = h("input", { class: "hp", type: "text", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" });
    const note = h("p", { class: "note", role: "alert", hidden: true });
    const send = h("button", { class: "btn pri", type: "submit", text: "Send report" });
    const close = h("button", { class: "btn", type: "button", text: "Cancel", onclick: () => d.close() });
    const fail = m => { note.textContent = m; note.hidden = false; send.disabled = false; send.textContent = "Send report"; };
    const f = h("form", { class: "form", onsubmit: async e => {
      e.preventDefault(); note.hidden = true; send.disabled = true; send.textContent = "Sending";
      try {
        const res = await fetch(REPORT_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          name: name.value.trim(), email: email.value.trim(), category: "General enquiry", topic: "Tool error: " + tool, hp: hp.value,
          ms: Math.max(Date.now() - opened, 0), message: `Tool error report: ${tool}\n\n${what.value.trim()}\n\n--- Inputs and results ---\n${details}`.slice(0, 5000) }) });
        const a = await res.json().catch(() => ({}));
        if (!res.ok || !a.ok) return fail(Object.values(a.errors || {})[0] || a.error || "The report was not sent. Try again later.");
        f.replaceChildren(h("h2", { text: "Report received" }), h("p", { text: "Thank you. We check the calculation and reply to your email." }),
          h("div", { class: "bar" }, h("button", { class: "btn pri", type: "button", text: "Back to the tool", onclick: () => d.close() })));
      } catch { fail("We could not reach the server. Your text is still here. Try again, or write to contact@electronics101.online."); }
    } }, h("h2", { text: "Found an error?" }), h("p", { text: `Tell us what looks wrong in the ${tool}. We check every report.` }),
      field("What is wrong?", what), field("Your name", name), field("Your email, for our reply", email), hp,
      h("details", {}, h("summary", { text: "We also send your inputs and results" }), h("pre", { text: details })), note,
      h("div", { class: "bar" }, send, close));
    const d = h("dialog", { class: "report", "aria-label": "Report an error", onclose: () => d.remove() }, f);
    document.body.append(d); d.showModal(); what.focus();
  }

  /* results: items are [label, value, unit, note] */
  function big(el, items) {
    el.className = "big";
    el.replaceChildren(...items.map(([k, v, u, n]) => h("div", {}, h("div", { class: "k", text: k }), h("div", { class: "val" }, v, u ? h("small", { text: u }) : null), n ? h("div", { class: "n", text: n }) : null)));
    el._items = items;
  }
  function rows(el, items) {
    items = items.filter(Boolean); el.className = "rows";
    el.replaceChildren(...items.map(([k, v, u]) => h("div", {}, h("dt", { text: k }), h("dd", { class: "mono", text: v + (u ? " " + u : "") }))));
    el._items = items;
  }
  function msg(el, kind, text) {
    el.hidden = !text;
    if (!text) return;
    el.className = "msg " + kind;
    el.replaceChildren(h("b", { text: kind === "ok" ? "✓ OK" : kind === "warn" ? "! Note" : "✕ Problem" }), h("span", { text }));
  }
  const asText = (title, ...els) => [title, ...els.flatMap(e => (e._items || []).map(i => `${i[0]}: ${i[1]}${i[2] ? " " + i[2] : ""}`)), location.href].join("\n");

  function tabs(el, items, onPick, param) {
    const q = new URLSearchParams(location.search).get(param);
    let cur = items.some(i => i[0] === q) ? q : items[0][0];
    el.className = "tabs"; el.setAttribute("role", "tablist");
    const b = items.map(([id, l]) => h("button", {
      type: "button", role: "tab", id: "tab-" + id, "aria-controls": "pane-" + id, text: l, onclick: () => go(id),
      onkeydown: e => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { const n = (items.findIndex(i => i[0] === cur) + d + items.length) % items.length; go(items[n][0]); b[n].focus(); }
      }
    }));
    el.append(...b);
    function go(id, first) {
      cur = id;
      items.forEach(([i], n) => {
        b[n].setAttribute("aria-selected", String(i === id)); b[n].tabIndex = i === id ? 0 : -1;
        const p = document.getElementById("pane-" + i);
        if (p) { p.hidden = i !== id; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "tab-" + i); }
      });
      el.scrollLeft = b[items.findIndex(i => i[0] === id)].offsetLeft - el.offsetLeft - 60;
      if (!first) setQuery(p => { if (id === items[0][0]) p.delete(param); else p.set(param, id); });
      onPick(id);
    }
    go(cur, true);
    return { get cur() { return cur; }, go };
  }

  const here = $(".tools [aria-current]"); if (here) here.parentElement.scrollLeft = here.offsetLeft - here.parentElement.offsetLeft - 60;
  const later = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
  $("#theme").addEventListener("click", () => {
    const n = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = n;
    try { localStorage.setItem("e101-theme", n); } catch { /* storage is blocked */ }
    redraw.forEach(f => f());
  });
  g.UI = { $, h, s, css, setQuery, sig, eng, engs, form, toolbar, big, rows, msg, asText, tabs, toast, copy, save, later, redraw };
})(globalThis);

/* "Buy us a coffee" card for every tool. It stays hidden until the payment link of the visitor's region is set here.
   Shows one time after 60 s of use, then not for 30 days (180 days after a click). The footer link always opens it.
   Preview without links: add ?support=preview to the address. */
(function () {
  "use strict";
  const LINKS = { in: "https://rzp.io/rzp/4eCoMU8a", abroad: "https://www.paypal.com/ncp/payment/9NYZ5UK7WCLXG" };
  const preview = new URLSearchParams(location.search).get("support") === "preview";
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = days => { try { localStorage.setItem("e101-support", Date.now() + days * 864e5); } catch { /* private mode */ } };
  let region = get("e101-region");
  if (region !== "in" && region !== "abroad") region = /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "in" : "abroad";
  const url = LINKS[region];
  if (!url && !preview) return;
  const { h } = UI;
  const cup = '<svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="wave" d="M10 16q5.5-14 11 0t11 0 11 0 11 0"/><path d="M12 28h34v14a12 12 0 0 1-12 12H24a12 12 0 0 1-12-12z"/><path d="M46 32h4a6 6 0 0 1 0 12h-4"/></svg>';
  let card;
  function close(days) { card.remove(); card = null; put(days); }
  function open() {
    if (card) return;
    const art = h("div", { class: "cup" }); art.innerHTML = cup;
    card = h("aside", { class: "support", role: "dialog", "aria-labelledby": "support-t" },
      h("button", { class: "x", type: "button", "aria-label": "Close", text: "×", onclick: () => close(30) }), art,
      h("div", {}, h("h2", { id: "support-t", text: "Did this tool save you time?" }),
        h("p", { text: "It is free, with no ads and no account. A coffee keeps the signal strong and helps us build the next tool." }),
        h("div", { class: "bar" },
          h("a", { class: "btn pri", href: url || "#", target: url ? "_blank" : null, rel: "noopener", text: "Buy us a coffee", onclick: e => { if (!url) e.preventDefault(); close(180); } }),
          h("button", { class: "btn", type: "button", text: "Not now", onclick: () => close(30) }))));
    document.body.append(card);
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && card) close(30); });
  const foot = document.querySelector(".foot .wrap span:last-child");
  if (foot) foot.append(" · ", h("button", { class: "aslink", type: "button", text: "Buy us a coffee", onclick: open }));
  if (preview) { open(); return; }
  let used = false, sec = 0;
  addEventListener("input", () => { used = true; }); addEventListener("click", () => { used = true; });
  const timer = setInterval(() => {
    if (document.visibilityState === "visible" && used) sec++;
    if (sec >= 60) { clearInterval(timer); if (!(Number(get("e101-support")) > Date.now())) open(); }
  }, 1000);
})();
