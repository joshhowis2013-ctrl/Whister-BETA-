const SECURITY_API = "https://security-api.whisterbrowser.com";
let incidents = [];

function reportOptInDiagnostic(errorCategory) {
    if (window.localStorage.getItem("whister.minimal-diagnostics") !== "true") return;
    const platform = /Mac/i.test(navigator.userAgent) ? "macos"
        : /Linux/i.test(navigator.userAgent) ? "linux"
            : /Win/i.test(navigator.userAgent) ? "windows" : "other";
    fetch(`${SECURITY_API}/api/diagnostics`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            consent: true,
            appVersion: "security-center-web",
            platform,
            errorCategory,
        }),
        keepalive: true,
    }).catch(() => {});
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[character]));
}

function severityClass(severity) {
    const key = String(severity || "").toLowerCase();
    return ["low", "medium", "high", "critical"].includes(key) ? `severity-${key}` : "severity-high";
}

function incidentUrl(incident) {
    if (incident.slug) {
        return `security-incident.html?incident=${encodeURIComponent(incident.slug)}`;
    }
    const slug = incident.title.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    return `security-incident.html?incident=${encodeURIComponent(`${incident.date}-${slug}`)}`;
}

function apiError(response, fallback) {
    const contentType = response.headers.get("content-type") || "";
    if (response.status === 401 || (response.redirected && /login|cdn-cgi\/access/.test(response.url))) {
        return new Error("You are not signed in. Open the security sign-in page and try again.");
    }
    if (!contentType.includes("application/json")) {
        return new Error("The security service returned an unexpected response. Retry the page.");
    }
    return response.json().then((result) =>
        new Error(result.error || fallback));
}

function statusLabel(status) {
    return status === "Resolved" ? "Fixed" : status;
}

function statusClass(status) {
    if (status === "Resolved") return "status-resolved";
    if (status === "Partially resolved") return "status-partial";
    return "status-open";
}

function updateIntegrityBanner() {
    const badge = document.getElementById("security-update-status");
    if (!badge) return;
    const incident = incidents.find((item) => item.slug === "2026-12-20-browser-update-manifest-signature-bypass-b141454c");
    if (!incident) return;
    const severity = incident.severity || "CRITICAL";
    const status = incident.status || "Partially resolved";
    badge.textContent = `${severity === "CRITICAL" ? "Critical" : severity} · ${status}`;
    badge.className = status === "Resolved" ? "status-resolved" : status === "Partially resolved" ? "status-partial" : "status-open";
}

function updateIncidentMetrics() {
    const openIncidents = incidents.filter((incident) => incident.status !== "Resolved");
    const highSeverity = openIncidents.filter((incident) =>
        incident.severity === "HIGH" || incident.severity === "CRITICAL");
    const openCount = document.getElementById("open-incident-count");
    const openFoot = document.getElementById("open-incident-foot");
    const totalCount = document.getElementById("total-incident-count");
    const totalFoot = document.getElementById("total-incident-foot");
    const logLink = document.getElementById("incident-log-link");
    if (openCount) openCount.textContent = String(openIncidents.length);
    if (openFoot) {
        openFoot.textContent = highSeverity.length
            ? `${highSeverity.length} high-severity · remediation active`
            : "No high-severity remediation currently active";
    }
    if (totalCount) totalCount.textContent = String(incidents.length);
    if (totalFoot) {
        const fixedCount = incidents.filter((incident) => incident.status === "Resolved").length;
        totalFoot.textContent = fixedCount
            ? `${fixedCount} fixed · live register`
            : "Live register";
    }
    if (logLink) logLink.textContent = `Open full log (${incidents.length}) →`;
    updateSeverityChart();
}

function updateSeverityChart() {
    const levels = {LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0};
    incidents.forEach((incident) => {
        if (Object.prototype.hasOwnProperty.call(levels, incident.severity)) levels[incident.severity] += 1;
    });
    const maximum = Math.max(1, ...Object.values(levels));
    Object.entries(levels).forEach(([level, count]) => {
        const key = level.toLowerCase();
        const bar = document.getElementById(`severity-${key}-bar`);
        const label = document.getElementById(`severity-${key}-count`);
        if (bar) bar.style.width = `${(count / maximum) * 100}%`;
        if (label) label.textContent = String(count);
    });
}

function renderIncidents(query = "") {
    const body = document.getElementById("incident-table-body");
    if (!body) return;
    const normalized = query.trim().toLowerCase();
    const matches = incidents.filter((incident) =>
        [incident.date, incident.title, incident.summary, incident.severity, incident.surface, incident.status]
            .join(" ").toLowerCase().includes(normalized));
    body.innerHTML = matches.length
        ? matches.map((incident) => `
            <tr>
                <td><time datetime="${escapeHtml(incident.date)}">${new Date(`${incident.date}T00:00:00Z`).toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "UTC"})}</time></td>
                <td><strong>${escapeHtml(incident.title)}</strong><small>${escapeHtml(incident.summary)}</small></td>
                <td><span class="${severityClass(incident.severity)}">${escapeHtml(incident.severity)}</span></td>
                <td>${escapeHtml(incident.surface).replace(" / ", "<br>")}</td>
                <td><span class="${statusClass(incident.status)}">${escapeHtml(statusLabel(incident.status))}</span></td>
                <td><a class="row-link" href="${incidentUrl(incident)}">Details →</a></td>
            </tr>`).join("")
        : `<tr><td colspan="6">No incidents match “${escapeHtml(query)}”.</td></tr>`;
}

