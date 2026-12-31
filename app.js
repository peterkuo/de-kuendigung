'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'de-kuendigung.language';
const stateStorageKey = 'de-kuendigung.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
let toastTimer = 0;

function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, options = {}) {
  if (!toast) return;
  const durationMs = options.durationMs ?? (options.undoLabel ? 4500 : 1800);
  clearTimeout(toastTimer);
  toast.replaceChildren();
  const msgSpan = document.createElement('span');
  msgSpan.textContent = String(message ?? '');
  toast.append(msgSpan);
  if (options.undoLabel && typeof options.onUndo === 'function') {
    toast.classList.add('has-action');
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toast-undo';
    undoBtn.textContent = options.undoLabel;
    undoBtn.onclick = () => {
      hideToast();
      options.onUndo();
    };
    toast.append(undoBtn);
  } else {
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

// Global error recovery escape hatch
function showFatalFallback() {
  const banner = el('fatalError');
  const msg = el('fatalMessage');
  if (!banner || !msg) return;
  const code = activeLang();
  msg.textContent = messages[code].errorFallback;
  banner.hidden = false;
}
window.addEventListener('error', showFatalFallback);
window.addEventListener('unhandledrejection', showFatalFallback);
el('fatalReset').onclick = () => {
  try { localStorage.removeItem(stateStorageKey); } catch {}
  state = defaultState();
  el('fatalError').hidden = true;
  translate();
};

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE + ' · Beta';
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function activeLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function renderBoldText(target, rawText) {
  target.replaceChildren();
  const parts = String(rawText || '').split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      target.append(strong);
    } else if (part) {
      target.append(document.createTextNode(part));
    }
  }
}

function todayLocalIso() {
  const now = new Date();
  return DinCalc.toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

function defaultState() {
  const today = todayLocalIso();
  return {
    schemaVersion: 1,
    category: 'lease',
    receiptDate: DinCalc.addDays(today, 3),
    noticeMonths: 1,
    contractEnd: '',
    senderName: '',
    senderStreet: '',
    senderCity: '',
    recipientName: '',
    recipientStreet: '',
    recipientCity: '',
    contractId: '',
    letterCity: '',
    letterDate: today,
    optConfirm: true,
    optSepa: true,
    optRegistered: false,
    optWindowGuide: true
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (['lease', 'gym', 'telecom', 'insurance'].includes(parsed.category)) base.category = parsed.category;
        if (DinCalc.parseIso(parsed.receiptDate)) base.receiptDate = parsed.receiptDate;
        if (parsed.noticeMonths === 1 || parsed.noticeMonths === 3) base.noticeMonths = parsed.noticeMonths;
        if (parsed.contractEnd === '' || DinCalc.parseIso(parsed.contractEnd)) base.contractEnd = parsed.contractEnd;
        for (const k of ['senderName', 'senderStreet', 'senderCity', 'recipientName', 'recipientStreet', 'recipientCity', 'contractId', 'letterCity']) {
          if (typeof parsed[k] === 'string') base[k] = parsed[k].slice(0, 140);
        }
        if (DinCalc.parseIso(parsed.letterDate)) base.letterDate = parsed.letterDate;
        for (const b of ['optConfirm', 'optSepa', 'optRegistered', 'optWindowGuide']) {
          if (typeof parsed[b] === 'boolean') base[b] = parsed[b];
        }
      }
    }
  } catch {}
  // Hash deep-link params (non-personal deadline parameters only)
  if (location.hash && location.hash.length > 1) {
    const hp = new URLSearchParams(location.hash.slice(1));
    const cat = hp.get('type');
    if (['lease', 'gym', 'telecom', 'insurance'].includes(cat)) base.category = cat;
    const d = hp.get('date');
    if (DinCalc.parseIso(d)) base.receiptDate = d;
    const n = Number(hp.get('notice'));
    if (n === 1 || n === 3) base.noticeMonths = n;
    const end = hp.get('end');
    if (DinCalc.parseIso(end)) base.contractEnd = end;
  }
  return base;
}

let state = loadState();
let undoSnapshot = null;

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

// Used by site.js update guard so unsaved letter input is never disrupted by reload.
function hasDraftWork() {
  return Boolean(
    state.senderName.trim() || state.senderStreet.trim() || state.senderCity.trim() ||
    state.recipientName.trim() || state.recipientStreet.trim() || state.recipientCity.trim() ||
    state.contractId.trim()
  );
}

