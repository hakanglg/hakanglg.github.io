(() => {
  'use strict';

  // ===========================
  // Custom Cursor
  // ===========================

  const cursor = document.getElementById('cursor');
  const glowOrb = document.getElementById('glowOrb');
  let mouseX = 0, mouseY = 0;
  let cursorX = 0, cursorY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    glowOrb.style.left = e.clientX + 'px';
    glowOrb.style.top = e.clientY + 'px';
  });

  function animateCursor() {
    cursorX += (mouseX - cursorX) * 0.15;
    cursorY += (mouseY - cursorY) * 0.15;
    cursor.style.left = cursorX + 'px';
    cursor.style.top = cursorY + 'px';
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  // Cursor hover effect on interactive elements
  const hoverTargets = document.querySelectorAll('a, button, .skill-tag, .app-card');
  hoverTargets.forEach((el) => {
    el.addEventListener('mouseenter', () => cursor.classList.add('cursor--hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('cursor--hover'));
  });

  // Hide cursor when leaving window
  document.addEventListener('mouseleave', () => cursor.classList.add('cursor--hidden'));
  document.addEventListener('mouseenter', () => cursor.classList.remove('cursor--hidden'));

  // ===========================
  // Scroll Reveal (IntersectionObserver)
  // ===========================

  const revealElements = document.querySelectorAll('.reveal, .reveal-line');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -60px 0px' }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  // ===========================
  // Nav Scroll Behavior
  // ===========================

  const nav = document.getElementById('nav');

  function handleNavScroll() {
    if (window.scrollY > 50) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }
  }

  window.addEventListener('scroll', handleNavScroll, { passive: true });

  // ===========================
  // Active Section Tracking
  // ===========================

  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { threshold: 0.3, rootMargin: '-72px 0px -40% 0px' }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  // ===========================
  // Smooth Scroll for Anchor Links
  // ===========================

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;

      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        closeMobileMenu();
      }
    });
  });

  // ===========================
  // Mobile Menu
  // ===========================

  const navToggle = document.getElementById('navToggle');
  const mobileOverlay = document.getElementById('mobileOverlay');

  function openMobileMenu() {
    navToggle.classList.add('active');
    mobileOverlay.classList.add('active');
    document.body.classList.add('no-scroll');
  }

  function closeMobileMenu() {
    navToggle.classList.remove('active');
    mobileOverlay.classList.remove('active');
    document.body.classList.remove('no-scroll');
  }

  navToggle.addEventListener('click', () => {
    if (mobileOverlay.classList.contains('active')) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  });

  mobileOverlay.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileOverlay.classList.contains('active')) {
      closeMobileMenu();
    }
  });

  // ===========================
  // Apps Horizontal Scroll
  // ===========================

  const appsTrack = document.getElementById('appsTrack');
  const appsPrev = document.getElementById('appsPrev');
  const appsNext = document.getElementById('appsNext');

  if (appsTrack && appsPrev && appsNext) {
    const scrollAmount = 440;

    appsNext.addEventListener('click', () => {
      appsTrack.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });

    appsPrev.addEventListener('click', () => {
      appsTrack.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    });

    // Drag to scroll
    let isDragging = false;
    let startX = 0;
    let scrollLeft = 0;

    appsTrack.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.pageX - appsTrack.offsetLeft;
      scrollLeft = appsTrack.scrollLeft;
      appsTrack.style.cursor = 'grabbing';
    });

    appsTrack.addEventListener('mouseleave', () => {
      isDragging = false;
      appsTrack.style.cursor = 'grab';
    });

    appsTrack.addEventListener('mouseup', () => {
      isDragging = false;
      appsTrack.style.cursor = 'grab';
    });

    appsTrack.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
      const x = e.pageX - appsTrack.offsetLeft;
      const walk = (x - startX) * 1.5;
      appsTrack.scrollLeft = scrollLeft - walk;
    });
  }

  // ===========================
  // Magnetic Button Effect
  // ===========================

  const magneticBtns = document.querySelectorAll('.btn-magnetic');

  magneticBtns.forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0, 0)';
    });
  });
})();
