const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
const solutions = navigation.querySelector('details');

function closeNavigation() {
  menu.setAttribute('aria-expanded', 'false');
  solutions.open = false;
}

menu.addEventListener('click', () => {
  if (menu.getAttribute('aria-expanded') === 'true') {
    closeNavigation();
    return;
  }
  menu.setAttribute('aria-expanded', 'true');
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeNavigation();
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('header')) closeNavigation();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (solutions.open) {
    solutions.open = false;
    solutions.querySelector('summary').focus();
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    closeNavigation();
    menu.focus();
  }
});

const form = document.querySelector('#project-form');
if (form) {
  const select = document.querySelector('#solution-select');
  const status = document.querySelector('#form-status');
  const category = new URLSearchParams(window.location.search).get('solution');
  if (Array.from(select.options).some((option) => option.value === category)) {
    select.value = category;
  }

  // Option « Je souhaite être rappelé » : numéro obligatoire, moment préféré facultatif.
  const callbackToggle = form.querySelector('#callback-toggle');
  const callbackFields = form.querySelector('#callback-fields');
  const phone = form.querySelector('#callback-phone');
  const submit = form.querySelector('#project-submit');
  const defaultLabel = submit.textContent;
  const contactLine = 'contactez l’équipe à contact@axtech.fr ou au 01 70 93 55 55.';

  function syncCallback() {
    const on = callbackToggle.checked;
    callbackFields.hidden = !on;
    callbackFields.disabled = !on;
    submit.textContent = on ? 'Demander un rappel' : defaultLabel;
  }
  callbackToggle.addEventListener('change', syncCallback);
  syncCallback();

  phone.addEventListener('input', () => {
    const digits = phone.value.replace(/\D/g, '').length;
    phone.setCustomValidity(phone.value && (digits < 10 || digits > 15)
      ? 'Saisissez un numéro de téléphone complet, par exemple 06 12 34 56 78.' : '');
  });

  form.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!callbackToggle.checked) {
      status.textContent = 'Les champs obligatoires sont valides. Aucun message n’a été envoyé.';
      return;
    }
    // La demande est identifiée comme une demande de rappel pour l'équipe.
    const data = new FormData(form);
    const moment = form.querySelector('[name="moment"]:checked');
    const request = {
      type: 'demande-de-rappel',
      objet: 'Demande de rappel',
      nom: data.get('nom'),
      entreprise: data.get('entreprise'),
      email: data.get('email'),
      solution: select.value ? select.selectedOptions[0].textContent : 'Non précisée',
      message: data.get('message'),
      telephone: data.get('telephone'),
      moment: moment ? moment.closest('label').textContent.trim() : 'Non précisé',
    };
    // Circuit d'envoi : l'adresse du service de contact se règle dans l'attribut data-endpoint du formulaire.
    const endpoint = form.dataset.endpoint;
    if (!endpoint) {
      status.textContent = `Mode aperçu : votre demande de rappel n’a pas été envoyée. Pour être rappelé, ${contactLine}`;
      return;
    }
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      form.reset();
      select.dispatchEvent(new Event('change'));
      syncCallback();
      status.textContent = 'Votre demande de rappel a bien été reçue. L’équipe axtech Software vous appellera pour parler de votre projet.';
    } catch {
      status.textContent = `Votre demande de rappel n’a pas pu être envoyée. Réessayez dans un instant ou ${contactLine}`;
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
}

for (const motionToggle of document.querySelectorAll('.motion-toggle')) {
  const showcase = motionToggle.closest('.solutions-showcase, .workflow-scene');
  motionToggle.hidden = false;
  motionToggle.addEventListener('click', () => {
    const paused = showcase.toggleAttribute('data-paused');
    motionToggle.setAttribute('aria-pressed', String(paused));
  });
}

