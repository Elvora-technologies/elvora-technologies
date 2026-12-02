/**
 * ELVORA TECHNOLOGIES - Linear Architecture Controller
 * High-performance, clean vanilla JS with zero external dependencies
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initMobileMenu();
  initHeroCanvas();
  initServiceEnquiryTriggers();
  initEstimator();
  initFaqAccordion();
  initEnquiryForm();
  initLegalModals();
  initBackToTop();
  updateCopyrightYear();
});

/* --------------------------------------------------------------------------
   1. Navbar & Scroll Spy
   -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // Scroll spy
    let currentId = '';
    const scrollPos = window.scrollY + 120;

    sections.forEach(sec => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        currentId = sec.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentId}`) {
        link.classList.add('active');
      }
    });
  }, { passive: true });
}

/* --------------------------------------------------------------------------
   2. Mobile Drawer Navigation
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const toggleBtn = document.querySelector('.mobile-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const navLinks = document.querySelectorAll('.nav-menu .nav-link');

  if (!toggleBtn || !navMenu) return;

  toggleBtn.addEventListener('click', () => {
    navMenu.classList.toggle('open');
    const isOpen = navMenu.classList.contains('open');
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    if (!navMenu.contains(e.target) && !toggleBtn.contains(e.target) && navMenu.classList.contains('open')) {
      navMenu.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

/* --------------------------------------------------------------------------
   3. Service Quick-Enquiry Trigger
   -------------------------------------------------------------------------- */
function initServiceEnquiryTriggers() {
  const enquireBtns = document.querySelectorAll('.service-enquire-btn');
  const contactSection = document.getElementById('contact');
  const formCheckboxes = document.querySelectorAll('.form-service-chips input[type="checkbox"], .services-checkbox-chips input[type="checkbox"]');

  enquireBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const serviceName = btn.getAttribute('data-service-name');

      if (serviceName && formCheckboxes.length) {
        formCheckboxes.forEach(cb => {
          if (cb.value.toLowerCase().includes(serviceName.toLowerCase()) ||
            serviceName.toLowerCase().includes(cb.value.toLowerCase())) {
            cb.checked = true;
            const parent = cb.closest('.rect-service-chip, .chip-checkbox-label');
            if (parent) parent.classList.add('checked');
          }
        });
      }

      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
        const formBox = document.querySelector('.contact-form-linear, .contact-form-box');
        if (formBox) {
          formBox.style.borderColor = 'rgba(16, 185, 129, 0.6)';
          formBox.style.boxShadow = '0 0 24px rgba(16, 185, 129, 0.2)';
          setTimeout(() => {
            formBox.style.borderColor = '';
            formBox.style.boxShadow = '';
          }, 1500);
        }
      }
    });
  });
}

/* --------------------------------------------------------------------------
   4. Interactive Scope & Estimator Tool (Linear Rectangular Controls)
   -------------------------------------------------------------------------- */
