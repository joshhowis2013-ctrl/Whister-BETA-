(function () {
  var config = window.WHISTER_FORUM || {};
  var API = config.apiBase || "https://forum-api.whisterbrowser.com";
  var SIGN_IN = config.signInUrl || "security-login.html";

  function mountPreviewSignIn() {
    var host = document.getElementById("forum-preview-signin");
    if (!host || !config.preview) return;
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
      }).then(function () {
        status.textContent = "Signed in for this preview.";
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

  async function api(path, options) {
    var response;
    try {
      response = await fetch(API + path, Object.assign({ credentials: "include", redirect: "manual" }, options || {}));
    } catch (error) {
      throw new ForumError("network", "The forum could not be reached.");
    }
    if (response.type === "opaqueredirect" || response.status === 0) {
      throw new ForumError("auth", "Sign in to continue.");
    }
    if (response.status === 401) throw new ForumError("auth", "Sign in to continue.");
    if (response.status === 403) throw new ForumError("banned", "This account cannot use the forum right now.");
    if (response.status === 429) throw new ForumError("rate", "Too many requests. Wait a moment and try again.");
    var type = response.headers.get("content-type") || "";
    if (!type.includes("application/json")) throw new ForumError("network", "The forum returned an unexpected response.");
    var payload = await response.json();
    if (!response.ok) throw new ForumError("error", payload.error || "The forum request failed.");
    return payload;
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
      link.href = SIGN_IN;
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
      var threadsPayload = await api("/api/threads?sort=latest&limit=20");
      var threads = listOf(threadsPayload, "threads");
      renderCategories(categoriesNode, categories);

      var params = new URLSearchParams(location.search);
      var category = params.get("category") || "";
      var sort = params.get("sort") || "latest";
      if (category || sort !== "latest") {
        threadsPayload = await api("/api/threads?category=" + encodeURIComponent(category) + "&sort=" + encodeURIComponent(sort) + "&limit=20");
        threads = listOf(threadsPayload, "threads");
      }
      renderThreads(threadsNode, threads, threadsPayload.next_cursor || threadsPayload.cursor);
    } catch (error) {
      renderCategories(categoriesNode, FALLBACK_CATEGORIES);
      showError(threadsNode, error);
    }
  }

  var FALLBACK_CATEGORIES = [
    { name: "Help & Support", slug: "help-support" },
    { name: "Feature Requests", slug: "feature-requests" },
    { name: "Bug Reports", slug: "bug-reports" },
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

  function renderThreads(target, threads, cursor) {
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
      item.appendChild(el("div", "forum-meta", [thread.author_handle || thread.author || "", relativeTime(thread.updated_at || thread.created_at)].filter(Boolean).join(" · ")));
      list.appendChild(item);
    });
    target.appendChild(list);
    if (cursor) {
      var more = el("button", "forum-button", "Load more");
      more.type = "button";
      more.addEventListener("click", async function () {
        more.disabled = true;
        try {
          var params = new URLSearchParams(location.search);
          var payload = await api("/api/threads?category=" + encodeURIComponent(params.get("category") || "") + "&sort=" + encodeURIComponent(params.get("sort") || "latest") + "&limit=20&cursor=" + encodeURIComponent(cursor));
          renderThreads(target, threads.concat(listOf(payload, "threads")), payload.next_cursor || payload.cursor);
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
      var author = el("a", "", post.author_handle || post.author || "member");
      author.href = "forum-user.html?handle=" + encodeURIComponent(post.author_handle || post.author || "");
      article.appendChild(author);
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
    return created && Date.now() - created <= 30 * 60 * 1000 && post.mine;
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
      }).then(loadThread).catch(function (error) {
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
      var threads = listOf(payload, "threads");
      if (!threads.length) target.appendChild(el("p", "forum-state", "No public threads yet."));
      else renderThreads(target, threads);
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
      if (role !== "mod" && role !== "admin") {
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
    } catch (error) {
      showError(target, error);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    mountPreviewSignIn();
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