const projectSelect = document.querySelector('#solution-select');
if (projectSelect) {
  const field = projectSelect.closest('.project-type');
  const label = field.querySelector('label');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'project-type-trigger';
  trigger.className = 'project-type-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'project-type-options');
  trigger.setAttribute('aria-labelledby', `${label.id} ${trigger.id}`);
  const list = document.createElement('div');
  list.id = 'project-type-options';
  list.className = 'project-type-options';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', label.id);
  list.hidden = true;
  const choices = Array.from(projectSelect.options).filter(option => option.value).map(option => {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.tabIndex = -1;
    choice.dataset.value = option.value;
    choice.textContent = option.textContent;
    choice.setAttribute('role', 'option');
    list.append(choice);
    return choice;
  });

  function syncProjectType() {
    trigger.textContent = projectSelect.selectedOptions[0].textContent;
    for (const choice of choices) {
      choice.setAttribute('aria-selected', String(choice.dataset.value === projectSelect.value));
    }
  }

  function closeProjectTypes(returnFocus = false) {
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger.focus({ preventScroll: true });
  }

  function openProjectTypes(fallbackIndex = 0) {
    const bounds = trigger.getBoundingClientRect();
    const header = document.querySelector('header');
    const above = field.getBoundingClientRect().top - (header?.getBoundingClientRect().bottom ?? 0) - 12;
    const below = window.innerHeight - bounds.bottom - 12;
    const minimum = Math.min(choices.length * 44 + 2, 180);
    const openBelow = above < minimum && below > above;
    list.classList.toggle('opens-below', openBelow);
    list.style.setProperty('--list-max', `${Math.max(88, openBelow ? below : above)}px`);
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const selected = choices.find(choice => choice.dataset.value === projectSelect.value);
    const current = selected ?? choices[fallbackIndex];
    current.focus({ preventScroll: true });
    list.scrollTop = Math.max(0, current.offsetTop - list.clientHeight + current.offsetHeight);
  }

  field.append(trigger, list);
  label.htmlFor = trigger.id;
  projectSelect.hidden = true;
  syncProjectType();
  projectSelect.addEventListener('change', syncProjectType);
  trigger.addEventListener('click', () => {
    if (list.hidden) openProjectTypes();
    else closeProjectTypes();
  });
  trigger.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    openProjectTypes(event.key === 'ArrowUp' ? choices.length - 1 : 0);
  });
  list.addEventListener('click', event => {
    const choice = event.target.closest('[role="option"]');
    if (!choice) return;
    projectSelect.value = choice.dataset.value;
    projectSelect.dispatchEvent(new Event('input', { bubbles: true }));
    projectSelect.dispatchEvent(new Event('change', { bubbles: true }));
    closeProjectTypes(true);
  });
  list.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeProjectTypes(true);
      return;
    }
    if (event.key === 'Tab') {
      closeProjectTypes(true);
      return;
    }
    const current = choices.indexOf(document.activeElement);
    const destination = {
      ArrowDown: (current + 1) % choices.length,
      ArrowUp: (current + choices.length - 1) % choices.length,
      Home: 0,
      End: choices.length - 1,
    }[event.key];
    if (destination !== undefined) {
      event.preventDefault();
      choices[destination].focus();
    }
  });
  field.addEventListener('focusout', event => {
    if (!field.contains(event.relatedTarget)) closeProjectTypes();
  });
  document.addEventListener('pointerdown', event => {
    if (!field.contains(event.target)) closeProjectTypes();
  });
  window.addEventListener('resize', () => {
    if (!list.hidden) closeProjectTypes(true);
  });
}


/* Scènes 3D : léger relief qui suit la souris (inclinaison et reflet).
   Rien ne bouge au toucher, hors écran, en pause ou si les animations sont réduites. */