function populateNoticeOptions() {
  const t = messages[activeLang()];
  const sel = el('noticePeriod');
  sel.replaceChildren();
  if (state.category === 'gym') {
    sel.add(new Option(t.notice1, '1'));
    sel.add(new Option(t.notice3, '3'));
  } else if (state.category === 'insurance') {
    sel.add(new Option(t.notice3Std, '3'));
    sel.add(new Option(t.notice1Kfz, '1'));
  }
  sel.value = String(state.noticeMonths);
}

function buildLetterText(calc) {
  const termFormatted = DinCalc.formatDe(calc.terminationDate);
  const sName = state.senderName.trim() || '[Vor- und Nachname]';
  const sStreet = state.senderStreet.trim() || '[Straße und Hausnummer]';
  const sCity = state.senderCity.trim() || '[PLZ und Ort]';
  const rName = state.recipientName.trim() || '[Empfänger / Unternehmen / Vermieter]';
  const rStreet = state.recipientStreet.trim() || '[Straße und Hausnummer]';
  const rCity = state.recipientCity.trim() || '[PLZ und Ort]';
  const ref = state.contractId.trim();
  const cityPrefix = state.letterCity.trim() ? `${state.letterCity.trim()}, ` : '';
  const letterDateDe = DinCalc.formatDe(state.letterDate || todayLocalIso());

  const subjectMap = {
    lease: 'Ordentliche Kündigung meines Mietvertrags',
    gym: 'Ordentliche Kündigung meiner Mitgliedschaft / meines Vertrags',
    telecom: 'Ordentliche Kündigung meines Telekommunikationsvertrags',
    insurance: 'Ordentliche Kündigung meines Versicherungsvertrags'
  };
  const contractPhraseMap = {
    lease: 'das bestehende Mietverhältnis über die oben genannte Wohnung',
    gym: 'meine oben genannte Mitgliedschaft bzw. den bestehenden Vertrag',
    telecom: 'den oben genannten Mobilfunk- bzw. Internetvertrag',
    insurance: 'den oben genannten Versicherungsvertrag'
  };

  const subject = subjectMap[state.category] + (ref ? ` (${ref})` : '');
  const paragraphs = [
    `hiermit kündige ich ${contractPhraseMap[state.category]} ordentlich und fristgerecht zum ${termFormatted}, hilfsweise zum nächstmöglichen Zeitpunkt.`
  ];
  if (state.category === 'lease') {
    paragraphs.push('Bitte teilen Sie mir einen Termin zur Wohnungsübergabe sowie die Abrechnung der hinterlegten Mietkaution rechtzeitig mit.');
  }
  if (state.optSepa) {
    paragraphs.push('Gleichzeitig widerrufe ich das erteilte SEPA-Lastschriftmandat mit Wirkung zum Beendigungszeitpunkt des Vertrags.');
  }
  if (state.optConfirm) {
    paragraphs.push('Bitte senden Sie mir zeitnah eine schriftliche Kündigungsbestätigung unter Angabe des konkreten Beendigungsdatums zu.');
  }

  return {
    sName,
    sStreet,
    sCity,
    rName,
    rStreet,
    rCity,
    ref,
    dateLine: `${cityPrefix}${letterDateDe}`,
    termFormatted,
    subject,
    paragraphs
  };
}

function renderSheet(calc) {
  const doc = buildLetterText(calc);
  const sheet = el('dinSheet');
  sheet.classList.toggle('show-guide', state.optWindowGuide);

  el('sheetSenderHead').textContent = state.senderName.trim() || 'Max Mustermann';
  const subParts = [state.senderStreet.trim(), state.senderCity.trim()].filter(Boolean);
  el('sheetSenderSub').textContent = subParts.join(' · ');

  const returnParts = [
    state.senderName.trim() || 'Absender',
    state.senderStreet.trim() || 'Straße',
    state.senderCity.trim() || 'PLZ Ort'
  ];
  el('sheetReturnLine').textContent = returnParts.join(' · ');
  el('sheetDispatchNote').textContent = state.optRegistered ? 'Einschreiben Einwurf' : '';
  el('sheetRecipient').textContent = `${doc.rName}\n${doc.rStreet}\n${doc.rCity}`;

  el('sheetInfoRefRow').hidden = !doc.ref;
  el('sheetRef').textContent = doc.ref;
  el('sheetDate').textContent = doc.dateLine;
  el('sheetTermDate').textContent = doc.termFormatted;

  el('sheetSubject').textContent = doc.subject;
  const pContainer = el('sheetParagraphs');
  pContainer.replaceChildren();
  for (const text of doc.paragraphs) {
    const p = document.createElement('p');
    p.textContent = text;
    pContainer.append(p);
  }
  el('sheetSignatureName').textContent = doc.sName;
}

