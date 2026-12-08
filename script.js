// Simple smooth scrolling for anchor links
document.addEventListener('DOMContentLoaded', () => {
  const links = document.querySelectorAll('a[href^="#"]');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href').substring(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  const hero = document.querySelector('[data-hero-parallax]');
  const background = hero?.querySelector('.hero-parallax-background');
  const content = hero?.querySelector('.hero-parallax-content');
  if (!hero || !background || !content) return;

  let pointerX = 0;
  let pointerY = 0;
  let frame = null;

  const renderHero = () => {
    frame = null;
    const bounds = hero.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -bounds.top / Math.max(1, bounds.height)));
    const backgroundY = progress * 25;
    const scale = 1.08 + progress * 0.1;
    const contentY = progress * 40;
    const opacity = Math.max(0, 1 - progress / 0.8);
    background.style.transform = `translate3d(${pointerX * -18}px, ${backgroundY + pointerY * -18}px, 0) scale(${scale}) rotateX(${pointerY * -2.5}deg) rotateY(${pointerX * 2.5}deg)`;
    content.style.transform = `translate3d(0, ${contentY}%, 0) rotateX(${pointerY * -1.5}deg) rotateY(${pointerX * 1.5}deg)`;
    content.style.opacity = opacity;
  };

  const scheduleHero = () => {
    if (!frame) frame = requestAnimationFrame(renderHero);
  };

  hero.addEventListener('mousemove', event => {
    const bounds = hero.getBoundingClientRect();
    pointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
    pointerY = (event.clientY - bounds.top) / bounds.height - 0.5;
    scheduleHero();
  });
  hero.addEventListener('mouseleave', () => {
    pointerX = 0;
    pointerY = 0;
    scheduleHero();
  });
  window.addEventListener('scroll', scheduleHero, { passive: true });
  scheduleHero();
});
