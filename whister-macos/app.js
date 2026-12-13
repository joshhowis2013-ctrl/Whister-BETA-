/* Whister — macOS launch page interactions */

(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── scroll reveal ── */
  const revealables = document.querySelectorAll("[data-reveal]");

  if (reduce || !("IntersectionObserver" in window)) {
    revealables.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    revealables.forEach((el) => io.observe(el));
  }

  /* ── sticky nav state ── */
  const nav = document.getElementById("nav");
  const onScroll = () => {
    if (nav) nav.classList.toggle("is-stuck", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ── dot-grid parallax ── */
  const dots = document.getElementById("dots");
  if (dots && !reduce) {
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          dots.style.transform = `translate3d(0, ${window.scrollY * 0.12}px, 0)`;
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  /* ── card spotlight ── */
  document.querySelectorAll("[data-spot]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* ── active section in nav ── */
  const navLinks = [...document.querySelectorAll("[data-nav]")];
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  if (sections.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) =>
            a.classList.toggle("is-active", a.getAttribute("href") === `#${entry.target.id}`)
          );
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* ── copy install command ── */
  const copyBtn = document.getElementById("copyBtn");
  const cmd = document.getElementById("cmd");

  if (copyBtn && cmd) {
    copyBtn.addEventListener("click", async () => {
      const text = cmd.textContent.replace(/^\$\s*/, "").trim();
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = "Copied";
        copyBtn.classList.add("done");
      } catch {
        copyBtn.textContent = "Select & copy";
      }
      setTimeout(() => {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("done");
      }, 1800);
    });
  }
})();
