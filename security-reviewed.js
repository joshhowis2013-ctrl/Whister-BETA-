const SECURITY_LAST_REVIEWED = "Dec 29, 2026";

document.querySelectorAll("[data-security-reviewed]").forEach((element) => {
    element.textContent = `Last reviewed ${SECURITY_LAST_REVIEWED}`;
});

document.querySelectorAll("[data-security-monitoring]").forEach((element) => {
    element.textContent = `Monitoring active · last activity ${SECURITY_LAST_REVIEWED}`;
});
