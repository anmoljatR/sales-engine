(function () {
  'use strict';

  var campaignId = decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  var KEY_STORE = 'vyaparify_campaign_key';
  var state = null;
  var filter = 'all';
  var lastFocus = null; // {assetId, action} so focus returns to the control the user used
  var busy = {};

  var $ = function (id) { return document.getElementById(id); };
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- API ----------
  function key() { return sessionStorage.getItem(KEY_STORE) || ''; }
  function api(method, path, body) {
    return fetch('/v1' + path, {
      method: method,
      headers: {'content-type': 'application/json', authorization: 'Bearer ' + key()},
      body: body === undefined ? undefined : JSON.stringify(body),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var msg = (j.error && j.error.message) || ('Request failed (HTTP ' + r.status + ')');
          if (r.status === 401 || r.status === 403) msg = 'The key was not accepted. Check it and try again.';
          throw new Error(msg);
        }
        return j;
      });
    });
  }

  // ---------- feedback ----------
  function announce(msg) { $('status').textContent = msg; }
  function banner(msg, isErr) {
    var b = $('banner');
    b.hidden = !msg;
    b.textContent = msg || '';
    b.className = 'banner' + (isErr ? ' err' : '');
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, reducedMotion ? 1600 : 2400);
    announce(msg);
  }

  // ---------- helpers ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function svgIcon(d) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('width', '18'); s.setAttribute('height', '18');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.appendChild(p);
    return s;
  }
  var ICON = {
    copy: 'M9 9h10v10H9z M5 15V5h10',
    check: 'M5 12l5 5L20 7',
    down: 'M12 4v12m0 0l-5-5m5 5l5-5M5 20h14',
    open: 'M14 4h6v6M20 4l-9 9M10 6H5v13h13v-5',
    refresh: 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4',
    share: 'M12 3v12m0-12l-4 4m4-4l4 4M5 13v6h14v-6',
  };
  function labelled(btn, icon, text) {
    btn.appendChild(svgIcon(ICON[icon]));
    btn.appendChild(el('span', null, text));
    return btn;
  }

  function copyText(text, what) {
    var done = function () { toast(what + ' copied'); };
    var fail = function () { banner('Copy failed. Select the text and copy it manually.', true); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove();
      ok ? done() : fail();
    }
  }

  // Runs an async action on a control: disables it, sets aria-busy, re-renders on success.
  function act(assetId, action, button, fn, successMsg) {
    var k = assetId + ':' + action;
    if (busy[k]) return;
    busy[k] = true;
    lastFocus = {assetId: assetId, action: action};
    if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
    return Promise.resolve().then(fn).then(function (res) {
      banner('', false);
      if (res && res.id) { state = res; render(); }
      if (successMsg) toast(successMsg);
    }).catch(function (e) {
      banner(e.message, true);
      announce('Error: ' + e.message);
    }).finally(function () {
      busy[k] = false;
      if (button && button.isConnected) { button.disabled = false; button.removeAttribute('aria-busy'); }
    });
  }

  // ---------- rendering ----------
  // Card title: the format, e.g. Reel, Story, Carousel. The platform is shown above it.
  function formatName(a) {
    var p = a.platform || '';
    if (p.indexOf('reel') !== -1) return 'Reel';
    if (p.indexOf('story') !== -1) return 'Story';
    if (p.indexOf('carousel') !== -1) return 'Carousel';
    if (p.indexOf('product-post') !== -1) return 'Product post';
    if (p.indexOf('youtube') === 0) return 'Short';
    if (p.indexOf('pinterest') === 0) return 'Pin';
    if (p.indexOf('whatsapp') === 0) return 'Message';
    if (p.indexOf('seo') === 0) return 'Blog article';
    if (p.indexOf('shoppable') === 0) return 'Shoppable video';
    return a.label;
  }
  function platformName(a) {
    var p = a.platform || '';
    if (p.indexOf('instagram') === 0) return 'Instagram';
    if (p.indexOf('facebook') === 0) return 'Facebook';
    if (p.indexOf('youtube') === 0) return 'YouTube';
    if (p.indexOf('pinterest') === 0) return 'Pinterest';
    if (p.indexOf('whatsapp') === 0) return 'WhatsApp';
    if (p.indexOf('seo') === 0) return 'Blog';
    if (p.indexOf('shoppable') === 0) return 'Player';
    return a.platform;
  }

  // The tag names where this asset goes, so each card reads as a post for a platform.
  // Approval is shown by the Approve and Reject buttons, not by this tag.
  function destinationOf(a) {
    var p = a.platform || '';
    if (p.indexOf('instagram') === 0) return 'Post for Instagram';
    if (p.indexOf('facebook') === 0) return 'Post for Facebook';
    if (p.indexOf('youtube') === 0) return 'Post for YouTube';
    if (p.indexOf('pinterest') === 0) return 'Post for Pinterest';
    if (p.indexOf('whatsapp') === 0) return 'Post for WhatsApp';
    if (p.indexOf('shoppable') === 0) return 'Shoppable player';
    if (p.indexOf('seo') === 0) return 'Blog article';
    return a.label;
  }
  function statusPill(a) {
    return el('span', 'pill pill--dest', formatName(a));
  }

  function ratioOf(a) {
    if (a.kind === 'text') return 'text';
    return a.ratio || '4:5';
  }

  function mediaBlock(a) {
    var box = el('div', 'media');
    box.setAttribute('data-ratio', ratioOf(a));
    if (a.kind === 'video' && a.mediaUrls[0]) {
      var v = document.createElement('video');
      v.src = a.mediaUrls[0]; v.controls = true; v.playsInline = true; v.preload = 'metadata';
      v.setAttribute('aria-label', a.label + ' video');
      box.appendChild(v);
    } else if (a.kind === 'still' && a.mediaUrls.length) {
      if (a.mediaUrls.length > 1) {
        box.classList.add('strip');
        box.removeAttribute('data-ratio');
        a.mediaUrls.forEach(function (u, i) {
          var im = document.createElement('img');
          im.src = u; im.loading = 'lazy'; im.alt = a.label + ', slide ' + (i + 1) + ' of ' + a.mediaUrls.length;
          box.appendChild(im);
        });
      } else {
        var im1 = document.createElement('img');
        im1.src = a.mediaUrls[0]; im1.loading = 'lazy'; im1.alt = a.label + ' image';
        box.appendChild(im1);
      }
    } else if (a.kind === 'player') {
      box.appendChild(el('div', 'placeholder', 'Shoppable player: open it to preview the video with product cards.'));
    } else if (a.kind === 'text') {
      var tm = el('div', 'textmark');
      tm.appendChild(el('strong', null, a.label));
      tm.appendChild(el('span', null, a.kind === 'text' && a.reuse ? 'Message text. Image reused from the Facebook post.' : 'Copy only. No image file.'));
      box.appendChild(tm);
    } else {
      box.appendChild(el('div', 'placeholder', 'Not generated yet.'));
    }
    var tags = el('div', 'tagbar');
    tags.appendChild(statusPill(a));
    box.appendChild(tags);
    return box;
  }

  function downloadButtons(a) {
    var wrap = el('div', 'row-actions');
    a.mediaUrls.forEach(function (u, i) {
      var name = a.kind === 'still' && a.mediaUrls.length > 1 ? 'slide-' + (i + 1) : (a.mediaUrls.length > 1 ? 'file-' + (i + 1) : 'file');
      var b = el('a', 'btn btn--ghost btn--small');
      b.href = u; b.setAttribute('download', '');
      labelled(b, 'down', a.mediaUrls.length > 1 ? 'Download ' + name.replace('-', ' ') : 'Download file');
      b.setAttribute('aria-label', 'Download ' + a.label + (a.mediaUrls.length > 1 ? ' ' + name.replace('-', ' ') : ''));
      wrap.appendChild(b);
    });
    return wrap;
  }

  function card(a) {
    var c = el('article', 'card');
    c.setAttribute('aria-labelledby', 'h-' + a.id);
    c.appendChild(mediaBlock(a));

    var body = el('div', 'body');
    var head = el('div', 'head');
    var titleWrap = el('div');
    titleWrap.appendChild(el('span', 'index', String(a.index).padStart(2, '0') + ' · ' + platformName(a)));
    var h = el('h2', null, formatName(a)); h.id = 'h-' + a.id;
    titleWrap.appendChild(h);
    head.appendChild(titleWrap);
    body.appendChild(head);
    body.appendChild(el('p', 'spec', a.format + (a.ratio ? ' · ' + a.ratio : '') + (a.costUsd ? ' · render $' + a.costUsd.toFixed(3) : '')));

    var details = document.createElement('details');
    details.className = 'copy';
    details.open = true;
    var sum = document.createElement('summary');
    sum.textContent = 'Caption and copy';
    details.appendChild(sum);
    var ta = document.createElement('textarea');
    ta.value = a.primaryText || '';
    ta.id = 'txt-' + a.id;
    ta.setAttribute('aria-label', a.label + ' caption');
    details.appendChild(ta);
    var ra = el('div', 'row-actions');
    var save = el('button', 'btn btn--primary btn--small', 'Save copy');
    save.type = 'button';
    save.addEventListener('click', function () {
      act(a.id, 'save', save, function () {
        return api('PATCH', '/campaigns/' + campaignId + '/assets/' + a.id, {primaryText: ta.value});
      }, 'Copy saved');
    });
    var cp = el('button', 'btn btn--ghost btn--small'); cp.type = 'button';
    labelled(cp, 'copy', 'Copy caption');
    cp.addEventListener('click', function () { copyText(ta.value, 'Caption'); });
    var rc = el('button', 'btn btn--ghost btn--small'); rc.type = 'button';
    labelled(rc, 'refresh', 'New wording');
    rc.setAttribute('aria-label', 'Regenerate wording for ' + a.label + ' (no re-render)');
    rc.addEventListener('click', function () {
      act(a.id, 'copy', rc, function () { return api('POST', '/campaigns/' + campaignId + '/assets/' + a.id + '/regenerate-copy'); }, 'New wording generated');
    });
    ra.appendChild(save); ra.appendChild(cp); ra.appendChild(rc);
    details.appendChild(ra);
    body.appendChild(details);

    body.appendChild(downloadButtons(a));

    var actions = el('div', 'actions');
    var approve = el('button', 'btn btn--ok decision approve');
    approve.type = 'button';
    approve.setAttribute('aria-pressed', String(a.approval === 'approved'));
    labelled(approve, 'check', a.approval === 'approved' ? 'Approved' : 'Approve');
    approve.addEventListener('click', function () {
      var next = a.approval === 'approved' ? 'pending' : 'approved';
      act(a.id, 'decision', approve, function () {
        return api('POST', '/campaigns/' + campaignId + '/assets/' + a.id + '/decision', {decision: next});
      }, next === 'approved' ? a.label + ' approved' : 'Approval removed');
    });
    var reject = el('button', 'btn btn--danger decision reject');
    reject.type = 'button';
    reject.setAttribute('aria-pressed', String(a.approval === 'rejected'));
    reject.textContent = a.approval === 'rejected' ? 'Rejected' : 'Reject';
    reject.addEventListener('click', function () {
      var next = a.approval === 'rejected' ? 'pending' : 'rejected';
      act(a.id, 'decision', reject, function () {
        return api('POST', '/campaigns/' + campaignId + '/assets/' + a.id + '/decision', {decision: next});
      }, next === 'rejected' ? a.label + ' rejected' : 'Rejection removed');
    });
    actions.appendChild(approve); actions.appendChild(reject);

    var regen = el('button', 'btn btn--ghost wide'); regen.type = 'button';
    labelled(regen, 'refresh', 'Regenerate image');
    var canRegen = a.kind === 'still';
    regen.disabled = !canRegen;
    regen.title = canRegen ? '' : 'Video assets reuse the approved video. Regenerate the video from the engine instead.';
    if (!canRegen) regen.setAttribute('aria-describedby', 'regen-note-' + a.id);
    regen.addEventListener('click', function () {
      act(a.id, 'media', regen, function () {
        return api('POST', '/campaigns/' + campaignId + '/assets/' + a.id + '/regenerate-media');
      }, 'Image re-rendering. This takes a minute or two.');
    });
    actions.appendChild(regen);
    var share = el('button', 'btn btn--ghost wide'); share.type = 'button';
    labelled(share, 'share', 'Share');
    share.setAttribute('aria-label', 'Share ' + a.label + ' from this device');
    share.addEventListener('click', function () { shareAsset(a, share); });
    actions.appendChild(share);

    if (!canRegen) {
      var note = el('span', 'sr-only', regen.title); note.id = 'regen-note-' + a.id;
      actions.appendChild(note);
    }
    body.appendChild(actions);

    c.appendChild(body);
    return c;
  }

  // Share through the device share sheet. The person picks the app and sends it.
  // Nothing is posted by this page, and no social account is involved.
  async function shareAsset(a, btn) {
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    try {
      var data = {title: a.label, text: a.primaryText || ''};
      if (navigator.share && navigator.canShare && a.mediaUrls.length) {
        var files = await Promise.all(a.mediaUrls.map(async function (u, i) {
          var r = await fetch(u);
          if (!r.ok) throw new Error('The file could not be loaded.');
          var blob = await r.blob();
          var ext = (u.split('?')[0].split('.').pop() || 'bin');
          return new File([blob], a.platform + '-' + (i + 1) + '.' + ext, {type: blob.type || 'application/octet-stream'});
        }));
        if (navigator.canShare({files: files})) data.files = files;
      }
      if (navigator.share) {
        await navigator.share(data);
        toast(a.label + ' shared');
      } else {
        await copyTextAsync(a.primaryText || '');
        toast('Sharing is not available in this browser. Caption copied; download the file to share it.');
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return; // person closed the share sheet
      banner(e.message || 'Sharing failed. Try again.', true);
    } finally {
      if (btn && btn.isConnected) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
    }
  }

  function copyTextAsync(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return Promise.reject(new Error('Copy is not available here.'));
  }

  // Platform filters for the chip bar. Matching uses the platform id prefix.
  var FILTERS = [
    {key: 'all', test: function () { return true; }},
    {key: 'instagram', test: function (a) { return a.platform.indexOf('instagram') === 0; }},
    {key: 'facebook', test: function (a) { return a.platform.indexOf('facebook') === 0; }},
    {key: 'youtube', test: function (a) { return a.platform.indexOf('youtube') === 0; }},
    {key: 'pinterest', test: function (a) { return a.platform.indexOf('pinterest') === 0; }},
    {key: 'whatsapp', test: function (a) { return a.platform.indexOf('whatsapp') === 0; }},
    {key: 'blog', test: function (a) { return a.platform.indexOf('seo') === 0; }},
    {key: 'player', test: function (a) { return a.platform.indexOf('shoppable') === 0; }}
  ];

  function counts(assets) {
    return {
      all: assets.length,
      pending: assets.filter(function (a) { return a.approval === 'pending'; }).length,
      approved: assets.filter(function (a) { return a.approval === 'approved'; }).length,
      rejected: assets.filter(function (a) { return a.approval === 'rejected'; }).length,
    };
  }

  function render() {
    if (!state) return;
    var c = counts(state.assets);
    $('title').textContent = 'Product campaign review';
    $('meta').textContent = c.approved + ' of ' + c.all + ' approved · ' + state.assets.length + ' assets · status ' + state.status +
      (state.costUsd ? ' · render cost $' + state.costUsd.toFixed(3) : '');
    FILTERS.forEach(function (f) {
      $('c-' + f.key).textContent = state.assets.filter(f.test).length;
      var t = $('tab-' + f.key);
      t.setAttribute('aria-selected', String(filter === f.key));
      t.tabIndex = filter === f.key ? 0 : -1;
    });
    var grid = $('main');
    grid.innerHTML = '';
    var active = FILTERS.filter(function (f) { return f.key === filter; })[0] || FILTERS[0];
    var shown = state.assets.filter(active.test);
    if (!shown.length) grid.appendChild(el('p', 'spec', 'No assets in this view.'));
    shown.forEach(function (a) { grid.appendChild(card(a)); });
    restoreFocus();
    announce(c.approved + ' of ' + c.all + ' assets approved.');
  }

  function restoreFocus() {
    if (!lastFocus) return;
    var cards = document.querySelectorAll('#main .card');
    var target = null;
    cards.forEach(function (card) {
      var h = card.querySelector('h2');
      if (h && h.id === 'h-' + lastFocus.assetId) target = card;
    });
    if (!target) return;
    var focusMap = {decision: '.decision.approve', copy: 'button[aria-label^="Regenerate"]', save: 'button.btn.primary', media: 'button[aria-label]'};
    var sel2 = focusMap[lastFocus.action];
    var btn = sel2 ? target.querySelector(sel2) : null;
    if (btn && !btn.disabled) btn.focus({preventScroll: true});
  }

  // ---------- panels ----------
  function openPanel(title, build) {
    var p = $('panel');
    $('panelTitle').textContent = title;
    var body = $('panelBody');
    body.innerHTML = '';
    build(body);
    p.hidden = false;
    $('scrim').hidden = false;
    $('panelClose').focus();
  }
  function closePanel() { $('panel').hidden = true; $('scrim').hidden = true; }

  function showCalendar() {
    api('GET', '/campaigns/' + campaignId + '/calendar').then(function (r) {
      openPanel('Suggested 7-day schedule', function (b) {
        b.appendChild(el('p', 'spec', 'For manual posting. Nothing is published automatically.'));
        var ol = el('ol', 'schedule');
        r.plan.forEach(function (x) {
          var li = el('li');
          li.appendChild(el('time', null, 'Day ' + x.day + ' · ' + x.date + ' · ' + x.time));
          var d = el('div');
          d.appendChild(el('strong', null, x.platform.replace(/-/g, ' ')));
          d.appendChild(el('div', 'spec', 'Status: ' + x.status));
          li.appendChild(d); ol.appendChild(li);
        });
        b.appendChild(ol);
      });
    }).catch(function (e) { banner(e.message, true); });
  }

  function showExport() {
    api('GET', '/campaigns/' + campaignId + '/export').then(function (r) {
      openPanel('Approved package (' + r.items.length + ')', function (b) {
        b.appendChild(el('p', 'spec', r.note));
        var pre = el('pre', 'json', JSON.stringify(r, null, 2));
        b.appendChild(pre);
        var dl = el('button', 'btn btn--primary'); dl.type = 'button';
        labelled(dl, 'down', 'Download package (JSON)');
        dl.addEventListener('click', function () {
          var blob = new Blob([JSON.stringify(r, null, 2)], {type: 'application/json'});
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = r.campaignId + '.json'; a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        });
        b.appendChild(dl);
      });
    }).catch(function (e) { banner(e.message, true); });
  }

  // ---------- wiring ----------
  function load() {
    if (!key()) {
      $('title').textContent = 'Campaign review';
      $('meta').textContent = 'Enter the merchant API key to load the ten assets.';
      $('key').focus();
      return;
    }
    api('GET', '/campaigns/' + campaignId).then(function (c) { state = c; $('storageNotice').textContent = c.storageNotice || ''; $('storageNotice').hidden = !c.storageNotice; banner('', false); render(); })
      .catch(function (e) { banner(e.message, true); });
  }

  $('keyForm').addEventListener('submit', function (e) {
    e.preventDefault();
    sessionStorage.setItem(KEY_STORE, $('key').value.trim());
    $('key').value = '';
    load();
  });

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { filter = t.dataset.filter; render(); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      tabs[n].focus(); tabs[n].click();
    });
  });

  $('calendarBtn').addEventListener('click', showCalendar);
  $('exportBtn').addEventListener('click', showExport);
  $('panelClose').addEventListener('click', closePanel);
  $('scrim').addEventListener('click', closePanel);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('panel').hidden) closePanel(); });

  var back = $('backBtn');
  if (back) back.addEventListener('click', function () {
    if (history.length > 1) history.back(); else location.href = '/';
  });

  load();
})();
