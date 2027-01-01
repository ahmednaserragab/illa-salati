/* خلفيات مرسومة بـSVG — بدون نصوص أو أشخاص */
(function () {
  'use strict';
  var W = 400, H = 860;

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function pattern(color, op) {
    return '<pattern id="pt" width="64" height="64" patternUnits="userSpaceOnUse">' +
      '<g fill="none" stroke="' + color + '" stroke-opacity="' + op + '" stroke-width="1">' +
      '<rect x="16" y="16" width="32" height="32"/><rect x="16" y="16" width="32" height="32" transform="rotate(45 32 32)"/>' +
      '<circle cx="32" cy="32" r="7"/><path d="M0 32H10M54 32H64M32 0V10M32 54V64"/></g></pattern>';
  }
  function grad(id, stops) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>';
  }
  function radial(id, color, op) {
    return '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + color + '" stop-opacity="' + op + '"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></radialGradient>';
  }
  function minaret(x, y, h, w, c) {
    var top = y - h;
    return '<g fill="' + c + '">' +
      '<rect x="' + (x - w / 2) + '" y="' + top + '" width="' + w + '" height="' + h + '"/>' +
      '<rect x="' + (x - w / 2 - 4) + '" y="' + (y - h * 0.72) + '" width="' + (w + 8) + '" height="5"/>' +
      '<rect x="' + (x - w / 2 - 3) + '" y="' + (y - h * 0.42) + '" width="' + (w + 6) + '" height="4"/>' +
      '<path d="M' + (x - w / 2 - 1) + ' ' + top + ' Q' + x + ' ' + (top - w * 0.6) + ' ' + x + ' ' + (top - w * 2.4) + ' Q' + x + ' ' + (top - w * 0.6) + ' ' + (x + w / 2 + 1) + ' ' + top + 'Z"/>' +
      '<circle cx="' + x + '" cy="' + (top - w * 2.4 - 3) + '" r="2.2"/></g>';
  }
  function dome(cx, y, r, c) {
    return '<g fill="' + c + '">' +
      '<rect x="' + (cx - r * 0.92) + '" y="' + (y - r * 0.25) + '" width="' + (r * 1.84) + '" height="' + (r * 0.25 + 1) + '"/>' +
      '<path d="M' + (cx - r) + ' ' + (y - r * 0.22) + ' C' + (cx - r) + ' ' + (y - r * 1.35) + ' ' + (cx - r * 0.15) + ' ' + (y - r * 1.2) + ' ' + cx + ' ' + (y - r * 1.55) +
      ' C' + (cx + r * 0.15) + ' ' + (y - r * 1.2) + ' ' + (cx + r) + ' ' + (y - r * 1.35) + ' ' + (cx + r) + ' ' + (y - r * 0.22) + 'Z"/>' +
      '<rect x="' + (cx - 1.2) + '" y="' + (y - r * 1.55 - 12) + '" width="2.4" height="12"/><circle cx="' + cx + '" cy="' + (y - r * 1.55 - 14) + '" r="2.6"/></g>';
  }
  function skyline(y, c) {
    return '<g>' +
      '<rect x="0" y="' + y + '" width="' + W + '" height="' + (H - y) + '" fill="' + c + '"/>' +
      '<rect x="120" y="' + (y - 38) + '" width="160" height="40" fill="' + c + '"/>' +
      dome(200, y - 36, 58, c) + dome(138, y - 36, 22, c) + dome(262, y - 36, 22, c) +
      minaret(86, y, 190, 13, c) + minaret(314, y, 190, 13, c) +
      '<rect x="0" y="' + (y - 18) + '" width="90" height="20" fill="' + c + '"/><rect x="310" y="' + (y - 14) + '" width="90" height="16" fill="' + c + '"/>' +
      minaret(26, y, 110, 9, c) + dome(370, y - 14, 18, c) + '</g>';
  }
  function stars(n, seed, maxY, twinkle) {
    var r = rng(seed), s = '';
    for (var i = 0; i < n; i++) {
      var x = (r() * W).toFixed(1), y = (r() * maxY).toFixed(1), rad = (0.5 + r() * 1.3).toFixed(2), d = (r() * 6).toFixed(1);
      s += '<circle class="' + (twinkle && i % 2 ? 'tw' : '') + '" style="animation-delay:-' + d + 's" cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="#fff" opacity="' + (0.45 + r() * 0.5).toFixed(2) + '"/>';
    }
    return s;
  }
  function lantern(x, len, scale, delay) {
    var s = scale;
    return '<g class="sway" style="animation-delay:' + delay + 's">' +
      '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + len + '" stroke="#c9a45c" stroke-width="1.2" opacity=".8"/>' +
      '<circle cx="' + x + '" cy="' + (len + 26 * s) + '" r="' + (46 * s) + '" fill="url(#lg)" class="glow"/>' +
      '<path d="M' + (x - 6 * s) + ' ' + len + 'h' + (12 * s) + 'l' + (6 * s) + ' ' + (8 * s) + 'h' + (-24 * s) + 'z" fill="#8a6a2e"/>' +
      '<path d="M' + (x - 12 * s) + ' ' + (len + 8 * s) + 'h' + (24 * s) + 'l' + (4 * s) + ' ' + (16 * s) + 'l' + (-8 * s) + ' ' + (22 * s) + 'h' + (-16 * s) + 'l' + (-8 * s) + ' ' + (-22 * s) + 'z" fill="#f6c76a" stroke="#8a6a2e" stroke-width="1.5"/>' +
      '<path d="M' + x + ' ' + (len + 10 * s) + 'v' + (36 * s) + 'M' + (x - 8 * s) + ' ' + (len + 24 * s) + 'h' + (16 * s) + '" stroke="#8a6a2e" stroke-width="1.2"/>' +
      '<path d="M' + (x - 8 * s) + ' ' + (len + 46 * s) + 'h' + (16 * s) + 'l' + (-8 * s) + ' ' + (9 * s) + 'z" fill="#8a6a2e"/></g>';
  }
  function cloud(x, y, s, cls) {
    return '<g class="' + cls + '" fill="#fff" opacity=".75"><ellipse cx="' + x + '" cy="' + y + '" rx="' + 46 * s + '" ry="' + 14 * s + '"/>' +
      '<ellipse cx="' + (x - 18 * s) + '" cy="' + (y - 10 * s) + '" rx="' + 22 * s + '" ry="' + 16 * s + '"/><ellipse cx="' + (x + 14 * s) + '" cy="' + (y - 14 * s) + '" rx="' + 26 * s + '" ry="' + 20 * s + '"/></g>';
  }
  function arches(y, c, hole) {
    var s = '<rect x="0" y="' + y + '" width="' + W + '" height="' + (H - y) + '" fill="' + c + '"/>';
    s += '<rect x="0" y="' + (y - 20) + '" width="' + W + '" height="22" fill="' + c + '"/>';
    for (var i = 0; i < 5; i++) {
      var x = 14 + i * 78, w = 56, top = y + 34, base = H - 40;
      s += '<path d="M' + x + ' ' + base + 'V' + (top + 40) + 'Q' + x + ' ' + (top + 6) + ' ' + (x + w / 2) + ' ' + top + 'Q' + (x + w) + ' ' + (top + 6) + ' ' + (x + w) + ' ' + (top + 40) + 'V' + base + 'Z" fill="' + hole + '"/>';
    }
    for (var j = 0; j < 14; j++) s += '<path d="M' + (j * 30) + ' ' + (y - 20) + 'l15 -14l15 14z" fill="' + c + '"/>';
    return s + dome(200, y - 20, 46, c) + minaret(350, y - 18, 170, 12, c);
  }

  function svg(defs, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>' + defs + '</defs>' + body + '</svg>';
  }

  var SCENES = {
    fajr: function () {
      return svg(grad('sky', [[0, '#0a0f35'], [0.42, '#1f1d55'], [0.68, '#40306f'], [0.82, '#7a4f86'], [0.9, '#c08896'], [0.93, '#f0c6a0']]) +
        pattern('#ffffff', 0.05) + radial('hz', '#ffd9b0', 0.55),
        '<rect width="400" height="860" fill="url(#sky)"/><rect width="400" height="860" fill="url(#pt)"/>' +
        stars(40, 7, 420, true) +
        '<ellipse class="glow" cx="200" cy="752" rx="320" ry="60" fill="url(#hz)"/>' +
        '<rect class="glow" x="0" y="748" width="400" height="2.2" fill="#ffe8c8" opacity=".9"/>' +
        skyline(760, '#0b0c28'));
    },
    dhuhr: function () {
      return svg(grad('sky', [[0, '#3f8fd2'], [0.45, '#86c2ea'], [0.8, '#cfe8f6'], [1, '#eef7fb']]) +
        pattern('#1c4d74', 0.06) + radial('sun', '#fffbe6', 0.9),
        '<rect width="400" height="860" fill="url(#sky)"/><rect width="400" height="860" fill="url(#pt)"/>' +
        '<circle class="glow" cx="300" cy="120" r="120" fill="url(#sun)"/><circle cx="300" cy="120" r="26" fill="#fffdf2"/>' +
        cloud(90, 260, 1, 'drift') + cloud(320, 380, 0.8, 'drift2') + cloud(160, 520, 0.7, 'drift') +
        '<rect x="0" y="770" width="400" height="90" fill="#b4d3e4"/>' +
        '<rect x="80" y="700" width="240" height="72" fill="#c3dcea"/>' +
        dome(200, 702, 104, '#d2e6f1') + minaret(60, 772, 230, 14, '#bcd8e8') + minaret(340, 772, 230, 14, '#bcd8e8'));
    },
    asr: function () {
      return svg(grad('sky', [[0, '#c27a28'], [0.35, '#e0a448'], [0.7, '#f2cf80'], [1, '#f9e7bb']]) +
        pattern('#6b3f0c', 0.08) + radial('sun', '#fff2c4', 0.85),
        '<rect width="400" height="860" fill="url(#sky)"/><rect width="400" height="860" fill="url(#pt)"/>' +
        '<circle class="glow" cx="90" cy="330" r="140" fill="url(#sun)"/><circle cx="90" cy="330" r="30" fill="#fff5d6"/>' +
        arches(660, '#7a4a16', '#f3d598'));
    },
    maghrib: function () {
      return svg(grad('sky', [[0, '#2a0a22'], [0.3, '#5c1430'], [0.55, '#9a2c3a'], [0.75, '#d9602c'], [0.88, '#f39a4a'], [1, '#f7b463']]) +
        pattern('#ffffff', 0.05) + radial('hz', '#ffb15c', 0.6) +
        '<mask id="cm"><rect width="400" height="860" fill="#fff"/><circle cx="318" cy="150" r="30" fill="#000"/></mask>',
        '<rect width="400" height="860" fill="url(#sky)"/><rect width="400" height="860" fill="url(#pt)"/>' +
        stars(12, 3, 260, true) +
        '<circle cx="300" cy="160" r="34" fill="#fff1cf" mask="url(#cm)" class="glow"/>' +
        '<ellipse class="glow" cx="200" cy="770" rx="330" ry="80" fill="url(#hz)"/>' +
        skyline(770, '#260716'));
    },
    isha: function () {
      return svg(grad('sky', [[0, '#02061a'], [0.5, '#0a1434'], [0.85, '#15224a'], [1, '#1b2a55']]) +
        pattern('#ffffff', 0.045) + radial('lg', '#ffc766', 0.45),
        '<rect width="400" height="860" fill="url(#sky)"/><rect width="400" height="860" fill="url(#pt)"/>' +
        stars(90, 11, 720, true) +
        lantern(46, 90, 1, 0) + lantern(354, 60, 0.9, -2) + lantern(300, 150, 0.6, -4) +
        skyline(790, '#050a1c'));
    }
  };

  window.Scenes = SCENES;
})();
