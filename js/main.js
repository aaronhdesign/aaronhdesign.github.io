/* ============================================
   Aaron Howard — Portfolio
   Smooth scroll, load-in reveals, scroll reveals, live clock
   ============================================ */

(function () {
  "use strict";

  /* ---------------- Smooth scroll (Lenis) ---------------- */

  var lenis = null;

  function initLenis() {
    if (typeof Lenis === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    lenis = new Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.2
    });
    window.__lenis = lenis; // lets js/work.js pause scrolling while its lightbox is open

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  /* ---------------- Hero video: expand + parallax on scroll ---------------- */
  /* As the hero scrolls past, the video both drifts (parallax — moves at a
     different rate than the page, for depth) and slowly zooms in (expand).
     Progress is measured over the hero's own height, so the effect fully
     plays out exactly as the hero itself scrolls out of view, then holds.
     Wired to Lenis's scroll event when it's running, but doesn't depend on
     Lenis existing — previously this whole effect lived inside initLenis()
     and silently never ran at all if the Lenis CDN script failed to load;
     now it always has at least a native-scroll fallback. */

  function initHeroVideoParallax() {
    var hero = document.getElementById("hero");
    var video = document.querySelector(".hero-bg-video");
    if (!hero || !video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var heroHeight = hero.offsetHeight || window.innerHeight;
    var ticking = false;

    var BASE_SCALE = 1.06;   // matches the video's resting CSS scale (no gaps at the edges)
    var MAX_SCALE_ADD = 0.34; // grows up to ~1.4x by the time the hero has scrolled fully past
    var MAX_SHIFT = 140;      // px of parallax drift at full progress

    function apply(scrollY) {
      var y = scrollY || 0;
      var progress = Math.min(Math.max(y / heroHeight, 0), 1);
      var scale = BASE_SCALE + progress * MAX_SCALE_ADD;
      var shift = progress * MAX_SHIFT;
      video.style.transform = "translateY(" + shift + "px) scale(" + scale + ")";
      ticking = false;
    }

    function onScroll(scrollY) {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { apply(scrollY); });
    }

    if (lenis) {
      lenis.on("scroll", function (e) { onScroll(e.scroll || window.scrollY); });
    } else {
      window.addEventListener("scroll", function () { onScroll(window.scrollY); }, { passive: true });
    }

    window.addEventListener("resize", debounce(function () {
      heroHeight = hero.offsetHeight || window.innerHeight;
    }, 150));

    apply(window.scrollY || 0);
  }

  /* ---------------- Live local-time clock ---------------- */

  function startClock() {
    var el = document.getElementById("clock");
    if (!el) return;

    function tick() {
      var d = new Date();
      var h = d.getHours();
      var m = d.getMinutes();
      var ampm = h >= 12 ? "PM" : "AM";
      h = h % 12;
      if (h === 0) h = 12;
      var mm = m < 10 ? "0" + m : "" + m;
      el.textContent = h + ":" + mm + " " + ampm;
    }

    tick();
    setInterval(tick, 1000 * 15);
  }

  /* ---------------- Hero title line reveal ---------------- */

  function prepHeroTitle() {
    var lines = document.querySelectorAll(".hero-title-line");
    lines.forEach(function (line, i) {
      var text = line.textContent;
      line.textContent = "";
      var inner = document.createElement("span");
      inner.className = "char-inner";
      inner.style.setProperty("--char-delay", (0.35 + i * 0.12) + "s");
      // Each word gets its own span so CSS can stack them on phones
      // ("Aaron" over "Howard"); fitHeroTitle() then sizes the text so
      // the widest word fills the width.
      text.trim().split(/\s+/).forEach(function (word, w) {
        if (w) inner.appendChild(document.createTextNode(" "));
        var span = document.createElement("span");
        span.className = "hero-word";
        span.textContent = word;
        inner.appendChild(span);
      });
      line.appendChild(inner);
    });
  }

  function revealHeroTitle() {
    document.querySelectorAll(".hero-title-line").forEach(function (line) {
      line.classList.add("is-visible");
    });
  }

  /* ---------------- Fit hero title to the full column width ---------------- */
  /* Rather than guessing a font-size that happens to reach the edges, measure
     the text's natural width and scale the font-size so it always spans
     exactly the full width of its grid column(s) — on every breakpoint, for
     any name. */

  function fitHeroTitle() {
    var h1 = document.getElementById("hero-title");
    if (!h1) return;
    var inner = h1.querySelector(".char-inner");
    if (!inner) return;

    var targetWidth = h1.clientWidth;
    if (!targetWidth) return;

    // Reset to a neutral baseline first so repeated calls (e.g. on resize)
    // don't compound rounding error from a previously-fit size.
    h1.style.fontSize = "100px";

    var naturalWidth = inner.scrollWidth;
    if (!naturalWidth) return;

    var newSize = 100 * (targetWidth / naturalWidth);
    h1.style.fontSize = newSize + "px";
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, wait);
    };
  }

  /* ---------------- Generic reveal-on-load (hero) ---------------- */

  function revealHeroOnLoad() {
    var els = document.querySelectorAll(".hero [data-reveal], .toc-nav[data-reveal]");
    els.forEach(function (el, i) {
      el.style.setProperty("--reveal-delay", (0.05 + i * 0.06) + "s");
      // trigger on next frame so the transition actually runs
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          el.classList.add("is-visible");
        });
      });
    });
  }

  /* ---------------- Scroll-triggered reveals (below the fold) ---------------- */

  function initScrollReveals() {
    var els = document.querySelectorAll(".reveal[data-reveal-scroll]");
    if (!els.length || typeof IntersectionObserver === "undefined") return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    els.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------- Lock the nav CTA pill to its rest-state width ---------------- */
  /* The pill's hover animation is supposed to keep the outer button the same
     width while the black arrow badge grows to fill the space the label
     vacates (see the .nav-cta rules in style.css). That only works if the
     pill has a fixed width to grow *inside of* — left as `width: auto`, the
     whole button shrinks the instant the label collapses (nothing left to
     flex into), which reads as a jarring snap/glitch instead of a smooth
     expand. So on load (and on resize, since font metrics + text width can
     shift the natural size), measure the pill's own natural content width
     and freeze it with an inline style, the same "measure then fix" approach
     already used for the hero title in fitHeroTitle() above. */

  function lockNavCtaWidth() {
    // .nav-cta is now reused for every "pill + badge" button on the page
    // (the nav's own "Get In Touch" plus each skill card's "View Work"),
    // so this locks all of them, not just the first.
    document.querySelectorAll(".nav-cta").forEach(function (cta) {
      cta.style.width = "auto";
      var natural = cta.getBoundingClientRect().width;
      if (natural) cta.style.width = natural + "px";
    });
  }

  /* ---------------- Skill cards: scroll-parallax background ---------------- */
  /* Ported from the Hanza template's Portfolio case-study cards (see the CSS
     comment above .skills-showcase for the extraction details). Each card's
     .skill-card-bg is oversized (130% tall, -15% top) and clipped by
     .skill-card-bg-clip's overflow:hidden — this just translates that
     oversized layer up/down as the card transits the viewport, so it drifts
     at a different rate than the card's own content (the actual parallax),
     clipped cleanly at the card's edges the whole time. Progress is 0 when
     the card's top edge is at the bottom of the viewport (just entering) and
     1 when its bottom edge reaches the top of the viewport (just leaving),
     so the drift is centered on the card's full transit through the screen
     rather than tied to absolute page scroll position. */

  function initSkillCardsParallax() {
    var cards = document.querySelectorAll(".skill-card");
    if (!cards.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var MAX_SHIFT = 100; // px of drift from one end of a card's transit to the other — stays
                          // inside the .skill-card-bg's 15%-oversize headroom on each edge,
                          // so it never exposes empty space at the top/bottom while clipped
    var ticking = false;

    function apply() {
      var vh = window.innerHeight;
      cards.forEach(function (card) {
        var bg = card.querySelector(".skill-card-bg");
        if (!bg) return;
        var rect = card.getBoundingClientRect();
        var total = vh + rect.height;
        var progress = total ? (vh - rect.top) / total : 0;
        progress = Math.min(Math.max(progress, 0), 1);
        var shift = (progress - 0.5) * MAX_SHIFT * 2;
        bg.style.transform = "translateY(" + shift.toFixed(1) + "px)";
      });
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(apply);
    }

    if (lenis) {
      lenis.on("scroll", onScroll);
    } else {
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    window.addEventListener("resize", debounce(apply, 150));
    apply();
  }

  /* ---------------- Liquid-dissolve hover (skill card thumbnails) ----------------
     A small WebGL crossfade: on hover, the resting image (image A) eases out
     to the left while a second image (image B) eases in from the right, and
     the seam between them isn't a hard vertical line -- it's pushed around by
     a value-noise field so it reads as an organic, liquid-ish melt rather than
     a mechanical wipe. Mouse-leave runs the same animation in reverse.

     Deliberately hand-rolled, dependency-free WebGL1 (no three.js/ogl) so it
     doesn't add another external script to the page -- this site already
     learned the hard way that CDN scripts (Lenis) can be blocked and need a
     fallback, so the fewer of those, the better. */

  function initLiquidHoverCanvases() {
    var canvases = document.querySelectorAll("[data-liquid-hover]");
    if (!canvases.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      console.log("[liquid-hover] skipped: OS/browser has prefers-reduced-motion on");
      return;
    }

    var VERT_SRC = [
      "attribute vec2 a_pos;",
      "varying vec2 v_uv;",
      "void main() {",
      "  v_uv = a_pos * 0.5 + 0.5;",
      "  gl_Position = vec4(a_pos, 0.0, 1.0);",
      "}"
    ].join("\n");

    var FRAG_SRC = [
      // highp matters here, not just for looks: the hash below multiplies
      // coordinates by ~44000 inside a sin(), and mediump (the default on
      // a lot of real GPUs/drivers -- Windows+ANGLE in particular) doesn't
      // have enough precision to keep that continuous. The visible result
      // is neighboring pixels rounding to the same hash value in bands,
      // i.e. exactly the "looks like squares" artifact instead of noise.
      "precision highp float;",
      "varying vec2 v_uv;",
      "uniform sampler2D u_imageA;",
      "uniform sampler2D u_imageB;",
      "uniform vec2 u_canvasSize;",
      "uniform vec2 u_imageASize;",
      "uniform vec2 u_imageBSize;",
      "uniform float u_progress;", // 0 = all A, 1 = all B, already eased in JS

      // cheap value noise -- no texture lookup needed, just a hash + smooth interpolation
      "float hash(vec2 p) {",
      "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);",
      "}",
      "float noise(vec2 p) {",
      "  vec2 i = floor(p);",
      "  vec2 f = fract(p);",
      "  float a = hash(i);",
      "  float b = hash(i + vec2(1.0, 0.0));",
      "  float c = hash(i + vec2(0.0, 1.0));",
      "  float d = hash(i + vec2(1.0, 1.0));",
      "  vec2 u = f * f * (3.0 - 2.0 * f);",
      "  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;",
      "}",

      // fbm: stacks a few octaves of the noise above at rising frequency /
      // falling amplitude for finer, more organic texture than one octave
      // alone gives.
      "float fbm(vec2 p) {",
      "  float sum = 0.0;",
      "  float amp = 0.55;",
      "  float freq = 1.0;",
      "  for (int i = 0; i < 4; i++) {",
      "    sum += noise(p * freq) * amp;",
      "    freq *= 2.15;",
      "    amp *= 0.55;",
      "  }",
      "  return sum;",
      "}",

      // Full fbm (multiple octaves) for the seam shape now that we know
      // the earlier "looks like squares" complaint was actually the
      // fractal-glass source image's own baked-in ribbing, not this --
      // a single flat octave was reading as too plain/simple ("just a
      // swipe"). Mild anisotropy (x frequency > y) keeps some vertical
      // elongation without going full picket-fence.
      "float dripNoise(vec2 uv) {",
      "  return fbm(vec2(uv.x * 3.2, uv.y * 2.0));",
      "}",
      // Sparse, low-frequency field that's near 0 almost everywhere and
      // spikes toward 1 in a few places -- these spikes are *where* a
      // long drip tendril reaches out from the seam, instead of every
      // point along the seam dripping equally (which is what made it
      // look like a uniform comb).
      "float dripSpikes(vec2 uv) {",
      "  float v = noise(vec2(uv.x * 3.4 + 1.7, uv.y * 0.6));",
      "  return pow(clamp(v, 0.0, 1.0), 4.0);",
      "}",
      "float grainNoise(vec2 uv) {",
      "  return fbm(uv * vec2(10.0, 9.0) + 12.3);",
      "}",
      // True per-pixel dither -- deliberately NOT smoothed/interpolated
      // like the noise functions above, just a raw hash per pixel-ish
      // cell. This is the actual "dither" texture: it breaks the mask's
      // edge up into fine, stippled grain instead of one clean
      // anti-aliased curve, which is a big part of what makes a liquid
      // dissolve read as liquid rather than a wipe with a wobbly edge.
      // cellScale is anisotropic on purpose -- a lower x factor than y
      // means each dither cell is wider than it is tall, stretching the
      // grain out horizontally instead of it reading as square pixels.
      "float ditherNoise(vec2 uv, vec2 canvasSize) {",
      "  vec2 cellScale = vec2(0.24, 0.6);",
      "  return hash(floor(uv * canvasSize * cellScale) + 91.7);",
      "}",
      // Standard 2D rotation, used to give the dither grain a slight
      // swirl instead of staying purely horizontal/vertical.
      "vec2 rotate(vec2 p, float a) {",
      "  float s = sin(a);",
      "  float c = cos(a);",
      "  return vec2(p.x * c - p.y * s, p.x * s + p.y * c);",
      "}",

      // background-size:cover equivalent -- keeps each image un-stretched
      // regardless of the canvas's aspect ratio vs. the image's own.
      "vec2 coverUv(vec2 uv, vec2 canvasSize, vec2 texSize) {",
      "  float canvasAspect = canvasSize.x / canvasSize.y;",
      "  float texAspect = texSize.x / texSize.y;",
      "  vec2 ratio = vec2(",
      "    min(canvasAspect / texAspect, 1.0),",
      "    min(texAspect / canvasAspect, 1.0)",
      "  );",
      "  return vec2(",
      "    uv.x * ratio.x + (1.0 - ratio.x) * 0.5,",
      "    uv.y * ratio.y + (1.0 - ratio.y) * 0.5",
      "  );",
      "}",

      "void main() {",
      "  vec2 uv = v_uv;",
      "  float p = u_progress;",

      // slide: A drifts left as p climbs to 1, B arrives from the right --
      // implemented by shifting *sample* position, which moves the visible
      // content the opposite way.
      "  float slide = 0.32;",
      "  vec2 uvA = uv + vec2(p * slide, 0.0);",
      "  vec2 uvB = uv - vec2((1.0 - p) * slide, 0.0);",

      // liquid seam: per-pixel threshold wobbled by dripNoise, so the
      // reveal line is a wide, uneven liquid boundary rather than a thin
      // hard edge. edgeWidth/maxNoise bound how far the seam can wander
      // so `expand` below can fully cancel it out at rest.
      //
      // IMPORTANT: this is (1.0 - uv.x), not uv.x. B slides in from the
      // right (see the slide block above), so the reveal has to *start*
      // on the right and sweep left to match it -- using uv.x directly
      // made the seam sweep left-to-right while the images visibly moved
      // the other way, which is what read as "goes the wrong direction."
      "  float n = dripNoise(uv);",
      "  float edgeWidth = 0.16;",
      "  float maxNoise = 0.55;", // dripNoise(...) output range with the amp/octave settings above
      "  float seamX = (1.0 - uv.x) + (n - 0.5) * maxNoise;",

      // Force exact, uniform rest states: at p=0 every pixel must show
      // 100% image A with zero warp, at p=1 100% image B, regardless of
      // where the noisy seamX happens to fall (including past the edges
      // of the canvas, where seamX can wander below 0 or above 1). Without
      // this, the bit of seam/warp math that pokes past [0,1] shows up as
      // permanent soft blur/bleed along the sides even when not hovering.
      // Remapping p onto a wider [-expand, 1+expand] range before the
      // comparisons below guarantees the endpoints clear every possible
      // seamX +/- edgeWidth, so both effects are fully off until the
      // pointer actually starts a transition.",
      "  float expand = edgeWidth + maxNoise * 0.5 + 0.05;",
      "  float pWide = p * (1.0 + 2.0 * expand) - expand;",

      "  float mixFactor = smoothstep(seamX - edgeWidth, seamX + edgeWidth, pWide);",
      "  float edgeProxWide = 1.0 - smoothstep(0.0, edgeWidth * 6.0, abs(pWide - seamX));",
      "  float edgeProximity = 1.0 - smoothstep(0.0, edgeWidth * 1.8, abs(pWide - seamX));",

      // The dither step: without it, mixFactor above is a perfectly
      // smooth anti-aliased gradient and the whole effect reads as "wipe
      // with a wavy edge" no matter how wide/warped it is -- clean edges
      // always look like a wipe. Perturbing the mask itself with raw
      // per-pixel grain, strongest right at the seam, breaks that clean
      // line into stippled, dissolving texture instead. This is the
      // actual displacement-dither mask.
      //
      // Rotating the sample point before reading the dither grain gives
      // it a slight swirl rather than staying grid-aligned. The angle
      // itself comes from a coarse, smooth noise field (not a constant),
      // so the twist direction/amount drifts gently from region to
      // region instead of rigidly rotating the whole grain pattern.
      "  float twistAngle = (dripNoise(uv * 0.5 + 3.0) - 0.5) * 0.6;",
      "  vec2 ditherUv = rotate(uv - 0.5, twistAngle) + 0.5;",
      "  float dither = ditherNoise(ditherUv, u_canvasSize) - 0.5;",
      "  mixFactor = clamp(mixFactor + dither * edgeProximity * 1.05, 0.0, 1.0);",

      // Most of the seam gets only a light Y-biased wobble (edgeProximity,
      // narrow). dripSpikes picks out a handful of x-columns to instead
      // pull *much* further and *further out* from the seam than the rest
      // (edgeProxWide, a much wider falloff) -- those are the long
      // tendrils reaching down into the other image, same as the
      // reference. Without this split every column drips the same small
      // amount and it reads as a uniform ribbed texture instead of a few
      // real drips among mostly-clean edges.
      "  float spike = dripSpikes(uv) * edgeProxWide;",
      "  float g = grainNoise(uv);",
      // Every term here is multiplied by edgeProximity (or the wider
      // edgeProxWide, for spikes) -- without that gating the whole image
      // gets a faint constant wobble at all times, which combined with
      // the source images' own diagonal streaks is what was reading as a
      // wide rib/comb pattern instead of distortion confined to the seam.
      "  vec2 warp = vec2(",
      "    ((n - 0.5) * 0.1 + (g - 0.5) * 0.06) * edgeProximity,",
      "    (n - 0.5) * 0.4 * edgeProximity + spike * 1.1 + (g - 0.5) * 0.12 * edgeProximity",
      "  );",
      "  uvA += warp;",
      "  uvB += warp;",

      "  vec3 colorA = texture2D(u_imageA, coverUv(uvA, u_canvasSize, u_imageASize)).rgb;",
      "  vec3 colorB = texture2D(u_imageB, coverUv(uvB, u_canvasSize, u_imageBSize)).rgb;",
      "  gl_FragColor = vec4(mix(colorA, colorB, mixFactor), 1.0);",
      "}"
    ].join("\n");

    // Fast out of the gate, then settles -- not symmetric ease-in-out.
    // Cubic rather than quart: quart's derivative at t=0 is so steep that
    // combined with the wider liquid seam it resolved in the first ~100ms
    // of a 900ms animation, barely leaving time to see the liquid part
    // before it was over. Cubic is still clearly fast-start/slow-end, just
    // less extreme.
    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function compileShader(gl, type, source) {
      var shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("[liquid-hover] shader compile failed:", gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    function loadImage(src) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error("failed to load image: " + src)); };
        img.src = src;
      });
    }

    function setupCanvas(canvas) {
      var gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) {
        console.warn("[liquid-hover] WebGL unavailable in this browser -- static thumbnail stays as-is");
        return; // unsupported -- CSS .skill-card-thumb-bg stays visible underneath
      }

      // WebGL's clip space has +Y up, but image data loaded via texImage2D
      // has row 0 = the top of the source image. Without this, every
      // texture renders upside down.
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

      var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return;

      var program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("[liquid-hover] program link failed:", gl.getProgramInfoLog(program));
        return;
      }
      gl.useProgram(program);

      var quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1]);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      var posLoc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      var uProgress = gl.getUniformLocation(program, "u_progress");
      var uCanvasSize = gl.getUniformLocation(program, "u_canvasSize");
      var uImageASize = gl.getUniformLocation(program, "u_imageASize");
      var uImageBSize = gl.getUniformLocation(program, "u_imageBSize");
      var uImageA = gl.getUniformLocation(program, "u_imageA");
      var uImageB = gl.getUniformLocation(program, "u_imageB");

      function makeTexture(unit, img) {
        var tex = gl.createTexture();
        gl.activeTexture(unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        } catch (err) {
          // Most common cause: the page is opened as a local file:// path and
          // the browser is treating the image as tainted/cross-origin, which
          // WebGL refuses to upload as a texture (this restriction doesn't
          // apply to a plain <img> or CSS background-image, only to feeding
          // the pixels into WebGL -- which is why the thumbnail image itself
          // still shows up fine even when this fails). Serving the folder
          // over http:// (a local dev server, or Live Server in an editor)
          // instead of double-clicking index.html avoids it entirely.
          console.error("[liquid-hover] texImage2D failed for " + img.src + " -- " +
            "if you're opening this file directly (file:// in the address bar), " +
            "try serving the folder over http:// instead.", err);
          throw err;
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return tex;
      }

      var srcA = canvas.getAttribute("data-image-a");
      var srcB = canvas.getAttribute("data-image-b");

      Promise.all([loadImage(srcA), loadImage(srcB)]).then(function (imgs) {
        makeTexture(gl.TEXTURE0, imgs[0]);
        makeTexture(gl.TEXTURE1, imgs[1]);
        gl.uniform1i(uImageA, 0);
        gl.uniform1i(uImageB, 1);
        gl.uniform2f(uImageASize, imgs[0].naturalWidth, imgs[0].naturalHeight);
        gl.uniform2f(uImageBSize, imgs[1].naturalWidth, imgs[1].naturalHeight);

        var progress = 0;      // last rendered value
        var startProgress = 0;
        var targetProgress = 0;
        var animStart = 0;
        var DURATION = 1200;   // ms -- long enough to actually see the liquid dissolve happen
        var rafId = null;

        function resize() {
          var rect = canvas.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          var w = Math.max(1, Math.round(rect.width * dpr));
          var h = Math.max(1, Math.round(rect.height * dpr));
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.uniform2f(uCanvasSize, canvas.width, canvas.height);
        }

        function render() {
          gl.uniform1f(uProgress, progress);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }

        function tick(now) {
          var t = DURATION ? Math.min((now - animStart) / DURATION, 1) : 1;
          var eased = easeOutCubic(t);
          progress = startProgress + (targetProgress - startProgress) * eased;
          render();
          if (t < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            rafId = null;
          }
        }

        function animateTo(target) {
          if (rafId) cancelAnimationFrame(rafId);
          startProgress = progress;
          targetProgress = target;
          animStart = performance.now();
          rafId = requestAnimationFrame(tick);
        }

        resize();
        render();
        window.addEventListener("resize", debounce(resize, 150));

        var hoverTarget = canvas.closest(".skill-card-thumb") || canvas;
        hoverTarget.addEventListener("mouseenter", function () { animateTo(1); });
        hoverTarget.addEventListener("mouseleave", function () { animateTo(0); });
        // Touch devices have no hover -- tapping toggles the effect instead.
        hoverTarget.addEventListener("touchstart", function () {
          var goingIn = targetProgress !== 1;
          animateTo(goingIn ? 1 : 0);
        }, { passive: true });

        console.log("[liquid-hover] ready -- hover the card to see it");
      }).catch(function (err) {
        // Either an image failed to load (bad path/filename) or texImage2D
        // rejected it (see the more specific error logged above, if that's
        // the case). Either way: leave the canvas blank/transparent so the
        // CSS .skill-card-thumb-bg shows through, rather than breaking the
        // rest of the page.
        console.error("[liquid-hover] setup failed:", err);
      });
    }

    canvases.forEach(setupCanvas);
  }

  /* ---------------- UI sound effects ---------------- */

  var SOUND_PATHS = {
    brightClicks: ["assets/sounds/click-bright-1.mp3", "assets/sounds/click-bright-2.mp3"]
  };

  var audioCache = {}; // path -> preloaded Audio element, reused as a playback template

  function getAudio(path) {
    if (!audioCache[path]) {
      var a = new Audio(path);
      a.preload = "auto";
      audioCache[path] = a;
    }
    return audioCache[path];
  }

  // Clicks can happen back-to-back (fast double-clicks, clicking through
  // multiple buttons quickly) -- clone the template each time so overlapping
  // plays don't cut each other off. These files are a few KB each, so
  // cloning per-play is cheap.
  function playSound(path, volume) {
    var template = getAudio(path);
    var node = template.cloneNode(true);
    node.volume = volume;
    // Autoplay policies can reject the very first play() before any user
    // gesture has landed on the page -- fail silently rather than spamming
    // the console; every click/hover here is already user-initiated, so
    // this only matters for a stray first hover before any click.
    node.play().catch(function () {});
  }

  function playRandomBrightClick() {
    var pool = SOUND_PATHS.brightClicks;
    var path = pool[Math.floor(Math.random() * pool.length)];
    playSound(path, 0.5);
  }

  // Every reused .nav-cta instance (the nav "Get In Touch" pill and all 4
  // "View Work" card buttons share that one class) + the side TOC links.
  function initButtonClickSounds() {
    var buttons = document.querySelectorAll(".nav-cta, .toc-link");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", playRandomBrightClick);
    });
  }

  /* ---------------- Side "Table of Contents" nav ---------------- */
  /* See the long comment above `.toc-nav` in css/style.css for exactly
     where this component came from and what its hover behavior is. In
     short: hovering (or focusing) a link brightens/widens its own dash the
     most, tapers the immediate neighbor a little, and leaves every other
     link alone -- driven here by a `data-toc-distance` attribute per link
     rather than Framer's own fixed 5-link Variant-swap state machine, so
     it keeps working if links are ever added or removed. */
  function initTocNav() {
    var nav = document.querySelector(".toc-nav");
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll(".toc-link"));

    function setActive(index) {
      links.forEach(function (link, i) {
        if (index === null) {
          link.removeAttribute("data-toc-distance");
          return;
        }
        var dist = Math.abs(i - index);
        link.setAttribute("data-toc-distance", dist <= 1 ? String(dist) : "far");
      });
    }

    links.forEach(function (link, i) {
      link.addEventListener("mouseenter", function () { setActive(i); });
      link.addEventListener("focus", function () { setActive(i); });
      link.addEventListener("blur", function () { setActive(null); });
    });
    nav.addEventListener("mouseleave", function () { setActive(null); });

    // Smooth-scroll to the target section via Lenis when it's running;
    // otherwise just let the native hash jump happen.
    links.forEach(function (link) {
      link.addEventListener("click", function (e) {
        var target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        if (lenis) {
          e.preventDefault();
          lenis.scrollTo(target);
        }
      });
    });
  }

  /* ---------------- About: Apple-style scroll motion ---------------- */
  /* Everything here is scrubbed to scroll position (not fire-once), so it
     plays forward and backward with the scrollbar the way Apple's product
     pages do:
       1. [data-scrub-words] is split into .scrub-word spans; each word's
          opacity (--w) ramps from 0.14 to 1 in sequence as the paragraph
          moves from 85% to 40% of the viewport height.
       2. [data-about-photo] unclips from an inset (--clip 14% -> 0) while
          its image settles from 1.18x to 1x (--ps) over the first ~70% of
          a viewport of travel, eased.
       3. The image then drifts +/-8% of its own height (--py) across the
          box's full transit through the viewport, i.e. parallax. The img
          is 124% tall with -12% offset in CSS, so it never shows an edge.
     Reduced motion: none of this runs and the CSS defaults (fully lit,
     unclipped, unscaled) are the resting state. */

  function initAboutScroll() {
    var statement = document.querySelector("[data-scrub-words]");
    var photo = document.querySelector("[data-about-photo]");
    if (!statement && !photo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var words = [];
    if (statement) {
      var chunks = statement.textContent.trim().split(/(\s+)/);
      statement.textContent = "";
      chunks.forEach(function (chunk) {
        if (!chunk) return;
        if (/^\s+$/.test(chunk)) {
          statement.appendChild(document.createTextNode(" "));
          return;
        }
        var span = document.createElement("span");
        span.className = "scrub-word";
        span.textContent = chunk;
        statement.appendChild(span);
        words.push(span);
      });
    }

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

    var ticking = false;

    function apply() {
      ticking = false;
      var vh = window.innerHeight;

      if (words.length) {
        var r = statement.getBoundingClientRect();
        var start = vh * 0.85, end = vh * 0.4;
        var p = clamp01((start - r.top) / (start - end + r.height * 0.5));
        var n = words.length;
        var spread = 2.5; // how many words are mid-fade at once (softness)
        for (var i = 0; i < n; i++) {
          var w = clamp01((p * (n + spread) - i) / spread);
          words[i].style.setProperty("--w", (0.14 + 0.86 * w).toFixed(3));
        }
      }

      if (photo) {
        var pr = photo.getBoundingClientRect();
        var enter = easeOutCubic(clamp01((vh - pr.top) / (vh * 0.7)));
        photo.style.setProperty("--clip", ((1 - enter) * 14).toFixed(2) + "%");
        var transit = clamp01((vh - pr.top) / (vh + pr.height));
        var scale = 1 + (1 - enter) * 0.18;
        photo.style.setProperty("--ps", scale.toFixed(4));
        photo.style.setProperty("--py", ((transit - 0.5) * 16).toFixed(2) + "%");
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(apply);
    }

    if (lenis) lenis.on("scroll", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", debounce(apply, 100));
    apply();
  }

  /* ---------------- Init ---------------- */

  document.addEventListener("DOMContentLoaded", function () {
    prepHeroTitle();
    startClock();
    initLenis();
    initHeroVideoParallax();
    initSkillCardsParallax();
    initScrollReveals();
    initAboutScroll();
    initLiquidHoverCanvases();
    initButtonClickSounds();
    initTocNav();

    var doFit = function () { fitHeroTitle(); lockNavCtaWidth(); };

    // Fit once fonts are actually loaded (font metrics affect text width),
    // falling back to a timed attempt if the Font Loading API isn't available.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(doFit).catch(doFit);
    } else {
      window.setTimeout(doFit, 100);
    }
    window.addEventListener("resize", debounce(doFit, 150));

    // Kick off the hero's entrance animation shortly after paint
    window.setTimeout(function () {
      doFit();
      revealHeroOnLoad();
      revealHeroTitle();
    }, 120);
  });
})();
