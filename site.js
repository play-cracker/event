const statisticsDate = document.getElementById('statistics-date');
const copyrightYear = document.getElementById('copyright-year');

if (statisticsDate || copyrightYear) {
  const dateFormat = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata'
  });
  const yearFormat = new Intl.DateTimeFormat('en-IN', {
    year: 'numeric', timeZone: 'Asia/Kolkata'
  });

  function updateDateLabels() {
    const now = new Date();
    if (statisticsDate) {
      const text = `Figures as of ${dateFormat.format(now)}.`;
      if (statisticsDate.textContent !== text) statisticsDate.textContent = text;
    }
    if (copyrightYear) {
      const year = yearFormat.format(now);
      if (copyrightYear.textContent !== year) copyrightYear.textContent = year;
    }
  }

  updateDateLabels();
  window.setInterval(updateDateLabels, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateDateLabels();
  });
  window.addEventListener('pageshow', updateDateLabels);
}

const menuToggle = document.getElementById('menu-toggle');
const siteNav = document.getElementById('site-nav');

if (menuToggle && siteNav) {
  const mobileNav = window.matchMedia('(max-width: 860px)');
  const siteHeader = menuToggle.closest('.site-header');
  siteHeader.classList.add('nav-ready');

  function setMenu(open) {
    menuToggle.setAttribute('aria-expanded', String(open));
    siteNav.hidden = mobileNav.matches && !open;
  }

  function updateMenuLayout() {
    menuToggle.hidden = !mobileNav.matches;
    setMenu(false);
  }

  menuToggle.addEventListener('click', () => {
    setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
  });

  siteNav.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobileNav.matches) {
      setMenu(false);
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (mobileNav.matches && !siteHeader.contains(event.target)) setMenu(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuToggle.focus();
    }
  });

  mobileNav.addEventListener('change', updateMenuLayout);
  updateMenuLayout();
}

const enquiryForm = document.getElementById('enquiry-form');
const eventType = document.getElementById('event');
const enquiryStatus = document.getElementById('enquiry-status');
const enquiryFallback = document.getElementById('enquiry-fallback');

if (enquiryForm && eventType && enquiryStatus && enquiryFallback) {
  function updateMobileContactBar() {
    const active = document.activeElement;
    const fieldIsFocused = Boolean(active && active.closest('#enquiry-form, #event-estimator') && active.matches('input, select, textarea'));
    document.body.classList.toggle('form-field-active', fieldIsFocused);
  }

  document.addEventListener('focusin', updateMobileContactBar);
  document.addEventListener('focusout', () => window.requestAnimationFrame(updateMobileContactBar));

  function clearEnquiryStatus() {
    enquiryStatus.textContent = '';
    enquiryFallback.hidden = true;
  }

  document.querySelectorAll('[data-event-type]').forEach((link) => {
    link.addEventListener('click', () => {
      eventType.value = link.dataset.eventType;
      clearEnquiryStatus();
    });
  });

  enquiryForm.addEventListener('input', clearEnquiryStatus);

  enquiryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new FormData(enquiryForm);
    const name = fields.get('name').trim();
    const nameInput = enquiryForm.elements.namedItem('name');

    if (!name) {
      nameInput.setCustomValidity('Please enter your name.');
      nameInput.reportValidity();
      return;
    }

    const date = fields.get('date');
    const location = fields.get('location').trim();
    const message = fields.get('message').trim();
    const enquiry = [
      'Hello Mythri Events! I’d like help planning a celebration.',
      '',
      `Name: ${name}`,
      `Event: ${eventType.selectedOptions[0].textContent.trim()}`,
    ];

    if (date) enquiry.push(`Event date: ${date}`);
    if (location) enquiry.push(`Location: ${location}`);
    if (message) enquiry.push(`Details: ${message}`);

    const whatsappUrl = `https://wa.me/919036544997?text=${encodeURIComponent(enquiry.join('\n'))}`;
    enquiryFallback.href = whatsappUrl;
    enquiryFallback.hidden = false;
    enquiryStatus.textContent = 'If WhatsApp didn’t open, use the link below.';
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  });

  enquiryForm.elements.namedItem('name').addEventListener('input', (event) => {
    event.target.setCustomValidity('');
  });

  enquiryForm.hidden = false;
}

