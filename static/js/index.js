window.HELP_IMPROVE_VIDEOJS = false;

var INTERP_BASE = "./static/interpolation/stacked";
var NUM_INTERP_FRAMES = 240;

var interp_images = [];
function preloadInterpolationImages() {
  for (var i = 0; i < NUM_INTERP_FRAMES; i++) {
    var path = INTERP_BASE + '/' + String(i).padStart(6, '0') + '.jpg';
    interp_images[i] = new Image();
    interp_images[i].src = path;
  }
}

function setInterpolationImage(i) {
  var image = interp_images[i];
  image.ondragstart = function() { return false; };
  image.oncontextmenu = function() { return false; };
  $('#interpolation-image-wrapper').empty().append(image);
}


function initBeforeAfterSlider(container) {
  if (!container) return;

  var before = container.querySelector('.bal-before');
  var beforeInset = container.querySelector('.bal-before-inset');
  var handle = container.querySelector('.bal-handle');
  var afterMedia = container.querySelector('.bal-after video, .bal-after img');
  var beforeVideo = container.querySelector('.bal-before-inset video');
  var afterVideo = container.querySelector('.bal-after video');

  var isDragging = false;

  function setPosition(pct) {
    pct = Math.max(0, Math.min(100, pct));
    before.style.width = pct + '%';
    beforeInset.style.width = container.offsetWidth + 'px';
    handle.style.left = pct + '%';
  }

  function getClientX(e) {
    return e.touches ? e.touches[0].clientX : e.clientX;
  }

  function onMove(e) {
    if (!isDragging) return;
    var rect = container.getBoundingClientRect();
    setPosition(((getClientX(e) - rect.left) / rect.width) * 100);
  }

  function onUp() { isDragging = false; }
  function onDown(e) { isDragging = true; e.preventDefault(); }

  container.addEventListener('mousedown', onDown);
  container.addEventListener('touchstart', onDown, { passive: false });
  document.addEventListener('mousemove', onMove);
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('mouseup', onUp);
  document.addEventListener('touchend', onUp);

  window.addEventListener('resize', function() { setPosition(50); });

  function init() {
    beforeInset.style.width = container.offsetWidth + 'px';
    setPosition(50);
  }

  init();  // lay out immediately (also works while media is missing)
  if (afterMedia && afterMedia.tagName === 'IMG') {
    if (afterMedia.complete) { init(); } else { afterMedia.addEventListener('load', init); }
  } else if (afterMedia) {
    if (afterMedia.readyState >= 1) { init(); } else { afterMedia.addEventListener('loadedmetadata', init); }
  }

  // Keep the two videos in this slider in sync (resync if they drift > 0.1s).
  if (beforeVideo && afterVideo) {
    afterVideo.addEventListener('timeupdate', function() {
      if (Math.abs(beforeVideo.currentTime - afterVideo.currentTime) > 0.1) {
        beforeVideo.currentTime = afterVideo.currentTime;
      }
    });
  }
}

$(document).ready(function() {
    // Check for click events on the navbar burger icon
    $(".navbar-burger").click(function() {
      // Toggle the "is-active" class on both the "navbar-burger" and the "navbar-menu"
      $(".navbar-burger").toggleClass("is-active");
      $(".navbar-menu").toggleClass("is-active");

    });

    var options = {
			slidesToScroll: 1,
			slidesToShow: 3,
			loop: true,
			infinite: true,
			autoplay: false,
			autoplaySpeed: 3000,
    }

		// Initialize all div with carousel class
    var carousels = bulmaCarousel.attach('.carousel', options);

    // Loop on each carousel initialized
    for(var i = 0; i < carousels.length; i++) {
    	// Add listener to  event
    	carousels[i].on('before:show', state => {
    		console.log(state);
    	});
    }

    // Access to bulmaCarousel instance of an element
    var element = document.querySelector('#my-element');
    if (element && element.bulmaCarousel) {
    	// bulmaCarousel instance is available as element.bulmaCarousel
    	element.bulmaCarousel.on('before-show', function(state) {
    		console.log(state);
    	});
    }

    /*var player = document.getElementById('interpolation-video');
    player.addEventListener('loadedmetadata', function() {
      $('#interpolation-slider').on('input', function(event) {
        console.log(this.value, player.duration);
        player.currentTime = player.duration / 100 * this.value;
      })
    }, false);*/
    if (document.getElementById('interpolation-slider')) {
      preloadInterpolationImages();
      $('#interpolation-slider').on('input', function(event) {
        setInterpolationImage(this.value);
      });
      setInterpolationImage(0);
      $('#interpolation-slider').prop('max', NUM_INTERP_FRAMES - 1);
    }

    bulmaSlider.attach();

    // Initialise every before/after comparison slider on the page.
    document.querySelectorAll('.bal-container-small').forEach(initBeforeAfterSlider);

})

