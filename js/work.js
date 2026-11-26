/* ============================================
   Aaron Howard — Portfolio
   Graphic Design work grid + lightbox

   To add / remove / reorder work, edit GD_BLOCKS below — nothing in the
   HTML needs to change. Each entry is one tile in the grid:
     project -- project name (tile caption + lightbox title)
     tag     -- short descriptor shown next to it
     src     -- base path in assets/gd/ WITHOUT the size suffix; the
                grid loads "<src>-1200.jpg" and the lightbox loads
                "<src>-2400.jpg" (see the optimized copies in assets/gd/,
                made from the originals in GD/projectNN/)
     w, h    -- the image's own pixel size, so each tile reserves the
                right shape before the image loads
     alt     -- description for screen readers

   Layout: the section is a stack of full-width blocks (GD_BLOCKS), every
   image at its real proportions, no cropping. A "columns" block is split
   in order into 2-3 columns whose widths are solved so all columns end
   at the same height (phones: fitted rows instead). A "row" block puts
   all its images in a single row sharing one height. Of all the ways to
   split a columns block, the one whose column widths are most even is
   used. To change the arrangement, reorder items or blocks.
   ============================================ */

(function () {
  "use strict";

  // The section is a stack of blocks, top to bottom. Each block:
  //   layout "columns" -- its images are fitted into flush, uncropped
  //                       columns that fill the full width (phones: rows)
  //   layout "row"     -- its images sit side by side in ONE row, sharing
  //                       one height, filling the full width (all sizes)
  var GD_BLOCKS = [
    { layout: "columns", items: [
      { project: "Whiteout", tag: "Editorial / Print", src: "assets/gd/whiteout-mockup", w: 2752, h: 1536, alt: "Whiteout magazine lying on a dark slate surface" },
      { project: "Whiteout", tag: "Editorial / Print", src: "assets/gd/whiteout-spread", w: 2752, h: 1536, alt: "Whiteout magazine inside spread" },
      { project: "Whiteout", tag: "Editorial / Print", src: "assets/gd/whiteout-cover", w: 2550, h: 3300, alt: "Whiteout magazine cover, a snowboarder in goggles and a face mask" }
    ] },
    { layout: "row", items: [
      { project: "Wine", tag: "Label / Packaging", src: "assets/gd/wine-wide", w: 1536, h: 1024, alt: "Wine bottle label design, wide view" },
      { project: "Wine", tag: "Label / Packaging", src: "assets/gd/wine-tall", w: 941, h: 1672, alt: "Wine bottle label design, tall view" }
    ] },
    { layout: "row", items: [
      { project: "Golf", tag: "Graphic Design", src: "assets/gd/golf-tall", w: 1086, h: 1448, alt: "Golf design, tall view" },
      { project: "Golf", tag: "Graphic Design", src: "assets/gd/golf-wide", w: 1448, h: 1086, alt: "Golf design, wide view" }
    ] },
    { layout: "row", items: [
      { project: "Solara", tag: "Graphic Design", src: "assets/gd/solara-1", w: 1536, h: 2752, alt: "Solara design, image 1" },
      { project: "Solara", tag: "Graphic Design", src: "assets/gd/solara-2", w: 2400, h: 1792, alt: "Solara design, image 2" },
      { project: "Solara", tag: "Graphic Design", src: "assets/gd/solara-3", w: 1696, h: 2528, alt: "Solara design, image 3" }
    ] }
  ];

  // Flat list (lightbox order = page order).
  var GD_WORK = [];
  GD_BLOCKS.forEach(function (b) { b.items.forEach(function (it) { GD_WORK.push(it); }); });

  // Max columns for a "columns" block; 0 = phone "fitted rows" mode.
  function columnCount() {
    if (window.matchMedia("(max-width: 640px)").matches) return 0;
    if (window.matchMedia("(max-width: 980px)").matches) return 2;
    return 3;
  }

  // Phones: a "columns" block becomes rows of 1-3 images, each row's
  // height as close as possible to ROW_TARGET x the grid width.
  var ROW_TARGET = 0.55;

  /* ---------------- Grid ---------------- */

  var grid, tiles = [], blocks = [], currentCols = null;

  function buildTiles() {
    var i = 0;
    GD_BLOCKS.forEach(function (b) {
      var blockTiles = [];
      b.items.forEach(function (item) {
        var idx = i++;
        var ratio = item.h / item.w; // height / width
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "work-tile reveal";
        btn.setAttribute("data-reveal-scroll", "");
        btn.setAttribute("aria-label", "Open " + item.project + " — " + item.tag);
        btn.style.setProperty("--tile-ratio", ratio);
        btn.style.setProperty("--reveal-delay", ((blockTiles.length % 3) * 0.08) + "s");
        btn.innerHTML =
          '<img src="' + item.src + '-1200.jpg" alt="' + item.alt.replace(/"/g, "&quot;") +
          '" width="' + item.w + '" height="' + item.h + '" loading="lazy" decoding="async">' +
          '<span class="work-tile-caption"><span>' + item.project + '</span><span>' + item.tag + '</span></span>';
        btn.addEventListener("click", function () { openLightbox(idx); });
        btn._ratio = ratio;
        tiles.push(btn);
        blockTiles.push(btn);
      });
      var el = document.createElement("div");
      el.className = "work-block";
      grid.appendChild(el);
      blocks.push({ layout: b.layout, el: el, tiles: blockTiles, columns: [], rows: [] });
    });
  }

  // Every way to cut `n` items (in order) into `k` non-empty groups.
  function partitions(n, k) {
    if (k === 1) return [[n]];
    var out = [];
    for (var first = 1; first <= n - k + 1; first++) {
      partitions(n - first, k - 1).forEach(function (rest) { out.push([first].concat(rest)); });
    }
    return out;
  }

  function makeRow(block, rowTiles) {
    var el = document.createElement("div");
    el.className = "work-row";
    rowTiles.forEach(function (t) { el.appendChild(t); });
    block.el.appendChild(el);
    block.rows.push({ el: el, tiles: rowTiles });
  }

  // Phone rows for a "columns" block: best breaks by dynamic programming.
  function buildFittedRows(block) {
    var bt = block.tiles, n = bt.length, cost = [0], prev = [0];
    var ar = bt.map(function (t) { return 1 / t._ratio; }); // width / height
    for (var i = 1; i <= n; i++) {
      cost[i] = Infinity;
      for (var k = 1; k <= 3 && k <= i; k++) {
        var sum = 0;
        for (var j = i - k; j < i; j++) sum += ar[j];
        var c = cost[i - k] + Math.pow(1 / sum - ROW_TARGET, 2);
        if (c < cost[i]) { cost[i] = c; prev[i] = i - k; }
      }
    }
    var breaks = [];
    for (var e = n; e > 0; e = prev[e]) breaks.unshift([prev[e], e]);
    breaks.forEach(function (r) { makeRow(block, bt.slice(r[0], r[1])); });
  }

  // Desktop/tablet "columns" block: try 2..maxCols columns and every
  // in-order split, keep the one whose columns come out closest to
  // equal width (column width is proportional to 1 / summed h/w ratios).
  function buildColumns(block, maxCols) {
    var bt = block.tiles, ratios = bt.map(function (t) { return t._ratio; });
    var best = [bt.length], bestScore = Infinity;
    for (var k = Math.min(2, bt.length); k <= Math.min(maxCols, bt.length); k++) {
      partitions(bt.length, k).forEach(function (sizes) {
        var i = 0, inv = sizes.map(function (size) {
          var sum = 0;
          for (var s = 0; s < size; s++) sum += ratios[i++];
          return 1 / sum;
        });
        var score = Math.max.apply(null, inv) / Math.min.apply(null, inv);
        if (score < bestScore) { bestScore = score; best = sizes; }
      });
    }
    var i = 0;
    best.forEach(function (size) {
      var el = document.createElement("div");
      el.className = "work-col";
      var col = { el: el, tiles: [], sum: 0 };
      for (var s = 0; s < size; s++, i++) {
        el.appendChild(bt[i]);
        col.tiles.push(bt[i]);
        col.sum += bt[i]._ratio;
      }
      block.el.appendChild(el);
      block.columns.push(col);
    });
  }

  function layout() {
    var cols = columnCount();
    if (cols !== currentCols) {
      currentCols = cols;
      blocks.forEach(function (b) {
        b.el.innerHTML = "";
        b.columns = [];
        b.rows = [];
        b.tiles.forEach(function (t) { t.style.width = ""; });
        var asRows = b.layout === "row" || cols === 0;
        b.el.classList.toggle("is-rows", asRows);
        if (b.layout === "row") makeRow(b, b.tiles);
        else if (cols === 0) buildFittedRows(b);
        else buildColumns(b, cols);
      });
    }
    blocks.forEach(function (b) {
      if (b.rows.length) sizeRows(b); else sizeColumns(b);
    });
  }

  // Exact px widths so each row's tiles share one height, gaps included.
  function sizeRows(block) {
    var gap = parseFloat(getComputedStyle(block.el).rowGap) || 0;
    var W = block.el.clientWidth;
    block.rows.forEach(function (r) {
      var sum = 0;
      r.tiles.forEach(function (t) { sum += 1 / t._ratio; });
      var H = (W - gap * (r.tiles.length - 1)) / sum;
      r.tiles.forEach(function (t) { t.style.width = (H / t._ratio) + "px"; });
    });
  }

  // Solve for column widths that make every column exactly the same
  // height, gaps included:  height = width * sum + gap * (tiles - 1).
  function sizeColumns(block) {
    var columns = block.columns;
    if (columns.length < 2) {
      columns.forEach(function (c) { c.el.style.flex = ""; });
      return;
    }
    var gap = parseFloat(getComputedStyle(block.el).columnGap) || 0;
    var W = block.el.clientWidth - gap * (columns.length - 1);
    var a = 0, b = 0;
    columns.forEach(function (c) {
      a += 1 / c.sum;
      b += gap * (c.tiles.length - 1) / c.sum;
    });
    var H = (W + b) / a;
    columns.forEach(function (c) {
      var w = (H - gap * (c.tiles.length - 1)) / c.sum;
      c.el.style.flex = "0 0 " + w + "px";
    });
  }

  /* ---------------- Lightbox ---------------- */

  var lb, lbImg, lbTitle, lbTag, lbCount, lastFocus = null, index = 0;

  function buildLightbox() {
    lb = document.createElement("div");
    lb.className = "work-lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Project image viewer");
    lb.hidden = true;
    lb.innerHTML =
      '<div class="work-lightbox-backdrop" data-lb-close></div>' +
      '<div class="work-lightbox-panel" tabindex="-1">' +
        '<div class="work-lightbox-stage"><img alt=""></div>' +
        '<div class="work-lightbox-bar">' +
          '<div class="work-lightbox-meta"><span class="work-lightbox-title"></span><span class="work-lightbox-tag"></span></div>' +
          '<span class="work-lightbox-count"></span>' +
          '<div class="work-lightbox-controls">' +
            '<button type="button" class="work-lightbox-btn" data-lb-prev aria-label="Previous image">' + arrow(true) + '</button>' +
            '<button type="button" class="work-lightbox-btn" data-lb-next aria-label="Next image">' + arrow(false) + '</button>' +
            '<button type="button" class="work-lightbox-btn work-lightbox-close" data-lb-close aria-label="Close">' +
              '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.6"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(lb);

    lbImg = lb.querySelector(".work-lightbox-stage img");
    lbTitle = lb.querySelector(".work-lightbox-title");
    lbTag = lb.querySelector(".work-lightbox-tag");
    lbCount = lb.querySelector(".work-lightbox-count");

    lb.querySelectorAll("[data-lb-close]").forEach(function (el) { el.addEventListener("click", closeLightbox); });
    lb.querySelector("[data-lb-prev]").addEventListener("click", function () { show(index - 1); });
    lb.querySelector("[data-lb-next]").addEventListener("click", function () { show(index + 1); });

    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") show(index - 1);
      else if (e.key === "ArrowRight") show(index + 1);
    });
  }

  function arrow(left) {
    return '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"' + (left ? ' style="transform:rotate(180deg)"' : "") +
      '><path d="M 10.653 7.875 L 0 7.875 L 0 6.125 L 10.653 6.125 L 5.753 1.225 L 7 0 L 14 7 L 7 14 L 5.753 12.775 Z" fill="currentColor"/></svg>';
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function show(i) {
    index = (i + GD_WORK.length) % GD_WORK.length;
    var item = GD_WORK[index];
    lbImg.classList.remove("is-loaded");
    lbImg.onload = function () { lbImg.classList.add("is-loaded"); };
    lbImg.width = item.w;   // reserve the right shape before it loads
    lbImg.height = item.h;
    lbImg.src = item.src + "-2400.jpg";
    lbImg.alt = item.alt;
    lbTitle.textContent = item.project;
    lbTag.textContent = item.tag;
    lbCount.textContent = pad(index + 1) + " / " + pad(GD_WORK.length);
    if (lbImg.complete && lbImg.naturalWidth) lbImg.classList.add("is-loaded");
  }

  function openLightbox(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.documentElement.classList.add("lightbox-open");
    if (window.__lenis) window.__lenis.stop();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { lb.classList.add("is-open"); });
    });
    lb.querySelector(".work-lightbox-panel").focus({ preventScroll: true });
  }

  function closeLightbox() {
    lb.classList.remove("is-open");
    document.documentElement.classList.remove("lightbox-open");
    if (window.__lenis) window.__lenis.start();
    window.setTimeout(function () { lb.hidden = true; }, 350);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------------- Init ---------------- */
  // Runs immediately (this script is loaded before main.js, at the end of
  // <body>), so the tiles already exist when main.js's scroll-reveal
  // observer looks for .reveal[data-reveal-scroll] elements.

  grid = document.getElementById("work-grid");
  if (!grid) return;

  buildTiles();
  layout();
  buildLightbox();

  var t;
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(layout, 100);
  });
})();
