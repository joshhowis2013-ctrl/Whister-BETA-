(function () {
  var paths = {
    qa: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v5A2.5 2.5 0 0 1 16.5 14H11l-4 3v-3H7.5A2.5 2.5 0 0 1 5 11.5v-5Zm7 1.2c0-.8.6-1.4 1.5-1.4s1.5.6 1.5 1.4c0 .6-.3 1-.9 1.3-.5.3-.7.5-.7 1v.3h-1.3v-.4c0-.9.4-1.4 1.1-1.8.4-.2.5-.4.5-.7 0-.3-.2-.5-.5-.5s-.5.2-.5.5H12Zm.2 4.6h1.4V14h-1.4v-1.7Z",
    ideas: "M9 18h6v1.5H9V18Zm1.2-2.2h3.6c.2-1.2.8-1.8 1.6-2.6A4.2 4.2 0 0 0 12 5.2a4.2 4.2 0 0 0-3.4 8c.8.8 1.4 1.4 1.6 2.6Z",
    show: "M12 3.5 13.7 8l4.8.4-3.6 3.1 1.1 4.7L12 13.8 7.9 16.2 9 11.5 5.5 8.4 10.3 8 12 3.5Z",
    general: "M4 6.5A2.5 2.5 0 0 1 6.5 4h7A2.5 2.5 0 0 1 16 6.5V8h1.5A2.5 2.5 0 0 1 20 10.5v4A2.5 2.5 0 0 1 17.5 17H16l-3 2.4V17H10.5A2.5 2.5 0 0 1 8 14.5V14H6.5A2.5 2.5 0 0 1 4 11.5v-5Z",
    announcements: "M4 10v4h2.2L11 17.5V6.5L6.2 10H4Zm9.2-2.2 1.1 1.1a3.2 3.2 0 0 1 0 4.2l-1.1 1.1-1-1 1.1-1.1a1.7 1.7 0 0 0 0-2.2l-1.1-1.1 1-1Z",
    polls: "M5 18V10h3v8H5Zm5.5 0V6h3v12h-3ZM16 18v-5h3v5h-3Z",
    help: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v5A2.5 2.5 0 0 1 16.5 14H11l-4 3v-3H7.5A2.5 2.5 0 0 1 5 11.5v-5Z",
    feature: "M9 18h6v1.5H9V18Zm1.2-2.2h3.6c.2-1.2.8-1.8 1.6-2.6A4.2 4.2 0 0 0 12 5.2a4.2 4.2 0 0 0-3.4 8c.8.8 1.4 1.4 1.6 2.6Z",
    bug: "M8 9h8v6.5A3.5 3.5 0 0 1 12.5 19h-1A3.5 3.5 0 0 1 8 15.5V9Zm1-3 1.2 1.6h3.6L15 6M5 11h3m8 0h3M5 15h3m8 0h3",
    security: "M12 3.5 19 6.2v5.1c0 4.2-2.8 7.2-7 8.7-4.2-1.5-7-4.5-7-8.7V6.2L12 3.5Z"
  };

  function icon(name) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "category-icon");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", paths[name] || paths.general);
    path.setAttribute("fill", name === "bug" ? "none" : "currentColor");
    if (name === "bug") {
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.6");
      path.setAttribute("stroke-linecap", "round");
    }
    svg.appendChild(path);
    return svg;
  }

  function forumIconName(category) {
    var key = String((category && (category.slug || category.name)) || "").toLowerCase();
    if (key.indexOf("security") !== -1) return "security";
    if (key.indexOf("bug") !== -1) return "bug";
    if (key.indexOf("feature") !== -1 || key.indexOf("idea") !== -1) return "feature";
    if (key.indexOf("help") !== -1 || key.indexOf("support") !== -1 || key.indexOf("question") !== -1) return "help";
    return "general";
  }

  window.WhisterIcons = { icon: icon, forumIconName: forumIconName };
})();
