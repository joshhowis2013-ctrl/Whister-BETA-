(function () {
  var FALLBACK = {
    version: "4.0",
    name: "Whister Beta 4",
    windows_installer_url: "https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/download/4.0/WhisterAnimatedSetup-160.0.8171.2.exe",
    windows_installer_size: 263000178,
    macos_installer_url: null,
    release_url: "https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/tag/4.0"
  };

  function allowed(url) {
    if (!url || url.indexOf("https://") !== 0) return false;
    return url.indexOf("https://github.com/joshhowis2013-ctrl/Whister-Browser-Patches-/releases/download/") === 0
      || url.indexOf("https://github.com/joshhowis2013-ctrl/Whister-BETA-/releases/download/") === 0
      || url.indexOf("https://beta-updates.whisterbrowser.com/") === 0;
  }

  function formatSize(bytes) {
    if (!bytes) return "";
    return (bytes / (1024 * 1024)).toFixed(0) + " MB";
  }

  function apply(release) {
    var windowsUrl = allowed(release.windows_installer_url) ? release.windows_installer_url : FALLBACK.windows_installer_url;
    var version = release.version || FALLBACK.version;
    var label = "Download Whister " + (release.channel === "stable" ? version : "Beta " + version);
    var size = formatSize(release.windows_installer_size || FALLBACK.windows_installer_size);

    document.querySelectorAll("[data-release-windows]").forEach(function (node) {
      node.href = windowsUrl;
      if (node.hasAttribute("data-download")) node.setAttribute("data-download", windowsUrl);
      if (node.hasAttribute("data-release-label")) node.textContent = label + (size ? " · " + size : "");
    });

    var macUrl = release.macos_installer_url;
    document.querySelectorAll("[data-release-macos]").forEach(function (node) {
      if (macUrl && allowed(macUrl)) {
        node.href = macUrl;
        node.removeAttribute("aria-disabled");
        node.textContent = "Download for macOS" + (release.macos_installer_size ? " · " + formatSize(release.macos_installer_size) : "");
      } else {
        node.href = release.release_url || FALLBACK.release_url;
        node.textContent = "macOS build coming soon";
      }
    });

    document.querySelectorAll("[data-release-version]").forEach(function (node) {
      node.textContent = version;
    });
    document.querySelectorAll("[data-release-filename]").forEach(function (node) {
      node.textContent = windowsUrl.split("/").pop();
    });

    window.WHISTER_WINDOWS_INSTALLER = windowsUrl;
  }

  apply(FALLBACK);
  fetch("/releases/latest.json", { cache: "no-store" })
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (data) {
      if (!data) return;
      var release = data.beta || data.stable;
      if (release) apply(release);
    })
    .catch(function () {});
})();
