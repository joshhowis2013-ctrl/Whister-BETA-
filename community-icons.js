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
    security: "M12 3.5 19 6.2v5.1c0 4.2-2.8 7.2-7 8.7-4.2-1.5-7-4.5-7-8.7V6.2L12 3.5Z",
    shield: "M12 3.5 19 6.2v5.1c0 4.2-2.8 7.2-7 8.7-4.2-1.5-7-4.5-7-8.7V6.2L12 3.5Z",
    gavel: "M14.5 4.5 19 9l-2 2-4.5-4.5 2-2ZM4 18.5 11.5 11l2 2L6 20.5 4 18.5Z",
    star: "M12 3.5 13.7 8l4.8.4-3.6 3.1 1.1 4.7L12 13.8 7.9 16.2 9 11.5 5.5 8.4 10.3 8 12 3.5Z",
    sprout: "M12 20V11m0 0c0-3 2-5 5-5-1 3-2.5 4.5-5 5Zm0 1c0-2.5-1.8-4.5-4.5-4.5C8.2 14 10 15.5 12 16Z",
    pencil: "M5 16.5 15.5 6l2.5 2.5L7.5 19H5v-2.5Z",
    flame: "M12 3.5c2 3 1 4.5 1 6 1.5-.5 3-2 3-2 1.5 2.5 1 6.5-1.5 8.2A5 5 0 0 1 7 14c0-3 2.2-4.8 3.2-7.2.4 1.2.8 2 1.8 2.7Z",
    crown: "M4 16.5 6.5 8l3.2 4L12 6.5 14.3 12l3.2-4L20 16.5H4Z",
    "heart-hand": "M12 19s-6-3.6-6-7.2A3.2 3.2 0 0 1 12 9a3.2 3.2 0 0 1 6 2.8C18 15.4 12 19 12 19Z",
    check: "M5 12.5 9.5 17 19 7.5",
    chat: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v5A2.5 2.5 0 0 1 16.5 14H11l-4 3v-3H7.5A2.5 2.5 0 0 1 5 11.5v-5Z",
    rocket: "M12 3.5c3 2.2 4.5 5.5 4.5 8.5L12 16.5 7.5 12C7.5 9 9 5.7 12 3.5ZM9 16.5 7 20l3-1.2M15 16.5 17 20l-3-1.2",
    whister: "M5 6h2.2l1.6 7.2L11 6h2l2.2 7.2L16.8 6H19l-3.2 12h-2.2L12 11.2 10.4 18H8.2L5 6Z",
    flask: "M9 4h6M10 4v5l-4.5 8.2A2 2 0 0 0 7.3 20h9.4a2 2 0 0 0 1.8-2.8L14 9V4",
    code: "M8 8 4.5 12 8 16M16 8l3.5 4L16 16M13.2 6l-2.4 12",
    lock: "M8 11V8a4 4 0 0 1 8 0v3M7 11h10v8H7v-8Z",
    "shield-check": "M12 3.5 19 6.2v5.1c0 4.2-2.8 7.2-7 8.7-4.2-1.5-7-4.5-7-8.7V6.2L12 3.5Zm-2.2 8.2 1.8 1.8 3.6-3.8",
    spark: "M12 20V11m0 0c0-3 2-5 5-5-1 3-2.5 4.5-5 5Zm0 1c0-2.5-1.8-4.5-4.5-4.5C8.2 14 10 15.5 12 16Z",
    repeat: "M12 3.5c2 3 1 4.5 1 6 1.5-.5 3-2 3-2 1.5 2.5 1 6.5-1.5 8.2A5 5 0 0 1 7 14c0-3 2.2-4.8 3.2-7.2.4 1.2.8 2 1.8 2.7Z",
    "heart-handshake": "M12 19s-6-3.6-6-7.2A3.2 3.2 0 0 1 12 9a3.2 3.2 0 0 1 6 2.8C18 15.4 12 19 12 19Z",
    flag: "M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v5A2.5 2.5 0 0 1 16.5 14H11l-4 3v-3H7.5A2.5 2.5 0 0 1 5 11.5v-5Z",
    "badge-check": "M5 6h2.2l1.6 7.2L11 6h2l2.2 7.2L16.8 6H19l-3.2 12h-2.2L12 11.2 10.4 18H8.2L5 6Z",
    users: "M8 8 4.5 12 8 16M16 8l3.5 4L16 16M13.2 6l-2.4 12"
  };

  function icon(name) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "category-icon");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", paths[name] || paths.general);
    var stroke = name === "bug" || name === "check" || name === "code" || name === "users" || name === "flask" || name === "rocket" || name === "sprout" || name === "spark";
    path.setAttribute("fill", stroke ? "none" : "currentColor");
    if (stroke) {
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.6");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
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
    if (key.indexOf("announce") !== -1) return "announcements";
    if (key.indexOf("show") !== -1) return "show";
    return "general";
  }

  window.WhisterIcons = { icon: icon, forumIconName: forumIconName };
})();