function initEstimator() {
  const estimatorCheckboxes = document.querySelectorAll('.estimator-service-cb');
  const timelineRadios = document.querySelectorAll('input[name="est-timeline"]');
  const tierRadios = document.querySelectorAll('input[name="est-tier"]');
  const applyBtn = document.getElementById('apply-estimate-btn');

  const displayTime = document.getElementById('est-disp-time');
  const displayTeam = document.getElementById('est-disp-team');
  const displayServicesCount = document.getElementById('est-disp-count');
  const displayBallpark = document.getElementById('est-disp-ballpark');

  function calculateEstimate() {
    let selectedServices = [];
    estimatorCheckboxes.forEach(cb => {
      const label = cb.closest('.rect-checkbox-control, .custom-checkbox-label');
      if (cb.checked) {
        selectedServices.push(cb.value);
        if (label) label.classList.add('checked');
      } else {
        if (label) label.classList.remove('checked');
      }
    });

    let selectedTier = 'growth';
    tierRadios.forEach(r => {
      const label = r.closest('.rect-radio-control, .pill-radio-label');
      if (r.checked) {
        selectedTier = r.value;
        if (label) label.classList.add('active');
      } else {
        if (label) label.classList.remove('active');
      }
    });

    let selectedTimeline = '2-3m';
    timelineRadios.forEach(r => {
      const label = r.closest('.rect-radio-control, .pill-radio-label');
      if (r.checked) {
        selectedTimeline = r.value;
        if (label) label.classList.add('active');
      } else {
        if (label) label.classList.remove('active');
      }
    });

    const count = selectedServices.length;
    if (displayServicesCount) displayServicesCount.textContent = `${count} Domain${count === 1 ? '' : 's'}`;

    // Estimated duration & team calculation (No fixed public pricing)
    let timelineText = '6 - 10 Sprints';
    let teamText = '2 Full-stack + 1 AI/Data Specialist';
    let ballpark = 'Scale Platform // Custom Scope';

    if (selectedTier === 'mvp') {
      timelineText = '3 - 5 Sprints';
      teamText = '1 Lead Engineer + 1 AI/Cloud Specialist';
      ballpark = count <= 2 ? 'Targeted MVP // Custom Scope' : 'Multi-Domain MVP // Custom Scope';
    } else if (selectedTier === 'growth') {
      timelineText = '6 - 10 Sprints';
      teamText = '2 Full-stack + 1 AI/Data + 1 DevOps';
      ballpark = count <= 2 ? 'Growth Platform // Custom Scope' : 'Cross-Discipline Platform // Custom Scope';
    } else if (selectedTier === 'enterprise') {
      timelineText = '10 - 16 Sprints (or Retainer)';
      teamText = 'Dedicated Pod: 4 Engineers + Solutions Architect';
      ballpark = 'Enterprise Pod // Retainer Architecture';
    }

    // The selected launch window changes the practical delivery plan.
    if (selectedTimeline === '1m') timelineText = 'Rapid discovery + phased launch (4–6 weeks)';
    if (selectedTimeline === '4m+') timelineText = 'Phased delivery across multiple quarters';
    if (displayTime) displayTime.textContent = timelineText;
    if (displayTeam) displayTeam.textContent = teamText;
    if (displayBallpark) displayBallpark.textContent = ballpark;
  }

  // Attach change listeners
  estimatorCheckboxes.forEach(cb => cb.addEventListener('change', calculateEstimate));
  timelineRadios.forEach(r => r.addEventListener('change', calculateEstimate));
  tierRadios.forEach(r => r.addEventListener('change', calculateEstimate));

  // Initialize display
  calculateEstimate();

  // Apply to enquiry form button
  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      const selected = Array.from(estimatorCheckboxes).filter(cb => cb.checked).map(cb => cb.value);
      const formCheckboxes = document.querySelectorAll('.form-service-chips input[type="checkbox"], .services-checkbox-chips input[type="checkbox"]');

      formCheckboxes.forEach(fcb => {
        fcb.checked = selected.includes(fcb.value);
        fcb.closest('.rect-service-chip, .chip-checkbox-label')?.classList.toggle('checked', fcb.checked);
      });

      // Synchronize selected tier into the contact form scope dropdown
      const selectedTierRadio = document.querySelector('input[name="est-tier"]:checked');
      const budgetSelect = document.getElementById('client-budget');
      if (selectedTierRadio && budgetSelect) {
        budgetSelect.value = selectedTierRadio.value;
      }
      const selectedTimelineRadio = document.querySelector('input[name="est-timeline"]:checked');
      const enquiryForm = document.getElementById('elvora-enquiry-form');
      if (selectedTimelineRadio && enquiryForm) enquiryForm.dataset.timeline = selectedTimelineRadio.value;

      const contactSection = document.getElementById('contact');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }
}

/* --------------------------------------------------------------------------
   5. Linear FAQ Accordion
   -------------------------------------------------------------------------- */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item-linear, .faq-item');

  faqItems.forEach(item => {
    const questionBtn = item.querySelector('.faq-question-linear, .faq-question');
    if (!questionBtn) return;

    questionBtn.addEventListener('click', () => {
      const isActive = item.classList.contains('active');

      faqItems.forEach(other => {
        if (other !== item) other.classList.remove('active');
      });

      item.classList.toggle('active', !isActive);
    });
  });
}

/* --------------------------------------------------------------------------
   6. Consultation Enquiry Form Controller
   -------------------------------------------------------------------------- */
