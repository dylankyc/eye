(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const zh = document.documentElement.lang === "zh-CN";

  const views = all("[data-view]");
  const screens = all("[data-screen]");
  const zoom = $("#zoom");
  const enlarged = zoom.querySelector("img");
  const pan = zoom.querySelector(".pan");
  let selected = 0;
  function show(i) {
    selected = (i + views.length) % views.length;
    views.forEach((v, n) => v.setAttribute("aria-pressed", String(n === selected)));
    screens.forEach((s, n) => { s.hidden = n !== selected; });
    if (!zoom.open) return;
    const img = screens[selected].querySelector("img");
    zoom.querySelector("strong").textContent = views[selected].textContent;
    enlarged.src = img.src;
    enlarged.alt = img.alt;
    pan.classList.remove("actual");
    pan.scrollTo(0, 0);
  }
  views.forEach((v, i) => v.onclick = () => show(i));
  screens.forEach((screen, i) => {
    screen.querySelector("a").onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !zoom.showModal) return;
      e.preventDefault();
      zoom.showModal();
      show(i);
    };
  });
  all("[data-step]").forEach(btn => btn.onclick = () => show(selected + Number(btn.dataset.step)));
  zoom.querySelector(".dismiss").onclick = () => zoom.close();
  zoom.onclick = e => { if (e.target === zoom) zoom.close(); };
  zoom.addEventListener("close", () => screens[selected].querySelector("a").focus({ preventScroll: true }));
  enlarged.onclick = () => pan.classList.toggle("actual");
  document.addEventListener("keydown", e => {
    if (!zoom.open && !views.includes(e.target)) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    show(selected + (e.key === "ArrowLeft" ? -1 : 1));
    if (!zoom.open) views[selected].focus();
  });
  show(0);

  const osButtons = all("[data-target]");
  function system(name) {
    all("[data-os]").forEach(node => { node.hidden = node.dataset.os !== name; });
    osButtons.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.target === name)));
  }
  osButtons.forEach(btn => btn.onclick = () => system(btn.dataset.target));
  const platform = navigator.userAgentData?.platform || navigator.platform;
  system(/win/i.test(platform) ? "windows" : /linux/i.test(platform) && !/android/i.test(navigator.userAgent) ? "linux" : "mac");

  all(".copy").forEach(btn => {
    const code = btn.previousElementSibling.querySelector("code");
    const initial = btn.getAttribute("aria-label");
    const hint = document.createElement("span");
    hint.className = "copy-hint";
    hint.setAttribute("role", "status");
    btn.after(hint);
    let timer;
    btn.onclick = async () => {
      clearTimeout(timer);
      let text;
      try {
        await navigator.clipboard.writeText(code.textContent);
        btn.classList.add("done");
        text = zh ? "已复制" : "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        text = zh ? "请手动复制" : "Copy selection";
      }
      hint.textContent = text;
      btn.setAttribute("aria-label", text);
      timer = setTimeout(() => {
        btn.classList.remove("done");
        btn.setAttribute("aria-label", initial);
        hint.textContent = "";
      }, 2100);
    };
  });

  // The HTML already contains the verified links. A standalone desktop
  // release can update the pointer before the next full site deployment.
  async function preview() {
    const { root, github, desktop } = document.body.dataset;
    const res = await fetch(root + "desktop.json", { cache: "no-cache" });
    if (!res.ok) return;
    const { version } = await res.json();
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version)) return;
    if (desktop && version.localeCompare(desktop, "en", { numeric: true }) <= 0) return;
    const tag = "desktop-v" + version;
    const assets = github + "/releases/download/" + tag + "/";
    $(".actions .primary span").textContent = zh ? "下载桌面版" : "Get Eye Desktop";
    $("[data-hero-version]").textContent = "v" + version + (zh ? " 预览版" : " Preview");
    all("[data-version]").forEach(el => el.textContent = "v" + version);
    all("[data-notes]").forEach(a => a.href = github + "/releases/tag/" + tag);
    all("[data-sums]").forEach(a => a.href = assets + "SHA256SUMS");
    all("[data-package]").forEach(a => a.href = assets + "Eye_" + version + "_" + a.dataset.package);
    const archives = github + "/releases/download/v" + version + "/";
    all("[data-archive]").forEach(a => a.href = archives + a.dataset.archive);
    if (!desktop) all(".cli").forEach(el => { el.open = false; });
    all(".preview").forEach(el => { el.hidden = false; });
    document.body.dataset.desktop = version;
  }
  document.body.classList.add("site-ready");
  preview().catch(() => {});
  if (["#download", "#tour", "#try", "#faq"].includes(location.hash)) {
    $(location.hash).scrollIntoView({ behavior: "instant" });
  }
  all(".language").forEach(a => a.addEventListener("click", () => { a.hash = location.hash; }));
})();
