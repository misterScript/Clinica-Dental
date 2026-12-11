(() => {
  'use strict';
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  const navLinks = [...document.querySelectorAll('.primary-nav a')];
  const journey = document.querySelector('.journey');
  const stages = [...document.querySelectorAll('.story-panel')];
  const progress = document.querySelector('.journey-progress');
  const progressFill = document.querySelector('#progress-fill');
  const progressText = document.querySelector('#progress-text');
  const visualNumber = document.querySelector('#visual-number');
  const visualLabel = document.querySelector('#visual-label');
  const stageLabels = ['ESMALTE', 'DENTINA', 'PULPA', 'NERVIO', 'RAÍCES'];
  const anatomyTitle = document.querySelector('#anatomy-title');
  const anatomyDescription = document.querySelector('#anatomy-description');
  const anatomyCounter = document.querySelector('#anatomy-counter');
  const anatomyDetails = [
    ['Esmalte', 'La capa externa de la corona.'],
    ['Dentina', 'El tejido que se encuentra bajo el esmalte.'],
    ['Pulpa', 'El centro vivo del diente.'],
    ['Nervios y vasos', 'Conexiones que recorren su interior.'],
    ['Raíces', 'La estructura que sostiene el diente.']
  ];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const journeyVideo = document.querySelector('#journey-video');
  const sharedTooth = document.querySelector('#shared-tooth');
  const heroArt = document.querySelector('.hero-art');
  const journeyVisual = document.querySelector('.journey-visual');
  const videoTimes = [0.08, 4.1, 5.35, 6.5, 7.9, 9.8];
  const staticTimes = [1.1, 4.9, 5.9, 7.1, 9.1];
  let desiredTime = videoTimes[0];
  function seekVideo() {
    if (journeyVideo.readyState < 1 || journeyVideo.seeking) return;
    const time = Math.min(desiredTime, Math.max(.08, journeyVideo.duration - .08));
    if (Math.abs(journeyVideo.currentTime - time) > .08) journeyVideo.currentTime = time;
  }
  journeyVideo.addEventListener('loadedmetadata', () => {
    journeyVideo.pause();
    seekVideo();
  });
  journeyVideo.addEventListener('loadeddata', () => {
    sharedTooth.classList.add('video-ready');
  });
  journeyVideo.addEventListener('seeked', seekVideo);
  if (journeyVideo.readyState >= 1) { journeyVideo.pause(); seekVideo(); }
  if (journeyVideo.readyState >= 2) sharedTooth.classList.add('video-ready');
  setInterval(() => {
    const rect = journey.getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) seekVideo();
  }, 120);

  function closeMenu() {
    document.body.classList.remove('menu-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
  }
  menuButton.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });
  navLinks.forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  document.addEventListener('click', event => {
    if (document.body.classList.contains('menu-open') && !nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });

  let currentStage = -1;
  function updateSharedTooth() {
    const from = heroArt.getBoundingClientRect();
    const to = journeyVisual.getBoundingClientRect();
    const section = journey.getBoundingClientRect();
    const phase = Math.max(0, Math.min(1, (innerHeight - section.top) / innerHeight));
    const mix = (a, b) => a + (b - a) * phase;
    sharedTooth.style.left = `${mix(from.left, to.left)}px`;
    sharedTooth.style.top = `${mix(from.top, to.top)}px`;
    sharedTooth.style.width = `${mix(from.width, to.width)}px`;
    sharedTooth.style.height = `${mix(from.height, to.height)}px`;
    sharedTooth.style.setProperty('--cutout-scale', String(1.35 - phase * .23));
    sharedTooth.classList.toggle('handoff', phase > .97);
    sharedTooth.classList.toggle('in-journey', phase > .97);
    sharedTooth.classList.toggle('show-map', phase > .95 && desiredTime > 8.4);
    sharedTooth.hidden = section.bottom < 0;
  }
  function updateJourney() {
    const rect = journey.getBoundingClientRect();
    const active = rect.top < innerHeight * .7 && rect.bottom > innerHeight * .25;
    progress.classList.toggle('visible', active && innerWidth > 760);
    if (!active) return;
    let index = 0;
    const target = innerHeight * (innerWidth > 760 ? .52 : .7);
    stages.forEach((stage, i) => { if (stage.getBoundingClientRect().top <= target) index = i; });
    if (index !== currentStage) {
      currentStage = index;
      journey.dataset.stage = String(index);
      visualNumber.textContent = String(index + 1).padStart(2, '0');
      visualLabel.textContent = stageLabels[index];
      progressText.textContent = `${String(index + 1).padStart(2, '0')} / 05`;
      anatomyCounter.textContent = String(index + 1).padStart(2, '0');
      anatomyTitle.textContent = anatomyDetails[index][0];
      anatomyDescription.textContent = anatomyDetails[index][1];
    }
    const fraction = Math.max(0, Math.min(1, (innerHeight * .5 - rect.top) / (rect.height - innerHeight * .4)));
    progressFill.style.height = `${fraction * 100}%`;
    const panelRect = stages[index].getBoundingClientRect();
    const panelProgress = Math.max(0, Math.min(1, (target - panelRect.top) / panelRect.height));
    const entryPhase = Math.max(0, Math.min(1, (innerHeight - rect.top) / innerHeight));
    const firstProgress = Math.max(0, Math.min(1, -rect.top / stages[0].offsetHeight));
    desiredTime = entryPhase < .97 ? videoTimes[0] : reducedMotion.matches ? staticTimes[index] : index === 0 ? videoTimes[0] + (videoTimes[1] - videoTimes[0]) * firstProgress : videoTimes[index] + (videoTimes[index + 1] - videoTimes[index]) * panelProgress;
    seekVideo();
  }
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { updateJourney(); updateSharedTooth(); ticking = false; });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  updateJourney();
  updateSharedTooth();

  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
    });
  }, { rootMargin: '-40% 0px -45% 0px' });
  document.querySelectorAll('#inicio, #clinica, #tratamientos, #equipo, #contacto').forEach(section => sectionObserver.observe(section));

  const whatsappBase = 'https://wa.me/56999443110';
  document.querySelectorAll('.whatsapp-link').forEach(link => {
    const message = link.dataset.message;
    if (message) link.href = `${whatsappBase}?text=${encodeURIComponent(message)}`;
  });
  const form = document.querySelector('#contact-form');
  const result = document.querySelector('#form-result');
  const prepared = document.querySelector('#prepared-message');
  const copyButton = document.querySelector('#copy-message');
  const copyStatus = document.querySelector('#copy-status');
  const openWhatsapp = document.querySelector('#open-whatsapp');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const fields = new FormData(form);
    const name = String(fields.get('name')).trim();
    const phone = String(fields.get('phone')).trim();
    const email = String(fields.get('email')).trim();
    const interest = String(fields.get('interest')).trim();
    const message = String(fields.get('message')).trim();
    const text = `Hola BOXDENT, quisiera hacer una consulta.\n\nNombre: ${name}\nTeléfono: ${phone}${email ? `\nCorreo: ${email}` : ''}\nMotivo: ${interest}\nMensaje: ${message}`;
    prepared.textContent = text;
    const url = `${whatsappBase}?text=${encodeURIComponent(text)}`;
    openWhatsapp.href = url;
    result.hidden = false;
    copyStatus.textContent = '';
    window.open(url, '_blank', 'noopener,noreferrer');
    result.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'nearest' });
  });
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(prepared.textContent);
      copyStatus.textContent = 'Mensaje copiado. Pégalo en tu conversación de WhatsApp.';
    } catch {
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(prepared);
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = 'Selecciona y copia el mensaje para enviarlo por WhatsApp.';
    }
  });
})();