function initEnquiryForm() {
  const form = document.getElementById('elvora-enquiry-form');
  const chipLabels = document.querySelectorAll('.rect-service-chip, .chip-checkbox-label');
  const statusMsg = document.getElementById('form-status-msg');

  if (!form) return;

  // Sync chip checkbox styles
  chipLabels.forEach(label => {
    const cb = label.querySelector('input[type="checkbox"]');
    if (!cb) return;

    if (cb.checked) label.classList.add('checked');

    label.addEventListener('click', () => {
      setTimeout(() => {
        if (cb.checked) {
          label.classList.add('checked');
        } else {
          label.classList.remove('checked');
        }
      }, 10);
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = form.querySelector('#client-name')?.value.trim();
    const email = form.querySelector('#client-email')?.value.trim();
    const company = form.querySelector('#client-company')?.value.trim();
    const budget = form.querySelector('#client-budget')?.value;
    const message = form.querySelector('#client-message')?.value.trim();
    const consent = form.querySelector('#client-consent')?.checked;

    const checkedServices = [];
    document.querySelectorAll('.form-service-chips input[type="checkbox"]:checked, .services-checkbox-chips input[type="checkbox"]:checked').forEach(cb => {
      checkedServices.push(cb.value);
    });

    if (!name || !email || !message) {
      showFormStatus('Please complete all required fields (Name, Work Email, Project Details).', 'error');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showFormStatus('Please provide a valid business email address.', 'error');
      return;
    }

    if (!consent) {
      showFormStatus('Please accept our Privacy Policy & Terms to submit an enquiry.', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `Transmitting Technical Scope...`;

    const enquiryData = {
      name,
      email,
      company: company || 'Not specified',
      services: checkedServices.length ? checkedServices : ['General Architecture'],
      budget: budget || 'Scope to be Evaluated',
      message,
      consent: true,
      timeline: form.dataset.timeline || document.querySelector('input[name="est-timeline"]:checked')?.value || ''
    };

    try {
      const attachment = form.querySelector('#client-attachment')?.files[0];
      if (attachment) {
        if (attachment.size > 2 * 1024 * 1024) throw new Error('Attachment must be 2 MB or smaller');
        const bytes = new Uint8Array(await attachment.arrayBuffer());
        let binary = ''; bytes.forEach(byte => binary += String.fromCharCode(byte));
        enquiryData.attachment = { name: attachment.name, content: btoa(binary) };
      }
      const response = await fetch('/api/enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(enquiryData)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Submission failed');
      form.reset();
      chipLabels.forEach(l => l.classList.remove('checked'));
      showFormStatus(`Thank you, ${name}! Your enquiry has been received. Our team can review it in the internal portal.`, 'success');
    } catch (err) {
      showFormStatus(`We could not receive your enquiry: ${err.message}. Please email contact@elvoratechnologies.com.`, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });

  function showFormStatus(msg, type) {
    if (!statusMsg) return;
    statusMsg.textContent = msg;
    statusMsg.className = `form-status-msg ${type}`;
    statusMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

/* --------------------------------------------------------------------------
   7. Legal Modals
   -------------------------------------------------------------------------- */
function initLegalModals() {
  const termsTrigger = document.querySelectorAll('.open-terms-modal');
  const privacyTrigger = document.querySelectorAll('.open-privacy-modal');

  const termsModal = document.getElementById('terms-modal');
  const privacyModal = document.getElementById('privacy-modal');

  const closeBtns = document.querySelectorAll('.modal-close-btn, .legal-modal-backdrop');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    document.querySelectorAll('.legal-modal').forEach(m => m.classList.remove('active'));
    document.body.style.overflow = '';
  }

  termsTrigger.forEach(t => t.addEventListener('click', (e) => {
    e.preventDefault();
    openModal(termsModal);
  }));

  privacyTrigger.forEach(p => p.addEventListener('click', (e) => {
    e.preventDefault();
    openModal(privacyModal);
  }));

  closeBtns.forEach(btn => btn.addEventListener('click', closeModal));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  document.querySelectorAll('.legal-modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  });
}

/* --------------------------------------------------------------------------
   8. Back to Top Button
   -------------------------------------------------------------------------- */
function initBackToTop() {
  const backBtn = document.querySelector('.back-to-top-btn, .back-to-top');
  if (!backBtn) return;

  backBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });
}

/* --------------------------------------------------------------------------
   9. Dynamic Year
   -------------------------------------------------------------------------- */
function updateCopyrightYear() {
  const yearSpans = document.querySelectorAll('.current-year');
  const y = new Date().getFullYear();
  yearSpans.forEach(s => s.textContent = y.toString());
}

/* --------------------------------------------------------------------------
   10. Hero Canvas Live Particle Wave Engine
   High-performance 60fps particle physics simulating flowing stardust ribbons
   -------------------------------------------------------------------------- */
function initHeroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const heroSection = document.querySelector('.hero-section');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Respect user preference for reduced motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = window.devicePixelRatio || 1;
  let animationId = null;
  let isVisible = true;

  // Mouse parallax coordinates
  let mouseX = 0;
  let mouseY = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;

  function resize() {
    width = canvas.parentElement.offsetWidth;
    height = canvas.parentElement.offsetHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  // Particle configuration
  const particleCount = width < 768 ? 60 : 130;
  const particles = [];

  for (let i = 0; i < particleCount; i++) {
    const t = Math.random();
    particles.push({
      t: t, // Normalized x position (0 to 1)
      speed: 0.0003 + Math.random() * 0.0006,
      spreadY: (Math.random() - 0.5) * (height * 0.35),
      spreadX: (Math.random() - 0.5) * 80,
      radius: Math.random() < 0.25 ? 1.6 : (Math.random() < 0.6 ? 1.1 : 0.8),
      alphaBase: 0.2 + Math.random() * 0.65,
      alphaPulsePhase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.015 + Math.random() * 0.025,
      sparkle: Math.random() < 0.15
    });
  }

  // Mouse interaction
  if (heroSection) {
    heroSection.addEventListener('mousemove', (e) => {
      const rect = heroSection.getBoundingClientRect();
      targetMouseX = (e.clientX - rect.left - width / 2) * 0.035;
      targetMouseY = (e.clientY - rect.top - height / 2) * 0.035;
    }, { passive: true });

    heroSection.addEventListener('mouseleave', () => {
      targetMouseX = 0;
      targetMouseY = 0;
    }, { passive: true });
  }

  // Pause when hero is out of viewport to optimize CPU/battery
  if ('IntersectionObserver' in window && heroSection) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        isVisible = entry.isIntersecting;
        if (isVisible && !animationId && !prefersReducedMotion) {
          animationId = requestAnimationFrame(render);
        }
      });
    }, { threshold: 0.05 });
    observer.observe(heroSection);
  }

  let time = 0;

  function render() {
    if (!isVisible) {
      animationId = null;
      return;
    }

    ctx.clearRect(0, 0, width, height);

    // Smooth mouse damping
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    time += 0.008;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      p.t += p.speed;
      if (p.t > 1) {
        p.t = 0;
        p.spreadY = (Math.random() - 0.5) * (height * 0.35);
      }

      // x coordinate focused from 25% to 105% of width
      const x = (0.25 + p.t * 0.8) * width + p.spreadX + mouseX * (1 - p.t * 0.5);

      // Sweeping S-curve matching reference wave
      const normX = Math.max(0, Math.min(1, x / width));
      const baseY = height * (0.80 - 0.52 * Math.pow(normX, 1.35) + 0.10 * Math.sin(normX * Math.PI * 1.8 + time * 0.5));
      const harmonicY = Math.sin(normX * 6 + time + i * 0.1) * 22;
      const y = baseY + p.spreadY + harmonicY + mouseY;

      p.alphaPulsePhase += p.pulseSpeed;
      const pulse = 0.5 + 0.5 * Math.sin(p.alphaPulsePhase);
      const alpha = p.alphaBase * pulse;

      // Density fade out near left edge
      const edgeFade = Math.min(1, Math.max(0, (x - width * 0.25) / (width * 0.2)));
      const finalAlpha = alpha * edgeFade;

      if (finalAlpha > 0.02 && x >= 0 && x <= width && y >= 0 && y <= height) {
        ctx.beginPath();
        ctx.arc(x, y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(235, 245, 255, ${finalAlpha.toFixed(3)})`;
        ctx.fill();

        // Subtle twinkle cross for sparkle particles
        if (p.sparkle && finalAlpha > 0.4) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(finalAlpha * 0.6).toFixed(3)})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(x - 3, y);
          ctx.lineTo(x + 3, y);
          ctx.moveTo(x, y - 3);
          ctx.lineTo(x, y + 3);
          ctx.stroke();
        }
      }
    }

    if (!prefersReducedMotion) {
      animationId = requestAnimationFrame(render);
    }
  }

  // Start rendering loop
  animationId = requestAnimationFrame(render);
}
