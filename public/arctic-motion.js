/* Scroll positions drive the animals across the illustration. Gait animations
   run only while the scene is visible and motion is enabled. */
const scene = document.querySelector('.arctic-transition');
const deer = scene?.querySelector('.scene-deer');
const penguin = scene?.querySelector('.scene-penguin');
const young = scene?.querySelector('.scene-deer-young');
const toggle = document.querySelector('#motion-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
let visible = false;
let frame = 0;

function updateScene() {
  frame = 0;
  if (!scene || !deer || !penguin) return;
  const bounds = scene.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1,
    (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
  const still = paused || reducedMotion.matches;
  const position = still ? 0.5 : progress;
  deer.style.transform = 'translate(' + (160 + position * 660) + 'px, 58px)';
  penguin.style.transform = 'translate(' + (35 + position * 660) + 'px, 92px)';
  if (young) young.style.transform = 'translate(' + (88 + position * 660) + 'px, 78px) scale(.7)';
  scene.classList.toggle('is-moving', visible && !still);
}

function scheduleScene() {
  if (!frame) frame = window.requestAnimationFrame(updateScene);
}

function updateMotionControl() {
  if (!toggle) return;
  toggle.disabled = reducedMotion.matches;
  toggle.textContent = reducedMotion.matches ? 'Motion reduced' : paused ? 'Play motion' : 'Pause motion';
  toggle.setAttribute('aria-pressed', String(paused || reducedMotion.matches));
  scheduleScene();
}

if (scene && toggle) {
  toggle.addEventListener('click', () => {
    paused = !paused;
    updateMotionControl();
  });
  reducedMotion.addEventListener('change', updateMotionControl);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      scheduleScene();
    });
    observer.observe(scene);
  } else {
    visible = true;
  }
  window.addEventListener('scroll', scheduleScene, { passive: true });
  window.addEventListener('resize', scheduleScene);
  updateMotionControl();
}

/* A single entrance keeps scrolling calm and leaves content visible without JS. */
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const sections = document.querySelectorAll('.workspace');
  const sectionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion.matches && !paused) entry.target.classList.add('section-enter');
      sectionObserver.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  sections.forEach(section => sectionObserver.observe(section));
}
