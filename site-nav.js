(function () {
  var nav = document.querySelector("header .nav-links, .navbar .nav-links");
  if (!nav) return;

  if (!document.getElementById("site-nav-toggle-style")) {
    var style = document.createElement("style");
    style.id = "site-nav-toggle-style";
    style.textContent = ".nav-toggle{display:none}";
    document.head.insertBefore(style, document.head.firstChild);
  }

  if (!nav.id) nav.id = "site-nav-links";

  var host = nav.closest(".nav-inner, .navbar, header") || nav.parentElement;
  var button = document.createElement("button");
  button.type = "button";
  button.className = "nav-toggle";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", nav.id);
  button.setAttribute("aria-label", "Open menu");
  button.innerHTML = '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>';

  function setOpen(open) {
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }

  button.addEventListener("click", function () {
    setOpen(button.getAttribute("aria-expanded") !== "true");
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      button.focus();
    }
  });

  if (host) {
    var actions = host.querySelector(":scope > .nav-actions, :scope > .nav-right");
    if (actions) host.insertBefore(button, actions);
    else host.appendChild(button);
  }
})();
