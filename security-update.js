(() => {
    const clock = document.getElementById("live-clock");
    const title = document.getElementById("briefing-title");
    const pageLoader = document.getElementById("page-loader");
    const toggle = document.querySelector(".details-toggle");
    const details = document.getElementById("pause-details");

    const updateClock = () => {
        if (!clock) return;
        clock.textContent = `${new Date().toISOString().slice(11, 19)} UTC`;
    };

    if (clock) {
        updateClock();
        window.setInterval(updateClock, 1000);
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (pageLoader) {
        const hideLoader = () => pageLoader.classList.add("is-hidden");
        if (reduced) {
            hideLoader();
        } else {
            window.addEventListener("load", () => window.setTimeout(hideLoader, 850), { once: true });
            window.setTimeout(hideLoader, 2400);
        }
    }
    if (title) {
        const titleText = "Trust first. Updates paused.";
        if (reduced) {
            title.textContent = titleText;
        } else {
            let index = 0;
            const typeTitle = () => {
                title.textContent = titleText.slice(0, index++);
                if (index <= titleText.length) window.setTimeout(typeTitle, 72);
            };
            typeTitle();
        }
    }

    if (toggle && details) {
        toggle.addEventListener("click", () => {
            const expanded = toggle.getAttribute("aria-expanded") === "true";
            toggle.setAttribute("aria-expanded", String(!expanded));
            details.hidden = expanded;
        });
    }

    document.querySelectorAll(".faq-list details").forEach((item) => {
        item.addEventListener("toggle", () => {
            if (!item.open || reduced) return;
            item.classList.remove("faq-opening");
            window.requestAnimationFrame(() => item.classList.add("faq-opening"));
        });
        item.addEventListener("animationend", () => item.classList.remove("faq-opening"));
    });

    const revealItems = document.querySelectorAll(".overview-reveal");
    if (reduced || !("IntersectionObserver" in window)) {
        revealItems.forEach((item) => item.classList.add("is-visible"));
    } else {
        const observer = new IntersectionObserver((entries, currentObserver) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                currentObserver.unobserve(entry.target);
            });
        }, { threshold: .18, rootMargin: "0px 0px -8% 0px" });
        revealItems.forEach((item) => observer.observe(item));
    }
})();