// ---------- Diagonal before/after slider ----------
// The divider is a slanted line; dragging moves it so it passes through the pointer.
function initDiagSlider(el) {
  var slant = parseFloat(el.dataset.slant || '0.05');
  var pos = parseFloat(el.dataset.start || '0.5');  // x of the line at mid-height (0..1)
  var dragging = false, touched = false;

  function render() {
    el.style.setProperty('--top', ((pos - slant) * 100) + '%');
    el.style.setProperty('--bot', ((pos + slant) * 100) + '%');
    el.style.setProperty('--mid', (pos * 100) + '%');
    var line = el.querySelector('.ds-line line');
    line.setAttribute('x1', (pos - slant) * 100);
    line.setAttribute('x2', (pos + slant) * 100);
    el.setAttribute('aria-valuenow', Math.round(pos * 100));
  }
  function setFromPointer(e) {
    var r = el.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width;
    var y = (e.clientY - r.top) / r.height;
    // line x at height y is (pos - slant) + 2*slant*y; solve for pos so it hits the pointer
    pos = x + slant - 2 * slant * Math.min(1, Math.max(0, y));
    pos = Math.min(1 + slant, Math.max(-slant, pos));
    render();
  }

  el.addEventListener('pointerdown', function (e) {
    dragging = true; touched = true;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    setFromPointer(e);
  });
  el.addEventListener('pointermove', function (e) { if (dragging) setFromPointer(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
    el.addEventListener(t, function () { dragging = false; });
  });
  el.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      touched = true;
      pos += (e.key === 'ArrowLeft' ? -0.03 : 0.03);
      pos = Math.min(1 + slant, Math.max(-slant, pos));
      render(); e.preventDefault();
    }
  });

  // Small "wiggle" the first time the slider scrolls into view, hinting that it can be dragged.
  if ('IntersectionObserver' in window &&
      !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var start = pos, t0 = null, dur = 1400;
      function step(ts) {
        if (touched) return;
        if (t0 === null) t0 = ts;
        var t = Math.min(1, (ts - t0) / dur);
        pos = start + 0.06 * Math.sin(t * Math.PI * 2) * (1 - t);
        render();
        if (t < 1) requestAnimationFrame(step);
      }
      setTimeout(function () { requestAnimationFrame(step); }, 400);
    }, { threshold: 0.6 });
    io.observe(el);
  }

  el.setAttribute('aria-valuemin', 0);
  el.setAttribute('aria-valuemax', 100);
  render();
}

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.diag-slider').forEach(initDiagSlider);
});

