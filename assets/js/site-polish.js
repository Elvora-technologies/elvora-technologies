(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Set();
  const play = (element, frames, options) => {
    if (motion.matches || !element.animate) return;
    const animation = element.animate(frames, options);
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
  };
  // Content stays visible without JavaScript or when motion is disabled.
  document.querySelectorAll('.hero-kicker-mono, .hero-headline, .hero-desc, .hero-cta-row, .hero-client-proof').forEach((element, index) => {
    play(element, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 750, delay: index * 85, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  });
  let countFrame;
  const counter = document.querySelector('[data-client-count]');
  function countUp() {
    if (!counter || motion.matches) return;
    const start = performance.now();
    const tick = now => {
      const progress = Math.min((now - start) / 1000, 1);
      counter.textContent = Math.round(Number(counter.dataset.target || 20) * (1 - (1 - progress) ** 3));
      if (progress < 1) countFrame = requestAnimationFrame(tick);
    };
    countFrame = requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        play(entry.target, [{ opacity: .2, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 850, easing: 'cubic-bezier(.22,1,.36,1)' });
        if (entry.target.classList.contains('client-proof-panel')) countUp();
        observer.unobserve(entry.target);
      });
    }, { threshold: .12 });
    document.querySelectorAll('[data-premium-reveal], .section-header-split, .pillar-cell, .bento-card, .process-step-box').forEach(element => observer.observe(element));
  }
  const bar = document.createElement('div');
  bar.className = 'premium-scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  let frame;
  function scrollProgress() {
    if (frame || motion.matches) return;
    frame = requestAnimationFrame(() => {
      const range = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${range > 0 ? Math.min(1, scrollY / range) : 0})`;
      frame = null;
    });
  }
  addEventListener('scroll', scrollProgress, { passive: true });
  addEventListener('resize', scrollProgress, { passive: true });
  scrollProgress();
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.bento-card, .pillar-cell').forEach(card => {
      card.classList.add('premium-spotlight');
      card.addEventListener('pointermove', event => {
        if (motion.matches) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    animations.forEach(animation => animation.cancel());
    cancelAnimationFrame(countFrame);
    if (counter) counter.textContent = counter.dataset.target || '20';
  });
})();