function scaleSheet() {
  const stage = el('sheetStage');
  const sheet = el('dinSheet');
  if (!stage || !sheet) return;
  const naturalW = sheet.offsetWidth;
  const naturalH = sheet.offsetHeight;
  if (!naturalW || !naturalH) return;
  const availW = stage.clientWidth;
  const scale = Math.min(1, availW / naturalW);
  sheet.style.transform = `scale(${scale})`;
  stage.style.height = `${Math.ceil(naturalH * scale)}px`;
}

function renderAll() {
  const t = messages[activeLang()];
  for (const btn of document.querySelectorAll('.cat-btn')) {
    btn.setAttribute('aria-pressed', btn.dataset.cat === state.category ? 'true' : 'false');
  }
  const showNotice = state.category === 'gym' || state.category === 'insurance';
  const showEnd = state.category !== 'lease';
  el('noticeRow').hidden = !showNotice;
  el('contractEndRow').hidden = !showEnd;
  if (showNotice) populateNoticeOptions();
  el('contractEndLabel').textContent = state.category === 'insurance' ? t.contractEndInsLabel : t.contractEndLabel;

  el('receiptDate').value = state.receiptDate;
  el('contractEnd').value = state.contractEnd;
  el('senderName').value = state.senderName;
  el('senderStreet').value = state.senderStreet;
  el('senderCity').value = state.senderCity;
  el('recipientName').value = state.recipientName;
  el('recipientStreet').value = state.recipientStreet;
  el('recipientCity').value = state.recipientCity;
  el('contractId').value = state.contractId;
  el('letterCity').value = state.letterCity;
  el('letterDate').value = state.letterDate;
  el('optConfirm').checked = state.optConfirm;
  el('optSepa').checked = state.optSepa;
  el('optRegistered').checked = state.optRegistered;
  el('optWindowGuide').checked = state.optWindowGuide;

  const calc = DinCalc.calculateDeadline({
    category: state.category,
    receiptDate: state.receiptDate,
    noticeMonths: state.noticeMonths,
    contractEnd: state.contractEnd
  });

  el('outTermination').textContent = DinCalc.formatDe(calc.terminationDate);
  el('outDeadline').textContent = DinCalc.formatDe(calc.latestReceipt);
  el('outBasis').textContent = `${calc.statutoryRef} · ${t[calc.ruleKey]}`;

  const pill = el('statusBadge');
  pill.textContent = t[calc.statusKey];
  pill.classList.toggle('is-warning', Boolean(calc.missedTarget));

  const notes = [];
  if (calc.requiresWetSignature) notes.push(t.wetSignatureNote);
  if (calc.saturdayDeadline) notes.push(t.saturdayNote);
  const noteEl = el('outNote');
  if (notes.length) {
    noteEl.textContent = notes.join(' ');
    noteEl.hidden = false;
  } else {
    noteEl.textContent = '';
    noteEl.hidden = true;
  }

  renderSheet(calc);
  scaleSheet();
}

function translate() {
  const code = activeLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appName;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-md]')) renderBoldText(node, t[node.dataset.md]);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'de-kuendigung', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderAll();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

el('help').onclick = () => dialog.showModal();
document.addEventListener('keydown', event => {
  if (event.key === '?' && !dialog.open && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    dialog.showModal();
  }
});

// Category buttons
for (const btn of document.querySelectorAll('.cat-btn')) {
  btn.onclick = () => {
    const cat = btn.dataset.cat;
    if (!cat || cat === state.category) return;
    state.category = cat;
    state.noticeMonths = cat === 'insurance' ? 3 : 1;
    saveState();
    renderAll();
  };
}

el('receiptDate').onchange = e => {
  if (DinCalc.parseIso(e.target.value)) {
    state.receiptDate = e.target.value;
    saveState();
    renderAll();
  }
};
el('chipToday').onclick = () => {
  state.receiptDate = todayLocalIso();
  saveState();
  renderAll();
};
el('chipPost').onclick = () => {
  state.receiptDate = DinCalc.addDays(todayLocalIso(), 3);
  saveState();
  renderAll();
};
el('noticePeriod').onchange = e => {
  state.noticeMonths = Number(e.target.value) === 3 ? 3 : 1;
  saveState();
  renderAll();
};
el('contractEnd').onchange = e => {
  state.contractEnd = DinCalc.parseIso(e.target.value) ? e.target.value : '';
  saveState();
  renderAll();
};