const galleryDialog = document.getElementById('gallery-dialog');
const galleryImage = document.getElementById('gallery-dialog-image');
const galleryCaption = document.getElementById('gallery-dialog-caption');
const galleryClose = document.getElementById('gallery-close');

const galleryToggle = document.getElementById('gallery-toggle');
const extraGalleryImages = Array.from(document.querySelectorAll('[data-gallery-extra]'));

if (galleryToggle && extraGalleryImages.length) {
  const allPhotos = document.querySelectorAll('#gallery [data-gallery-image]').length;
  const initialPhotos = allPhotos - extraGalleryImages.length;
  const galleryCount = document.getElementById('gallery-count');
  const galleryToggleLabel = document.getElementById('gallery-toggle-label');
  const galleryToggleIcon = document.getElementById('gallery-toggle-icon');
  extraGalleryImages.forEach((image) => { image.hidden = true; });
  document.getElementById('gallery-actions').hidden = false;
  galleryCount.textContent = `Showing ${initialPhotos} of ${allPhotos} photos`;
  galleryToggleLabel.textContent = `View all ${allPhotos} photos`;

  galleryToggle.addEventListener('click', () => {
    const expanded = galleryToggle.getAttribute('aria-expanded') !== 'true';
    extraGalleryImages.forEach((image) => { image.hidden = !expanded; });
    galleryToggle.setAttribute('aria-expanded', String(expanded));
    galleryToggleLabel.textContent = expanded ? 'Show fewer photos' : `View all ${allPhotos} photos`;
    galleryToggleIcon.textContent = expanded ? '−' : '+';
    galleryCount.textContent = `Showing ${expanded ? allPhotos : initialPhotos} of ${allPhotos} photos`;
    if (expanded) {
      extraGalleryImages[0].focus({ preventScroll: true });
      extraGalleryImages[0].scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    } else {
      galleryToggle.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  });
}

const celebrationReel = document.getElementById('celebration-reel');
const reelPlay = document.getElementById('reel-play');
const reelSound = document.getElementById('reel-sound');

if (celebrationReel && reelPlay) {
  celebrationReel.defaultMuted = false;
  celebrationReel.muted = false;
  celebrationReel.volume = 1;

  function updateReelSound() {
    const soundOn = !celebrationReel.muted && celebrationReel.volume > 0;
    const action = `${celebrationReel.ended ? 'Replay' : 'Play'} ${soundOn ? 'with' : 'without'} music`;
    document.getElementById('reel-play-label').textContent = action;
    reelPlay.setAttribute('aria-label', action);
    if (reelSound) {
      reelSound.setAttribute('aria-pressed', String(soundOn));
      reelSound.title = soundOn ? 'Mute music' : 'Turn music on';
      document.getElementById('reel-sound-label').textContent = soundOn ? 'Sound on' : 'Sound off';
    }
  }

  if (reelSound) {
    reelSound.hidden = false;
    reelSound.addEventListener('click', () => {
      const enableSound = celebrationReel.muted || celebrationReel.volume === 0;
      celebrationReel.muted = !enableSound;
      if (enableSound) celebrationReel.volume = 1;
      updateReelSound();
    });
  }
  celebrationReel.addEventListener('volumechange', updateReelSound);
  updateReelSound();
  reelPlay.hidden = false;
  reelPlay.addEventListener('click', () => {
    if (celebrationReel.ended) celebrationReel.currentTime = 0;
    celebrationReel.play().catch(() => {
      // Keep native controls available if the browser requires a second gesture.
      celebrationReel.focus();
    });
  });
  celebrationReel.addEventListener('play', () => {
    if (document.activeElement === reelPlay) celebrationReel.focus({ preventScroll: true });
    reelPlay.hidden = true;
  });
  celebrationReel.addEventListener('ended', () => {
    updateReelSound();
    reelPlay.hidden = false;
  });
  celebrationReel.addEventListener('error', () => { reelPlay.hidden = true; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) celebrationReel.pause();
  });
}

if (galleryDialog?.showModal && galleryImage && galleryCaption && galleryClose) {
  let openedFrom;

  document.querySelectorAll('[data-gallery-image]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      const alt = link.querySelector('img')?.alt || '';
      galleryImage.src = link.href;
      galleryImage.alt = alt;
      galleryCaption.textContent = link.dataset.galleryCaption || alt;
      openedFrom = link;
      galleryDialog.showModal();
      galleryClose.focus();
    });
  });

  galleryClose.addEventListener('click', () => galleryDialog.close());

  galleryDialog.addEventListener('click', (event) => {
    if (event.target === galleryDialog) galleryDialog.close();
  });

  galleryDialog.addEventListener('close', () => openedFrom?.focus());
}

