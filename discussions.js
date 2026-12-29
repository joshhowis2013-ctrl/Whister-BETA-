(function () {
  var target = document.getElementById("discussions-latest");
  if (!target) return;
  var cacheKey = "whister.discussions.latest";
  var cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null"); } catch (error) {}
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    render(cached.items);
    return;
  }
  fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      query: "query { repository(owner: \"joshhowis2013-ctrl\", name: \"Whister-BETA-\") { discussions(first: 5, orderBy: {field: UPDATED_AT, direction: DESC}) { nodes { title url updatedAt category { name } } } } }"
    })
  }).then(function (response) {
    return response.ok ? response.json() : null;
  }).then(function (payload) {
    var nodes = payload && payload.data && payload.data.repository && payload.data.repository.discussions.nodes;
    if (!nodes) throw new Error("unavailable");
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), items: nodes })); } catch (error) {}
    render(nodes);
  }).catch(function () {
    target.textContent = "Latest discussions could not be loaded. Open GitHub Discussions to see the current threads.";
  });

  function render(items) {
    target.replaceChildren();
    if (!items.length) {
      target.textContent = "No discussions yet.";
      return;
    }
    var list = document.createElement("ul");
    items.forEach(function (item) {
      var row = document.createElement("li");
      var link = document.createElement("a");
      link.href = item.url;
      link.rel = "noopener noreferrer";
      link.textContent = item.title || "Discussion";
      var meta = document.createElement("small");
      meta.textContent = (item.category && item.category.name) || "";
      row.append(link, meta);
      list.appendChild(row);
    });
    target.appendChild(list);
  }
})();
