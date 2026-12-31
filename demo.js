// Everything searched by this demo is embedded in the page. No storage or API.
function searchSamples(sessions, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const turns = [], groups = [];
  for (const session of sessions) {
    const common = [session.agent, session.title, session.project];
    const matched = [];
    session.turns.forEach((turn, index) => {
      const text = [...common, ...turn].join(" ").toLowerCase();
      if (words.every(word => text.includes(word))) {
        const row = { session, index };
        matched.push(row);
        turns.push(row);
      }
    });
    if (matched.length) groups.push(matched[0]);
  }
  return { sessions: groups, turns, words };
}

function startDemo(demo) {
  const $ = selector => demo.querySelector(selector);
  const all = selector => [...demo.querySelectorAll(selector)];
  const zh = document.documentElement.lang === "zh-CN";
  const t = (a, b) => zh ? a : b;
  const data = JSON.parse($("#examples").textContent);
  const field = $("#query"), results = $("#results"), detail = $("#detail");
  const mobile = matchMedia("(max-width: 730px)");
  const turnLabel = n => t(`第 ${n} 轮`, `Turn ${n}`);
  const count = n => t(`${n} 轮`, `${n} turn${n === 1 ? "" : "s"}`);
  let found, mode = "turns", cursor = 0, active, buttons;

  function node(tag, cls, ...children) {
    const el = document.createElement(tag);
    el.className = cls;
    el.append(...children);
    return el;
  }
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", "#i-" + name);
    svg.setAttribute("class", "icon i-" + name);
    svg.setAttribute("aria-hidden", "true");
    svg.append(use);
    return svg;
  }
  function highlight(text) {
    const fragment = document.createDocumentFragment();
    const lower = text.toLowerCase();
    let i = 0;
    while (i < text.length) {
      const word = found.words.find(w => lower.startsWith(w, i));
      if (word) {
        fragment.append(node("mark", "", text.slice(i, i + word.length)));
        i += word.length;
      } else {
        const start = i++;
        while (i < text.length && !found.words.some(w => lower.startsWith(w, i))) i++;
        fragment.append(text.slice(start, i));
      }
    }
    return fragment;
  }
  function change(file, before, after) {
    const patch = node("details", "patch");
    const summary = node("summary", "", icon("diff"), node("span", "", highlight(file)),
      node("b", "", t("查看改动", "View diff")), node("b", "", t("收起", "Hide diff")), icon("right"));
    const code = node("pre", "");
    if (before) code.append(node("code", "minus", "− " + before));
    for (const line of after.split("\n")) code.append(node("code", "plus", "+ " + line));
    patch.append(summary, code);
    return patch;
  }
  function read(row) {
    active = row;
    const { session, index } = row;
    const [question, answer, file, before, after] = session.turns[index];
    const total = session.turns.length;
    $("#prev").disabled = !index;
    $("#next").disabled = index === total - 1;
    $("#position").replaceChildren(icon(session.icon), node("span", "", session.project),
      node("span", "slash", "/"), node("strong", "", turnLabel(index + 1)), node("span", "", "/ " + total));
    detail.replaceChildren(
      node("div", "message", icon("user"), node("div", "", node("strong", "", t("你", "You")), node("p", "", highlight(question)))),
      node("div", "message", icon("assistant"), node("div", "", node("strong", "", session.agent), node("p", "", highlight(answer))))
    );
    if (file) detail.append(change(file, before, after));
    detail.scrollTop = 0;
  }
  function select(index, open = false) {
    cursor = index;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === cursor)));
    const current = buttons[index];
    const y = current.offsetTop;
    if (y < results.scrollTop) results.scrollTop = y;
    if (y + current.offsetHeight > results.scrollTop + results.clientHeight) {
      results.scrollTop = y + current.offsetHeight - results.clientHeight;
    }
    read(found[mode][cursor]);
    if (open) {
      demo.classList.add("reading");
      if (mobile.matches) $("#back").focus({ preventScroll: true });
    }
  }
  function render(keep = false) {
    found = searchSamples(data, field.value);
    const rows = found[mode];
    const ns = found.sessions.length, nt = found.turns.length;
    demo.classList.remove("reading");
    $("#clear").disabled = !field.value;
    $(".total").textContent = t(`${ns} 个会话 · ${count(nt)}`, `${ns} session${ns === 1 ? "" : "s"} · ${count(nt)}`);
    for (const b of all("[data-term]")) b.setAttribute("aria-pressed", String(field.value === b.dataset.term));
    for (const b of all("[data-mode]")) {
      b.setAttribute("aria-pressed", String(mode === b.dataset.mode));
      b.querySelector("span").textContent = found[b.dataset.mode].length;
    }
    $(".workspace").classList.toggle("no-results", !rows.length);
    $(".empty").hidden = !!rows.length;
    results.replaceChildren();
    buttons = rows.map(({ session, index }, i) => {
      const title = mode === "turns" ? session.turns[index][0] : session.title;
      const meta = node("span", "meta", icon(session.icon), highlight(session.agent),
        node("span", "dot", "·"), node("span", "project", highlight(session.project)),
        node("span", "turn-no", mode === "turns" ? turnLabel(index + 1) : count(session.turns.length)));
      const button = node("button", "result", meta, node("span", "result-title", highlight(title)));
      button.addEventListener("click", () => select(i, true));
      results.append(button);
      return button;
    });
    if (!rows.length) return;
    const next = keep && active ? rows.findIndex(r => r.session === active.session && (mode === "sessions" || r.index === active.index)) : 0;
    select(Math.max(0, next));
  }
  function search(term) {
    field.value = term;
    render();
    if (!mobile.matches || !term) field.focus({ preventScroll: true });
  }
  function back() {
    demo.classList.remove("reading");
    buttons[cursor]?.focus({ preventScroll: true });
  }
  function step(delta) {
    const { session, index } = active;
    if (!session.turns[index + delta]) return;
    const i = found[mode].findIndex(r => r.session === session && r.index === index + delta);
    if (i !== -1) select(i);
    else {
      read({ session, index: index + delta });
      if (mode === "turns") buttons.forEach(b => b.setAttribute("aria-pressed", "false"));
    }
  }
  for (const button of all("[data-term]")) button.onclick = () => search(button.dataset.term);
  for (const button of all("[data-mode]")) button.onclick = () => { mode = button.dataset.mode; render(true); };
  field.addEventListener("input", () => render());
  $("#reset").onclick = $("#clear").onclick = () => search("");
  $("#back").onclick = back;
  $("#prev").onclick = () => step(-1);
  $("#next").onclick = () => step(1);
  const focusSearch = () => {
    demo.classList.remove("reading");
    field.focus({ preventScroll: true });
    field.select();
  };
  document.querySelectorAll('a[href="#try"]').forEach(link => link.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash !== "#try") history.pushState(null, "", "#try");
    demo.scrollIntoView({ block: "start" });
    focusSearch();
  }));
  document.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || document.querySelector("dialog[open]")) return;
    if (e.key === "/" && !e.target.matches("input, textarea, [contenteditable]")) {
      e.preventDefault();
      demo.scrollIntoView({ block: "center" });
      focusSearch();
      return;
    }
    if (!demo.contains(e.target)) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (demo.classList.contains("reading") && mobile.matches) back();
      else search("");
      return;
    }
    if (!buttons.length || (e.target !== field && !results.contains(e.target))) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      select((cursor + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length);
      if (e.target !== field) buttons[cursor].focus({ preventScroll: true });
    }
    if (e.key === "Enter") {
      e.preventDefault();
      select(e.target === field ? cursor : buttons.indexOf(e.target), true);
      if (!mobile.matches) (detail.querySelector("summary") || detail).focus({ preventScroll: true });
    }
  });
  demo.classList.add("ready");
  render();
  document.body.classList.add("demo-ready");
}

if (typeof document !== "undefined") startDemo(document.getElementById("try"));
if (typeof module !== "undefined") module.exports = { searchSamples };
