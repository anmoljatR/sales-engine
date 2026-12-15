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
    body.appendChild(when([a.platform]));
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
    actions.appendChild(approve);
 actions.appendChild(reject);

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
  var VIDEO = ['instagram-reel', 'facebook-reel', 'youtube-short', 'shoppable-video'];
  function kindOf(platform) {
    if (VIDEO.indexOf(platform) >= 0) return 'video';
    return platform === 'instagram-carousel' ? 'carousel' : 'post';
  }
  var FILTERS = ['all', 'video', 'carousel', 'post'].map(function (key) {
    return {key: key, test: function (a) { return key === 'all' || kindOf(a.platform) === key; }};
  });
  // What the view is showing: the campaign's own assets, or one template's content.
  var source = 'latest';
  var schedule = {};
  var NAMES = {
    'instagram-reel': 'Instagram Reel', 'facebook-reel': 'Facebook Reel', 'youtube-short': 'YouTube Short', 'shoppable-video': 'Shoppable Video',
    'instagram-carousel': 'Instagram Carousel', 'instagram-post': 'Instagram Post', 'instagram-story': 'Instagram Story',
    'facebook-product-post': 'Facebook Post', 'pinterest-pin': 'Pinterest Pin', 'whatsapp-campaign': 'WhatsApp', 'seo-shopping-blog': 'Blog cover'
  };
  var FORMAT_PLATFORM = {'facebook-post': 'facebook-product-post', 'whatsapp-creative': 'whatsapp-campaign', 'blog-cover': 'seo-shopping-blog'};
  // "For <platform> / post on <date>" marks, one per platform.
  function when(platforms) {
    var list = el('ul', 'when');
    platforms.forEach(function (p) {
      var li = el('li'); li.appendChild(el('span', 'mark mark--' + p.split('-')[0], NAMES[p] || p));
      var s = schedule[p];
      li.appendChild(el('time', null, s ? 'Post on ' + new Date(s.date + 'T00:00:00Z').toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'}) + ' \u00b7 ' + s.time : 'No date'));
      list.appendChild(li);
    });
    return list;
  }
  function templateItems(t) {
    var items = [];
    if (t.preview && t.preview.videoUrl) items.push({platforms: VIDEO, platform: 'instagram-reel', title: 'Reel & Video', video: t.preview.videoUrl, poster: t.preview.imageUrl, files: [t.preview.videoUrl]});
    var assets = (t.marketing && t.marketing.assets) || [];
    var slides = assets.filter(function (a) { return a.format === 'instagram-carousel'; });
    if (slides.length) items.push({platforms: ['instagram-carousel'], platform: 'instagram-carousel', title: 'Carousel \u00b7 ' + slides.length + ' slides', files: slides.map(function (a) { return a.url; })});
    assets.forEach(function (a) {
      if (a.format === 'instagram-carousel') return;
      var p = FORMAT_PLATFORM[a.format] || a.format;
      items.push({platforms: [p], platform: p, title: NAMES[p], files: [a.url]});
    });
    return items;
  }
  function templateCard(t, item) {
    var c = el('article', 'card');
    var box = el('div', item.files.length > 1 ? 'media strip' : 'media');
    if (item.video) {
      var v = document.createElement('video'); v.src = item.video; if (item.poster) v.poster = item.poster;
      v.controls = true; v.playsInline = true; v.preload = 'none'; box.setAttribute('data-ratio', '9:16'); box.appendChild(v);
    } else item.files.forEach(function (u, i) {
      var im = document.createElement('img'); im.src = u; im.loading = 'lazy'; im.alt = item.title + (item.files.length > 1 ? ', slide ' + (i + 1) : ''); box.appendChild(im);
    });
    c.appendChild(box);
    var body = el('div', 'body');
    var head = el('div', 'head'); head.appendChild(el('span', 'index', t.code + ' \u00b7 ' + t.name)); head.appendChild(el('h2', null, item.title));
    body.appendChild(head); body.appendChild(when(item.platforms));
    var row = el('div', 'row-actions');
    item.files.forEach(function (u, i) {
      var link = el('a', 'btn btn--ghost btn--small', item.files.length > 1 ? 'Slide ' + (i + 1) + ' \u2193' : 'Download'); link.href = u; link.setAttribute('download', ''); row.appendChild(link);
    });
    body.appendChild(row); c.appendChild(body);
    if (t.captions) {
      item.platforms.forEach(function (p) { body.appendChild(captionBlock(t, p)); });
      if (item.video && t.cues && t.cues.length) shoppable(box, t);
    }
    return c;
  }
  function captionBlock(t, platform) {
    var d = el('details', 'copy');
    d.appendChild(el('summary', null, (platform === 'seo-shopping-blog' ? 'Blog article' : 'Caption') + ' \u00b7 ' + (NAMES[platform] || platform)));
    var area = document.createElement('textarea'); area.readOnly = true; area.value = t.captions[platform] || ''; d.appendChild(area);
    var row = el('div', 'row-actions');
    var copy = el('button', 'btn btn--ghost btn--small', 'Copy text'); copy.type = 'button'; copy.addEventListener('click', function () { copyText(area.value, 'Caption'); });
    var link = el('a', 'btn btn--ghost btn--small', 'Product link \u2197'); link.href = t.links[platform]; link.target = '_blank'; link.rel = 'noopener noreferrer';
    row.appendChild(copy); row.appendChild(link); d.appendChild(row);
    return d;
  }
  // Preview of the shoppable video: the real product card appears at the template's cue time.
  function shoppable(box, t) {
    var video = box.querySelector('video'), cue = t.cues[0];
    var tag = el('a', 'shoptag'); tag.href = t.links['shoppable-video']; tag.target = '_blank'; tag.rel = 'noopener noreferrer'; tag.hidden = true;
    tag.appendChild(el('strong', null, t.productCard.name)); tag.appendChild(el('span', null, t.productCard.price + ' \u00b7 Shop \u2197'));
    video.addEventListener('timeupdate', function () { tag.hidden = !(video.currentTime >= cue.startSec && video.currentTime <= cue.endSec + 0.1); });
    box.appendChild(tag);
  }

  function counts(assets) {
    return {
      all: assets.length,
      pending: assets.filter(function (a) { return a.approval === 'pending'; }).length,
      approved: assets.filter(function (a) { return a.approval === 'approved'; }).length,
      rejected: assets.filter(function (a) { return a.approval === 'rejected'; }).length,
    };
  }

  function renderSource() {
    var select = $('source'), current = source;
    select.replaceChildren();
    [['latest', 'All templates (latest)']].concat(templateOptions.map(function (t) { return [t.id, t.code + ' v' + (t.version || '1.0') + ' \u00b7 ' + t.name]; })).forEach(function (o) {
      var option = el('option', null, o[1]); option.value = o[0]; select.appendChild(option);
    });
    var older = el('option', null, 'Older campaign assets'); older.value = 'campaign'; select.appendChild(older);
    select.value = current;
  }
  function render() {
    if (!state) return;
    var template = templateOptions.filter(function (t) { return t.id === source; })[0];
    var items = template ? templateItems(template) : state.assets;
    if (source === 'latest') {
      // Every template's content, most recently generated first.
      var made = function (t) { return (t.marketing && t.marketing.createdAt) || ''; };
      items = [];
      templateOptions.slice().sort(function (a, b) { return made(b).localeCompare(made(a)); }).forEach(function (t) {
        templateItems(t).forEach(function (item) { item.template = t; items.push(item); });
      });
    }
    $('assetTotal').textContent = items.length;
    var c = counts(state.assets);
    $('title').textContent = 'Product campaign review';
    $('meta').textContent = c.approved + ' of ' + c.all + ' approved · ' + state.assets.length + ' assets · status ' + state.status +
      (state.costUsd ? ' · render cost $' + state.costUsd.toFixed(3) : '');
    FILTERS.forEach(function (f) {
      $('c-' + f.key).textContent = items.filter(f.test).length;
      var t = $('tab-' + f.key);
      t.setAttribute('aria-selected', String(filter === f.key));
      t.tabIndex = filter === f.key ? 0 : -1;
    });
    var grid = $('main');
    grid.innerHTML = '';
    var active = FILTERS.filter(function (f) { return f.key === filter; })[0] || FILTERS[0];
    var shown = items.filter(active.test);
    var tools = $('templateTools');
    tools.replaceChildren();
    if (template) tools.appendChild(marketingSection(template));
    document.querySelector('.toolbar').hidden = $('publishNote').hidden = source !== 'campaign';
    if (!shown.length) grid.appendChild(el('p', 'spec', 'No assets in this view.'));
    shown.forEach(function (a) { grid.appendChild(source === 'campaign' ? card(a) : templateCard(a.template || template, a)); });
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
    api('GET', '/campaigns/' + campaignId).then(function (c) { state = c; $('keyForm').hidden = true; loadTemplateOptions(); $('storageNotice').textContent = c.storageNotice || ''; $('storageNotice').hidden = !c.storageNotice; banner('', false); render(); })
      .catch(function (e) { $('keyForm').hidden = false; banner(e.message, true); });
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

  var templateOptions = [];
  var templateTimer;
  var templateDrafts = {};
  function loadTemplateOptions() {
    clearTimeout(templateTimer);
    var active=document.activeElement;
    if(active&&active.closest('#templateGrid')&&/INPUT|SELECT/.test(active.tagName)) {templateTimer=setTimeout(loadTemplateOptions,5000);return Promise.resolve();}
    if(Array.prototype.some.call(document.querySelectorAll('#templateGrid video'),function(v){return !v.paused;})){templateTimer=setTimeout(loadTemplateOptions,5000);return Promise.resolve();}
    return api('GET','/campaigns/'+campaignId+'/templates').then(async function(result){
      // A completed local review remains available while an older server is running.
      // Once the backend loads F09, its normal authenticated records take precedence.
      if(!result.templates.some(function(t){return t.id==='minimalist-perfection';})) {
        try {var response=await fetch('/files/f09/studio-preview.json',{cache:'no-store'});if(response.ok){var local=await response.json();if(local.campaignId===campaignId)result.templates.unshift(local);}}catch(e){}
      }
      templateOptions=result.templates;
      renderClaude(result.claude);
      var first=!Object.keys(schedule).length;schedule=result.schedule||{};renderSource();
      var playing=Array.prototype.some.call(document.querySelectorAll('#main video'),function(v){return !v.paused;});
      if(first||(source!=='campaign'&&!playing))render();
      var grid=$('templateGrid'); grid.replaceChildren();
      templateOptions.forEach(function(t){
        var card=el('article','template-card');card.dataset.eligible=String(t.eligible);
        var art=el('div','template-art');
        if(t.preview&&t.preview.videoUrl){var v=document.createElement('video');v.controls=true;v.preload='none';v.src=t.preview.videoUrl;if(t.preview.imageUrl)v.poster=t.preview.imageUrl;v.setAttribute('playsinline','');art.appendChild(v);}else{var code=el('span','',t.code);art.appendChild(code);}
        card.appendChild(art);var body=el('div','template-body');
        body.appendChild(el('span','template-badge',t.preview?t.preview.status.toUpperCase():t.eligible?'ELIGIBLE · AWAITING PREVIEW':'UNAVAILABLE · ASSETS NEEDED'));
        body.appendChild(el('h3','',t.code+' — '+t.name));
        body.appendChild(el('p','template-metrics','Version '+(t.version||'1.0')+' · '+(t.preview&&t.preview.approvedAt?'Approved':'Not approved')));
        if(t.assessment)body.appendChild(el('p','','Creative quality: '+t.assessment));
        (t.merchantChecks||[]).forEach(function(c){body.appendChild(el('p','template-check','Verify before publishing: '+c));});body.appendChild(el('p','',t.objective));body.appendChild(el('p','',t.story));
        if(!t.eligible)body.appendChild(el('p','',t.reasons.join(' ')));
        var details=el('details');details.appendChild(el('summary','','Asset requirements'));details.appendChild(el('p','','Required: '+t.mandatory.join('; ')));details.appendChild(el('p','','Optional: '+t.optional.join('; ')));body.appendChild(details);
        function input(label,value,max){var l=el('label','',label);var x=document.createElement('input');x.value=value;x.maxLength=max;x.disabled=!t.eligible||t.readOnly;l.appendChild(x);body.appendChild(l);return x;}
        var copy=(templateDrafts[t.id]&&templateDrafts[t.id].copy)||(t.preview&&t.preview.copy)||result.defaultCopy||{};
        var headline=input('Hook / headline',copy.headline||'',60);
        var sub=input('Supporting line',copy.subheadline||'',120);
        if(['cinematic-reveal','direct-sales','fashion-editorial','colour-symphony','luxury-editorial','crafted-perfection','festive-edit','lifestyle-edit'].includes(t.id))sub.parentElement.hidden=true;
        var cta=input('Purchase CTA',copy.cta||'Shop now',30);
        var label=el('label','','Duration');var duration=document.createElement('select');t.durations.forEach(function(d){var o=document.createElement('option');o.value=d;o.textContent=d+' seconds';o.selected=d===(templateDrafts[t.id]?templateDrafts[t.id].durationSeconds:t.preview?t.preview.durationSeconds:15);duration.appendChild(o);});duration.disabled=!t.eligible||t.readOnly;label.appendChild(duration);body.appendChild(label);
        var actions=el('div','template-actions');var generate=el('button','btn btn--primary',t.preview?'Regenerate draft':'Generate preview');generate.type='button';generate.disabled=!t.eligible||t.readOnly||!!(t.preview&&['queued','preparing','rendering','uploading'].includes(t.preview.status));
        generate.addEventListener('click',function(){generate.disabled=true;$('templateStatus').textContent='Queuing '+t.name+'…';api('POST','/campaigns/'+campaignId+'/template-previews',{templateId:t.id,durationSeconds:Number(duration.value),copy:{headline:headline.value,subheadline:sub.value,cta:cta.value}}).then(function(){delete templateDrafts[t.id];return loadTemplateOptions();}).catch(function(e){$('templateStatus').textContent=e.message;generate.disabled=false;});});actions.appendChild(generate);
        var approve=el('button','btn','Approve preview');approve.type='button';approve.disabled=!t.preview||t.preview.status!=='completed'||!!templateDrafts[t.id];approve.addEventListener('click',function(){approve.disabled=true;api('POST','/previews/'+t.preview.id+'/approve',{}).then(loadTemplateOptions).catch(function(e){$('templateStatus').textContent=e.message;});});actions.appendChild(approve);
        if(t.id==='minimalist-perfection') {
          approve.hidden=true;
          var complete=el('button','btn','Approve complete F09 campaign');complete.type='button';
          complete.disabled=t.readOnly||!t.preview||!t.marketing||![t.preview.status,t.marketing.status].every(function(s){return ['completed','approved'].includes(s);})||!!templateDrafts[t.id]||(t.preview.status==='approved'&&t.marketing.status==='approved');
          complete.addEventListener('click',async function(){complete.disabled=true;try{for(var p of [t.preview,t.marketing])if(p.status==='completed')await api('POST','/previews/'+p.id+'/approve',{});await loadTemplateOptions();}catch(e){banner(e.message,true);complete.disabled=false;}});
          actions.appendChild(complete);if(t.readOnly)body.appendChild(el('p','spec','Completed campaign ready to review. Approval and regeneration controls become available after the server restarts; you can also give campaign approval in the conversation.'));
          var pack=el('a','btn btn--ghost','Full campaign & music');pack.href='/files/f09/campaign.html';pack.target='_blank';actions.appendChild(pack);
        }
        [headline,sub,cta,duration].forEach(function(x){x.addEventListener('input',function(){templateDrafts[t.id]={copy:{headline:headline.value,subheadline:sub.value,cta:cta.value},durationSeconds:Number(duration.value)};approve.disabled=true;if(t.id==='minimalist-perfection'&&complete)complete.disabled=true;$('templateStatus').textContent='Inputs changed. Regenerate this draft before approving.';});});
        body.appendChild(actions);
        if(t.preview&&t.preview.videoUrl){var full=el('a','','Open full preview ↗');full.href=t.preview.videoUrl;full.target='_blank';full.rel='noopener';var fullRow=el('p');fullRow.appendChild(full);body.appendChild(fullRow);}
        (result.destinations||[]).slice(0,t.id==='colour-collection'?7:1).forEach(function(p){var a=el('a','',p.name+' ↗');a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';var link=el('p');link.appendChild(a);body.appendChild(link);});
        if(t.preview&&t.preview.error)body.appendChild(el('p','',t.preview.error.message));
        if(t.preview&&t.preview.metrics){var m=t.preview.metrics;body.appendChild(el('p','template-metrics',m.imported?'Rendered offline - '+(m.outputBytes/1048576).toFixed(2)+' MB':'Render '+(m.renderMs/1000).toFixed(1)+' s - '+(m.outputBytes/1048576).toFixed(2)+' MB'));}
        var posts=el('button','btn btn--ghost btn--small','See posts and dates');posts.type='button';posts.addEventListener('click',function(){source=t.id;filter='all';renderSource();render();showView('assets');window.scrollTo(0,0);});actions.appendChild(posts);
        fold(t, body);
        card.appendChild(body);grid.appendChild(card);
      });
      var busy=templateOptions.some(function(t){return [t.preview,t.marketing].some(function(x){return x&&['queued','preparing','rendering','uploading'].includes(x.status);});});
      $('generateTemplates').disabled=busy||!templateOptions.some(function(t){return t.eligible&&!t.preview;});
      $('templateStatus').textContent=templateOptions.filter(function(t){return t.eligible;}).length+' of '+templateOptions.length+' templates eligible. '+(busy?'Rendering drafts…':'Review each preview before approval.');
      if(busy)templateTimer=setTimeout(loadTemplateOptions,5000);
    }).catch(function(e){$('templateStatus').textContent=e.message;});
  }
  // Text from the Claude API: shown for editing, used only after approval.
  var claudeShown = null;
  function renderClaude(c) {
    var box = $('claudePanel'); if (!c) return;
    var s = c.suggestion, stamp = (s ? s.createdAt + (s.appliedAt || '') : 'none') + c.available;
    if (stamp === claudeShown) return;
    claudeShown = stamp; box.hidden = false; box.replaceChildren();
    box.appendChild(el('h3', null, 'Write with Claude'));
    box.appendChild(el('p', 'spec', c.available ? 'Claude Haiku 5.5 writes headlines from your verified product facts. Nothing is used until you approve it. F07 is locked and keeps its text.' : 'No API key yet. Add ANTHROPIC_API_KEY to .env.local and restart the server.'));
    var run = el('button', 'btn btn--primary btn--small', s ? 'Write again' : 'Write with Claude'); run.type = 'button'; run.disabled = !c.available;
    run.addEventListener('click', function () {
      run.disabled = true; run.textContent = 'Asking Claude\u2026';
      api('POST', '/campaigns/' + campaignId + '/claude-copy').then(function () { claudeShown = null; return loadTemplateOptions(); }).catch(function (e) { banner(e.message, true); run.disabled = false; run.textContent = 'Write with Claude'; });
    });
    box.appendChild(run);
    if (!s) return;
    var p = s.proof;
    box.appendChild(el('p', 'claude-proof', 'From the Claude API \u00b7 model ' + p.model + ' \u00b7 request ' + p.requestId + ' \u00b7 ' + p.inputTokens + ' tokens in, ' + p.outputTokens + ' out \u00b7 $' + p.costUsd.toFixed(6)));
    s.rejected.forEach(function (r) { box.appendChild(el('p', 'template-check', 'Rejected ' + r.name + ': ' + r.reason)); });
    var list = el('div', 'claude-fields'), inputs = {};
    Object.keys(s.fields).forEach(function (name) {
      var label = el('label', null, name.replace(/([A-Z])/g, ' $1').toLowerCase());
      var area = document.createElement('textarea'); area.value = s.fields[name].split('|').join('\n'); area.rows = s.fields[name].split('|').reduce(function (n, line) { return n + Math.max(1, Math.ceil(line.length / 26)); }, 0);
      inputs[name] = area; label.appendChild(area); list.appendChild(label);
    });
    // A rejected line gets an empty-or-prefilled box with its limit, so it can be fixed here.
    s.rejected.forEach(function (r) {
      var label = el('label', 'refused', r.name.replace(/([A-Z])/g, ' $1').toLowerCase() + (r.max ? ' (up to ' + r.max + ' characters' + (r.lines > 1 ? ' a line, ' + r.lines + ' lines' : '') + ')' : ' (fix this)'));
      var area = document.createElement('textarea'); area.value = (r.value || '').split('|').join('\n'); area.placeholder = 'Type a shorter line, or leave empty to keep the old one';
      inputs[r.name] = area; label.appendChild(area); list.appendChild(label);
    });
    box.appendChild(list);
    var ok = el('button', 'btn btn--ok btn--small', s.appliedAt ? 'Saved. Regenerate a template to see it' : 'Approve and use this text'); ok.type = 'button'; ok.disabled = !!s.appliedAt;
    list.addEventListener('input', function () { ok.disabled = false; ok.textContent = 'Approve and use this text'; });
    ok.addEventListener('click', function () {
      ok.disabled = true;
      var fields = {}; Object.keys(inputs).forEach(function (n) { fields[n] = inputs[n].value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).join('|'); });
      api('POST', '/campaigns/' + campaignId + '/claude-copy/apply', {fields: fields}).then(function () { claudeShown = null; return loadTemplateOptions(); }).catch(function (e) { banner(e.message, true); ok.disabled = false; });
    });
    box.appendChild(ok);
  }
  // Which folded panels are open, so a status refresh does not close them.
  var openPanels = {};
  function panel(t, key, label, nodes) {
    var d = el('details', 'fold'); d.open = !!openPanels[t.id + key];
    d.appendChild(el('summary', '', label));
    nodes.forEach(function (n) { d.appendChild(n); });
    d.addEventListener('toggle', function () { openPanels[t.id + key] = d.open; });
    return d;
  }
  function fold(t, body) {
    var about = [], edit = [], formats = null;
    var actions = body.querySelector('.template-actions');
    Array.prototype.slice.call(body.children).forEach(function (n) {
      if (n === formats || n === actions || /^(SPAN|H3)$/.test(n.tagName) || n.textContent.indexOf('Version ') === 0) return;
      if (n.tagName === 'LABEL') edit.push(n); else about.push(n);
    });
    var checks = (t.merchantChecks || []).length;
    body.appendChild(actions);
    body.appendChild(panel(t, 'edit', 'Edit text and duration', edit));
    body.appendChild(panel(t, 'about', 'Details' + (checks ? ' · ' + checks + ' to verify' : ''), about));
  }
  // Templates and campaign assets are separate views of the same page.
  function showView(name) {
    ['templates', 'assets'].forEach(function (v) {
      $('view-' + v).hidden = v !== name;
      $('show-' + v).setAttribute('aria-pressed', String(v === name));
    });
  }
  $('show-templates').addEventListener('click', function () { showView('templates'); });
  $('show-assets').addEventListener('click', function () { showView('assets'); });
  // Generate and approve one template's static formats; they are listed below by filter.
  function marketingSection(t) {
    var box = el('div', 'formats'); var m = t.marketing;
    var working = !!(m && ['queued', 'preparing', 'rendering', 'uploading'].indexOf(m.status) >= 0);
    box.appendChild(el('span', 'spec', 'Formats: ' + (m ? (m.approvedAt ? 'approved' : m.status === 'completed' ? 'awaiting your approval' : m.status) : 'not generated')));
    var go = el('button', 'btn btn--ghost btn--small', m ? 'Regenerate formats' : 'Generate formats'); go.type = 'button'; go.disabled = !t.eligible || t.readOnly || working;
    go.addEventListener('click', function () { go.disabled = true; api('POST', '/campaigns/' + campaignId + '/template-formats', {templateId: t.id, copy: (t.preview && t.preview.copy) || {}}).then(loadTemplateOptions).catch(function (e) { banner(e.message, true); go.disabled = false; }); });
    box.appendChild(go);
    var ok = el('button', 'btn btn--primary btn--small', 'Approve formats'); ok.type = 'button'; ok.disabled = !m || m.status !== 'completed';
    ok.addEventListener('click', function () { ok.disabled = true; api('POST', '/previews/' + m.id + '/approve', {}).then(loadTemplateOptions).catch(function (e) { banner(e.message, true); }); });
    if(t.id!=='minimalist-perfection')box.appendChild(ok);else box.appendChild(el('p','spec','Review video and posts together, then use Approve complete F09 campaign in Templates.'));
    if (m && m.error) box.appendChild(el('span', 'spec', m.error.message));
    return box;
  }
  $('source').addEventListener('change', function () { source = this.value; render(); });
  $('generateTemplates').addEventListener('click',async function(){
    this.disabled=true;
    try {for(var t of templateOptions.filter(function(t){return t.eligible&&!t.preview;})){await api('POST','/campaigns/'+campaignId+'/template-previews',{templateId:t.id,durationSeconds:t.durations.indexOf(15)>=0?15:t.durations[t.durations.length-1],copy:{headline:state.productName?state.productName.slice(0,60):'Discover the details',cta:'Shop now'}});}await loadTemplateOptions();}
    catch(e){$('templateStatus').textContent=e.message;this.disabled=false;}
  });
  load();
})();
