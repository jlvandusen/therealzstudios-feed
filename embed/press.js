/* The Real Z Studios - reviews and video coverage for any website page.
   Usage:
     <div class="trzs-press" data-game="clash" data-theme="clash"></div>
     <script src="https://feed.therealzstudios.com/embed/press.js" defer></script>
   data-game  = "clash" | "defy" | ... (omit for every game)
   data-theme = "clash" (parchment and gold) | "defy" (sci-fi) | "studio" (default, purple)
   Reads https://feed.therealzstudios.com/studio/press.json. A video shows "coming" with its premiere in the visitor's
   own time zone until its premiere time, then plays (youtube-nocookie.com, loaded only on click).
   Paid coverage always shows its disclosure. Feed text is inserted as text only. */
(function () {
  var FEED = "https://feed.therealzstudios.com/";
  var THEMES = {
    studio: { bg: "#14121f", line: "#3b2f63", head: "#c4b5fd", text: "#e7e3f5", dim: "#a59fc0", btn: "#7c3aed", btnText: "#fff", font: "inherit" },
    clash:  { bg: "#16120d", line: "#6d5a33", head: "#e9c46a", text: "#efe6d2", dim: "#c8b98f", btn: "#b8913f", btnText: "#16120d", font: "'Cinzel',Georgia,serif" },
    defy:   { bg: "#06121a", line: "#1f4a5c", head: "#5eead4", text: "#e2f3f7", dim: "#8fb3bf", btn: "#22d3ee", btnText: "#06121a", font: "'Orbitron',Arial,sans-serif" }
  };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function okUrl(u) { return typeof u === "string" && /^https:\/\/(thestrategydispatch\.co\.uk|store\.steampowered\.com|www\.youtube\.com|youtu\.be)\//.test(u) ? u : null; }
  function ytId(id) { return typeof id === "string" && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null; }

  var css = "" +
    ".trzs-press{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}" +
    ".trzs-pcard{border-radius:10px;padding:20px 22px;border:1px solid var(--pl);background:var(--pb);color:var(--pt);display:flex;flex-direction:column;gap:10px}" +
    ".trzs-ptag{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font:600 11px/1.4 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--pd)}" +
    ".trzs-pbadge{border:1px solid var(--pl);border-radius:3px;padding:2px 7px}" +
    ".trzs-pq{font-family:var(--pf);font-size:18px;line-height:1.45;color:var(--ph);margin:0}" +
    ".trzs-pby{font-size:13px;color:var(--pd);margin:0}" +
    ".trzs-pbtn{align-self:flex-start;margin-top:auto;display:inline-block;padding:9px 16px;border-radius:6px;background:var(--pbt);color:var(--pbx);font:600 13px Arial,sans-serif;text-decoration:none;border:0;cursor:pointer}" +
    ".trzs-pbtn:hover{filter:brightness(1.1)}" +
    ".trzs-pvid{position:relative;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:#000}" +
    ".trzs-pvid iframe{width:100%;height:100%;border:0;display:block}" +
    ".trzs-pwhen{font-family:var(--pf);font-size:20px;color:var(--ph);margin:0}";

  function card(it, t) {
    var c = el("article", "trzs-pcard");
    var tag = el("div", "trzs-ptag");
    tag.appendChild(el("span", null, it.kind === "video" ? "Video" : "Review"));
    tag.appendChild(el("span", null, "\u00b7 " + (it.outlet || "")));
    if (it.disclosure) tag.appendChild(el("span", "trzs-pbadge", it.disclosure));
    c.appendChild(tag);
    if (it.kind === "review") {
      if (it.quote) c.appendChild(el("p", "trzs-pq", "\u201c" + it.quote + "\u201d"));
      c.appendChild(el("p", "trzs-pby", "\u2014 " + (it.author || "") + ", " + (it.outlet || "")));
      var u = okUrl(it.url);
      if (u) { var a = el("a", "trzs-pbtn", "Read the review"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; c.appendChild(a); }
      return c;
    }
    var id = ytId(it.youtube); if (!id) return null;
    var when = it.premiere ? new Date(it.premiere) : null;
    var live = !when || isNaN(when) || Date.now() >= when.getTime();
    c.appendChild(el("p", "trzs-pq", it.title || ""));
    if (!live) {
      var s = when.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
      c.appendChild(el("p", "trzs-pwhen", "Premieres " + s));
      c.appendChild(el("p", "trzs-pby", "with " + (it.author || "") + ", " + (it.outlet || "")));
      var r = el("a", "trzs-pbtn", "Set a reminder on YouTube"); r.href = "https://www.youtube.com/watch?v=" + id; r.target = "_blank"; r.rel = "noopener noreferrer"; c.appendChild(r);
      return c;
    }
    c.appendChild(el("p", "trzs-pby", "with " + (it.author || "") + ", " + (it.outlet || "")));
    var box = el("div", "trzs-pvid");
    var play = el("button", "trzs-pbtn", "\u25b6 Play the video"); play.type = "button"; play.style.margin = "auto";
    box.style.display = "flex";
    play.onclick = function () {
      var f = el("iframe"); f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
      f.title = it.title || "Video"; f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin"; // YouTube error 153 without a referrer
      box.textContent = ""; box.style.display = "block"; box.appendChild(f);
    };
    box.appendChild(play); c.appendChild(box);
    return c;
  }

  function render(host) {
    var game = (host.getAttribute("data-game") || "").toLowerCase();
    var t = THEMES[(host.getAttribute("data-theme") || "studio").toLowerCase()] || THEMES.studio;
    host.style.setProperty("--pb", t.bg); host.style.setProperty("--pl", t.line); host.style.setProperty("--ph", t.head);
    host.style.setProperty("--pt", t.text); host.style.setProperty("--pd", t.dim); host.style.setProperty("--pbt", t.btn);
    host.style.setProperty("--pbx", t.btnText); host.style.setProperty("--pf", t.font);
    host.textContent = "";
    // The page may load this script more than once: only the newest render may fill the host.
    var token = String(Math.random()); host.setAttribute("data-trzs-render", token);
    fetch(FEED + "studio/press.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (doc) {
        if (host.getAttribute("data-trzs-render") !== token) return;
        host.textContent = "";
        (doc.items || []).filter(function (it) { return !game || it.game === game; }).forEach(function (it) {
          var c = card(it, t); if (c) host.appendChild(c);
        });
      })
      .catch(function () { host.textContent = ""; });
  }

  function init() {
    if (!document.getElementById("trzs-press-css")) { var s = el("style"); s.id = "trzs-press-css"; s.textContent = css; document.head.appendChild(s); }
    var hosts = document.querySelectorAll(".trzs-press");
    for (var i = 0; i < hosts.length; i++) render(hosts[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
