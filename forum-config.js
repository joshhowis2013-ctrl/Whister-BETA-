(function () {
  var preview = /-whisterbeta\.joshhowis2013\.workers\.dev$/.test(location.hostname);
  window.WHISTER_FORUM = {
    preview: preview,
    apiBase: preview
      ? "https://whister-forum-preview.joshhowis2013.workers.dev"
      : "https://forum-api.whisterbrowser.com",
    turnstileSiteKey: "",
    discussionsUrl: "https://github.com/joshhowis2013-ctrl/Whister-BETA-/discussions",
    signInUrl: "security-login.html"
  };
})();
