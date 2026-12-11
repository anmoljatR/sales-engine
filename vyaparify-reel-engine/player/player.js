/* Shoppable video player.
 *
 * Loads /v1/public/videos/:contentId/manifest, plays the video, and shows the
 * product card whose cue window contains the current time. Variant choice is
 * reflected in the Buy Now link, which goes through /r/... so every click is
 * attributed to the video before the shopper reaches checkout.
 *
 * Events (dispatched on window, for analytics):
 *   vyaparify:impression  {contentId, productId}
 *   vyaparify:buy-click   {contentId, productId, variantId}
 */
(function () {
  'use strict';

  var contentId = decodeURIComponent(window.location.pathname.split('/').filter(Boolean).pop() || '');
  var els = {
    video: document.getElementById('video'),
    tap: document.getElementById('tap'),
    status: document.getElementById('status'),
    playBtn: document.getElementById('playBtn'),
    muteBtn: document.getElementById('muteBtn'),
    progress: document.getElementById('progress'),
    progressFill: document.getElementById('progressFill'),
    tray: document.getElementById('tray'),
    card: document.getElementById('card'),
    cardImg: document.getElementById('cardImg'),
    cardName: document.getElementById('cardName'),
    cardPrice: document.getElementById('cardPrice'),
    cardCompare: document.getElementById('cardCompare'),
    cardVariants: document.getElementById('cardVariants'),
    buyLink: document.getElementById('buyLink'),
    cardClose: document.getElementById('cardClose'),
  };

  var manifest = null;
  var activeCue = null; // index into manifest.cues
  var dismissedCue = null;
  var impressionsSent = {};
  var selectedVariant = null;

  function setStatus(text) {
    if (!text) {
      els.status.hidden = true;
      return;
    }
    els.status.hidden = false;
    els.status.textContent = text;
  }

  function fmtTime(s) {
    if (!isFinite(s)) return '0:00';
    var m = Math.floor(s / 60);
    var r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  function togglePlay() {
    if (els.video.paused) {
      els.video.play().catch(function () {
        setStatus('Tap again to play');
      });
    } else {
      els.video.pause();
    }
  }

  function syncPlayButton() {
    var playing = !els.video.paused && !els.video.ended;
    els.playBtn.textContent = playing ? 'Pause' : 'Play';
    els.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function syncMuteButton() {
    els.muteBtn.textContent = els.video.muted ? 'Unmute' : 'Mute';
    els.muteBtn.setAttribute('aria-label', els.video.muted ? 'Unmute' : 'Mute');
  }

  function cardFor(index) {
    return manifest.cards[index] || null;
  }

  function currentCueIndex(t) {
    for (var i = 0; i < manifest.cues.length; i += 1) {
      var c = manifest.cues[i];
      if (t >= c.startSec && t < c.endSec) return i;
    }
    return null;
  }

  function renderCard(card, cueIndex) {
    els.cardName.textContent = card.name;
    els.cardPrice.textContent = card.priceLabel;
    els.cardCompare.textContent = card.compareAtLabel || '';
    els.cardCompare.hidden = !card.compareAtLabel;
    if (card.image) {
      els.cardImg.src = card.image;
      els.cardImg.alt = card.name;
      els.cardImg.hidden = false;
    } else {
      els.cardImg.removeAttribute('src');
      els.cardImg.alt = '';
      els.cardImg.hidden = true;
    }

    els.cardVariants.innerHTML = '';
    selectedVariant = null;
    card.variants.forEach(function (v) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = v.label;
      chip.setAttribute('role', 'radio');
      chip.setAttribute('aria-checked', 'false');
      chip.dataset.variantId = v.id;
      chip.disabled = !v.available;
      chip.addEventListener('click', function () {
        selectVariant(card, v.id);
      });
      els.cardVariants.appendChild(chip);
    });

    // Pre-select the first available variant so Buy Now always works.
    var firstAvailable = card.variants.find(function (v) {
      return v.available;
    });
    selectVariant(card, firstAvailable ? firstAvailable.id : null);

    els.tray.hidden = false;
    els.tray.classList.add('is-entering');
    requestAnimationFrame(function () {
      els.tray.classList.remove('is-entering');
    });

    if (!impressionsSent[cueIndex]) {
      impressionsSent[cueIndex] = true;
      window.dispatchEvent(new CustomEvent('vyaparify:impression', {detail: {contentId: contentId, productId: card.productId}}));
    }
  }

  function selectVariant(card, variantId) {
    selectedVariant = variantId;
    var chips = els.cardVariants.querySelectorAll('.chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.setAttribute('aria-checked', String(chip.dataset.variantId === variantId));
    });
    var href = card.buyUrl;
    if (variantId) href += (href.indexOf('?') === -1 ? '?' : '&') + 'variant=' + encodeURIComponent(variantId);
    els.buyLink.href = href;
    els.buyLink.setAttribute('aria-disabled', variantId ? 'false' : 'true');
  }

  function hideCard() {
    els.tray.hidden = true;
    activeCue = null;
  }

  function onTimeUpdate() {
    var t = els.video.currentTime;
    var dur = els.video.duration || manifest.durationSeconds || 1;
    els.progressFill.style.width = Math.min(100, (t / dur) * 100) + '%';
    els.progress.setAttribute('aria-valuenow', String(Math.round((t / dur) * 100)));
    els.progress.setAttribute('aria-valuetext', fmtTime(t) + ' of ' + fmtTime(dur));

    var idx = currentCueIndex(t);
    if (idx === null || idx === dismissedCue) {
      if (activeCue !== null) hideCard();
      if (idx === null) dismissedCue = null;
      return;
    }
    if (idx !== activeCue) {
      activeCue = idx;
      var cue = manifest.cues[idx];
      var card = cardFor(cue.cardIndex);
      if (card) renderCard(card, idx);
    }
  }

  function seekBy(delta) {
    var dur = els.video.duration || 0;
    els.video.currentTime = Math.max(0, Math.min(dur, els.video.currentTime + delta));
  }

  function bind() {
    els.tap.addEventListener('click', togglePlay);
    els.playBtn.addEventListener('click', togglePlay);
    els.muteBtn.addEventListener('click', function () {
      els.video.muted = !els.video.muted;
      syncMuteButton();
    });
    els.video.addEventListener('play', syncPlayButton);
    els.video.addEventListener('pause', syncPlayButton);
    els.video.addEventListener('ended', function () {
      syncPlayButton();
      hideCard();
      dismissedCue = null;
    });
    els.video.addEventListener('timeupdate', onTimeUpdate);
    els.video.addEventListener('waiting', function () {
      setStatus('Buffering…');
    });
    els.video.addEventListener('playing', function () {
      setStatus(null);
    });
    els.video.addEventListener('error', function () {
      setStatus('This video could not be played. Please try again later.');
    });

    els.progress.addEventListener('click', function (e) {
      var rect = els.progress.getBoundingClientRect();
      var ratio = (e.clientX - rect.left) / rect.width;
      els.video.currentTime = ratio * (els.video.duration || 0);
    });
    els.progress.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') seekBy(-5);
      if (e.key === 'ArrowRight') seekBy(5);
    });

    els.cardClose.addEventListener('click', function () {
      dismissedCue = activeCue;
      hideCard();
    });

    els.buyLink.addEventListener('click', function (e) {
      if (els.buyLink.getAttribute('aria-disabled') === 'true') {
        e.preventDefault();
        return;
      }
      var card = manifest.cards.find(function (c) {
        return c.buyUrl && els.buyLink.href.indexOf(c.buyUrl) === 0;
      });
      window.dispatchEvent(new CustomEvent('vyaparify:buy-click', {
        detail: {contentId: contentId, productId: card ? card.productId : null, variantId: selectedVariant},
      }));
    });

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        togglePlay();
      }
    });
  }

  function fail(message) {
    setStatus(message);
    els.tap.disabled = true;
    els.playBtn.disabled = true;
    els.muteBtn.disabled = true;
  }

  function load() {
    if (!contentId) return fail('Missing video id.');
    setStatus('Loading video…');
    fetch('/v1/public/videos/' + encodeURIComponent(contentId) + '/manifest', {headers: {Accept: 'application/json'}})
      .then(function (res) {
        if (!res.ok) throw new Error('not ready');
        return res.json();
      })
      .then(function (data) {
        manifest = data;
        els.video.src = data.videoUrl;
        els.video.muted = false;
        syncMuteButton();
        syncPlayButton();
        document.title = (data.brand && data.brand.businessName ? data.brand.businessName + ' · ' : '') + 'Shop the look';
      })
      .catch(function () {
        fail('This video is not available right now.');
      });
  }

  bind();
  load();
})();
