(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scenes = [
    { path: 'private', phrase: 'Private by default.' },
    { path: 'yours', phrase: 'Your search, your engine.' },
    { path: 'fast', phrase: 'Built on Chromium.' },
    { path: 'simple', phrase: 'Settings that make sense.' }
  ];

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function setPhrase(el, phrase, state) {
    el.replaceChildren();
    phrase.split(/\s+/).forEach(function (word, index) {
      var span = document.createElement('span');
      span.className = 'home-phrase-word' + (state ? ' ' + state : '');
      span.style.setProperty('--i', String(index));
      span.textContent = word;
      el.appendChild(span);
      if (index < phrase.split(/\s+/).length - 1) {
        el.appendChild(document.createTextNode(' '));
      }
    });
  }

  function initHomeTyping() {
    var urlEl = document.getElementById('typing-text');
    var phraseEl = document.getElementById('mockup-display-phrase');
    if (!urlEl || !phraseEl) { return; }

    if (reduceMotion) {
      urlEl.textContent = scenes[0].path;
      phraseEl.textContent = scenes[0].phrase;
      return;
    }

    var index = 0;

    function type(text, i, done) {
      urlEl.textContent = text.slice(0, i);
      if (i < text.length) {
        setTimeout(function () { type(text, i + 1, done); }, 90);
      } else {
        done();
      }
    }

    function erase(i, done) {
      urlEl.textContent = urlEl.textContent.slice(0, i);
      if (i > 0) {
        setTimeout(function () { erase(i - 1, done); }, 45);
      } else {
        done();
      }
    }

    function reveal(phrase, done) {
      setPhrase(phraseEl, phrase, '');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          phraseEl.querySelectorAll('.home-phrase-word').forEach(function (word) {
            word.classList.add('is-in');
          });
          var words = phrase.split(/\s+/).length;
          setTimeout(done, 520 + words * 90);
        });
      });
    }

    function hide(done) {
      var words = phraseEl.querySelectorAll('.home-phrase-word');
      if (!words.length) { done(); return; }
      words.forEach(function (word) {
        word.classList.remove('is-in');
        word.classList.add('is-out');
      });
      setTimeout(done, 480);
    }

    function cycle() {
      var scene = scenes[index];
      phraseEl.replaceChildren();
      type(scene.path, 0, function () {
        reveal(scene.phrase, function () {
          setTimeout(function () {
            hide(function () {
              erase(scene.path.length, function () {
                index = (index + 1) % scenes.length;
                setTimeout(cycle, 280);
              });
            });
          }, 1800);
        });
      });
    }

    setTimeout(cycle, 600);
  }

  function initTestimonial() {
    var card = document.querySelector('body.home .testimonial-card');
    if (!card) { return; }
    if (reduceMotion || !('IntersectionObserver' in window)) {
      card.classList.add('is-revealed');
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        card.classList.add('is-revealed');
        io.disconnect();
      }
    }, { threshold: 0.35 });
    io.observe(card);
  }

  function formatSize(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes <= 0) { return ''; }
    return (bytes / (1024 * 1024)).toFixed(0) + ' MB';
  }

  function formatDate(value) {
    if (!value) { return ''; }
    var date = new Date(value);
    if (isNaN(date.getTime())) { return String(value); }
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC'
    });
  }

  function chromiumFromUrl(url) {
    if (!url) { return ''; }
    var match = String(url).match(/WhisterAnimatedSetup-([0-9.]+)\.exe$/i);
    return match ? match[1] : '';
  }

  function setFact(name, value) {
    var el = document.querySelector('[data-status="' + name + '"]');
    if (el && value) { el.textContent = value; }
  }

  function initStatusFacts() {
    if (!document.querySelector('[data-status]')) { return; }
    fetch('/releases/latest.json', { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var beta = data && data.beta;
        if (!beta) { return; }
        setFact('version', beta.version ? 'Beta ' + beta.version : '');
        setFact('published', formatDate(beta.published_at));
        setFact('size', formatSize(beta.windows_installer_size));
        setFact('sha256', beta.windows_installer_sha256);
        setFact('chromium', chromiumFromUrl(beta.windows_installer_url));
        setFact('windows', beta.windows_installer_url ? 'Windows 10 and 11' : 'Windows download unavailable');
        setFact('macos', beta.macos_installer_url ? 'macOS download available' : 'Coming soon');
        var releaseLink = document.querySelector('[data-status-link="release"]');
        if (releaseLink && typeof beta.release_url === 'string' && beta.release_url.indexOf('https://') === 0) {
          releaseLink.setAttribute('href', beta.release_url);
        }
      })
      .catch(function () {});
  }

  function initChecksumCopy() {
    var button = document.getElementById('home-copy-sha');
    var value = document.querySelector('[data-status="sha256"]');
    if (!button || !value) { return; }
    button.addEventListener('click', function () {
      var text = value.textContent || '';
      function done() {
        button.textContent = 'Copied';
        setTimeout(function () { button.textContent = 'Copy'; }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
        return;
      }
      done();
    });
  }

  function initDesignSwitch() {
    document.querySelectorAll('[data-home-design]').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = button.getAttribute('data-home-design') === 'classic' ? 'classic' : 'new';
        try { localStorage.setItem('whisterHomeDesign', next); } catch (e) {}
        window.location.reload();
      });
    });
  }

  function initLightbox() {
    var gallery = document.querySelector('.home-gallery');
    if (!gallery) { return; }
    var buttons = Array.prototype.slice.call(gallery.querySelectorAll('.home-gallery-open'));
    if (!buttons.length) { return; }

    var overlay = document.createElement('div');
    overlay.className = 'home-lightbox';
    overlay.hidden = true;

    var dialog = document.createElement('div');
    dialog.className = 'home-lightbox-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'home-lightbox-caption');

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'home-lightbox-close';
    closeBtn.setAttribute('aria-label', 'Close picture');
    closeBtn.textContent = '×';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'home-lightbox-prev';
    prevBtn.setAttribute('aria-label', 'Previous picture');
    prevBtn.textContent = '‹';

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'home-lightbox-next';
    nextBtn.setAttribute('aria-label', 'Next picture');
    nextBtn.textContent = '›';

    var figure = document.createElement('figure');
    var image = document.createElement('img');
    var caption = document.createElement('figcaption');
    caption.id = 'home-lightbox-caption';
    figure.appendChild(image);
    figure.appendChild(caption);

    dialog.appendChild(closeBtn);
    dialog.appendChild(prevBtn);
    dialog.appendChild(figure);
    dialog.appendChild(nextBtn);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    var index = 0;
    var lastFocus = null;

    function items() {
      return buttons.map(function (button) {
        var img = button.querySelector('img');
        var fig = button.closest('figure');
        var cap = fig ? fig.querySelector('figcaption') : null;
        return {
          src: img ? img.getAttribute('src') : '',
          alt: img ? img.getAttribute('alt') : '',
          caption: cap ? cap.textContent : ''
        };
      });
    }

    function show(nextIndex) {
      var list = items();
      index = (nextIndex + list.length) % list.length;
      image.src = list[index].src;
      image.alt = list[index].alt;
      caption.textContent = list[index].caption;
    }

    function focusables() {
      return [closeBtn, prevBtn, nextBtn];
    }

    function open(nextIndex, opener) {
      lastFocus = opener || document.activeElement;
      show(nextIndex);
      overlay.hidden = false;
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }

    function close() {
      overlay.classList.remove('is-open');
      overlay.hidden = true;
      document.body.style.overflow = '';
      if (lastFocus && typeof lastFocus.focus === 'function') { lastFocus.focus(); }
    }

    buttons.forEach(function (button, buttonIndex) {
      button.addEventListener('click', function () { open(buttonIndex, button); });
    });

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function () { show(index - 1); });
    nextBtn.addEventListener('click', function () { show(index + 1); });
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) { close(); }
    });

    document.addEventListener('keydown', function (event) {
      if (!overlay.classList.contains('is-open')) { return; }
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        show(index - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        show(index + 1);
      } else if (event.key === 'Tab') {
        var nodes = focusables();
        var current = nodes.indexOf(document.activeElement);
        event.preventDefault();
        if (event.shiftKey) {
          nodes[(current <= 0 ? nodes.length : current) - 1].focus();
        } else {
          nodes[(current + 1) % nodes.length].focus();
        }
      }
    });
  }

  ready(function () {
    initDesignSwitch();
    if (!document.documentElement.classList.contains('home-new')) { return; }
    initHomeTyping();
    initTestimonial();
    initStatusFacts();
    initChecksumCopy();
    initLightbox();
  });
})();
