// Player name links, shared by every page that lists players (loaded with a <script> tag).
// PL.a(name, id) returns a link to player.html; pass the MLB id when the page has it,
// otherwise player.html looks the player up by name.
// A click (or tap) on a name opens the player page and never highlights the row:
// this capture listener runs before the pages' own row-highlighting listeners and stops them.
window.PL = {
  href(name, id) {
    return "player.html?" + (id ? "id=" + encodeURIComponent(id) : "name=" + encodeURIComponent(name));
  },
  a(name, id) {
    const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<a class="plink" href="${e(PL.href(name, id))}">${e(name)}</a>`;
  }
};
window.addEventListener("pointerdown", e => {
  if (e.target.closest && e.target.closest("a.plink")) e.stopPropagation();
}, true);
(function () {
  const s = document.createElement("style");
  s.textContent = "a.plink{color:inherit;text-decoration:none;cursor:pointer}" +
    "a.plink:hover,a.plink:focus-visible{text-decoration:underline;text-decoration-color:#997E3B;text-underline-offset:3px;text-decoration-thickness:2px;outline:none}";
  document.head.appendChild(s);
})();