// ---------- Scene viewer ----------
// One <video> per render mode of the current scene, stacked on top of each other.
// Switching modes seeks the new video to the current time of the old one and only
// shows it once it is playing, so the orbit continues without a jump.
function initSceneViewer(root) {
  var scenes = root.dataset.scenes.split(',');
  var modes = root.dataset.modes.split(',').map(function (m) {
    var p = m.split(':'); return { key: p[0], label: p[1] };
  });
  var nInputs = parseInt(root.dataset.numInputs || '8', 10);
  var stage = root.querySelector('.sv-stage');
  var sceneBar = root.querySelector('.sv-scenes');
  var modeBar = root.querySelector('.sv-modes');
  var inputs = root.querySelector('.sv-inputs');

  var scene = scenes[0], mode = modes[0].key;
  var videos = {};          // mode -> <video> for the current scene
  var current = null;       // visible <video>
  var inView = false, started = false, switchToken = 0;

  function videoSrc(s, m) { return 'static/videos/results/' + s + '/' + m + '.mp4'; }
  function imgBase(s) { return 'static/images/results/' + s + '/'; }

  function makeVideo(m) {
    var v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.src = videoSrc(scene, m);
    stage.appendChild(v);
    videos[m] = v;
    return v;
  }
  function once(el, ev) {
    return new Promise(function (res) { el.addEventListener(ev, res, { once: true }); });
  }
  function ready(v) { return v.readyState >= 1 ? Promise.resolve() : once(v, 'loadedmetadata'); }
  function safePlay(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  function show(m) {
    var token = ++switchToken;
    var target = videos[m] || makeVideo(m);
    var prev = current;
    if (target === prev) return;
    stage.classList.add('is-loading');
    ready(target).then(function () {
      if (token !== switchToken) return;
      var t = prev ? prev.currentTime : 0;
      if (Math.abs(target.currentTime - t) > 0.05) {
        target.currentTime = t;
        return once(target, 'seeked');
      }
    }).then(function () {
      if (token !== switchToken) return;
      if (inView) safePlay(target);
      // resync once more now that the new video is ready (old one kept running meanwhile)
      if (prev && Math.abs(target.currentTime - prev.currentTime) > 0.1) target.currentTime = prev.currentTime;
      target.classList.add('is-visible');
      stage.classList.remove('is-loading');
      Object.keys(videos).forEach(function (k) {
        if (videos[k] !== target) { videos[k].classList.remove('is-visible'); videos[k].pause(); }
      });
      current = target;
    });
  }

  function loadScene(s) {
    scene = s;
    switchToken++;
    Object.keys(videos).forEach(function (k) {
      var v = videos[k]; v.pause(); v.removeAttribute('src'); v.load(); v.remove();
    });
    videos = {}; current = null;
    sceneBar.querySelectorAll('.sv-scene').forEach(function (b) {
      var on = b.dataset.scene === s;
      b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on);
    });
    inputs.innerHTML = '';
    for (var i = 1; i <= nInputs; i++) {
      var a = document.createElement('a');
      a.href = imgBase(s) + 'input_' + i + '.jpg'; a.target = '_blank'; a.rel = 'noopener';
      var img = document.createElement('img');
      img.src = a.href; img.loading = 'lazy'; img.alt = 'Input view ' + i;
      a.appendChild(img); inputs.appendChild(a);
    }
    if (started) show(mode);
  }

  // build scene thumbnails
  scenes.forEach(function (s, i) {
    var b = document.createElement('button');
    b.className = 'sv-scene'; b.type = 'button'; b.dataset.scene = s;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-label', 'Scene ' + (i + 1));
    var img = document.createElement('img');
    img.src = imgBase(s) + 'thumb.jpg'; img.alt = 'Scene ' + (i + 1); img.loading = 'lazy';
    b.appendChild(img);
    b.addEventListener('click', function () { if (s !== scene) loadScene(s); });
    sceneBar.appendChild(b);
  });
  // build mode buttons
  modes.forEach(function (m) {
    var b = document.createElement('button');
    b.className = 'button'; b.type = 'button'; b.textContent = m.label;
    b.dataset.mode = m.key;
    b.addEventListener('click', function () {
      mode = m.key;
      modeBar.querySelectorAll('.button').forEach(function (x) {
        x.classList.toggle('is-active', x.dataset.mode === mode);
        x.setAttribute('aria-pressed', x.dataset.mode === mode);
      });
      if (started) show(mode);
    });
    modeBar.appendChild(b);
  });
  modeBar.querySelector('.button').classList.add('is-active');

  loadScene(scene);

  // Only start downloading video when the viewer is near the screen; pause when off-screen.
  function start() { if (!started) { started = true; show(mode); } }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) { start(); if (current) safePlay(current); }
      else if (current) current.pause();
    }, { rootMargin: '200px 0px' }).observe(stage);
  } else { inView = true; start(); }
}

document.addEventListener('DOMContentLoaded', function () {
  var sv = document.getElementById('scene-viewer');
  if (sv) initSceneViewer(sv);
});
