const SECURITY_API = "https://security-api.whisterbrowser.com";
let incidents = [];

function incidentUrl(incident) {
    if (incident.slug) {
        return `security-incident.html?incident=${encodeURIComponent(incident.slug)}`;
    }
    const slug = incident.title.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    return `security-incident.html?incident=${encodeURIComponent(`${incident.date}-${slug}`)}`;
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
                <td><time datetime="${incident.date}">${new Date(`${incident.date}T00:00:00Z`).toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "UTC"})}</time></td>
                <td><strong>${incident.title}</strong><small>${incident.summary}</small></td>
                <td><span class="severity-high">${incident.severity}</span></td>
                <td>${incident.surface.replace(" / ", "<br>")}</td>
                <td><span class="status-partial">${incident.status}</span></td>
                <td><a class="row-link" href="${incidentUrl(incident)}">Details →</a></td>
            </tr>`).join("")
        : `<tr><td colspan="6">No incidents match “${query}”.</td></tr>`;
}

window.addEventListener("DOMContentLoaded", () => {
    const loader = document.getElementById("security-loader");
    const dashboard = document.getElementById("security-dashboard");
    window.setTimeout(() => {
        loader?.classList.add("is-hidden");
        dashboard?.removeAttribute("aria-hidden");
        loadIncidents(new URLSearchParams(window.location.search).get("q") || "");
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
        const response = await fetch(`${SECURITY_API}/api/incidents${query ? `?q=${encodeURIComponent(query)}` : ""}`, {
            credentials: "include"
        });
        if (!response.ok) throw new Error(response.status === 401 ? "Sign in through the security account to view incidents." : "Could not retrieve incidents.");
        const result = await response.json();
        incidents = result.incidents || [];
        renderIncidents(query);
    } catch (error) {
        body.innerHTML = `<tr><td colspan="6">${error.message}</td></tr>`;
    }
}

async function createIncident(formElement) {
    const form = new FormData(formElement);
    const submit = formElement.querySelector("button[type=submit]");
    submit.disabled = true;
    submit.textContent = "Creating secure record…";
    try {
        const response = await fetch(`${SECURITY_API}/api/incidents`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(form.entries()))
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Incident could not be created.");
        window.location.href = `security-incident.html?incident=${encodeURIComponent(result.slug)}`;
    } catch (error) {
        submit.disabled = false;
        submit.textContent = "Create incident URL →";
        window.alert(error.message);
    }
}
