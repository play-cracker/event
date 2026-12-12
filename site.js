const menuToggle = document.getElementById('menu-toggle');
const siteNav = document.getElementById('site-nav');

if (menuToggle && siteNav) {
  const mobileNav = window.matchMedia('(max-width: 860px)');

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
  const position = document.getElementById('reviews-position');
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
        }, 8000);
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
        position.textContent = `${currentReview + 1} / ${reviews.length}`;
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
    position.textContent = `1 / ${reviews.length}`;
    updatePlayback();
    scheduleReview();
  }
}