const reviewsCarousel = document.getElementById('reviews-carousel');

if (reviewsCarousel) {
  const track = document.getElementById('reviews-track');
  const reviews = Array.from(track.querySelectorAll('.quote'));
  const controls = reviewsCarousel.querySelector('.reviews-controls');
  const playback = document.getElementById('reviews-playback');
  const announcement = document.getElementById('reviews-announcement');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (reviews.length > 1) {
    let currentReview = 0;
    let playing = !reducedMotion.matches;
    let hovered = false;
    let focusPaused = false;
    let visible = false;
    let timer;
    let scrollFrame;

    reviewsCarousel.classList.add('reviews-ready');
    controls.hidden = false;
    track.tabIndex = 0;
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', 'Reviews. Swipe or use the arrow keys to change review.');
    track.setAttribute('aria-live', 'off');
    reviews.forEach((review, index) => {
      review.setAttribute('role', 'group');
      review.setAttribute('aria-roledescription', 'slide');
      review.setAttribute('aria-label', `Review ${index + 1} of ${reviews.length}`);
    });

    function updatePlayback() {
      playback.querySelector('[data-playback-icon]').textContent = playing ? 'Ⅱ' : '▶';
      playback.querySelector('[data-playback-label]').textContent = playing ? 'Pause' : 'Play';
      playback.setAttribute('aria-label', playing ? 'Pause automatic reviews' : 'Start automatic reviews');
    }

    function scheduleReview() {
      window.clearTimeout(timer);
      if (playing && visible && !hovered && !focusPaused && !document.hidden) {
        timer = window.setTimeout(() => {
          showReview(currentReview + 1);
          scheduleReview();
        }, 4000);
      }
    }

    function stopPlayback() {
      playing = false;
      updatePlayback();
      scheduleReview();
    }

    function showReview(index, manual = false, instant = false) {
      const next = (index + reviews.length) % reviews.length;
      const left = reviews[next].offsetLeft - reviews[0].offsetLeft;
      track.scrollTo({ left, behavior: instant || reducedMotion.matches ? 'instant' : 'smooth' });
      if (manual) announcement.textContent = `Review ${next + 1} of ${reviews.length}`;
    }

    track.addEventListener('scroll', () => {
      window.cancelAnimationFrame(scrollFrame);
      scrollFrame = window.requestAnimationFrame(() => {
        const step = reviews[1].offsetLeft - reviews[0].offsetLeft;
        if (step <= 0) return;
        currentReview = Math.max(0, Math.min(reviews.length - 1, Math.round(track.scrollLeft / step)));
      });
    }, { passive: true });

    controls.querySelectorAll('[data-review-direction]').forEach((button) => {
      button.addEventListener('click', () => {
        stopPlayback();
        showReview(currentReview + Number(button.dataset.reviewDirection), true);
      });
    });
    playback.addEventListener('click', () => {
      playing = !playing;
      focusPaused = false;
      updatePlayback();
      scheduleReview();
    });
    track.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      stopPlayback();
      showReview(currentReview + (event.key === 'ArrowRight' ? 1 : -1), true);
    });
    track.addEventListener('pointerdown', stopPlayback, { passive: true });
    reviewsCarousel.addEventListener('focusin', (event) => {
      if (playback.contains(event.target)) {
        focusPaused = true;
        scheduleReview();
      } else {
        focusPaused = false;
        stopPlayback();
      }
    });
    reviewsCarousel.addEventListener('focusout', (event) => {
      if (!reviewsCarousel.contains(event.relatedTarget) && focusPaused) {
        focusPaused = false;
        stopPlayback();
      }
    });
    reviewsCarousel.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      hovered = true;
      scheduleReview();
    });
    reviewsCarousel.addEventListener('pointerleave', () => {
      hovered = false;
      scheduleReview();
    });
    document.addEventListener('visibilitychange', scheduleReview);
    window.addEventListener('resize', () => showReview(currentReview, false, true));
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) stopPlayback();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        scheduleReview();
      }, { threshold: 0.35 }).observe(reviewsCarousel);
    } else {
      visible = true;
    }
    updatePlayback();
    scheduleReview();
  }
}
