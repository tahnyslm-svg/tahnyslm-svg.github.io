const consentKey = 'axtech-pro.consent.v1';
const policyVersion = '2026-11';
const banner = document.querySelector('#cookie-banner');
const dialog = document.querySelector('#cookie-dialog');
const audience = document.querySelector('#cookie-audience');
const switchState = document.querySelector('#cookie-switch-state');
const statusMessage = document.querySelector('#cookie-status');
const currentChoice = document.querySelector('#current-cookie-choice');
const customize = document.querySelector('#customize-cookies');
let restoreFocus = null;

function readChoice() {
  try {
    const choice = JSON.parse(localStorage.getItem(consentKey));
    if (choice?.version === policyVersion &&
        Date.parse(choice.expiresAt) > Date.now() &&
        typeof choice.categories?.audience === 'boolean') return choice;
  } catch {
    // The banner stays available if browser storage is unavailable.
  }
  return null;
}

function describe(choice) {
  if (!choice) return 'Aucun choix enregistré.';
  return choice.categories.audience
    ? "Votre choix est enregistré : mesure d'audience acceptée. Aucun outil de mesure n'est actif aujourd'hui."
    : "Votre choix est enregistré : mesure d'audience refusée.";
}

function updateSwitch(enabled) {
  audience.checked = enabled;
  switchState.textContent = enabled ? 'Activée' : 'Désactivée';
}

function saveChoice(enabled) {
  const now = new Date();
  const expiry = new Date(now);
  const day = expiry.getDate();
  expiry.setDate(1);
  expiry.setMonth(expiry.getMonth() + 6);
  const finalDay = new Date(expiry.getFullYear(), expiry.getMonth() + 1, 0).getDate();
  expiry.setDate(Math.min(day, finalDay));
  const choice = {
    id: crypto.randomUUID(),
    date: now.toISOString(),
    version: policyVersion,
    categories: { necessary: true, audience: enabled },
    expiresAt: expiry.toISOString(),
  };
  try {
    localStorage.setItem(consentKey, JSON.stringify(choice));
  } catch {
    statusMessage.textContent = 'Votre navigateur ne permet pas de mémoriser ce choix.';
    return;
  }
  if (dialog.open) dialog.close();
  banner.hidden = true;
  if (restoreFocus?.isConnected) restoreFocus.focus();
  if (currentChoice) currentChoice.textContent = describe(choice);
  statusMessage.textContent = describe(choice);
}

const saved = readChoice();
banner.hidden = Boolean(saved);
if (currentChoice) currentChoice.textContent = describe(saved);

for (const trigger of document.querySelectorAll('[data-manage-cookies]')) {
  trigger.addEventListener('click', () => {
    restoreFocus = trigger;
    banner.hidden = false;
    document.querySelector('#cookie-title').focus();
  });
}

for (const button of banner.querySelectorAll('[data-cookie-choice]')) {
  button.addEventListener('click', () => saveChoice(button.dataset.cookieChoice === 'accept'));
}

customize.addEventListener('click', () => {
  updateSwitch(readChoice()?.categories.audience ?? false);
  dialog.showModal();
});
audience.addEventListener('change', () => updateSwitch(audience.checked));
document.querySelector('#save-cookies').addEventListener('click', () => saveChoice(audience.checked));

function openLinkedArticle() {
  const article = document.getElementById(location.hash.slice(1));
  if (article?.matches('.legal-article')) article.open = true;
}

for (const link of document.querySelectorAll('.legal-toc a')) {
  link.addEventListener('click', () => {
    const article = document.getElementById(link.hash.slice(1));
    article.open = true;
    article.querySelector('summary').focus({ preventScroll: true });
  });
}
window.addEventListener('hashchange', openLinkedArticle);
openLinkedArticle();
