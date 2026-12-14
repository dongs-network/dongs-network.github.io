/* ============================================================
   KENJI JUMALON — PORTFOLIO SCRIPT (v3)
   ------------------------------------------------------------
   0. Light / dark mode
   1. Hamburger menu (phone screens)
   2. Highlight the nav link of the section on screen
   3. Featured swap (projects + interests), project image strip
   4. Footer year
   ============================================================ */

(function () {
  "use strict";

  /* EDIT: what first-time visitors see: "dark" (blue page, your exact palette) or "light" */
  var DEFAULT_MODE = "dark";

  var root = document.documentElement;
  // Remember the visitor's choice in their own browser (skipped quietly if storage is blocked)
  function save(v) { try { localStorage.setItem("mode", v); } catch (e) {} }
  function load() { try { return localStorage.getItem("mode"); } catch (e) { return null; } }

  /* ---------- 0. Apply light/dark right away (runs before the page is drawn: no flash) ---------- */
  var saved = load();
  root.setAttribute("data-mode", saved === "light" || saved === "dark" ? saved : DEFAULT_MODE);

  document.addEventListener("DOMContentLoaded", function () {
    /* ---------- Light / dark button ---------- */
    var modeBtn = document.getElementById("modeBtn");
    function showMode(mode) {
      root.setAttribute("data-mode", mode);
      if (!modeBtn) return;
      var dark = mode === "dark";
      modeBtn.textContent = dark ? "☀" : "☾";
      modeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      modeBtn.title = dark ? "Light mode" : "Dark mode";
    }
    showMode(root.getAttribute("data-mode"));
    if (modeBtn) {
      modeBtn.addEventListener("click", function () {
        var next = root.getAttribute("data-mode") === "dark" ? "light" : "dark";
        showMode(next);
        save(next);
      });
    }

    var menuBtn = document.getElementById("menuBtn");
    var navMenu = document.getElementById("navMenu");

    /* ---------- 1. Hamburger menu ---------- */
    function closeMenu() {
      if (!navMenu || !menuBtn) return;
      navMenu.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
      menuBtn.textContent = "☰";
    }
    if (menuBtn && navMenu) {
      menuBtn.addEventListener("click", function () {
        var open = navMenu.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menuBtn.textContent = open ? "✕" : "☰";
      });
      navMenu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    }

    /* ---------- 2. Highlight the current section's nav link ---------- */
    /* Links can share a section (Home and About me both go to the profile section).
       Within a shared section, the link clicked last gets the underline (default: the first). */
    var pairs = [];
    document.querySelectorAll('.nav-links a[href^="#"]').forEach(function (link) {
      var target = document.getElementById(link.getAttribute("href").slice(1));
      if (!target) return;
      var section = target.closest("section") || target;
      pairs.push({ link: link, section: section });
      link.addEventListener("click", function () { section.dataset.navPick = link.getAttribute("href"); });
    });
    var sections = [];
    pairs.forEach(function (p) { if (sections.indexOf(p.section) === -1) sections.push(p.section); });

    function updateActive() {
      if (!sections.length) return;
      var navHeight = document.querySelector(".nav").offsetHeight;
      var current = sections[0];
      sections.forEach(function (sec) {
        if (sec.getBoundingClientRect().top - navHeight <= 120) current = sec;
      });
      // At the very bottom, the last section (Contact) wins even if it's short
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1];
      }
      var candidates = pairs.filter(function (p) { return p.section === current; });
      var pick = candidates.filter(function (p) { return p.link.getAttribute("href") === current.dataset.navPick; })[0] || candidates[0];
      pairs.forEach(function (p) {
        var on = p === pick;
        p.link.classList.toggle("active", on);
        if (on) p.link.setAttribute("aria-current", "true"); else p.link.removeAttribute("aria-current");
      });
    }
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener("click", function () { window.setTimeout(updateActive, 0); });
    });
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(function () { updateActive(); ticking = false; });
      }
    }, { passive: true });
    updateActive();

    /* ---------- 3. Featured swap (Projects and Interests) ----------
       Click (or Enter / Space) on a card → it moves into the featured spot,
       and the item that was featured takes the card's place in the grid.
       Each pair below is: featured spot id, card grid id, item class. */
    var nav = document.querySelector(".nav");

    function setupSwap(slotId, gridId, itemSel) {
      var slot = document.getElementById(slotId);
      var grid = document.getElementById(gridId);
      if (!slot || !grid) return;

      function markCards() {
        grid.querySelectorAll(itemSel).forEach(function (card) {
          var title = card.querySelector("h3");
          card.setAttribute("tabindex", "0");
          card.setAttribute("role", "button");
          card.setAttribute("aria-label", "Feature " + (title ? title.textContent : "item"));
        });
        var featured = slot.querySelector(itemSel);
        if (featured) { featured.removeAttribute("tabindex"); featured.removeAttribute("role"); featured.removeAttribute("aria-label"); }
      }
      function feature(card) {
        var current = slot.querySelector(itemSel);
        if (!current || current === card) return;
        var marker = document.createComment("swap");
        card.before(marker);          // remember the card's spot
        slot.appendChild(card);       // card → featured
        marker.replaceWith(current);  // old featured → card's spot
        markCards();
        var top = slot.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 16;
        window.scrollTo({ top: top, behavior: "smooth" });
      }
      markCards();
      grid.addEventListener("click", function (e) {
        var card = e.target.closest(itemSel);
        if (!card) return;
        e.preventDefault(); // stop the image link from opening while it's a card
        feature(card);
      });
      grid.addEventListener("keydown", function (e) {
        var card = e.target.closest(itemSel);
        if (card && e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); feature(card); }
      });
    }
    setupSwap("featuredSlot", "projectGrid", ".project");
    setupSwap("interestSlot", "interestGrid", ".interest");

    /* Image strip inside a featured project: click a small image to show it large */
    document.addEventListener("click", function (e) {
      var thumb = e.target.closest(".featured-slot .thumb");
      if (!thumb) return;
      var project = thumb.closest(".project");
      var link = project.querySelector(".project-image");
      var img = link.querySelector("img");
      img.src = thumb.dataset.full;
      img.alt = thumb.dataset.alt || "";
      link.href = thumb.dataset.full;
      project.querySelectorAll(".thumb").forEach(function (t) { t.setAttribute("aria-current", String(t === thumb)); });
    });

    /* ---------- 4. Footer year ---------- */
    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();
  });
})();