window.addEventListener("DOMContentLoaded", () => {
    const loader = document.getElementById("security-loader");
    const dashboard = document.getElementById("security-dashboard");
    window.setTimeout(() => {
        loader?.classList.add("is-hidden");
        dashboard?.removeAttribute("aria-hidden");
        loadIncidents(new URLSearchParams(window.location.search).get("q") || "");
        loadRequests();
        document.getElementById("incident-search")?.addEventListener("input", (event) => {
            const query = event.target.value;
            const url = new URL(window.location.href);
            query ? url.searchParams.set("q", query) : url.searchParams.delete("q");
            window.history.replaceState({}, "", url);
            renderIncidents(query);
        });
        document.getElementById("security-log-form")?.addEventListener("submit", (event) => {
            event.preventDefault();
            createIncident(event.currentTarget);
        });
    }, 900);
});

async function loadIncidents(query) {
    const body = document.getElementById("incident-table-body");
    if (!body) return;
    try {
        const response = await fetch(`${SECURITY_API}/public/incidents${query ? `?q=${encodeURIComponent(query)}` : ""}`, {
            credentials: "include"
        });
        if (!response.ok) throw await apiError(response, "Could not retrieve incidents.");
        const result = await response.json();
        incidents = result.incidents || [];
        updateIncidentMetrics();
        updateIntegrityBanner();
        renderIncidents(query);
    } catch (error) {
        reportOptInDiagnostic("network");
        body.innerHTML = `<tr><td colspan="6">${escapeHtml(error.message || "Could not retrieve incidents.")}</td></tr>`;
    }
}

async function loadRequests() {
    const queue = document.getElementById("review-queue");
    const body = document.getElementById("request-table-body");
    if (!queue || !body) return;
    try {
        const response = await fetch(`${SECURITY_API}/api/incident-requests`, { credentials: "include" });
        if (response.status === 403 || response.status === 401) return;
        if (!response.ok) throw await apiError(response, "Could not retrieve report requests.");
        const result = await response.json();
        queue.hidden = false;
        const requests = result.requests || [];
        body.innerHTML = requests.length
            ? requests.map((item) => `
                <tr>
                    <td>${escapeHtml(item.date)}</td>
                    <td><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.summary)}</small></td>
                    <td><span class="severity-high">${escapeHtml(item.severity)}</span></td>
                    <td>${escapeHtml(item.submitted_by || "Unknown")}</td>
                    <td>${item.status === "Pending"
                        ? `<button class="row-link request-action" data-action="approve" data-id="${escapeHtml(item.id)}">Approve</button>
                           <button class="row-link request-action" data-action="reject" data-id="${escapeHtml(item.id)}">Reject</button>`
                        : escapeHtml(item.status)}</td>
                </tr>`).join("")
            : `<tr><td colspan="5">No report requests.</td></tr>`;
        body.querySelectorAll(".request-action").forEach((button) => {
            button.addEventListener("click", () => reviewRequest(button.dataset.id, button.dataset.action));
        });
    } catch {
        reportOptInDiagnostic("network");
        queue.hidden = true;
    }
}

async function reviewRequest(id, action) {
    const note = window.prompt(action === "approve" ? "Optional approval note:" : "Reason for rejection:");
    if (note === null) return;
    const response = await fetch(`${SECURITY_API}/api/incident-requests/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note })
    });
    if (!response.ok) {
        window.alert((await apiError(response, "Request review failed.")).message);
        return;
    }
    const result = await response.json();
    await loadRequests();
    if (result.slug) window.location.href = `security-incident.html?incident=${encodeURIComponent(result.slug)}`;
}

async function createIncident(formElement) {
    const form = new FormData(formElement);
    const submit = formElement.querySelector("button[type=submit]");
    submit.disabled = true;
    submit.textContent = "Submitting for review…";
    try {
        const response = await fetch(`${SECURITY_API}/api/incident-requests`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(form.entries()))
        });
        if (!response.ok) throw await apiError(response, "Incident could not be created.");
        const result = await response.json();
        if (result.slug) {
            window.location.href = `security-incident.html?incident=${encodeURIComponent(result.slug)}`;
            return;
        }
        window.alert("Your report was submitted. A Whister security administrator will review it before publication.");
        formElement.reset();
        submit.disabled = false;
        submit.textContent = "Submit for review →";
    } catch (error) {
        reportOptInDiagnostic("other");
        submit.disabled = false;
        submit.textContent = "Submit for review →";
        window.alert(error.message);
    }
}