const studioScenes = Array.from(document.querySelectorAll('.studio-scene'));
if (studioScenes.length) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tilt = new Map(studioScenes.map(scene => [scene, { x: 0, y: 0, tx: 0, ty: 0, visible: false }]));
  let tiltFrame = 0;
  const watcher = new IntersectionObserver(entries => {
    for (const entry of entries) {
      tilt.get(entry.target).visible = entry.isIntersecting;
      entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting);
    }
  });
  studioScenes.forEach(scene => watcher.observe(scene));

  function tiltStep() {
    tiltFrame = 0;
    let moving = false;
    for (const [scene, t] of tilt) {
      if (!t.visible) continue;
      t.x += (t.tx - t.x) * 0.08;
      t.y += (t.ty - t.y) * 0.08;
      scene.style.setProperty('--rx', t.x.toFixed(3));
      scene.style.setProperty('--ry', t.y.toFixed(3));
      if (Math.abs(t.tx - t.x) > 0.002 || Math.abs(t.ty - t.y) > 0.002) moving = true;
    }
    if (moving) tiltFrame = requestAnimationFrame(tiltStep);
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || calm.matches) return;
    for (const [scene, t] of tilt) {
      if (!t.visible || scene.closest('[data-paused]')) { t.tx = 0; t.ty = 0; continue; }
      const box = scene.getBoundingClientRect();
      t.tx = Math.max(-1, Math.min(1, (event.clientX - (box.left + box.width / 2)) / (box.width * 0.75)));
      t.ty = Math.max(-1, Math.min(1, (event.clientY - (box.top + box.height / 2)) / (box.height * 0.9)));
    }
    if (!tiltFrame) tiltFrame = requestAnimationFrame(tiltStep);
  }, { passive: true });
}

/* Bouton « Accueil » : sur la page d'accueil elle-même, il ramène en haut de la page. */
const homeLink = document.querySelector('#navigation .nav-home');
if (homeLink && (location.pathname === '/' || location.pathname.endsWith('/index.html'))) {
  homeLink.addEventListener('click', event => {
    event.preventDefault();
    closeNavigation();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    if (location.hash) history.replaceState(null, '', location.pathname);
    document.querySelector('#contenu')?.focus({ preventScroll: true });
  });
}

/* Support et SAV : formulaire en mode aperçu (aucun envoi n'est configuré). */
const savForm = document.querySelector('#sav-form');
if (savForm) {
  const motif = savForm.querySelector('#sav-motif');
  const hint = savForm.querySelector('#sav-hint');
  const status = savForm.querySelector('#sav-status');
  const fallback = savForm.querySelector('.sav-fallback');
  const mail = savForm.querySelector('#sav-mail');
  const hints = {
    incident: 'Pour un incident, indiquez ce que vous essayiez de faire, ce qui s’est passé et le message d’erreur éventuel.',
    question: 'Précisez l’outil ou l’écran concerné et ce que vous cherchez à faire.',
    acces: 'Indiquez la personne concernée, son adresse e-mail professionnelle et l’outil auquel elle doit accéder.',
  };
  const defaultHint = 'Décrivez votre demande en quelques phrases.';
  motif.addEventListener('change', () => { hint.textContent = hints[motif.value] ?? defaultHint; });
  savForm.addEventListener('input', () => { status.textContent = ''; fallback.hidden = true; });
  savForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(savForm);
    const label = name => savForm.querySelector(`[name="${name}"]`).selectedOptions[0].textContent;
    const subject = `Support et SAV – ${label('service')} – ${label('motif')}`;
    const body = [
      `Nom : ${data.get('nom')}`,
      `Entreprise : ${data.get('entreprise')}`,
      `E-mail professionnel : ${data.get('email')}`,
      `Service concerné : ${label('service')}`,
      `Motif de la demande : ${label('motif')}`,
      '',
      'Description du problème :',
      data.get('description'),
    ].join('\n');
    mail.href = `mailto:contact@axtech.fr?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Votre demande est complète, mais elle n’a pas été envoyée : le site est en mode aperçu. Pour la transmettre, préparez l’e-mail ci-dessous ou appelez le 01 70 93 55 55.';
    fallback.hidden = false;
  });
}
