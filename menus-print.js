/* Branded Eight Bells print sheet — May main-menu style.
   Scalloped boxes, two columns, rooms/functions fillers,
   week-of date + Roman numeral print tracker. */
(function (root) {
  'use strict';

  var GREEN = '#538135';
  var INK = '#1c1610';

  /** Windmill print accent — forest from windmill-manager / live site. */
  var WM_GREEN = '#24362c';

  /** Normalize venue aliases the same way as MenusSyncLogic / menus.html. */
  function normalizePrintVenue_(raw) {
    if (root.EBMenusSyncLogic && typeof root.EBMenusSyncLogic.normalizeVenue === 'function') {
      return root.EBMenusSyncLogic.normalizeVenue(raw);
    }
    var v = String(raw == null ? '' : raw).toLowerCase().trim();
    if (v === 'windmill' || v === 'wm' || v === 'windmillinn' || v === 'thewindmill') {
      return 'windmill';
    }
    return 'eightbells';
  }

  /**
   * Active print venue — URL / data-menus-venue win over in-memory cloud venue
   * so a stale session cannot keep the previous pub after ?venue= changes.
   * (Keeps #158 EBMenusVenue / getCloudVenue as later fallbacks only.)
   */
  function printVenueId() {
    try {
      if (typeof location !== 'undefined') {
        var q = String(location.search || '');
        var m = q.match(/(?:\?|&)(?:venue|pub)=([^&]*)/i);
        if (m) {
          var raw = '';
          try { raw = decodeURIComponent(m[1] || ''); }
          catch (eDec) { raw = m[1] || ''; }
          if (String(raw).trim()) return normalizePrintVenue_(raw);
        }
      }
    } catch (eUrl) {}
    try {
      var ds = root.document && root.document.documentElement && root.document.documentElement.dataset;
      if (ds && ds.menusVenue) return normalizePrintVenue_(ds.menusVenue);
      if (ds && ds.previewPub === 'windmill') return 'windmill';
    } catch (eDs) {}
    try {
      if (root.EBMenuIngest && typeof root.EBMenuIngest.getCloudVenue === 'function') {
        var cv = root.EBMenuIngest.getCloudVenue();
        if (cv) return normalizePrintVenue_(cv);
      }
    } catch (eCv) {}
    try {
      if (root.EBMenusVenue && typeof root.EBMenusVenue.currentPub === 'function') {
        var pub = root.EBMenusVenue.currentPub();
        if (pub) return normalizePrintVenue_(pub);
      }
    } catch (eV) {}
    return 'eightbells';
  }

  /** Sync may only upload sheets tagged for the active pub (never untagged / other-pub). */
  function printHistoryBelongsToVenue_(entry, venue) {
    if (root.EBMenusSyncLogic &&
        typeof root.EBMenusSyncLogic.printHistoryBelongsToVenue === 'function') {
      return root.EBMenusSyncLogic.printHistoryBelongsToVenue(entry, venue || printVenueId());
    }
    if (!entry || typeof entry !== 'object') return false;
    var tagged = entry.venue;
    if (tagged == null || String(tagged).trim() === '') return false;
    return normalizePrintVenue_(tagged) === normalizePrintVenue_(venue || printVenueId());
  }

  function isWindmillPrint() {
    return printVenueId() === 'windmill';
  }

  function venueLogoFile() {
    return isWindmillPrint() ? 'windmill-logo.png' : 'eight-bells-logo.png';
  }

  function venueLogoAlt() {
    return isWindmillPrint() ? 'The Windmill Inn' : 'The Eight Bells';
  }

  function venueLogoImg(cls) {
    // Windmill print uses the official vertical mark (illustration + wordmark),
    // unframed like the Eight Bells hanging-sign: same top-right placement and
    // similar mass. Asset is solid black (#000) — no green tint, no opacity soften.
    var classes = [];
    if (cls) classes.push(cls);
    if (isWindmillPrint() && cls === 'logo-tr') classes.push('logo-tr-wm');
    var c = classes.length ? (' class="' + classes.join(' ') + '"') : '';
    return '<img' + c + ' src="' + esc(asset(venueLogoFile())) + '" alt="' + esc(venueLogoAlt()) + '">';
  }


  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function asset(name) {
    try {
      return new URL('images/' + name, window.location.href).href;
    } catch (e) {
      return 'images/' + name;
    }
  }

  function toRoman(n) {
    n = Math.max(1, Math.min(3999, n | 0));
    var map = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    var out = '';
    for (var i = 0; i < map.length; i++) {
      while (n >= map[i][0]) {
        out += map[i][1];
        n -= map[i][0];
      }
    }
    return out;
  }

  function romanToInt(s) {
    var map = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
    s = String(s || '').toUpperCase().replace(/[^MDCLXVI]/g, '');
    var n = 0;
    var prev = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      var v = map[s.charAt(i)] || 0;
      n += v < prev ? -v : v;
      prev = v;
    }
    return n;
  }

  function weekStart(d) {
    d = d ? new Date(d) : new Date();
    var day = d.getDay(); // 0 Sun
    var diff = day === 0 ? -6 : 1 - day;
    var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
    mon.setHours(0, 0, 0, 0);
    return mon;
  }

  function nextSunday(d) {
    d = d ? new Date(d) : new Date();
    var day = d.getDay(); // 0 = Sunday already
    var add = day === 0 ? 0 : 7 - day;
    var sun = new Date(d.getFullYear(), d.getMonth(), d.getDate() + add);
    sun.setHours(0, 0, 0, 0);
    return sun;
  }

  function ordinalDate(dt) {
    var day = dt.getDate();
    var ord = (day % 10 === 1 && day !== 11) ? 'st'
      : (day % 10 === 2 && day !== 12) ? 'nd'
      : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
    var months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return day + ord + ' ' + months[dt.getMonth()] + ' ' + dt.getFullYear();
  }

  function weekLabel(d) {
    return 'Week of ' + ordinalDate(weekStart(d));
  }

  function sundayLabel(d) {
    return 'Sunday ' + ordinalDate(nextSunday(d));
  }

  /**
   * Staff-facing sheet name for PDF / download folders, e.g.
   * "Main menu Wk 21st Sep — LXIII" or "Sunday menu Sun 28th Sep — II".
   */
  function printSheetLabel(menuName, ver) {
    var name = String(menuName || 'Menu').replace(/\s+/g, ' ').trim() || 'Menu';
    // Avoid "Sunday Sunday …" when menuName already says Sunday.
    name = name.replace(/^(Sunday)(?:\s+Sunday)+\b/i, '$1');
    ver = ver || {};
    var roman = String(ver.roman || '').trim();
    var weekBit = '';
    if (!ver.hideDate && ver.week) {
      var weekRaw = String(ver.week).replace(/\s+/g, ' ').trim();
      var m = weekRaw.match(/^(Week of|Sunday)\s+(\d{1,2}(?:st|nd|rd|th))\s+([A-Za-z]+)/i);
      if (m) {
        var mon = m[3].slice(0, 3);
        weekBit = (/^sunday/i.test(m[1]) ? 'Sun ' : 'Wk ') + m[2] + ' ' + mon;
      } else {
        // Rebuilt index sometimes stored "Sunday Sun 4th Oct" — strip the dupe.
        weekBit = weekRaw
          .replace(/^Week of\s+/i, 'Wk ')
          .replace(/^Sunday\s+Sun\s+/i, 'Sun ')
          .replace(/^Sunday\s+/i, 'Sun ');
      }
    }
    // If the menu is already named Sunday, don't prefix another Sunday/Sun token.
    if (/^sunday\b/i.test(name) && /^sun(day)?\b/i.test(weekBit)) {
      weekBit = weekBit.replace(/^sun(?:day)?\s+/i, '');
    }
    var parts = [name];
    if (weekBit) parts.push(weekBit);
    if (roman) parts.push('— ' + roman);
    return parts.join(' ');
  }

  function printFileName(menuName, ver, ext) {
    var label = printSheetLabel(menuName, ver);
    var safe = label
      .replace(/[\/\\?%*:|"<>]/g, '-')
      .replace(/\s*—\s*/g, ' - ')
      .replace(/\s+/g, ' ')
      .trim();
    ext = String(ext || 'html').replace(/^\./, '');
    return safe + (ext ? '.' + ext : '');
  }

  function weekKey(d) {
    var mon = weekStart(d);
    return mon.getFullYear() + '-' + (mon.getMonth() + 1) + '-' + mon.getDate();
  }

  function sundayKey(d) {
    var sun = nextSunday(d);
    return sun.getFullYear() + '-' + (sun.getMonth() + 1) + '-' + sun.getDate();
  }

  function printVersionStorageKey(menuId, wk) {
    var isSunday = menuId === 'sunday';
    return 'eb-print-ver-' + menuId + '-' + (wk || (isSunday ? sundayKey() : weekKey()));
  }

  function printVersionMeta(menuId, n) {
    var isSunday = menuId === 'sunday';
    return {
      n: n,
      roman: toRoman(n),
      week: isSunday ? sundayLabel() : weekLabel(),
      weekKey: isSunday ? sundayKey() : weekKey(),
      hideDate: false
    };
  }

  function entryVersionN(row) {
    var n = parseInt(row && row.n, 10);
    if (n > 0) return n;
    return romanToInt(row && row.roman) || 0;
  }

  var versionHistoryCache = [];

  function rowMatchesVersionWeek(row, menuId, wk) {
    if (!row || String(row.menuId || '') !== String(menuId || '')) return false;
    var rowWk = String(row.weekKey || '');
    if (rowWk) return rowWk === String(wk);
    if (row.week) {
      var curWeek = menuId === 'sunday' ? sundayLabel() : weekLabel();
      return String(row.week) === String(curWeek);
    }
    if (row.generatedAt) {
      var d = new Date(row.generatedAt);
      var derived = menuId === 'sunday' ? sundayKey(d) : weekKey(d);
      return derived === String(wk);
    }
    return false;
  }

  function maxHistoryPrintN(menuId, wk) {
    wk = wk || (menuId === 'sunday' ? sundayKey() : weekKey());
    var max = 0;
    function consider(row) {
      if (!rowMatchesVersionWeek(row, menuId, wk)) return;
      var n = entryVersionN(row);
      if (n > max) max = n;
    }
    try {
      if (typeof lsLoadIndex === 'function') lsLoadIndex().forEach(consider);
    } catch (e) {}
    (versionHistoryCache || []).forEach(consider);
    return max;
  }

  function readStoredPrintN(menuId, wk) {
    try {
      return parseInt(localStorage.getItem(printVersionStorageKey(menuId, wk)) || '0', 10) || 0;
    } catch (e) { return 0; }
  }

  /**
   * Next Roman comes from the higher of this device’s counter and Print history
   * for the same menu + week. Varlo/iframe storage often resets, so Main (upcoming)
   * stayed on I; history is shared across phones and is the source of truth.
   */
  function peekPrintVersion(menuId) {
    var wk = menuId === 'sunday' ? sundayKey() : weekKey();
    var n = Math.max(readStoredPrintN(menuId, wk), maxHistoryPrintN(menuId, wk));
    return printVersionMeta(menuId, n + 1);
  }

  /** Stamp the next Roman when staff click Save to menus on the print sheet. */
  function commitPrintVersion(menuId) {
    var wk = menuId === 'sunday' ? sundayKey() : weekKey();
    var key = printVersionStorageKey(menuId, wk);
    var n = Math.max(readStoredPrintN(menuId, wk), maxHistoryPrintN(menuId, wk)) + 1;
    try { localStorage.setItem(key, String(n)); } catch (e) {}
    return printVersionMeta(menuId, n);
  }

  /** After cloud/local history loads, bump each menu’s week counter to the highest saved n. */
  function hydratePrintVersionsFromHistory(rows) {
    versionHistoryCache = Array.isArray(rows) ? rows.slice() : [];
    var byKey = {};
    versionHistoryCache.forEach(function (row) {
      if (!row || !row.menuId) return;
      var wk = String(row.weekKey || '');
      if (!wk && row.generatedAt) {
        var d = new Date(row.generatedAt);
        wk = row.menuId === 'sunday' ? sundayKey(d) : weekKey(d);
      }
      if (!wk) return;
      var k = printVersionStorageKey(row.menuId, wk);
      var n = entryVersionN(row);
      if (n > (byKey[k] || 0)) byKey[k] = n;
    });
    Object.keys(byKey).forEach(function (k) {
      try {
        var cur = parseInt(localStorage.getItem(k) || '0', 10) || 0;
        if (byKey[k] > cur) localStorage.setItem(k, String(byKey[k]));
      } catch (e) {}
    });
  }

  /** @deprecated use commitPrintVersion — kept for older callers/tests */
  function nextPrintVersion(menuId) {
    return commitPrintVersion(menuId);
  }

  /** Date / version strip — party/Christmas: Roman only, no week line. */
  function trackerBar(ver, opts) {
    opts = opts || {};
    if (opts.hideDate) {
      return (
        '<div class="tracker tracker-roman-only">' +
          '<span></span>' +
          '<span class="roman">' + esc(ver.roman) + '</span>' +
        '</div>'
      );
    }
    return (
      '<div class="tracker">' +
        '<span class="week">' + esc(ver.week) + '</span>' +
        '<span class="roman">' + esc(ver.roman) + '</span>' +
      '</div>'
    );
  }

  // Branded crossed knife & fork (green) as data-URI so the print popup
  // (about:blank) still shows it — relative images/lunch-club-mark.png 404s there.
  var LUNCH_MARK_DATA =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEwAAABMCAYAAADHl1ErAAACPElEQVR42u2c0XHDMAxDY1xX6iQdKNeBMkmGan97blpTEkhCPPK/lvJMQJDk6+3W1dXV1fWrPj7fvyr+LnjCqgjtiOiqx/15dIcVBGNRBNiDvIK2gzStNoKIQdSh/ZzblUowO8AZgGVQRWijc5oCZvGqHfzMYic0SVq8StnPZucB9gA7+Nmr8a2KwMgA1hZW9rMVWJfArsx91c+ioTHGA8O4Z/1MAdbovMCAoR5qmVs2sCaxIjtPaOxnY1ZyOywC/z1z1iLMHbbiZ5U26UOStHqQQqj16C7a8Y5aqPWCNQVM3c+8V13q5js71F79DcM7qZvvzFAbAWvZw1RCbeQWy/XWKCLUWp7BjDHLwDIXgYwTD0qHRYba0TtPdkh2v5ecDbuM7vHYUcC7hRWNWwZYhJ9ldpdLh7FC7UrHeW7uXSS5GmqV5enmYVmnq95HR4h+Q2pn/VLAom+LIuAjWyJRh4aSwVUlZ223SmZWGdOP8JcSHhYlyajVVq7D1GNGqIddwXjcn8dMJ0ZCflMyanVYKavk+QeuwCovyTMkBqxo0MiWodpuQT64Wu8TVVZP7ABLSZpQhaUqTajC+gtONjTJzbcl4GZBg1p3sczdCxrUpKia8CVPK0YhZEgTu8LKgoadYWVYQfoqyYBleQYLGnZ5syqLACpJMcLPUAVWVNejGixvP0PFzvKEVu4i1/vFoFp3efsZKsPykGbIZ+eZncWe2xHR5gpSZH3I5/5RsOLVv+TnCBX+MVFXV1dXtfoG/Uog4WpbjZcAAAAASUVORK5CYII=';

  function lunchMark() {
    // Match dish price size; sits just before the price
    return (
      '<img class="lc" src="' + LUNCH_MARK_DATA + '" alt="" width="20" height="20">'
    );
  }

  function allergy(opts) {
    opts = opts || {};
    var html =
      '<div class="allergy">' +
        'Please inform us of any allergies or dietary needs, we prepare all food in the same kitchen and can’t guarantee it’s allergen-free.<br>' +
        'gf – gluten free &nbsp;&nbsp; v – vegetarian &nbsp;&nbsp; vg – vegan &nbsp;&nbsp; df – dairy free';
    if (opts.lunchClub) {
      // Lunch club note lives in the allergy footer (not a mid-page scallop box)
      html +=
        '<br><span class="allergy-lc">' + lunchMark() +
        ' Bells Lunch Club option — smaller plates for smaller appetites, Monday to Thursday, lunch only' +
        ' &nbsp;·&nbsp; two courses £14.95 / three courses £17.95</span>';
    }
    html += '</div>';
    return html;
  }

  function cleanPrice(p) {
    return String(p == null ? '' : p).replace(/\s+/g, '').replace(/^£/, '');
  }

  function dishRow(d, opts) {
    opts = opts || {};
    if (root.EBMenus && root.EBMenus.tidyDishFields) d = root.EBMenus.tidyDishFields(d);
    var name = d.name;
    if (root.EBMenus && root.EBMenus.cleanDishName) name = root.EBMenus.cleanDishName(name);
    var price = d.price;
    // Reunite "9.5 /" left on the name with a lone trailing price
    var dang = String(d.name || '').match(/(\d+\.\d{1,2})\s*\/\s*$/);
    if (dang && price && !/\//.test(String(price))) {
      price = dang[1] + '/' + String(price).replace(/^£/, '');
      name = root.EBMenus && root.EBMenus.cleanDishName
        ? root.EBMenus.cleanDishName(String(d.name).replace(/(\d+\.\d{1,2})\s*\/\s*$/, ''))
        : name;
    }
    var html = '<div class="dish">';
    html += '<div class="dish-line">';
    html += '<span class="dish-name">';
    html += esc(name);
    if (d.tags) html += ' <em class="tags">' + esc(d.tags) + '</em>';
    html += '</span>';
    if (!opts.hidePrice && price) {
      html += '<span class="dish-leader" aria-hidden="true"></span>';
      // Lunch-club mark sits just before the price (≈ two spaces)
      if (d.lunchClub && !opts.hideLunch) html += lunchMark();
      html += '<span class="price">' + esc(cleanPrice(price)) + '</span>';
    } else if (d.lunchClub && !opts.hideLunch) {
      html += lunchMark();
    }
    html += '</div>';
    if (d.description) {
      html += '<div class="desc">' + esc(d.description).replace(/\n/g, '<br>') + '</div>';
    }
    html += '</div>';
    return html;
  }

  function dishCentered(d, opts) {
    opts = opts || {};
    if (root.EBMenus && root.EBMenus.tidyDishFields) d = root.EBMenus.tidyDishFields(d);
    var html = '<div class="dish dish-c">';
    html += '<div class="dish-name">';
    html += esc(d.name);
    // Tags sit with the name so the description line stays a clean centred block
    if (d.tags) html += ' <em class="tags">' + esc(d.tags) + '</em>';
    if (!opts.hidePrice && d.price) html += ' <span class="price">' + esc(d.price) + '</span>';
    if (d.lunchClub && !opts.hideLunch) html += ' ' + lunchMark();
    html += '</div>';
    if (d.description) {
      html += '<div class="desc">' + esc(d.description).replace(/\n/g, '<br>') + '</div>';
    }
    html += '</div>';
    return html;
  }

  /** Group sandwich fillings by price for A5 card faces. Spiel prints outside the box. */
  function cardSandwichesInner(dishes, plan) {
    var groups = {};
    var order = [];
    (dishes || []).forEach(function (d) {
      var p = cleanPrice(d.price);
      if (!groups[p]) {
        groups[p] = [];
        order.push(p);
      }
      groups[p].push(d);
    });
    var html = '';
    order.forEach(function (p) {
      groups[p].forEach(function (d) {
        html += dishCentered(d, { hidePrice: true });
      });
      if (p) html += '<div class="lb-price">£' + esc(p) + '</div>';
    });
    return scallop(html);
  }

  function cardSandwichesSpiel(plan) {
    var spiel = '';
    var rule = null;
    if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
      rule = root.EBMenus.sectionLayoutFor('Sandwiches', plan && plan.sectionLayout);
    } else if (plan && plan.sectionLayout && plan.sectionLayout.Sandwiches) {
      rule = plan.sectionLayout.Sandwiches;
    }
    if (rule) {
      var slots = (root.EBMenus && root.EBMenus.cardOutsideSlots)
        ? root.EBMenus.cardOutsideSlots(rule)
        : null;
      if (slots && slots.below) spiel = slots.below;
      else if (rule.below) spiel = String(rule.below).trim();
      if (!spiel) spiel = String(rule.note || '').trim();
    }
    return spiel || 'Served on either Ciabatta vg, Farmhouse White or Granary\nAll served with Fries and Salad';
  }

  function cardOutsideHtml(text, cls) {
    var raw = String(text || '').trim();
    if (!raw) return '';
    return '<div class="' + (cls || 'card-outside') + '">' + esc(raw).replace(/\n/g, '<br>') + '</div>';
  }

  /** Pull “All below £9.50 to include…” into a big price line + quieter sub line. */
  function splitOfferHtml(raw) {
    var text = String(raw || '').replace(/\s+/g, ' ').trim();
    var m = text.match(/^(.*?)(£\s*\d+(?:\.\d{1,2})?)(.*)$/);
    if (!m) return '';
    var before = String(m[1] || '').trim();
    var price = String(m[2] || '').replace(/\s+/g, '');
    var after = String(m[3] || '').trim().replace(/^[,.:;–-]+\s*/, '');
    var priceLine = (before ? before + ' ' : '') + price;
    var inner = '<div class="lb-price-line">' + esc(priceLine) + '</div>';
    if (after) inner += '<div class="lb-offer-sub">' + esc(after) + '</div>';
    return inner;
  }

  function blurbInnerHtml(text, kind) {
    var raw = String(text || '').trim();
    if (!raw) return '';
    kind = String(kind || 'paragraph').toLowerCase();
    // Offer split only when Blocks type is Title/Heading — Subheading/Paragraph/Text
    // honour the picker (staff pick Subheading, print stays that size).
    if ((kind === 'title' || kind === 'heading') && /£\s*\d/.test(raw)) {
      var split = splitOfferHtml(raw);
      if (split) return split;
    }
    return esc(raw).replace(/\n/g, '<br>');
  }

  function cardBlurbHtml(text, kind, place) {
    var raw = String(text || '').trim();
    if (!raw) return '';
    kind = String(kind || 'paragraph').toLowerCase();
    if (['title', 'heading', 'subhead', 'paragraph', 'text'].indexOf(kind) === -1) kind = 'paragraph';
    place = place === 'above' ? 'above' : 'below';
    return '<div class="card-blurb card-blurb-' + kind + ' card-blurb-' + place +
      (place === 'above' && (kind === 'title' || kind === 'heading') ? ' card-offer' : '') +
      (place === 'below' ? ' card-outside' : '') +
      '">' + blurbInnerHtml(raw, kind) + '</div>';
  }

  /** Long-sheet outside text: Title/Heading/Subheading/Paragraph/Text at parent type, not card pt sizes. */
  function sheetBlurbHtml(text, kind, place) {
    var raw = String(text || '').trim();
    if (!raw) return '';
    kind = String(kind || 'paragraph').toLowerCase();
    if (['title', 'heading', 'subhead', 'paragraph', 'text'].indexOf(kind) === -1) kind = 'paragraph';
    place = place === 'above' ? 'above' : 'below';
    var inner = blurbInnerHtml(raw, kind);
    var offer = (place === 'above' && /lb-price-line/.test(inner)) ? ' sheet-offer' : '';
    return '<div class="sheet-blurb sheet-blurb-' + kind + ' sheet-blurb-' + place + offer + '">' +
      inner + '</div>';
  }

  function sheetOutsideParts(rule) {
    var slots = { above: '', aboveKind: 'paragraph', below: '', belowKind: 'paragraph' };
    if (root.EBMenus && root.EBMenus.cardOutsideSlots) {
      slots = root.EBMenus.cardOutsideSlots(rule || {});
    } else if (rule) {
      slots.above = String(rule.above || '').trim();
      slots.below = String(rule.below || '').trim();
      slots.aboveKind = rule.aboveKind || slots.aboveKind;
      slots.belowKind = rule.belowKind || slots.belowKind;
    }
    return {
      slots: slots,
      aboveHtml: sheetBlurbHtml(slots.above, slots.aboveKind, 'above'),
      belowHtml: sheetBlurbHtml(slots.below, slots.belowKind, 'below')
    };
  }

  function cardOutsideWrap(inner, rule) {
    var slots = { above: '', aboveKind: 'heading', below: '', belowKind: 'text' };
    if (root.EBMenus && root.EBMenus.cardOutsideSlots) {
      slots = root.EBMenus.cardOutsideSlots(rule || {});
    } else if (rule) {
      slots.above = String(rule.above || '').trim();
      slots.below = String(rule.below || '').trim();
      slots.aboveKind = rule.aboveKind || slots.aboveKind;
      slots.belowKind = rule.belowKind || slots.belowKind;
    }
    return cardBlurbHtml(slots.above, slots.aboveKind, 'above') +
      (inner || '') +
      cardBlurbHtml(slots.below, slots.belowKind, 'below');
  }

  function cardOfferHtml(text) {
    var raw = String(text || '').trim();
    if (!raw) return '';
    var lines = raw.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var html = '<div class="card-offer">';
    if (lines.length && /^all\s*£|^£\d/i.test(lines[0])) {
      html += '<div class="lb-price-line">' + esc(lines[0]) + '</div>';
      if (lines.length > 1) {
        html += '<div class="lb-offer-sub">' + esc(lines.slice(1).join('\n')).replace(/\n/g, '<br>') + '</div>';
      }
    } else {
      html += esc(raw).replace(/\n/g, '<br>');
    }
    html += '</div>';
    return html;
  }

  function groupBySection(dishes) {
    var sections = [];
    var map = {};
    dishes.forEach(function (d) {
      var s = d.section || 'Dishes';
      if (!map[s]) {
        map[s] = [];
        sections.push({ name: s, dishes: map[s] });
      }
      map[s].push(d);
    });
    return sections;
  }

  function scallop(inner, kind, extraCls) {
    // Real Canva/print frames via border-image so waves sit in the border
    // gutter and never cut through dish text (unlike stretched SVG/PNG fill).
    // box = tight scallop, squarer corners; wide = looser wave, rounder corners.
    // Tip-only also adds scallop-platter (oval + fine scallops via frame-platter.png).
    var cls = kind === 'box' ? 'scallop scallop-box' : 'scallop scallop-wide';
    if (extraCls) cls += ' ' + String(extraCls).trim();
    return '<div class="' + cls + '"><div class="scallop-pad">' + inner + '</div></div>';
  }

  function oppositeScallopKind(kind) {
    return kind === 'wide' ? 'box' : 'wide';
  }

  function firstScallopKind(html) {
    var m = String(html || '').match(/\bscallop-(box|wide)\b/);
    return m ? m[1] : '';
  }

  function setFirstScallopKind(html, kind) {
    html = String(html || '');
    if (kind !== 'box' && kind !== 'wide') return html;
    if (!/\bscallop-(box|wide)\b/.test(html)) return html;
    return html.replace(/\bscallop-(box|wide)\b/, 'scallop-' + kind);
  }

  /** Two matching rectangles never sit side by side — neighbour uses the other wave.
   *  Tip-only sell words stay the fine-scallop oval; flip the other column instead. */
  function contrastAdjacentScallops(leftHtml, rightHtml) {
    var lk = firstScallopKind(leftHtml);
    var rk = firstScallopKind(rightHtml);
    if (lk && rk && lk === rk) {
      if (/sandwich-tip-only/.test(rightHtml)) {
        leftHtml = setFirstScallopKind(leftHtml, oppositeScallopKind(rk));
      } else if (/sandwich-tip-only/.test(leftHtml)) {
        rightHtml = setFirstScallopKind(rightHtml, oppositeScallopKind(lk));
      } else {
        rightHtml = setFirstScallopKind(rightHtml, oppositeScallopKind(lk));
      }
    }
    return { leftHtml: leftHtml, rightHtml: rightHtml };
  }

  function sectionTitle(name) {
    return '<div class="sec-title">' + esc(name) + '</div>';
  }

  function promoRooms() {
    return renderPromoBank([
      { title: 'Stay a While', body: 'we’ve got a handful of cosy en-suite rooms if you’d like to settle in for the night.' },
      { title: 'Gatherings', body: 'whether it’s a quiet supper or a special get together, we’re always happy to host your event' }
    ]);
  }

  function formatBankDate(dateStr) {
    if (root.EBMenus && root.EBMenus.formatPromoDate) return root.EBMenus.formatPromoDate(dateStr);
    return String(dateStr || '');
  }

  /** One scalloped event/selling box. frameKind: 'box' (rect) or 'wide' (oval wave). */
  function renderOnePromoBox(promos, frameKind) {
    promos = (promos || []).filter(function (p) { return p && p.title; });
    if (!promos.length) return '';
    var inner = '<div class="promo">';
    promos.forEach(function (p) {
      inner += '<div class="promo-title">' + esc(p.title);
      if (p.date) inner += ' <span class="promo-date">' + esc(formatBankDate(p.date)) + '</span>';
      inner += '</div>';
      if (p.body) inner += '<p>' + esc(p.body) + '</p>';
    });
    inner += '</div>';
    return scallop(inner, frameKind === 'wide' ? 'wide' : 'box');
  }

  /**
   * Event panels: at most one box (1–2 blurbs). Never stack multiple scallops
   * in one column — that breaks the equal-finish golden rule beside a short list.
   */
  function renderPromoBank(promos, frameKind) {
    promos = (promos || []).filter(function (p) { return p && p.title; });
    if (!promos.length) return '';
    return renderOnePromoBox(promos.slice(0, 2), frameKind);
  }

  function promoTitleKey(p) {
    return String(p && p.title != null ? p.title : p || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function promoBodyKey(p) {
    return String(p && p.body != null ? p.body : '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function filterUnusedPromos(promos, excludeTitles) {
    var exclude = {};
    (excludeTitles || []).forEach(function (t) {
      if (t && typeof t === 'object') {
        var tk = promoTitleKey(t);
        var bk = promoBodyKey(t);
        if (tk) exclude[tk] = true;
        if (bk) exclude['body:' + bk] = true;
        return;
      }
      var raw = String(t || '');
      if (/^body:/i.test(raw)) {
        var bodyK = raw.replace(/^body:/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (bodyK) exclude['body:' + bodyK] = true;
        return;
      }
      var k = promoTitleKey(raw);
      if (k) exclude[k] = true;
    });
    return (promos || []).filter(function (p) {
      if (!p || !p.title) return false;
      if (exclude[promoTitleKey(p)]) return false;
      var bk = promoBodyKey(p);
      if (bk && exclude['body:' + bk]) return false;
      return true;
    });
  }

  function usedKeysFromPromos(list) {
    var keys = [];
    (list || []).forEach(function (p) {
      if (!p) return;
      if (typeof p === 'string') {
        if (p) keys.push(p);
        return;
      }
      if (p.title) keys.push(p.title);
      var bk = promoBodyKey(p);
      if (bk) keys.push('body:' + bk);
    });
    return keys;
  }

  /**
   * Each feature-panel title/body at most once per printed menu (both pages).
   * Later copies are stripped — leave space empty rather than reprint ALL TIPS.
   */
  var FEATURE_BOX_RE = /<div class="scallop(?:\s+scallop-(?:box|wide))?">\s*<div class="scallop-pad">\s*<div class="promo">\s*(?:<div class="promo-title">[\s\S]*?<\/div>\s*(?:<p>[\s\S]*?<\/p>\s*)*)+<\/div>\s*<\/div>\s*<\/div>/g;

  function featurePanelTitlesFromHtml(html) {
    var titles = [];
    String(html || '').replace(FEATURE_BOX_RE, function (block) {
      var tm = /<div class="promo-title">([\s\S]*?)<\/div>/g;
      var m;
      while ((m = tm.exec(block))) {
        var t = String(m[1]).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        if (t) titles.push(t);
      }
      return block;
    });
    return titles;
  }

  function uniqueFeaturePanelsHtml(html) {
    var seenTitle = {};
    var seenBody = {};
    return String(html || '').replace(FEATURE_BOX_RE, function (full) {
      var titles = [];
      var tm = /<div class="promo-title">([\s\S]*?)<\/div>/g;
      var m;
      while ((m = tm.exec(full))) {
        var t = String(m[1]).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (t) titles.push(t);
      }
      var bodies = [];
      var bm = /<p>([\s\S]*?)<\/p>/g;
      while ((m = bm.exec(full))) {
        var b = String(m[1]).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (b) bodies.push(b);
      }
      var dup = titles.some(function (t) { return seenTitle[t]; }) ||
        bodies.some(function (b) { return seenBody[b]; });
      if (dup) return '';
      titles.forEach(function (t) { seenTitle[t] = true; });
      bodies.forEach(function (b) { seenBody[b] = true; });
      return full;
    });
  }

  /**
   * Height of a leftover feature panel. Long dated events (Sip & Paint) score
   * much taller than Stay a While / Gatherings. Unit model was too optimistic
   * (flow197) — dated events clipped while fit!==over; score them pessimistically.
   */
  var FEATURE_GAP_UNITS = 2.4;
  function promoUnits(p) {
    if (!p) return 0;
    var body = String(p.body || '');
    // Evergreens stay near the old model; only dated events (Sip & Paint) get
    // a pessimistic score so they are not jammed into Sides leftovers.
    var u = 3.4;
    u += 1.8;
    if (p.date) {
      u += 3.2;
      u += 1.2 + Math.floor(body.length / 42) * 1.1;
    } else {
      u += 1 + Math.floor(body.length / 58);
    }
    return u;
  }

  /**
   * Leftover under food (kids|desserts) may only take a small evergreen box.
   * Dated events (Sip & Paint) are never auto-picked into that hole.
   */
  function isSmallLeftoverPromo(p) {
    if (!p || !p.title || p.date) return false;
    return promoUnits(p) <= 8.5;
  }

  /**
   * Smallest panel(s) that fit leftover. withGap (kids leftover) reserves a
   * decent band after the food and only allows Stay a While / Gatherings-size
   * copy; page-1 / general column fill prefers a dated event when it fits,
   * then the smallest evergreen — never jam an oversized Sip & Paint.
   */
  function pickFittingPromos(pool, leftover, n, withGap) {
    var list = (pool || []).slice();
    if (withGap) list = list.filter(isSmallLeftoverPromo);
    var budget = (leftover || 0) - (withGap ? FEATURE_GAP_UNITS : 0);
    if (budget < 4 || !list.length || n < 1) return [];
    var ranked = list.slice().sort(function (a, b) {
      // Prefer the SMALLEST panel that fits. Dated events (Sip & Paint) only win
      // when the hole is clearly large enough — never jam a tall event into a
      // Sides leftover and clip the allergy footer.
      var ua = promoUnits(a);
      var ub = promoUnits(b);
      if (ua !== ub) return ua - ub;
      var da = a && a.date ? 1 : 0;
      var db = b && b.date ? 1 : 0;
      return da - db;
    });
    var out = [];
    var used = 0;
    ranked.forEach(function (p) {
      if (out.length >= n) return;
      var u = promoUnits(p);
      if (used + u <= budget) {
        out.push(p);
        used += u;
      }
    });
    return out;
  }

  /**
   * GENERAL leftover rule for every Generate / every opposite-column pair:
   * After food is placed at min type, any leftover column gap large enough for
   * a panel is filled — never leave a Sunday-sized hole under Little Bells (or
   * tip|Sides / Sharing|Burgers) empty. Food under the short column when it
   * roughly levels the taller neighbour; else one feature panel (never reprint).
   * Tip-only sell stays an oval scalloped platter. Never clip food — overflow
   * / keepContentOnPage may drop the panel only when the sheet still overflows.
   * clear = how much shorter the short side must be; slack = overshoot vs tall.
   */
  function foodFitsColumnLeftover(shortU, tallU, foodU, opts) {
    opts = opts || {};
    var clear = opts.clear != null ? opts.clear : 2.5;
    var slack = opts.slack != null ? opts.slack : 12;
    if (!(foodU > 0)) return false;
    if (shortU + clear >= tallU) return false;
    if (shortU + foodU > tallU + slack) return false;
    return true;
  }

  /**
   * Which side of a pair should take nest food ('left'|'right'), or null.
   * Same rule for Sharing|Burgers, tip|Specials, Sides|Sandwiches,
   * Little Bells|Desserts — whoever is short and can take the food.
   */
  function planNestInPairLeftover(leftU, rightU, foodU, opts) {
    var leftOk = foodFitsColumnLeftover(leftU, rightU, foodU, opts);
    var rightOk = foodFitsColumnLeftover(rightU, leftU, foodU, opts);
    if (leftOk && rightOk) {
      // Prefer the larger hole so leftover air shrinks more.
      return ((rightU || 0) - (leftU || 0)) >= ((leftU || 0) - (rightU || 0))
        ? 'left' : 'right';
    }
    if (leftOk) return 'left';
    if (rightOk) return 'right';
    return null;
  }

  /**
   * Place feature panels only to even opposite columns.
   * leftFood / rightFood = rough height units of the food stacks.
   * Positive (rightFood - leftFood) means the LEFT column is shorter → fill left.
   * A panel must FIT the leftover minus a gap — skip long events that would
   * sit flush under the category or overshoot the taller food column.
   * opts.force = { shorter:'left'|'right'|'even', panels:0|1|2 } from Gemini
   * opts.excludeTitles = titles already printed on an earlier page (never reuse).
   * Returns usedTitles so the next page can skip them.
   */
  function planPromoFill(leftFood, rightFood, promos, opts) {
    opts = opts || {};
    var leftKind = opts.leftFrame === 'wide' ? 'wide' : 'box';
    var rightKind = opts.rightFrame === 'wide' ? 'wide' : 'box';
    if (opts.rightFrame == null) rightKind = leftKind === 'box' ? 'wide' : 'box';
    var defaults = [
      { title: 'Stay a While', body: 'we’ve got a handful of cosy en-suite rooms if you’d like to settle in for the night.' },
      { title: 'Gatherings', body: 'whether it’s a quiet supper or a special get together, we’re always happy to host your event' },
      // Third evergreen so page-2 leftovers can still fill after page 1 spent Stay/Gatherings.
      { title: 'Pub Quiz', body: 'Join us for our pub quiz — teams welcome, cash prizes, from 8pm.' }
    ];
    var excludeTitles = opts.excludeTitles || [];
    var list = filterUnusedPromos(promos, excludeTitles);
    if (!list.length) list = filterUnusedPromos(defaults, excludeTitles);
    var pool = list.slice();
    var di = 0;
    while (pool.length < 4 && di < defaults.length * 2) {
      var d = defaults[di % defaults.length];
      var key = promoTitleKey(d);
      var blocked = excludeTitles.some(function (t) { return promoTitleKey(t) === key; }) ||
        pool.some(function (p) { return promoTitleKey(p) === key; });
      if (!blocked) pool.push(d);
      di += 1;
    }

    function stackForShort(side, panels, leftover, allowSmall) {
      var kind = side === 'left' ? leftKind : rightKind;
      var alt = kind === 'box' ? 'wide' : 'box';
      var n = Math.max(0, Math.min(2, parseInt(panels, 10) || 0));
      var hole = leftover != null ? leftover : Math.abs((rightFood || 0) - (leftFood || 0));
      // Page leftover is a HARD ceiling — never place a panel taller than the
      // printable spare room (empty-partner Sip & Paint was clipping while
      // unit fit!==over because we inflated the hole to 8 and ignored pageBudget).
      var pageBudget = opts.pageBudget;
      var fitHole = hole;
      if (pageBudget != null) fitHole = Math.min(fitHole, Math.max(0, pageBudget));
      // Only inflate when we have real page spare (or no page gate).
      if ((allowSmall || opts.force) && (pageBudget == null || pageBudget >= 8)) {
        fitHole = Math.max(fitHole, Math.min(8, pageBudget != null ? pageBudget : 8));
      }
      var fit = pickFittingPromos(pool, fitHole, n, !!opts.shortOnly);
      // Fallback without gap tax — same as pre-flow199 (modest Stay still fits).
      if (!fit.length && (allowSmall || opts.force) && (pageBudget == null || pageBudget >= 6)) {
        var fb = Math.min(8, pageBudget != null ? Math.max(pageBudget, 6) : 8);
        fit = pickFittingPromos(pool, fb, 1, false);
      }
      if (!fit.length) {
        return { left: '', right: '', note: 'Leftover too small for a feature panel', usedTitles: [] };
      }
      var used = usedKeysFromPromos(fit);
      var html = fit.length >= 2
        ? renderOnePromoBox([fit[0]], kind) + renderOnePromoBox([fit[1]], alt)
        : renderOnePromoBox(fit, kind);
      if (side === 'left') {
        return { left: html, right: '', note: 'Feature under shorter left column', usedTitles: used };
      }
      return { left: '', right: html, note: 'Feature under shorter right column', usedTitles: used };
    }

    var gap = (rightFood || 0) - (leftFood || 0);
    var hole = Math.abs(gap);
    var force = opts.force || null;
    if (force && force.shorter && force.shorter !== 'even') {
      var forcedPanels = Math.max(1, Math.min(2, parseInt(force.panels, 10) || 1));
      if (forcedPanels > 1 && hole < 12) forcedPanels = 1;
      forcedPanels = Math.min(forcedPanels, Math.max(1, pool.length));
      if (!pool.length) {
        return { left: '', right: '', note: 'No unused feature panels left', usedTitles: [] };
      }
      if (force.shorter === 'left' || force.shorter === 'right') {
        return stackForShort(force.shorter, forcedPanels, hole, true);
      }
    }

    // Food pairs: only plug the shorter column. Never add a panel under both
    // when the stacks are already close — that inflates the taller puddings.
    if (opts.shortOnly) {
      if (gap > 1.2) return stackForShort('left', gap > 9 ? 2 : 1, hole, true);
      if (gap < -1.2) return stackForShort('right', -gap > 9 ? 2 : 1, hole, true);
      return { left: '', right: '', note: 'No feature panels — columns already even', usedTitles: [] };
    }
    if (gap > 2.5) return stackForShort('left', gap > 9 ? 2 : 1, hole, true);
    if (gap < -2.5) return stackForShort('right', -gap > 9 ? 2 : 1, hole, true);
    // Near-even opposite food columns: fill BOTH sides when two unused panels
    // fit (Sharing|Burgers left an empty Burgers half after Stay / Tips went left).
    // Do not require a large pageBudget — unit leftover under-counts visual air
    // (Charles screenshots: empty Burgers column while page still had room).
    if (pool.length && Math.abs(gap) <= 2.5) {
      var evenHole = Math.max(hole, 8);
      if (opts.pageBudget != null) evenHole = Math.min(evenHole, Math.max(evenHole, opts.pageBudget));
      if (evenHole < 6) evenHole = 8;
      if (pool.length >= 2) {
        var leftFit = pickFittingPromos(pool, evenHole, 1, !!opts.shortOnly);
        var rightPool = filterUnusedPromos(pool, usedKeysFromPromos(leftFit));
        var rightFit = pickFittingPromos(rightPool, evenHole, 1, !!opts.shortOnly);
        if (leftFit.length && rightFit.length) {
          return {
            left: renderOnePromoBox(leftFit, leftKind),
            right: renderOnePromoBox(rightFit, rightKind),
            note: 'Feature panels under both near-even columns',
            usedTitles: usedKeysFromPromos(leftFit.concat(rightFit))
          };
        }
      }
      return stackForShort(gap >= 0 ? 'left' : 'right', 1, evenHole, true);
    }
    return { left: '', right: '', note: 'No feature panels — columns already even', usedTitles: [] };
  }

  /**
   * Rough opposite-column food units for the Gemini pre-release check.
   * Any sheet with uneven stacks must get feature panels before PDF opens.
   */
  function measureOppositeColumns(menu, dishes, plan) {
    var layout = (plan && plan.layout) || {};
    var bag = (layout && layout.bag) || pickSections(orderDishesForPrint(dishes || []));
    var p1 = layout.p1 || {};
    var split = splitClassicsBag(bag.classics);
    var burgerDishes = (bag.burgers && bag.burgers.dishes) ? bag.burgers.dishes.slice() : [];
    if (split.burgers && split.burgers.length) burgerDishes = burgerDishes.concat(split.burgers);
    var classicDishes = split.classics || [];
    var sandList = sandwichDishesOf(bag);
    var shareDishes = (bag.sharing && bag.sharing.dishes) ? bag.sharing.dishes : [];
    var leftFood = 0;
    var rightFood = 0;
    if (shareDishes.length) leftFood += sectionUnits({ name: 'Sharing', dishes: shareDishes }, false);
    if (burgerDishes.length) rightFood += sectionUnits({ name: 'Burgers', dishes: burgerDishes }, false);
    if (classicDishes.length) rightFood += sectionUnits({ name: 'Pub Classics', dishes: classicDishes }, false);
    // Tip/sell box and Sides sit under the shorter stack (named fillings stay left).
    if (p1.sandwiches && sandList.length) leftFood += sandwichesPackCost(bag);
    else if (p1.sandwiches) {
      if (leftFood <= rightFood) leftFood += COST.sandwiches;
      else rightFood += COST.sandwiches;
    }
    if (p1.sidesOnP1 && bag.sides) {
      var sideU1 = sectionUnits(bag.sides, false);
      var gapL = Math.abs((leftFood + sideU1) - rightFood);
      var gapR = Math.abs(leftFood - (rightFood + sideU1));
      // Match buildLong: prefer not under Sharing when both gaps are similar.
      if (shareDishes.length && Math.abs(gapL - gapR) <= 2.5) rightFood += sideU1;
      else if (gapL <= gapR) leftFood += sideU1;
      else rightFood += sideU1;
    }
    var gap = rightFood - leftFood;
    var page1 = {
      leftFood: Math.round(leftFood * 10) / 10,
      rightFood: Math.round(rightFood * 10) / 10,
      gap: Math.round(gap * 10) / 10,
      shorter: Math.abs(gap) <= 2.5 ? 'even' : (gap > 0 ? 'left' : 'right'),
      leftLabel: p1.sandwiches ? 'Sandwiches / events' : 'Events / sharing',
      rightLabel: 'Burgers / Pub Classics'
    };
    var page2 = null;
    if (layout.pages >= 2 && layout.p2) {
      var sideList = (layout.p2.sidesOnP2 && bag.sides && bag.sides.dishes) ? bag.sides.dishes : [];
      var left2 = sideList.length ? sectionUnits(bag.sides, false) : 0;
      if (layout.p2.sidesOnP2 && bag.sauces) left2 += sectionUnits(bag.sauces, false);
      var right2 = layout.p2.sandwiches ? sandwichesPackCost(bag) : 0;
      // Little Bells Column is its own opposite-column pair (food first, else panels).
      var littleRuleM = null;
      var dessRuleM = null;
      var sideRuleM = null;
      if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
        littleRuleM = kidsRuleForPrint_(
          root.EBMenus.sectionLayoutFor('Little Bells', plan && plan.sectionLayout));
        dessRuleM = root.EBMenus.sectionLayoutFor('Desserts', plan && plan.sectionLayout);
        sideRuleM = root.EBMenus.sectionLayoutFor('Sides', plan && plan.sectionLayout);
      }
      var kidsCol = !!(bag.littleBells && bag.littleBells.dishes && bag.littleBells.dishes.length &&
        littleRuleM && wantsColumn(littleRuleM));
      if (kidsCol) {
        var kidsU2 = sectionUnits(bag.littleBells, !!(littleRuleM && littleRuleM.frame)) +
          wrapUnits(bag.littleBells);
        var dessCol = !!(dessRuleM && wantsColumn(dessRuleM) && bag.desserts && bag.desserts.dishes &&
          bag.desserts.dishes.length);
        var sidesColPartner = !!(sideRuleM && wantsColumn(sideRuleM) && bag.sides && bag.sides.dishes &&
          bag.sides.dishes.length && !(layout.p1 && layout.p1.sidesOnP1));
        left2 += kidsU2;
        if (dessCol) {
          right2 += sectionUnits(bag.desserts, !!(dessRuleM && dessRuleM.frame)) +
            wrapUnits(bag.desserts);
        } else if (sidesColPartner) {
          right2 += sectionUnits(bag.sides, false);
          // Sides already counted in the bottom pair — avoid double-count when only kids|sides.
          if (sideList.length) left2 -= sectionUnits(bag.sides, false);
        }
        // else right stays short → feature panels required on the right
      }
      var gap2 = right2 - left2;
      page2 = {
        leftFood: Math.round(left2 * 10) / 10,
        rightFood: Math.round(right2 * 10) / 10,
        gap: Math.round(gap2 * 10) / 10,
        shorter: Math.abs(gap2) <= 2.5 ? 'even' : (gap2 > 0 ? 'left' : 'right'),
        leftLabel: kidsCol ? (kidsPrintTitle() + ' / Sides') : 'Sides / sauces',
        rightLabel: layout.p2.sandwiches ? 'Sandwiches' : (kidsCol ? 'Desserts / Sides / events' : 'Events')
      };
    }
    return { page1: page1, page2: page2 };
  }

  /**
   * Split event wording across the two columns so both columns finish
   * at roughly the same height (start aligned, end aligned).
   * Prefer planPromoFill when food-unit estimates are known.
   */
  function splitPromosForColumns(promos, opts) {
    opts = opts || {};
    if (opts.leftFood != null || opts.rightFood != null) {
      return planPromoFill(opts.leftFood || 0, opts.rightFood || 0, promos, opts);
    }
    // Fallback without estimates: at most one box per column, max 2 blurbs each
    var leftKind = opts.leftFrame === 'wide' ? 'wide' : 'box';
    var rightKind = opts.rightFrame
      ? (opts.rightFrame === 'wide' ? 'wide' : 'box')
      : (leftKind === 'box' ? 'wide' : 'box');
    var list = (promos || []).filter(function (p) { return p && p.title; });
    if (!list.length) {
      list = [
        { title: 'Stay a While', body: 'we’ve got a handful of cosy en-suite rooms if you’d like to settle in for the night.' },
        { title: 'Gatherings', body: 'whether it’s a quiet supper or a special get together, we’re always happy to host your event' }
      ];
    }
    if (list.length > 4) list = list.slice(0, 4);
    if (list.length === 1) {
      return { left: renderOnePromoBox(list, leftKind), right: '' };
    }
    if (list.length === 2) {
      return {
        left: renderOnePromoBox([list[0]], leftKind),
        right: renderOnePromoBox([list[1]], rightKind)
      };
    }
    if (list.length === 3) {
      return {
        left: renderOnePromoBox(list.slice(0, 2), leftKind),
        right: renderOnePromoBox([list[2]], rightKind)
      };
    }
    return {
      left: renderOnePromoBox(list.slice(0, 2), leftKind),
      right: renderOnePromoBox(list.slice(2, 4), rightKind)
    };
  }

  /**
   * True when one column has real food and the other is empty/near-empty.
   * Two little feature panels cannot fill that hole — span the food full-width
   * and put a pair of panels as a footer row instead.
   */
  function orphanColumnHole(leftFood, rightFood) {
    var L = leftFood || 0;
    var R = rightFood || 0;
    if (L >= 6 && R < 2.5) return true;
    if (R >= 6 && L < 2.5) return true;
    return false;
  }

  /** Foot feature pair needs comfortable spare room — never jam at min type. */
  var FOOT_PROMO_MIN_LEFT = 18;
  function canFitFootPromos(leftover) {
    return (leftover || 0) >= FOOT_PROMO_MIN_LEFT;
  }

  /**
   * One leftover column panel (Gatherings under Little Bells, etc.) still needs
   * real spare room after food + section notes. Omit rather than clip into the
   * allergy footer — same hard rule as foot pairs, slightly smaller hole.
   */
  /** Raised so barely-clear leftover cannot plant Sip & Paint and clip Sides. */
  var COL_PROMO_MIN_LEFT = 16;
  function canFitColumnPromos(leftover) {
    return (leftover || 0) >= COL_PROMO_MIN_LEFT;
  }

  /**
   * Two feature panels side-by-side under a full-width food block.
   * Prefer unused titles; pad with evergreen defaults so we always try to fill.
   */
  function footPromoPair(promos, opts) {
    opts = opts || {};
    var defaults = [
      { title: 'Stay a While', body: 'we’ve got a handful of cosy en-suite rooms if you’d like to settle in for the night.' },
      { title: 'Gatherings', body: 'whether it’s a quiet supper or a special get together, we’re always happy to host your event' }
    ];
    var exclude = opts.excludeTitles || [];
    var pool = filterUnusedPromos(promos, exclude);
    if (!pool.length) pool = filterUnusedPromos(defaults, exclude);
    var di = 0;
    while (pool.length < 2 && di < defaults.length * 2) {
      var d = defaults[di % defaults.length];
      var key = promoTitleKey(d);
      var blocked = exclude.some(function (t) { return promoTitleKey(t) === key; }) ||
        pool.some(function (p) { return promoTitleKey(p) === key; });
      if (!blocked) pool.push(d);
      di += 1;
    }
    if (!pool.length) return { html: '', usedTitles: [] };
    if (pool.length === 1) {
      return {
        html: '<div class="foot-promos foot-promos-one">' + renderOnePromoBox([pool[0]], 'wide') + '</div>',
        usedTitles: usedKeysFromPromos([pool[0]])
      };
    }
    return {
      html: '<div class="cols foot-promos">' +
        '<div class="col">' + renderOnePromoBox([pool[0]], 'box') + '</div>' +
        '<div class="col">' + renderOnePromoBox([pool[1]], 'wide') + '</div>' +
        '</div>',
      usedTitles: usedKeysFromPromos([pool[0], pool[1]])
    };
  }

  /** One promo box sized to sit beside a short partner (e.g. Sides on page 2). */
  function promoBesidePartner(promos, partnerUnits, frameKind) {
    var list = (promos || []).filter(function (p) { return p && p.title; });
    if (!list.length) return '';
    // Rough: each blurb ≈ 4–5 units; one box only. Match partner — never taller stack.
    var maxBlurbs = 1;
    if (partnerUnits >= 8) maxBlurbs = 2;
    if (partnerUnits < 3) return ''; // almost no partner — skip panels rather than hang alone
    return renderOnePromoBox(list.slice(0, maxBlurbs), frameKind || 'box');
  }

  function sandwichNote(dishes, opts) {
    opts = opts || {};
    var frameKind = opts.frame === 'wide' ? 'wide' : 'box';
    var spiel = String(opts.note || '').trim();
    if (!spiel) {
      spiel = '(12 – 2.45 pm Mon to Fri; 12 – 4.30 pm Sat)\nAll served with fries and salad.';
    }
    var lines = spiel.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    var inner = '<div class="promo sandwich-promo">';
    inner += '<div class="promo-head"><span class="promo-title">Sandwiches</span></div>';
    lines.forEach(function (line, i) {
      inner += '<p class="' + (i === 0 ? 'note-line' : 'desc') + '">' + esc(line) + '</p>';
    });
    inner += '</div>';
    if (opts.alignTitle) {
      return (
        '<div class="sandwich-aligned">' +
          '<div class="promo-head pair-head">' +
            '<span class="sec-title soft-left">Sandwiches</span>' +
          '</div>' +
          scallop(inner.replace(/<div class="promo-head">[\s\S]*?<\/div>/, ''), frameKind) +
        '</div>'
      );
    }
    return scallop(inner, frameKind);
  }

  /** Named sandwich fillings (skip a lone “Sandwiches” heading row). */
  function sandwichDishesOf(bag) {
    var list = (bag && bag.sandwiches && bag.sandwiches.dishes) || [];
    return list.filter(function (d) {
      return d && d.name && !/^sandwiches?\s*$/i.test(String(d.name).trim());
    });
  }

  function sandwichesPackCost(bag, rule) {
    var dishes = sandwichDishesOf(bag);
    rule = rule || (root.EBMenus && root.EBMenus.sectionLayoutFor
      ? root.EBMenus.sectionLayoutFor('Sandwiches')
      : { note: '', frame: true });
    var framed = !!(rule && rule.frame);
    var hours = noteUnits(rule && (rule.note || rule.above)) + noteUnits(rule && rule.below);
    if (dishes.length) {
      // Frilly + hours line + multi-line descriptions run taller than unit math —
      // weight them so planPromoFill puts enough panels under a short Burgers stack,
      // and so Sharing + Sandwiches are not stacked into a clipping column.
      var base = Math.max(COST.sandwiches, sectionUnits({ name: 'Sandwiches', dishes: dishes }, framed));
      return base + Math.min(6, dishes.length) + hours;
    }
    // Tip-only sell oval is short — do not reserve a full sandwiches column.
    if (rule && rule.tipOnly) return COST.sandwichTip;
    return COST.sandwiches;
  }

  /**
   * Visual height of Sandwiches for opposite-column leveling only.
   * Pack cost above is intentionally heavy for page CLIP; using it for
   * planPromoFill made Sides look shorter than Sandwiches and put Gatherings
   * under the taller Sides stack (PDF preview bug).
   */
  function sandwichesLevelCost(bag, rule) {
    var dishes = sandwichDishesOf(bag);
    rule = rule || (root.EBMenus && root.EBMenus.sectionLayoutFor
      ? root.EBMenus.sectionLayoutFor('Sandwiches')
      : { note: '', frame: true });
    if (!dishes.length) {
      if (rule && rule.tipOnly) return COST.sandwichTip;
      return COST.sandwiches;
    }
    // Frilly frame + hours note add real half-column height beyond dish rows.
    var u = columnFillUnits(
      { name: 'Sandwiches', dishes: dishes },
      rule,
      (rule && (rule.note || rule.above)) || ''
    );
    if (rule && rule.frame) u += 3.2;
    u += noteUnits(rule && rule.below);
    return u;
  }

  /**
   * Sandwiches on a long sheet: category spiel (hours etc.) plus the dish list.
   * tipOnly: compact sell-words oval (Main unticked) — no SANDWICHES title.
   * Else 0 fillings + Tip: sell + note/hours with the section title.
   * Frilly box only when Blocks → Sandwiches → Frilly is Yes (not hard-coded).
   * Host sheet: above + dishes + below all sit inside this section’s box
   * (frilly when Yes). Card menus keep above/below outside via cardOutsideWrap.
   */
  function sandwichesBlock(bag, opts) {
    opts = opts || {};
    var dishes = sandwichDishesOf(bag);
    var rule = opts.rule || { frame: true, note: '', tip: true, sell: '' };
    var tipOnlyEarly = !!(opts.tipOnly || rule.tipOnly);
    // Tip-only sell words always use the large oval/platter — never bare sec-plain,
    // even when Blocks → Sandwiches → Frilly is No (frame:false).
    var wantFrame = tipOnlyEarly ? true : !!rule.frame;
    var frameKind = opts.frame === 'wide' ? 'wide' : 'box';
    var note = (opts.note != null && String(opts.note).trim())
      ? String(opts.note).trim()
      : String(rule.note || '').trim();
    var sell = (opts.sell != null && String(opts.sell).trim())
      ? String(opts.sell).trim()
      : String(rule.sell || '').trim();
    var sandSlots = (root.EBMenus && root.EBMenus.cardOutsideSlots)
      ? root.EBMenus.cardOutsideSlots(rule)
      : { above: String(rule.above || '').trim(), below: String(rule.below || '').trim(),
          aboveKind: rule.aboveKind || 'paragraph', belowKind: rule.belowKind || 'paragraph' };
    var extras = sheetOutsideParts(rule);
    if (!dishes.length) {
      // Tip-only (Main unticked): sell words in a compact oval — not hours/below,
      // and never a lonely SANDWICHES heading that starves the column.
      // Ticked empty: selling words first, then hours / “all served with…”.
      var tipOnly = tipOnlyEarly;
      var spielParts = [];
      if (sell) spielParts.push(sell);
      else spielParts.push('A selection of sandwiches is available — ask the team.');
      if (!tipOnly && note) spielParts.push(note);
      var spiel = spielParts.join('\n');
      // Tip-only: prefer one elegant sell line inside the oval. Keep author
      // newlines if they typed them; do not force an em-dash break (two short
      // lines made the platter taller and threw optical vertical centre).
      var lines = spiel.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
      var noteInner = '<div class="promo sandwich-promo' + (tipOnly ? ' sandwich-tip-only' : '') + '">';
      // Tip-only: sell words only. Full empty tip+hours keeps the section title.
      if (!tipOnly) {
        noteInner += '<div class="promo-head"><span class="promo-title">Sandwiches</span></div>';
      }
      lines.forEach(function (line, i) {
        // Tip-only: every sell line is a note-line (same weight/size) for an even oval.
        var lineCls = tipOnly ? 'note-line' : (i === 0 ? 'note-line' : 'desc');
        noteInner += '<p class="' + lineCls + '">' + esc(line) + '</p>';
      });
      noteInner += '</div>';
      if (opts.hideTitle && !tipOnly) {
        noteInner = noteInner.replace(/<div class="promo-head">[\s\S]*?<\/div>/, '');
      }
      if (!tipOnly) noteInner += extras.belowHtml || '';
      if (!wantFrame) return '<div class="sec-plain">' + noteInner + '</div>';
      // Tip-only chrome: always the fine-scallop oval (wide + scallop-platter) —
      // never rect box, never bare text, never big-lobe waves. Callers that pass
      // frame:'box' for filled sandwiches must not shrink tip-only into a rect.
      if (tipOnly) {
        frameKind = 'wide';
        return scallop(noteInner, frameKind, 'scallop-platter');
      }
      if (opts.alignTitle && !opts.hideTitle && !tipOnly) {
        return (
          '<div class="sandwich-aligned">' +
            '<div class="promo-head pair-head">' +
              '<span class="sec-title soft-left">Sandwiches</span>' +
            '</div>' +
            scallop(noteInner.replace(/<div class="promo-head">[\s\S]*?<\/div>/, ''), frameKind) +
          '</div>'
        );
      }
      return scallop(noteInner, frameKind);
    }
    var noteHtml = extras.aboveHtml;
    if (!noteHtml && note && note !== sandSlots.below) {
      noteHtml = '<div class="sec-note">' + esc(note).replace(/\n/g, '<br>') + '</div>';
    }
    var afterHtml = extras.belowHtml;
    var body = noteHtml + listDishes(dishes) + afterHtml;
    var titled = sectionTitle('Sandwiches') + body;
    if (opts.hideTitle) {
      return wantFrame ? scallop(body, frameKind) : '<div class="sec-plain">' + body + '</div>';
    }
    if (opts.alignTitle) {
      var inner = wantFrame ? scallop(body, frameKind) : '<div class="sec-plain">' + body + '</div>';
      return (
        '<div class="sandwich-aligned">' +
          '<div class="promo-head pair-head">' +
            '<span class="sec-title soft-left">Sandwiches</span>' +
          '</div>' +
          inner +
        '</div>'
      );
    }
    if (!wantFrame) return '<div class="sec-plain">' + titled + '</div>';
    return scallop(titled, frameKind);
  }

  /** Prefer shared tidy from menus.js when available (priced desc orphans too). */
  function looksLikeDescFragment(name) {
    if (root.EBMenus && root.EBMenus.looksLikeDescFragment) {
      return root.EBMenus.looksLikeDescFragment(name);
    }
    var n = String(name || '').trim();
    if (!n || n.length > 100) return false;
    if (/^(serves?|served|with|and|filled|ask |see |all served|rings?|bacon|onion|fries|salad|streaky|brioche|mayo|cheese|monter|horseradish|honey|ciabatta)/i.test(n)) {
      return true;
    }
    if (/^[a-z]/.test(n) && !/burger|haddock|pie|fish|steak|salad|arancini|cocktail/i.test(n)) {
      return true;
    }
    return false;
  }

  function isSandwichDish(d) {
    if (!d) return false;
    if (isSandwich(d.section)) return true;
    return /^sandwiches?\b/i.test(d.name || '');
  }

  /**
   * Merge orphan “description” rows back onto the previous dish (including
   * priced garnish lines under an unpriced title), then keep sandwich notes tidy.
   */
  function tidyDishesForPrint(dishes) {
    var list = dishes || [];
    if (root.EBMenus && root.EBMenus.tidyOrphanDescriptions) {
      list = root.EBMenus.tidyOrphanDescriptions(list);
    } else {
      var out = [];
      list.forEach(function (raw) {
        var d = {
          id: raw.id,
          section: raw.section,
          name: raw.name,
          description: raw.description || '',
          price: raw.price || '',
          tags: raw.tags || '',
          lunchClub: !!raw.lunchClub,
          fromMenu: raw.fromMenu
        };
        var price = cleanPrice(d.price);
        var prev = out.length ? out[out.length - 1] : null;
        var prevPrice = prev && cleanPrice(prev.price);
        if (prev && looksLikeDescFragment(d.name) && (!price || !prevPrice)) {
          var bit = d.name + (d.description ? ', ' + d.description : '');
          prev.description = prev.description ? (prev.description + ', ' + bit) : bit;
          if (!prevPrice && price) prev.price = d.price;
          return;
        }
        out.push(d);
      });
      list = out;
    }
    return list;
  }

  function splitClassicsBag(sec) {
    // Peel obvious burgers out of a Classics list (Wagyu / “Burger” in the name).
    var classics = [];
    var burgers = [];
    var sandwichBits = [];
    ((sec && sec.dishes) || []).forEach(function (d) {
      if (isSandwich(d.section) || /^sandwiches?\b/i.test(d.name || '')) sandwichBits.push(d);
      else if (/\bburger\b/i.test(d.name || '') || /\bwagyu\b/i.test(d.name || '')) burgers.push(d);
      else classics.push(d);
    });
    return {
      classics: classics,
      burgers: burgers,
      sandwiches: sandwichBits,
      classicsTitle: 'Pub Classics',
      burgersTitle: 'Burgers'
    };
  }

  /** Sides list must not repeat the sandwiches selling box. */
  function sidesForPrint(bag) {
    if (!bag.sides || !bag.sides.dishes) return null;
    var dishes = bag.sides.dishes.filter(function (d) {
      return !isSandwich(d.name) && !/^sandwiches?\b/i.test(d.name || '');
    });
    if (!dishes.length) return null;
    return { name: bag.sides.name, dishes: dishes };
  }

  function fillClass(leftover) {
    // Start denser when the sheet is full; browser fit script can step down further.
    if (leftover > 22) return 'fill-airy';
    if (leftover > 14) return 'fill-roomy';
    if (leftover > 6) return 'fill-normal';
    if (leftover > -2) return 'fill-tight';
    return 'fill-compact';
  }

  function isNibbles(name) {
    return /nibble|light bite/i.test(name || '');
  }
  function isClassics(name) {
    // Match “Pub Classics” and legacy “Pub classics & Burgers”
    return /classic/i.test(name || '');
  }
  function isBurgers(name) {
    return /^burgers?$/i.test(String(name || '').trim());
  }
  function isSharing(name) {
    return /shar(e|ing)|for the table/i.test(name || '') && !/special/i.test(name || '');
  }
  function isItemBoost(name) {
    return /item\s*boost|fish of the day|pie of the day|catch of the day/i.test(
      String(name || '').trim()
    );
  }
  function isSpecials(name) {
    return /^specials?$|today.?s specials?|chef.?s special|^special\s*(starters?|mains?|desserts?)$/i.test(
      String(name || '').trim()
    );
  }
  function isSpecialStarters(name) {
    return /special\s*starters?/i.test(String(name || '').trim());
  }
  function isSpecialMains(name) {
    return /special\s*mains?/i.test(String(name || '').trim()) ||
      (/^specials?$|today.?s specials?|chef.?s special/i.test(String(name || '').trim()) &&
        !isSpecialStarters(name) && !isSpecialDesserts(name));
  }
  function isSpecialDesserts(name) {
    return /special\s*desserts?/i.test(String(name || '').trim());
  }
  function isSides(name) {
    return /^sides?$/i.test(name || '');
  }
  function isSandwich(name) {
    return /sandwich/i.test(name || '');
  }
  function isSauce(name) {
    return /^sauces?$/i.test(String(name || '').trim());
  }
  function isDessert(name) {
    return /dessert/i.test(name || '');
  }
  function isMains(name) {
    return /^mains?$/i.test(name || '');
  }
  function isSundayRoasts(name) {
    return /sunday\s*roasts?|^roasts?$/i.test(String(name || '').trim());
  }
  function isLittleBells(name) {
    // Id stays little-bells; Windmill display name is Little Ones.
    return /little\s*(bells|ones)|kids?\s*menu|children.?s/i.test(String(name || '').trim());
  }

  /** Printed kids heading — Windmill never shows the Eight Bells “Little Bells” name. */
  function kidsPrintTitle() {
    return isWindmillPrint() ? 'Little Ones' : 'Little Bells';
  }

  /**
   * Scrub Eight Bells kids chrome from a section-layout rule when printing Windmill.
   * Keeps Windmill-book wording; drops stock EB “Little Bells on Sunday…” / £9.50 spiel
   * unless the book set its own non-EB text.
   */
  function kidsRuleForPrint_(rule) {
    rule = rule && typeof rule === 'object' ? Object.assign({}, rule) : {};
    if (!isWindmillPrint()) return rule;
    function scrub(t) {
      t = String(t == null ? '' : t).replace(/\r\n/g, '\n').trim();
      if (!t) return '';
      // Stock Eight Bells Sunday kids line — never print on Windmill.
      if (/little\s*bells/i.test(t) && /on\s+sunday|half\s+(the\s+)?price/i.test(t)) return '';
      if (/on\s+sundays?,?\s*little\s*bells/i.test(t)) return '';
      // Stock Eight Bells £9.50 kids offer (with or without scoop spiel).
      if (/all\s*£\s*9\.50/i.test(t)) return '';
      t = t.replace(/little\s*bells/gi, 'Little Ones');
      return t.trim();
    }
    rule.above = scrub(rule.above);
    rule.below = scrub(rule.below);
    rule.note = scrub(rule.note);
    // If cardOutsideSlots later re-splits note, keep note empty when slots cleared.
    if (!rule.above && !rule.below) rule.note = '';
    return rule;
  }
  /** Sides / Sauces / Little Bells — compact stack, not classical 13px dish breath. */
  function isTightListSection(name) {
    return isSides(name) || isSauce(name) || isLittleBells(name);
  }
  function isStarters(name) {
    return /starter/i.test(name || '') && !isSharing(name) && !isSpecialStarters(name);
  }

  /** Canonical print order — layout brain reorders whatever staff pasted. */
  var SECTION_RANK = [
    { test: isNibbles, rank: 10 },
    { test: isStarters, rank: 20 },
    { test: isSharing, rank: 25 },
    { test: isItemBoost, rank: 27 },
    { test: isSpecialStarters, rank: 28 },
    { test: isSpecialMains, rank: 29 },
    { test: isSpecialDesserts, rank: 71 },
    { test: isClassics, rank: 30 },
    { test: isBurgers, rank: 32 },
    { test: isMains, rank: 40 },
    { test: isLittleBells, rank: 45 },
    { test: isSides, rank: 50 },
    { test: isSauce, rank: 55 },
    { test: isSandwich, rank: 60 },
    { test: isDessert, rank: 70 }
  ];

  function sectionRank(name) {
    for (var i = 0; i < SECTION_RANK.length; i++) {
      if (SECTION_RANK[i].test(name)) return SECTION_RANK[i].rank;
    }
    return 35; // unknown sections sit after classics, before sides
  }

  function isBurgerDish(d) {
    if (!d) return false;
    if (isBurgers(d.section)) return true;
    return /\bburger\b/i.test(d.name || '') || /\bwagyu\b/i.test(d.name || '');
  }

  function orderDishesForPrint(dishes) {
    var list = tidyDishesForPrint(dishes || []).slice();
    // Prefer shared sell-order from menus.js: section flow, then interesting
    // within-section order (expensive first, high/low mix — not import order).
    if (root.EBMenus && typeof root.EBMenus.orderDishesForSell === 'function') {
      return root.EBMenus.orderDishesForSell(list);
    }
    list.forEach(function (d, i) { d._i = i; });
    list.sort(function (a, b) {
      var ra = sectionRank(a.section);
      var rb = sectionRank(b.section);
      if (ra !== rb) return ra - rb;
      return a._i - b._i;
    });
    list.forEach(function (d) { delete d._i; });
    return list;
  }

  /* —— Fluid layout brain ——
     Sizes the selected dishes, splits pages only when needed, and only
     drops in Stay a While / Gatherings / sandwiches / foot logo when
     leftover room lets them sit without opening another page.
     Lunch club copy sits in the allergy footer whenever dishes are ticked. */
  var PAGE = 100;
  var COST = {
    tracker: 2,
    allergy: 4,
    allergyLunch: 2.5,
    logoTop: 10,
    nibblesBox: 2.5,
    sectionHead: 2.8,
    rooms: 9,
    sandwiches: 8,
    /** Tip-only sell oval (no SANDWICHES title) — compact so leftover takes Sides/panels. */
    sandwichTip: 3.2,
    footLogo: 7,
    bottomCols: 1
  };

  /**
   * Adult pub type range (pt). Auto-fit steps between max → min; never above max.
   * Decision rule: if food will not fit one A4 even at MINIMUM type, use two
   * pages and open type toward the maximum. Never clip food off the page.
   */
  var TYPE_RANGE = {
    name: { min: 11, max: 11.5 },
    desc: { min: 10, max: 10 },
    title: { min: 16, max: 22 },
    promo: { min: 11, max: 11.5 },
    /**
     * Dish gap range (px): Generate walks generous → usual min via fill steps +
     * compressGaps. Make it fit may compress further to makeFitMin. Never clip.
     */
    dishGapPx: { min: 9, max: 18, makeFitMin: 5 }
  };
  // One page only with clear headroom at min type — unit model under-counts
  // scalloped boxes / full-width mains vs real browser height.
  var ONE_PAGE_AT_MIN = PAGE - 12;

  function dishUnits(d) {
    // Slightly pessimistic vs real Roboto lines + leaders (clipping is worse
    // than an honest two-pager that can grow type toward the max).
    var u = 1.55;
    if (d.description) {
      u += 1.0 + Math.floor(String(d.description).length / 50) * 0.6;
    }
    // Windmill country-pub type (Crimson dish names) reads taller than the
    // Eight Bells Roboto model the unit tally was tuned for. Stay pessimistic
    // so a Mains prefix never clips the allergy footer.
    if (isWindmillPrint()) u *= 1.42;
    return u;
  }

  /**
   * Extra page units for the classical dish-gap floor vs the 8px model the
   * tally was tuned for. Counts mains / sandwiches / specials that keep the
   * classical breathe — not Sides, Sauces or Little Bells (compact stacks).
   * Not a wrap/penalty tax — only the real min-gap delta (gapPx − 8).
   * Make it fit passes 5px so this tax drops to zero.
   */
  function classicalGapUnits_(dishCount, gapPx) {
    var n = Math.max(0, Number(dishCount) || 0);
    var gap = gapPx != null ? Number(gapPx) : TYPE_RANGE.dishGapPx.min;
    if (!isFinite(gap)) gap = TYPE_RANGE.dishGapPx.min;
    var delta = Math.max(0, gap - 8);
    if (!n || !delta) return 0;
    return n * delta * 0.18;
  }

  function sectionUnits(sec, scalloped) {
    if (!sec || !sec.dishes || !sec.dishes.length) return 0;
    var u = COST.sectionHead + (scalloped ? COST.nibblesBox : 0);
    sec.dishes.forEach(function (d) { u += dishUnits(d); });
    return u;
  }

  /** Blocks “extra info” under a title — counts toward column height for level finishes. */
  function noteUnits(note) {
    var t = String(note || '').trim();
    if (!t) return 0;
    var lines = t.split(/\n/).filter(Boolean).length || 1;
    return Math.min(8, 2 + lines * 1.6 + Math.floor(t.length / 70));
  }

  /**
   * Extra height the unit math misses in a half-column: wrapping descriptions,
   * dietary tags on their own line. Used only to decide leftover feature panels.
   */
  function wrapUnits(sec) {
    var u = 0;
    ((sec && sec.dishes) || []).forEach(function (d) {
      if (!d) return;
      if (d.description) u += 0.8;
      if (d.tags) u += 0.45;
    });
    return u;
  }

  function columnFillUnits(sec, rule, extraNote) {
    return sectionUnits(sec, !!(rule && rule.frame)) + noteUnits(extraNote) + wrapUnits(sec);
  }

  function pickSections(dishes) {
    var sections = groupBySection(dishes);
    var bag = {
      nibbles: null, starters: null, sharing: null, boost: null,
      specialStarters: null, specialMains: null, specialDesserts: null,
      classics: null, burgers: null,
      sundayRoasts: null, mains: null, littleBells: null, desserts: null,
      sides: null, sandwiches: null, sauces: null,
      other: [], hasLunch: false, count: dishes.length
    };
    var straySandwiches = [];
    sections.forEach(function (s) {
      if (isNibbles(s.name) && !bag.nibbles) bag.nibbles = s;
      else if (isSharing(s.name) && !bag.sharing) bag.sharing = s;
      else if (isStarters(s.name) && !bag.starters) bag.starters = s;
      else if (isItemBoost(s.name) && !bag.boost) bag.boost = { name: 'Item Boost', dishes: s.dishes };
      else if (isSpecialStarters(s.name) && !bag.specialStarters) {
        bag.specialStarters = { name: 'Special Starters', dishes: s.dishes };
      } else if (isSpecialDesserts(s.name) && !bag.specialDesserts) {
        bag.specialDesserts = { name: 'Special Desserts', dishes: s.dishes };
      } else if (isSpecialMains(s.name) && !bag.specialMains) {
        bag.specialMains = { name: 'Special Mains', dishes: s.dishes };
      } else if (isBurgers(s.name) && !bag.burgers) bag.burgers = s;
      else if (isClassics(s.name) && !bag.classics) {
        // Keep every staff-assigned classic here — including a lone burger filed as classic.
        bag.classics = { name: 'Pub Classics', dishes: (s.dishes || []).slice() };
      } else if (isSundayRoasts(s.name) && !bag.sundayRoasts) {
        bag.sundayRoasts = { name: 'Sunday Roasts', dishes: (s.dishes || []).slice() };
      } else if (isMains(s.name) && !bag.mains) bag.mains = s;
      else if (isLittleBells(s.name) && !bag.littleBells) {
        bag.littleBells = { name: kidsPrintTitle(), dishes: (s.dishes || []).slice() };
      } else if (isDessert(s.name) && !bag.desserts) bag.desserts = s;
      else if (isSides(s.name) && !bag.sides) bag.sides = s;
      else if (isSandwich(s.name) && !bag.sandwiches) bag.sandwiches = s;
      else if (isSauce(s.name) && !bag.sauces) bag.sauces = s;
      else bag.other.push(s);
      (s.dishes || []).forEach(function (d) {
        if (d.lunchClub) bag.hasLunch = true;
        // Only peel sandwich *selling* lines left under the wrong heading
        if (isClassics(s.name) && /^sandwiches?\b/i.test(d.name || '')) straySandwiches.push(d);
      });
    });
    if (straySandwiches.length && bag.classics) {
      bag.classics = {
        name: bag.classics.name,
        dishes: bag.classics.dishes.filter(function (d) { return !/^sandwiches?\b/i.test(d.name || ''); })
      };
      if (bag.sandwiches && bag.sandwiches.dishes) {
        bag.sandwiches = {
          name: bag.sandwiches.name || 'Sandwiches',
          dishes: bag.sandwiches.dishes.concat(straySandwiches)
        };
      } else {
        bag.sandwiches = { name: 'Sandwiches', dishes: straySandwiches };
      }
    }
    return bag;
  }

  function tryAdd(leftover, cost) {
    if (leftover >= cost) return { ok: true, left: leftover - cost };
    return { ok: false, left: leftover };
  }

  function layoutRule_(name, sl) {
    var rule;
    if (root.EBMenus && typeof root.EBMenus.sectionLayoutFor === 'function') {
      rule = root.EBMenus.sectionLayoutFor(name, sl) || {};
    } else {
      rule = (sl && sl[name]) || {};
    }
    if (name === 'Little Bells' || isLittleBells(name)) {
      rule = kidsRuleForPrint_(rule);
    }
    return rule;
  }

  /** Above/below boxes (Little Bells on Sunday) or a single Blocks note. */
  function outsideUnits_(rule) {
    if (!rule) return 0;
    var above = String(rule.above || '').trim();
    var below = String(rule.below || '').trim();
    if (above || below) return noteUnits(above) + noteUnits(below);
    return noteUnits(rule.note);
  }

  /**
   * Every long host (Main, Sunday, upcoming, custom) that can drop in other
   * menus. Count only height the unit tally missed (outside above/below/note).
   * Do not add wrap or penalty taxes — those rejected Specials that already
   * fitted at minimum type. Overflow only when food + those notes still will
   * not sit on the page at min type. Spare leftover tags a drop-in offer.
   */
  function applyDropInCapacity_(layout, bag, load) {
    load = load || {};
    bag = bag || {};
    var sl = load.sectionLayout;
    var p1used = load.p1used != null ? load.p1used : 0;
    var p2Load = load.p2Load != null ? load.p2Load : 0;
    var p1left = load.p1left != null ? load.p1left : (layout.leftover && layout.leftover.p1) || 0;
    var p2left = load.p2left != null ? load.p2left : (layout.leftover && layout.leftover.p2) || 0;
    var extraP1 = 0;
    var extraP2 = 0;
    function addOutside(sec, name, ontoP1) {
      if (!sec) return;
      var extra = outsideUnits_(layoutRule_(name, sl));
      if (ontoP1) extraP1 += extra;
      else extraP2 += extra;
    }
    var onePage = layout.pages === 1;
    var roastsOnP1 = !!(layout.p1 && layout.p1.sundayRoasts);
    addOutside(bag.littleBells, 'Little Bells', onePage);
    addOutside(bag.desserts, 'Desserts', onePage);
    addOutside(bag.specialMains, 'Special Mains', onePage);
    addOutside(bag.specialDesserts, 'Special Desserts', onePage);
    addOutside(bag.specialStarters, 'Special Starters', true);
    addOutside(bag.sundayRoasts, 'Sunday Roasts', onePage || roastsOnP1);
    var p1Food = p1used + extraP1;
    var p2Food = p2Load + extraP2;
    // Min-type page is PAGE units. Allow anything that still sits on the sheet
    // at that floor — no breath margin, no “packed leftover” penalty.
    // Caller often passes p2Load already boosted by classical gapBreath. Board
    // notes (when-gone) must not refuse a drop-in that already fitted with that
    // breath — short notes absorb into the breath rather than block Specials
    // when tip+sides still leave real room (XIV tip-only Main).
    function notesOnlyOver_(food, used, extra) {
      return used <= PAGE && food > PAGE && extra > 0 && (food - PAGE) <= extra + 0.05;
    }
    if (onePage) {
      if (p1Food > PAGE && !notesOnlyOver_(p1Food, p1used, extraP1)) {
        layout.fit = 'over';
        layout.overflow = 'drop-in';
      }
    } else {
      var p1Over = p1Food > PAGE && !notesOnlyOver_(p1Food, p1used, extraP1);
      var p2Over = p2Food > PAGE && !notesOnlyOver_(p2Food, p2Load, extraP2);
      if (p1Over || p2Over) {
        layout.fit = 'over';
        layout.overflow = 'drop-in';
      }
    }
    layout.spareRoom = Math.max(0, onePage ? p1left : Math.min(p1left, p2left));
    layout.canOfferDropIn = layout.fit !== 'over' && layout.spareRoom >= 24;
    if (layout.fit === 'over' && layout.fillers) {
      var dropInMsg = 'Too much content — remove a dropped-in menu';
      var foodMsg = 'Too much content — selected food will not fit at minimum spacing';
      if (layout.overflow === 'food') {
        if (layout.fillers.indexOf(foodMsg) === -1 &&
            layout.fillers.indexOf(dropInMsg) === -1) {
          layout.fillers.push(foodMsg);
        }
      } else if (layout.fillers.indexOf(dropInMsg) === -1 &&
          layout.fillers.indexOf(foodMsg) === -1) {
        layout.fillers.push(dropInMsg);
      }
    }
    return layout;
  }

  /**
   * Decide page split + which optional chrome (logo / feature panels) fits.
   * Named sandwich fillings follow the Dishes tick — never dropped for space.
   * On Main / Main (upcoming), Tip=Yes also places a sell tip when Sandwiches is
   * unticked (compulsory chrome). Promo never forces an extra page.
   */
  function planFluidLayout(menu, dishes, opts) {
    opts = opts || {};
    var makeFit = !!opts.makeFit;
    var gapFloor = makeFit
      ? (TYPE_RANGE.dishGapPx.makeFitMin != null ? TYPE_RANGE.dishGapPx.makeFitMin : 5)
      : TYPE_RANGE.dishGapPx.min;
    var promos = Array.isArray(opts.promos) ? opts.promos : null;
    // Empty array from the host means “auto” — fall back to seed wording bank.
    if (promos && !promos.length && root.EBMenus && root.EBMenus.seedPromoBank) {
      promos = root.EBMenus.seedPromoBank();
    }
    var promoCost = promos && promos.length
      ? Math.min(22, 5 + promos.length * 3.2)
      : COST.rooms;
    var wantPromoBox = promos ? promos.length > 0 : true;
    var promoLabel = promos && promos.length
      ? promos.map(function (p) { return p.title; }).filter(Boolean).join(' / ')
      : 'Stay a While / Gatherings';

    dishes = orderDishesForPrint(dishes || []);
    var bag = pickSections(dishes);
    var chrome = COST.tracker + COST.allergy + COST.logoTop +
      (bag.hasLunch ? COST.allergyLunch : 0);
    var front = chrome;
    if (bag.nibbles) front += sectionUnits(bag.nibbles, true);
    if (bag.starters) front += sectionUnits(bag.starters, false);
    if (bag.sharing) front += sectionUnits(bag.sharing, false);
    // Item Boost / Special Starters on the front; Special Mains/Desserts sit with their course
    if (bag.boost) front += sectionUnits(bag.boost, true);
    if (bag.specialStarters) front += sectionUnits(bag.specialStarters, true);
    bag.other.forEach(function (s) {
      if (!isMains(s.name) && !isSundayRoasts(s.name) && !isDessert(s.name) && !isBurgers(s.name) &&
          !isLittleBells(s.name) && !isSpecials(s.name)) {
        front += sectionUnits(s, false);
      }
    });
    if (bag.classics) front += sectionUnits(bag.classics, false);
    if (bag.burgers) front += sectionUnits(bag.burgers, false);

    var roastCost = bag.sundayRoasts ? sectionUnits(bag.sundayRoasts, false) : 0;
    var back = chrome;
    // Sunday Roasts start on the back tally; may move to page 1 below when
    // page 1 would otherwise be sparse (typical Sunday: starters + empty half page).
    if (bag.sundayRoasts) back += roastCost;
    if (bag.mains) back += sectionUnits(bag.mains, false);
    if (bag.specialMains) back += sectionUnits(bag.specialMains, true);
    if (bag.littleBells) back += sectionUnits(bag.littleBells, true);
    if (bag.desserts) back += sectionUnits(bag.desserts, false);
    if (bag.specialDesserts) back += sectionUnits(bag.specialDesserts, true);
    if (bag.sides) back += sectionUnits(bag.sides, false);
    if (bag.sauces) back += sectionUnits(bag.sauces, false);

    // Balance: pull Sunday Roasts onto page 1 when they fit, so page 2 is not
    // jammed with Roasts + Mains + Little Bells + Desserts (desserts clipping).
    var roastsOnP1 = false;
    if (bag.sundayRoasts && roastCost > 0) {
      var frontWithRoasts = front + roastCost;
      var backWithoutRoasts = back - roastCost;
      var p1HasRoom = frontWithRoasts <= PAGE - 8;
      var p1Sparse = front < PAGE * 0.48;
      var p2Heavier = backWithoutRoasts >= frontWithRoasts - 6;
      var p2WouldClip = back > PAGE - 12 ||
        !!(bag.mains && bag.desserts && (bag.littleBells || bag.sundayRoasts));
      if (p1HasRoom && p1Sparse && p2Heavier) {
        roastsOnP1 = true;
      } else if (p1HasRoom && (menu.id === 'sunday' || p2WouldClip)) {
        // Sunday hero: roasts sit after starters on page 1 whenever they fit,
        // even if Sharing/Nibbles push the unit tally just over “sparse”.
        roastsOnP1 = true;
      }
      if (roastsOnP1) {
        front = frontWithRoasts;
        back = backWithoutRoasts;
      }
    }
    // Main (and similar): when page 1 is only Starters (+ chrome) and Mains sit
    // alone on page 2, pull Mains onto page 1 so the sheet is not half-empty.
    // Never put more dishes on page 1 than fit wholly — remainder continue on
    // page 2 (same heading / "Mains (continued)") so nothing clips the footer.
    // Eight Bells sheets with Sharing / Burgers / Classics already fill page 1.
    var mainsOnP1 = false;
    var mainsP1Take = 0;
    var mainCost = bag.mains ? sectionUnits(bag.mains, false) : 0;
    if (!roastsOnP1 && bag.mains && mainCost > 0 && !bag.sundayRoasts) {
      var mainsP1Sparse = front < PAGE * 0.52;
      var noClassicsBand = !(bag.classics || bag.burgers || bag.sharing);
      var backWithoutMainsAll = back - mainCost;
      var mainsP2Heavier = backWithoutMainsAll >= (front + mainCost) - 8 ||
        back > PAGE - 10;
      if (mainsP1Sparse && (mainsP2Heavier || noClassicsBand)) {
        // Extra Windmill safety: allergy footer + Crimson line-height under-count.
        var roomForMains = Math.max(0, PAGE - (isWindmillPrint() ? 18 : 10) - front);
        var headU = COST.sectionHead;
        var usedM = headU;
        var take = 0;
        var dishesM = bag.mains.dishes || [];
        for (var mi = 0; mi < dishesM.length; mi++) {
          var du = dishUnits(dishesM[mi]);
          if (usedM + du > roomForMains) break;
          usedM += du;
          take += 1;
        }
        // Need at least one main on page 1 and leave the rest for page 2 when
        // the full section would overflow — never clip or drop a dish.
        if (take > 0) {
          mainsOnP1 = true;
          mainsP1Take = take;
          front += usedM;
          var restCost = 0;
          for (var mj = take; mj < dishesM.length; mj++) restCost += dishUnits(dishesM[mj]);
          if (restCost > 0) restCost += COST.sectionHead;
          back = Math.max(0, back - mainCost + restCost);
        }
      }
    }
    // Named fillings always print. Empty tip+hours when Sandwiches is ticked and
    // Tip is on. On Main / Main (upcoming), Tip=Yes also places a sell-only tip
    // when Sandwiches is unticked — compulsory chrome, never silent when spare room.
    var sandDishCount = sandwichDishesOf(bag).length;
    var sandRule = { tip: true, sell: '', note: '', frame: true };
    if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
      sandRule = root.EBMenus.sectionLayoutFor('Sandwiches', opts.sectionLayout);
    } else if (opts.sectionLayout && opts.sectionLayout.Sandwiches) {
      sandRule = opts.sectionLayout.Sandwiches;
    }
    var isMainHost = !!(root.EBMenus && root.EBMenus.isMainSheet)
      ? root.EBMenus.isMainSheet(menu.id)
      : (menu.id === 'main' || menu.id === 'main-next');
    var isLongHost = menu.kind === 'long' || isMainHost || menu.id === 'sunday';
    var includeSandwiches = opts.includes && typeof opts.includes === 'object'
      ? !!opts.includes.sandwiches
      : null;
    var tipOn = sandRule.tip !== false && sandRule.tip !== 'no' && sandRule.tip !== 0;
    var wantSandwiches;
    var sandwichTipOnly = false;
    if (sandDishCount > 0) {
      wantSandwiches = isLongHost || !!bag.sandwiches;
    } else if (isMainHost && tipOn) {
      // Tip=Yes on Main/upcoming: always try to place. Ticked → full empty section
      // (hours + sell); unticked → tip-only sell words (not a second full section).
      wantSandwiches = true;
      sandwichTipOnly = includeSandwiches !== true;
    } else if (isLongHost) {
      // Sunday: empty tip+hours only when Sandwiches is ticked and Tip is on
      wantSandwiches = includeSandwiches === true && tipOn;
    } else {
      wantSandwiches = !!bag.sandwiches;
    }
    var sandRuleCost = sandwichTipOnly
      ? Object.assign({}, sandRule, { tipOnly: true })
      : sandRule;
    var sandCost = sandwichesPackCost(bag, sandRuleCost);
    var hasBackContent = !!(bag.sundayRoasts || bag.mains || bag.specialMains || bag.littleBells ||
      bag.desserts || bag.specialDesserts || bag.sides || bag.sauces || bag.sandwiches);

    var layout = {
      pages: 1,
      fit: 'one',
      mode: 'single',
      bag: bag,
      promos: promos || [],
      p1: {
        rooms: false,
        sandwiches: false,
        footLogo: false,
        footPromos: false,
        classicsSplit: 0,
        sidesOnP1: false,
        sundayRoasts: !!roastsOnP1,
        mains: !!mainsOnP1,
        mainsTake: mainsOnP1 ? mainsP1Take : 0
      },
      p2: null,
      leftover: { p1: 0, p2: 0 },
      summary: '',
      fillers: [],
      sandwichesLocked: !!wantSandwiches,
      sandwichTipOnly: !!sandwichTipOnly
    };
    if (roastsOnP1) layout.fillers.push('Sunday Roasts (page 1 — balance)');
    if (mainsOnP1) layout.fillers.push('Mains (page 1 — balance)');
    if (bag.hasLunch) layout.fillers.push('Lunch club in allergy footer');

    // —— Food load vs type range: one page when it fits at max→min sizes ——
    var oneNeed = front;
    if (bag.sundayRoasts && !roastsOnP1) oneNeed += roastCost;
    if (bag.mains && !mainsOnP1) {
      oneNeed += sectionUnits(bag.mains, false);
    } else if (bag.mains && mainsOnP1 && mainsP1Take < (bag.mains.dishes || []).length) {
      // Partial mains on page 1 — remainder (+ continued heading) still needs room.
      var restNeed = COST.sectionHead;
      for (var rn = mainsP1Take; rn < bag.mains.dishes.length; rn++) {
        restNeed += dishUnits(bag.mains.dishes[rn]);
      }
      oneNeed += restNeed;
    }
    if (bag.specialMains) oneNeed += sectionUnits(bag.specialMains, true);
    if (bag.littleBells) oneNeed += sectionUnits(bag.littleBells, true);
    if (bag.desserts) oneNeed += sectionUnits(bag.desserts, false);
    if (bag.specialDesserts) oneNeed += sectionUnits(bag.specialDesserts, true);
    if (bag.sides) oneNeed += sectionUnits(bag.sides, false);
    if (bag.sauces) oneNeed += sectionUnits(bag.sauces, false);
    // Named fillings and a ticked empty tip box both count as food (not optional chrome).
    var foodNeed = oneNeed + (wantSandwiches ? sandCost : 0);
    var roastN = bag.sundayRoasts && bag.sundayRoasts.dishes ? bag.sundayRoasts.dishes.length : 0;
    var mainsN = bag.mains && bag.mains.dishes ? bag.mains.dishes.length : 0;
    var dessertN = bag.desserts && bag.desserts.dishes ? bag.desserts.dishes.length : 0;
    // Two pages when one A4 would clip at minimum type — then grow toward max.
    var preferTwo = hasBackContent && (bag.sundayRoasts || bag.mains || bag.littleBells || bag.desserts) && (
      foodNeed > ONE_PAGE_AT_MIN ||
      (mainsN + roastN >= 5 && dessertN >= 3) ||
      (sandDishCount >= 4 && mainsN + roastN >= 5) ||
      bag.count >= 18
    );
    var preferOne = !preferTwo && foodNeed <= ONE_PAGE_AT_MIN;

    if (preferOne) {
      layout.pages = 1;
      layout.fit = 'one';
      layout.mode = 'single';
      var left1 = PAGE - foodNeed;
      var add;
      // Feature panels only with real spare room — never pad a near-full sheet.
      if (wantPromoBox) {
        add = tryAdd(left1, promoCost + 14);
        if (add.ok) {
          layout.p1.rooms = true;
          left1 = add.left;
          layout.fillers.push(promoLabel);
        }
      }
      if (wantSandwiches) {
        layout.p1.sandwiches = true;
        layout.fillers.push(
          sandDishCount ? 'Sandwiches (page 1)'
            : sandwichTipOnly ? 'Sandwiches tip (page 1)' : 'Sandwiches box (page 1)'
        );
      }
      if (bag.sides && layout.p1.sandwiches) layout.p1.sidesOnP1 = true;
      // Windmill already carries the official mark top-right — skip a second logo.
      if (!isWindmillPrint()) {
        add = tryAdd(left1, COST.footLogo + 6);
        if (add.ok) { layout.p1.footLogo = true; left1 = add.left; layout.fillers.push('Logo'); }
      }
      layout.leftover.p1 = Math.max(0, left1);
      // Foot feature pairs only with real spare room — never jam at min type.
      layout.p1.footPromos = canFitFootPromos(layout.leftover.p1);
      layout.p1.classicsSplit = (bag.burgers || (bag.classics && bag.classics.dishes)) ? 1 : 0;
      applyDropInCapacity_(layout, bag, {
        p1used: foodNeed,
        p2Load: 0,
        p1left: layout.leftover.p1,
        p2left: 0,
        sectionLayout: opts.sectionLayout
      });
    } else if (hasBackContent || foodNeed > ONE_PAGE_AT_MIN || preferTwo) {
      // —— Two pages (Jul/Nov column use) ——
      layout.pages = 2;
      layout.fit = front > PAGE + 8 || back > PAGE + 12 ? 'over' : 'two';
      layout.mode = 'jul-nov';
      layout.p2 = {
        rooms: false, sandwiches: false, footLogo: false, footPromos: false,
        columnPromos: true,
        sidesOnP2: true, specialsBesideSandwiches: false,
        sidesUnderSpecials: false, sidesUnderTip: false
      };
      layout.widthOverrides = {};
      layout.p1.classicsSplit = 1;

      var p1used = front;
      var p1left = PAGE - p1used;
      // Events / feature panels on the left; Burgers + Pub Classics stack on the right.
      // Keep a generous safety margin — unit estimates run optimistic vs real type,
      // and a clipped page-1 column is worse than moving events to page 2 / omitting.
      var p1Safety = 14;
      if (wantPromoBox) {
        var addR = tryAdd(p1left, promoCost + p1Safety);
        if (addR.ok) {
          layout.p1.rooms = true;
          p1left = addR.left + p1Safety;
          layout.fillers.push(promoLabel + ' (page 1)');
        }
      }
      layout.leftover.p1 = p1left;
      // Page-1 hard gate: Best-fit / split Sharing (Roasts + Sharing Starters on
      // Sunday) may use two even columns when a single stack would clip — only
      // when the dish count is even (no 3|2 hole).
      if (bag.sharing && bag.sharing.dishes && canBalancedSplit(bag.sharing.dishes.length)) {
        var shareNameP1 = bag.sharing.name || 'Sharing Plates';
        var shareRuleP1 = { width: 'both' };
        if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
          shareRuleP1 = root.EBMenus.sectionLayoutFor(shareNameP1, opts.sectionLayout) ||
            root.EBMenus.sectionLayoutFor('Sharing Plates', opts.sectionLayout) ||
            shareRuleP1;
        } else if (opts.sectionLayout) {
          shareRuleP1 = opts.sectionLayout[shareNameP1] ||
            opts.sectionLayout['Sharing Plates'] || shareRuleP1;
        }
        var shareSingle = sectionUnits(bag.sharing, !!(shareRuleP1 && shareRuleP1.frame));
        var shareSplitU = splitSectionUnits(bag.sharing, !!(shareRuleP1 && shareRuleP1.frame));
        var p1TightForShare = p1left < shareSingle * 0.55 || p1used + 4 > PAGE - 12;
        var shareMaySplit = wantsSplit(shareRuleP1) || isBestFit(shareRuleP1) ||
          String(shareRuleP1.width || '') === 'both' ||
          String(shareRuleP1.width || '') === 'split';
        if (shareMaySplit && !lockedColumnWidth(shareRuleP1) &&
            (wantsSplit(shareRuleP1) || p1TightForShare || shareSplitU < shareSingle - 1)) {
          layout.widthOverrides['Sharing Plates'] = 'split';
          if (shareNameP1 && shareNameP1 !== 'Sharing Plates') {
            layout.widthOverrides[shareNameP1] = 'split';
          }
          var shareSaved = Math.max(0, shareSingle - shareSplitU);
          p1left = Math.min(PAGE, p1left + shareSaved);
          p1used = Math.max(0, p1used - shareSaved);
          layout.leftover.p1 = p1left;
          layout.fillers.push('Sharing (two even columns — keep food on the page)');
        }
      }

      var p2used = back + COST.bottomCols;
      if (layout.p2.sidesOnP2 && bag.sides) { /* already in back */ }
      var p2left = PAGE - p2used;
      // Desserts + a full mains list leave little room — be stricter about fillers
      var tightBack = !!(bag.desserts && bag.mains && bag.mains.dishes.length >= 6);
      if (wantSandwiches) {
        // Starting guess: quieter on page 2, beside Sides. Do not pull Sandwiches onto page 1.
        // Gemini may move them via sandwichesOn; JS must not override that later.
        layout.p2.sandwiches = true;
        layout.p1.sandwiches = false;
        p2left = Math.max(0, p2left - (tightBack ? sandCost + 2 : sandCost));
        layout.fillers.push(
          sandDishCount ? 'Sandwiches (page 2)'
            : sandwichTipOnly ? 'Sandwiches tip (page 2)' : 'Sandwiches box (page 2)'
        );
      }
      // Overflow (any sheet): food must not clip. Two Column / Best-fit sections
      // that can share a row count as the taller one, not a stack. A trailing
      // column section with no partner sits in leftover column space on the
      // other page (food first). Full-width locks stay full-bleed.
      // Gemini layout review chooses leftover panel fill after this food map.
      var specMainRulePlan = { width: 'full' };
      var mainRulePlan = { width: 'full' };
      var sideRulePlan = { width: 'column' };
      var sandRulePlan = { width: 'column', frame: true };
      if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
        specMainRulePlan = root.EBMenus.sectionLayoutFor('Special Mains', opts.sectionLayout) || specMainRulePlan;
        mainRulePlan = root.EBMenus.sectionLayoutFor('Mains', opts.sectionLayout) || mainRulePlan;
        sideRulePlan = root.EBMenus.sectionLayoutFor('Sides', opts.sectionLayout) || sideRulePlan;
        sandRulePlan = root.EBMenus.sectionLayoutFor('Sandwiches', opts.sectionLayout) || sandRulePlan;
      } else if (opts.sectionLayout) {
        if (opts.sectionLayout['Special Mains']) specMainRulePlan = opts.sectionLayout['Special Mains'];
        if (opts.sectionLayout.Mains) mainRulePlan = opts.sectionLayout.Mains;
        if (opts.sectionLayout.Sides) sideRulePlan = opts.sectionLayout.Sides;
        if (opts.sectionLayout.Sandwiches) sandRulePlan = opts.sectionLayout.Sandwiches;
      }
      var specCostP2 = bag.specialMains ? sectionUnits(bag.specialMains, true) : 0;
      var mainCostP2 = bag.mains ? sectionUnits(bag.mains, false) : 0;
      var sideCostP2 = bag.sides ? sectionUnits(bag.sides, false) : 0;
      var p2Load = p2used + (layout.p2.sandwiches ? sandCost : 0);
      var sandPartner = '';
      var CLIP = PAGE - 10;
      if (layout.p2.sandwiches) {
        if (specCostP2 && canSitInColumn(specMainRulePlan)) {
          var loadSpecPair = p2used - specCostP2 + Math.max(specCostP2, sandCost);
          // Pairing Specials|Sandwiches only when Sides can leave this page or
          // the pair + Sides still fit. Otherwise keep Sides|Sandwiches.
          if (!(layout.p2.sidesOnP2 && bag.sides) || loadSpecPair <= CLIP) {
            sandPartner = 'specials';
          } else if (p1left >= sideCostP2 + 4) {
            sandPartner = 'specials';
          } else if (canSitInColumn(sideRulePlan)) {
            sandPartner = 'sides';
          } else {
            sandPartner = 'specials';
          }
        } else if (sideCostP2 && layout.p2.sidesOnP2 && canSitInColumn(sideRulePlan)) {
          sandPartner = 'sides';
        } else if (mainCostP2 && canSitInColumn(mainRulePlan)) {
          // Prefer drop-in gate over parking Sandwiches beside a full mains wall
          // when desserts already sit on this page and leftover is tight.
          var loadMainPair = p2used - mainCostP2 + Math.max(mainCostP2, sandCost);
          if (tightBack && dessertN >= 3 && loadMainPair > PAGE - 14) {
            sandPartner = '';
          } else {
            sandPartner = 'mains';
          }
        }
      }
      if (sandPartner === 'specials') {
        p2Load = p2used - specCostP2 + Math.max(specCostP2, sandCost);
      } else if (sandPartner === 'mains') {
        p2Load = p2used - mainCostP2 + Math.max(mainCostP2, sandCost);
      } else if (sandPartner === 'sides' && sideCostP2) {
        // Sides|Sandwiches share a row — count the taller column, not a stack.
        // (Previously sandCost was added on top of sides in p2used, which falsely
        // overflowed CLIP and dumped Sides under Sharing on page 1.)
        p2Load = p2used - sideCostP2 + Math.max(sideCostP2, sandCost);
      }
      layout.p2.specialsBesideSandwiches = sandPartner === 'specials';
      layout.widthOverrides = layout.widthOverrides || {};
      var sideCostP1 = sideCostP2;
      // Only move Sides off page 2 when Specials took the Sandwiches seat, or when
      // even the paired Sides|Sandwiches row still cannot fit. Never dump Sides
      // under Sharing just because units were double-counted as a stack.
      var packedFront = !!(
        bag.starters && bag.starters.dishes && bag.starters.dishes.length >= 5 &&
        bag.sharing && bag.sharing.dishes && bag.sharing.dishes.length &&
        (bag.nibbles || bag.boost)
      );
      var sideCountP1 = bag.sides && bag.sides.dishes ? bag.sides.dishes.length : 0;
      // Dumping 4+ Sides onto an already-full page 1 clips them. Any long host
      // (Main or Sunday): refuse that dump — Generate asks to remove a drop-in.
      var p1WouldClipSides = sideCountP1 >= 4 && (
        packedFront ||
        (bag.starters && bag.starters.dishes && bag.starters.dishes.length >= 4 &&
          bag.sundayRoasts && layout.p1.sundayRoasts) ||
        p1left < sideCostP1 + 14
      );
      var moveSidesToP1 = bag.sides && layout.p2.sidesOnP2 && p1left >= sideCostP1 + 4 && (
        sandPartner === 'specials' ||
        (sandPartner !== 'sides' && p2Load > CLIP)
      ) && !p1WouldClipSides;
      if (moveSidesToP1) {
        layout.p1.sidesOnP1 = true;
        layout.p2.sidesOnP2 = false;
        p1left -= sideCostP1;
        p2left += sideCostP1;
        p1used += sideCostP1;
        p2used -= sideCostP1;
        p2Load -= sideCostP1;
        layout.fillers.push('Sides (page 1 leftover — keep food on the page)');
      } else if (p1WouldClipSides && p2Load > PAGE) {
        layout.fit = 'over';
        layout.overflow = 'drop-in';
        layout.fillers.push('Too much content — remove a dropped-in menu');
      }
      // GENERAL leftover fill (every pair): nest trailing column food under the
      // short side when it levels at min type; else feature panels later.
      // Specials|tip / Specials|Sandwiches — Sides are the nest candidate.
      // Do not steal Sides from a proper Sides|Sandwiches seat onto Sharing|Burgers.
      var sandRuleNest = sandwichTipOnly
        ? Object.assign({}, sandRulePlan, { tipOnly: true })
        : sandRulePlan;
      if (sandPartner === 'specials' && bag.sides && layout.p2.sidesOnP2) {
        var nestSide = planNestInPairLeftover(
          specCostP2,
          sandwichesLevelCost(bag, sandRuleNest),
          sideCostP2
        );
        if (nestSide === 'right') {
          var nestRightLoad = p2used - specCostP2 - sideCostP2 +
            Math.max(specCostP2, sandCost + sideCostP2);
          if (nestRightLoad <= CLIP + 6) {
            p2Load = nestRightLoad;
            layout.p2.sidesUnderTip = true;
            layout.fillers.push(
              sandwichTipOnly
                ? 'Sides under Sandwiches tip (fill pair leftover)'
                : 'Sides under Sandwiches (fill pair leftover)'
            );
          }
        } else if (nestSide === 'left') {
          var nestLeftLoad = p2used - specCostP2 - sideCostP2 +
            Math.max(specCostP2 + sideCostP2, sandCost);
          if (nestLeftLoad <= CLIP + 6) {
            p2Load = nestLeftLoad;
            layout.p2.sidesUnderSpecials = true;
            layout.fillers.push('Sides under Specials (fill pair leftover)');
          }
        }
      }
      // Packed page: long food sections may split across two even columns
      // (half left, half right) — same family as Sides — so a single-column
      // stack never clips into the allergy footer. Best-fit sections may split
      // when the page is over CLIP. Specials / special-mains (and similar long
      // hosts) may also override a Column lock when one column cannot hold them
      // at min type; Full-width locks stay full-bleed.
      function ruleForPlanSplit_(secName) {
        var r = { width: 'both' };
        if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
          r = root.EBMenus.sectionLayoutFor(secName, opts.sectionLayout) || r;
        } else if (opts.sectionLayout && opts.sectionLayout[secName]) {
          r = opts.sectionLayout[secName];
        }
        return r;
      }
      function trySplitBestFit(secName, sec, framed, currentCost) {
        if (p2Load <= CLIP || !sec || !sec.dishes ||
            !canBalancedSplit(sec.dishes.length, { nearEven: makeFit })) {
          return false;
        }
        var r = ruleForPlanSplit_(secName);
        // Only when Blocks is Best fit — Column / Full locks stay as set here.
        if (lockedColumnWidth(r) || lockedFullWidth(r) || wantsSplit(r)) return false;
        if (!isBestFit(r) && String(r.width || '') !== 'both') return false;
        var splitCost = splitSectionUnits(sec, !!framed);
        var loadIfSplit = p2Load - currentCost + splitCost;
        if (loadIfSplit <= CLIP || loadIfSplit < p2Load - 4) {
          layout.widthOverrides[secName] = 'split';
          p2Load = loadIfSplit;
          layout.fillers.push(secName + ' (two even columns — keep food on the page)');
          return true;
        }
        return false;
      }
      /** Food-first split for Specials / long hosts: Column may yield to two
       *  even columns when a single stack would clip. Full lock never yields.
       *  Odd dish counts never split (avoids 3|2 hole). */
      function trySplitLongHost(secName, sec, framed, currentCost, force) {
        if (!sec || !sec.dishes ||
            !canBalancedSplit(sec.dishes.length, { nearEven: makeFit })) return false;
        if (sec.dishes.length < 4) return false;
        if (!force && p2Load <= CLIP) return false;
        if (layout.widthOverrides[secName] === 'split') return false;
        var r = ruleForPlanSplit_(secName);
        if (lockedFullWidth(r) || wantsSplit(r)) return false;
        if (!(isBestFit(r) || lockedColumnWidth(r) ||
            String(r.width || '') === 'both' || String(r.width || '') === 'column')) {
          return false;
        }
        var splitCost = splitSectionUnits(sec, !!framed);
        var loadIfSplit = p2Load - currentCost + splitCost;
        if (force || loadIfSplit <= CLIP || loadIfSplit < p2Load - 4) {
          layout.widthOverrides[secName] = 'split';
          p2Load = loadIfSplit;
          layout.fillers.push(secName + ' (two even columns — keep food on the page)');
          return true;
        }
        return false;
      }
      // SPECIALS / long host: prefer an EVEN 2-col split over parking a tall
      // Specials column beside tip/Sandwiches. Odd counts stay single-column
      // (no 3|2 gap) — drop tip chrome or overflow-gate rather than uneven split.
      if (bag.specialMains && bag.specialMains.dishes && bag.specialMains.dishes.length >= 4) {
        var specNSplit = bag.specialMains.dishes.length;
        var partnerH = 0;
        if (sandPartner === 'specials' && layout.p2.sandwiches) {
          partnerH = sandCost;
          if (layout.p2.sidesUnderTip) partnerH += sideCostP2;
        }
        // One-column Specials taller than the tip/Sides partner, or 5+ dishes, or
        // already over CLIP while paired → unpair; split only when N is even.
        var specialsNeedSplit = sandPartner === 'specials' && (
          p2Load > CLIP ||
          specNSplit >= 5 ||
          (specCostP2 > partnerH + 6 && specNSplit >= 4)
        );
        if (specialsNeedSplit || (p2Load > CLIP && sandPartner !== 'specials')) {
          if (sandPartner === 'specials') {
            sandPartner = '';
            layout.p2.specialsBesideSandwiches = false;
            layout.p2.sidesUnderTip = false;
            layout.p2.sidesUnderSpecials = false;
            // Restore Sides onto page 2 under the split when they were parked on
            // page 1 only to free the Specials|tip seat.
            if (layout.p1.sidesOnP1 && bag.sides && !layout.p2.sidesOnP2) {
              layout.p1.sidesOnP1 = false;
              layout.p2.sidesOnP2 = true;
              p1left += sideCostP1;
              p1used -= sideCostP1;
              p2used += sideCostP1;
              var sideDumpIdx = layout.fillers.indexOf(
                'Sides (page 1 leftover — keep food on the page)');
              if (sideDumpIdx !== -1) layout.fillers.splice(sideDumpIdx, 1);
            }
            p2Load = p2used + (layout.p2.sandwiches ? sandCost : 0);
          }
          if (canBalancedSplit(specNSplit)) {
            trySplitLongHost('Special Mains', bag.specialMains, true, specCostP2, true);
          }
          // Tip-only is chrome — keep only when leftover allows (never clip food).
          // Make it fit keeps the oval and lets DOM compressGaps decide.
          if (!makeFit && sandwichTipOnly && layout.p2.sandwiches && p2Load > CLIP) {
            layout.p2.sandwiches = false;
            p2Load -= sandCost;
            var tipIdx = layout.fillers.indexOf('Sandwiches tip (page 2)');
            if (tipIdx !== -1) layout.fillers.splice(tipIdx, 1);
            layout.fillers.push('Sandwiches tip omitted (keep food on the page)');
          }
        }
      }
      if (bag.sides && layout.p2.sidesOnP2) {
        trySplitBestFit('Sides', bag.sides, false, sideCostP2);
      }
      if (p2Load > CLIP && bag.desserts) {
        trySplitBestFit('Desserts', bag.desserts, false, sectionUnits(bag.desserts, false));
      }
      if (p2Load > CLIP && bag.mains && sandPartner !== 'mains') {
        trySplitBestFit('Mains', bag.mains, false, mainCostP2);
      }
      if (p2Load > CLIP && bag.specialMains && sandPartner !== 'specials' &&
          layout.widthOverrides['Special Mains'] !== 'split') {
        trySplitLongHost('Special Mains', bag.specialMains, true, specCostP2, false) ||
          trySplitBestFit('Special Mains', bag.specialMains, true, specCostP2);
      }
      // Tip-only after food map: if still over CLIP, drop tip before overflow.
      // Make it fit keeps tip — compact spacing is the hard gate.
      if (!makeFit && sandwichTipOnly && layout.p2.sandwiches && p2Load > CLIP) {
        layout.p2.sandwiches = false;
        p2Load -= sandCost;
        var tipDropIdx = layout.fillers.indexOf('Sandwiches tip (page 2)');
        if (tipDropIdx !== -1) layout.fillers.splice(tipDropIdx, 1);
        if (layout.fillers.indexOf('Sandwiches tip omitted (keep food on the page)') === -1) {
          layout.fillers.push('Sandwiches tip omitted (keep food on the page)');
        }
      }
      // If Specials|Sandwiches would still leave Sides clipping, cancel the pair.
      if (sandPartner === 'specials' && bag.sides && layout.p2.sidesOnP2 && p2Load > CLIP) {
        sandPartner = canSitInColumn(sideRulePlan) ? 'sides' : '';
        layout.p2.specialsBesideSandwiches = false;
        if (layout.widthOverrides.Sides) delete layout.widthOverrides.Sides;
        p2Load = p2used + (layout.p2.sandwiches ? sandCost : 0);
      }
      p2left = Math.max(0, PAGE - p2Load);
      if (wantPromoBox && !layout.p1.rooms) {
        // Prefer NOT stacking an extra promo beside sandwiches on a packed page 2 —
        // that is the type ceiling. Only add when page 2 still has generous room.
        var addRooms2 = tryAdd(p2left, promoCost + (tightBack ? 8 : 4));
        if (addRooms2.ok && p2left > (tightBack ? 22 : 16)) {
          layout.p2.rooms = true;
          p2left = addRooms2.left;
          layout.fillers.push(promoLabel + ' (page 2)');
        }
      }

      // GENERAL leftover fill applies to every pair (Sharing|Burgers, tip|Specials,
      // Sides|*, Little Bells|Desserts): food under the short column when it fits,
      // else feature panels — never dump Sides under Sharing when they still have
      // a proper Sides|Sandwiches seat. Overflow gate below if still over.

      // Foot logo is optional chrome — only keep it when page 2 still has generous
      // leftover after mains/desserts. Readable shared type beats a second logo.
      // Windmill keeps a single logo top-right on page 1 (no mid-page repeat).
      var logoCost = COST.footLogo + (tightBack ? 12 : 8);
      var addLogo = tryAdd(p2left, logoCost);
      if (isWindmillPrint()) {
        layout.p2.footLogo = false;
        layout.fillers.push('No page-2 logo (Windmill — single mark on page 1)');
      } else if (addLogo.ok && p2left > (tightBack ? 24 : 18)) {
        layout.p2.footLogo = true;
        p2left = addLogo.left;
        layout.fillers.push('Logo (page 2)');
      } else if (bag.mains && bag.desserts) {
        layout.p2.footLogo = false;
        layout.fillers.push('No page-2 logo (keep type readable)');
      }
      layout.leftover.p1 = p1left;
      layout.leftover.p2 = p2left;

      // Classical breath: headroom for the usual (or Make it fit) dish-gap floor
      // on mains / desserts / sandwiches / specials. Compact stacks are untaxed.
      var p2SandN = layout.p2.sandwiches ? sandDishCount : 0;
      var p2DishN = mainsN + dessertN + p2SandN +
        (bag.specialMains && bag.specialMains.dishes ? bag.specialMains.dishes.length : 0) +
        (bag.specialDesserts && bag.specialDesserts.dishes ? bag.specialDesserts.dishes.length : 0) +
        (bag.sundayRoasts && !roastsOnP1 && bag.sundayRoasts.dishes ? bag.sundayRoasts.dishes.length : 0);
      var gapBreath = Math.min(8, p2DishN * Math.max(0, gapFloor - 8) * 0.07);
      // Nesting Sides under short Specials (or under a tip oval) looks free in
      // unit math (max() stays on the tall column). Tax only classical dishes in
      // that stack — compact Sides must not refuse Specials while panels still fit.
      if (layout.p2.sidesUnderSpecials || layout.p2.sidesUnderTip) {
        var nestClassicalN = mainsN + p2SandN +
          (bag.specialMains && bag.specialMains.dishes ? bag.specialMains.dishes.length : 0);
        gapBreath += classicalGapUnits_(nestClassicalN, gapFloor);
        // Named sandwich fillings + Specials nest is taller than a tip oval —
        // keep a small floor so a full mains wall still overflows. Tip-only
        // (0 fillings) must not pick up this tax.
        if (!sandwichTipOnly && sandDishCount >= 3) {
          gapBreath += 2.4;
        }
      }
      // Little Bells|Sides (Sunday packed): both are tight lists — no 13px nest
      // tax. Above/below notes still pack leftover so Gatherings is omitted.
      var littleRulePlan = { width: 'column', frame: true };
      if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
        littleRulePlan = kidsRuleForPrint_(
          root.EBMenus.sectionLayoutFor('Little Bells', opts.sectionLayout) || littleRulePlan);
      } else if (opts.sectionLayout && opts.sectionLayout['Little Bells']) {
        littleRulePlan = kidsRuleForPrint_(opts.sectionLayout['Little Bells']);
      }
      var kidsSidesPair = !!(bag.littleBells && bag.littleBells.dishes && bag.littleBells.dishes.length &&
        layout.p2.sidesOnP2 && bag.sides && bag.sides.dishes && bag.sides.dishes.length &&
        wantsColumn(littleRulePlan) && wantsColumn(sideRulePlan));
      var noteTaxP2 = 0;
      if (bag.littleBells) noteTaxP2 += outsideUnits_(layoutRule_('Little Bells', opts.sectionLayout));
      if (bag.desserts) noteTaxP2 += outsideUnits_(layoutRule_('Desserts', opts.sectionLayout));
      if (bag.specialMains) noteTaxP2 += outsideUnits_(layoutRule_('Special Mains', opts.sectionLayout));
      if (bag.specialDesserts) noteTaxP2 += outsideUnits_(layoutRule_('Special Desserts', opts.sectionLayout));
      if (bag.sundayRoasts && !roastsOnP1) {
        noteTaxP2 += outsideUnits_(layoutRule_('Sunday Roasts', opts.sectionLayout));
      }
      // Full mains + desserts + named Sandwiches fillings on one back page reads
      // as a busy wall — refuse and ask to untick Sandwiches rather than pack.
      // Tip-only sell oval is compact chrome (~3 units) — never treat it as a
      // sandwiches wall (that killed page-1/2 feature-panel fill while the tip
      // still fitted, and made Make it fit look like the tip was too big).
      // Food before feature panels: drop rooms / foot / column chrome first, then
      // gate overflow only when food + tip + classical min gaps still will not fit.
      var foodLoadP2 = p2Load + gapBreath + noteTaxP2;
      var foodBreathP2 = p2Load + gapBreath;
      var sandwichCrowdsMains = !!(layout.p2.sandwiches && !sandwichTipOnly &&
        sandDishCount > 0 && bag.mains && bag.desserts &&
        mainsN >= 7 && dessertN >= 4 && foodLoadP2 > PAGE - 14);
      // Notes-only tip-over: food + classical breath already ≤ PAGE; when-gone /
      // above-below notes alone cross the line. Absorb into breath so tip-only
      // Main + Specials (XIV) is not refused when tip+sides leave real room.
      var foodOverPage = foodLoadP2 > PAGE &&
        !(foodBreathP2 <= PAGE && noteTaxP2 > 0 && (foodLoadP2 - PAGE) <= noteTaxP2 + 0.05);
      p2left = Math.max(0, p2left - gapBreath - noteTaxP2);
      // Optional chrome decided before note/gap tax — drop it when the sheet
      // is now packed (logo / Gatherings must not fall off after kids notes).
      // Prefer omitting feature panels over refusing Specials / other food drop-ins.
      if (layout.p2.footLogo && p2left < COST.footLogo + 4) {
        layout.p2.footLogo = false;
        p2left += COST.footLogo;
        var logoIdx = layout.fillers.indexOf('Logo (page 2)');
        if (logoIdx !== -1) layout.fillers.splice(logoIdx, 1);
        if (layout.fillers.indexOf('No page-2 logo (keep food on the page)') === -1) {
          layout.fillers.push('No page-2 logo (keep food on the page)');
        }
      }
      if (layout.p2.rooms && (p2left < promoCost + 4 || foodOverPage || sandwichCrowdsMains)) {
        layout.p2.rooms = false;
        if ((foodOverPage || sandwichCrowdsMains) &&
            layout.fillers.indexOf('Feature panels omitted (keep food on the page)') === -1) {
          layout.fillers.push('Feature panels omitted (keep food on the page)');
        }
      }
      layout.leftover.p2 = p2left;
      // Foot / column feature panels ONLY after gap breath + section notes —
      // never place Gatherings under Little Bells when leftover is already tight.
      // When food is over, force-omit panels so Specials are not refused while
      // Sip & Paint / tip chrome still claim the column.
      layout.p1.footPromos = canFitFootPromos(p1left) && !foodOverPage && !sandwichCrowdsMains;
      layout.p2.footPromos = canFitFootPromos(p2left) && !tightBack && p2left > (tightBack ? 22 : 16) &&
        !foodOverPage && !sandwichCrowdsMains;
      layout.p2.columnPromos = canFitColumnPromos(p2left) && !foodOverPage && !sandwichCrowdsMains;
      // Tip-only after food + panels: omit before overflow so Specials/Sides print.
      // Named sandwich fillings are food and stay. Priority: food → tip → panels.
      function dropTipOnlyForFood_() {
        if (!(sandwichTipOnly && layout.p2.sandwiches)) return false;
        layout.p2.sandwiches = false;
        p2Load -= sandCost;
        p2left = Math.max(0, PAGE - p2Load - gapBreath - noteTaxP2);
        layout.leftover.p2 = p2left;
        foodLoadP2 = p2Load + gapBreath + noteTaxP2;
        foodBreathP2 = p2Load + gapBreath;
        foodOverPage = foodLoadP2 > PAGE &&
          !(foodBreathP2 <= PAGE && noteTaxP2 > 0 && (foodLoadP2 - PAGE) <= noteTaxP2 + 0.05);
        var tipOmitIdx = layout.fillers.indexOf('Sandwiches tip (page 2)');
        if (tipOmitIdx !== -1) layout.fillers.splice(tipOmitIdx, 1);
        if (layout.fillers.indexOf('Sandwiches tip omitted (keep food on the page)') === -1) {
          layout.fillers.push('Sandwiches tip omitted (keep food on the page)');
        }
        layout.p2.footPromos = canFitFootPromos(p2left) && !tightBack && p2left > (tightBack ? 22 : 16) &&
          !foodOverPage && !sandwichCrowdsMains;
        layout.p2.columnPromos = canFitColumnPromos(p2left) && !foodOverPage && !sandwichCrowdsMains;
        return true;
      }
      // Make it fit keeps the tip oval — compressGaps (5px) is the hard gate.
      // Normal Generate may still drop tip-only chrome when food is truly over.
      if (!makeFit && (foodOverPage || p2Load > CLIP)) dropTipOnlyForFood_();
      /**
       * Try food arrangements before won't-fit / before a false DOM clip:
       * drop leftover panels, and when Little Bells + Desserts are Full on a
       * packed back page, force a column pair so they share a row (Charles
       * Sunday ~35 dishes — unit math said fit:two while full-bleed kids +
       * puddings + Sides still clipped in the browser).
       */
      function stripFeatureChrome_() {
        var stripped = false;
        function off(pageOpts, key) {
          if (pageOpts && pageOpts[key]) { pageOpts[key] = false; stripped = true; }
        }
        ['rooms', 'footPromos', 'columnPromos', 'footLogo'].forEach(function (k) {
          off(layout.p1, k);
          off(layout.p2, k);
        });
        if (stripped) {
          // Drop stale “Stay a While / Gatherings (page N)” filler lines.
          // Do NOT set omitFeaturePanels here — in-pair leveling under
          // Little Bells|Desserts must still fill a Sunday-sized hole when spare.
          layout.fillers = (layout.fillers || []).filter(function (f) {
            return !/Stay a While|Gatherings \(page|Logo \(page/i.test(String(f || ''));
          });
          if (layout.fillers.indexOf('Feature panels omitted (keep food on the page)') === -1) {
            layout.fillers.push('Feature panels omitted (keep food on the page)');
          }
        }
        return stripped;
      }
      function refreshFoodLoad_() {
        foodLoadP2 = p2Load + gapBreath + noteTaxP2;
        foodBreathP2 = p2Load + gapBreath;
        foodOverPage = foodLoadP2 > PAGE &&
          !(foodBreathP2 <= PAGE && noteTaxP2 > 0 && (foodLoadP2 - PAGE) <= noteTaxP2 + 0.05);
        p2left = Math.max(0, PAGE - p2Load - gapBreath - noteTaxP2);
        layout.leftover.p2 = p2left;
      }
      function tryPackedFoodArrangements_(force) {
        layout.widthOverrides = layout.widthOverrides || {};
        var littleRuleArr = layoutRule_('Little Bells', opts.sectionLayout);
        var dessRuleArr = layoutRule_('Desserts', opts.sectionLayout);
        var packedBack = !!(bag.mains && bag.littleBells && bag.desserts &&
          bag.littleBells.dishes && bag.littleBells.dishes.length &&
          bag.desserts.dishes && bag.desserts.dishes.length);
        // Tight leftover or Make it fit: rearrange before the DOM gate rejects.
        var tightBackDom = packedBack && (foodOverPage || p2left < 22 || force || makeFit);
        if (!tightBackDom && !force && !makeFit) return false;
        var changed = stripFeatureChrome_();
        if ((layout.p1 && layout.p1.sundayRoasts && bag.sharing) || makeFit || force) {
          if (stripFeatureChrome_()) changed = true;
        }
        var kidsNeedsCol = !!(bag.littleBells &&
          (lockedFullWidth(littleRuleArr) || makeFit) &&
          layout.widthOverrides['Little Bells'] !== 'column');
        var dessNeedsCol = !!(bag.desserts &&
          (lockedFullWidth(dessRuleArr) || makeFit) &&
          layout.widthOverrides.Desserts !== 'column');
        if (packedBack && kidsNeedsCol &&
            (dessNeedsCol || (bag.sides && canSitInColumn(sideRulePlan)) || makeFit)) {
          layout.widthOverrides['Little Bells'] = 'column';
          changed = true;
          if (dessNeedsCol || makeFit || lockedFullWidth(dessRuleArr)) {
            layout.widthOverrides.Desserts = 'column';
          }
          if (layout.widthOverrides['Little Bells'] === 'column' &&
              layout.widthOverrides.Desserts === 'column') {
            var kidsPairU = sectionUnits(bag.littleBells, !!(littleRuleArr && littleRuleArr.frame)) +
              wrapUnits(bag.littleBells);
            var dessPairU = sectionUnits(bag.desserts, !!(dessRuleArr && dessRuleArr.frame)) +
              wrapUnits(bag.desserts);
            var pairSaved = Math.max(0, Math.min(kidsPairU, dessPairU) - COST.sectionHead * 0.5);
            if (pairSaved > 0.5) {
              p2Load = Math.max(0, p2Load - pairSaved);
              p2used = Math.max(0, p2used - pairSaved);
              refreshFoodLoad_();
            }
            if (layout.fillers.indexOf(
              'Little Bells|Desserts (column pair — keep food on the page)') === -1) {
              layout.fillers.push(
                'Little Bells|Desserts (column pair — keep food on the page)');
            }
            // Keep columnPromos false so empty Sides partners stay panel-free,
            // but allow in-pair leveling under kids|desserts when spare remains.
            if (layout.p2) layout.p2.columnPromos = false;
          } else if (layout.widthOverrides['Little Bells'] === 'column' &&
              bag.sides && layout.p2.sidesOnP2 && canSitInColumn(sideRulePlan)) {
            if (layout.fillers.indexOf(
              'Little Bells|Sides (column pair — keep food on the page)') === -1) {
              layout.fillers.push('Little Bells|Sides (column pair — keep food on the page)');
            }
            if (layout.p2) layout.p2.columnPromos = false;
            var kidsSideU = sectionUnits(bag.littleBells, true) + wrapUnits(bag.littleBells);
            var sideSaved = Math.max(0, Math.min(kidsSideU, sideCostP2) - 2);
            if (sideSaved > 0.5) {
              p2Load = Math.max(0, p2Load - sideSaved);
              p2used = Math.max(0, p2used - sideSaved);
              refreshFoodLoad_();
            }
          }
        }
        return changed;
      }
      // Always try packed arrangements when leftover is tight — unit fit:two
      // still lied for full-bleed Little Bells + Desserts + Sides.
      tryPackedFoodArrangements_(false);
      // Overflow only after tip + panels + arrangements. Named Sandwiches still
      // crowd mains+desserts; food drop-ins (Specials) print if they sit at min type.
      // Feature panels never cause won't-fit — they were already omitted above.
      // Make it fit: more unit headroom — DOM compressGaps is the hard gate.
      var p1OverLimit = makeFit ? PAGE + 14 : PAGE + 10;
      var p2OverLimit = makeFit ? PAGE + 18 : PAGE + 14;
      var wouldOverflow = sandwichCrowdsMains || p1used > p1OverLimit ||
        p2used > p2OverLimit || foodOverPage;
      if (!makeFit && (foodOverPage || sandwichCrowdsMains) && dropTipOnlyForFood_()) {
        wouldOverflow = sandwichCrowdsMains || p1used > p1OverLimit ||
          p2used > p2OverLimit || foodOverPage;
      }
      if (wouldOverflow && tryPackedFoodArrangements_(true)) {
        wouldOverflow = sandwichCrowdsMains || p1used > p1OverLimit ||
          p2used > p2OverLimit || foodOverPage;
      }
      if (wouldOverflow && !makeFit) {
        layout.fit = 'over';
        var dropInFood = (dishes || []).some(function (d) { return d && d.fromMenu; });
        layout.overflow = layout.overflow || (dropInFood ? 'drop-in' : 'food');
        var overMsg = dropInFood
          ? 'Too much content — remove a dropped-in menu'
          : 'Too much content — selected food will not fit at minimum spacing';
        if ((sandwichCrowdsMains || foodOverPage) &&
            layout.fillers.indexOf(overMsg) === -1 &&
            layout.fillers.indexOf('Too much content — remove a dropped-in menu') === -1) {
          layout.fillers.push(overMsg);
        }
      } else if (wouldOverflow && makeFit) {
        // Unit tally stays advisory on Make it fit — open preview; DOM measures.
        layout.fit = layout.pages === 1 ? 'one' : 'two';
        layout.overflow = '';
        if (layout.fillers.indexOf('Make it fit — compact spacing; preview will verify') === -1) {
          layout.fillers.push('Make it fit — compact spacing; preview will verify');
        }
      }
      // applyDropInCapacity_ adds outside notes itself — pass load without noteTax.
      applyDropInCapacity_(layout, bag, {
        p1used: p1used,
        p2Load: p2Load + gapBreath,
        p1left: p1left,
        p2left: p2left,
        sectionLayout: opts.sectionLayout
      });
      // Last tip-only try if drop-in capacity still marked page-2 over.
      if (layout.fit === 'over' && layout.overflow === 'drop-in' && dropTipOnlyForFood_()) {
        var savedFit = layout.fit;
        var savedOverflow = layout.overflow;
        layout.fit = 'two';
        layout.overflow = '';
        applyDropInCapacity_(layout, bag, {
          p1used: p1used,
          p2Load: p2Load + gapBreath,
          p1left: p1left,
          p2left: p2left,
          sectionLayout: opts.sectionLayout
        });
        if (layout.fit !== 'over') {
          var overIdx = layout.fillers.indexOf('Too much content — remove a dropped-in menu');
          if (overIdx !== -1) layout.fillers.splice(overIdx, 1);
        } else {
          layout.fit = savedFit;
          layout.overflow = savedOverflow;
        }
      }
      // Make it fit: never hard-fail on unit / drop-in capacity — DOM compressGaps
      // (5px) + measurePrintFit decide. Stops Make it fit → same box loop.
      if (makeFit && layout.fit === 'over') {
        layout.fit = layout.pages === 1 ? 'one' : 'two';
        layout.overflow = '';
        layout.fillers = (layout.fillers || []).filter(function (f) {
          return !/Too much content/i.test(String(f || ''));
        });
        if (layout.fillers.indexOf('Make it fit — compact spacing; preview will verify') === -1) {
          layout.fillers.push('Make it fit — compact spacing; preview will verify');
        }
      }
    } else {
      layout.pages = 1;
      layout.fit = 'one';
    }

    var bits = layout.fillers.length
      ? ' Layout: ' + layout.fillers.join('; ') + '.'
      : ' Sheet is full — logo / extra feature panels skipped.';
    var typeNote = ' Type range: names ' + TYPE_RANGE.name.min + '–' + TYPE_RANGE.name.max +
      'pt, descriptions ' + TYPE_RANGE.desc.min + '–' + TYPE_RANGE.desc.max +
      'pt, section titles ' + TYPE_RANGE.title.min + '–' + TYPE_RANGE.title.max +
      'pt; dish gap ≥' + TYPE_RANGE.dishGapPx.min + 'px.';
    layout.summary =
      (layout.fit === 'one' ? 'One A4 — food fits at minimum type, so type can open toward the maximum.' :
        layout.fit === 'two' ? 'Two A4 pages — would clip at minimum type on one page; same type on both pages, opening toward the maximum; never a third page.' :
          (layout.overflow === 'food'
            ? 'Too much content to fit — selected food will not sit on two pages even at minimum spacing (feature panels are omitted automatically).'
            : 'Too much content to fit on one page. Please remove a dropped-in menu, then Generate.')) +
      typeNote +
      ' Columns start and finish level (food first, then feature panels).' +
      ' Feature panels only fill leftover space after food — they never block Generate; omit them when tight. Overflow only if food + tip + min gaps still will not fit.' +
      ' Long Specials (and similar hosts) may split across two even columns like Sides only when the dish count is even (no 3|2 hole); tip-only chrome is omitted if leftover cannot hold it.' +
      ' Sides, Sauces and Little Bells use compact item gaps; mains keep the classical dish breathe.' +
      (layout.pages === 2 ? ' Content spread evenly across both pages with one shared type size.' : '') +
      ' Layout from ' + bag.count + ' dishes.' + bits;

    layout.typeRange = TYPE_RANGE;
    layout.orderedDishes = dishes;
    if (makeFit) {
      layout.makeFit = true;
      layout.gapFloorPx = TYPE_RANGE.dishGapPx.makeFitMin;
      // Keep tip + leftover feature panels. Make it fit only lowers dish gaps —
      // panels still fill opposite-column / foot holes when spare room remains.
      layout.omitFeaturePanels = false;
      // Belt-and-braces: Make it fit never returns unit over (DOM is the gate).
      if (layout.fit === 'over') {
        layout.fit = layout.pages === 1 ? 'one' : 'two';
        layout.overflow = '';
        layout.fillers = (layout.fillers || []).filter(function (f) {
          return !/Too much content/i.test(String(f || ''));
        });
        if (layout.fillers.indexOf('Make it fit — compact spacing; preview will verify') === -1) {
          layout.fillers.push('Make it fit — compact spacing; preview will verify');
        }
      }
    } else {
      layout.gapFloorPx = TYPE_RANGE.dishGapPx.min;
    }
    return layout;
  }

  function wrapTightDishList(html, name) {
    if (!html || !isTightListSection(name)) return html;
    return '<div class="dish-list-tight">' + html + '</div>';
  }

  function listDishes(list, name) {
    var html = (list || []).map(function (d) { return dishRow(d); }).join('');
    return wrapTightDishList(html, name);
  }

  /**
   * Only split when the two stacks are line-by-line even (equal dish counts).
   * Odd counts (3|2, 4|3) leave a large empty hole — keep a single column instead.
   * Make it fit may allow near-even (e.g. 5 → 3|2) when opts.nearEven is set.
   */
  function canBalancedSplit(n, opts) {
    n = Number(n) || 0;
    if (n < 2) return false;
    if (n % 2 === 0) return true;
    opts = opts || {};
    return !!opts.nearEven && n >= 3;
  }

  /** Split a section across two columns when counts allow an even / balanced stack. */
  function listDishesCols(list, name, opts) {
    list = list || [];
    opts = opts || {};
    if (!canBalancedSplit(list.length, opts)) return listDishes(list, name);
    var mid = Math.ceil(list.length / 2);
    return wrapTightDishList(
      '<div class="cols share-cols">' +
        '<div class="col">' + listDishes(list.slice(0, mid)) + '</div>' +
        '<div class="col">' + listDishes(list.slice(mid)) + '</div>' +
      '</div>',
      name
    );
  }

  function sectionBlock(title, dishes, rule, kind, opts) {
    if (!dishes || !dishes.length) return '';
    opts = opts || {};
    var body = opts.twoCol ? listDishesCols(dishes, title) : listDishes(dishes, title);
    // Item Boost is a staff filing bucket — print the dish in the frilly box, not the label
    var head = opts.hideTitle ? '' : sectionTitle(title);
    var extras = sheetOutsideParts(rule);
    var note = opts.note != null ? String(opts.note) : String((rule && rule.note) || '');
    note = note.trim();
    var noteHtml;
    if (opts.noteHtml != null) {
      noteHtml = String(opts.noteHtml);
    } else if (extras.aboveHtml) {
      noteHtml = extras.aboveHtml;
    } else {
      noteHtml = note
        ? '<div class="sec-note">' + esc(note).replace(/\n/g, '<br>') + '</div>'
        : '';
    }
    var afterHtml;
    if (opts.afterHtml != null) {
      afterHtml = String(opts.afterHtml);
    } else if (opts.skipBelow) {
      afterHtml = '';
    } else if (opts.afterNote != null) {
      var after = String(opts.afterNote).trim();
      afterHtml = after ? sheetBlurbHtml(after, extras.slots.belowKind, 'below') : '';
    } else {
      afterHtml = extras.belowHtml;
    }
    // Host sheet: above + dishes + below all sit in this section’s format
    // (inside the frilly box when Frilly is Yes). Cards keep outside via cardOutsideWrap.
    return framedBlock(head + noteHtml + body + afterHtml, rule, kind || 'wide');
  }

  /** Print the full course name (Special Starters / Special Mains / …). */
  function specialsPrintTitle(sectionKey) {
    var key = String(sectionKey || '').trim();
    if (/^special\s+starters?$/i.test(key)) return 'Special Starters';
    if (/^special\s+desserts?$/i.test(key)) return 'Special Desserts';
    if (/^special\s+mains?$/i.test(key)) return 'Special Mains';
    if (/^specials$/i.test(key)) return 'Special Mains';
    return key || 'Special Mains';
  }

  /**
   * Specials for one course on Main / Sunday. Stays under the matching
   * regular section. Blocks width is honoured: Column stays a half-column;
   * Full width stays under the course as a full-bleed frilly box; Best fit
   * prefers full-bleed when the sheet has room (columns only when packing).
   */
  function specialsBesideCourse(dishes, plan, sectionKey, opts) {
    dishes = dishes || [];
    if (!dishes.length) return { html: '', usedPromoTitles: [] };
    opts = opts || {};
    var key = sectionKey || 'Special Mains';
    var title = specialsPrintTitle(key);
    var rule = ruleFor(key, plan);
    if (rule.frame == null) rule.frame = true;
    // Column lock: never orphan to full-bleed.
    if (lockedColumnWidth(rule)) {
      return columnSoloSection(title, dishes, rule, {
        promos: opts.promos,
        excludeTitles: opts.excludeTitles,
        skipPromos: !!opts.skipPromos || !!opts.omitFeaturePanels,
        omitFeaturePanels: !!opts.omitFeaturePanels,
        pageLeftover: opts.pageLeftover,
        dataSpecials: key
      });
    }
    // Full width lock, Best fit, or split: frilly box with the full course name.
    var inner = '<div class="sec-title specials-beside-title">' + esc(title) + '</div>';
    var extras = sheetOutsideParts(rule);
    var note = String(rule.note || '').trim();
    if (extras.aboveHtml) inner += extras.aboveHtml;
    else if (note) inner += '<div class="sec-note">' + esc(note).replace(/\n/g, '<br>') + '</div>';
    inner += wantsSplit(rule) && canBalancedSplit(dishes.length) ? listDishesCols(dishes) : listDishes(dishes);
    if (extras.belowHtml) inner += extras.belowHtml;
    var secCls = 'specials-beside' + (wantsSplit(rule) ? ' sec-split' : '');
    return {
      html: '<section class="sec ' + secCls + '" data-specials-course="' +
        esc(key) + '">' + framedBlock(inner, rule, 'wide') + '</section>',
      usedPromoTitles: []
    };
  }

  /** Pair Specials with Sandwiches only when that keeps food on the page.
   *  If Sides would still sit under the pair and clip, keep Sides|Sandwiches
   *  and print Specials full-bleed instead. */
  function canPairSpecialsWithSandwiches(dishes, plan, sandwichesOnPage) {
    if (!sandwichesOnPage || !dishes || !dishes.length) return false;
    if (!canSitInColumn(ruleFor('Special Mains', plan))) return false;
    var layout = (plan && plan.layout) || plan || {};
    var p1 = layout.p1 || {};
    var p2 = layout.p2 || {};
    if (p2.specialsBesideSandwiches === false) return false;
    if (p2.specialsBesideSandwiches === true) return true;
    // Sides still on this page under the pair → usually clips. Only pair when
    // Sides already sit in leftover on the other page (or there are none).
    if (p2.sidesOnP2 && !p1.sidesOnP1) return false;
    return true;
  }

  /**
   * Specials|Sandwiches (or tip): which column takes nest Sides, using the
   * general pair-leftover rule — not a tip-only special case.
   */
  function sidesNestSideForSpecialsPair(bag, sandRule, sidesSec) {
    if (!bag || !bag.specialMains || !bag.specialMains.dishes || !bag.specialMains.dishes.length) {
      return null;
    }
    if (!sidesSec || !sidesSec.dishes || !sidesSec.dishes.length) return null;
    var specU = sectionUnits(bag.specialMains, true);
    var sandU = sandwichesLevelCost(bag, sandRule);
    var sideU = sectionUnits(sidesSec, false);
    return planNestInPairLeftover(specU, sandU, sideU);
  }

  /** @deprecated thin wrapper — prefer sidesNestSideForSpecialsPair / foodFitsColumnLeftover */
  function sidesFitUnderSpecials(bag, sandRule, sidesSec) {
    return sidesNestSideForSpecialsPair(bag, sandRule, sidesSec) === 'left';
  }

  /** @deprecated thin wrapper — prefer sidesNestSideForSpecialsPair / foodFitsColumnLeftover */
  function sidesFitUnderTip(bag, sandRule, sidesSec) {
    return sidesNestSideForSpecialsPair(bag, sandRule, sidesSec) === 'right';
  }

  function specialsSandwichesPair(bag, plan, opts) {
    opts = opts || {};
    var rule = ruleFor('Special Mains', plan);
    if (rule.frame == null) rule.frame = true;
    var sandRule = opts.sandRule || ruleFor('Sandwiches', plan);
    var sideRule = opts.sideRule || ruleFor('Sides', plan);
    var nestSides = opts.nestSides;
    var nestUnderTip = !!(opts.nestUnderTip || opts.sidesUnderTip);
    var tipOnly = !!(sandRule && sandRule.tipOnly);
    if (tipOnly && sandRule) sandRule = Object.assign({}, sandRule, { frame: true, tipOnly: true });
    var leftHtml = sectionBlock('Special Mains', bag.specialMains.dishes, rule, 'box', { hideTitle: true });
    var leftU = sectionUnits({ name: 'Special Mains', dishes: bag.specialMains.dishes }, true);
    var rightHtml = sandwichesBlock(bag, {
      rule: sandRule,
      hideTitle: true,
      tipOnly: tipOnly,
      // Tip-only always platter oval; filled/empty tip+hours keep wide when framed.
      frame: tipOnly || sandRule.frame ? 'wide' : undefined
    });
    var rightU = sandwichesLevelCost(bag, sandRule);
    if (nestSides && nestSides.dishes && nestSides.dishes.length) {
      var sidesHtml = sectionBlock(nestSides.name || 'Sides', nestSides.dishes, sideRule, '', {});
      var sidesU = sectionUnits(nestSides, false);
      var saucesHtml = '';
      var saucesU = 0;
      if (opts.nestSauces && opts.nestSauces.dishes && opts.nestSauces.dishes.length) {
        saucesHtml = '<div class="sec-title soft-left">' + esc(opts.nestSauces.name) + '</div>' +
          listDishes(opts.nestSauces.dishes, opts.nestSauces.name || 'Sauces');
        saucesU = sectionUnits(opts.nestSauces, false);
      }
      if (nestUnderTip) {
        rightHtml += sidesHtml + saucesHtml;
        rightU += sidesU + saucesU;
      } else {
        leftHtml += sidesHtml + saucesHtml;
        leftU += sidesU + saucesU;
      }
    }
    return pairColumnFood(
      {
        title: 'Special Mains',
        dishes: bag.specialMains.dishes,
        rule: rule,
        leftClass: 'col-specials',
        html: leftHtml,
        units: leftU
      },
      {
        // Tip-only: no SANDWICHES pair-head / nested title — sell oval only.
        title: tipOnly ? '' : 'Sandwiches',
        hideTitle: tipOnly,
        dishes: sandwichDishesOf(bag),
        rule: sandRule,
        html: rightHtml,
        units: rightU,
        rightClass: 'col-food'
      },
      {
        promos: opts.promos,
        excludeTitles: opts.excludeTitles,
        force: opts.force,
        shortOnly: true,
        skipPromos: !!opts.skipPromos || !!opts.omitFeaturePanels,
        omitFeaturePanels: !!opts.omitFeaturePanels,
        pageLeftover: opts.pageLeftover,
        secClass: 'specials-sand-row',
        dataSpecials: 'Special Mains'
      }
    );
  }

  /** Two Column / Best-fit sections in one row: titles share a line, food first,
   *  then a feature panel under the shorter stack so the bottoms line up. */
  function pairColumnFood(left, right, opts) {
    opts = opts || {};
    left = left || {};
    right = right || {};
    var leftRule = left.rule || {};
    var rightRule = right.rule || {};
    var leftU = left.units != null ? left.units : sectionUnits({ name: left.title, dishes: left.dishes }, !!leftRule.frame);
    var rightU = right.units != null ? right.units : sectionUnits({ name: right.title, dishes: right.dishes }, !!rightRule.frame);
    var leftFoodKind = leftRule.frame ? 'box' : '';
    var rightFoodKind = rightRule.frame ? (leftFoodKind ? 'wide' : 'box') : '';
    var leftInner = left.html
      ? (leftFoodKind && !/sandwich-tip-only/.test(left.html)
          ? setFirstScallopKind(left.html, leftFoodKind) : left.html)
      : sectionBlock(left.title, left.dishes, leftRule, leftFoodKind || 'box', { hideTitle: true });
    var rightInner = right.html
      ? (rightFoodKind && !/sandwich-tip-only/.test(right.html)
          ? setFirstScallopKind(right.html, rightFoodKind) : right.html)
      : sectionBlock(right.title, right.dishes, rightRule, rightFoodKind || 'box', { hideTitle: true });
    var leftFrame = leftFoodKind === 'box' ? 'wide' : 'box';
    var rightFrame = oppositeScallopKind(leftFrame);
    if (rightFoodKind === rightFrame) rightFrame = oppositeScallopKind(rightFoodKind);
    var pair = levelOppositeColumns(leftInner, leftU, rightInner, rightU, {
      promos: opts.promos,
      excludeTitles: opts.excludeTitles,
      force: opts.force,
      shortOnly: !!opts.shortOnly,
      skipPromos: !!opts.skipPromos || !!opts.omitFeaturePanels,
      omitFeaturePanels: !!opts.omitFeaturePanels,
      pageLeftover: opts.pageLeftover,
      leftTitle: left.hideTitle ? '' : (left.title || ''),
      rightTitle: right.hideTitle ? '' : (right.title || ''),
      secClass: opts.secClass || 'col-pair-row',
      leftClass: left.leftClass || '',
      rightClass: right.rightClass || 'col-food',
      leftFrame: leftFrame,
      rightFrame: rightFrame
    });
    if (opts.dataSpecials && pair && pair.html) {
      pair.html = pair.html.replace(
        '<section class="sec ' + (opts.secClass || 'col-pair-row') + '">',
        '<section class="sec ' + (opts.secClass || 'col-pair-row') + '" data-specials-course="' +
          esc(opts.dataSpecials) + '">'
      );
    }
    return pair;
  }

  function layoutMap(plan) {
    if (root.EBMenus && root.EBMenus.normalizeSectionLayout) {
      return root.EBMenus.normalizeSectionLayout(plan && plan.sectionLayout);
    }
    return (plan && plan.sectionLayout) || {};
  }

  function ruleFor(sectionName, plan) {
    var key = sectionName || '';
    var rule;
    if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
      rule = root.EBMenus.sectionLayoutFor(key, plan && plan.sectionLayout);
    } else {
      var map = layoutMap(plan);
      rule = map[key] || { width: 'full', frame: false, note: '', tip: false, sell: '' };
    }
    // Planner / Gemini Best-fit choice for this generate (column | full | split).
    var overrides = (plan && plan.widthOverrides) ||
      (plan && plan.layout && plan.layout.widthOverrides) || null;
    if (overrides && overrides[key]) {
      rule = Object.assign({}, rule, { width: overrides[key] });
    }
    if (key === 'Little Bells' || isLittleBells(key)) {
      rule = kidsRuleForPrint_(rule);
    }
    return rule;
  }

  function wantsColumn(rule) {
    if (root.EBMenus && root.EBMenus.isColumnWidth) return root.EBMenus.isColumnWidth(rule.width);
    return rule.width === 'column' || rule.width === 'both';
  }

  function wantsFull(rule) {
    if (root.EBMenus && root.EBMenus.isFullWidth) return root.EBMenus.isFullWidth(rule.width);
    return rule.width === 'full' || rule.width === 'both' || rule.width === 'split';
  }

  function wantsSplit(rule) {
    if (root.EBMenus && root.EBMenus.isSplitWidth) return root.EBMenus.isSplitWidth(rule && rule.width);
    return !!(rule && rule.width === 'split');
  }

  function isBestFit(rule) {
    if (root.EBMenus && root.EBMenus.isBestFitWidth) return root.EBMenus.isBestFitWidth(rule && rule.width);
    return !!(rule && rule.width === 'both');
  }

  /** Blocks “Full width” lock (not Best fit). Must print full-bleed — never a half-column. */
  function lockedFullWidth(rule) {
    if (root.EBMenus && root.EBMenus.isLockedFullWidth) {
      return !!(rule && root.EBMenus.isLockedFullWidth(rule.width));
    }
    return !!(rule && rule.width === 'full');
  }

  /** Best fit or Column — may sit opposite another column. Full-width / split may not. */
  function canSitInColumn(rule) {
    return !!(rule && wantsColumn(rule) && !lockedFullWidth(rule) && !wantsSplit(rule));
  }

  /** Blocks “Column” lock (not Best fit). Must stay half-column — never orphaned to full-bleed. */
  function lockedColumnWidth(rule) {
    if (root.EBMenus && root.EBMenus.isLockedColumnWidth) {
      return !!(rule && root.EBMenus.isLockedColumnWidth(rule.width));
    }
    return !!(rule && String(rule.width || '').toLowerCase() === 'column');
  }

  /** Height when a category is split across two even columns (shared title). */
  function splitSectionUnits(sec, scalloped) {
    if (!sec || !sec.dishes || !sec.dishes.length) return 0;
    if (!canBalancedSplit(sec.dishes.length)) return sectionUnits(sec, scalloped);
    var mid = sec.dishes.length / 2;
    var leftU = 0;
    var rightU = 0;
    sec.dishes.slice(0, mid).forEach(function (d) { leftU += dishUnits(d); });
    sec.dishes.slice(mid).forEach(function (d) { rightU += dishUnits(d); });
    return COST.sectionHead + (scalloped ? COST.nibblesBox : 0) + Math.max(leftU, rightU);
  }

  /** Category title in the shared pair-head row — same baseline whether frilly or not. */
  function pairHeadHtml(title) {
    if (!title) return '<div class="promo-head pair-head pair-head-spacer"><span class="sec-title">&nbsp;</span></div>';
    return '<div class="promo-head pair-head"><span class="sec-title">' + esc(title) + '</span></div>';
  }

  /** True when a column has no food — only &nbsp; / empty tags. */
  function isBlankFoodInner(html) {
    var s = String(html || '').replace(/&nbsp;|&#160;/gi, '');
    s = s.replace(/<[^>]+>/g, '');
    return !s.replace(/\s+/g, '');
  }

  function innerHasSectionTitle(inner, title) {
    var t = String(title || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!t) return true;
    return new RegExp('(sec-title|promo-title)[^>]*>\\s*' + t + '\\s*<', 'i').test(String(inner || ''));
  }

  /** Frilly column: sit the category title inside the frame with the dishes. */
  function nestTitleInFrilly(title, inner) {
    inner = String(inner || '');
    if (!title || innerHasSectionTitle(inner, title)) return inner;
    if (inner.indexOf('<div class="scallop-pad">') === -1) return inner;
    return inner.replace('<div class="scallop-pad">', '<div class="scallop-pad">' + sectionTitle(title));
  }

  /** Pair-head is the only title; strip a copy that was left inside the food box. */
  function stripInnerSectionTitle(inner, title) {
    inner = String(inner || '');
    if (!title) return inner;
    var t = String(title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    inner = inner.replace(new RegExp('<div class="sec-title"[^>]*>\\s*' + t + '\\s*</div>\\s*', 'i'), '');
    inner = inner.replace(new RegExp('<span class="(?:sec-title|promo-title)[^"]*">\\s*' + t + '\\s*</span>', 'i'), '');
    inner = inner.replace(/<div class="promo-head">\s*<\/div>\s*/i, '');
    return inner;
  }

  /**
   * GOLDEN RULE (every Generate): opposite columns start and finish level.
   * Frilly food boxes carry their category title inside the frame (Desserts).
   * Unframed neighbours keep a pair-head, inset so it lines up with that title.
   * Leftover fill: food under the short stack when it fits (caller nests first);
   * else a small feature panel under the shorter stack only (never both / never
   * reprint a panel already used on the sheet).
   */
  function levelOppositeColumns(leftInner, leftU, rightInner, rightU, opts) {
    opts = opts || {};
    var fill = { left: '', right: '', usedTitles: [] };
    // Page leftover gate: never plant Gatherings / Stay / Sip & Paint when the
    // sheet is already packed (unit leftover under COL_PROMO_MIN → allergy clip).
    var skipForLeftover = opts.pageLeftover != null && !canFitColumnPromos(opts.pageLeftover);
    var blankPartner = isBlankFoodInner(leftInner) || isBlankFoodInner(rightInner);
    // Empty partner: a panel that fits WITHIN the food column height does not
    // grow the page — allow the attempt even when page leftover is tight.
    // pageBudget = food height refuses oversized Sip & Paint (the screenshot bug).
    // omitFeaturePanels is a hard food-only measure pass — never plant chrome.
    // Hard-tight leftover (<4): packed sheet only. Leftover 4–10 with a blank
    // half-column (Sides alone / Burgers under Tips) must still get a panel —
    // unit leftover under-counts the visible hole (flow221).
    var hardTight = opts.pageLeftover != null && opts.pageLeftover < 4;
    if (skipForLeftover && blankPartner && !opts.omitFeaturePanels && !hardTight) {
      skipForLeftover = false;
    }
    // In-pair leveling under a tall food envelope (opts.force): a panel under the
    // short column does not grow past the tall side — allow even when leftover is
    // hard-tight / under COL_PROMO_MIN (page height is already set by the tall food).
    // skipPromos / omitFeaturePanels still win below (packed chrome-off stays off).
    var inPairLevelFill = !!(opts.shortOnly && opts.force &&
      !isBlankFoodInner(leftInner) && !isBlankFoodInner(rightInner));
    if (skipForLeftover && inPairLevelFill && !opts.omitFeaturePanels && !opts.skipPromos) {
      skipForLeftover = false;
    }
    // skipPromos / omitFeaturePanels are absolute (no leveling bypass of hard skip).
    // Callers that want in-pair leveling when columnPromos is false must pass
    // skipPromos:false themselves (e.g. Little Bells|Desserts with force).
    var skipPromosNow = !!opts.skipPromos || !!opts.omitFeaturePanels;
    if (!skipPromosNow && !skipForLeftover) {
      var remaining = filterUnusedPromos(opts.promos || [], opts.excludeTitles || []);
      var fillOpts = {
        leftFrame: opts.leftFrame || 'box',
        rightFrame: opts.rightFrame || 'wide',
        excludeTitles: opts.excludeTitles || [],
        shortOnly: !!opts.shortOnly
      };
      if (opts.force) fillOpts.force = opts.force;
      // Cap panel height: blank partner ≤ food column; leveling ≤ hole + leftover.
      if (opts.pageLeftover != null || blankPartner) {
        var foodSide = Math.max(leftU || 0, rightU || 0);
        var hole = Math.abs((rightU || 0) - (leftU || 0));
        if (blankPartner) {
          fillOpts.pageBudget = foodSide; // never taller than the food beside it
        } else if (opts.pageLeftover != null) {
          fillOpts.pageBudget = hole + Math.max(0, opts.pageLeftover);
        }
      }
      fill = planPromoFill(leftU || 0, rightU || 0, remaining, fillOpts);
      // If one side is still clearly short and planPromoFill returned nothing usable, force panels.
      var gap = (rightU || 0) - (leftU || 0);
      var minGap = opts.shortOnly ? 1.2 : 2.5;
      if (!fill.left && !fill.right && remaining.length && Math.abs(gap) > minGap) {
        var forceOpts = {
          leftFrame: fillOpts.leftFrame,
          rightFrame: fillOpts.rightFrame,
          excludeTitles: fillOpts.excludeTitles,
          shortOnly: fillOpts.shortOnly,
          force: { shorter: gap > 0 ? 'left' : 'right', panels: Math.abs(gap) > 9 ? 2 : 1 }
        };
        if (fillOpts.pageBudget != null) forceOpts.pageBudget = fillOpts.pageBudget;
        fill = planPromoFill(leftU || 0, rightU || 0, remaining, forceOpts);
      }
    }
    // In-pair leftover fillers (Little Bells|Desserts, tip|Sides, …) are marked
    // col-feature-level so fitPages never strips them just because type is tight —
    // that re-opened the Sunday-sized hole under the short food column.
    var featCls = (opts.shortOnly || opts.force || inPairLevelFill)
      ? 'col-feature col-feature-level'
      : 'col-feature';
    var leftFeat = fill.left ? '<div class="' + featCls + '">' + fill.left + '</div>' : '';
    var rightFeat = fill.right ? '<div class="' + featCls + '">' + fill.right + '</div>' : '';
    var secClass = opts.secClass || 'col-pair-row';
    var colsClass = opts.colsClass || '';
    var leftClass = opts.leftClass || '';
    var rightClass = opts.rightClass || 'col-promo';
    if (opts.leftTitle || opts.rightTitle) {
      colsClass = (colsClass ? colsClass + ' ' : '') + 'cols-pair-titles';
    }
    var leftHtml = String(leftInner || '');
    var rightHtml = String(rightInner || '');
    // Empty partner (Sides with no Sandwiches): the promo IS the column, sit it
    // at the top beside the food — not as a footer with a hole above it.
    var leftPromoBody = isBlankFoodInner(leftHtml) && fill.left;
    var rightPromoBody = isBlankFoodInner(rightHtml) && fill.right;
    if (leftPromoBody) { leftHtml = fill.left; leftFeat = ''; }
    if (rightPromoBody) { rightHtml = fill.right; rightFeat = ''; }
    var leftFrilly = /class="[^"]*scallop/.test(leftHtml) && !leftPromoBody;
    var rightFrilly = /class="[^"]*scallop/.test(rightHtml) && !rightPromoBody;
    if (leftFrilly) leftHtml = nestTitleInFrilly(opts.leftTitle, leftHtml);
    else if (opts.leftTitle) leftHtml = stripInnerSectionTitle(leftHtml, opts.leftTitle);
    if (rightFrilly) rightHtml = nestTitleInFrilly(opts.rightTitle, rightHtml);
    else if (opts.rightTitle) rightHtml = stripInnerSectionTitle(rightHtml, opts.rightTitle);
    if (leftFrilly && rightFrilly) {
      var waved = contrastAdjacentScallops(leftHtml, rightHtml);
      leftHtml = waved.leftHtml;
      rightHtml = waved.rightHtml;
    }
    // Unframed titles sit as pair-head; inset them when the neighbour is frilly
    // so LITTLE BELLS lines up with DESSERTS inside the box.
    function headFor(title, frilly, promoBody, otherTitle, otherFrilly) {
      if (frilly || promoBody) return '';
      if (title) {
        var cls = otherFrilly ? ' pair-head-inset' : '';
        return '<div class="promo-head pair-head' + cls + '"><span class="sec-title">' +
          esc(title) + '</span></div>';
      }
      if (otherTitle && !otherFrilly) return pairHeadHtml('');
      return '';
    }
    var leftHead = headFor(opts.leftTitle, leftFrilly, leftPromoBody, opts.rightTitle, rightFrilly);
    var rightHead = headFor(opts.rightTitle, rightFrilly, rightPromoBody, opts.leftTitle, leftFrilly);
    var html = '<section class="sec ' + secClass + '">' +
      '<div class="cols cols-balanced cols-features ' + colsClass + '">' +
      '<div class="col ' + leftClass + '">' + leftHead +
        '<div class="col-body">' + leftHtml + '</div>' + leftFeat + '</div>' +
      '<div class="col ' + rightClass + '">' + rightHead +
        '<div class="col-body">' + rightHtml + '</div>' + rightFeat + '</div>' +
      '</div>' + (opts.footer || '') + '</section>';
    return { html: html, usedTitles: fill.usedTitles || [] };
  }

  /** Blocks Column section with no food partner — stay a half-column, never full-bleed. */
  function columnSoloSection(title, dishes, rule, opts) {
    opts = opts || {};
    if (!dishes || !dishes.length) return { html: '', usedPromoTitles: [] };
    var inner = sectionBlock(title, dishes, rule, 'box', { hideTitle: !!opts.hideTitle });
    var units = sectionUnits({ name: title, dishes: dishes }, !!(rule && rule.frame));
    var leveled = levelOppositeColumns(inner, units, '&nbsp;', 0, {
      promos: opts.promos,
      excludeTitles: opts.excludeTitles,
      skipPromos: !!opts.skipPromos || !!opts.omitFeaturePanels,
      omitFeaturePanels: !!opts.omitFeaturePanels,
      pageLeftover: opts.pageLeftover,
      secClass: 'column-solo-row' + (opts.dataSpecials ? ' specials-col-row' : ''),
      colsClass: 'column-solo-cols',
      leftClass: opts.dataSpecials ? 'col-specials' : '',
      rightClass: 'col-promo',
      leftFrame: 'box'
    });
    var html = leveled.html;
    if (opts.dataSpecials && html) {
      html = html.replace(
        '<section class="sec column-solo-row specials-col-row">',
        '<section class="sec column-solo-row specials-col-row" data-specials-course="' +
          esc(opts.dataSpecials) + '">'
      );
    }
    return { html: html, usedPromoTitles: leveled.usedTitles };
  }

  /** Drop-in / leftover section: Column lock stays a column; split / Best fit
   *  with enough dishes can span two even columns; Full width stays full-bleed. */
  function renderUnpairedSection(title, dishes, rule, opts) {
    opts = opts || {};
    if (!dishes || !dishes.length) return { html: '', usedPromoTitles: [] };
    if (lockedColumnWidth(rule) && !opts.forceSplit) {
      return columnSoloSection(title, dishes, rule, opts);
    }
    var split = !!(opts.forceSplit || wantsSplit(rule) ||
      (isBestFit(rule) && opts.preferSplit && canBalancedSplit(dishes.length)));
    if (split && canBalancedSplit(dishes.length)) {
      return {
        html: '<section class="sec sec-split">' + sectionBlock(title, dishes, rule, 'wide', {
          twoCol: true,
          hideTitle: !!opts.hideTitle
        }) + '</section>',
        usedPromoTitles: []
      };
    }
    // Best fit / full: prefer full-bleed (not a squeezed half-column) when alone.
    if (isBestFit(rule) || lockedFullWidth(rule) || wantsSplit(rule)) {
      return {
        html: '<section class="sec">' + sectionBlock(title, dishes, rule, 'wide', {
          twoCol: false,
          hideTitle: !!opts.hideTitle
        }) + '</section>',
        usedPromoTitles: []
      };
    }
    if (canSitInColumn(rule) && (opts.preferColumn || dishes.length < 4)) {
      return columnSoloSection(title, dishes, rule, opts);
    }
    return {
      html: '<section class="sec">' + sectionBlock(title, dishes, rule, 'wide', {
        twoCol: canSitInColumn(rule) && canBalancedSplit(dishes.length) &&
          dishes.length >= 4 && !opts.preferColumn,
        hideTitle: !!opts.hideTitle
      }) + '</section>',
      usedPromoTitles: []
    };
  }

  /**
   * Little Bells respects this host menu’s Blocks width.
   * Column stays a column; Full width stays full-bleed. Drop-in wording
   * (offer / Sunday line) stays in the Little Bells box — never across Desserts.
   * Frilly Desserts keeps its title inside the frame; unframed Little Bells
   * keeps a pair-head, inset so the two headings share a line. A small feature
   * panel drops into leftover space under the shorter stack when it fits with a gap.
   */
  function renderLittleBellsRow(bag, littleRule, dessRule, sideRule, sidesPrint, opts) {
    opts = opts || {};
    if (!bag.littleBells || !bag.littleBells.dishes || !bag.littleBells.dishes.length) {
      return { html: '', usedDesserts: false, usedSides: false, usedPromoTitles: [] };
    }
    var col = wantsColumn(littleRule);
    var frameKind = col ? 'box' : 'wide';
    // Host menu (Main / Sunday) owns its own wording + type sizes — never the card's.
    var extras = sheetOutsideParts(littleRule);
    var kidsInner = sectionBlock(
      bag.littleBells.name,
      bag.littleBells.dishes,
      littleRule,
      frameKind,
      { noteHtml: extras.aboveHtml, afterHtml: extras.belowHtml }
    );
    if (!col) {
      return {
        html: '<section class="sec">' + kidsInner + '</section>',
        usedDesserts: false,
        usedSides: false,
        usedPromoTitles: []
      };
    }
    // Frilly titles print inside the box. Unframed titles lift to pair-head.
    kidsInner = sectionBlock(
      bag.littleBells.name,
      bag.littleBells.dishes,
      littleRule,
      frameKind,
      {
        hideTitle: true,
        noteHtml: extras.aboveHtml,
        afterHtml: extras.belowHtml
      }
    );
    // Above/below notes + wrap + frilly border — half-column width wraps the
    // Sunday roast line; under-count was what let Gatherings jam under kids.
    var kidsU = columnFillUnits(bag.littleBells, littleRule, extras.slots.above) +
      noteUnits(extras.slots.below) + wrapUnits(bag.littleBells);
    if (littleRule && littleRule.frame) kidsU += 2.4;
    var pairPromoOpts = {
      promos: opts.promos,
      excludeTitles: opts.excludeTitles,
      shortOnly: true,
      force: opts.force,
      pageLeftover: opts.pageLeftover,
      skipPromos: !!opts.skipPromos || !!opts.omitFeaturePanels,
      omitFeaturePanels: !!opts.omitFeaturePanels
    };
    // Food first: pair with Desserts when Blocks allows Column / Best fit.
    var dessertsAllowColumn = !!(dessRule && wantsColumn(dessRule));
    if (dessertsAllowColumn && bag.desserts && bag.desserts.dishes && bag.desserts.dishes.length) {
      var dessInner = sectionBlock(bag.desserts.name, bag.desserts.dishes, dessRule, 'wide', {
        hideTitle: true
      });
      var dessU = columnFillUnits(bag.desserts, dessRule, dessRule && dessRule.note);
      // Desserts with descriptions often tower over Little Bells — force a
      // leveling panel under kids so the column gap is never a blank hole
      // (still inside the desserts envelope; never when kids are already taller).
      var kidsForce = pairPromoOpts.force;
      if (!kidsForce && dessU > kidsU + 1.2) {
        kidsForce = { shorter: 'left', panels: (dessU - kidsU) > 9 ? 2 : 1 };
      }
      var dessPair = levelOppositeColumns(kidsInner, kidsU, dessInner, dessU, Object.assign({}, pairPromoOpts, {
        force: kidsForce,
        // Tall desserts envelope: allow leveling even when page columnPromos is
        // off — still respects omitFeaturePanels and hard-tight leftover.
        skipPromos: kidsForce ? !!opts.omitFeaturePanels : pairPromoOpts.skipPromos,
        leftTitle: bag.littleBells.name,
        rightTitle: bag.desserts.name,
        secClass: 'little-desserts-row',
        colsClass: 'cols-little-desserts',
        leftClass: 'col-little',
        rightClass: 'col-desserts'
      }));
      return {
        html: dessPair.html,
        usedDesserts: true,
        usedSides: false,
        usedPromoTitles: dessPair.usedTitles
      };
    }
    // Food first: Sides when Blocks allows Column / Best fit.
    var sidesAllowColumn = !!(sideRule && wantsColumn(sideRule));
    if (sidesAllowColumn && sidesPrint && sidesPrint.dishes && sidesPrint.dishes.length) {
      var sideInner = sectionBlock(sidesPrint.name, sidesPrint.dishes, sideRule, 'wide', {
        hideTitle: true
      });
      var sideU = columnFillUnits(sidesPrint, sideRule, sideRule && sideRule.note);
      var sidePair = levelOppositeColumns(kidsInner, kidsU, sideInner, sideU, Object.assign({}, pairPromoOpts, {
        leftTitle: bag.littleBells.name,
        rightTitle: sidesPrint.name,
        secClass: 'little-sides-row',
        colsClass: 'cols-little-sides',
        leftClass: 'col-little',
        rightClass: 'col-sides'
      }));
      return {
        html: sidePair.html,
        usedDesserts: false,
        usedSides: true,
        usedPromoTitles: sidePair.usedTitles
      };
    }
    // No food partner — stay a half-column. Do not fill the other half with rooms copy.
    var solo = levelOppositeColumns(kidsInner, kidsU, '&nbsp;', 0, {
      promos: opts.promos,
      excludeTitles: opts.excludeTitles,
      skipPromos: true,
      leftTitle: bag.littleBells.name,
      secClass: 'little-solo-row',
      colsClass: 'cols-little-solo',
      leftClass: 'col-little',
      rightClass: 'col-promo'
    });
    return {
      html: solo.html,
      usedDesserts: false,
      usedSides: false,
      usedPromoTitles: solo.usedTitles
    };
  }

  /** Wrap section HTML in a scallop frame when the designer said Yes. */
  function framedBlock(inner, rule, kind) {
    if (rule && rule.frame) return scallop(inner, kind || 'wide');
    return '<div class="sec-plain">' + inner + '</div>';
  }

  function renderFiller(which, bag, promos, opts) {
    opts = opts || {};
    if (which === 'rooms') {
      var list = filterUnusedPromos(
        (promos && promos.length) ? promos : (bag && bag.promos),
        opts.excludeTitles || []
      );
      if (list && list.length) return renderPromoBank(list, opts.frame);
      var leftoverDefaults = filterUnusedPromos([
        { title: 'Stay a While', body: 'we’ve got a handful of cosy en-suite rooms if you’d like to settle in for the night.' },
        { title: 'Gatherings', body: 'whether it’s a quiet supper or a special get together, we’re always happy to host your event' }
      ], opts.excludeTitles || []);
      if (leftoverDefaults.length) return renderPromoBank(leftoverDefaults, opts.frame);
      return '';
    }
    if (which === 'sandwiches') {
      return sandwichesBlock(bag, opts);
    }
    if (which === 'logo') {
      return '<div class="foot-logo">' + venueLogoImg() + '</div>';
    }
    return '';
  }

  function buildLong(menu, dishes, plan, ver) {
    var layout = (plan && plan.layout) || planFluidLayout(menu, dishes, {
      promos: (plan && plan.promos) || [],
      sectionLayout: plan && plan.sectionLayout,
      includes: plan && plan.includes
    });
    dishes = layout.orderedDishes || orderDishesForPrint(dishes);
    var bag = layout.bag || pickSections(dishes);
    var promos = (plan && plan.promos) || layout.promos || [];
    bag.promos = promos;
    var omitPanels = !!(plan && plan.omitFeaturePanels);
    var p1opts = layout.p1 || {};
    var p2opts = layout.p2;
    // Food-only measure / retry: strip all optional feature-panel chrome so
    // won't-fit means food (never Sip & Paint / Gatherings leftover fill).
    if (omitPanels) {
      p1opts = Object.assign({}, p1opts, {
        rooms: false, footPromos: false, columnPromos: false, footLogo: false
      });
      if (p2opts) {
        p2opts = Object.assign({}, p2opts, {
          rooms: false, footPromos: false, columnPromos: false, footLogo: false
        });
      }
      promos = [];
    }
    var sidesPrint = sidesForPrint(bag);
    var hideDate = menu.id === 'party' || menu.kind === 'party';
    var fill1 = (plan && plan.forceFillClass) || 'fill-roomy';
    var fill2 = (plan && plan.forceFillClass) || 'fill-roomy';

    var nibRule = ruleFor('Nibbles', plan);
    var startRule = ruleFor('Starters', plan);
    var shareRule = ruleFor((bag.sharing && bag.sharing.name) || 'Sharing Plates', plan);
    var boostRule = ruleFor('Item Boost', plan);
    var classRule = ruleFor('Pub Classics', plan);
    var burgRule = ruleFor('Burgers', plan);
    var roastRule = ruleFor('Sunday Roasts', plan);
    var mainRule = ruleFor('Mains', plan);
    var littleRule = ruleFor('Little Bells', plan);
    var sandRule = ruleFor('Sandwiches', plan);
    // Main tip-when-unticked: sell-only platter oval (not hours / below as a full section).
    // Force frame so Frilly=No cannot strip the scallop chrome off tip-only sell words.
    if (layout.sandwichTipOnly) {
      sandRule = Object.assign({}, sandRule, { tipOnly: true, frame: true });
    }
    var sideRule = ruleFor('Sides', plan);
    var dessRule = ruleFor('Desserts', plan);
    // Feature panel titles already printed — each event box only once per menu.
    var usedPromoTitles = [];
    // Best-fit / Column Mains sit opposite Sandwiches when that column is empty
    // (Burgers/Classics missing) — do not leave quiz boxes in a food hole.
    var mainsPairedInCol = false;
    var specialsPairedInCol = false;
    // Honour the planner: trailing unpaired column food already sat in leftover.

    var p1 = '<div class="page fill-page ' + fill1 + '">';
    p1 += trackerBar(ver, { hideDate: hideDate });
    p1 += '<div class="page-body">';

    // —— Column block (golden rule: both columns start on the same baseline) ——
    // Left  = Nibbles OR Starters (beside logo), Sharing, Sandwiches (spiel + dishes)
    // Right = Logo (top) then Burgers, then Pub Classics; event panels pin to both feet
    var split = splitClassicsBag(bag.classics);
    var burgerDishes = (bag.burgers && bag.burgers.dishes && bag.burgers.dishes.length)
      ? bag.burgers.dishes.slice()
      : [];
    if (split.burgers && split.burgers.length) {
      burgerDishes = burgerDishes.concat(split.burgers);
    }
    // Keep kids plates out of the Burgers column
    var kidsFromBurgers = [];
    burgerDishes = burgerDishes.filter(function (d) {
      if (/fish fingers|chicken goujons|mac\s*&\s*cheese|pasta|pizza|fries\s*&\s*(dressed\s*)?salad/i.test(d.name || '')) {
        kidsFromBurgers.push(d);
        return false;
      }
      return true;
    });
    if (kidsFromBurgers.length) {
      if (bag.littleBells && bag.littleBells.dishes) {
        bag.littleBells = {
          name: kidsPrintTitle(),
          dishes: bag.littleBells.dishes.concat(kidsFromBurgers)
        };
      } else {
        bag.littleBells = { name: kidsPrintTitle(), dishes: kidsFromBurgers };
      }
    }
    // Always re-title kids for the active venue (never leave EB wording on Windmill).
    if (bag.littleBells) {
      bag.littleBells = {
        name: kidsPrintTitle(),
        dishes: (bag.littleBells.dishes || []).slice()
      };
    }
    if (split.sandwiches.length) {
      if (bag.sandwiches && bag.sandwiches.dishes) {
        bag.sandwiches = {
          name: 'Sandwiches',
          dishes: bag.sandwiches.dishes.concat(split.sandwiches)
        };
      } else {
        bag.sandwiches = { name: 'Sandwiches', dishes: split.sandwiches };
      }
    }
    var classicDishes = split.classics;
    var shareDishes = (bag.sharing && bag.sharing.dishes) ? bag.sharing.dishes.slice() : [];
    var shareAsColumn = !!(shareDishes.length && wantsColumn(shareRule));
    var shareAsFull = !!(shareDishes.length && !shareAsColumn);
    var foodUnits = classicDishes.length + burgerDishes.length;
    var shareInLeft = shareAsColumn ||
      (!!shareDishes.length && foodUnits > 0 && foodUnits <= 4 && (burgerDishes.length || p1opts.rooms));

    var sandList = sandwichDishesOf(bag);
    // Nibbles / Starters sit in the top band beside the logo (span across),
    // not a skinny left column under half the page. Frilly follows Blocks settings.
    var nibblesInTop = !!bag.nibbles;
    var startersInTop = !!(bag.starters && !bag.nibbles);
    var startersBelowNibbles = !!(bag.starters && bag.nibbles);
    var sandwichesInCol = !!(p1opts.sandwiches && (wantsColumn(sandRule) || sandList.length));

    var showColBlock = classicDishes.length || burgerDishes.length || p1opts.rooms ||
      p1opts.sandwiches || (p1opts.sidesOnP1 && sidesPrint) || shareInLeft;
    var classicsAsColumn = wantsColumn(classRule) || wantsColumn(burgRule) || !!burgerDishes.length ||
      !!p1opts.rooms || shareInLeft || classicDishes.length > 0 || sandwichesInCol;

    // Top band: Starters (or Nibbles) flow across to the logo — prominent, not half-width
    if (nibblesInTop || startersInTop) {
      p1 += '<div class="top-band top-band-logo">';
      p1 += '<div class="top-left">';
      if (nibblesInTop) {
        p1 += sectionBlock(bag.nibbles.name, bag.nibbles.dishes, nibRule, 'wide');
      }
      if (startersInTop) {
        p1 += sectionBlock(bag.starters.name, bag.starters.dishes, startRule, 'wide');
      }
      p1 += '</div>';
      p1 += '<div class="top-right">' + venueLogoImg('logo-tr') + '</div>';
      p1 += '</div>';
    } else if (!showColBlock || !classicsAsColumn) {
      p1 += '<div class="top-band top-band-logo">';
      p1 += '<div class="top-left"></div>';
      p1 += '<div class="top-right">' + venueLogoImg('logo-tr') + '</div>';
      p1 += '</div>';
    }
    // Starters under nibbles: full width so they stay prominent
    if (startersBelowNibbles) {
      p1 += '<section class="sec">' + sectionBlock(bag.starters.name, bag.starters.dishes, startRule) + '</section>';
    }
    // Column locks can share a row (titles level, panels fill the short side).
    // Best fit prefers full-bleed when the sheet has room — only Column locks
    // auto-pair. Full-width locks always print full-bleed on their own.
    var colPending = null;
    function flushColumnPending() {
      if (!colPending) return;
      if (colPending.kind === 'specials') {
        var flushedSpec = specialsBesideCourse(colPending.dishes, plan, colPending.sectionKey, {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(flushedSpec.usedPromoTitles || []);
        p1 += flushedSpec.html || '';
      } else if (lockedColumnWidth(colPending.rule)) {
        var flushedCol = columnSoloSection(
          colPending.title, colPending.dishes, colPending.rule, colPending.opts || {}
        );
        usedPromoTitles = usedPromoTitles.concat(flushedCol.usedPromoTitles || []);
        p1 += flushedCol.html;
      } else {
        // Best fit / full / split: full-bleed (split = two even dish columns).
        var flushSplit = wantsSplit(colPending.rule) && canBalancedSplit(colPending.dishes.length);
        p1 += '<section class="sec' + (flushSplit ? ' sec-split' : '') + '">' +
          sectionBlock(colPending.title, colPending.dishes, colPending.rule, 'wide', {
            hideTitle: !!(colPending.opts && colPending.opts.hideTitle),
            twoCol: flushSplit
          }) + '</section>';
      }
      colPending = null;
    }
    function takeColumnPending(block) {
      if (!block || !block.dishes || !block.dishes.length) return;
      var rule = block.rule;
      // Only Column locks queue for a shared row. Best fit may be full or split.
      if (!lockedColumnWidth(rule)) {
        flushColumnPending();
        if (block.kind === 'specials') {
          var takeSpec = specialsBesideCourse(block.dishes, plan, block.sectionKey, {
            promos: promos, excludeTitles: usedPromoTitles
          });
          usedPromoTitles = usedPromoTitles.concat(takeSpec.usedPromoTitles || []);
          p1 += takeSpec.html || '';
        } else {
          var takeSplit = wantsSplit(rule) && canBalancedSplit(block.dishes.length);
          p1 += '<section class="sec' + (takeSplit ? ' sec-split' : '') + '">' +
            sectionBlock(block.title, block.dishes, rule, 'wide', {
              hideTitle: !!(block.opts && block.opts.hideTitle),
              twoCol: takeSplit
            }) + '</section>';
        }
        return;
      }
      if (colPending && lockedColumnWidth(colPending.rule)) {
        var leftBlk = colPending.kind === 'specials'
          ? {
            title: specialsPrintTitle(colPending.sectionKey),
            dishes: colPending.dishes,
            rule: colPending.rule,
            leftClass: 'col-specials'
          }
          : {
            title: colPending.title,
            dishes: colPending.dishes,
            rule: colPending.rule,
            hideTitle: !!(colPending.opts && colPending.opts.hideTitle)
          };
        var rightBlk = block.kind === 'specials'
          ? {
            title: specialsPrintTitle(block.sectionKey),
            dishes: block.dishes,
            rule: block.rule
          }
          : {
            title: block.title,
            dishes: block.dishes,
            rule: block.rule,
            hideTitle: !!(block.opts && block.opts.hideTitle)
          };
        var paired = pairColumnFood(leftBlk, rightBlk, {
          promos: promos,
          excludeTitles: usedPromoTitles,
          secClass: 'col-pair-row',
          dataSpecials: colPending.kind === 'specials' ? colPending.sectionKey
            : (block.kind === 'specials' ? block.sectionKey : '')
        });
        usedPromoTitles = usedPromoTitles.concat(paired.usedTitles || []);
        p1 += paired.html || '';
        colPending = null;
        return;
      }
      colPending = block;
    }

    if (bag.specialStarters && bag.specialStarters.dishes && bag.specialStarters.dishes.length) {
      var specStartRule = ruleFor('Special Starters', plan);
      if (specStartRule.frame == null) specStartRule.frame = true;
      takeColumnPending({
        kind: 'specials',
        sectionKey: 'Special Starters',
        title: 'Special Starters',
        dishes: bag.specialStarters.dishes,
        rule: specStartRule
      });
    }

    // Sunday Roasts stay the page-1 hero — print them before full/split Sharing
    // so a Best-fit split override never floats Sharing above the roast box.
    var roastsOnPage1 = !!(bag.sundayRoasts && (layout.pages === 1 || p1opts.sundayRoasts));
    var deferShareAfterRoasts = !!(shareAsFull && !shareInLeft && roastsOnPage1);
    if (shareAsFull && !shareInLeft && !deferShareAfterRoasts) {
      flushColumnPending();
      // Full / Best-fit / split Sharing: two even columns only when count is even.
      var shareFullSplit = canBalancedSplit(shareDishes.length);
      p1 += '<section class="sec' + (shareFullSplit ? ' sec-split' : '') + '">' +
        sectionBlock(bag.sharing.name, shareDishes, shareRule, 'wide', {
          twoCol: shareFullSplit
        }) +
        '</section>';
    }
    if (bag.boost) {
      takeColumnPending({
        title: bag.boost.name,
        dishes: bag.boost.dishes,
        rule: boostRule,
        opts: { hideTitle: true, promos: promos, excludeTitles: usedPromoTitles }
      });
    }
    flushColumnPending();
    bag.other.forEach(function (s) {
      if (!isMains(s.name) && !isSundayRoasts(s.name) && !isDessert(s.name) && !isSandwich(s.name) &&
          !isBurgers(s.name) && !isItemBoost(s.name) && !isSpecials(s.name) && !isLittleBells(s.name)) {
        var otherRule = ruleFor(s.name, plan);
        var otherOut = renderUnpairedSection(s.name, s.dishes, otherRule, {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(otherOut.usedPromoTitles || []);
        p1 += otherOut.html;
      }
    });

    // Sunday Roasts on page 1 (after starters, before promo/classics footers) when balanced here.
    if (roastsOnPage1) {
      var roastOut1 = renderUnpairedSection(bag.sundayRoasts.name, bag.sundayRoasts.dishes, roastRule, {
        promos: promos, excludeTitles: usedPromoTitles
      });
      usedPromoTitles = usedPromoTitles.concat(roastOut1.usedPromoTitles || []);
      p1 += roastOut1.html;
    }
    // Mains on page 1 only when the planner pulled them up to fill a sparse
    // two-page front (typical Windmill Main: Starters only → empty half page).
    // May be a PREFIX of the section — remainder continue on page 2.
    // Single-page sheets still place Mains later via the pages===1 path.
    var mainsOnPage1 = !!(bag.mains && p1opts.mains);
    var mainsTakeP1 = Math.max(0, parseInt(p1opts.mainsTake, 10) || 0);
    var mainsRestDishes = null;
    if (mainsOnPage1 && bag.mains && !mainsPairedInCol) {
      var allMainDishes = bag.mains.dishes || [];
      if (!mainsTakeP1 || mainsTakeP1 >= allMainDishes.length) {
        mainsTakeP1 = allMainDishes.length;
      }
      var mainsP1Dishes = allMainDishes.slice(0, mainsTakeP1);
      mainsRestDishes = allMainDishes.slice(mainsTakeP1);
      var mainOut1Early = renderUnpairedSection(bag.mains.name, mainsP1Dishes, mainRule, {
        promos: promos, excludeTitles: usedPromoTitles
      });
      usedPromoTitles = usedPromoTitles.concat(mainOut1Early.usedPromoTitles || []);
      p1 += mainOut1Early.html;
      // Only mark fully placed when nothing remains for page 2.
      if (!mainsRestDishes.length) mainsPairedInCol = true;
    }
    if (deferShareAfterRoasts) {
      flushColumnPending();
      var shareAfterRoastsSplit = canBalancedSplit(shareDishes.length);
      p1 += '<section class="sec' + (shareAfterRoastsSplit ? ' sec-split' : '') + '">' +
        sectionBlock(bag.sharing.name, shareDishes, shareRule, 'wide', {
          twoCol: shareAfterRoastsSplit
        }) +
        '</section>';
    }

    if (showColBlock && classicsAsColumn) {
      // Logo already in top-band when starters/nibbles sit there — columns start level below
      var logoInTop = nibblesInTop || startersInTop;
      var sandOnRightNote = false;
      // Estimate food-stack height so Sides / sandwich sell balance columns;
      // feature panels stay little promotions under whatever is still short.
      var leftFoodU = 0;
      var rightFoodU = 0;
      // columnFillUnits includes wrapUnits so long Sharing descriptions beat a
      // short Burgers stack — panels go under Burgers, not under Sharing.
      if (shareInLeft) leftFoodU += columnFillUnits({ name: 'Sharing', dishes: shareDishes }, shareRule);
      if (burgerDishes.length) rightFoodU += columnFillUnits({ name: 'Burgers', dishes: burgerDishes }, burgRule);
      if (classicDishes.length) {
        rightFoodU += columnFillUnits({ name: 'Pub Classics', dishes: classicDishes }, classRule);
      }

      // Named fillings stay left beside Burgers. Tip/sell box goes to the SHORTER
      // column so we do not pile Burgers + Sandwiches + Sides on the right while
      // Sharing sits alone under a huge empty promo frame.
      var sandOnLeftCol = false;
      var sandOnRightCol = false;
      if (sandwichesInCol && sandList.length) {
        sandOnLeftCol = true;
        leftFoodU += sandwichesPackCost(bag, sandRule);
      } else if (sandwichesInCol) {
        if (leftFoodU <= rightFoodU) {
          sandOnLeftCol = true;
          leftFoodU += COST.sandwiches;
        } else {
          sandOnRightCol = true;
          sandOnRightNote = true;
          rightFoodU += COST.sandwiches;
        }
      }

      // Place Sides under whichever side finishes closer to level (system rule).
      // Prefer not under Sharing when both placements are similar — that dump is
      // what left Burgers short with no feature panel on the PDF example.
      var sidesOnLeftCol = false;
      if (p1opts.sidesOnP1 && sidesPrint && wantsColumn(sideRule)) {
        var sideAddU = sectionUnits(sidesPrint, false);
        var gapIfLeft = Math.abs((leftFoodU + sideAddU) - rightFoodU);
        var gapIfRight = Math.abs(leftFoodU - (rightFoodU + sideAddU));
        if (shareInLeft && Math.abs(gapIfLeft - gapIfRight) <= 2.5) {
          sidesOnLeftCol = false;
        } else {
          sidesOnLeftCol = gapIfLeft <= gapIfRight;
        }
        if (sidesOnLeftCol) leftFoodU += sideAddU;
        else rightFoodU += sideAddU;
      }

      var leftHasFood = !!(shareInLeft || sandOnLeftCol || (sidesOnLeftCol && sidesPrint));
      var rightHasFood = !!(burgerDishes.length || classicDishes.length || sandOnRightCol ||
        (p1opts.sidesOnP1 && sidesPrint && wantsColumn(sideRule) && !sidesOnLeftCol));
      var mainsInRightCol = false;
      // Only Column / Best-fit Mains fill a hole opposite Sandwiches.
      // Locked Full stays full-bleed. Do not steal the Sandwiches column from Sides.
      if ((sandOnLeftCol || sandOnRightCol) && !rightHasFood && bag.mains &&
          bag.mains.dishes && bag.mains.dishes.length && canSitInColumn(mainRule)) {
        mainsInRightCol = true;
        mainsPairedInCol = true;
        rightHasFood = true;
        rightFoodU += sectionUnits(bag.mains, false);
      }

      // Orphan column (e.g. Sandwiches alone): span food full-width, two feature
      // panels as a footer row — never leave a tall empty hole beside a column.
      // Exception: Blocks “Column” lock must stay half-width — never orphan
      // Sharing / Sides / Sandwiches to full-bleed. Pair with a feature panel.
      var shareLockedCol = !!(shareInLeft && lockedColumnWidth(shareRule));
      var sidesLockedCol = !!(p1opts.sidesOnP1 && sidesPrint && lockedColumnWidth(sideRule));
      var sandLockedCol = !!(
        (sandOnLeftCol || sandOnRightCol) && lockedColumnWidth(sandRule)
      );
      if (orphanColumnHole(leftFoodU, rightFoodU) && !(leftHasFood && rightHasFood) &&
          !shareLockedCol && !sidesLockedCol && !sandLockedCol) {
        p1 += '<section class="sec classics-block">';
        if (!logoInTop) {
          p1 += '<div class="top-band top-band-logo"><div class="top-left"></div>' +
            '<div class="top-right">' + venueLogoImg('logo-tr') + '</div></div>';
        }
        if (shareInLeft) {
          // Best fit / split: two even columns only when dish count is even
          // (never a 3|2 hole, never a tall single stack that clips the footer).
          var orphanShareSplit = canBalancedSplit(shareDishes.length) && (
            wantsSplit(shareRule) || isBestFit(shareRule) || !lockedColumnWidth(shareRule)
          );
          p1 += framedBlock(
            sectionTitle(bag.sharing.name) +
              (orphanShareSplit ? listDishesCols(shareDishes) : listDishes(shareDishes)),
            shareRule
          );
        }
        if (sandOnLeftCol || sandOnRightCol) {
          p1 += sandwichesBlock(bag, { frame: sandRule.frame ? 'wide' : undefined, rule: sandRule });
        }
        if (p1opts.sidesOnP1 && sidesPrint) {
          p1 += framedBlock(sectionTitle(sidesPrint.name) + listDishes(sidesPrint.dishes, sidesPrint.name), sideRule);
        }
        if (burgerDishes.length) {
          p1 += framedBlock(sectionTitle('Burgers') + listDishes(burgerDishes), burgRule);
        }
        if (classicDishes.length) {
          p1 += framedBlock(sectionTitle('Pub Classics') + listDishes(classicDishes), classRule);
        }
        // Only add foot panels when the planner left comfortable spare room —
        // never jam them under food at minimum type.
        // Hard gate on leftover — never place a foot pair when the hole is too small
        // (stale footPromos:true must not shove Gatherings into the allergy clip zone).
        if (p1opts.footPromos && canFitFootPromos(layout.leftover && layout.leftover.p1)) {
          var foot1 = footPromoPair(promos, { excludeTitles: usedPromoTitles });
          usedPromoTitles = usedPromoTitles.concat(foot1.usedTitles || []);
          if (foot1.html) p1 += foot1.html;
          else if (p1opts.rooms) {
            p1 += renderFiller('rooms', bag, promos, { excludeTitles: usedPromoTitles });
          }
        }
        p1 += '</section>';
      } else {
      p1 += '<section class="sec classics-block">';
      p1 += '<div class="cols cols-classics cols-balanced cols-features' +
        (logoInTop ? '' : ' cols-with-logo') + '">';
      var promoFrameOpts = sandOnRightNote
        ? { leftFrame: 'wide', rightFrame: 'box', leftFood: leftFoodU, rightFood: rightFoodU }
        : { leftFrame: 'box', rightFrame: 'wide', leftFood: leftFoodU, rightFood: rightFoodU };
      // Pre-release Gemini columnBalance (any uneven pair) overrides unit guesses.
      if (plan && plan.forceColumnFill && plan.forceColumnFill.page1) {
        promoFrameOpts.force = plan.forceColumnFill.page1;
      }
      // Always fill a real opposite-column hole before the PDF opens.
      // Track usedTitles so page 2 never reprints the same event panel.
      var promoCols = planPromoFill(leftFoodU, rightFoodU, promos, promoFrameOpts);
      var colGap = (rightFoodU || 0) - (leftFoodU || 0);
      if (!promoCols.left && !promoCols.right && Math.abs(colGap) > 2.5) {
        promoCols = planPromoFill(leftFoodU, rightFoodU, promos, Object.assign({}, promoFrameOpts, {
          force: { shorter: colGap > 0 ? 'left' : 'right', panels: Math.abs(colGap) > 9 ? 2 : 1 }
        }));
      }
      usedPromoTitles = usedPromoTitles.concat(promoCols.usedTitles || []);
      var leftFeature = promoCols.left || '';
      var rightFeature = promoCols.right || '';

      // LEFT — Sharing, optional sandwiches/sides; little promo if still short
      p1 += '<div class="col col-events">';
      p1 += '<div class="col-body">';
      if (shareInLeft) {
        p1 += framedBlock(
          sectionTitle(bag.sharing.name) + listDishes(shareDishes),
          shareRule
        );
      }
        if (sandOnLeftCol) {
        p1 += sandwichesBlock(bag, {
          frame: layout.sandwichTipOnly ? 'wide' : (sandRule.frame ? 'box' : undefined),
          rule: sandRule
        });
      }
      if (sidesOnLeftCol && sidesPrint) {
        p1 += framedBlock(sectionTitle(sidesPrint.name) + listDishes(sidesPrint.dishes, sidesPrint.name), sideRule);
      }
      if (!shareInLeft && !sandOnLeftCol && !sidesOnLeftCol && !leftFeature) {
        p1 += '&nbsp;';
      }
      p1 += '</div>';
      if (leftFeature) p1 += '<div class="col-feature">' + leftFeature + '</div>';
      p1 += '</div>';

      // RIGHT — Logo only if not already in top-band; then Burgers + Pub Classics
      p1 += '<div class="col col-food">';
      if (!logoInTop) {
        p1 += '<div class="col-logo">' + venueLogoImg('logo-tr') + '</div>';
      }
      p1 += '<div class="col-body">';
      if (burgerDishes.length) {
        p1 += framedBlock(sectionTitle('Burgers') + listDishes(burgerDishes), burgRule);
      }
      if (classicDishes.length) {
        p1 += framedBlock(sectionTitle('Pub Classics') + listDishes(classicDishes), classRule);
      }
      if (mainsInRightCol && bag.mains) {
        p1 += framedBlock(sectionTitle(bag.mains.name) + listDishes(bag.mains.dishes), mainRule);
      }
      if (sandOnRightCol) {
        p1 += sandwichesBlock(bag, {
          frame: layout.sandwichTipOnly ? 'wide' : (sandRule.frame ? 'box' : undefined),
          rule: sandRule
        });
      }
      if (p1opts.sidesOnP1 && sidesPrint && wantsColumn(sideRule) && !sidesOnLeftCol) {
        p1 += framedBlock(sectionTitle(sidesPrint.name) + listDishes(sidesPrint.dishes, sidesPrint.name), sideRule);
      }
      if (!burgerDishes.length && !classicDishes.length && !mainsInRightCol && !rightFeature &&
          !sandOnRightCol &&
          !(p1opts.sidesOnP1 && sidesPrint && !sidesOnLeftCol)) {
        p1 += '&nbsp;';
      }
      p1 += '</div>';
      if (rightFeature) p1 += '<div class="col-feature">' + rightFeature + '</div>';
      p1 += '</div></div></section>';
      }
    } else if (classicDishes.length || burgerDishes.length) {
      if (burgerDishes.length) {
        p1 += '<section class="sec">' + framedBlock(sectionTitle('Burgers') + listDishes(burgerDishes), burgRule) + '</section>';
      }
      if (classicDishes.length) {
        p1 += '<section class="sec">' + framedBlock(sectionTitle('Pub Classics') + listDishes(classicDishes), classRule) + '</section>';
      }
      if (p1opts.rooms) {
        p1 += renderFiller('rooms', bag, promos, { excludeTitles: usedPromoTitles });
      }
      if (p1opts.sandwiches) p1 += sandwichesBlock(bag, { rule: sandRule });
    } else if (p1opts.rooms || p1opts.sandwiches) {
      p1 += '<section class="sec classics-block"><div class="cols cols-classics cols-balanced cols-features">';
      p1 += '<div class="col col-events"><div class="col-body">&nbsp;</div>';
      if (p1opts.rooms) {
        p1 += '<div class="col-feature">' +
          renderFiller('rooms', bag, promos, {
            frame: p1opts.sandwiches ? 'wide' : 'box',
            excludeTitles: usedPromoTitles
          }) +
          '</div>';
      }
      p1 += '</div><div class="col col-food"><div class="col-body">&nbsp;</div>';
      if (p1opts.sandwiches) {
        p1 += '<div class="col-feature">' +
          sandwichesBlock(bag, { rule: sandRule }) +
          '</div>';
      }
      p1 += '</div></div></section>';
    }

    if (layout.pages === 1) {
      if (bag.mains && !mainsPairedInCol && !mainsOnPage1) {
        var mainSolo1 = renderUnpairedSection(bag.mains.name, bag.mains.dishes, mainRule, {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(mainSolo1.usedPromoTitles || []);
        p1 += mainSolo1.html;
      }
      // Column / Best-fit Specials sit beside Sandwiches when fillings are still
      // waiting (not already in the classics columns) so they do not fall off.
      var nestedSidesP1 = false;
      if (canPairSpecialsWithSandwiches(
        bag.specialMains && bag.specialMains.dishes,
        plan,
        !!(p1opts.sandwiches && !showColBlock)
      )) {
        var nest1 = null;
        var nestUnderTip1 = false;
        if (layout.pages === 1 && sidesPrint && !p1opts.sidesOnP1) {
          var nestSide1 = sidesNestSideForSpecialsPair(bag, sandRule, sidesPrint);
          if (nestSide1 === 'right' || nestSide1 === 'left') {
            nest1 = sidesPrint;
            nestUnderTip1 = nestSide1 === 'right';
          }
        }
        var pairSpec1 = specialsSandwichesPair(bag, plan, {
          sandRule: sandRule,
          sideRule: sideRule,
          promos: promos,
          excludeTitles: usedPromoTitles,
          nestSides: nest1,
          nestUnderTip: nestUnderTip1
        });
        usedPromoTitles = usedPromoTitles.concat(pairSpec1.usedTitles || []);
        p1 += pairSpec1.html || '';
        specialsPairedInCol = true;
        p1opts.sandwiches = false;
        nestedSidesP1 = !!nest1;
      }
      if (bag.specialMains && bag.specialMains.dishes && bag.specialMains.dishes.length &&
          !specialsPairedInCol) {
        var soloSpec1 = specialsBesideCourse(bag.specialMains.dishes, plan, 'Special Mains', {
          promos: promos,
          excludeTitles: usedPromoTitles,
          pageLeftover: layout.leftover && layout.leftover.p1,
          skipPromos: omitPanels || p1opts.columnPromos === false,
          omitFeaturePanels: omitPanels
        });
        usedPromoTitles = usedPromoTitles.concat(soloSpec1.usedPromoTitles || []);
        p1 += soloSpec1.html || '';
      }
      // Food-first column pairing (Sides/Desserts when Blocks allow); else feature panels.
      var littleP1 = renderLittleBellsRow(
        bag, littleRule, dessRule, sideRule, sidesPrint,
        {
          promos: promos,
          excludeTitles: usedPromoTitles,
          pageLeftover: layout.leftover && layout.leftover.p1,
          skipPromos: omitPanels || (layout.p1 && layout.p1.columnPromos === false),
          omitFeaturePanels: omitPanels
        }
      );
      usedPromoTitles = usedPromoTitles.concat(littleP1.usedPromoTitles || []);
      p1 += littleP1.html;
      if (bag.desserts && !littleP1.usedDesserts) {
        var dessSolo1 = renderUnpairedSection(bag.desserts.name, bag.desserts.dishes, dessRule, {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(dessSolo1.usedPromoTitles || []);
        p1 += dessSolo1.html;
      }
      if (bag.specialDesserts && bag.specialDesserts.dishes && bag.specialDesserts.dishes.length) {
        var soloDess1 = specialsBesideCourse(bag.specialDesserts.dishes, plan, 'Special Desserts', {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(soloDess1.usedPromoTitles || []);
        p1 += soloDess1.html || '';
      }
      if (sidesPrint && !p1opts.sidesOnP1 && !littleP1.usedSides && !nestedSidesP1) {
        var sideSolo1 = renderUnpairedSection(sidesPrint.name, sidesPrint.dishes, sideRule, {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(sideSolo1.usedPromoTitles || []);
        p1 += sideSolo1.html;
      }
      if (bag.sauces) p1 += '<section class="sec">' + sectionTitle(bag.sauces.name) + listDishes(bag.sauces.dishes, bag.sauces.name || 'Sauces') + '</section>';
      if (p1opts.sandwiches && !showColBlock) {
        p1 += renderFiller('sandwiches', bag, promos, { rule: sandRule });
      }
      if (p1opts.footLogo) p1 += renderFiller('logo', bag);
    }

    p1 += '</div>'; // page-body — grows so allergy stays pinned to the page foot
    p1 += allergy({ lunchClub: !!(bag.hasLunch) });
    p1 += '</div>';

    if (layout.pages < 2 || !p2opts) return p1;

    var p2 = '<div class="page fill-page ' + fill2 + '">';
    // Week / Sunday date only on page 1 — page 2 keeps the quiet Roman only.
    p2 += trackerBar(ver, { hideDate: true });
    p2 += '<div class="page-body page-body-start">';
    if (bag.sundayRoasts && !p1opts.sundayRoasts) {
      var roastOut2 = renderUnpairedSection(bag.sundayRoasts.name, bag.sundayRoasts.dishes, roastRule, {
        promos: promos, excludeTitles: usedPromoTitles
      });
      usedPromoTitles = usedPromoTitles.concat(roastOut2.usedPromoTitles || []);
      p2 += roastOut2.html;
    }
    var p2Force = (plan && plan.forceColumnFill && plan.forceColumnFill.page2) || null;
    var littleFoodPartner = !!(bag.littleBells && bag.littleBells.dishes && bag.littleBells.dishes.length &&
      wantsColumn(littleRule) && (
        (dessRule && wantsColumn(dessRule) && bag.desserts && bag.desserts.dishes && bag.desserts.dishes.length) ||
        (sideRule && wantsColumn(sideRule) && sidesPrint && sidesPrint.dishes && sidesPrint.dishes.length)
      ));
    if (bag.mains && !mainsPairedInCol && p2opts.sandwiches && canSitInColumn(mainRule) &&
        bag.mains.dishes && bag.mains.dishes.length &&
        !(mainsRestDishes && mainsRestDishes.length) &&
        !(p2opts.sidesOnP2 && sidesPrint && sidesPrint.dishes && sidesPrint.dishes.length) &&
        !canPairSpecialsWithSandwiches(
          bag.specialMains && bag.specialMains.dishes, plan, true
        )) {
      // Column Mains sit opposite Sandwiches only when Sides are not also on page 2
      // and Specials are not taking that column (Specials + Sandwiches saves a row).
      // Food map: Sides beside Sandwiches. Best-fit Mains may fill the hole if Sides are elsewhere.
      // Skip this pair when page 1 already took a Mains prefix — remainder must print
      // as "Mains (continued)" full-width so dishes are not duplicated.
      var sandU2 = sandwichesPackCost(bag, sandRule);
      var mainU2 = sectionUnits(bag.mains, false);
      var pair2 = levelOppositeColumns(
        sandwichesBlock(bag, {
          frame: sandRule.frame ? (layout.sandwichTipOnly ? 'wide' : 'box') : undefined,
          rule: sandRule,
          hideTitle: true
        }),
        sandU2,
        framedBlock(listDishes(bag.mains.dishes), mainRule),
        mainU2,
        {
          promos: promos,
          excludeTitles: usedPromoTitles,
          shortOnly: true,
          force: littleFoodPartner ? null : p2Force,
          leftTitle: layout.sandwichTipOnly ? '' : 'Sandwiches',
          rightTitle: bag.mains.name,
          secClass: 'mains-sand-row',
          leftClass: '',
          rightClass: 'col-food'
        }
      );
      usedPromoTitles = usedPromoTitles.concat(pair2.usedTitles || []);
      p2 += pair2.html;
      mainsPairedInCol = true;
      p2opts.sandwiches = false;
    }
    if (bag.mains && !mainsPairedInCol) {
      var mainsForP2 = (mainsRestDishes && mainsRestDishes.length)
        ? mainsRestDishes
        : bag.mains.dishes;
      var mainsP2Title = (mainsRestDishes && mainsRestDishes.length)
        ? ((bag.mains.name || 'Mains') + ' (continued)')
        : bag.mains.name;
      var mainSolo2 = renderUnpairedSection(mainsP2Title, mainsForP2, mainRule, {
        promos: promos, excludeTitles: usedPromoTitles
      });
      usedPromoTitles = usedPromoTitles.concat(mainSolo2.usedPromoTitles || []);
      p2 += mainSolo2.html;
      mainsPairedInCol = true;
    }
    // Column / Best-fit Specials sit opposite Sandwiches instead of a full-bleed
    // box above Sides|Sandwiches — that stack is what pushed fillings off the page.
    var nestedSidesP2 = false;
    if (canPairSpecialsWithSandwiches(
      bag.specialMains && bag.specialMains.dishes,
      plan,
      !!p2opts.sandwiches
    )) {
      var nest2 = null;
      var nestSauces2 = null;
      var nestUnderTip2 = false;
      if (p2opts.sidesOnP2 && sidesPrint && sidesPrint.dishes && sidesPrint.dishes.length) {
        var nestSide2 = layout.p2.sidesUnderTip ? 'right'
          : layout.p2.sidesUnderSpecials ? 'left'
            : sidesNestSideForSpecialsPair(bag, sandRule, sidesPrint);
        if (nestSide2 === 'right' || nestSide2 === 'left') {
          nest2 = sidesPrint;
          nestUnderTip2 = nestSide2 === 'right';
          if (bag.sauces) nestSauces2 = bag.sauces;
        }
      }
      var pairSpec2 = specialsSandwichesPair(bag, plan, {
        sandRule: sandRule,
        sideRule: sideRule,
        promos: promos,
        excludeTitles: usedPromoTitles,
        force: littleFoodPartner ? null : p2Force,
        nestSides: nest2,
        nestUnderTip: nestUnderTip2,
        nestSauces: nestSauces2,
        skipPromos: omitPanels || p2opts.columnPromos === false,
        omitFeaturePanels: omitPanels,
        pageLeftover: layout.leftover && layout.leftover.p2
      });
      usedPromoTitles = usedPromoTitles.concat(pairSpec2.usedTitles || []);
      p2 += pairSpec2.html || '';
      specialsPairedInCol = true;
      p2opts.sandwiches = false;
      if (nest2) {
        nestedSidesP2 = true;
        p2opts.sidesOnP2 = false;
      }
    }
    if (bag.specialMains && bag.specialMains.dishes && bag.specialMains.dishes.length &&
        !specialsPairedInCol) {
      var soloSpec2 = specialsBesideCourse(bag.specialMains.dishes, plan, 'Special Mains', {
        promos: promos,
        excludeTitles: usedPromoTitles,
        pageLeftover: layout.leftover && layout.leftover.p2,
        skipPromos: omitPanels || p2opts.columnPromos === false,
        omitFeaturePanels: omitPanels
      });
      usedPromoTitles = usedPromoTitles.concat(soloSpec2.usedPromoTitles || []);
      p2 += soloSpec2.html || '';
    }
    // Food-first column pairing; feature panels fill any remaining short column.
    var littleP2 = renderLittleBellsRow(
      bag, littleRule, dessRule, sideRule, sidesPrint,
      {
        promos: promos,
        excludeTitles: usedPromoTitles,
        force: littleFoodPartner ? p2Force : null,
        pageLeftover: layout.leftover && layout.leftover.p2,
        skipPromos: omitPanels || p2opts.columnPromos === false,
        omitFeaturePanels: omitPanels
      }
    );
    usedPromoTitles = usedPromoTitles.concat(littleP2.usedPromoTitles || []);
    p2 += littleP2.html;
    if (bag.desserts && !littleP2.usedDesserts) {
      var dessSolo2 = renderUnpairedSection(bag.desserts.name, bag.desserts.dishes, dessRule, {
        promos: promos, excludeTitles: usedPromoTitles
      });
      usedPromoTitles = usedPromoTitles.concat(dessSolo2.usedPromoTitles || []);
      p2 += dessSolo2.html;
    }
    if (bag.specialDesserts && bag.specialDesserts.dishes && bag.specialDesserts.dishes.length) {
      var soloDess2 = specialsBesideCourse(bag.specialDesserts.dishes, plan, 'Special Desserts', {
        promos: promos, excludeTitles: usedPromoTitles
      });
      usedPromoTitles = usedPromoTitles.concat(soloDess2.usedPromoTitles || []);
      p2 += soloDess2.html || '';
    }

    var showBottom = (p2opts.sidesOnP2 && (sidesPrint || bag.sauces) && !littleP2.usedSides && !nestedSidesP2) ||
      p2opts.sandwiches || p2opts.rooms;
    if (showBottom) {
      var sidesCol = sidesPrint && wantsColumn(sideRule);
      var sideList = (p2opts.sidesOnP2 && sidesPrint && !littleP2.usedSides) ? sidesPrint.dishes.slice() : [];
      var sidesSplit = wantsSplit(sideRule) && canBalancedSplit(sideList.length);
      var remainingPromos = filterUnusedPromos(promos, usedPromoTitles);
      // Split (Best-fit AI / planner): one category across two even columns.
      if (sidesSplit && sideList.length && !p2opts.sandwiches) {
        p2 += '<section class="sec sec-split">';
        p2 += '<div class="sec-title soft-left">' + esc(sidesPrint.name) + '</div>';
        p2 += listDishesCols(sideList, (sidesPrint && sidesPrint.name) || 'Sides');
        if (p2opts.sidesOnP2 && bag.sauces) {
          p2 += '<div class="sec-title soft-left">' + esc(bag.sauces.name) + '</div>';
          p2 += listDishes(bag.sauces.dishes, bag.sauces.name || 'Sauces');
        }
        p2 += '</section>';
        if (p2opts.footPromos && canFitFootPromos(layout.leftover && layout.leftover.p2)) {
          var footSplit = footPromoPair(remainingPromos, { excludeTitles: usedPromoTitles });
          usedPromoTitles = usedPromoTitles.concat(footSplit.usedTitles || []);
          if (footSplit.html) p2 += footSplit.html;
          else if (p2opts.rooms) p2 += renderFiller('rooms', bag, remainingPromos);
        }
      } else
      // Sides (and sauces) in the left column; Sandwiches fully in the frilly box on the right.
      // If Sides sit alone (no sandwiches opposite), Best fit may span full-width + foot panels.
      // Blocks “Column” lock must stay half-width — never orphan to full-bleed.
      if ((sidesCol || p2opts.sandwiches || p2opts.rooms) && (sideList.length || p2opts.sandwiches || p2opts.rooms || bag.sauces)) {
        var sideU = 0;
        if (sideList.length) {
          sideU += columnFillUnits({ name: 'Sides', dishes: sideList }, sideRule);
        }
        if (p2opts.sidesOnP2 && bag.sauces) {
          sideU += columnFillUnits(bag.sauces, { frame: false });
        }
        // Level with visual height — not the heavy pack cost used for page CLIP.
        // Framed Sandwiches + hours often run taller than a longer plain Sides list.
        var rightU = p2opts.sandwiches ? sandwichesLevelCost(bag, sandRule) : 0;
        var sidesLockedColP2 = !!(sideList.length && lockedColumnWidth(sideRule));
        if (orphanColumnHole(sideU, rightU) && sideList.length && !p2opts.sandwiches && !sidesLockedColP2) {
          var orphanSidesSplit = sideList.length >= 2 && (
            wantsSplit(sideRule) || isBestFit(sideRule) || !lockedColumnWidth(sideRule)
          );
          p2 += '<section class="sec' + (orphanSidesSplit ? ' sec-split' : '') + '">';
          p2 += '<div class="sec-title soft-left">' + esc(sidesPrint.name) + '</div>';
          p2 += orphanSidesSplit
            ? listDishesCols(sideList, (sidesPrint && sidesPrint.name) || 'Sides')
            : listDishes(sideList, (sidesPrint && sidesPrint.name) || 'Sides');
          if (p2opts.sidesOnP2 && bag.sauces) {
            p2 += '<div class="sec-title soft-left">' + esc(bag.sauces.name) + '</div>';
            p2 += listDishes(bag.sauces.dishes, bag.sauces.name || 'Sauces');
          }
          p2 += '</section>';
          // Packed page 2 (mains + desserts + sides): omit foot panels if jammed.
          if (p2opts.footPromos && canFitFootPromos(layout.leftover && layout.leftover.p2)) {
            var foot2 = footPromoPair(remainingPromos, { excludeTitles: usedPromoTitles });
            usedPromoTitles = usedPromoTitles.concat(foot2.usedTitles || []);
            if (foot2.html) p2 += foot2.html;
            else if (p2opts.rooms) p2 += renderFiller('rooms', bag, remainingPromos);
          }
        } else {
        var leftInner = '';
        if (sideList.length) leftInner += listDishes(sideList, (sidesPrint && sidesPrint.name) || 'Sides');
        if (p2opts.sidesOnP2 && bag.sauces) {
          leftInner += '<div class="sec-title soft-left">' + esc(bag.sauces.name) + '</div>';
          leftInner += listDishes(bag.sauces.dishes, bag.sauces.name || 'Sauces');
        }
        if (!leftInner) leftInner = '&nbsp;';
        var rightInner = p2opts.sandwiches
          ? sandwichesBlock(bag, { rule: sandRule, hideTitle: true })
          : '&nbsp;';
        // Empty partner opposite Sandwiches (or Sides) must get feature panels so
        // both columns start and finish level — never skipPromos on a food hole.
        // Tip-only: no SANDWICHES pair title — compact oval already carries the sell.
        // Empty partner opposite Sides still needs a leftover panel (column body).
        // GENERAL leftover rule: after food at min type, any column gap large enough
        // for a panel is filled (tip|Sides included) — page leftover gates foot
        // chrome, not in-pair leveling. Still food-first: keepContentOnPage may
        // drop the panel only if the sheet overflows.
        var bothColsHaveFood = !!(sideList.length && p2opts.sandwiches);
        var tipOnlyPair = !!(p2opts.sandwiches && layout.sandwichTipOnly);
        var pairHole = Math.abs((sideU || 0) - (rightU || 0));
        var forcePairFill = null;
        if (!omitPanels && tipOnlyPair && bothColsHaveFood && pairHole > 1.2) {
          forcePairFill = {
            shorter: (sideU || 0) < (rightU || 0) ? 'left' : 'right',
            panels: pairHole > 9 ? 2 : 1
          };
        } else if (!omitPanels && !sideList.length && p2opts.sandwiches && p2opts.columnPromos !== false) {
          forcePairFill = { shorter: 'left', panels: rightU > 12 ? 2 : 1 };
        }
        // Always gate on page leftover — empty partner opposite Sides must NOT
        // plant Sip & Paint when spare room is under COL_PROMO_MIN (screenshot clip).
        var p2Pair = levelOppositeColumns(leftInner, sideU, rightInner, rightU, {
          promos: remainingPromos,
          excludeTitles: usedPromoTitles,
          shortOnly: tipOnlyPair || bothColsHaveFood,
          // omitFeaturePanels / columnPromos:false: never plant leftover chrome.
          // Empty-partner fill only when chrome is still allowed.
          skipPromos: omitPanels || (p2opts.columnPromos === false && bothColsHaveFood && !forcePairFill),
          omitFeaturePanels: omitPanels,
          pageLeftover: layout.leftover && layout.leftover.p2,
          force: littleFoodPartner ? null : (p2Force || forcePairFill),
          leftTitle: sideList.length ? ((sidesPrint && sidesPrint.name) || 'Sides') : '',
          rightTitle: (p2opts.sandwiches && !layout.sandwichTipOnly) ? 'Sandwiches' : '',
          secClass: 'sides-sand-row',
          colsClass: 'bottom-cols',
          leftClass: 'col-sides',
          rightClass: 'col-promo',
          leftFrame: 'box',
          rightFrame: 'wide'
        });
        usedPromoTitles = usedPromoTitles.concat(p2Pair.usedTitles || []);
        p2 += p2Pair.html;
        }
      } else if (p2opts.sidesOnP2 && sidesPrint) {
        var sideSolo2 = renderUnpairedSection(sidesPrint.name, sidesPrint.dishes, sideRule, {
          promos: promos, excludeTitles: usedPromoTitles
        });
        usedPromoTitles = usedPromoTitles.concat(sideSolo2.usedPromoTitles || []);
        p2 += sideSolo2.html;
      }
    } else if (p2opts.rooms) {
      p2 += renderFiller('rooms', bag, filterUnusedPromos(promos, usedPromoTitles));
    }

    if (p2opts.footLogo) p2 += renderFiller('logo', bag);
    p2 += '</div>'; // page-body — grows so allergy stays pinned to the page foot
    p2 += allergy({ lunchClub: !!(bag.hasLunch) });
    p2 += '</div>';

    return p1 + p2;
  }

  function buildCard(menu, dishes, plan, ver) {
    function face() {
      var title = menu.name.replace(/ menu$/i, '');
      var offerAbove = '';
      var outsideBelow = '';
      var inner;
      if (menu.id === 'lunch-club') {
        var secs = groupBySection(dishes);
        inner =
          '<div class="days">MON<br>TUES<br>WED<br>THURS</div>' +
          '<div class="lc-title">Bells<br>Lunch Club</div>' +
          scallop('<div class="lc-price">two courses £14.95<br>three courses £17.95</div>') +
          secs.map(function (s) {
            return (
              '<div class="sec-title under">' + esc(s.name) + '</div>' +
              s.dishes.map(function (d) { return dishCentered(d, { hidePrice: true, hideLunch: true }); }).join('')
            );
          }).join('');
      } else if (menu.id === 'little-bells') {
        title = kidsPrintTitle();
        var lbRule = { note: '', sell: '', above: '', below: '' };
        if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
          lbRule = root.EBMenus.sectionLayoutFor('Little Bells', plan && plan.sectionLayout) || lbRule;
        } else if (plan && plan.sectionLayout && plan.sectionLayout['Little Bells']) {
          lbRule = plan.sectionLayout['Little Bells'];
        }
        lbRule = kidsRuleForPrint_(lbRule);
        var lbSlots = (root.EBMenus && root.EBMenus.cardOutsideSlots)
          ? root.EBMenus.cardOutsideSlots(lbRule)
          : { above: lbRule.above || '', aboveKind: lbRule.aboveKind || 'heading',
              below: lbRule.below || '', belowKind: lbRule.belowKind || 'text' };
        // Scrub again after cardOutsideSlots in case EB defaults were re-joined.
        lbSlots = {
          above: kidsRuleForPrint_({ above: lbSlots.above }).above,
          aboveKind: lbSlots.aboveKind || 'heading',
          below: kidsRuleForPrint_({ below: lbSlots.below }).below,
          belowKind: lbSlots.belowKind || 'text'
        };
        offerAbove = cardBlurbHtml(lbSlots.above, lbSlots.aboveKind, 'above');
        outsideBelow = cardBlurbHtml(lbSlots.below, lbSlots.belowKind, 'below');
        inner = scallop(dishes.map(function (d) { return dishCentered(d, { hidePrice: true, hideLunch: true }); }).join(''));
      } else if (menu.id === 'sandwiches') {
        var sandRule = {};
        if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
          sandRule = root.EBMenus.sectionLayoutFor('Sandwiches', plan && plan.sectionLayout) || {};
        }
        var sandSlots = (root.EBMenus && root.EBMenus.cardOutsideSlots)
          ? root.EBMenus.cardOutsideSlots(sandRule)
          : { above: sandRule.above || '', aboveKind: sandRule.aboveKind || 'paragraph',
              below: '', belowKind: sandRule.belowKind || 'paragraph' };
        offerAbove = cardBlurbHtml(sandSlots.above, sandSlots.aboveKind, 'above');
        inner = cardSandwichesInner(dishes, plan);
        outsideBelow = cardBlurbHtml(sandSlots.below || cardSandwichesSpiel(plan), sandSlots.belowKind, 'below') ||
          cardOutsideHtml(cardSandwichesSpiel(plan));
      } else if (menu.id === 'specials') {
        // Board note from Blocks → Specials section “Extra info” (default in layout; editable)
        var specialsNote = '';
        if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
          specialsNote = String(root.EBMenus.sectionLayoutFor('Special Mains', plan && plan.sectionLayout).note || '').trim();
          if (!specialsNote) {
            specialsNote = String(root.EBMenus.sectionLayoutFor('Special Starters', plan && plan.sectionLayout).note || '').trim();
          }
        } else if (plan && plan.sectionLayout) {
          specialsNote = String((plan.sectionLayout['Special Mains'] || {}).note ||
            (plan.sectionLayout['Special Starters'] || {}).note || '').trim();
        }
        var byCourse = { starters: [], mains: [], desserts: [] };
        (dishes || []).forEach(function (d) {
          var sec = String(d.section || '');
          if (isSpecialDesserts(sec) || /dessert/i.test(sec)) byCourse.desserts.push(d);
          else if (isSpecialStarters(sec) || /starter/i.test(sec)) byCourse.starters.push(d);
          else byCourse.mains.push(d);
        });
        var courses = [
          { label: 'Starters', list: byCourse.starters },
          { label: 'Mains', list: byCourse.mains },
          { label: 'Desserts', list: byCourse.desserts }
        ].filter(function (c) { return c.list.length; });
        var showCourseHeads = courses.length > 1;
        inner = scallop(
          (specialsNote ? '<div class="sec-note" style="text-align:center">' + esc(specialsNote).replace(/\n/g, '<br>') + '</div>' : '') +
          courses.map(function (c) {
            return (showCourseHeads ? '<div class="specials-course">' + esc(c.label) + '</div>' : '') +
              c.list.map(function (d) { return dishCentered(d); }).join('');
          }).join('')
        );
      } else {
        // desserts etc — optional above/below boxes with a type size
        var dessertRule = {};
        if (root.EBMenus && root.EBMenus.sectionLayoutFor) {
          dessertRule = root.EBMenus.sectionLayoutFor(
            (dishes[0] && dishes[0].section) || 'Desserts',
            plan && plan.sectionLayout
          ) || {};
        }
        var dessertSlots = (root.EBMenus && root.EBMenus.cardOutsideSlots)
          ? root.EBMenus.cardOutsideSlots(dessertRule)
          : { above: dessertRule.above || '', aboveKind: 'paragraph',
              below: dessertRule.below || '', belowKind: 'paragraph' };
        offerAbove = cardBlurbHtml(dessertSlots.above, dessertSlots.aboveKind, 'above');
        outsideBelow = cardBlurbHtml(dessertSlots.below, dessertSlots.belowKind, 'below');
        inner = scallop(dishes.map(function (d) { return dishCentered(d); }).join(''));
      }
      var faceCls = 'card-face fill-page fill-airy' +
        (menu.id === 'specials' ? ' specials-face' : '') +
        (menu.id === 'little-bells' ? ' kids-face' : '') +
        (menu.id === 'sandwiches' ? ' sandwiches-face' : '');
      return (
        '<article class="' + faceCls + '">' +
          '<div class="card-top">' +
            trackerBar(ver) +
            venueLogoImg('logo') +
            (menu.id === 'lunch-club' ? '' : '<h1>' + esc(title) + '</h1>') +
          '</div>' +
          offerAbove +
          '<div class="card-mid">' + inner + '</div>' +
          outsideBelow +
          allergy() +
        '</article>'
      );
    }
    return '<div class="sheet landscape"><div class="sheet-inner">' + face() + face() + '</div></div>';
  }

  function css(opts) {
    opts = opts || {};
    var landscape = !!opts.landscape;
    var guillotine = !!opts.guillotine;
    var wm = isWindmillPrint();
    // Eight Bells Canva PDFs: Roboto dishes, Trajan-like Cinzel titles, Crimson Text allergy.
    // Windmill smart country-pub: Crimson Text SemiBold dishes/tags, Roboto Light
    // section titles / prices / descriptions; dietary green #538135.
    // Fonts are loaded via <link> in build() — @import often fails before print.
    var serifStack = wm
      ? '"Crimson Text",Georgia,"Times New Roman",serif'
      : '"Cinzel",Georgia,"Times New Roman",serif';
    var sansStack = '"Roboto",Helvetica,Arial,sans-serif';
    var allergyStack = '"Crimson Text",Georgia,"Times New Roman",serif';
    // Tags/footer green matches the Word sample (#538135) for both pubs.
    var accent = GREEN;
    var toolbarBg = wm ? '#24362c' : '#1c1610';
    var toolbarFg = wm ? '#f6f0e6' : '#f4eae3';
    var toolbarBtnBg = wm ? '#f6f0e6' : '#f4eae3';
    var typeRoot = wm
      ? '--dish-gap:13px;--sec-gap:15px;--name:12.5pt;--desc:10pt;--title:18pt;--promo:11.5pt;' +
        '--name-min:11.5pt;--name-max:13pt;--desc-min:9.5pt;--desc-max:10.5pt;--title-min:15pt;--title-max:18pt;' +
        '--dish-gap-min:8px;--dish-gap-max:16px'
      : '--dish-gap:15px;--sec-gap:16px;--name:11.5pt;--desc:10pt;--title:22pt;--promo:11.5pt;' +
        '--name-min:11pt;--name-max:11.5pt;--desc-min:10pt;--desc-max:10pt;--title-min:16pt;--title-max:22pt;' +
        '--dish-gap-min:9px;--dish-gap-max:18px';
    return (
      ':root{--ink:' + INK + ';--green:' + accent + ';--serif:' + serifStack + ';--sans:' + sansStack + ';--allergy:' + allergyStack + ';' +
        typeRoot + '}' +
      'body.make-fit{--dish-gap-min:5px}' +
      '*{box-sizing:border-box} html,body{margin:0;max-width:100%;overflow-x:hidden} body{background:' + (wm ? '#cfc8bb' : '#d9d3c8') + ';color:var(--ink);font-family:var(--sans)}' +
      '.toolbar{position:sticky;top:0;z-index:50;background:' + toolbarBg + ';color:' + toolbarFg + ';padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;width:100%;max-width:100vw;box-sizing:border-box}' +
      '.toolbar button,.toolbar label.paper-opt{font:600 13px var(--sans);padding:8px 14px;border:0;border-radius:999px;cursor:pointer;background:' + toolbarBtnBg + ';color:#1c1610}' +
      '.toolbar label.paper-opt{display:inline-flex;align-items:center;gap:6px;background:#3a342c;color:' + toolbarFg + '}' +
      '.toolbar label.paper-opt input{margin:0}' +
      '.toolbar .hint{font-size:12.5px;opacity:.9;max-width:640px}' +
      '.page,.sheet,.cut-sheet{background:#fff;margin:14px auto;box-shadow:0 10px 28px rgba(0,0,0,.14)}' +
      '.page{width:210mm;height:297mm;padding:11mm 10mm 9mm;position:relative;display:flex;flex-direction:column;overflow:hidden}' +
      '.page-body{flex:1 1 auto;display:flex;flex-direction:column;justify-content:flex-start;min-height:0;overflow:hidden}' +
      '.page-body.spread-even{justify-content:space-evenly}' +
      /* Leftover space sits BETWEEN sections — never stretch a column pair so a
         leftover panel drops to the page foot with a hole beside Sides. */
      '.page-body-start{padding-top:0}' +
      '.page-spacer{flex:1 1 auto;min-height:0}' +
      '.page-body > .sec,.page-body > .top-band,.page-body > .cols,.page-body > .classics-block,.page-body > .foot-logo{flex:0 0 auto}' +
      /* When spreading, let the main column / bottom band grow so type stays large
         but the block reaches the foot — no blank bottom third. */
      '.page-body.spread-even > .sec,.page-body.spread-even > .classics-block,.page-body.spread-even > .cols.bottom-cols{flex:0 0 auto}' +
      '.page-body.spread-even > .classics-block,.page-body.spread-even > .cols.bottom-cols,.page-body.spread-even > .foot-logo{display:flex;flex-direction:column}' +
      '.page-body.spread-even > .classics-block > .cols,.page-body.spread-even > .cols.bottom-cols{flex:0 0 auto;align-items:stretch}' +
      '.page-body.spread-even > .foot-logo{flex:0 0 auto;margin-top:auto}' +
      '.scallop,.sec,.cols,.foot-logo,.col-promo,.col-events,.col-food{page-break-inside:avoid}' +
      '.sheet.landscape{width:297mm;height:210mm;overflow:hidden}' +
      '.sheet-inner{display:grid;grid-template-columns:1fr 1fr;height:100%}' +
      '.card-face{padding:7mm 7mm 6mm;border-right:1px dashed #cfc7bb;position:relative;display:flex;flex-direction:column;height:210mm;box-sizing:border-box;overflow:hidden}' +
      '.card-face:last-child{border-right:0}' +
      '.card-top{flex:0 0 auto}' +
      /* Grow the frilly box to fill the A5 face; spread dishes inside with large type */
      '.card-mid{flex:1 1 auto;display:flex;flex-direction:column;justify-content:stretch;min-height:0;gap:8px}' +
      '.card-face .allergy{flex:0 0 auto;margin-top:4px}' +
      '.card-face.fill-airy{--dish-gap:20px;--sec-gap:20px;--name:14pt;--desc:11.5pt;--title:22pt}' +
      '.card-face.kids-face.fill-airy,.card-face.kids-face.fill-roomy{--dish-gap:12px;--name:12pt;--desc:10pt;--title:20pt}' +
      '.card-face.sandwiches-face.fill-airy{--dish-gap:12px;--name:12.5pt;--desc:10.5pt;--title:20pt}' +
      '.card-face.fill-roomy{--dish-gap:16px;--sec-gap:16px;--name:13pt;--desc:11pt;--title:20pt}' +
      '.card-face.fill-normal{--dish-gap:12px;--sec-gap:13px;--name:12pt;--desc:10.5pt;--title:18pt}' +
      '.card-face.fill-tight{--dish-gap:9px;--sec-gap:10px;--name:11pt;--desc:9.75pt;--title:16pt}' +
      '.card-face.fill-compact,.card-face.fill-dense{--dish-gap:8px;--sec-gap:8px;--name:11pt;--desc:10pt;--title:16pt}' +
      '.card-face .dish-c{margin:0;padding:2px 0;text-align:center}' +
      '.card-face .dish-c .desc,.card-face .card-spiel{text-align:center;max-width:34em;margin-left:auto;margin-right:auto}' +
      '.card-face .scallop{margin:0;flex:1 1 auto;display:flex;flex-direction:column;min-height:0;width:100%}' +
      '.card-face .scallop-pad{flex:1 1 auto;display:flex;flex-direction:column;justify-content:space-evenly;min-height:0}' +
      '.card-face.fill-tight .scallop-pad,.card-face.fill-compact .scallop-pad,.card-face.fill-dense .scallop-pad{justify-content:flex-start}' +
      '.card-face .lb-foot{flex:0 0 auto;text-align:center}' +
      '.card-face .lb-price{text-align:center;margin:6px 0 10px}' +
      '.card-offer{flex:0 0 auto;text-align:center;margin:0 0 8px;font-family:var(--serif);color:var(--ink);line-height:1.3;text-transform:none}' +
      '.card-offer .lb-price-line{font-family:var(--serif);font-weight:700;font-size:16pt;letter-spacing:.04em;margin:0 0 4px;text-transform:none}' +
      '.card-offer .lb-offer-sub{font-family:var(--sans);font-weight:600;font-size:11pt;line-height:1.35;text-transform:none}' +
      '.card-outside{flex:0 0 auto;text-align:center;margin:8px 4px 0;font-family:var(--sans);font-weight:600;font-size:10.5pt;line-height:1.4;color:#1c1610;text-transform:none}' +
      '.card-blurb{flex:0 0 auto;text-align:center;text-transform:none;letter-spacing:normal;color:var(--ink)}' +
      '.card-blurb-above{margin:0 4px 8px}' +
      '.card-blurb-below{margin:8px 4px 0}' +
      '.card-blurb-title{font-family:var(--serif);font-weight:700;font-size:16pt;line-height:1.25}' +
      '.card-blurb-heading{font-family:var(--serif);font-weight:600;font-size:13pt;line-height:1.35}' +
      '.card-blurb-subhead{font-family:var(--serif);font-weight:600;font-size:12pt;line-height:1.35}' +
      '.card-blurb-paragraph{font-family:var(--sans);font-weight:500;font-size:11pt;line-height:1.4}' +
      '.card-blurb-text{font-family:var(--sans);font-weight:400;font-size:10pt;line-height:1.4;color:#3a342c}' +
      '.card-blurb .lb-price-line{font-family:var(--serif);font-weight:700;letter-spacing:.03em;margin:0 0 4px;text-transform:none}' +
      '.card-blurb-title .lb-price-line{font-size:18pt}' +
      '.card-blurb-heading .lb-price-line{font-size:15pt}' +
      '.card-blurb .lb-offer-sub{font-family:var(--sans);font-weight:600;font-size:11pt;line-height:1.35;text-transform:none}' +
      '.card-face .card-spiel{margin-top:8px}' +
      '.card-face .logo{width:86px;margin:0 auto 8px}' +
      '.card-face h1{margin:2px 0 10px;font-size:min(var(--title),22pt)}' +
      /* Specials card: compact titles so dishes dominate the board */
      '.card-face.specials-face h1{font-size:14pt;letter-spacing:.14em;margin:2px 0 6px}' +
      '.specials-course{font-family:var(--serif);font-weight:700;font-size:10.5pt;letter-spacing:.1em;text-transform:uppercase;text-align:center;text-decoration:underline;text-underline-offset:2px;margin:8px 0 4px;line-height:1.2}' +
      '.specials-course:first-of-type{margin-top:4px}' +
      '.specials-course-left{text-align:left;text-decoration:none;font-size:10pt;letter-spacing:.08em;margin:6px 0 3px}' +
      /* Main/Sunday: Full-width Specials sit under the course. Column lock
         uses column-solo instead (never stretch to 100%). */
      '.specials-beside{width:100%;max-width:100%;align-self:stretch;box-sizing:border-box;margin:0 0 10px}' +
      '.specials-beside > .scallop,.specials-beside .scallop{' +
        'width:100%!important;max-width:100%;box-sizing:border-box;display:block}' +
      // Title left like the parent sheet; pad matches unframed dish gutters so prices share a line
      '.specials-beside .specials-beside-title,.specials-beside .sec-title.specials-beside-title{' +
        'font-size:min(var(--title),18pt)!important;letter-spacing:.1em;margin:0 0 4px;text-align:left!important;line-height:1.2}' +
      '.specials-beside .sec-note{text-align:left!important;margin:0 0 6px;font-size:9.5pt}' +
      '.specials-beside .scallop-pad{padding-left:2px;padding-right:2px}' +
      '.tracker{display:flex;justify-content:space-between;align-items:baseline;font-size:7.5pt;letter-spacing:.02em;text-transform:none;color:#8a8278;margin:0 0 6px;font-weight:400;flex:0 0 auto}' +
      '.tracker .week{text-transform:none;letter-spacing:.02em}' +
      '.tracker .roman{font-family:var(--sans)!important;font-size:4pt!important;font-weight:400!important;letter-spacing:.02em;color:#c4bcb2!important;text-transform:none;opacity:.7;line-height:1}' +
      '.tracker-roman-only{justify-content:flex-end;margin-bottom:0}' +
      '.sec-plain{margin:0 0 10px}' +
      '.scallop .sec-title,.sec-plain .sec-title{text-align:left}' +
      '.top-band{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:10px;align-items:start;margin:0 0 10px;overflow:hidden}' +
      '.top-band-logo{grid-template-columns:1fr 190px;min-height:0}' +
      '.top-left{min-width:0;overflow:hidden;align-self:start}' +
      '.top-left .sec-title{text-align:left;margin-bottom:calc(var(--sec-gap) - 2px)}' +
      '.top-left .scallop{margin:0 0 6px;max-width:100%;height:auto;align-self:start}' +
      '.top-left .sec-plain{margin:0}' +
      '.top-left .dish{margin-bottom:calc(max(var(--dish-gap-min),var(--dish-gap)) + 2px)}' +
      '.top-right{display:flex;align-items:flex-start;justify-content:flex-end;padding-top:0}' +
      '.logo-tr{width:180px!important;height:auto;display:block;margin-left:auto;max-width:100%}' +
      /* Official vertical Windmill mark — sharp black, same slot as EB, no frame. */
      '.logo-tr.logo-tr-wm{width:180px!important;max-width:100%;opacity:1;' +
        'image-rendering:-webkit-optimize-contrast;image-rendering:crisp-edges}' +
      '.logo{display:block;width:54px;margin:0 auto 4px}' +
      '.foot-logo{text-align:center;margin:10px 0 4px}' +
      '.foot-logo img{width:96px;height:auto}' +
      (wm ? '.foot-logo img{width:110px;opacity:1}' : '') +
      '.cols-balanced .col-logo .logo-tr.logo-tr-wm{width:160px!important}' +
      'h1{font-family:var(--serif);font-weight:700;font-size:17px;letter-spacing:.06em;text-align:center;text-transform:uppercase;margin:2px 0 8px}' +
      '.sec{margin:0 0 var(--sec-gap)}' +
      /* Titles clearly larger than dishes; gap tracks density ladder so fit can shrink */
      '.sec-title{font-family:var(--serif)!important;font-weight:700;font-size:min(var(--title),var(--title-max))!important;letter-spacing:.12em;text-transform:uppercase;margin:0 0 var(--sec-gap);text-align:center;line-height:1.15}' +
      '.sec-title.soft-left{text-align:left;letter-spacing:.12em;margin:0 0 var(--sec-gap)}' +
      '.sec-title-spacer{visibility:hidden;margin:0 0 var(--sec-gap)}' +
      '.scallop .sec-title{text-align:left;font-size:min(calc(var(--title) - 1pt),var(--title-max));letter-spacing:.11em;margin-bottom:calc(var(--sec-gap) - 2px)}' +
      '.sec-title.soft{font-size:min(calc(var(--title) - 2pt),var(--title-max));letter-spacing:.1em}' +
      '.sec-title.under{text-align:center;text-decoration:underline;text-underline-offset:3px;margin-top:var(--sec-gap)}' +
      '.classics-block{margin-top:4px}' +
      /* Classic Canva hand-drawn scallop frames (pre-flow212 / flow215).
         White fill + border-image waves. Tip oval uses frame-platter.png. */
      '.scallop{margin:0 0 8px;background:#fff;position:relative;height:fit-content;' +
        'border-style:solid;border-color:transparent;border-width:12px;' +
        'border-image-slice:48 fill;border-image-repeat:stretch;border-image-width:12px;' +
        'overflow:hidden;max-width:100%;' +
        '-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      // Original Canva frames: box = tight scallop, wide = looser wave. Single line only.
      '.scallop-wide{border-image-source:url("' + asset('frame-wide.png') + '");border-width:12px;border-image-width:12px;border-image-slice:42 fill}' +
      '.scallop-box{border-image-source:url("' + asset('frame-box.png') + '");border-width:12px;border-image-width:12px;border-image-slice:48 fill}' +
      // Adjacent food scallops: matching frames pick the other wave on the neighbour.
      '.cols-balanced > .col:has(> .col-body > .scallop-box) + .col > .col-body > .scallop-box{' +
        'border-image-source:url("' + asset('frame-wide.png') + '");border-image-slice:42 fill}' +
      '.cols-balanced > .col:has(> .col-body > .scallop-wide:not(.scallop-platter)) + .col > .col-body > .scallop-wide:not(.scallop-platter){' +
        'border-image-source:url("' + asset('frame-box.png') + '");border-image-slice:48 fill}' +
      // Bottom pad clears dashed/scallop border so below-box notes (Little Bells
      // Sunday roast line) never crop against their own frame.
      '.scallop-pad{padding:6px 12px 12px;overflow:hidden;min-width:0}' +
      // Food frames stay content-sized — never stretch to fill the tall neighbour.
      '.cols-balanced .col-body > .scallop{height:fit-content;align-self:stretch;flex:0 0 auto}' +
      '.sec-split .share-cols{margin-top:2px}' +
      '.scallop-box .scallop-pad{padding:6px 12px 12px}' +
      // After .scallop-box pad — :has must win so below notes clear the wave.
      '.scallop-pad:has(.sheet-blurb-below),.scallop-pad:has(.sec-note-after),' +
        '.scallop-box .scallop-pad:has(.sheet-blurb-below),' +
        '.scallop-wide .scallop-pad:has(.sheet-blurb-below){padding-bottom:18px}' +
      '.dish{margin:0 0 max(var(--dish-gap-min),var(--dish-gap));min-width:0;max-width:100%}' +
      /* Tight lists: Sides / Sauces / Little Bells — compact stack, not 13px mains breathe. */
      '.dish-list-tight{--dish-gap:1px;--dish-gap-min:0px}' +
      '.dish-list-tight .dish,.dish-list-tight .dish-c{margin:0 0 1px}' +
      '.dish-list-tight .dish:last-child,.dish-list-tight .dish-c:last-child{margin-bottom:0}' +
      /* Leaders only between name and price on one row — never under the description */
      /* align-items:center + 1em mark keeps every dish-line the same height (no lunch-gap stretch) */
      '.dish-line{display:flex;flex-wrap:nowrap;align-items:center;min-width:0;max-width:100%;gap:0;line-height:1.28}' +
      '.dish-name{font-family:var(--sans);font-weight:700;font-size:clamp(var(--name-min),var(--name),var(--name-max));line-height:1.28;min-width:0;flex:0 1 auto;overflow-wrap:anywhere}' +
      '.dish-leader{display:block;flex:1 1 auto;border-bottom:1px dotted #b0a89c;margin:0 6px;min-width:10px;height:0;align-self:center;transform:translateY(0.35em)}' +
      '.dish-line .lc{width:1em;height:1em;margin:0 0.2em 0 0.08em;flex:0 0 auto;align-self:center;font-size:var(--name);object-fit:contain;display:block}' +
      '.price{font-family:var(--sans);font-weight:500;font-size:clamp(var(--name-min),var(--name),var(--name-max));line-height:1.28;white-space:nowrap;flex:0 0 auto;padding-left:0}' +
      /* Descriptions: Roboto Light so dish names dominate (classical Word menu). */
      '.desc{font-family:var(--sans);font-weight:300;font-size:clamp(var(--desc-min),var(--desc),var(--desc-max));color:#5a534a;margin-top:2px;line-height:1.35;max-width:100%;overflow-wrap:anywhere}' +
      '.dish .desc,.promo .desc,.sandwich-promo .desc{font-weight:300;color:#5a534a}' +
      '.tags{color:var(--green);font-style:italic;font-weight:400;font-size:clamp(var(--desc-min),var(--desc),var(--desc-max))}' +
      '.dish-c{text-align:center;margin:0 0 max(var(--dish-gap-min),var(--dish-gap))}' +
      '.dish-c .dish-name{font-family:var(--serif);font-size:clamp(var(--name-min),var(--name),var(--name-max));letter-spacing:.02em}' +
      '.dish-c .desc,.dish-c .tags{text-align:center}' +
      '.dish-c .dish-line{display:block}' +
      '.dish-c .dish-leader{display:none}' +
      '.lc{width:1em;height:1em;font-size:var(--name);vertical-align:-0.15em;margin-left:0;margin-right:0;display:inline-block;object-fit:contain;flex:0 0 auto}' +
      '.allergy-lc{display:inline-flex;align-items:center;justify-content:center;gap:6px;margin-top:4px;font-style:italic;max-width:92%;margin-left:auto;margin-right:auto}' +
      '.allergy-lc .lc{width:1.15em;height:1.15em;font-size:11pt;margin:0;vertical-align:middle;flex:0 0 auto}' +
      '.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:8px 0 10px;align-items:start}' +
      '.cols-classics{grid-template-columns:1fr 1fr}' +
      /* Columns start level and stretch to the same foot. Feature panels stay
         CONTENT-SIZED (little promotions) — never grow into a tall empty frame.
         Food (Sides / sandwich sell) balances the short column instead. */
      '.cols-balanced{align-items:stretch}' +
      '.preview-clip{width:100%;overflow:hidden}' +
      '.cols-balanced .col{min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column}' +
      '.cols-balanced .col-events,.cols-balanced .col-food{min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column}' +
      '.cols-balanced .col-body{flex:0 0 auto;min-width:0}' +
      '.cols-balanced .col-logo{flex:0 0 auto;display:flex;justify-content:flex-end;margin:0 0 8px}' +
      '.cols-balanced .col-logo .logo-tr{width:160px!important;margin:0}' +
      '.cols-with-logo{align-items:stretch;margin-top:0}' +
      '.cols-balanced .col-feature,.cols-balanced .col-fill{margin-top:auto;padding-top:18px;flex:0 0 auto;min-width:0;width:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:10px}' +
      '.cols-balanced .col-feature > .scallop,.cols-balanced .col-fill > .scallop{width:100%;flex:0 0 auto}' +
      '.cols-balanced .col-feature > .scallop .scallop-pad,.cols-balanced .col-fill > .scallop .scallop-pad{flex:0 0 auto}' +
      '.sec-note{font-family:var(--sans);font-size:clamp(var(--desc-min),var(--desc),var(--desc-max));color:#3a342c;line-height:1.35;margin:0 0 8px;font-weight:400;text-transform:none;letter-spacing:normal}' +
      '.sec-note-after{margin-top:8px}' +
      '.sec-stack{margin:0}' +
      '.scallop .sec-note{margin-top:0}' +
      '.scallop-pad .sheet-blurb{text-align:left}' +
      '.scallop-pad > .sheet-blurb-above{margin-top:0}' +
      '.scallop-pad > .sheet-blurb-below{margin-bottom:0}' +
      // Drop-ins on Main/Sunday follow the sheet: left like dishes, not card-centred.
      '.sheet-blurb{text-align:left;text-transform:none;letter-spacing:normal;color:var(--ink);max-width:none;margin-left:0;margin-right:0}' +
      '.sheet-blurb-above{margin:0 0 8px}' +
      '.sheet-blurb-below{margin:8px 0 0}' +
      '.sheet-blurb-title{font-family:var(--serif);font-weight:700;font-size:clamp(16pt,var(--title),22pt);line-height:1.2}' +
      '.sheet-blurb-heading{font-family:var(--serif);font-weight:600;font-size:clamp(13.5pt,calc(var(--name) + 4pt),17pt);line-height:1.3}' +
      '.sheet-blurb-subhead{font-family:var(--serif);font-weight:600;font-size:clamp(12pt,calc(var(--name) + 1.5pt),13.5pt);line-height:1.35}' +
      '.sheet-blurb-paragraph{font-family:var(--sans);font-weight:500;font-size:clamp(11pt,var(--name),12pt);line-height:1.4}' +
      '.sheet-blurb-text{font-family:var(--sans);font-weight:400;font-size:clamp(9.5pt,var(--desc),10.5pt);line-height:1.4;color:#3a342c}' +
      '.sheet-blurb .lb-price-line{font-family:var(--serif);font-weight:700;letter-spacing:.03em;margin:0 0 3px;text-transform:none}' +
      '.sheet-offer .lb-price-line{font-size:clamp(16pt,calc(var(--name) + 7pt),22pt);font-weight:700;letter-spacing:.04em}' +
      '.sheet-offer .lb-offer-sub{font-family:var(--sans);font-weight:600;font-size:clamp(10.5pt,calc(var(--desc) + 1pt),12pt);line-height:1.35;text-transform:none}' +
      '.sheet-blurb .lb-offer-sub{font-family:var(--sans);font-weight:500;font-size:clamp(var(--desc-min),var(--desc),var(--desc-max));line-height:1.35;text-transform:none}' +
      '.share-cols{margin:0 0 4px;gap:22px}' +
      '.share-cols .col{min-width:0}' +
      '.col-dishes,.col-promo,.col-sides,.col-sides-b,.col-events,.col-food{min-width:0;max-width:100%;overflow:hidden}' +
      '.col-events > :first-child,.col-food > :first-child{margin-top:0}' +
      '.col-events .sec-title,.col-food .sec-title,.col-dishes .sec-title,.col-promo .sec-title{text-align:left;margin-top:10px}' +
      '.col-events .sec-title:first-child,.col-food .sec-title:first-child,.col-dishes .sec-title:first-child,.col-promo .sec-title:first-child{margin-top:0}' +
      '.col-events .scallop,.col-food .scallop,.col-promo .scallop{max-width:100%;width:100%;margin-top:0}' +
      '.col-events .scallop + .scallop,.col-food .scallop + .scallop{margin-top:10px}' +
      '.col-events .promo p,.col-promo .promo p,.col-promo .promo .desc{font-size:10.5pt;line-height:1.4;margin:0 0 6px;font-weight:400}' +
      '.promo-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 4px}' +
      '.promo-head.pair-head{margin:0 0 6px}' +
      '.promo-head.pair-head .sec-title{margin:0}' +
      '.promo-head.pair-head-spacer .sec-title{visibility:hidden}' +
      '.promo-head.pair-head-inset{padding-top:18px}' +
      // Frilly titles live in the scallop; unframed pair-heads inset to that baseline.
      '.cols-pair-titles{align-items:stretch}' +
      '.cols-pair-titles > .col > .pair-head{flex:0 0 auto;margin:0 0 var(--sec-gap)}' +
      '.cols-pair-titles > .col > .pair-head .sec-title{margin:0;text-align:left;letter-spacing:.12em}' +
      '.cols-pair-titles .col-body > .scallop,.cols-pair-titles .col-body > .sec-plain,' +
        '.cols-pair-titles .col-body > .sec-stack{margin-top:0}' +
      '.cols-pair-titles .scallop-pad > .sec-title:first-child{text-align:left;margin-top:0}' +
      '.col-little .sec-title,.col-desserts .sec-title,.col-sides .sec-title{text-align:left;margin-top:0}' +
      '.sandwich-aligned{margin:0}' +
      '.cols-pair-titles .sandwich-aligned{margin:0}' +
      '.sandwich-aligned .scallop{margin-top:0}' +
      '.bottom-cols{margin-top:16px;margin-bottom:4px;align-items:stretch}' +
      '.bottom-cols.cols-balanced .col-sides,.bottom-cols.cols-balanced .col-promo{display:flex;flex-direction:column;min-height:0}' +
      '.bottom-cols.cols-balanced .col-body{flex:0 0 auto}' +
      '.bottom-cols .col-promo > .col-feature{margin-top:0;padding-top:0}' +
      '.bottom-cols-balanced{grid-template-columns:1fr 1fr;gap:20px}' +
      /* Full-width food + two feature panels underneath (no orphan column hole) */
      '.foot-promos{margin:10px 0 6px;align-items:stretch}' +
      '.foot-promos-one{margin:10px 0 6px}' +
      '.foot-promos .col{min-width:0}' +
      '.foot-promos .scallop{width:100%}' +
      '.bottom-cols .sec-title{text-align:left}' +
      '.allergy{font-family:var(--allergy);color:var(--green);font-style:italic;font-size:9.5pt;text-align:center;line-height:1.35;margin-top:3mm;padding-top:2mm;flex:0 0 auto;flex-shrink:0}' +
      /* Windmill smart country-pub type — Crimson display + Roboto Light body.
         Matches Eight Bells polish (letter-spaced heads, muted desc, fine leaders)
         while keeping Windmill identity (#538135 tags, Crimson/Roboto). */
      (wm
        ? '.sec-title,.sec-title.soft,.sec-title.soft-left,.sec-title.under,.scallop .sec-title,' +
          '.top-left .sec-title,.col-events .sec-title,.col-food .sec-title,.col-dishes .sec-title,' +
          '.col-promo .sec-title,.bottom-cols .sec-title,.specials-beside .sec-title.specials-beside-title{' +
            'font-family:var(--serif)!important;font-weight:600!important;' +
            'font-size:min(18pt,var(--title-max))!important;letter-spacing:.14em;' +
            'text-transform:uppercase;text-decoration:none;' +
            'border-bottom:1px solid rgba(36,54,44,.45);padding-bottom:4px;' +
            'color:#1c1610;text-align:center!important;line-height:1.2;margin-bottom:calc(var(--sec-gap) + 2px)}' +
          '.scallop .sec-title,.col-events .sec-title,.col-food .sec-title,.col-dishes .sec-title,' +
          '.col-promo .sec-title,.bottom-cols .sec-title{text-align:left!important;' +
            'border-bottom-color:rgba(36,54,44,.35);font-size:min(15pt,var(--title-max))!important;' +
            'letter-spacing:.12em}' +
          '.dish-name,.dish-c .dish-name{font-family:var(--serif)!important;font-weight:600!important;' +
            'font-size:clamp(11.5pt,var(--name),13pt)!important;color:#1c1610;letter-spacing:.01em}' +
          '.price{font-family:var(--sans)!important;font-weight:300!important;' +
            'font-size:clamp(10.5pt,var(--name),12pt)!important;color:#1c1610}' +
          '.dish-leader{border-bottom:1px dotted #c4bcb2;margin:0 8px;transform:translateY(0.4em)}' +
          '.desc,.dish .desc,.promo .desc,.sandwich-promo .desc{font-family:var(--sans)!important;' +
            'font-weight:300!important;font-size:clamp(9.5pt,var(--desc),10.5pt)!important;' +
            'color:#5a534a!important;line-height:1.4}' +
          '.tags{font-family:var(--serif)!important;font-weight:600!important;font-style:italic;' +
            'font-size:10.5pt!important;color:#538135}' +
          '.allergy,.allergy-lc{font-family:var(--allergy)!important;font-weight:600!important;' +
            'font-style:italic;color:#538135!important;font-size:10pt}' +
          '.sec-note{font-family:var(--sans);font-weight:300;color:#5a534a}' +
          '.dish{margin-bottom:calc(max(var(--dish-gap-min),var(--dish-gap)) + 3px)}' +
          /* Feature panels: charcoal/forest tasteful frames like EB scallops. */
          '.scallop-box,.scallop-wide{box-shadow:0 1px 0 rgba(36,54,44,.08)}' +
          '.col-events .scallop,.col-promo .scallop,.col-feature .scallop,' +
          '.foot-promos .scallop,.sandwich-aligned .scallop{' +
            'filter:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
          '.promo .sec-title,.col-events .sec-title,.col-promo .sec-title{' +
            'color:#24362c!important;border-bottom-color:rgba(83,129,53,.35)}' +
          '.sandwich-promo .desc,.promo .desc{color:#5a534a!important}' +
          '.dish-line{align-items:baseline}' +
          '.price{letter-spacing:.02em}' +
        ''
        : '') +
      '.promo{text-align:left}' +
      '.promo-title{font-family:var(--serif);font-weight:700;font-size:var(--promo);letter-spacing:.1em;text-transform:uppercase;margin:10px 0 4px}' +
      '.promo .promo-title:first-child{margin-top:0}' +
      '.promo p{font-size:10.5pt;font-weight:400;margin:0 0 10px;line-height:1.45}' +
      '.promo p:last-child{margin-bottom:0}' +
      '.col-feature .scallop + .scallop{margin-top:14px}' +
      '.promo-date{font-family:var(--sans);font-weight:500;font-size:9.5pt;letter-spacing:.02em;text-transform:none;color:#5a534a}' +
      '.sandwich-promo .note-line{font-weight:500}' +
      '.sandwich-promo .desc{font-weight:300;color:#5a534a}' +
      /* Tip-only sell oval: ellipse + rounded fine scallops (frame-platter.png).
         Soft U-curve lobes at ~37px pitch (waveform match to Tips / frame-wide
         family) — NOT dense saw-tooth / pointy teeth, NOT big-lobe waves.
         Rect panels use classic Canva frame-box / frame-wide (hand-drawn waves). */
      /* Tip-only: fine-scallop oval hugs the sell words; text optically centred
         (equal air top/bottom via flex + even pad; prefer one sell line). */
      '.sandwich-tip-only{' +
        'display:flex;flex-direction:column;align-items:center;justify-content:center;' +
        'text-align:center;width:max-content;max-width:100%;margin:0 auto;gap:0}' +
      '.sandwich-tip-only .note-line,.sandwich-tip-only .desc,' +
      '.promo.sandwich-tip-only > p.note-line,.promo.sandwich-tip-only > p.desc{' +
        'display:block;text-align:center;margin:0!important;padding:0!important;' +
        'font-weight:500;line-height:1.2;text-wrap:balance;width:100%}' +
      '.page .scallop.scallop-wide.scallop-platter,' +
      '.page .scallop.scallop-platter,' +
      '.scallop.scallop-wide.scallop-platter,' +
      '.scallop-platter,' +
      '.scallop:has(.sandwich-tip-only){' +
        'margin:0 auto 6px;border-style:none!important;border-width:0!important;' +
        'border-image:none!important;border-image-source:none!important;' +
        'border-image-width:0!important;border-image-slice:0!important;' +
        /* No border-radius — the PNG is already a fine-scallop oval; radius clips bumps. */
        'border-radius:0;' +
        'background-color:transparent;' +
        'background-image:url("' + asset('frame-platter.png') + '");' +
        'background-position:center;background-size:100% 100%;background-repeat:no-repeat;' +
        /* Keep platter PNG aspect (1600×480) so fine scallops are not stretched into lobes.
           Flex centres the pad — equal optical air top/bottom (flow207). */
        'aspect-ratio:10/3;width:fit-content;max-width:100%;min-width:min(100%,220px);min-height:0;height:auto;' +
        'display:flex!important;align-items:center;justify-content:center;' +
        'align-self:center!important;overflow:visible;box-sizing:border-box;' +
        '-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      /* Beat .cols-balanced .col-body > .scallop { align-self:stretch } so tip does not go full-bleed. */
      '.cols-balanced .col-body > .scallop-platter,' +
      '.cols-balanced .col-body > .scallop:has(.sandwich-tip-only),' +
      '.cols-balanced .col-feature > .scallop-platter,' +
      '.cols-balanced .col-fill > .scallop-platter{' +
        'align-self:center!important;width:fit-content;max-width:100%}' +
      '.page .scallop-platter .scallop-pad,.scallop-platter .scallop-pad,' +
      '.scallop:has(.sandwich-tip-only) .scallop-pad{' +
        /* Equal pad all sides — never inherit scallop-pad’s 6/12 asymmetric shorthand. */
        'padding:14px 28px!important;display:flex;flex-direction:column;' +
        'align-items:center;justify-content:center;' +
        'box-sizing:border-box;min-height:0;width:max-content;max-width:100%;margin:0}' +
      /* Stacked tip + feature panel: tip keeps the fine-scallop oval; panel uses the other wave. */
      '.col:has(.sandwich-tip-only) > .col-feature > .scallop-wide:not(.scallop-platter){' +
        'border-image-source:url("' + asset('frame-box.png') + '");border-image-slice:48 fill}' +
      '.note-line{font-size:10.5pt;font-weight:500;margin:4px 0}' +
      /* Tip-only note-line must win over the generic .note-line margin above. */
      '.sandwich-tip-only .note-line{margin:0!important}' +
      '.days{position:absolute;top:18mm;left:6mm;font-family:var(--serif);font-size:9px;font-weight:700;line-height:1.35;letter-spacing:.05em}' +
      '.lc-title{font-family:var(--serif);font-weight:700;font-size:18px;text-align:center;line-height:1.15;margin:2px 0 8px}' +
      '.lc-price{font-family:var(--serif);text-align:center;font-size:12px;line-height:1.45}' +
      '.lb-foot{text-align:center;margin-top:8px}' +
      '.lb-ice{font-family:var(--serif);font-weight:700;font-size:13px}' +
      '.lb-price{font-family:var(--serif);font-weight:700;font-size:16px;margin:5px 0}' +
      /* Density ladder — capped to TYPE_RANGE (adult pub, not kids’-menu giant type).
         airy = max gap; dense = usual min (9px). Make it fit may compress to 5px. */
      '.fill-airy{--dish-gap:18px;--sec-gap:18px;--name:11.5pt;--desc:10pt;--title:22pt;--promo:11.5pt}' +
      '.fill-roomy{--dish-gap:16px;--sec-gap:16px;--name:11.35pt;--desc:10pt;--title:20pt;--promo:11.35pt}' +
      '.fill-normal{--dish-gap:14px;--sec-gap:14px;--name:11.2pt;--desc:10pt;--title:18pt;--promo:11.2pt}' +
      '.fill-tight{--dish-gap:12px;--sec-gap:12px;--name:11.1pt;--desc:10pt;--title:17pt;--promo:11.1pt}' +
      '.fill-compact{--dish-gap:10px;--sec-gap:11px;--name:11.05pt;--desc:10pt;--title:16.5pt;--promo:11.05pt}' +
      '.fill-dense{--dish-gap:9px;--sec-gap:10px;--name:11pt;--desc:10pt;--title:16pt;--promo:11pt}' +
      '.fill-compact .scallop,.fill-dense .scallop{border-width:10px;border-image-width:10px;margin-bottom:5px}' +
      '.fill-dense .scallop{border-width:9px;border-image-width:9px}' +
      /* Tip platter keeps the oval asset — density must not re-enable border-image. */
      '.fill-compact .scallop-platter,.fill-dense .scallop-platter,' +
        '.fill-compact .scallop:has(.sandwich-tip-only),.fill-dense .scallop:has(.sandwich-tip-only){' +
        'border-width:0!important;border-image:none!important;border-image-source:none!important;' +
        'border-radius:0;margin:0 auto 6px;aspect-ratio:10/3;min-height:0;' +
        'width:fit-content;max-width:100%;align-self:center}' +
      '.fill-compact .scallop-platter .scallop-pad,.fill-dense .scallop-platter .scallop-pad,' +
        '.fill-compact .scallop:has(.sandwich-tip-only) .scallop-pad,' +
        '.fill-dense .scallop:has(.sandwich-tip-only) .scallop-pad{' +
        'padding:12px 24px!important}' +
      // Keep bottom pad even when dense — never crop inside-frame notes.
      '.fill-dense .scallop-pad{padding:4px 10px 12px}' +
      '.fill-compact .scallop-pad{padding:5px 10px 12px}' +
      '.fill-dense .scallop-platter .scallop-pad,.fill-compact .scallop-platter .scallop-pad,' +
        '.fill-dense .scallop:has(.sandwich-tip-only) .scallop-pad,' +
        '.fill-compact .scallop:has(.sandwich-tip-only) .scallop-pad{' +
        'padding:12px 24px!important}' +
      '.fill-dense .scallop-platter,.fill-compact .scallop-platter{' +
        'min-height:0;border-width:0!important;border-image:none!important;border-radius:0;' +
        'width:fit-content;max-width:100%;display:flex!important;align-items:center;justify-content:center}' +
      '.fill-dense .scallop-pad:has(.sheet-blurb-below),.fill-compact .scallop-pad:has(.sheet-blurb-below),' +
        '.fill-dense .scallop-box .scallop-pad:has(.sheet-blurb-below),' +
        '.fill-compact .scallop-box .scallop-pad:has(.sheet-blurb-below){padding-bottom:18px}' +
      '.fill-dense .sec-title,.fill-compact .sec-title{letter-spacing:.08em}' +
      '.fill-dense .allergy{margin-top:2mm;padding-top:1mm;font-size:9pt}' +
      /* 2×A5 on A4 landscape — cut down the middle */
      '.cut-sheet{width:297mm;height:210mm;display:grid;grid-template-columns:1fr 1fr;gap:0;padding:0;position:relative;overflow:hidden}' +
      '.cut-sheet::after{content:"";position:absolute;top:4mm;bottom:4mm;left:50%;width:0;border-left:1px dashed #c5bdb0;pointer-events:none}' +
      '.a5-face{width:148.5mm;height:210mm;padding:6mm 7mm 7mm;overflow:hidden;display:flex;flex-direction:column}' +
      '.a5-face .page-body{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-start}' +
      '.a5-face .page-spacer{display:none}' +
      '.a5-face .allergy{flex:0 0 auto;flex-shrink:0}' +
      /* A5 density — same name/desc floors as A4; titles slightly smaller on the half-sheet */
      '.a5-face.fill-airy{--dish-gap:16px;--sec-gap:15px;--name:11.5pt;--desc:10pt;--title:18pt;--promo:11.5pt}' +
      '.a5-face.fill-roomy{--dish-gap:14px;--sec-gap:13px;--name:11.35pt;--desc:10pt;--title:17pt;--promo:11.35pt}' +
      '.a5-face.fill-normal{--dish-gap:12px;--sec-gap:12px;--name:11.2pt;--desc:10pt;--title:16pt;--promo:11.2pt}' +
      '.a5-face.fill-tight{--dish-gap:10px;--sec-gap:11px;--name:11.1pt;--desc:10pt;--title:16pt;--promo:11.1pt}' +
      '.a5-face.fill-compact,.a5-face.fill-dense{--dish-gap:9px;--sec-gap:10px;--name:11pt;--desc:10pt;--title:16pt;--promo:11pt}' +
      '.a5-face .logo-tr{width:110px!important}' +
      '.a5-face .logo-tr.logo-tr-wm{width:110px!important}' +
      '.a5-face .party-logo{width:72px}' +
      '.a5-face .party-title{font-size:min(var(--title),20pt)}' +
      '.a5-face .top-band,.a5-face .top-band-logo{grid-template-columns:1fr 120px;gap:8px;min-height:0}' +
      '.a5-face .tracker{font-size:6pt;margin-bottom:1px}' +
      '.a5-face .tracker .roman{font-size:3.5pt!important}' +
      '.a5-face .allergy{font-size:8.5pt}' +
      '.a5-face .cols{gap:10px}' +
      '.a5-face .scallop{border-width:10px;border-image-width:10px}' +
      '.a5-face.party-page{text-align:center}' +
      '.a5-face .party-dish .desc{text-align:center}' +
      '.a5-face .party-promos{text-align:center;margin-top:auto;padding-top:6px}' +
      '@media print{body{background:#fff;overflow:visible}.toolbar{display:none}' +
      '.preview-clip{overflow:visible}.sheet-stack{transform:none!important;margin-bottom:0!important}' +
      '.page,.sheet,.cut-sheet{margin:0;box-shadow:none;transform:none!important}' +
      (guillotine
        ? '@page{size:A4 landscape;margin:0}.cut-sheet{page-break-after:always}.cut-sheet:last-child{page-break-after:auto}'
        : (landscape ? '@page{size:A4 landscape;margin:0}' : '@page{size:A4 portrait;margin:0}') +
          '.page{page-break-after:always}.page:last-child{page-break-after:auto}') +
      '}'
    );
  }

  function wrapGuillotine(pagesHtml) {
    // Each A4 page becomes two identical A5 faces on landscape A4 for cutting.
    // Keep party-page / theme classes so centred type and occasion styles survive.
    var parts = String(pagesHtml || '').split(/(?=<div class="page\b)/).filter(function (s) {
      return /class="page\b/.test(s);
    });
    if (!parts.length) return pagesHtml;
    return parts.map(function (pageHtml) {
      var openEnd = pageHtml.indexOf('>');
      var close = pageHtml.lastIndexOf('</div>');
      if (openEnd < 0 || close < 0) return pageHtml;
      var openTag = pageHtml.slice(0, openEnd + 1);
      var classMatch = openTag.match(/class="([^"]*)"/);
      var keep = '';
      if (classMatch) {
        keep = classMatch[1]
          .split(/\s+/)
          .filter(function (c) {
            return c && c !== 'page' && c !== 'fill-page' && !/^fill-/.test(c);
          })
          .join(' ');
      }
      var content = pageHtml.slice(openEnd + 1, close);
      var face =
        '<div class="a5-face fill-page fill-airy' + (keep ? ' ' + keep : '') + '">' +
        content +
        '</div>';
      return '<div class="cut-sheet">' + face + face + '</div>';
    }).join('');
  }

  function partyBlurbBlock(text, kind, where) {
    text = String(text || '').trim();
    if (!text) return '';
    kind = String(kind || 'paragraph').toLowerCase();
    var body = esc(text).replace(/\n/g, '<br>');
    var place = where || 'top';
    if (kind === 'title') {
      return '<h1 class="party-title party-blurb-' + place + '">' + body + '</h1>';
    }
    if (kind === 'heading') {
      return '<div class="party-blurb-heading party-blurb-' + place + '">' + body + '</div>';
    }
    if (kind === 'subhead') {
      return '<div class="party-blurb-subhead party-blurb-' + place + '">' + body + '</div>';
    }
    if (kind === 'text') {
      return '<div class="party-blurb-text party-blurb-' + place + '">' + body + '</div>';
    }
    return '<div class="party-notes party-blurb-para party-blurb-' + place + '">' + body + '</div>';
  }

  function partyOccasion(title, meta) {
    var blob = [title, meta && meta.subtitle, meta && meta.notes, meta && meta.coursePrices]
      .filter(Boolean).join(' ').toLowerCase();
    if (/christmas|xmas|festive|yule|advent/.test(blob)) return 'christmas';
    if (/valentine|romantic/.test(blob)) return 'valentine';
    if (/new\s*year|hogmanay/.test(blob)) return 'newyear';
    if (/easter/.test(blob)) return 'easter';
    if (/mother|father|wedding|anniversary|celebration|summer/.test(blob)) return 'celebration';
    return 'party';
  }

  function buildParty(menu, dishes, plan, ver) {
    var meta = (plan && plan.meta) || {};
    var title = meta.title || menu.name || 'Party Menu';
    var prices = meta.coursePrices || '';
    var notes = meta.notes || '';
    var promos = (plan && plan.promos) || [];
    var sections = groupBySection(dishes);
    var order = ['Starters', 'Mains', 'Desserts'];
    var byName = {};
    sections.forEach(function (s) { byName[s.name.toLowerCase()] = s; });

    var occasion = partyOccasion(title, meta);
    var html = '<div class="page party-page party-theme-' + occasion + ' fill-page fill-airy">';
    html += trackerBar(ver, { hideDate: true });
    html += '<div class="page-body">';
    html += venueLogoImg('logo party-logo');
    html += partyBlurbBlock(title, meta.topKind || 'title', 'top');
    if (prices) html += '<div class="party-prices">' + esc(prices) + '</div>';

    order.forEach(function (want) {
      var s = byName[want.toLowerCase()];
      if (!s) return;
      html += '<section class="party-sec">';
      html += '<div class="sec-title">' + esc(s.name) + '</div>';
      s.dishes.forEach(function (d) {
        html += '<div class="dish dish-c party-dish">';
        html += '<div class="dish-name">' + esc(d.name);
        if (d.tags) html += ' <em class="tags">' + esc(d.tags) + '</em>';
        html += '</div>';
        if (d.description) {
          html += '<div class="desc">' + esc(d.description).replace(/\n/g, '<br>') + '</div>';
        }
        html += '</div>';
      });
      html += '</section>';
    });
    sections.forEach(function (s) {
      if (order.indexOf(s.name) !== -1) return;
      if (/starter|main|dessert/i.test(s.name)) return;
      html += '<section class="party-sec"><div class="sec-title">' + esc(s.name) + '</div>';
      s.dishes.forEach(function (d) {
        html += dishCentered(d, { hidePrice: true });
      });
      html += '</section>';
    });

    if (notes) html += partyBlurbBlock(notes, meta.bottomKind || 'paragraph', 'bottom');
    if (promos.length) {
      html += '<div class="party-promos">';
      promos.forEach(function (p) {
        if (!p || !p.title) return;
        html += '<div class="party-promo">';
        html += '<div class="promo-title">' + esc(p.title) + '</div>';
        if (p.date) {
          var when = root.EBMenus && root.EBMenus.formatPromoDate
            ? root.EBMenus.formatPromoDate(p.date)
            : p.date;
          if (when) html += '<div class="promo-date">' + esc(when) + '</div>';
        }
        if (p.body) html += '<p class="desc">' + esc(p.body) + '</p>';
        html += '</div>';
      });
      html += '</div>';
    }
    html += '</div>'; // page-body
    html += allergy();
    html += '</div>';
    return html;
  }

  /** JSON for an inline preview script — keep </script> from breaking out. */
  function embedJsonForScript_(value) {
    return JSON.stringify(value == null ? null : value)
      .replace(/</g, '\\u003c')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  }

  function build(menu, dishes, plan) {
    plan = plan || {};
    // Preview shows the next Roman without burning it — Save to menus stamps it.
    var ver = peekPrintVersion(menu.id);
    if (menu.id === 'party' || menu.kind === 'party') ver.hideDate = true;
    var landscape = menu.kind === 'card';
    var guillotine = !!plan.guillotine && !landscape;
    var meta = plan.meta || {};
    var defaultPaper = 'a4';
    if (landscape) defaultPaper = 'a4'; // card sheets are landscape two-up already
    else if (menu.kind === 'party' && meta.paper === 'a5') defaultPaper = 'a5';
    else if (plan.defaultPaper === 'a5') defaultPaper = 'a5';
    var bodyClass = 'paper-' + defaultPaper;
    if (plan.makeFit || (plan.layout && plan.layout.makeFit)) {
      bodyClass += ' make-fit';
    }
    var layout = null;
    if (menu.kind === 'long') {
      // Honour a layout already planned + Gemini-adjusted. Re-planning here
      // used to throw away sidesOn / sandwichesOn / dropFootLogo.
      if (plan.layout && plan.layout.p1) {
        layout = plan.layout;
      } else if (plan.p1 && plan.pages) {
        layout = plan;
        plan.layout = layout;
      } else {
        layout = planFluidLayout(menu, dishes, {
          promos: plan.promos || [],
          sectionLayout: plan.sectionLayout,
          includes: plan.includes
        });
        plan.layout = layout;
      }
      plan.fit = layout.fit;
      plan.text = layout.summary;
      if (!plan.promos) plan.promos = layout.promos || [];
      if (!plan.sectionLayout && root.EBMenus && root.EBMenus.defaultSectionLayout) {
        plan.sectionLayout = root.EBMenus.defaultSectionLayout();
      }
      // Make it fit must NOT force omitFeaturePanels — leftover gaps still take
      // Stay a While / Gatherings after compact spacing. Only honour an explicit omit.
      if (layout.omitFeaturePanels || plan.omitFeaturePanels) {
        plan.omitFeaturePanels = true;
      }
      // Best-fit packing choices (column | full | split) for any category.
      // Specials long-host may override a Column lock via widthOverrides when a
      // single stack would clip — honour that split on the plan.
      // Packed Sunday may also force Little Bells|Desserts to column even when
      // Blocks says Full — keep food on the page (ruleFor reads widthOverrides).
      if (layout.widthOverrides && typeof layout.widthOverrides === 'object') {
        plan.widthOverrides = Object.assign({}, plan.widthOverrides || {}, layout.widthOverrides);
        Object.keys(layout.widthOverrides).forEach(function (sec) {
          var w = String(layout.widthOverrides[sec] || '').toLowerCase();
          if (w !== 'column' && w !== 'full' && w !== 'split') return;
          var cur = (plan.sectionLayout && plan.sectionLayout[sec]) || {};
          var isSpecHost = /^special\b/i.test(sec);
          var fitOverride = (sec === 'Little Bells' || sec === 'Desserts') && w === 'column';
          if (w !== 'split' || !isSpecHost) {
            if (!fitOverride && root.EBMenus && root.EBMenus.isLockedColumnWidth &&
                root.EBMenus.isLockedColumnWidth(cur.width)) return;
          }
          if (!fitOverride && root.EBMenus && root.EBMenus.isLockedFullWidth &&
              root.EBMenus.isLockedFullWidth(cur.width)) return;
          plan.sectionLayout = plan.sectionLayout || {};
          plan.sectionLayout[sec] = Object.assign({}, cur, { width: w });
        });
      }
    }
    var body;
    if (landscape) {
      body = buildCard(menu, dishes, plan, ver);
    } else if (menu.kind === 'party') {
      body = buildParty(menu, dishes, plan, ver);
    } else {
      body = uniqueFeaturePanelsHtml(buildLong(menu, dishes, plan, ver));
    }

    var a4Stack = '<div class="sheet-stack mode-panel mode-a4">' + body + '</div>';
    var a5Stack = '';
    if (!landscape) {
      a5Stack = '<div class="sheet-stack mode-panel mode-a5">' + wrapGuillotine(body) + '</div>';
    }

    var websiteMenu = '';
    var publishDishes = [];
    var publishTitle = '';
    var printVenue = printVenueId();
    try {
      // Windmill must not offer “Publish to website” (that POSTs to Eight Bells).
      if (printVenue !== 'windmill' && root.EBMenusPublish && root.EBMenusPublish.websiteMenuId) {
        websiteMenu = root.EBMenusPublish.websiteMenuId({
          id: menu && menu.id,
          name: menu && menu.name,
          kind: menu && menu.kind
        }) || '';
        if (websiteMenu && root.EBMenusPublish.dishesForPublish) {
          publishDishes = root.EBMenusPublish.dishesForPublish(dishes);
          publishTitle = (meta && meta.title && String(meta.title).trim()) || (menu && menu.name) || '';
        }
      }
    } catch (ePub) {
      websiteMenu = '';
      publishDishes = [];
      publishTitle = '';
    }
    var publishTick = websiteMenu
      ? '<label class="paper-opt" id="publishOpt"><input type="checkbox" id="publishToWebsite" checked> Publish to website</label>'
      : '';

    var dateHint = ver.hideDate ? ('print ' + ver.roman) : (ver.week + ' · print ' + ver.roman);
    var fillerHint = layout && layout.fillers && layout.fillers.length
      ? ' Auto: ' + layout.fillers.join(' · ') + '.'
      : (menu.kind === 'party' ? ' Standardised party layout.' : '');
    var src = String(plan.layoutSource || '');
    var decidedHint = '';
    if (src === 'gemini-layout' || src === 'gemini') {
      decidedHint = ' Layout: Gemini' + (plan.layoutReview ? ' — ' + plan.layoutReview : '.') ;
    } else if (src === 'local-column-fallback' || src === 'local') {
      decidedHint = ' Layout: JS guess — Gemini timed out.';
    } else if (layout && menu.kind === 'long') {
      decidedHint = ' Layout: JS starting guess.';
    }

    var html = (
      '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + esc(printSheetLabel(menu.name, ver)) + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">' +
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
      (printVenue === 'windmill'
        ? '<link href="https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,600;1,600&family=Roboto:ital,wght@0,300;0,400;1,300&display=swap" rel="stylesheet">'
        : '<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Crimson+Text:ital,wght@0,400;0,600;1,400&family=Roboto:ital,wght@0,300;0,400;0,500;0,700;1,400&display=swap" rel="stylesheet">') +
      '<style>' + css({ landscape: landscape, guillotine: guillotine || defaultPaper === 'a5' }) + partyCss() +
      'body.paper-a5 .mode-a4{display:none}body.paper-a5 .mode-a5{display:block}' +
      'body.paper-a4 .mode-a5{display:none}body.paper-a4 .mode-a4{display:block}' +
      '</style></head><body class="' + bodyClass + '">' +
      '<div class="toolbar" id="previewToolbar">' +
        '<button type="button" id="saveToMenus">Save</button>' +
        publishTick +
        '<button type="button" id="discardPreview">Discard</button>' +
        (landscape ? '<span class="hint">Card menu — two identical copies on landscape A4 for the guillotine.</span>' :
          '<label class="paper-opt"><input type="radio" name="paper" value="a4"' +
            (defaultPaper === 'a4' ? ' checked' : '') +
            ' onchange="document.body.className=(document.body.classList.contains(\'make-fit\')?\'paper-a4 make-fit\':\'paper-a4\')"> A4 (fill page)</label>' +
          '<label class="paper-opt"><input type="radio" name="paper" value="a5"' +
            (defaultPaper === 'a5' ? ' checked' : '') +
            ' onchange="document.body.className=(document.body.classList.contains(\'make-fit\')?\'paper-a5 make-fit\':\'paper-a5\')"> 2×A5 on A4 (guillotine)</label>') +
        '<span class="hint" id="printHint">' + esc(dateHint) +
        ' — preview only. Save to stamp this version into Print history, or Discard to edit the menu.' +
        (websiteMenu ? ' Publish to website is ticked — untick it for an in-house sheet only.' : '') +
        esc(decidedHint) + '</span>' +
      '</div>' +
      '<div class="preview-clip">' + a4Stack + a5Stack + '</div>' +
      '<script>(function(){' +
        'var STEPS=["fill-airy","fill-roomy","fill-normal","fill-tight","fill-compact","fill-dense"];' +
        'function strip(el){STEPS.forEach(function(c){el.classList.remove(c);});}' +
        // page-body clips with overflow:hidden, so page.scrollHeight alone never sees overflow —
        // measure the body, columns, AND real pixel bottoms vs the allergy foot.
        // Unit/scrollHeight alone lied in flow197 (Sip & Paint clipped while fit!==over).
        'function overflows(page){' +
          'if(page.scrollHeight>page.clientHeight+2)return true;' +
          'var body=page.querySelector(".page-body");' +
          'if(body&&body.scrollHeight>body.clientHeight+2)return true;' +
          'var mid=page.querySelector(".card-mid");' +
          'if(mid&&mid.scrollHeight>mid.clientHeight+2)return true;' +
          'var cols=page.querySelectorAll(".col");' +
          'for(var ci=0;ci<cols.length;ci++){' +
            'if(cols[ci].scrollHeight>cols[ci].clientHeight+2)return true;' +
          '}' +
          'try{' +
            'var pageRect=page.getBoundingClientRect();' +
            'var allergy=page.querySelector(".allergy");' +
            'var limit=allergy?allergy.getBoundingClientRect().top:pageRect.bottom;' +
            'var nodes=page.querySelectorAll(".dish,.scallop,.sec-title,.promo,.col-feature,.col-body");' +
            'for(var ni=0;ni<nodes.length;ni++){' +
              'var r=nodes[ni].getBoundingClientRect();' +
              'if(!r||r.height<1)continue;' +
              'if(r.bottom>limit+1.5||r.bottom>pageRect.bottom+1.5)return true;' +
            '}' +
          '}catch(ePix){}' +
          'return false;' +
        '}' +
        // GOLDEN RULE: opposite columns must start AND finish at the same point.
        // Measure each column’s content, prune surplus feature scallops from the
        // taller side, then equalise remaining feature feet.
        'function contentHeight(col){' +
          'var h=0;[].forEach.call(col.children,function(ch){' +
            'if(ch.style&&ch.style.display==="none")return;' +
            'h+=ch.offsetHeight;' +
          '});return h;' +
        '}' +
        'function removableBoxes(col){' +
          'return [].slice.call(col.querySelectorAll(".col-feature .scallop, .col-promo .scallop, :scope > .scallop"));' +
        '}' +
        'function balanceOppositeColumns(){' +
          'document.querySelectorAll(".cols-balanced,.bottom-cols").forEach(function(cols){' +
            'var pair=[].slice.call(cols.children).filter(function(c){return c.classList&&c.classList.contains("col");});' +
            'if(pair.length<2)return;' +
            'var left=pair[0],right=pair[1];' +
            'var guard=0;' +
            'while(guard++<10){' +
              'var lh=contentHeight(left),rh=contentHeight(right);' +
              'if(Math.abs(lh-rh)<28)break;' +
              'var tall=lh>rh?left:right;' +
              'var short=lh>rh?right:left;' +
              'var boxes=removableBoxes(tall).filter(function(b){return b.closest&&b.closest(".col-feature");});' +
              // Only prune a SURPLUS second panel. Never strip the last feature from
              // the tall side when the short side has none — that re-opens the hole
              // under Burgers / Sandwiches that planPromoFill just filled.
              'var shortBoxes=removableBoxes(short).filter(function(b){return b.closest&&b.closest(".col-feature");});' +
              'if(boxes.length<2&&!shortBoxes.length)break;' +
              'if(!boxes.length)break;' +
              'var last=boxes[boxes.length-1];' +
              'last.parentNode.removeChild(last);' +
            '}' +
            // Feature panels stay content-sized — do not stretch them to match
            // the taller foot (that made a big empty quiz frame).
            'var feats=[].slice.call(cols.querySelectorAll(":scope > .col > .col-feature"));' +
            'feats.forEach(function(f){f.style.minHeight="";});' +
          '});}' +
        'function balanceFeatures(){balanceOppositeColumns();}' +
        // SHARED TYPE SCALE: page 1 and page 2 must use the SAME title/name/desc size.
        // Fit every A4 page as one group — pick the largest step that still fits all.
        // Clear prior stretch/minHeights first — leftover equalisation from a previous
        // fitPages pass must not force an artificially tiny shared density.
        'function clearFitArtifacts(page){' +
          'clearSpread(page);' +
          '[].forEach.call(page.querySelectorAll(".col-feature"),function(f){f.style.minHeight="";});' +
        '}' +
        'function fitGroup(group){' +
          'if(!group.length)return;' +
          'group.forEach(clearFitArtifacts);' +
          'if(group.length===1){' +
            'var page=group[0];' +
            'for(var j=0;j<STEPS.length;j++){strip(page);page.classList.add("fill-page");page.classList.add(STEPS[j]);' +
            'if(!overflows(page))break;}' +
            'return;' +
          '}' +
          'var chosen=STEPS[STEPS.length-1];' +
          'for(var k=0;k<STEPS.length;k++){' +
            'group.forEach(function(pg){strip(pg);pg.classList.add("fill-page");pg.classList.add(STEPS[k]);});' +
            'if(!group.some(overflows)){chosen=STEPS[k];break;}' +
          '}' +
          'group.forEach(function(pg){strip(pg);pg.classList.add("fill-page");pg.classList.add(chosen);});' +
        '}' +
        // Readable type beats footer logo: if shared density is tight/compact/dense,
        // hide page foot logos and refit so mains/desserts can enlarge.
        'function preferReadableType(group){' +
          'if(!group.length)return;' +
          'fitGroup(group);' +
          'function tooSmall(pg){' +
            'return pg.classList.contains("fill-tight")||pg.classList.contains("fill-compact")||pg.classList.contains("fill-dense");' +
          '}' +
          'if(!group.some(tooSmall))return;' +
          'var hidden=0;' +
          'group.forEach(function(pg){' +
            '[].forEach.call(pg.querySelectorAll(".foot-logo"),function(el){' +
              'el.style.display="none";hidden+=1;' +
            '});' +
          '});' +
          'if(!hidden)return;' +
          'fitGroup(group);' +
        '}' +
        // Foot promo pairs may drop at dense type. In-pair leftover fillers
        // (col-feature-level under Little Bells / tip|Sides) stay until the page
        // truly overflows — never reopen a Sunday-sized column hole at tight type.
        'function dropJammedFootPromos(page){' +
          'var foots=page.querySelectorAll(".foot-promos,.foot-promos-one");' +
          'if(!foots.length)return false;' +
          'var dense=page.classList.contains("fill-dense")||page.classList.contains("fill-compact")||page.classList.contains("fill-tight");' +
          'if(!dense&&!overflows(page))return false;' +
          '[].forEach.call(foots,function(el){if(el.parentNode)el.parentNode.removeChild(el);});' +
          'return true;' +
        '}' +
        'function dropJammedColumnPromos(page){' +
          // Optional (non-level) column chrome only — and only when overflowing.
          // Leveling panels are food-column fillers; keepContentOnPage drops them last.
          'if(!overflows(page))return false;' +
          'var optional=[].slice.call(page.querySelectorAll(".col-feature:not(.col-feature-level)"));' +
          'if(!optional.length)return false;' +
          'var last=optional[optional.length-1];' +
          'if(last&&last.parentNode){last.parentNode.removeChild(last);return true;}' +
          'return false;' +
        '}' +
        'function dropJammedPromos(group){' +
          'var changed=false;' +
          'group.forEach(function(pg){' +
            'if(dropJammedFootPromos(pg))changed=true;' +
            'if(dropJammedColumnPromos(pg))changed=true;' +
          '});' +
          'if(changed)fitGroup(group);' +
        '}' +
        // NEVER clip food off the page. Drop optional chrome first (foot promos,
        // logos, promo-as-column-body, non-level panels). In-pair leveling last.
        // Promo column bodies (Sip & Paint opposite Sides) are NOT .col-feature —
        // flow197 left them in place and they clipped under the allergy footer.
        'function isPromoOnlyScallop(el){' +
          'if(!el||!el.classList||!el.classList.contains("scallop"))return false;' +
          'if(el.querySelector(".dish,.dish-list-tight,.sandwich-tip-only,.sec-title"))return false;' +
          'return !!el.querySelector(".promo");' +
        '}' +
        'function dropOverflowingChrome(page){' +
          'if(!overflows(page))return false;' +
          'var foot=page.querySelector(".foot-promos,.foot-promos-one");' +
          'if(foot&&foot.parentNode){foot.parentNode.removeChild(foot);return true;}' +
          'var logo=page.querySelector(".foot-logo");' +
          'if(logo&&logo.style.display!=="none"){logo.style.display="none";return true;}' +
          'var bodyPromos=[].slice.call(page.querySelectorAll(".col-promo .col-body > .scallop,.col-promo > .scallop,.col-promo .scallop"));' +
          'bodyPromos=bodyPromos.filter(isPromoOnlyScallop);' +
          'if(bodyPromos.length){var bp=bodyPromos[bodyPromos.length-1];if(bp.parentNode){bp.parentNode.removeChild(bp);return true;}}' +
          'var emptyPromo=page.querySelector(".col-promo");' +
          'if(emptyPromo&&!emptyPromo.querySelector(".dish,.dish-list-tight,.sandwich-tip-only,.sec-title")&&emptyPromo.querySelector(".promo")){' +
            'var promoBox=emptyPromo.querySelector(".scallop,.promo");' +
            'if(promoBox&&promoBox.parentNode){promoBox.parentNode.removeChild(promoBox);return true;}' +
          '}' +
          'var optional=[].slice.call(page.querySelectorAll(".col-feature:not(.col-feature-level) .scallop"));' +
          'if(optional.length){var o=optional[optional.length-1];if(o.parentNode){o.parentNode.removeChild(o);return true;}}' +
          'var level=[].slice.call(page.querySelectorAll(".col-feature-level .scallop,.col-feature .scallop"));' +
          'if(level.length){var one=level[level.length-1];if(one.parentNode){one.parentNode.removeChild(one);return true;}}' +
          'return false;' +
        '}' +
        'function keepContentOnPage(group){' +
          'if(!group.length)return;' +
          'var n=0;' +
          'while(n++<12){' +
            'var dirty=false;' +
            'group.forEach(function(pg){if(dropOverflowingChrome(pg))dirty=true;});' +
            'if(!dirty)break;' +
            'fitGroup(group);' +
          '}' +
        '}' +
        // Hard printable gate: after chrome is gone, food still overflowing must
        // block Save. Deterministic DOM measure — Gemini cannot override this.
        'function markClippedIfNeeded(group){' +
          'var clipped=group.some(overflows);' +
          'if(clipped)document.body.setAttribute("data-clipped","1");' +
          'else if(document.body.getAttribute("data-clipped")!=="1")' +
            'document.body.setAttribute("data-clipped","0");' +
          'var sb=document.getElementById("saveToMenus");' +
          'var hint=document.getElementById("printHint");' +
          'if(clipped){' +
            'if(sb){sb.disabled=true;sb.textContent="Won\\u2019t fit \\u2014 Discard";}' +
            'if(hint)hint.textContent="Food is outside the printable area. Discard, untick a drop-in (Sandwiches, Specials, \\u2026), then Generate again.";' +
          '}' +
          'return clipped;' +
        '}' +
        // After shared type is locked, grow gaps / spread sections so leftover space
        // is not a blank bottom third — fill top→bottom evenly without changing type size.
        'function clearSpread(page){' +
          'var body=page.querySelector(".page-body");' +
          'if(!body)return;' +
          'body.classList.remove("spread-even");' +
          'body.style.gap="";' +
          'page.style.removeProperty("--dish-gap");' +
          'page.style.removeProperty("--sec-gap");' +
        '}' +
        'function growGaps(page){' +
          'var cs=getComputedStyle(page);' +
          'var dish=parseFloat(cs.getPropertyValue("--dish-gap"))||15;' +
          'var sec=parseFloat(cs.getPropertyValue("--sec-gap"))||16;' +
          'var dishMin=parseFloat(cs.getPropertyValue("--dish-gap-min"))||9;' +
          'var dishMax=parseFloat(cs.getPropertyValue("--dish-gap-max"))||18;' +
          'if(dish<dishMin)dish=dishMin;' +
          'var baseDish=dish,baseSec=sec;' +
          'for(var i=0;i<14;i++){' +
            'if(dish>=dishMax)break;' +
            'dish=Math.min(dishMax,dish+1.25);sec+=1.75;' +
            'page.style.setProperty("--dish-gap",dish+"px");' +
            'page.style.setProperty("--sec-gap",sec+"px");' +
            'if(overflows(page)){' +
              'dish-=1.25;sec-=1.75;' +
              'if(dish<dishMin)dish=dishMin;' +
              'if(dish<=baseDish+0.1){page.style.setProperty("--dish-gap",Math.max(dishMin,baseDish)+"px");page.style.removeProperty("--sec-gap");}' +
              'else{page.style.setProperty("--dish-gap",dish+"px");page.style.setProperty("--sec-gap",sec+"px");}' +
              'break;' +
            '}' +
          '}' +
        '}' +
        // When tight after spread/chrome, compress dish gaps toward --dish-gap-min
        // before declaring clipped. Make it fit lowers that min to 5px.
        'function compressGaps(page){' +
          'if(!overflows(page))return false;' +
          'var cs=getComputedStyle(page);' +
          'var dish=parseFloat(cs.getPropertyValue("--dish-gap"))||15;' +
          'var sec=parseFloat(cs.getPropertyValue("--sec-gap"))||16;' +
          'var dishMin=parseFloat(cs.getPropertyValue("--dish-gap-min"))||9;' +
          'var changed=false;' +
          'while(overflows(page)&&dish>dishMin+0.05){' +
            'dish=Math.max(dishMin,dish-1);' +
            'sec=Math.max(8,sec-1);' +
            'page.style.setProperty("--dish-gap",dish+"px");' +
            'page.style.setProperty("--sec-gap",sec+"px");' +
            'changed=true;' +
          '}' +
          'return changed;' +
        '}' +
        'function spreadPage(page){' +
          'clearSpread(page);' +
          'if(overflows(page))return;' +
          'growGaps(page);' +
          'var body=page.querySelector(".page-body");' +
          'if(!body)return;' +
          'var spare=body.clientHeight-body.scrollHeight;' +
          'if(spare<28)return;' +
          'body.classList.add("spread-even");' +
          'if(overflows(page)){body.classList.remove("spread-even");return;}' +
          'spare=body.clientHeight-body.scrollHeight;' +
          'if(spare>60)growGaps(page);' +
          'if(overflows(page)){' +
            'clearSpread(page);' +
            'growGaps(page);' +
          '}' +
        '}' +
        'function fitPages(){' +
          'var a4=[].slice.call(document.querySelectorAll(".page.fill-page"));' +
          'var a5=[].slice.call(document.querySelectorAll(".a5-face.fill-page"));' +
          'preferReadableType(a4);' +
          'preferReadableType(a5);' +
          'dropJammedPromos(a4);' +
          'dropJammedPromos(a5);' +
          'keepContentOnPage(a4);' +
          'keepContentOnPage(a5);' +
          '[].slice.call(document.querySelectorAll(".card-face.fill-page")).forEach(function(page){' +
            'clearFitArtifacts(page);' +
            'for(var j=0;j<STEPS.length;j++){strip(page);page.classList.add("fill-page");page.classList.add(STEPS[j]);' +
            'if(!overflows(page))break;}' +
            'while(dropOverflowingChrome(page)){}' +
          '});' +
          'balanceOppositeColumns();' +
          'keepContentOnPage(a4);' +
          'keepContentOnPage(a5);' +
          'a4.forEach(spreadPage);' +
          'a5.forEach(spreadPage);' +
          'keepContentOnPage(a4);' +
          'keepContentOnPage(a5);' +
          'a4.forEach(compressGaps);' +
          'a5.forEach(compressGaps);' +
          'keepContentOnPage(a4);' +
          'keepContentOnPage(a5);' +
          'a4.forEach(compressGaps);' +
          'a5.forEach(compressGaps);' +
          'markClippedIfNeeded(a4.concat(a5));' +
          'fitPreviewToScreen();' +
        '}' +
        'function fitPreviewToScreen(){' +
          'var stacks=document.querySelectorAll(".sheet-stack");' +
          '[].forEach.call(stacks,function(el){el.style.transform="";el.style.marginBottom="";});' +
          'if(document.body.classList.contains("is-printing"))return;' +
          'if(window.matchMedia&&window.matchMedia("print").matches)return;' +
          'var vw=Math.max(280,(document.documentElement.clientWidth||window.innerWidth||800)-8);' +
          '[].forEach.call(stacks,function(stack){' +
            'var cs=window.getComputedStyle(stack);' +
            'if(cs.display==="none"||!stack.offsetWidth)return;' +
            'var page=stack.querySelector(".page,.sheet,.cut-sheet")||stack;' +
            'var w=page.offsetWidth;if(!w)return;' +
            'var s=Math.min(1,vw/w);if(s>=0.995)return;' +
            'stack.style.transformOrigin="top left";' +
            'stack.style.transform="scale("+s+")";' +
            'stack.style.marginBottom=((s-1)*stack.scrollHeight)+"px";' +
          '});' +
        '}' +
        'function sync(){var a5=document.body.classList.contains("paper-a5");' +
        'var s=document.createElement("style");s.id="paperPrint";var old=document.getElementById("paperPrint");' +
        'if(old)old.remove();s.textContent=a5?"@media print{@page{size:A4 landscape;margin:0}}":"@media print{@page{size:A4 portrait;margin:0}}";' +
        'document.head.appendChild(s);setTimeout(fitPages,30);}' +
        'document.querySelectorAll("[name=paper]").forEach(function(r){r.addEventListener("change",sync);});' +
        'function boot(){fitPages();' +
          'if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){fitPages();});}' +
        '}' +
        'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();' +
        'setTimeout(fitPages,80);setTimeout(fitPages,400);setTimeout(fitPages,1200);' +
        'window.addEventListener("beforeprint",function(){document.body.classList.add("is-printing");fitPages();});' +
        'window.addEventListener("afterprint",function(){document.body.classList.remove("is-printing");fitPages();});' +
        'window.addEventListener("resize",fitPreviewToScreen);' +
        'var SAVE_META=' + embedJsonForScript_((function () {
          // Only sections on THIS sheet — keeps price-guard accurate without
          // embedding unused Blocks (e.g. Little Bells wording on a Sunday
          // that never printed kids).
          var fullLayout = (plan && plan.sectionLayout) || {};
          var usedSecs = {};
          (publishDishes || dishes || []).forEach(function (d) {
            var sec = String((d && d.section) || '').trim();
            if (sec) usedSecs[sec] = true;
          });
          var slimLayout = {};
          Object.keys(usedSecs).forEach(function (sec) {
            if (fullLayout[sec]) slimLayout[sec] = fullLayout[sec];
          });
          return {
            menuId: menu.id,
            menuName: menu.name,
            menuKind: menu.kind || '',
            title: publishTitle,
            websiteMenu: websiteMenu,
            week: ver.week,
            weekKey: ver.weekKey,
            hideDate: !!ver.hideDate,
            landscape: !!landscape,
            meta: (plan && plan.meta) || {},
            sectionLayout: slimLayout
          };
        })()) + ';' +
        // Dishes on THIS preview (including drop-ins). Later edits in the
        // Menus tab must not change what a Save publishes.
        'var SAVE_DISHES=' + embedJsonForScript_(publishDishes) + ';' +
        'function showPriceBlockInPreview_(missing){' +
          'var old=document.getElementById("priceGateOverlay");' +
          'if(old&&old.parentNode)old.parentNode.removeChild(old);' +
          'var overlay=document.createElement("div");' +
          'overlay.id="priceGateOverlay";' +
          'overlay.setAttribute("role","dialog");' +
          'overlay.setAttribute("style","position:fixed;inset:0;z-index:80;background:rgba(28,22,16,.55);display:flex;align-items:center;justify-content:center;padding:24px");' +
          'var bySec={};(missing||[]).forEach(function(row){' +
            'var sec=row.section||"(no section)";if(!bySec[sec])bySec[sec]=[];bySec[sec].push(row.name);' +
          '});' +
          'var lis=Object.keys(bySec).map(function(sec){' +
            'return "<li><strong>"+String(sec).replace(/</g,"&lt;")+"</strong> — "+bySec[sec].map(function(n){return String(n).replace(/</g,"&lt;");}).join(", ")+"</li>";' +
          '}).join("");' +
          'var card=document.createElement("div");' +
          'card.setAttribute("style","background:#fffaf4;color:#1c1610;max-width:560px;width:100%;border-radius:16px;padding:22px 24px;box-shadow:0 18px 40px rgba(0,0,0,.25);max-height:80vh;overflow:auto");' +
          'card.innerHTML="<h2 style=\\"font-family:Georgia,serif;font-weight:500;font-size:22px;margin:0 0 8px\\">Prices needed</h2>"+' +
            '"<p style=\\"margin:0 0 10px;font-size:14px;line-height:1.45\\">Saving this print PDF and publishing are blocked until every dish has a price.</p>"+' +
            '"<ul style=\\"margin:0 0 16px;padding-left:1.2em;font-size:14px;line-height:1.45\\">"+lis+"</ul>"+' +
            '"<button type=\\"button\\" id=\\"priceGateClose\\" style=\\"font:600 14px system-ui,sans-serif;background:#1c1610;color:#fffaf4;border:0;border-radius:10px;padding:10px 16px;cursor:pointer\\">Back to edit</button>";' +
          'overlay.appendChild(card);document.body.appendChild(overlay);' +
          'function close(){if(overlay.parentNode)overlay.parentNode.removeChild(overlay);}' +
          'var btn=document.getElementById("priceGateClose");if(btn)btn.onclick=close;' +
          'overlay.addEventListener("click",function(ev){if(ev.target===overlay)close();});' +
        '}' +
        'function unpricedOnThisSheet_(){' +
          'var host=previewHost();' +
          'var logic=host&&host.EBMenusSyncLogic;' +
          'if(!logic||typeof logic.findUnpricedDishes!=="function")return [];' +
          'return logic.findUnpricedDishes(SAVE_DISHES||[],{' +
            'menuId:SAVE_META.menuId,menuKind:SAVE_META.menuKind||"",menuName:SAVE_META.menuName||"",' +
            'meta:SAVE_META.meta||{},sectionLayout:SAVE_META.sectionLayout||{}' +
          '});' +
        '}' +
        // History / reopen sheets get a Print toolbar (preview itself is Save or Discard only).
        'function bindPrintButton(){' +
          'var pb=document.getElementById("printSheet");' +
          'if(!pb)return;' +
          'pb.onclick=function(ev){ev.preventDefault();' +
            'function go(){fitPages();setTimeout(function(){window.print();},80);}' +
            'if(document.fonts&&document.fonts.ready){document.fonts.ready.then(go);}else go();' +
          '};' +
        '}' +
        'function paperOptsHtml(){' +
          'if(SAVE_META.landscape)return \'<span class="hint">Card menu — landscape A4 guillotine.</span>\';' +
          'var a5=document.body.classList.contains("paper-a5");' +
          'var a4c=a5?"":" checked";' +
          'var a5c=a5?" checked":"";' +
          'return \'<label class="paper-opt"><input type="radio" name="paper" value="a4"\'+a4c+' +
            '\' onchange="document.body.className=\\\'paper-a4\\\'"> A4 (fill page)</label>\'+' +
          '\'<label class="paper-opt"><input type="radio" name="paper" value="a5"\'+a5c+' +
            '\' onchange="document.body.className=\\\'paper-a5\\\'"> 2×A5 on A4 (guillotine)</label>\';' +
        '}' +
        'function escHint(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");}' +
        'function switchToPrintToolbar(hintText){' +
          'var tb=document.getElementById("previewToolbar")||document.querySelector(".toolbar");' +
          'if(!tb)return;' +
          'tb.innerHTML=\'<button type="button" id="printSheet">Print / save as PDF</button>\'+' +
            'paperOptsHtml()+\'<span class="hint" id="printHint">\'+escHint(hintText)+\'</span>\';' +
          'document.querySelectorAll("[name=paper]").forEach(function(r){r.addEventListener("change",sync);});' +
          'bindPrintButton();' +
        '}' +
        // Drop nested loader/sheet copies before stamping history (max 2 A4 pages).
        'function sanitizeDomForSave(){' +
          'document.body.classList.remove("is-printing");' +
          'if(!document.body.classList.contains("paper-a4")&&!document.body.classList.contains("paper-a5")){' +
            'document.body.className=(document.body.className+" paper-a4").replace(/^\\s+/,"");' +
          '}' +
          '[].forEach.call(document.querySelectorAll(".sheet-stack"),function(el){' +
            'el.style.transform="";el.style.marginBottom="";el.style.transformOrigin="";' +
          '});' +
          'function keepFirst(sel){' +
            'var nodes=document.querySelectorAll(sel);' +
            'for(var i=1;i<nodes.length;i++){if(nodes[i].parentNode)nodes[i].parentNode.removeChild(nodes[i]);}' +
            'return nodes[0]||null;' +
          '}' +
          'keepFirst(".toolbar");' +
          'keepFirst(".preview-clip");' +
          'keepFirst(".sheet-stack.mode-a4");' +
          'keepFirst(".sheet-stack.mode-a5");' +
          'var a4=document.querySelector(".sheet-stack.mode-a4");' +
          'if(a4){' +
            'var pages=[].filter.call(a4.children,function(ch){return ch.classList&&ch.classList.contains("page");});' +
            'pages.slice(2).forEach(function(pg){if(pg.parentNode)pg.parentNode.removeChild(pg);});' +
          '}' +
          'var a5=document.querySelector(".sheet-stack.mode-a5");' +
          'if(a5){' +
            'var cuts=[].filter.call(a5.children,function(ch){return ch.classList&&ch.classList.contains("cut-sheet");});' +
            'cuts.slice(2).forEach(function(pg){if(pg.parentNode)pg.parentNode.removeChild(pg);});' +
          '}' +
          '[].forEach.call(document.querySelectorAll("script"),function(sc){' +
            'var t=String(sc.textContent||"");' +
            'if(/SAVE_META/.test(t))return;' +
            'if(/EB_PRINT_PREVIEW|print-preview\\.html|document\\.write\\s*\\(\\s*payload|document\\.write\\s*\\(\\s*html/.test(t)){' +
              'if(sc.parentNode)sc.parentNode.removeChild(sc);' +
            '}' +
          '});' +
        '}' +
        // opener (new tab) or parent (same-page iframe fallback) — Save needs EBMenuPrint.
        'function previewHost(){' +
          'try{if(window.opener&&window.opener.EBMenuPrint)return window.opener;}catch(e0){}' +
          'try{if(window.parent&&window.parent!==window&&window.parent.EBMenuPrint)return window.parent;}catch(e1){}' +
          'return null;' +
        '}' +
        'function closePreviewSheet(){' +
          'try{var h=previewHost();' +
            'if(h&&typeof h.EBMenuPrintCloseInPagePreview==="function"){h.EBMenuPrintCloseInPagePreview();return;}' +
          '}catch(e2){}' +
          'try{window.close();}catch(e3){}' +
        '}' +
        'var db=document.getElementById("discardPreview");' +
        'if(db){db.onclick=function(){closePreviewSheet();};}' +
        // Stamp Roman, save into Print history, return parent to history, close preview.
        'var sb=document.getElementById("saveToMenus");' +
        'if(sb){sb.onclick=function(){' +
          'fitPages();' +
          'if(document.body.getAttribute("data-clipped")==="1"){' +
            'alert("This sheet still clips outside the printable area. Discard and untick a drop-in, then Generate again.");' +
            'return;}' +
          'var missingPrices=unpricedOnThisSheet_();' +
          'if(missingPrices&&missingPrices.length){' +
            'showPriceBlockInPreview_(missingPrices);' +
            'return;}' +
          'var host=previewHost();' +
          'if(!host||!host.EBMenuPrint||!host.EBMenuPrint.commitPrintVersion){' +
            'alert("Keep the Menus tab open, then click Save again.");return;}' +
          'var api=host.EBMenuPrint;' +
          'sb.disabled=true;sb.textContent="Saving…";' +
          'var disc=document.getElementById("discardPreview");if(disc)disc.disabled=true;' +
          // Read the tick before the toolbar is replaced. Absent = this menu never publishes.
          'var pubBox=document.getElementById("publishToWebsite");' +
          'var doPublish=!!(SAVE_META.websiteMenu&&pubBox&&pubBox.checked);' +
          // Always stamp THIS preview’s menu (SAVE_META), never opener.lastBuildMeta.
          'var ver=api.commitPrintVersion(SAVE_META.menuId);' +
          'if(SAVE_META.hideDate)ver.hideDate=true;' +
          '[].forEach.call(document.querySelectorAll(".tracker .roman"),function(el){el.textContent=ver.roman;});' +
          'var hintText=(SAVE_META.hideDate?("print "+ver.roman):(ver.week+" · print "+ver.roman))+' +
            '" — from Print history: print PDF or email.";' +
          'try{document.title=api.printSheetLabel?api.printSheetLabel(SAVE_META.menuName,ver):document.title;}catch(e1){}' +
          'fitPages();' +
          'switchToPrintToolbar(hintText);' +
          'fitPages();' +
          'sanitizeDomForSave();' +
          'var html="<!DOCTYPE html>"+document.documentElement.outerHTML;' +
          'if(api.sanitizePrintHtml){try{html=api.sanitizePrintHtml(html)||html;}catch(eSan){}}' +
          // Stamp once at Save click — retries must reuse this id + generatedAt.
          'var saveAt=Date.now();' +
          'var saveId="p"+saveAt.toString(36);' +
          'api.savePrintHistory({' +
            'id:saveId,generatedAt:saveAt,createdAt:saveAt,' +
            'menuId:SAVE_META.menuId,menuName:SAVE_META.menuName,' +
            'roman:ver.roman,n:ver.n,week:ver.week||SAVE_META.week,weekKey:ver.weekKey||SAVE_META.weekKey,' +
            'hideDate:!!ver.hideDate,html:html' +
          '}).then(function(saved){' +
            'var savedInfo=Object.assign({},saved||{menuId:SAVE_META.menuId,roman:ver.roman});' +
            'savedInfo.publish=doPublish;' +
            'savedInfo.request=doPublish?{' +
              'id:saveId,menuId:SAVE_META.menuId,menuName:SAVE_META.menuName,' +
              'menuKind:SAVE_META.menuKind||"",title:SAVE_META.title||SAVE_META.menuName,' +
              'roman:ver.roman,savedAt:new Date(saveAt).toISOString(),dishes:SAVE_DISHES,' +
              'meta:SAVE_META.meta||{},sectionLayout:SAVE_META.sectionLayout||{}' +
            '}:null;' +
            'try{if(typeof host.EBMenusOnPrintSaved==="function"){' +
              'host.EBMenusOnPrintSaved(savedInfo);' +
            '}}catch(e2){}' +
            'closePreviewSheet();' +
          '}).catch(function(){sb.disabled=false;sb.textContent="Save";' +
            'if(disc)disc.disabled=false;' +
            'alert("Could not save this sheet. Try again.");});' +
        '};}' +
        // Reopened history sheets already have Print — bind it.
        'bindPrintButton();' +
      '})();<\/script>' +
      '</body></html>'
    );
    lastBuildMeta = {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      menuId: menu.id,
      menuName: menu.name,
      roman: ver.roman,
      n: ver.n,
      week: ver.week,
      weekKey: ver.weekKey,
      hideDate: !!ver.hideDate,
      generatedAt: Date.now(),
      html: html
    };
    return html;
  }

  var lastBuildMeta = null;
  /**
   * Venue-scoped local print stores — resolved on each call from printVenueId()
   * so a Windmill Sync never reads the Eight Bells IndexedDB / localStorage keys
   * (and the reverse). Do not freeze these at module load (ingest/venue boot later).
   */
  function historyDbName_() {
    return printVenueId() === 'windmill' ? 'eb-menu-prints-wm' : 'eb-menu-prints';
  }
  function historyLsSuffix_() {
    return printVenueId() === 'windmill' ? '-wm' : '';
  }
  function historyLsIndexKey_() {
    return 'eb-menu-print-history-v1' + historyLsSuffix_();
  }
  function historyLsHtmlKey_(id) {
    return 'eb-menu-print-html-' + (historyLsSuffix_() ? 'wm-' : '') + String(id || '');
  }
  var HISTORY_STORE = 'prints';
  var HISTORY_MAX = 60;
  /** Live Menu AI web app — also stores shared print history in Drive. */
  var HISTORY_CLOUD_DEFAULT = '/api/manager/menus-cloud';
  /** Default To: address when Emailing a saved sheet from Print history. */
  var HISTORY_EMAIL_DEFAULT = 'pub@eightbellsbolney.com';

  function historyCloudUrl() {
    try {
      if (root.EBMenuIngest && typeof root.EBMenuIngest.getCloudUrl === 'function') {
        return root.EBMenuIngest.getCloudUrl();
      }
      if (root.EBMenuIngest && typeof root.EBMenuIngest.getAiUrl === 'function') {
        var custom = String(root.EBMenuIngest.getAiUrl() || '').trim();
        if (custom) return custom;
      }
    } catch (e) {}
    return HISTORY_CLOUD_DEFAULT;
  }

  function historyCloudPost(body) {
    if (root.EBMenuIngest && typeof root.EBMenuIngest.cloudPost === 'function') {
      return root.EBMenuIngest.cloudPost(body);
    }
    var url = historyCloudUrl();
    if (!url || typeof fetch !== 'function') {
      return Promise.reject(new Error('no_cloud'));
    }
    return fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body || {})
    }).then(function (res) {
      return res.text().then(function (t) {
        var data;
        try { data = JSON.parse(t); } catch (e) {
          throw new Error('cloud_bad_json');
        }
        if (!data || !data.ok) {
          throw new Error((data && data.error) || 'cloud_fail');
        }
        return data;
      });
    });
  }

  function localSaveOnly(entry) {
    if (!entry) return Promise.resolve(null);
    // Freeze original Save time when re-writing the same id (retry / migrate).
    function withFrozen_(prior) {
      var next = prior ? preserveHistoryGeneratedAt(prior, entry) : Object.assign({}, entry);
      if (!next.createdAt) next.createdAt = next.generatedAt;
      return next;
    }
    function putFrozen_(frozen) {
      if (!idbAvailable()) {
        lsSavePrint(frozen);
        return Promise.resolve(frozen);
      }
      return openHistoryDb().then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(HISTORY_STORE, 'readwrite');
          var store = tx.objectStore(HISTORY_STORE);
          store.put(frozen);
          tx.oncomplete = function () {
            var tx2 = db.transaction(HISTORY_STORE, 'readwrite');
            var st2 = tx2.objectStore(HISTORY_STORE);
            var all = [];
            st2.openCursor(null, 'prev').onsuccess = function (ev) {
              var cursor = ev.target.result;
              if (!cursor) {
                if (all.length > HISTORY_MAX) {
                  all.slice(HISTORY_MAX).forEach(function (row) { st2.delete(row.id); });
                }
                return;
              }
              all.push(cursor.value);
              cursor.continue();
            };
            tx2.oncomplete = function () { resolve(frozen); };
            tx2.onerror = function () { resolve(frozen); };
          };
          tx.onerror = function () {
            try { lsSavePrint(frozen); } catch (e) {}
            resolve(frozen);
          };
        });
      }).catch(function () {
        lsSavePrint(frozen);
        return frozen;
      });
    }
    if (!idbAvailable()) {
      return putFrozen_(withFrozen_(lsGetPrint(entry.id)));
    }
    return openHistoryDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx0 = db.transaction(HISTORY_STORE, 'readonly');
        var getReq = tx0.objectStore(HISTORY_STORE).get(entry.id);
        getReq.onsuccess = function () {
          putFrozen_(withFrozen_(getReq.result || lsGetPrint(entry.id))).then(resolve, function () {
            resolve(withFrozen_(lsGetPrint(entry.id)));
          });
        };
        getReq.onerror = function () {
          putFrozen_(withFrozen_(lsGetPrint(entry.id))).then(resolve, function () {
            resolve(withFrozen_(lsGetPrint(entry.id)));
          });
        };
      });
    }).catch(function () {
      var frozen = withFrozen_(lsGetPrint(entry.id));
      lsSavePrint(frozen);
      return frozen;
    });
  }

  function localListOnly() {
    if (!idbAvailable()) {
      return Promise.resolve(lsListPrints());
    }
    return openHistoryDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(HISTORY_STORE, 'readonly');
        var store = tx.objectStore(HISTORY_STORE);
        var req = store.getAll ? store.getAll() : null;
        if (req) {
          req.onsuccess = function () {
            resolve(sortHistoryNewest((req.result || []).map(function (r) {
              return {
                id: r.id,
                menuId: r.menuId,
                menuName: r.menuName,
                roman: r.roman,
                n: r.n,
                week: r.week,
                weekKey: r.weekKey,
                hideDate: r.hideDate,
                generatedAt: r.generatedAt,
                dayKey: r.dayKey,
                venue: r.venue
              };
            })));
          };
          req.onerror = function () { resolve(lsListPrints()); };
          return;
        }
        var rows = [];
        store.openCursor(null, 'prev').onsuccess = function (ev) {
          var cursor = ev.target.result;
          if (!cursor) {
            resolve(sortHistoryNewest(rows));
            return;
          }
          var r = cursor.value;
          rows.push({
            id: r.id,
            menuId: r.menuId,
            menuName: r.menuName,
            roman: r.roman,
            n: r.n,
            week: r.week,
            weekKey: r.weekKey,
            hideDate: r.hideDate,
            generatedAt: r.generatedAt,
            dayKey: r.dayKey,
            venue: r.venue
          });
          cursor.continue();
        };
        tx.onerror = function () { resolve(lsListPrints()); };
      });
    }).catch(function () {
      return lsListPrints();
    });
  }

  function localGetOnly(id) {
    if (!idbAvailable()) {
      return Promise.resolve(lsGetPrint(id));
    }
    return openHistoryDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(HISTORY_STORE, 'readonly');
        var req = tx.objectStore(HISTORY_STORE).get(id);
        req.onsuccess = function () {
          resolve(req.result || lsGetPrint(id));
        };
        req.onerror = function () { resolve(lsGetPrint(id)); };
      });
    }).catch(function () {
      return lsGetPrint(id);
    });
  }

  function localDeleteOnly(id) {
    lsDeletePrint(id);
    if (!idbAvailable()) return Promise.resolve();
    return openHistoryDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(HISTORY_STORE, 'readwrite');
        tx.objectStore(HISTORY_STORE).delete(id);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { resolve(); };
      });
    }).catch(function () {});
  }

  /** Drop local copies of sheets that were deleted on another device. */
  function purgeLocalDeleted(deletedIds) {
    var gone = deletedIds || {};
    return localListOnly().then(function (rows) {
      var drop = (rows || []).filter(function (r) { return r && r.id && gone[r.id]; });
      if (!drop.length) return Promise.resolve();
      var chain = Promise.resolve();
      drop.forEach(function (meta) {
        chain = chain.then(function () { return localDeleteOnly(meta.id); });
      });
      return chain;
    });
  }

  function uploadHistoryEntry_(full) {
    if (!full || !full.html || !full.id) return Promise.resolve(false);
    var activeVenue = printVenueId();
    // Never push untagged / other-pub drafts into this pub's cloud history.
    if (!printHistoryBelongsToVenue_(full, activeVenue)) {
      return Promise.resolve(false);
    }
    // Always send the frozen original Save time — never stamp Date.now() here.
    var payload = Object.assign({}, full, {
      generatedAt: full.generatedAt,
      createdAt: full.createdAt || full.generatedAt,
      venue: activeVenue
    });
    // Retry — no-cors writes can race Drive visibility on first verify.
    function attempt_(n) {
      return historyCloudPost({
        action: 'savePrintHistory',
        entry: payload
      }).then(function () { return true; }).catch(function () {
        if (n >= 5) return false;
        return new Promise(function (resolve) {
          setTimeout(function () { resolve(attempt_(n + 1)); }, 700 * n);
        });
      });
    }
    return attempt_(1);
  }

  var pendingUploadTimer_ = null;
  var pendingUploadBusy_ = false;
  /** Queued website publishes waiting on Print history (id → row). */
  var websitePublishById_ = {};
  var websitePublishWaitMs_ = 3 * 60 * 1000;
  var websitePublishFn_ = null;

  /**
   * Upload phone-only sheets using a fresh cloud index. Does not re-enter
   * listPrintHistory (that used to block paint past the 12s hangWatch).
   */
  function flushPendingPrintUploads_() {
    if (pendingUploadBusy_) return Promise.resolve({ uploaded: 0, attempted: 0 });
    pendingUploadBusy_ = true;
    return historyCloudPost({ action: 'listPrintHistory' }).then(function (data) {
      var known = {};
      var deleted = {};
      var items = Array.isArray(data.items) ? data.items : [];
      items.forEach(function (r) {
        if (r && r.id) known[r.id] = true;
      });
      (Array.isArray(data.deletedIds) ? data.deletedIds : []).forEach(function (id) {
        if (id) deleted[String(id)] = true;
      });
      return purgeLocalDeleted(deleted).then(function () {
        return migrateLocalToCloud(known, deleted, items);
      }).then(function (stats) {
        // First Save may have failed hasPrintHistory verify while the write
        // still landed — settle any queued website publishes once HTML exists.
        return settlePendingWebsitePublishes_().then(function () {
          return stats;
        });
      });
    }).then(function (stats) {
      pendingUploadBusy_ = false;
      return stats || { uploaded: 0, attempted: 0 };
    }, function (err) {
      pendingUploadBusy_ = false;
      throw err;
    });
  }

  function hasPendingWebsitePublishes_() {
    return Object.keys(websitePublishById_).some(function (id) {
      var row = websitePublishById_[id];
      return row && row.status === 'pending';
    });
  }

  /** Keep retrying phone-only sheets until they land in the shared cloud. */
  function schedulePendingPrintUploads() {
    if (pendingUploadTimer_ || pendingUploadBusy_) return;
    pendingUploadTimer_ = setTimeout(function () {
      pendingUploadTimer_ = null;
      flushPendingPrintUploads_().then(function (stats) {
        // Still have leftovers — try again later.
        // Also keep polling while a website publish is waiting on Print history.
        if ((stats && stats.attempted > stats.uploaded) || hasPendingWebsitePublishes_()) {
          schedulePendingPrintUploads();
        }
      }).catch(function () {
        schedulePendingPrintUploads();
      });
    }, 2500);
  }

  /**
   * Upload device-only sheets that were never deleted in the cloud
   * (e.g. Kate saved on the pub PC while the network blipped).
   * Skip tombstoned ids so deletes stay deleted everywhere.
   * Also re-push rows whose local generatedAt is older than cloud (stamp repair).
   */
  function migrateLocalToCloud(cloudIds, deletedIds, cloudItems) {
    var known = cloudIds || {};
    var gone = deletedIds || {};
    var activeVenue = printVenueId();
    var cloudById = {};
    (cloudItems || []).forEach(function (r) {
      if (r && r.id) cloudById[r.id] = r;
    });
    return localListOnly().then(function (rows) {
      // Same-pub tagged sheets only — untagged / other-pub locals never upload.
      var eligible = (rows || []).filter(function (r) {
        return r && r.id && printHistoryBelongsToVenue_(r, activeVenue);
      });
      var missing = eligible.filter(function (r) {
        return !known[r.id] && !gone[r.id];
      });
      // Same id on cloud with a newer (polluted) stamp — push the older local time.
      var stampRepair = eligible.filter(function (r) {
        if (gone[r.id] || !known[r.id]) return false;
        var cloud = cloudById[r.id];
        if (!cloud) return false;
        var localTs = Number(r.generatedAt || r.createdAt || 0) || 0;
        var cloudTs = Number(cloud.generatedAt || cloud.createdAt || 0) || 0;
        return localTs > 0 && cloudTs > 0 && localTs < cloudTs;
      });
      var queue = missing.concat(stampRepair);
      if (!queue.length) return { uploaded: 0, attempted: 0, stampRepaired: 0 };
      // Newest first so the sheet just made uploads before older ones.
      queue.sort(function (a, b) {
        return (b.generatedAt || 0) - (a.generatedAt || 0);
      });
      var attempted = 0;
      var uploaded = 0;
      var stampRepaired = 0;
      var seen = {};
      var chain = Promise.resolve();
      queue.slice(0, 40).forEach(function (meta) {
        if (!meta || !meta.id || seen[meta.id]) return;
        seen[meta.id] = true;
        var isRepair = !!cloudById[meta.id];
        chain = chain.then(function () {
          return localGetOnly(meta.id).then(function (full) {
            if (!full || !full.html) return;
            // Freeze the older local Save time on the payload.
            var frozen = preserveHistoryGeneratedAt(meta, full);
            frozen.html = embedHistoryStamp_(frozen.html, frozen.generatedAt);
            attempted += 1;
            return uploadHistoryEntry_(frozen).then(function (ok) {
              if (ok) {
                uploaded += 1;
                if (isRepair) stampRepaired += 1;
                // Background retry landed the sheet — run a queued website publish.
                return confirmWebsitePublishReady(meta.id).catch(function () {});
              }
            });
          });
        });
      });
      return chain.then(function () {
        return { uploaded: uploaded, attempted: attempted, stampRepaired: stampRepaired };
      });
    }).catch(function () {
      return { uploaded: 0, attempted: 0, stampRepaired: 0 };
    });
  }

  /**
   * Cloud index can list a sheet whose Drive HTML never landed (phone then
   * sees “missing from history”). Re-upload from this device when we still
   * have the HTML locally.
   */
  function repairCloudHtmlGaps(cloudItems) {
    var repaired = 0;
    var checked = 0;
    var activeVenue = printVenueId();
    var chain = Promise.resolve();
    // Tiny hasPrintHistory check — never fetch full HTML just to see if it exists.
    (cloudItems || []).slice(0, 8).forEach(function (meta) {
      if (!meta || !meta.id) return;
      chain = chain.then(function () {
        checked += 1;
        return historyCloudPost({
          action: 'hasPrintHistory',
          id: meta.id
        }).then(function (data) {
          if (data && data.exists) return;
          return localGetOnly(meta.id).then(function (full) {
            if (!full || !full.html) return;
            if (!printHistoryBelongsToVenue_(full, activeVenue)) return;
            return uploadHistoryEntry_(full).then(function (ok) {
              if (ok) repaired += 1;
            });
          });
        }).catch(function () {
          return localGetOnly(meta.id).then(function (full) {
            if (!full || !full.html) return;
            if (!printHistoryBelongsToVenue_(full, activeVenue)) return;
            return uploadHistoryEntry_(full).then(function (ok) {
              if (ok) repaired += 1;
            });
          });
        });
      });
    });
    return chain.then(function () {
      return { repaired: repaired, checked: checked };
    });
  }

  /** Ask the cloud to drop index rows with no fetchable HTML. */
  function pruneOrphanCloudIndex() {
    return historyCloudPost({ action: 'pruneOrphanPrintHistory' }).then(function (data) {
      return {
        dropped: (data && data.dropped) || 0,
        items: Array.isArray(data && data.items) ? data.items : []
      };
    }).catch(function () {
      // Older Apps Script deploy — listPrintHistory now prunes itself.
      return historyCloudPost({ action: 'listPrintHistory' }).then(function (data) {
        return {
          dropped: (data && data.orphansDropped) || 0,
          items: Array.isArray(data && data.items) ? data.items : []
        };
      }).catch(function () {
        return { dropped: 0, items: [] };
      });
    });
  }

  /**
   * Everyday pull: cloud index is source of truth. Paint that list immediately;
   * phone-only leftovers upload in the background (never block past hangWatch).
   * No per-row HTML repair here (that hung iOS — Sync now still repairs).
   */
  function pullPrintHistoryFromCloud() {
    return listPrintHistory().then(function (rows) {
      var pending = (rows || []).filter(function (r) { return r && r.source === 'local'; }).length;
      if (pending > 0) schedulePendingPrintUploads();
      return {
        rows: rows,
        uploaded: 0,
        repaired: 0,
        orphansDropped: 0,
        cloudUnreachable: !!(rows && rows.cloudUnreachable)
      };
    });
  }

  /**
   * Sync now: repair gaps → upload local → pull shared list.
   * Orphan prune runs in the background (can take ~50s) so paint is not blocked.
   * Bounded so Print history never sticks on “Updating shared list…”.
   */
  function syncPrintHistoryToCloud() {
    var finished = false;
    var work = historyCloudPost({ action: 'listPrintHistory' }).then(function (data) {
      var activeVenue = printVenueId();
      var gotVenue = String((data && data.venue) || '');
      // Wrong-pub cloud index — do not migrate local drafts into it.
      if ((activeVenue === 'windmill' && gotVenue !== 'windmill') ||
          (activeVenue !== 'windmill' && gotVenue === 'windmill')) {
        return listPrintHistory().then(function (rows) {
          finished = true;
          return { rows: rows, uploaded: 0, repaired: 0, orphansDropped: 0, venuePending: true };
        });
      }
      var known = {};
      var deleted = {};
      var items = Array.isArray(data.items) ? data.items : [];
      items.forEach(function (r) {
        if (r && r.id) known[r.id] = true;
      });
      (Array.isArray(data.deletedIds) ? data.deletedIds : []).forEach(function (id) {
        if (id) deleted[String(id)] = true;
      });
      return purgeLocalDeleted(deleted).then(function () {
        // Cap repair — full HTML GETs through the iOS relay are expensive.
        return repairCloudHtmlGaps((items || []).slice(0, 8));
      }).then(function (repair) {
        return migrateLocalToCloud(known, deleted, items).then(function (stats) {
          return {
            uploaded: ((stats && stats.uploaded) || 0) + ((repair && repair.repaired) || 0),
            repaired: (repair && repair.repaired) || 0,
            stampRepaired: (stats && stats.stampRepaired) || 0
          };
        });
      });
    }).then(function (stats) {
      // Venue-mismatch path already returned the safe list — do not prune/migrate.
      if (stats && stats.venuePending && stats.rows) {
        finished = true;
        return stats;
      }
      // pruneOrphanPrintHistory can take ~50s against live Script — never block
      // the shared list paint on it. Fire-and-forget; Sync still returns the list.
      pruneOrphanCloudIndex().catch(function () {});
      return listPrintHistory().then(function (rows) {
        finished = true;
        return {
          rows: rows,
          uploaded: (stats && stats.uploaded) || 0,
          repaired: (stats && stats.repaired) || 0,
          orphansDropped: 0
        };
      });
    }).catch(function () {
      var activeVenue = printVenueId();
      return localListOnly().then(function (rows) {
        finished = true;
        var out = (rows || []).filter(function (r) {
          return printHistoryBelongsToVenue_(r, activeVenue);
        }).map(function (r) {
          return Object.assign({}, r, { source: 'local', cloudUnreachable: true });
        });
        out.cloudOk = false;
        out.cloudUnreachable = true;
        return { rows: out, uploaded: 0, repaired: 0, orphansDropped: 0, cloudUnreachable: true };
      });
    });
    return new Promise(function (resolve) {
      var timer = setTimeout(function () {
        if (finished) return;
        pullPrintHistoryFromCloud().then(resolve, function () {
          resolve({ rows: [], uploaded: 0, repaired: 0, orphansDropped: 0, cloudUnreachable: true });
        });
      }, 14000);
      work.then(function (res) {
        clearTimeout(timer);
        resolve(res);
      }, function () {
        clearTimeout(timer);
        pullPrintHistoryFromCloud().then(resolve, function () {
          resolve({ rows: [], uploaded: 0, repaired: 0, orphansDropped: 0, cloudUnreachable: true });
        });
      });
    });
  }

  function getLastBuild() {
    return lastBuildMeta;
  }

  function dayKeyFromMs(ms) {
    var d = new Date(ms);
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  /** Venue-local calendar day (Eight Bells = Europe/London). */
  function venueDayKeyFromMs(ms) {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date(ms || Date.now()));
      var y = '', mo = '', da = '';
      parts.forEach(function (p) {
        if (p.type === 'year') y = p.value;
        if (p.type === 'month') mo = p.value;
        if (p.type === 'day') da = p.value;
      });
      if (y && mo && da) return y + '-' + mo + '-' + da;
    } catch (e) {}
    return dayKeyFromMs(ms);
  }

  function venueTodayAndYesterdayKeys(nowMs) {
    var today = venueDayKeyFromMs(nowMs || Date.now());
    var bits = today.split('-').map(function (n) { return parseInt(n, 10); });
    var utcNoon = Date.UTC(bits[0], bits[1] - 1, bits[2], 12, 0, 0);
    return {
      today: today,
      yesterday: venueDayKeyFromMs(utcNoon - 24 * 60 * 60 * 1000)
    };
  }

  function isRecentHistoryRow(row, nowMs) {
    if (!row) return false;
    var keys = venueTodayAndYesterdayKeys(nowMs);
    var fromMs = venueDayKeyFromMs(row.generatedAt || 0);
    var stored = String(row.dayKey || '');
    return fromMs === keys.today || fromMs === keys.yesterday ||
      stored === keys.today || stored === keys.yesterday;
  }

  function splitHistoryWindow(list, nowMs) {
    var recent = [];
    var archive = [];
    (list || []).forEach(function (row) {
      if (isRecentHistoryRow(row, nowMs)) recent.push(row);
      else archive.push(row);
    });
    return { recent: recent, archive: archive };
  }

  function dayLabelFromMs(ms) {
    var d = new Date(ms);
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }

  function timeLabelFromMs(ms) {
    var d = new Date(ms);
    var h = d.getHours();
    var m = d.getMinutes();
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  /**
   * Print history timestamp = moment of original Save only.
   * Retries, re-uploads, Soft refresh, list pull, and migrate must never
   * advance generatedAt/createdAt to "now". Prefer the older stamp (min).
   * Brand-new id (no existing) keeps the incoming stamp.
   */
  function preserveHistoryGeneratedAt(existing, incoming) {
    var out = incoming ? Object.assign({}, incoming) : {};
    var oldTs = Number((existing && (existing.generatedAt || existing.createdAt)) || 0) || 0;
    var newTs = Number(out.generatedAt || out.createdAt || 0) || 0;
    var oldCreated = Number((existing && (existing.createdAt || existing.generatedAt)) || 0) || 0;
    var newCreated = Number(out.createdAt || out.generatedAt || 0) || 0;
    if (oldTs && newTs) {
      out.generatedAt = Math.min(oldTs, newTs);
    } else {
      out.generatedAt = oldTs || newTs || Date.now();
    }
    if (oldCreated && newCreated) {
      out.createdAt = Math.min(oldCreated, newCreated);
    } else {
      out.createdAt = oldCreated || newCreated || out.generatedAt;
    }
    if (existing && existing.dayKey && Number(out.generatedAt) === oldTs) {
      out.dayKey = existing.dayKey;
    }
    return out;
  }

  /** Bake original Save ms into HTML so HISTIDX rebuild never needs Date.now(). */
  function embedHistoryStamp_(html, generatedAt) {
    var ms = Number(generatedAt || 0) || 0;
    var src = String(html || '');
    if (!ms || !src) return src;
    var meta = '<meta name="eb-generated-at" content="' + ms + '">';
    if (/name=["']eb-generated-at["']/i.test(src)) {
      return src.replace(
        /<meta\s+[^>]*name=["']eb-generated-at["'][^>]*>/i,
        meta
      );
    }
    if (/<\/head>/i.test(src)) {
      return src.replace(/<\/head>/i, meta + '</head>');
    }
    return meta + src;
  }

  /** Newest first; id tie-break so a single refresh never reshuffles equals. */
  function sortHistoryNewest(list) {
    return (list || []).slice().sort(function (a, b) {
      var dg = (b.generatedAt || 0) - (a.generatedAt || 0);
      if (dg) return dg;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
  }

  function groupHistoryByDay(list) {
    var groups = [];
    var map = {};
    sortHistoryNewest(list).forEach(function (row) {
      var key = dayKeyFromMs(row.generatedAt || 0);
      if (!map[key]) {
        map[key] = { dayKey: key, label: dayLabelFromMs(row.generatedAt || 0), items: [] };
        groups.push(map[key]);
      }
      map[key].items.push(row);
    });
    return groups;
  }

  function idbAvailable() {
    return typeof indexedDB !== 'undefined';
  }

  function openHistoryDb() {
    return new Promise(function (resolve, reject) {
      if (!idbAvailable()) {
        reject(new Error('no_idb'));
        return;
      }
      var req = indexedDB.open(historyDbName_(), 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(HISTORY_STORE)) {
          var store = db.createObjectStore(HISTORY_STORE, { keyPath: 'id' });
          store.createIndex('generatedAt', 'generatedAt', { unique: false });
          store.createIndex('dayKey', 'dayKey', { unique: false });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('idb_open')); };
    });
  }

  function pruneHistoryList(list) {
    var sorted = sortHistoryNewest(list);
    if (sorted.length <= HISTORY_MAX) return sorted;
    return sorted.slice(0, HISTORY_MAX);
  }

  function lsLoadIndex() {
    try {
      var raw = JSON.parse(localStorage.getItem(historyLsIndexKey_()) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function lsSaveIndex(list) {
    localStorage.setItem(historyLsIndexKey_(), JSON.stringify(list));
  }

  function lsSavePrint(entry) {
    var prior = null;
    try {
      lsLoadIndex().forEach(function (r) { if (r && r.id === entry.id) prior = r; });
    } catch (ePrior) {}
    var frozen = prior ? preserveHistoryGeneratedAt(prior, entry) : entry;
    var meta = {
      id: frozen.id,
      menuId: frozen.menuId,
      menuName: frozen.menuName,
      roman: frozen.roman,
      n: frozen.n,
      week: frozen.week,
      weekKey: frozen.weekKey,
      hideDate: !!frozen.hideDate,
      generatedAt: frozen.generatedAt,
      createdAt: frozen.createdAt || frozen.generatedAt,
      dayKey: frozen.dayKey || venueDayKeyFromMs(frozen.generatedAt),
      venue: frozen.venue || printVenueId()
    };
    entry = frozen;
    try {
      localStorage.setItem(historyLsHtmlKey_(entry.id), entry.html || '');
    } catch (e) {
      // Quota — drop oldest html blobs then retry once
      var idx = pruneHistoryList(lsLoadIndex());
      while (idx.length > 10) {
        var drop = idx.pop();
        try { localStorage.removeItem(historyLsHtmlKey_(drop.id)); } catch (e2) {}
      }
      lsSaveIndex(idx);
      localStorage.setItem(historyLsHtmlKey_(entry.id), entry.html || '');
    }
    var next = pruneHistoryList([meta].concat(lsLoadIndex().filter(function (r) { return r.id !== meta.id; })));
    // Remove orphaned html for pruned rows
    var keep = {};
    next.forEach(function (r) { keep[r.id] = true; });
    lsLoadIndex().forEach(function (r) {
      if (!keep[r.id]) {
        try { localStorage.removeItem(historyLsHtmlKey_(r.id)); } catch (e3) {}
      }
    });
    lsSaveIndex(next);
    return meta;
  }

  function lsListPrints() {
    return pruneHistoryList(lsLoadIndex());
  }

  function lsGetPrint(id) {
    var meta = null;
    lsLoadIndex().forEach(function (r) { if (r.id === id) meta = r; });
    if (!meta) return null;
    var html = '';
    try { html = localStorage.getItem(historyLsHtmlKey_(id)) || ''; } catch (e) {}
    return {
      id: meta.id,
      menuId: meta.menuId,
      menuName: meta.menuName,
      roman: meta.roman,
      n: meta.n,
      week: meta.week,
      weekKey: meta.weekKey,
      hideDate: meta.hideDate,
      generatedAt: meta.generatedAt,
      dayKey: meta.dayKey,
      venue: meta.venue,
      html: html
    };
  }

  function lsDeletePrint(id) {
    lsSaveIndex(lsLoadIndex().filter(function (r) { return r.id !== id; }));
    try { localStorage.removeItem(historyLsHtmlKey_(id)); } catch (e) {}
  }

  function normalizeHistoryEntry(raw) {
    if (!raw || !raw.html) return null;
    // First Save stamps now; retries must pass the original generatedAt through.
    var generatedAt = Number(raw.generatedAt || raw.createdAt || 0) || Date.now();
    var createdAt = Number(raw.createdAt || raw.generatedAt || 0) || generatedAt;
    var html = embedHistoryStamp_(String(raw.html), generatedAt);
    var menuId = String(raw.menuId || 'main');
    var menuName = String(raw.menuName || raw.menuId || 'Menu');
    // Little Bells (and similar) must not be stored as menuId "main".
    if (root.EBMenusSyncLogic && typeof root.EBMenusSyncLogic.coercePrintMenuId === 'function') {
      var coerced = root.EBMenusSyncLogic.coercePrintMenuId(menuId, menuName);
      menuId = coerced.menuId;
      menuName = coerced.menuName;
    } else if (/little\s*bells/i.test(menuName) && menuId === 'main') {
      menuId = 'little-bells';
      menuName = 'Little Bells';
    }
    // New saves always tag the active pub. Preserve an explicit tag on retries.
    var venue = (raw.venue != null && String(raw.venue).trim() !== '')
      ? normalizePrintVenue_(raw.venue)
      : printVenueId();
    return {
      id: raw.id || ('p' + generatedAt.toString(36)),
      menuId: menuId,
      menuName: menuName,
      roman: String(raw.roman || ''),
      n: raw.n || 0,
      week: String(raw.week || ''),
      weekKey: String(raw.weekKey || ''),
      hideDate: !!raw.hideDate,
      generatedAt: generatedAt,
      createdAt: createdAt,
      dayKey: raw.dayKey || venueDayKeyFromMs(generatedAt),
      venue: venue,
      html: html
    };
  }

  /**
   * Persist a generated sheet in shared cloud history (Drive via Menu AI Apps Script)
   * and cache a copy on this device for offline reopen.
   * Cloud write is required for manager/owner phones — retry until HTML is readable.
   * generatedAt is set only on first Save into history — never on retry/re-upload.
   */
  function savePrintHistory(raw) {
    var incoming = raw || lastBuildMeta;
    if (incoming && incoming.html) {
      incoming = Object.assign({}, incoming, {
        html: sanitizePrintHtml(incoming.html) || incoming.html
      });
    }
    var entry = normalizeHistoryEntry(incoming);
    if (!entry) return Promise.resolve(null);
    // Local cache first (instant reopen), then shared cloud. UI only treats the
    // row as shared after hasPrintHistory confirms HTML is fetchable.
    // localSaveOnly freezes generatedAt if this id was already Saved.
    return localSaveOnly(entry).then(function (saved) {
      hydratePrintVersionsFromHistory((versionHistoryCache || []).concat([saved]));
      return uploadHistoryEntry_(saved).then(function (ok) {
        if (ok) {
          saved.cloudSynced = true;
          saved.source = 'cloud';
          return saved;
        }
        // Still local — background retry; never pretend it is on the shared list.
        saved.cloudSynced = false;
        saved.source = 'local';
        schedulePendingPrintUploads();
        return saved;
      });
    });
  }

  function listPrintHistory() {
    function asRow(r, source) {
      return {
        id: r.id,
        menuId: r.menuId,
        menuName: r.menuName,
        roman: r.roman,
        n: r.n,
        week: r.week,
        weekKey: r.weekKey,
        hideDate: r.hideDate,
        generatedAt: r.generatedAt,
        createdAt: r.createdAt || r.generatedAt,
        dayKey: r.dayKey,
        venue: r.venue,
        source: source
      };
    }
    /**
     * Shared list = cloud index (GET listPrintHistory).
     * Must return as soon as that GET succeeds — awaiting migrateLocalToCloud
     * (up to 40 uploads × verify) blew past the Print history 12s hangWatch and
     * showed “Could not reach the shared cloud list” even when Apps Script was up.
     * Phone-only leftovers upload in the background via schedulePendingPrintUploads.
     */
    return historyCloudPost({ action: 'listPrintHistory' }).then(function (data) {
      var activeVenue = printVenueId();
      var wantWm = activeVenue === 'windmill';
      var gotVenue = String((data && data.venue) || '');
      // Windmill must never display the shared Eight Bells HISTIDX list.
      // Until Menu AI returns venue=windmill, keep this device on local WM drafts only.
      if (wantWm && gotVenue !== 'windmill') {
        return localListOnly().then(function (localItems) {
          var rows = sortHistoryNewest((localItems || []).filter(function (r) {
            return printHistoryBelongsToVenue_(r, activeVenue);
          }).map(function (r) {
            return asRow(r, 'local');
          }));
          rows.cloudOk = false;
          rows.venuePending = true;
          hydratePrintVersionsFromHistory(rows);
          return rows;
        });
      }
      // Eight Bells must not paint a Windmill-scoped cloud list either.
      if (!wantWm && gotVenue === 'windmill') {
        return localListOnly().then(function (localItems) {
          var rows = sortHistoryNewest((localItems || []).filter(function (r) {
            return printHistoryBelongsToVenue_(r, activeVenue);
          }).map(function (r) {
            return asRow(r, 'local');
          }));
          rows.cloudOk = false;
          rows.venuePending = true;
          hydratePrintVersionsFromHistory(rows);
          return rows;
        });
      }
      var cloudItems = Array.isArray(data.items) ? data.items : [];
      var known = {};
      var deleted = {};
      cloudItems.forEach(function (r) { if (r && r.id) known[r.id] = true; });
      (Array.isArray(data.deletedIds) ? data.deletedIds : []).forEach(function (id) {
        if (id) deleted[String(id)] = true;
      });
      // Background only — never block shared-list paint on uploads.
      var pendingLocal = false;
      return purgeLocalDeleted(deleted).then(function () {
        return localListOnly();
      }).then(function (localItems) {
        var byId = {};
        var needsStampRepair = false;
        // Cloud first — this is the shared owner/manager list.
        (cloudItems || []).forEach(function (r) {
          if (r && r.id) byId[r.id] = asRow(r, 'cloud');
        });
        // Local-only leftovers — mark pending, never as cloud; upload async.
        // Same id on both: keep the older generatedAt (original Save), still cloud.
        // If local is older than cloud, push that stamp back (repair polluted 14:19).
        // Untagged / other-pub locals are ignored (must not Sync into this pub).
        (localItems || []).forEach(function (r) {
          if (!r || !r.id || deleted[r.id]) return;
          if (!printHistoryBelongsToVenue_(r, activeVenue)) return;
          if (byId[r.id]) {
            var cloudRow = byId[r.id];
            var merged = preserveHistoryGeneratedAt(r, cloudRow);
            if (Number(merged.generatedAt || 0) < Number(cloudRow.generatedAt || 0)) {
              needsStampRepair = true;
            }
            byId[r.id] = asRow(merged, 'cloud');
            return;
          }
          pendingLocal = true;
          byId[r.id] = asRow(r, 'local');
        });
        // Do not upload Windmill drafts into the Eight Bells HISTIDX.
        if ((pendingLocal || needsStampRepair) && !(wantWm && gotVenue !== 'windmill')) {
          schedulePendingPrintUploads();
        }
        var rows = sortHistoryNewest(Object.keys(byId).map(function (k) { return byId[k]; }));
        rows.cloudOk = true;
        hydratePrintVersionsFromHistory(rows);
        return rows;
      });
    }).catch(function () {
      // Do not pretend phone drafts are the shared cloud list.
      var activeVenue = printVenueId();
      return localListOnly().then(function (rows) {
        var out = (rows || []).filter(function (r) {
          return printHistoryBelongsToVenue_(r, activeVenue);
        }).map(function (r) {
          var row = asRow(r, 'local');
          row.cloudUnreachable = true;
          return row;
        });
        out.cloudOk = false;
        out.cloudUnreachable = true;
        hydratePrintVersionsFromHistory(out);
        return out;
      });
    });
  }

  function fetchCloudPrintHistory_(id, attempt) {
    attempt = attempt || 1;
    return historyCloudPost({
      action: 'getPrintHistory',
      id: id
    }).then(function (data) {
      var entry = data.entry || null;
      if (entry && entry.html) {
        localSaveOnly(normalizeHistoryEntry(entry)).catch(function () {});
        return entry;
      }
      if (attempt < 3) {
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            fetchCloudPrintHistory_(id, attempt + 1).then(resolve, reject);
          }, 500 * attempt);
        });
      }
      var err = new Error('cloud_html_missing');
      err.code = 'cloud_html_missing';
      throw err;
    }).catch(function (err) {
      if (err && err.code === 'cloud_html_missing') throw err;
      if (attempt < 3) {
        return new Promise(function (resolve, reject) {
          setTimeout(function () {
            fetchCloudPrintHistory_(id, attempt + 1).then(resolve, reject);
          }, 500 * attempt);
        });
      }
      var miss = new Error('cloud_html_missing');
      miss.code = 'cloud_html_missing';
      throw miss;
    });
  }

  function getPrintHistory(id) {
    if (!id) return Promise.resolve(null);
    // Local first (instant open), then cloud with retries.
    return localGetOnly(id).then(function (local) {
      if (local && local.html) {
        // Opportunistically ensure cloud has the same HTML for other devices.
        uploadHistoryEntry_(local).catch(function () {});
        return local;
      }
      return fetchCloudPrintHistory_(id).catch(function (err) {
        // Last chance: if this device somehow has a partial local row, fail cleanly.
        // Orphan index rows are pruned server-side on get/list/Sync.
        throw err;
      });
    });
  }

  function deletePrintHistory(id) {
    if (!id) return Promise.resolve();
    return localDeleteOnly(id).then(function () {
      function attempt_(n) {
        return historyCloudPost({
          action: 'deletePrintHistory',
          id: id
        }).catch(function () {
          if (n >= 3) return;
          return new Promise(function (resolve) {
            setTimeout(function () { resolve(attempt_(n + 1)); }, 400 * n);
          });
        });
      }
      return attempt_(1);
    });
  }

  /**
   * Collapse nested print-preview copies (loader document.write append bug) and
   * cap long menus at two A4 pages / two guillotine sheets.
   */
  function sanitizePrintHtmlText_(html) {
    var out = String(html || '');
    if (!out) return out;
    // Strip nested print-preview loader scripts (keep SAVE_META / fitPages).
    out = out.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, function (block) {
      if (/SAVE_META/.test(block)) return block;
      if (/EB_PRINT_PREVIEW|print-preview\.html|document\.write\s*\(\s*payload|document\.write\s*\(\s*html/.test(block)) {
        return '';
      }
      return block;
    });
    function keepFirstBlock(source, openRe) {
      var re = new RegExp(openRe, 'gi');
      var match;
      var first = null;
      var ranges = [];
      while ((match = re.exec(source))) {
        var start = match.index;
        var tagEnd = source.indexOf('>', start);
        if (tagEnd < 0) break;
        var depth = 1;
        var i = tagEnd + 1;
        var openTag = /^<([a-z0-9]+)/i.exec(match[0]);
        var name = openTag ? openTag[1].toLowerCase() : 'div';
        var finder = new RegExp('<\\/?' + name + '\\b[^>]*>', 'gi');
        finder.lastIndex = i;
        var m2;
        var end = -1;
        while ((m2 = finder.exec(source))) {
          if (/^<\//.test(m2[0])) depth -= 1;
          else depth += 1;
          if (depth === 0) {
            end = m2.index + m2[0].length;
            break;
          }
        }
        if (end < 0) break;
        ranges.push({ start: start, end: end });
        if (!first) first = source.slice(start, end);
        re.lastIndex = end;
      }
      if (ranges.length <= 1) return source;
      var rebuilt = source.slice(0, ranges[0].start) + first;
      rebuilt += source.slice(ranges[ranges.length - 1].end);
      // Actually need to remove all but first — rebuild carefully
      rebuilt = '';
      var cursor = 0;
      ranges.forEach(function (r, idx) {
        rebuilt += source.slice(cursor, r.start);
        if (idx === 0) rebuilt += first;
        cursor = r.end;
      });
      rebuilt += source.slice(cursor);
      return rebuilt;
    }
    out = keepFirstBlock(out, '<div\\b[^>]*\\btoolbar\\b[^>]*>');
    out = keepFirstBlock(out, '<div\\b[^>]*\\bpreview-clip\\b[^>]*>');
    out = keepFirstBlock(out, '<div\\b[^>]*\\bsheet-stack\\b[^>]*\\bmode-a4\\b[^>]*>');
    out = keepFirstBlock(out, '<div\\b[^>]*\\bmode-a4\\b[^>]*\\bsheet-stack\\b[^>]*>');
    out = keepFirstBlock(out, '<div\\b[^>]*\\bsheet-stack\\b[^>]*\\bmode-a5\\b[^>]*>');
    out = keepFirstBlock(out, '<div\\b[^>]*\\bmode-a5\\b[^>]*\\bsheet-stack\\b[^>]*>');
    // Cap pages inside the surviving A4 stack.
    out = out.replace(
      /(<div\b[^>]*\bsheet-stack\b[^>]*\bmode-a4\b[^>]*>)([\s\S]*?)(<\/div>\s*(?=<div\b[^>]*\bsheet-stack\b|<script\b|<\/div>\s*<\/body>|$))/i,
      function (_m, open, inner, close) {
        var pages = [];
        var rest = inner;
        var pageRe = /<div\b[^>]*\bpage\b[^>]*>[\s\S]*?<\/div>/gi;
        // Simpler: split on page opens and keep first two full page divs via depth walk
        var kept = [];
        var pageOpen = /<div\b[^>]*\bclass="[^"]*\bpage\b[^"]*"[^>]*>/gi;
        var pm;
        var positions = [];
        while ((pm = pageOpen.exec(inner))) positions.push(pm.index);
        if (positions.length <= 2) return open + inner + close;
        function endOfDiv(src, start) {
          var tagEnd = src.indexOf('>', start);
          if (tagEnd < 0) return src.length;
          var depth = 1;
          var finder = /<\/?div\b[^>]*>/gi;
          finder.lastIndex = tagEnd + 1;
          var mm;
          while ((mm = finder.exec(src))) {
            if (/^<\//.test(mm[0])) depth -= 1;
            else depth += 1;
            if (depth === 0) return mm.index + mm[0].length;
          }
          return src.length;
        }
        var slice = '';
        var lastEnd = 0;
        positions.slice(0, 2).forEach(function (pos) {
          if (pos > lastEnd) slice += inner.slice(lastEnd, pos);
          var end = endOfDiv(inner, pos);
          slice += inner.slice(pos, end);
          lastEnd = end;
        });
        // Drop trailing extras; keep non-page tail after last kept page? usually none.
        return open + slice + close;
      }
    );
    out = out.replace(
      /(<div\b[^>]*\bsheet-stack\b[^>]*\bmode-a5\b[^>]*>)([\s\S]*?)(<\/div>\s*(?=<script\b|<\/div>\s*<\/body>|$))/i,
      function (_m, open, inner, close) {
        var cutOpen = /<div\b[^>]*\bclass="[^"]*\bcut-sheet\b[^"]*"[^>]*>/gi;
        var positions = [];
        var pm;
        while ((pm = cutOpen.exec(inner))) positions.push(pm.index);
        if (positions.length <= 2) return open + inner + close;
        function endOfDiv(src, start) {
          var tagEnd = src.indexOf('>', start);
          if (tagEnd < 0) return src.length;
          var depth = 1;
          var finder = /<\/?div\b[^>]*>/gi;
          finder.lastIndex = tagEnd + 1;
          var mm;
          while ((mm = finder.exec(src))) {
            if (/^<\//.test(mm[0])) depth -= 1;
            else depth += 1;
            if (depth === 0) return mm.index + mm[0].length;
          }
          return src.length;
        }
        var slice = '';
        var lastEnd = 0;
        positions.slice(0, 2).forEach(function (pos) {
          if (pos > lastEnd) slice += inner.slice(lastEnd, pos);
          var end = endOfDiv(inner, pos);
          slice += inner.slice(pos, end);
          lastEnd = end;
        });
        return open + slice + close;
      }
    );
    out = out.replace(/\sclass="([^"]*)"/g, function (m, cls) {
      // ensure paper class survives on body — handled separately
      return m;
    });
    if (!/\bclass="[^"]*\bpaper-a[45]\b/.test(out)) {
      out = out.replace(/<body\b([^>]*)>/i, function (m, attrs) {
        if (/\bclass="/i.test(attrs)) {
          return '<body' + attrs.replace(/\bclass="/i, 'class="paper-a4 ') + '>';
        }
        return '<body class="paper-a4"' + attrs + '>';
      });
    }
    return out;
  }

  function sanitizePrintHtml(raw) {
    var html = String(raw || '');
    if (!html) return html;
    if (typeof DOMParser !== 'undefined') {
      try {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        if (!doc || !doc.body) return sanitizePrintHtmlText_(html);
        doc.body.classList.remove('is-printing');
        if (!doc.body.classList.contains('paper-a4') && !doc.body.classList.contains('paper-a5')) {
          doc.body.classList.add('paper-a4');
        }
        [].forEach.call(doc.querySelectorAll('.sheet-stack'), function (el) {
          el.style.transform = '';
          el.style.marginBottom = '';
          el.style.transformOrigin = '';
        });
        function keepFirst(sel) {
          var nodes = doc.querySelectorAll(sel);
          for (var i = 1; i < nodes.length; i++) {
            if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
          }
          return nodes[0] || null;
        }
        keepFirst('.toolbar');
        keepFirst('.preview-clip');
        keepFirst('.sheet-stack.mode-a4');
        keepFirst('.sheet-stack.mode-a5');
        var a4 = doc.querySelector('.sheet-stack.mode-a4');
        if (a4) {
          var pages = [].filter.call(a4.children, function (ch) {
            return ch.classList && ch.classList.contains('page');
          });
          pages.slice(2).forEach(function (pg) {
            if (pg.parentNode) pg.parentNode.removeChild(pg);
          });
        }
        var a5 = doc.querySelector('.sheet-stack.mode-a5');
        if (a5) {
          var cuts = [].filter.call(a5.children, function (ch) {
            return ch.classList && ch.classList.contains('cut-sheet');
          });
          cuts.slice(2).forEach(function (pg) {
            if (pg.parentNode) pg.parentNode.removeChild(pg);
          });
        }
        [].forEach.call(doc.querySelectorAll('script'), function (sc) {
          var t = String(sc.textContent || '');
          if (/SAVE_META/.test(t)) return;
          if (/EB_PRINT_PREVIEW|print-preview\.html|document\.write\s*\(\s*payload|document\.write\s*\(\s*html/.test(t)) {
            if (sc.parentNode) sc.parentNode.removeChild(sc);
          }
        });
        return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
      } catch (e) {
        return sanitizePrintHtmlText_(html);
      }
    }
    return sanitizePrintHtmlText_(html);
  }

  /**
   * Real DOM / pixel gate. Loads the print HTML in a hidden iframe, lets
   * fitPages drop optional chrome, then reads data-clipped. Unit math alone
   * has green-lit sheets that still clip Sip & Paint / Sides (flow197).
   * Returns Promise<{ ok, clipped, html }>.
   */
  function measurePrintFit(html, opts) {
    opts = opts || {};
    var timeoutMs = opts.timeoutMs != null ? opts.timeoutMs : 4500;
    return new Promise(function (resolve) {
      if (!html || typeof document === 'undefined') {
        resolve({ ok: true, clipped: false, html: html || '', skipped: true });
        return;
      }
      var settled = false;
      function done(result) {
        if (settled) return;
        settled = true;
        try {
          if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
        } catch (eRm) {}
        resolve(result);
      }
      var iframe = document.createElement('iframe');
      iframe.setAttribute('title', 'print-fit-measure');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:fixed;left:-12000px;top:0;width:210mm;height:297mm;opacity:0;pointer-events:none;border:0;';
      document.body.appendChild(iframe);
      var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
      if (!doc) {
        done({ ok: true, clipped: false, html: html, skipped: true });
        return;
      }
      var watch = setTimeout(function () {
        var clipped = false;
        try {
          var b = doc.body;
          clipped = !!(b && b.getAttribute('data-clipped') === '1');
          if (!clipped && iframe.contentWindow) {
            var pages = doc.querySelectorAll('.page.fill-page, .a5-face.fill-page');
            for (var i = 0; i < pages.length; i++) {
              var pg = pages[i];
              var allergy = pg.querySelector('.allergy');
              var pageRect = pg.getBoundingClientRect();
              var limit = allergy ? allergy.getBoundingClientRect().top : pageRect.bottom;
              var nodes = pg.querySelectorAll('.dish,.scallop,.promo');
              for (var j = 0; j < nodes.length; j++) {
                var r = nodes[j].getBoundingClientRect();
                if (r && r.height > 1 && (r.bottom > limit + 1.5 || r.bottom > pageRect.bottom + 1.5)) {
                  clipped = true;
                  break;
                }
              }
              if (clipped) break;
            }
          }
        } catch (eTo) {}
        var outHtml = html;
        try {
          outHtml = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
        } catch (eH) {}
        done({ ok: !clipped, clipped: !!clipped, html: outHtml });
      }, timeoutMs);
      try {
        doc.open();
        doc.write(html);
        doc.close();
      } catch (eW) {
        clearTimeout(watch);
        done({ ok: true, clipped: false, html: html, skipped: true });
        return;
      }
      function pageStillClips_() {
        try {
          var pages = doc.querySelectorAll('.page.fill-page, .a5-face.fill-page');
          for (var i = 0; i < pages.length; i++) {
            var pg = pages[i];
            if (pg.scrollHeight > pg.clientHeight + 2) return true;
            var allergy = pg.querySelector('.allergy');
            var pageRect = pg.getBoundingClientRect();
            var limit = allergy ? allergy.getBoundingClientRect().top : pageRect.bottom;
            var nodes = pg.querySelectorAll('.dish,.scallop,.promo,.col-body');
            for (var j = 0; j < nodes.length; j++) {
              var r = nodes[j].getBoundingClientRect();
              if (r && r.height > 1 && (r.bottom > limit + 1.5 || r.bottom > pageRect.bottom + 1.5)) {
                return true;
              }
            }
          }
        } catch (ePix) {}
        return false;
      }
      var tries = 0;
      function poll() {
        tries += 1;
        try {
          var b = doc.body;
          if (b && b.getAttribute('data-clipped') != null) {
            var clippedNow = b.getAttribute('data-clipped') === '1' || pageStillClips_();
            // Wait past fitPages boot (30/80/400/1200) before accepting EITHER
            // result. Early clipped=1 often still has feature panels that
            // keepContentOnPage drops on a later pass — accepting red early
            // falsely blocked core Sunday with no drop-ins.
            if (tries >= 10) {
              clearTimeout(watch);
              var out = html;
              try { out = '<!DOCTYPE html>' + doc.documentElement.outerHTML; } catch (e2) {}
              done({ ok: !clippedNow, clipped: clippedNow, html: out });
              return;
            }
          }
        } catch (eP) {}
        if (tries < 14) setTimeout(poll, 200);
      }
      setTimeout(poll, 600);
    });
  }

  /**
   * Mobile Chrome blocks window.open after async arrange/layout (no longer a
   * user gesture). Call reservePrintWindow() synchronously on Generate / Print
   * tap, then openPrintHtml fills that window. If the tap could not open a
   * window, openPrintHtml shows a same-page iframe so Save/Discard still works
   * via parent.EBMenuPrint (see previewHost in the sheet toolbar).
   */
  var reservedPrintWin = null;
  var inPagePreviewRoot = null;

  function closeInPagePreview() {
    if (inPagePreviewRoot && inPagePreviewRoot.parentNode) {
      inPagePreviewRoot.parentNode.removeChild(inPagePreviewRoot);
    }
    inPagePreviewRoot = null;
    try { delete root.EBMenuPrintCloseInPagePreview; } catch (eClose) {
      try { root.EBMenuPrintCloseInPagePreview = null; } catch (eNull) {}
    }
  }

  function releaseReservedPrintWindow() {
    var w = reservedPrintWin;
    reservedPrintWin = null;
    if (!w) return;
    try {
      if (!w.closed) w.close();
    } catch (eRel) {}
  }

  /**
   * Step labels shown while Generate runs. Phone users land on the reserved
   * print tab — this list must tick there (not only on the opener overlay).
   */
  var ARRANGE_PROGRESS_STEPS = [
    'Preparing dishes',
    'Ordering sections',
    'Building layout',
    'Keeping drop-ins you ticked',
    'Checking leftover space',
    'Measuring printable area',
    'Ready — opening preview'
  ];

  function arrangeProgressSteps() {
    return ARRANGE_PROGRESS_STEPS.slice();
  }

  /** Venue-branded waiting HTML for the reserved print tab (or reuse elsewhere). */
  function buildArrangeProgressHtml(opts) {
    opts = opts || {};
    var wm = opts.windmill != null ? !!opts.windmill : isWindmillPrint();
    var steps = Array.isArray(opts.steps) && opts.steps.length
      ? opts.steps
      : ARRANGE_PROGRESS_STEPS;
    var active = Math.max(0, Math.min(steps.length - 1, opts.active | 0));
    var paint = wm ? '#24362c' : '#DFC2AF';
    var paintDeep = wm ? '#2f4a3b' : '#A79283';
    var wash = wm ? '#e4ebe3' : '#F4EAE3';
    var paper = wm ? '#f3f6f2' : '#fffaf4';
    var ink = '#1c1610';
    var inkSoft = wm ? '#3a4a40' : '#5a534a';
    // Dark green Windmill header needs the light mark (white on transparent).
    // Print sheets still use windmill-logo.png (dark). Eight Bells unchanged.
    var logoFile = wm ? 'windmill-logo-header.png' : 'eight-bells-logo.png';
    var logoAlt = wm ? 'The Windmill Inn' : 'The Eight Bells';
    var venueName = wm ? 'The Windmill Inn · Littleworth' : 'The Eight Bells · Bolney';
    var logoUrl = '';
    try { logoUrl = asset(logoFile); } catch (eA) { logoUrl = 'images/' + logoFile; }
    var logoFilter = '';
    var liHtml = '';
    for (var i = 0; i < steps.length; i++) {
      var state = i < active ? 'done' : (i === active ? 'active' : 'todo');
      var mark = i < active ? '✓' : (i === active ? '●' : '○');
      liHtml +=
        '<li data-step="' + i + '" data-state="' + state + '" class="ap-step ap-' + state + '">' +
        '<span class="ap-mark" aria-hidden="true">' + mark + '</span>' +
        '<span class="ap-label">' + esc(steps[i]) + '</span></li>';
    }
    return (
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
      '<meta name="color-scheme" content="light">' +
      '<title>Arranging menu…</title>' +
      '<style>' +
      'html,body{margin:0;padding:0;background:' + paper + ';color:' + ink + ';' +
      'font-family:"Source Sans 3",system-ui,-apple-system,sans-serif;' +
      '-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
      'body{min-height:100vh;min-height:100dvh;box-sizing:border-box;' +
      'padding:max(16px,env(safe-area-inset-top)) 18px max(24px,env(safe-area-inset-bottom));' +
      'display:flex;align-items:flex-start;justify-content:center}' +
      '.ap-card{width:100%;max-width:26rem;margin:12px auto 0;background:#fff;' +
      'border-radius:18px;overflow:hidden;box-shadow:0 16px 36px rgba(28,22,16,.14);' +
      'border:1px solid ' + paintDeep + '33}' +
      '.ap-head{background:' + paint + ';color:' + (wm ? '#f6f0e6' : ink) + ';' +
      'padding:16px 18px 14px;display:flex;gap:12px;align-items:center}' +
      '.ap-logo{width:72px;height:32px;object-fit:contain;flex:0 0 auto;' + logoFilter + '}' +
      '.ap-eye{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.78;margin:0 0 4px}' +
      '.ap-title{font-family:Georgia,"Times New Roman",serif;font-size:22px;line-height:1.2;' +
      'font-weight:600;margin:0}' +
      '.ap-body{padding:16px 18px 18px;background:' + wash + '55}' +
      '.ap-lede{margin:0 0 14px;font-size:15px;line-height:1.45;color:' + inkSoft + '}' +
      '.ap-steps{list-style:none;margin:0;padding:0}' +
      '.ap-step{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px;' +
      'font-size:16px;line-height:1.35;color:' + inkSoft + ';opacity:.42}' +
      '.ap-step.ap-active{opacity:1;color:' + ink + ';font-weight:650}' +
      '.ap-step.ap-done{opacity:.92;color:' + ink + '}' +
      '.ap-mark{flex:0 0 1.25rem;width:1.25rem;text-align:center;font-size:15px;' +
      'line-height:1.35;color:' + paintDeep + '}' +
      '.ap-step.ap-done .ap-mark{color:' + (wm ? paint : paintDeep) + '}' +
      '.ap-label{flex:1;min-width:0}' +
      '.ap-foot{margin:14px 0 0;font-size:13px;line-height:1.4;color:' + inkSoft + '}' +
      '@media (min-width:720px){.ap-title{font-size:24px}.ap-step{font-size:17px}}' +
      '</style></head><body data-venue="' + (wm ? 'windmill' : 'eightbells') + '">' +
      '<div class="ap-card" role="status" aria-live="polite" aria-atomic="false">' +
      '<div class="ap-head">' +
      '<img class="ap-logo" src="' + esc(logoUrl) + '" alt="' + esc(logoAlt) + '">' +
      '<div><p class="ap-eye">' + esc(venueName) + '</p>' +
      '<h1 class="ap-title">Arranging your menu</h1></div></div>' +
      '<div class="ap-body">' +
      '<p class="ap-lede">Each step ticks through below. Keep this tab open — Save / Discard opens here when ready.</p>' +
      '<ol class="ap-steps" id="arrangeSteps">' + liHtml + '</ol>' +
      '<p class="ap-foot" id="arrangeSummary">Working…</p>' +
      '</div></div></body></html>'
    );
  }

  function writeReservedWaiting_(w) {
    if (!w) return;
    try {
      w.document.open();
      w.document.write(buildArrangeProgressHtml({ windmill: isWindmillPrint(), active: 0 }));
      w.document.close();
    } catch (eWait) {}
  }

  /**
   * Tick a step on the reserved print tab (phone focus) and/or any listener.
   * index: 0-based step; optional label overrides that step’s text.
   */
  function setArrangeProgress(index, opts) {
    opts = opts || {};
    var steps = ARRANGE_PROGRESS_STEPS;
    var i = index | 0;
    if (i < 0) i = 0;
    if (i >= steps.length) i = steps.length - 1;
    var label = opts.label != null ? String(opts.label) : '';
    var summary = opts.summary != null ? String(opts.summary) : '';
    var done = !!opts.done;

    function paintDoc(doc) {
      if (!doc) return;
      var list = doc.getElementById('arrangeSteps') || doc.querySelector('.ap-steps');
      if (!list) return;
      var items = list.querySelectorAll('[data-step]');
      for (var n = 0; n < items.length; n++) {
        var li = items[n];
        var step = parseInt(li.getAttribute('data-step'), 10);
        if (isNaN(step)) step = n;
        var state = step < i ? 'done' : (step === i ? (done && step === i ? 'done' : 'active') : 'todo');
        if (done && step <= i) state = 'done';
        li.setAttribute('data-state', state);
        li.className = (li.className || '').replace(/\bap-(todo|active|done)\b/g, '').trim();
        li.className = (li.className ? li.className + ' ' : '') + 'ap-step ap-' + state;
        try {
          li.style.opacity = state === 'todo' ? '0.42' : '1';
          li.style.fontWeight = state === 'active' ? '650' : '';
          li.style.color = state === 'todo' ? '' : '#1c1610';
        } catch (eSt) {}
        var mark = li.querySelector('.ap-mark');
        if (mark) {
          mark.textContent = state === 'done' ? '✓' : (state === 'active' ? '●' : '○');
        }
        if (step === i && label) {
          var lab = li.querySelector('.ap-label');
          if (lab) lab.textContent = label;
          else if (!mark) li.textContent = label;
        }
      }
      if (summary) {
        var sum = doc.getElementById('arrangeSummary');
        if (sum) {
          sum.style.display = 'block';
          sum.textContent = summary;
        }
      }
    }

    try {
      if (reservedPrintWin && !reservedPrintWin.closed) {
        paintDoc(reservedPrintWin.document);
      }
    } catch (eRes) {}

    try {
      var overlay = root.document && root.document.getElementById('arrangeOverlay');
      if (overlay) paintDoc(overlay);
    } catch (eOv) {}

    return { index: i, label: label || steps[i], done: done };
  }

  /**
   * Must run in the same turn as the Generate / Print / PDF tap (or Make it fit /
   * history Open). Returns true when a real window was reserved.
   */
  function reservePrintWindow() {
    closeInPagePreview();
    if (reservedPrintWin) {
      try {
        if (!reservedPrintWin.closed) {
          writeReservedWaiting_(reservedPrintWin);
          return true;
        }
      } catch (eAlive) {}
      reservedPrintWin = null;
    }
    var w = null;
    try {
      // Named target reuses one sheet tab instead of stacking blanks on retries.
      w = window.open('', 'EB_MENU_PRINT_PREVIEW');
    } catch (eOpen) {
      w = null;
    }
    if (!w) {
      reservedPrintWin = null;
      return false;
    }
    reservedPrintWin = w;
    writeReservedWaiting_(w);
    return true;
  }

  function storePrintPreviewPayload_(html) {
    var key = 'EB_PRINT_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    try {
      window.__EB_PRINT_PREVIEW_HTML = html;
      sessionStorage.setItem('EB_PRINT_PREVIEW_HTML', html);
      localStorage.setItem(key, html);
      localStorage.setItem('EB_PRINT_PREVIEW_HTML', html);
      localStorage.setItem('EB_PRINT_PREVIEW_KEY', key);
    } catch (e) {}
    var previewUrl;
    try {
      var u = new URL('print-preview.html', window.location.href);
      u.searchParams.set('t', String(Date.now()));
      u.searchParams.set('k', key);
      previewUrl = u.href;
    } catch (e2) {
      previewUrl = 'print-preview.html?t=' + Date.now() + '&k=' + encodeURIComponent(key);
    }
    return { key: key, previewUrl: previewUrl };
  }

  function fillWindowWithPreview_(w, html, previewUrl) {
    if (!w) return false;
    try {
      w.location.href = previewUrl;
      return true;
    } catch (eNav) {}
    try {
      w.document.open();
      w.document.write(html);
      w.document.close();
      return true;
    } catch (eWrite) {}
    return false;
  }

  /** Same-tab fallback when pop-ups are blocked (typical after async arrange). */
  function openPrintHtmlInPage(html) {
    if (!html) return false;
    html = sanitizePrintHtml(html) || html;
    closeInPagePreview();
    releaseReservedPrintWindow();
    var rootEl = document.createElement('div');
    rootEl.id = 'ebInPagePrintPreview';
    rootEl.setAttribute(
      'style',
      'position:fixed;inset:0;z-index:10000;background:#1c1610;'
    );
    var iframe = document.createElement('iframe');
    iframe.setAttribute('title', 'Menu preview');
    iframe.setAttribute(
      'style',
      'border:0;width:100%;height:100%;background:#fff;display:block;'
    );
    rootEl.appendChild(iframe);
    document.body.appendChild(rootEl);
    inPagePreviewRoot = rootEl;
    root.EBMenuPrintCloseInPagePreview = closeInPagePreview;
    try {
      var doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
      if (!doc) throw new Error('no iframe document');
      doc.open();
      doc.write(html);
      doc.close();
      return true;
    } catch (eDoc) {
      // srcdoc keeps parent accessible for Save when contentDocument write fails.
      try {
        iframe.srcdoc = html;
        return true;
      } catch (eSrc) {
        closeInPagePreview();
        return false;
      }
    }
  }

  function openPrintHtml(html) {
    if (!html) return false;
    html = sanitizePrintHtml(html) || html;
    // Phone Chrome often blocks delayed window.open after arrange/Gemini/DOM measure.
    // Prefer a window reserved on the tap; else try a fresh open; else same-page iframe.
    // Never treat a programmatic <a target=_blank> click as success — mobile Chrome
    // can swallow it with no window and no error (Kate’s stuck-after-layout report).
    var stored = storePrintPreviewPayload_(html);
    var previewUrl = stored.previewUrl;

    var reserved = reservedPrintWin;
    reservedPrintWin = null;
    if (reserved) {
      try {
        if (!reserved.closed && fillWindowWithPreview_(reserved, html, previewUrl)) {
          return true;
        }
      } catch (eRes) {}
      try { if (reserved && !reserved.closed) reserved.close(); } catch (eCloseRes) {}
    }

    // Open exactly one tab and keep window.opener (Save needs EBMenuPrint).
    var w = null;
    try { w = window.open(previewUrl, '_blank'); } catch (e4) {}
    if (w) {
      try {
        // Some Android builds return a window stuck on about:blank — nudge it.
        if (!w.location || String(w.location.href || '') === 'about:blank') {
          w.location.href = previewUrl;
        }
      } catch (e5) {}
      return true;
    }
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    try { w = window.open(url, '_blank'); } catch (eBlob) { w = null; }
    if (w) {
      setTimeout(function () {
        try { URL.revokeObjectURL(url); } catch (e6) {}
      }, 120000);
      return true;
    }
    try { URL.revokeObjectURL(url); } catch (e7) {}
    // Same-page preview — works when Chrome blocks all pop-ups after async layout.
    if (openPrintHtmlInPage(html)) return true;
    return false;
  }

  function downloadPrintHtml(entry) {
    if (!entry || !entry.html) return false;
    // iframe embeds (manager.eightbells…) often block <a download>. Opening the
    // printable sheet in a new tab works on phone and PC; staff can Save/Print.
    if (openPrintHtml(entry.html)) return true;
    var name = printFileName(entry.menuName || entry.menuId || 'menu', {
      roman: entry.roman,
      week: entry.week,
      hideDate: entry.hideDate
    }, 'html');
    var blob = new Blob([entry.html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'opener';
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 500);
    return true;
  }

  /**
   * Email a saved sheet via Menu AI Apps Script (MailApp) — one click, no
   * mail-client popup. Defaults to pub@eightbellsbolney.com.
   */
  /**
   * After Print history has the sheet: ask Menu AI to POST Kate’s print PDF
   * and the dish list. Generate / Discard never call this.
   * Resolves { published:true } or { skipped:true, message }. Rejects on a
   * website failure — the sheet is already saved.
   */
  function publishSavedSheet(req) {
    req = req || {};
    var mapper = root.EBMenusPublish;
    if (!mapper || typeof mapper.websiteMenuId !== 'function') {
      return Promise.reject(new Error(
        'Saved in Print history. Website publishing did not run (mapping not loaded).'));
    }
    var menu = { id: req.menuId, name: req.menuName, kind: req.menuKind };
    if (!mapper.websiteMenuId(menu)) {
      return Promise.resolve({
        ok: true,
        published: false,
        skipped: true,
        message: 'This menu is not published to the website.'
      });
    }
    if (!root.EBMenuIngest || typeof root.EBMenuIngest.cloudPost !== 'function') {
      return Promise.reject(new Error(
        'Saved in Print history. Could not reach Menu AI to publish.'));
    }
    var pubVenue = 'eightbells';
    try {
      if (typeof root.EBMenuIngest.getCloudVenue === 'function') {
        pubVenue = root.EBMenuIngest.getCloudVenue() || 'eightbells';
      }
    } catch (eV) { pubVenue = 'eightbells'; }
    if (pubVenue === 'windmill' || req.venue === 'windmill' || printVenueId() === 'windmill') {
      return Promise.resolve({
        ok: true,
        published: false,
        skipped: true,
        message: 'Windmill website publish is not wired yet. The sheet stayed in Print history.'
      });
    }
    return root.EBMenuIngest.cloudPost({
      action: 'publishSavedMenu',
      venue: pubVenue,
      id: req.id,
      menuId: req.menuId,
      menuName: req.menuName || '',
      menuKind: req.menuKind || '',
      title: req.title || req.menuName || '',
      version: req.roman || req.version || '',
      savedAt: req.savedAt || '',
      dishes: req.dishes || [],
      highlights: req.highlights || []
    });
  }

  /**
   * Website publish may need to wait for Print history. If the first Save
   * upload confirmation fails (no-cors / hasPrintHistory lag), Kate still
   * ticked Publish — queue the request and run it once the sheet is confirmed
   * in shared history (including after schedulePendingPrintUploads).
   * Never publish when the tick was off; never publish the same id twice after
   * a successful publish in this page session.
   */
  function clearWebsitePublishTimer_(row) {
    if (row && row.timer) {
      try { clearTimeout(row.timer); } catch (eT) {}
      row.timer = null;
    }
  }

  function notifyWebsitePublish_(row, kind, message) {
    if (!row || typeof row.onStatus !== 'function') return;
    try { row.onStatus(kind, message); } catch (eN) {}
  }

  function websitePublishStatus(id) {
    var row = websitePublishById_[String(id || '')];
    return row ? String(row.status || '') : '';
  }

  function setWebsitePublishWaitMs(ms) {
    var n = Number(ms);
    if (n > 0 && isFinite(n)) websitePublishWaitMs_ = n;
    return websitePublishWaitMs_;
  }

  /** Test hook: replace publishSavedSheet for mocked network. */
  function setWebsitePublishFn(fn) {
    websitePublishFn_ = typeof fn === 'function' ? fn : null;
  }

  function resetWebsitePublishState() {
    Object.keys(websitePublishById_).forEach(function (id) {
      clearWebsitePublishTimer_(websitePublishById_[id]);
    });
    websitePublishById_ = {};
    websitePublishFn_ = null;
    websitePublishWaitMs_ = 3 * 60 * 1000;
    cancelPendingPrintUploads();
  }

  function cancelPendingPrintUploads() {
    if (pendingUploadTimer_) {
      try { clearTimeout(pendingUploadTimer_); } catch (eU) {}
      pendingUploadTimer_ = null;
    }
  }

  function callWebsitePublish_(req) {
    if (websitePublishFn_) return Promise.resolve(websitePublishFn_(req));
    return publishSavedSheet(req);
  }

  function finishWebsitePublishRow_(row, res) {
    if (!row) return res;
    if (res && res.published) {
      row.status = 'published';
      notifyWebsitePublish_(row, 'ok', (res.message) || 'Live on the website');
      return res;
    }
    // Skipped (not set up / not a website menu) — do not retry.
    row.status = 'published';
    notifyWebsitePublish_(row, 'info',
      (res && res.message) || 'Website publishing is not set up yet.');
    return res;
  }

  function failWebsitePublishRow_(row, err) {
    if (!row) return;
    row.status = 'failed';
    var msg = (err && err.message) ? String(err.message) : '';
    notifyWebsitePublish_(row, 'err', msg ||
      'Could not publish this menu to the website. The sheet is still saved in Print history.');
  }

  function runWebsitePublishOnce_(id) {
    var row = websitePublishById_[id];
    if (!row || !row.request) return Promise.resolve(null);
    if (row.status === 'published') {
      return Promise.resolve({ skipped: true, already: true });
    }
    if (row.status === 'publishing') {
      return Promise.resolve({ skipped: true, inFlight: true });
    }
    row.status = 'publishing';
    clearWebsitePublishTimer_(row);
    return callWebsitePublish_(row.request).then(function (res) {
      return finishWebsitePublishRow_(row, res);
    }).catch(function (err) {
      failWebsitePublishRow_(row, err);
      return Promise.reject(err);
    });
  }

  /**
   * After Save from the preview: publish now if Print history already has the
   * sheet, otherwise queue and wait for confirmWebsitePublishReady / settle.
   * onStatus(kind, text) updates the lasting Menus-tab banner (#publishNote).
   */
  function handlePrintSavedForWebsite(info, onStatus) {
    info = info || {};
    if (!info.publish || !info.request || !info.request.id) {
      return Promise.resolve({ skipped: true, reason: 'not_ticked' });
    }
    var id = String(info.request.id);
    var existing = websitePublishById_[id];
    if (existing && existing.status === 'published') {
      return Promise.resolve({ skipped: true, already: true });
    }
    if (existing && existing.status === 'publishing') {
      return Promise.resolve({ skipped: true, inFlight: true });
    }
    var row = {
      request: info.request,
      status: 'pending',
      onStatus: typeof onStatus === 'function' ? onStatus : null,
      timer: null
    };
    websitePublishById_[id] = row;

    var synced = info.cloudSynced !== false && info.source !== 'local';
    if (!synced) {
      notifyWebsitePublish_(row, 'info',
        'Saved on this phone. Waiting for Print history before publishing to the website…');
      row.timer = setTimeout(function () {
        if (!websitePublishById_[id] || websitePublishById_[id] !== row) return;
        if (row.status !== 'pending') return;
        row.status = 'failed';
        row.timer = null;
        notifyWebsitePublish_(row, 'err',
          'Saved on this phone, but the sheet did not reach Print history, so it was not published to the website.');
      }, websitePublishWaitMs_);
      try { schedulePendingPrintUploads(); } catch (eSch) {}
      return Promise.resolve({ waiting: true, id: id });
    }

    notifyWebsitePublish_(row, 'info', 'Publishing to the website…');
    return runWebsitePublishOnce_(id);
  }

  /**
   * Print history confirmed this sheet id (upload verify or hasPrintHistory).
   * Runs a queued website publish at most once.
   */
  function confirmWebsitePublishReady(id) {
    id = String(id || '');
    if (!id) return Promise.resolve(null);
    var row = websitePublishById_[id];
    if (!row) return Promise.resolve(null);
    if (row.status === 'published') {
      return Promise.resolve({ skipped: true, already: true });
    }
    if (row.status === 'publishing') {
      return Promise.resolve({ skipped: true, inFlight: true });
    }
    if (row.status !== 'pending') return Promise.resolve(null);
    notifyWebsitePublish_(row, 'info', 'Publishing to the website…');
    return runWebsitePublishOnce_(id);
  }

  /**
   * After a background flush: for each queued publish, check hasPrintHistory
   * and publish when the sheet is actually fetchable.
   */
  function settlePendingWebsitePublishes_() {
    var ids = Object.keys(websitePublishById_).filter(function (id) {
      var row = websitePublishById_[id];
      return row && row.status === 'pending';
    });
    if (!ids.length) return Promise.resolve();
    var chain = Promise.resolve();
    ids.forEach(function (id) {
      chain = chain.then(function () {
        return historyCloudPost({ action: 'hasPrintHistory', id: id }).then(function (data) {
          if (data && data.exists === true) {
            return confirmWebsitePublishReady(id).catch(function () {});
          }
        }).catch(function () { /* keep waiting */ });
      });
    });
    return chain;
  }

  function emailPrintHtml(entry, opts) {
    opts = opts || {};
    if (!entry || !entry.html) return Promise.reject(new Error('missing_html'));
    var venue = 'eightbells';
    try {
      if (entry.venue) venue = String(entry.venue);
      else if (typeof printVenueId === 'function') venue = printVenueId() || venue;
      else if (root.EBMenuIngest && typeof root.EBMenuIngest.getCloudVenue === 'function') {
        venue = root.EBMenuIngest.getCloudVenue() || venue;
      }
    } catch (eV) { venue = 'eightbells'; }
    if (venue === 'wm' || venue === 'windmillinn') venue = 'windmill';
    var defaultTo = venue === 'windmill'
      ? 'info@windmilllittleworth.com'
      : (HISTORY_EMAIL_DEFAULT || 'pub@eightbellsbolney.com');
    var to = String(opts.to || defaultTo || '').trim();
    var meta = {
      id: entry.id,
      menuId: entry.menuId,
      menuName: entry.menuName,
      roman: entry.roman,
      n: entry.n,
      week: entry.week,
      weekKey: entry.weekKey,
      hideDate: entry.hideDate,
      generatedAt: entry.generatedAt,
      dayKey: entry.dayKey,
      venue: venue,
      html: entry.html
    };
    // POST the HTML with the email action (no separate upload race).
    return historyCloudPost({
      action: 'emailPrintHistory',
      venue: venue,
      to: to,
      entry: meta
    }).then(function (data) {
      return {
        ok: true,
        to: (data && data.to) || to,
        from: data && data.from,
        subject: data && data.subject,
        filename: data && data.filename
      };
    });
  }

  function partyCss() {
    return (
      '.party-page{text-align:center;padding-top:8mm;position:relative}' +
      '.party-logo{width:76px;margin:0 auto 8px;display:block}' +
      '.party-title{font-family:var(--serif);font-size:24px;letter-spacing:.1em;margin:4px 0 6px;font-weight:700}' +
      '.party-prices{font-weight:700;font-size:14px;margin:0 0 14px;letter-spacing:.04em}' +
      '.party-sec{margin:0 0 12px}' +
      '.party-sec .sec-title{margin-bottom:10px}' +
      '.party-dish{margin:0 0 10px;padding:0 14mm}' +
      '.party-dish .desc{text-align:center;padding-right:0;font-style:normal;color:#444}' +
      '.party-notes{font-size:11px;color:#5a534a;margin:14px 12mm 6px;line-height:1.4}' +
      '.party-blurb-heading{font-family:var(--serif);font-size:13pt;font-weight:600;letter-spacing:.04em;line-height:1.35;color:#1e3d28;margin:12px 12mm 8px}' +
      '.party-blurb-subhead{font-family:var(--serif);font-size:12pt;font-weight:600;letter-spacing:.03em;line-height:1.35;color:#1e3d28;margin:12px 12mm 8px}' +
      '.party-blurb-para{font-size:12px;line-height:1.45}' +
      '.party-blurb-text{font-family:var(--sans);font-size:10.5pt;color:#3a342c;margin:10px 14mm 8px;line-height:1.4;font-weight:400}' +
      '.party-blurb-bottom.party-title{font-size:16px;margin-top:14px}' +
      '.party-blurb-bottom.party-blurb-heading{margin-top:16px;font-size:12.5pt}' +
      '.party-blurb-bottom.party-blurb-subhead{margin-top:16px;font-size:11.5pt}' +
      '.party-promos{margin:10px 10mm 4px;text-align:center}' +
      '.party-promo{margin:0 0 8px}' +
      '.party-promo .promo-title{font-size:var(--promo);margin:0 0 2px}' +
      '.party-promo .desc{font-size:var(--desc);margin:0;color:#3a342c}' +
      /* Light occasion flourishes — classy, not cartoon */
      '.party-theme-christmas{box-shadow:inset 0 0 0 1.5px #2f5d3a}' +
      '.party-theme-christmas .party-title,.party-theme-christmas .sec-title{color:#1e3d28}' +
      '.party-theme-christmas .party-prices{color:#6b2b2b}' +
      '.party-theme-christmas .allergy{color:#2f5d3a}' +
      '.party-theme-valentine{box-shadow:inset 0 0 0 1.5px #a85c6a}' +
      '.party-theme-valentine .party-title,.party-theme-valentine .sec-title{color:#6e2c3a}' +
      '.party-theme-valentine .party-prices{color:#8a4050}' +
      '.party-theme-valentine .allergy{color:#8a4050}' +
      '.party-theme-newyear{box-shadow:inset 0 0 0 1.5px #5a534a}' +
      '.party-theme-newyear .party-title{letter-spacing:.18em}' +
      '.party-theme-easter{box-shadow:inset 0 0 0 1.5px #6a7d4e}' +
      '.party-theme-celebration .party-title{letter-spacing:.14em}' +
      '.party-theme-party .party-title{letter-spacing:.12em}'
    );
  }

  root.EBMenuPrint = {
    printVenueId: printVenueId,
    isWindmillPrint: isWindmillPrint,
    build: build,
    planFluidLayout: planFluidLayout,
    typeRange: TYPE_RANGE,
    sandwichesBlock: sandwichesBlock,
    partyOccasion: partyOccasion,
    applyDropInCapacity: applyDropInCapacity_,
    orderDishesForPrint: orderDishesForPrint,
    toRoman: toRoman,
    weekLabel: weekLabel,
    sundayLabel: sundayLabel,
    printSheetLabel: printSheetLabel,
    printFileName: printFileName,
    weekKey: weekKey,
    nextPrintVersion: nextPrintVersion,
    peekPrintVersion: peekPrintVersion,
    commitPrintVersion: commitPrintVersion,
    hydratePrintVersionsFromHistory: hydratePrintVersionsFromHistory,
    wrapGuillotine: wrapGuillotine,
    getLastBuild: getLastBuild,
    savePrintHistory: savePrintHistory,
    listPrintHistory: listPrintHistory,
    listLocalPrintHistory: localListOnly,
    pullPrintHistoryFromCloud: pullPrintHistoryFromCloud,
    syncPrintHistoryToCloud: syncPrintHistoryToCloud,
    schedulePendingPrintUploads: schedulePendingPrintUploads,
    pruneOrphanCloudIndex: pruneOrphanCloudIndex,
    getPrintHistory: getPrintHistory,
    deletePrintHistory: deletePrintHistory,
    groupHistoryByDay: groupHistoryByDay,
    sortHistoryNewest: sortHistoryNewest,
    preserveHistoryGeneratedAt: preserveHistoryGeneratedAt,
    dayLabelFromMs: dayLabelFromMs,
    timeLabelFromMs: timeLabelFromMs,
    openPrintHtml: openPrintHtml,
    openPrintHtmlInPage: openPrintHtmlInPage,
    reservePrintWindow: reservePrintWindow,
    releaseReservedPrintWindow: releaseReservedPrintWindow,
    closeInPagePreview: closeInPagePreview,
    arrangeProgressSteps: arrangeProgressSteps,
    buildArrangeProgressHtml: buildArrangeProgressHtml,
    setArrangeProgress: setArrangeProgress,
    measurePrintFit: measurePrintFit,
    sanitizePrintHtml: sanitizePrintHtml,
    downloadPrintHtml: downloadPrintHtml,
    emailPrintHtml: emailPrintHtml,
    publishSavedSheet: publishSavedSheet,
    handlePrintSavedForWebsite: handlePrintSavedForWebsite,
    confirmWebsitePublishReady: confirmWebsitePublishReady,
    websitePublishStatus: websitePublishStatus,
    setWebsitePublishWaitMs: setWebsitePublishWaitMs,
    setWebsitePublishFn: setWebsitePublishFn,
    resetWebsitePublishState: resetWebsitePublishState,
    cancelPendingPrintUploads: cancelPendingPrintUploads,
    historyCloudUrl: historyCloudUrl,
    measureOppositeColumns: measureOppositeColumns,
    planPromoFill: planPromoFill,
    foodFitsColumnLeftover: foodFitsColumnLeftover,
    planNestInPairLeftover: planNestInPairLeftover,
    canFitFootPromos: canFitFootPromos,
    canFitColumnPromos: canFitColumnPromos,
    isTightListSection: isTightListSection,
    canBalancedSplit: canBalancedSplit,
    promoUnits: promoUnits,
    filterUnusedPromos: filterUnusedPromos,
    uniqueFeaturePanelsHtml: uniqueFeaturePanelsHtml,
    featurePanelTitlesFromHtml: featurePanelTitlesFromHtml,
    venueDayKeyFromMs: venueDayKeyFromMs,
    splitHistoryWindow: splitHistoryWindow,
    isRecentHistoryRow: isRecentHistoryRow,
    printVenueId: printVenueId,
    printHistoryBelongsToVenue: printHistoryBelongsToVenue_
  };
})(typeof window !== 'undefined' ? window : global);