const textFieldIds = [
  'senderName', 'senderStreet', 'senderCity',
  'recipientName', 'recipientStreet', 'recipientCity',
  'contractId', 'letterCity'
];
for (const id of textFieldIds) {
  el(id).oninput = e => {
    state[id] = e.target.value.slice(0, 140);
    saveState();
    renderSheet(DinCalc.calculateDeadline({
      category: state.category,
      receiptDate: state.receiptDate,
      noticeMonths: state.noticeMonths,
      contractEnd: state.contractEnd
    }));
  };
}
el('letterDate').onchange = e => {
  if (DinCalc.parseIso(e.target.value)) {
    state.letterDate = e.target.value;
    saveState();
    renderAll();
  }
};
for (const id of ['optConfirm', 'optSepa', 'optRegistered', 'optWindowGuide']) {
  el(id).onchange = e => {
    state[id] = Boolean(e.target.checked);
    saveState();
    renderAll();
  };
}

el('sampleBtn').onclick = () => {
  state.senderName = 'Max Mustermann';
  state.senderStreet = 'Musterstraße 12';
  state.senderCity = '10115 Berlin';
  state.recipientName = state.category === 'lease'
    ? 'Hausverwaltung Beispiel GmbH'
    : state.category === 'gym'
      ? 'Studio Fit Beispiel AG'
      : state.category === 'telecom'
        ? 'Beispiel Netz Telekom GmbH'
        : 'Beispiel Versicherung AG';
  state.recipientStreet = 'Beispielallee 45';
  state.recipientCity = '10117 Berlin';
  state.contractId = 'KD-8492017';
  state.letterCity = 'Berlin';
  saveState();
  renderAll();
  showToast(messages[activeLang()].sampleToast);
};

el('resetBtn').onclick = () => {
  undoSnapshot = { ...state };
  const keepCat = state.category;
  state = defaultState();
  state.category = keepCat;
  state.noticeMonths = keepCat === 'insurance' ? 3 : 1;
  saveState();
  renderAll();
  const t = messages[activeLang()];
  showToast(t.resetToast, {
    undoLabel: t.undoBtn,
    onUndo: () => {
      if (!undoSnapshot) return;
      state = { ...undoSnapshot };
      undoSnapshot = null;
      saveState();
      renderAll();
      showToast(messages[activeLang()].restoredToast);
    }
  });
};

async function copyTextSafe(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  ta.remove();
  return ok;
}

el('copyBtn').onclick = async () => {
  const calc = DinCalc.calculateDeadline({
    category: state.category,
    receiptDate: state.receiptDate,
    noticeMonths: state.noticeMonths,
    contractEnd: state.contractEnd
  });
  const doc = buildLetterText(calc);
  const plain = [
    `${doc.sName}\n${doc.sStreet}\n${doc.sCity}`,
    state.optRegistered ? 'Einschreiben Einwurf' : '',
    `${doc.rName}\n${doc.rStreet}\n${doc.rCity}`,
    doc.ref ? `Vertrags-/Kunden-Nr.: ${doc.ref}` : '',
    doc.dateLine,
    doc.subject,
    'Sehr geehrte Damen und Herren,',
    ...doc.paragraphs,
    `Mit freundlichen Grüßen\n\n\n${doc.sName}`
  ].filter(Boolean).join('\n\n');
  await copyTextSafe(plain);
  showToast(messages[activeLang()].copiedToast);
};

el('shareBtn').onclick = async () => {
  const t = messages[activeLang()];
  const calc = DinCalc.calculateDeadline({
    category: state.category,
    receiptDate: state.receiptDate,
    noticeMonths: state.noticeMonths,
    contractEnd: state.contractEnd
  });
  const catLabel = {
    lease: t.catLease,
    gym: t.catGym,
    telecom: t.catTelecom,
    insurance: t.catInsurance
  }[calc.category];
  const hashParams = new URLSearchParams({
    type: calc.category,
    date: calc.receiptDate,
    notice: String(state.noticeMonths)
  });
  if (state.contractEnd) hashParams.set('end', state.contractEnd);
  const baseUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/de-kuendigung/'
    : `${location.origin}${location.pathname}`;
  const shareUrl = `${baseUrl}#${hashParams.toString()}`;
  const summary = `${t.appName} (${catLabel})\n${t.resTermLabel}: ${DinCalc.formatDe(calc.terminationDate)} | ${t.resDeadlineLabel}: ${DinCalc.formatDe(calc.latestReceipt)} (${calc.statutoryRef})\n${shareUrl}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: t.appName, text: summary, url: shareUrl });
      return;
    } catch {}
  }
  await copyTextSafe(summary);
  showToast(t.sharedToast);
};

el('printBtn').onclick = () => {
  window.print();
};

if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => scaleSheet()).observe(el('sheetStage'));
}
window.addEventListener('resize', scaleSheet);

translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
