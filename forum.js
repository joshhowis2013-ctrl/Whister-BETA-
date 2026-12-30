(function () {
  var config = window.WHISTER_FORUM || {};
  var API = config.apiBase || "https://forum-api.whisterbrowser.com";
  var SIGN_IN = config.signInUrl || "forum-login.html";

  function mountPreviewSignIn() {
    var host = document.getElementById("forum-preview-signin");
    if (!host || !config.preview || host.dataset.ready === "1") return;
    host.dataset.ready = "1";
    host.hidden = false;
    var form = document.createElement("form");
    form.className = "forum-form";
    var label = document.createElement("label");
    label.textContent = "Preview sign-in";
    var input = document.createElement("input");
    input.name = "display_name";
    input.required = true;
    input.placeholder = "Display name";
    var button = document.createElement("button");
    button.type = "submit";
    button.className = "forum-button primary";
    button.textContent = "Continue";
    form.append(label, input, button);
    var status = document.createElement("p");
    status.className = "forum-muted";
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      api("/api/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: input.value })
      }).then(function (payload) {
        rememberPreviewToken(payload && payload.token);
        if (payload && payload.user) markForumNamed(payload.user);
        status.textContent = "Signed in for this preview.";
        loadForumAccount();
      }).catch(function (error) {
        status.textContent = error.kind === "network"
          ? "Forum is launching soon."
          : (error.message || "Preview sign-in failed.");
      });
    });
    host.append(form, status);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function relativeTime(value) {
    var then = new Date(value).getTime();
    if (!then) return "";
    var delta = Math.round((Date.now() - then) / 1000);
    if (delta < 60) return "just now";
    if (delta < 3600) return Math.floor(delta / 60) + "m ago";
    if (delta < 86400) return Math.floor(delta / 3600) + "h ago";
    return Math.floor(delta / 86400) + "d ago";
  }

  function safeMarkdown(text) {
    var root = el("div", "forum-body");
    var source = String(text || "");
    var parts = source.split(/```/);
    parts.forEach(function (part, index) {
      if (index % 2 === 1) {
        var pre = el("pre");
        pre.appendChild(el("code", "", part.replace(/^\w*\n/, "")));
        root.appendChild(pre);
        return;
      }
      appendInline(root, part);
    });
    return root;
  }

  function appendInline(root, text) {
    var pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/g;
    var last = 0;
    var match;
    while ((match = pattern.exec(text))) {
      if (match.index > last) root.appendChild(document.createTextNode(text.slice(last, match.index)));
      var token = match[0];
      if (token.indexOf("**") === 0) root.appendChild(el("strong", "", token.slice(2, -2)));
      else if (token.charAt(0) === "*") root.appendChild(el("em", "", token.slice(1, -1)));
      else if (token.charAt(0) === "`") root.appendChild(el("code", "", token.slice(1, -1)));
      else {
        var linkMatch = token.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
        var anchor = el("a", "", linkMatch[1]);
        anchor.href = linkMatch[2];
        anchor.rel = "nofollow noopener ugc";
        anchor.target = "_blank";
        root.appendChild(anchor);
      }
      last = match.index + token.length;
    }
    if (last < text.length) root.appendChild(document.createTextNode(text.slice(last)));
  }

  function ForumError(kind, message) {
    this.kind = kind;
    this.message = message;
  }

  function previewToken() {
    try { return sessionStorage.getItem("whisterForumPreviewToken") || ""; } catch (error) { return ""; }
  }

  function rememberPreviewToken(token) {
    try {
      if (token) sessionStorage.setItem("whisterForumPreviewToken", token);
      else sessionStorage.removeItem("whisterForumPreviewToken");
    } catch (error) {}
  }

  async function api(path, options) {
    var response;
    var request = Object.assign({ credentials: "include", redirect: "manual" }, options || {});
    request.headers = Object.assign({}, request.headers || {});
    if (config.preview && previewToken() && !request.headers.Authorization) {
      request.headers.Authorization = "Bearer " + previewToken();
    }
    try {
      response = await fetch(API + path, request);
    } catch (error) {
      throw new ForumError("network", "The forum could not be reached.");
    }
    if (response.type === "opaqueredirect" || response.status === 0) {
      throw new ForumError("auth", "Sign in to continue.");
    }
    if (response.status === 401) throw new ForumError("auth", "Sign in to continue.");
    if (response.status === 429) throw new ForumError("rate", "Too many requests. Wait a moment and try again.");
    var type = response.headers.get("content-type") || "";
    if (!type.includes("application/json")) throw new ForumError("network", "The forum returned an unexpected response.");
    var payload = await response.json();
    if (response.status === 403) {
      var message = payload.error || "This account cannot use the forum right now.";
      throw new ForumError(/banned/i.test(message) ? "banned" : "error", message);
    }
    if (!response.ok) throw new ForumError("error", payload.error || "The forum request failed.");
    return payload;
  }

  function authorOf(item) {
    return (item && item.author) || {};
  }

  function authorHandle(item) {
    var author = authorOf(item);
    return author.handle || item.author_handle || item.author || "";
  }

  function authorName(item) {
    var author = authorOf(item);
    return author.display_name || authorHandle(item) || "member";
  }

  function authorBadges(item) {
    var author = authorOf(item);
    return author.badges || item.author_badges || item.badges || [];
  }

  var currentUser = null;

  function namedKey(user) {
    return "whisterForumNamed:" + (user && user.id ? user.id : "");
  }

  function needsForumName(user) {
    if (!user || !user.display_name) return true;
    try { return localStorage.getItem(namedKey(user)) !== "1"; } catch (error) { return false; }
  }

  function markForumNamed(user) {
    try { if (user && user.id) localStorage.setItem(namedKey(user), "1"); } catch (error) {}
  }

  function showLaunching(target) {
    target.replaceChildren();
    var box = el("div", "forum-state");
    box.appendChild(el("strong", "", "Forum is launching soon."));
    box.appendChild(el("p", "", "The community forum is not available yet. You can still talk with other Whister users on GitHub Discussions."));
    var link = el("a", "", "Discuss on GitHub");
    link.href = config.discussionsUrl;
    box.appendChild(link);
    target.appendChild(box);
  }

  function showError(target, error) {
    if (error && error.kind === "network") {
      showLaunching(target);
      return;
    }
    target.replaceChildren();
    var box = el("div", "forum-state");
    box.textContent = (error && error.message) || "Something went wrong.";
    if (error && error.kind === "auth") {
      var link = el("a", "", " Sign in");
      link.href = SIGN_IN + "?return=" + encodeURIComponent(location.href);
      box.appendChild(link);
    }
    target.appendChild(box);
  }

  function listOf(payload, key) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload[key])) return payload[key];
    return [];
  }

  async function loadHub() {
    var categoriesNode = document.getElementById("forum-categories");
    var threadsNode = document.getElementById("forum-threads");
    if (!categoriesNode || !threadsNode) return;
    categoriesNode.textContent = "Loading categories…";
    threadsNode.textContent = "Loading threads…";
    try {
      var categories = listOf(await api("/api/categories"), "categories");
      renderCategories(categoriesNode, categories);

      var params = new URLSearchParams(location.search);
      var category = params.get("category") || "";
      var sort = params.get("sort") || "latest";
      if (category) {
        var threadsPayload = await api("/api/threads?category=" + encodeURIComponent(category) + "&sort=" + encodeURIComponent(sort) + "&limit=20");
        renderThreads(threadsNode, listOf(threadsPayload, "threads"), threadsPayload.next_cursor || threadsPayload.cursor, category, sort);
      } else {
        renderThreads(threadsNode, await loadThreadsAcrossCategories(categories, sort), null);
      }
    } catch (error) {
      renderCategories(categoriesNode, FALLBACK_CATEGORIES);
      showError(threadsNode, error);
    }
  }

  var FALLBACK_CATEGORIES = [
    { name: "Announcements", slug: "announcements" },
    { name: "General", slug: "general" },
    { name: "Help & Support", slug: "help-support" },
    { name: "Feature Requests", slug: "feature-requests" },
    { name: "Bug Reports", slug: "bug-reports" },
    { name: "Show & Tell", slug: "show-and-tell" },
    { name: "Security", slug: "security" }
  ];

  function renderCategories(target, categories) {
    target.replaceChildren();
    if (!categories.length) {
      target.appendChild(el("p", "forum-state", "No categories yet."));
      return;
    }
    var catList = el("ul", "forum-list");
    categories.forEach(function (category) {
      var item = el("li");
      var link = el("a", "category-chip");
      link.href = "community.html?category=" + encodeURIComponent(category.slug || category.id || "");
      if (window.WhisterIcons) link.appendChild(window.WhisterIcons.icon(window.WhisterIcons.forumIconName(category)));
      link.appendChild(document.createTextNode(category.name || category.slug || "Category"));
      item.appendChild(link);
      if (category.description) item.appendChild(el("small", "", category.description));
      catList.appendChild(item);
    });
    target.appendChild(catList);
  }

  async function loadThreadsAcrossCategories(categories, sort) {
    var batches = await Promise.all(categories.map(function (category) {
      return api("/api/threads?category=" + encodeURIComponent(category.slug) + "&sort=" + encodeURIComponent(sort || "latest") + "&limit=20")
        .then(function (payload) { return listOf(payload, "threads"); })
        .catch(function () { return []; });
    }));
    var threads = [];
    batches.forEach(function (batch) { threads = threads.concat(batch); });
    threads.sort(function (left, right) {
      if (Boolean(left.pinned) !== Boolean(right.pinned)) return left.pinned ? -1 : 1;
      var leftTime = Date.parse(left.last_post_at || left.created_at || 0) || 0;
      var rightTime = Date.parse(right.last_post_at || right.created_at || 0) || 0;
      return rightTime - leftTime;
    });
    return threads.slice(0, 20);
  }

  function renderThreads(target, threads, cursor, category, sort) {
    target.replaceChildren();
    if (!threads.length) {
      target.appendChild(el("p", "forum-state", "No threads yet."));
      return;
    }
    var list = el("ul", "forum-list");
    threads.forEach(function (thread) {
      var item = el("li");
      var link = el("a", "", thread.title || "Untitled thread");
      link.href = "forum-thread.html?id=" + encodeURIComponent(thread.id);
      item.appendChild(link);
      item.appendChild(el("div", "forum-meta", [authorName(thread), relativeTime(thread.last_post_at || thread.updated_at || thread.created_at)].filter(Boolean).join(" · ")));
      item.appendChild(renderBadges(authorBadges(thread), 3));
      list.appendChild(item);
    });
    target.appendChild(list);
    if (cursor) {
      var more = el("button", "forum-button", "Load more");
      more.type = "button";
      more.addEventListener("click", async function () {
        more.disabled = true;
        try {
          var payload = await api("/api/threads?category=" + encodeURIComponent(category || "") + "&sort=" + encodeURIComponent(sort || "latest") + "&limit=20&cursor=" + encodeURIComponent(cursor));
          renderThreads(target, threads.concat(listOf(payload, "threads")), payload.next_cursor || payload.cursor, category, sort);
        } catch (error) {
          showError(target, error);
        }
      });
      target.appendChild(more);
    }
  }

  async function loadThread() {
    var target = document.getElementById("forum-thread");
    if (!target) return;
    var id = new URLSearchParams(location.search).get("id");
    if (!id) {
      target.textContent = "Missing thread id.";
      return;
    }
    target.textContent = "Loading thread…";
    try {
      try { currentUser = ((await api("/api/auth/me")).user) || null; } catch (error) { currentUser = null; }
      var payload = await api("/api/threads/" + encodeURIComponent(id));
      renderThread(target, payload);
    } catch (error) {
      showError(target, error);
    }
  }

  function renderThread(target, payload, existingPosts) {
    var thread = payload.thread || payload;
    var posts = existingPosts || listOf(payload, "posts");
    target.replaceChildren();
    target.appendChild(el("h1", "", thread.title || "Thread"));
    target.appendChild(el("p", "forum-meta", relativeTime(thread.created_at)));
    if (!posts.length) target.appendChild(el("p", "forum-state", "No posts yet."));
    posts.forEach(function (post) {
      var article = el("article", "forum-post" + (post.parent_id ? " reply" : ""));
      var author = el("a", "", authorName(post));
      author.href = "forum-user.html?handle=" + encodeURIComponent(authorHandle(post));
      article.appendChild(author);
      article.appendChild(renderBadges(authorBadges(post), 3));
      article.appendChild(el("span", "forum-meta", " · " + relativeTime(post.created_at)));
      article.appendChild(safeMarkdown(post.body || ""));
      var reactions = el("div", "forum-reactions");
      ["like", "helpful", "heart"].forEach(function (type) {
        var button = el("button", "forum-button", type);
        button.type = "button";
        button.addEventListener("click", function () {
          api("/api/auth/posts/" + encodeURIComponent(post.id) + "/reactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: type })
          }).catch(function (error) { showError(target, error); });
        });
        reactions.appendChild(button);
      });
      var report = el("button", "forum-button", "Report");
      report.type = "button";
      report.addEventListener("click", function () { openReport(post.id); });
      reactions.appendChild(report);
      if (post.can_edit || withinEditWindow(post)) {
        var edit = el("button", "forum-button", "Edit");
        edit.type = "button";
        edit.addEventListener("click", function () { editPost(post); });
        reactions.appendChild(edit);
      }
      article.appendChild(reactions);
      target.appendChild(article);
    });
    var cursor = payload.next_cursor || payload.cursor;
    if (cursor) {
      var more = el("button", "forum-button", "Load more replies");
      more.type = "button";
      more.addEventListener("click", async function () {
        var next = await api("/api/threads/" + encodeURIComponent(thread.id) + "?cursor=" + encodeURIComponent(cursor));
        renderThread(target, next, posts.concat(listOf(next, "posts")));
      });
      target.appendChild(more);
    }
    target.appendChild(replyForm(thread.id));
  }

  function withinEditWindow(post) {
    var created = new Date(post.created_at).getTime();
    var mine = post.mine || (currentUser && authorHandle(post) && authorHandle(post) === currentUser.handle);
    return created && Date.now() - created <= 30 * 60 * 1000 && mine && !post.removed;
  }

  function editPost(post) {
    var body = window.prompt("Edit your post", post.body || "");
    if (body == null) return;
    api("/api/auth/posts/" + encodeURIComponent(post.id), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: body })
    }).then(loadThread).catch(function (error) {
      showError(document.getElementById("forum-thread"), error);
    });
  }

  function openReport(postId) {
    var dialog = document.getElementById("forum-report");
    if (!dialog) return;
    dialog.hidden = false;
    dialog.dataset.postId = postId;
  }

  function replyForm(threadId) {
    var form = el("form", "forum-form");
    var area = el("textarea");
    area.required = true;
    area.rows = 4;
    area.placeholder = "Write a reply";
    var button = el("button", "forum-button primary", "Reply");
    button.type = "submit";
    form.append(area, turnstileSlot(), button);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      api("/api/auth/threads/" + encodeURIComponent(threadId) + "/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: area.value, turnstile_token: turnstileToken() })
      }).then(function () {
        loadForumAccount();
        return loadThread();
      }).catch(function (error) {
        showError(document.getElementById("forum-thread"), error);
      });
    });
    return form;
  }

  function turnstileSlot() {
    var slot = el("div", "forum-turnstile");
    if (!config.turnstileSiteKey) return slot;
    slot.dataset.sitekey = config.turnstileSiteKey;
    return slot;
  }

  function turnstileToken() {
    var input = document.querySelector("[name='cf-turnstile-response']");
    return input ? input.value : "";
  }

  async function loadNew() {
    var form = document.getElementById("forum-new-form");
    var status = document.getElementById("forum-new-status");
    var select = document.getElementById("forum-category");
    if (!form) return;
    try {
      var categories = listOf(await api("/api/categories"), "categories");
      categories.forEach(function (category) {
        var option = el("option", "", category.name || category.slug);
        option.value = category.slug || category.id;
        select.appendChild(option);
      });
    } catch (error) {
      showError(status, error);
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      api("/api/auth/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: select.value,
          title: form.title.value,
          body: form.body.value,
          turnstile_token: turnstileToken()
        })
      }).then(function (payload) {
        var id = (payload.thread && payload.thread.id) || payload.id;
        location.href = "forum-thread.html?id=" + encodeURIComponent(id);
      }).catch(function (error) { showError(status, error); });
    });
  }

  async function loadUser() {
    var target = document.getElementById("forum-user");
    if (!target) return;
    var handle = new URLSearchParams(location.search).get("handle");
    if (!handle) {
      target.textContent = "Missing handle.";
      return;
    }
    target.textContent = "Loading profile…";
    try {
      var payload = await api("/api/users/" + encodeURIComponent(handle));
      var user = payload.user || payload;
      target.replaceChildren();
      target.appendChild(el("h1", "", user.display_name || user.handle || handle));
      target.appendChild(el("p", "forum-meta", "@" + (user.handle || handle)));
      if (user.joined) target.appendChild(el("p", "forum-meta", "Joined " + relativeTime(user.joined)));
      if (user.post_count != null) target.appendChild(el("p", "forum-meta", user.post_count + " posts"));
      target.appendChild(renderBadges(user.badges || payload.badges || [], 0));
    } catch (error) {
      showError(target, error);
    }
  }

  async function loadMod() {
    var target = document.getElementById("forum-mod");
    if (!target) return;
    target.textContent = "Loading moderation queue…";
    try {
      var me = await api("/api/auth/me");
      var role = (me.user && me.user.role) || me.role;
      if (role !== "moderator" && role !== "admin") {
        target.textContent = "Moderator access is required.";
        return;
      }
      var reports = listOf(await api("/api/auth/admin/reports"), "reports");
      target.replaceChildren();
      target.appendChild(el("h1", "", "Moderation queue"));
      if (!reports.length) target.appendChild(el("p", "forum-state", "No open reports."));
      reports.forEach(function (report) {
        var card = el("article", "forum-card");
        card.appendChild(el("strong", "", report.reason || "report"));
        card.appendChild(safeMarkdown(report.details || report.post_body || ""));
        var hide = el("button", "forum-button", "Hide post");
        hide.type = "button";
        hide.addEventListener("click", function () {
          api("/api/auth/admin/posts/" + encodeURIComponent(report.post_id) + "/hide", { method: "POST" })
            .then(loadMod)
            .catch(function (error) { showError(target, error); });
        });
        card.appendChild(hide);
        target.appendChild(card);
      });
      if (role === "admin") target.appendChild(badgeAdminForm());
    } catch (error) {
      showError(target, error);
    }
  }

  function renderBadges(badges, limit) {
    var wrap = el("span", "forum-badges");
    var list = Array.isArray(badges) ? badges : [];
    var shown = limit > 0 ? list.slice(0, limit) : list;
    shown.forEach(function (badge) {
      var pill = el("span", "forum-badge");
      var rawColor = badge.colour || badge.color;
      var color = typeof rawColor === "string" && /^#[0-9a-fA-F]{3,8}$/.test(rawColor) ? rawColor : "#93c5fd";
      if (color.length === 7) {
        var red = parseInt(color.slice(1, 3), 16);
        var green = parseInt(color.slice(3, 5), 16);
        var blue = parseInt(color.slice(5, 7), 16);
        if ((red * 299 + green * 587 + blue * 114) / 1000 < 90) color = "#93c5fd";
      }
      var label = badge.name || badge.slug || "Badge";
      var tip = badge.description || label;
      pill.style.color = color;
      pill.title = tip;
      pill.setAttribute("aria-label", label + (badge.description ? ". " + badge.description : ""));
      if (window.WhisterIcons) pill.appendChild(window.WhisterIcons.icon(badge.icon || "chat"));
      pill.appendChild(document.createTextNode(label));
      wrap.appendChild(pill);
    });
    if (limit > 0 && list.length > limit) {
      var extra = list.slice(limit);
      var more = el("span", "forum-badge", "+" + extra.length);
      more.title = extra.map(function (badge) { return badge.name || badge.slug || "Badge"; }).join(", ");
      more.setAttribute("aria-label", extra.length + " more badges: " + more.title);
      wrap.appendChild(more);
    }
    return wrap;
  }

  function badgeAdminForm() {
    var form = el("form", "forum-form");
    form.appendChild(el("h2", "", "Manual badges"));
    var userId = el("input");
    userId.name = "user_id";
    userId.placeholder = "User id";
    userId.required = true;
    var slug = el("input");
    slug.name = "slug";
    slug.placeholder = "Badge slug";
    slug.required = true;
    var reason = el("input");
    reason.name = "reason";
    reason.placeholder = "Reason";
    reason.required = true;
    var award = el("button", "forum-button primary", "Award badge");
    award.type = "submit";
    var remove = el("button", "forum-button", "Remove badge");
    remove.type = "button";
    var status = el("p", "forum-muted");
    form.append(userId, slug, reason, award, remove, status);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      api("/api/auth/admin/users/" + encodeURIComponent(userId.value) + "/badges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slug.value, reason: reason.value })
      }).then(function () { status.textContent = "Badge awarded."; })
        .catch(function (error) { status.textContent = error.message || "Could not award that badge."; });
    });
    remove.addEventListener("click", function () {
      api("/api/auth/admin/users/" + encodeURIComponent(userId.value) + "/badges/" + encodeURIComponent(slug.value), {
        method: "DELETE"
      }).then(function () { status.textContent = "Badge removed."; })
        .catch(function (error) { status.textContent = error.message || "Could not remove that badge."; });
    });
    return form;
  }

  var FALLBACK_BADGES = [
    { slug: "admin", name: "Admin", icon: "shield", colour: "#b42318", description: "Forum administrator." },
    { slug: "moderator", name: "Moderator", icon: "gavel", colour: "#b54708", description: "Forum moderator." },
    { slug: "new-member", name: "New member", icon: "spark", colour: "#175cd3", description: "Joined in the last 7 days." },
    { slug: "first-post", name: "First post", icon: "pencil", colour: "#027a48", description: "Published a first forum post." },
    { slug: "regular", name: "Regular", icon: "repeat", colour: "#026aa2", description: "Published 10 or more posts." },
    { slug: "veteran", name: "Veteran", icon: "star", colour: "#6941c6", description: "Published 100 or more posts." },
    { slug: "helpful", name: "Helpful", icon: "heart-handshake", colour: "#c11574", description: "Received 10 or more helpful reactions." },
    { slug: "thread-starter", name: "Thread starter", icon: "flag", colour: "#344054", description: "Started a forum thread." },
    { slug: "early-adopter", name: "Early adopter", icon: "rocket", colour: "#0e7090", description: "Joined before 1 February 2027." },
    { slug: "whister-team", name: "Whister Team", icon: "badge-check", colour: "#101828", description: "Member of the Whister team." },
    { slug: "beta-tester", name: "Beta tester", icon: "flask", colour: "#3538cd", description: "Helped test Whister beta builds." },
    { slug: "contributor", name: "Contributor", icon: "users", colour: "#087443", description: "Made a lasting community contribution." },
    { slug: "security-researcher", name: "Security researcher", icon: "lock", colour: "#912018", description: "Reported a security issue responsibly." },
    { slug: "bug-hunter", name: "Bug hunter", icon: "bug", colour: "#93370d", description: "Filed a confirmed product bug." }
  ];

  async function loadBadgeExplainer() {
    var target = document.getElementById("forum-badges");
    if (!target) return;
    var badges = FALLBACK_BADGES;
    try {
      var payload = await api("/api/badges");
      var live = listOf(payload, "badges");
      if (live.length) badges = live;
    } catch (error) {}
    target.replaceChildren();
    badges.forEach(function (badge) {
      var card = el("article", "forum-card");
      card.appendChild(renderBadges([badge], 0));
      card.appendChild(el("p", "forum-muted", badge.description || ""));
      target.appendChild(card);
    });
  }

  function forumReturnUrl() {
    var params = new URLSearchParams(location.search);
    var requested = params.get("return") || params.get("return_to");
    if (requested) {
      try {
        var parsed = new URL(requested, location.origin);
        if (parsed.origin === location.origin && parsed.protocol === location.protocol) return parsed.href;
      } catch (error) {}
    }
    return new URL("community.html", location.href).href;
  }

  function productionAllowsReturn(url) {
    try {
      var parsed = new URL(url);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) return false;
      if (parsed.origin === "https://whisterbeta.whisterbrowser.com") return true;
      return /^[a-z0-9-]+-whisterbeta\.joshhowis2013\.workers\.dev$/i.test(parsed.hostname);
    } catch (error) {
      return false;
    }
  }

  function productionReturnUrl() {
    var target = forumReturnUrl();
    if (productionAllowsReturn(target)) return target;
    return "https://whisterbeta.whisterbrowser.com/community";
  }

  async function previewApiOnline() {
    if (!config.preview) return false;
    try {
      var response = await fetch(API + "/api/categories", { credentials: "include" });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  function showSignedIn(user) {
    var session = document.getElementById("forum-login-session");
    var name = document.getElementById("forum-login-name");
    var avatar = document.getElementById("forum-login-avatar");
    var proceed = document.getElementById("forum-login-continue");
    var signOut = document.getElementById("forum-login-signout");
    var already = document.getElementById("forum-login-already");
    if (!session || !name || !proceed || !signOut) return;
    var label = user.display_name || user.handle || "Member";
    name.textContent = label;
    if (avatar) avatar.textContent = label.slice(0, 1).toUpperCase();
    proceed.href = forumReturnUrl();
    if (config.preview) {
      signOut.href = "#";
      signOut.addEventListener("click", function (event) {
        event.preventDefault();
        rememberPreviewToken("");
        location.reload();
      });
    } else {
      signOut.href = API + "/cdn-cgi/access/logout";
    }
    session.hidden = false;
    if (already) already.hidden = true;
  }

  async function loadLogin() {
    var status = document.getElementById("forum-login-status");
    var link = document.getElementById("forum-login-link");
    var form = document.getElementById("forum-name-form");
    if (!status || !link) return;
    link.hidden = false;
    var previewOnline = config.preview ? await previewApiOnline() : false;
    if (config.preview && previewOnline) {
      mountPreviewSignIn();
      link.href = API + "/api/auth/login?return_to=" + encodeURIComponent(forumReturnUrl());
    } else {
      link.href = "https://forum-api.whisterbrowser.com/api/auth/login?return_to=" + encodeURIComponent(productionReturnUrl());
    }
    var already = document.getElementById("forum-login-already");
    var proceed = document.getElementById("forum-login-continue");
    if (proceed) proceed.href = forumReturnUrl();
    if (already) {
      var openForum = already.querySelector("a");
      if (openForum) openForum.href = forumReturnUrl();
    }
    try {
      var me = await api("/api/auth/me");
      var user = me.user || me;
      currentUser = user;
      if (needsForumName(user)) {
        status.textContent = "Choose your forum name to finish signing in.";
        if (form) {
          form.hidden = false;
          if (user.display_name) form.display_name.value = user.display_name;
          form.addEventListener("submit", function (event) {
            event.preventDefault();
            api("/api/auth/me/profile", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ display_name: form.display_name.value })
            }).then(function (payload) {
              markForumNamed((payload && payload.user) || user);
              location.href = forumReturnUrl();
            }).catch(function (error) { status.textContent = error.message || "Could not save that name."; });
          });
        }
        return;
      }
      showSignedIn(user);
      status.textContent = "";
    } catch (error) {
      status.textContent = error.kind === "auth" || error.kind === "network"
        ? "Sign in with your email to continue."
        : (error.message || "Sign in with your email to continue.");
    }
  }

  async function loadForumAccount() {
    var host = document.getElementById("forum-account");
    if (!host) return;
    try {
      var me = await api("/api/auth/me");
      var user = me.user || me;
      currentUser = user;
      if (needsForumName(user) && !/\/forum-login(?:\.html)?$/.test(location.pathname)) {
        location.href = SIGN_IN + "?return=" + encodeURIComponent(location.href);
        return;
      }
      host.hidden = false;
      host.replaceChildren();
      var avatar = el("span", "forum-avatar", (user.display_name || user.handle || "?").slice(0, 1).toUpperCase());
      var name = el("span", "", user.display_name || user.handle || "Member");
      var out = el("a", "", "Sign out");
      if (config.preview) {
        out.href = "#";
        out.addEventListener("click", function (event) {
          event.preventDefault();
          rememberPreviewToken("");
          location.reload();
        });
      } else {
        out.href = API + "/cdn-cgi/access/logout";
      }
      host.append(avatar, name, renderBadges(user.badges || me.badges || [], 3), out);
    } catch (error) {
      host.replaceChildren();
      host.hidden = false;
      var signIn = el("a", "forum-button", "Sign in");
      signIn.href = SIGN_IN + "?return=" + encodeURIComponent(location.href);
      host.appendChild(signIn);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (config.preview && !document.getElementById("forum-login-link")) {
      previewApiOnline().then(function (online) {
        if (online) mountPreviewSignIn();
      });
    }
    loadForumAccount();
    loadLogin();
    loadBadgeExplainer();
    loadHub();
    loadThread();
    loadNew();
    loadUser();
    loadMod();
    var reportForm = document.getElementById("forum-report-form");
    if (reportForm) {
      reportForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var dialog = document.getElementById("forum-report");
        api("/api/auth/posts/" + encodeURIComponent(dialog.dataset.postId) + "/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reportForm.reason.value, details: reportForm.details.value })
        }).then(function () { dialog.hidden = true; }).catch(function (error) {
          showError(document.getElementById("forum-thread"), error);
        });
      });
    }
  });
})();
