/* Standalone interaction prototype. It does not read or write app projects. */
const catalog = {
  area: [
    { id: 'allgemeine', group: 'Bewertungsbereiche', title: 'Allgemein', items: ['Rechtzeitige Abgabe', 'Vollständigkeit der geforderten Unterlagen'] },
    { id: 'reflection', group: 'Reflexion', title: 'Reflexion', items: ['Tiefe der Prozessreflexion', 'Umgang mit Schwierigkeiten', 'Konkrete Verbesserungsvorschläge'] },
    { id: 'sachebene', group: 'Bewertungsbereiche', title: 'Sachebene', items: ['Tiefe und Umfang der fachlichen Auseinandersetzung', 'Komplexität des Inhalts'] },
  ],
  product: [
    { id: 'podcast', group: 'Audioprodukte', title: 'Podcast', items: ['wirkungsvolle Eröffnung (catching ear opener)', 'sauberer Schnitt'] },
    { id: 'video', group: 'Videoprodukte', title: 'Kurzfilm', items: ['Dramaturgie', 'Bildgestaltung', 'Schnitt und Ton'] },
    { id: 'presentation', group: 'Präsentation', title: 'Multimediale Präsentation', items: ['Struktur', 'Visualisierung', 'Quellen'] },
  ],
};
const scales = [
  ['verbal', 'Zustimmungsskala (5 Stufen)'],
  ['grade', 'Notenpunkte (0–15)'],
  ['points', 'Punkte (0–10)'],
];
const initialState = {
  title: 'Feedbackbogen',
  mode: 'scales',
  preview: false,
  defaultScale: 'verbal',
  fields: [
    { label: 'Name', value: '' }, { label: 'Lerngruppe', value: '' },
    { label: 'Thema', value: '' }, { label: 'Datum', value: '' },
  ],
  footer: { date: true, signature: true, grade: true },
  blocks: [
    { id: 'general-1', catalogId: 'allgemeine', kind: 'area', title: 'Allgemein', items: ['Rechtzeitige Abgabe'], scale: 'verbal', weight: '' },
    { id: 'podcast-1', catalogId: 'podcast', kind: 'product', title: 'Podcast', items: ['wirkungsvolle Eröffnung (catching ear opener)'], scale: 'verbal', weight: '' },
  ],
};

const clone = (value) => structuredClone(value);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const $ = (selector) => document.querySelector(selector);
const sheet = $('#sheet');
const dialog = $('#edit-dialog');
const dialogContent = $('#dialog-content');
let state = clone(initialState);
let snapshots = [clone(state)];
let snapshotIndex = 0;
let activeDialog = null;
let dialogDraft = null;
let dialogTab = 'header';
let dialogTrigger = null;
let dialogReturnTarget = null;
let toastTimer = 0;
let nextId = 2;
let dragState = null;
let catalogReady = false;

async function loadCatalog() {
  try {
    const [categoriesResponse, productsResponse] = await Promise.all([
      fetch('../../content/de/categories.json'),
      fetch('../../content/de/product-formats.json'),
    ]);
    if (!categoriesResponse.ok || !productsResponse.ok) throw new Error('Katalogantwort fehlgeschlagen');
    const [categories, products] = await Promise.all([categoriesResponse.json(), productsResponse.json()]);
    if (!Array.isArray(categories) || !Array.isArray(products?.groups)) throw new Error('Katalogformat ungültig');
    const areas = categories.map((category) => ({
      id: category.id,
      group: 'Bewertungsbereiche',
      title: category.title,
      items: (category.items ?? category.groups?.flatMap((group) => group.items) ?? []).map((item) => item.label),
    }));
    const formats = products.groups.flatMap((group) => group.formats.map((format) => ({
      id: format.id,
      group: group.title,
      title: format.title,
      items: format.criteria.map((criterion) => criterion.label),
    })));
    if (!areas.length || !formats.length || areas.some((area) => !area.items.length) || formats.some((format) => !format.items.length)) throw new Error('Kataloginhalt unvollständig');
    catalog.area = areas;
    catalog.product = formats;
  } catch (error) {
    console.error('Klickdummy-Katalog konnte nicht geladen werden', error);
    $('.demo-banner').textContent = 'UI-Klickdummy · Vollständiger Inhaltskatalog konnte nicht geladen werden; Beispielinhalte aktiv';
  } finally {
    catalogReady = true;
    render();
  }
}

function announce(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
}

function commit(change) {
  const next = clone(state);
  change(next);
  if (JSON.stringify(next) === JSON.stringify(state)) return;
  state = next;
  snapshots = snapshots.slice(0, snapshotIndex + 1);
  snapshots.push(clone(state));
  snapshotIndex = snapshots.length - 1;
  render();
}

function focusGrip(kind, id, itemIndex) {
  const target = [...sheet.querySelectorAll(`[data-drag-kind="${kind}"]`)].find((handle) =>
    handle.dataset.id === id && (itemIndex === undefined || Number(handle.dataset.itemIndex) === itemIndex));
  target?.focus({ preventScroll: true });
}

function moveItem(sourceId, sourceIndex, destinationId, insertion) {
  const source = state.blocks.find((block) => block.id === sourceId);
  const destination = state.blocks.find((block) => block.id === destinationId);
  if (!source || !destination || sourceIndex < 0 || sourceIndex >= source.items.length) return null;
  const item = source.items[sourceIndex];
  if (sourceId !== destinationId && destination.items.includes(item)) {
    announce('Dieses Kriterium ist im Zielbereich bereits vorhanden.');
    return null;
  }
  const finalIndex = sourceId === destinationId && insertion > sourceIndex ? insertion - 1 : insertion;
  if (sourceId === destinationId && finalIndex === sourceIndex) return null;
  commit((next) => {
    const sourceItems = next.blocks.find((block) => block.id === sourceId).items;
    const destinationItems = next.blocks.find((block) => block.id === destinationId).items;
    const [moved] = sourceItems.splice(sourceIndex, 1);
    destinationItems.splice(finalIndex, 0, moved);
  });
  return finalIndex;
}

function optionsFor(scale) {
  if (scale === 'grade') return Array.from({ length: 16 }, (_, index) => String(index));
  if (scale === 'points') return Array.from({ length: 11 }, (_, index) => String(index));
  return ['voll', 'eher', 'teils', 'eher nicht', 'nicht'];
}

function insertion() {
  return `<div class="insert-row edit-control">
    <button type="button" data-action="add-block" ${catalogReady ? '' : 'disabled'}>+ Block hinzufügen</button>
  </div>`;
}

function blockHtml(block, index) {
  const options = optionsFor(block.scale);
  const meta = state.mode === 'checklist' ? 'Checkliste' : (scales.find(([id]) => id === block.scale)?.[1] ?? 'Skala');
  return `<section class="block" data-block-id="${escapeHtml(block.id)}" aria-label="${escapeHtml(block.title)}">
    <button type="button" class="drag-handle block-grip edit-control" data-drag-kind="block" data-id="${escapeHtml(block.id)}" aria-label="${escapeHtml(block.title)} verschieben" aria-description="Ziehen oder mit den Pfeiltasten verschieben." title="Bereich ziehen oder mit Pfeiltasten verschieben">⋮⋮</button>
    <div class="block-head"><div class="block-heading"><h2>${escapeHtml(block.title)}</h2><p class="block-meta">${escapeHtml(meta)}${block.weight ? ` · Gewichtung ${escapeHtml(block.weight)} %` : ''}</p></div>
      <button type="button" class="edit-link block-edit edit-control" data-action="edit-block" data-id="${escapeHtml(block.id)}">Bearbeiten</button></div>
    ${block.items.map((item, itemIndex) => `<div class="criterion" data-item-index="${itemIndex}">
      <button type="button" class="drag-handle item-grip edit-control" data-drag-kind="item" data-id="${escapeHtml(block.id)}" data-item-index="${itemIndex}" aria-label="${escapeHtml(item)} verschieben" aria-description="Ziehen oder mit den Pfeiltasten verschieben." title="Kriterium ziehen oder mit Pfeiltasten verschieben">⋮⋮</button>
      <div class="criterion-head"><p class="criterion-title">${itemIndex + 1}. ${escapeHtml(item)}</p></div>
      ${state.mode === 'checklist' ? '<span aria-label="Zum Abhaken">□</span>' : `<div class="criterion-options ${block.scale === 'grade' || block.scale === 'points' ? 'numeric' : ''}" aria-label="Bewertungsoptionen">${options.map((option) => `<span><span>${escapeHtml(option)}</span><span class="box" aria-hidden="true">□</span></span>`).join('')}</div>`}
    </div>`).join('') || '<p class="empty-block">Noch keine Kriterien. Hierher ziehen oder über „Bearbeiten“ auswählen.</p>'}
  </section>`;
}

function render() {
  document.body.classList.toggle('preview-mode', state.preview);
  $('#mode-scales').setAttribute('aria-pressed', String(state.mode === 'scales'));
  $('#mode-checklist').setAttribute('aria-pressed', String(state.mode === 'checklist'));
  $('#preview-button').setAttribute('aria-pressed', String(state.preview));
  $('#preview-button').textContent = state.preview ? 'Bearbeiten' : 'Vorschau';
  $('#undo-button').disabled = snapshotIndex === 0;
  $('#redo-button').disabled = snapshotIndex === snapshots.length - 1;
  const fieldHtml = state.fields.map((field) => `<div class="header-field"><strong>${escapeHtml(field.label)}:</strong>${field.value ? `<span class="field-value">${escapeHtml(field.value)}</span>` : '<span class="field-line"></span>'}</div>`).join('');
  const footerLabels = [['date', 'Datum'], ['signature', 'Unterschrift'], ['grade', 'Bewertung']];
  sheet.innerHTML = `<h1 class="sheet-title"><span>${escapeHtml(state.title)}</span><button type="button" class="edit-link edit-control" data-action="edit-document" data-tab="title">Titel bearbeiten</button></h1>
    <div class="document-row header-row"><div class="header-fields">${fieldHtml}</div><button type="button" class="edit-link context-action edit-control" data-action="edit-document" data-tab="header">Kopfdaten bearbeiten</button></div>
    <div class="sheet-body">${state.blocks.map(blockHtml).join('')}${insertion()}</div>
    <section class="feedback"><h2>Feedback / Anmerkungen</h2><div class="rule"></div><div class="rule"></div><div class="rule"></div><div class="rule"></div></section>
    <div class="document-row footer-row"><div class="footer-fields">${footerLabels.filter(([id]) => state.footer[id]).map(([, label]) => `<span class="footer-field"><strong>${label}:</strong><i></i></span>`).join('')}</div><button type="button" class="edit-link context-action edit-control" data-action="edit-document" data-tab="footer">Fußzeile bearbeiten</button></div>`;
}

function closeMenus() {
  $('#project-menu').hidden = true;
  $('#export-menu').hidden = true;
  $('#project-trigger').setAttribute('aria-expanded', 'false');
  $('#export-trigger').setAttribute('aria-expanded', 'false');
}

function toggleMenu(name) {
  const menu = $(`#${name}-menu`);
  const trigger = $(`#${name}-trigger`);
  const willOpen = menu.hidden;
  closeMenus();
  menu.hidden = !willOpen;
  trigger.setAttribute('aria-expanded', String(willOpen));
}

function openDialog(type, trigger, extra = {}) {
  closeMenus();
  dialogTrigger = trigger;
  dialogReturnTarget = {
    action: trigger.dataset.action,
    id: trigger.dataset.id,
    tab: trigger.dataset.tab,
    kind: trigger.dataset.kind,
    position: trigger.dataset.position,
  };
  activeDialog = { type, ...extra };
  if (type === 'document') {
    dialogTab = extra.tab ?? 'header';
    dialogDraft = clone({ title: state.title, fields: state.fields, footer: state.footer, defaultScale: state.defaultScale });
  } else if (type === 'block') {
    dialogDraft = clone(state.blocks.find((block) => block.id === extra.id));
  } else {
    dialogDraft = { step: 0, query: '', group: '', items: [], scale: state.defaultScale, weight: '', choice: null };
  }
  renderDialog();
  dialog.showModal();
  $('#dialog-close').focus();
}

function scaleSelect(value) {
  return `<label class="field-label">Skala<select data-draft="scale">${scales.map(([id, name]) => `<option value="${id}" ${value === id ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
}

function documentDialog() {
  const tabs = [['title', 'Titel'], ['header', 'Kopfdaten'], ['footer', 'Fußzeile und Vorgaben']];
  const nav = `<div class="dialog-tabs" role="tablist" aria-label="Dokumentbereiche">${tabs.map(([id, title]) => `<button type="button" role="tab" data-dialog-tab="${id}" aria-selected="${dialogTab === id}">${title}</button>`).join('')}</div>`;
  let panel = '';
  if (dialogTab === 'title') panel = `<div class="form-stack"><label class="field-label">Dokumenttitel<input data-draft="title" maxlength="120" value="${escapeHtml(dialogDraft.title)}" /></label></div>`;
  if (dialogTab === 'header') panel = `<div class="form-stack"><p>Diese Felder erscheinen oben auf dem Blatt.</p>${dialogDraft.fields.map((field, index) => `<div class="field-pair"><label class="field-label">Feld ${index + 1}<input data-field-index="${index}" data-part="label" maxlength="50" value="${escapeHtml(field.label)}" /></label><label class="field-label">Vorausfüllung<input data-field-index="${index}" data-part="value" maxlength="100" value="${escapeHtml(field.value)}" /></label></div>`).join('')}<button class="secondary-button" type="button" data-dialog-action="add-field">+ Kopffeld hinzufügen</button></div>`;
  if (dialogTab === 'footer') panel = `<div class="form-stack"><p>Diese Felder erscheinen am Blattende.</p>${[['date', 'Datum'], ['signature', 'Unterschrift'], ['grade', 'Bewertung']].map(([id, title]) => `<label class="checkbox-row"><input type="checkbox" data-footer="${id}" ${dialogDraft.footer[id] ? 'checked' : ''} /><span>${title}</span></label>`).join('')}<label class="field-label">Vorgabe für neue Bereiche<select data-draft="defaultScale">${scales.map(([id, name]) => `<option value="${id}" ${dialogDraft.defaultScale === id ? 'selected' : ''}>${name}</option>`).join('')}</select></label></div>`;
  return `${nav}${panel}<div class="dialog-actions"><button type="button" data-dialog-action="cancel">Abbrechen</button><button type="button" class="primary-button" data-dialog-action="save-document">Übernehmen</button></div>`;
}

function blockDialog() {
  const source = catalog[dialogDraft.kind].find((entry) => entry.id === dialogDraft.catalogId);
  const available = [...new Set([...(source?.items ?? []), ...dialogDraft.items])];
  return `<div class="form-stack"><label class="field-label">Blocktitel<input data-draft="title" maxlength="100" value="${escapeHtml(dialogDraft.title)}" /></label>${scaleSelect(dialogDraft.scale)}<label class="field-label">Gewichtung in Prozent<input type="number" data-draft="weight" min="0" max="100" value="${escapeHtml(dialogDraft.weight)}" /></label><h3>Kriterien</h3>${available.map((item, index) => `<label class="checkbox-row"><input type="checkbox" data-item="${index}" ${dialogDraft.items.includes(item) ? 'checked' : ''} /><span>${escapeHtml(item)}</span></label>`).join('')}</div>
    <div class="dialog-actions"><button type="button" class="danger-button" data-dialog-action="remove-block">Block entfernen</button><button type="button" class="primary-button" data-dialog-action="save-block">Übernehmen</button></div>`;
}

function addDialog() {
  const kind = activeDialog.kind;
  if (!kind) return `<p>Was möchtest du zum Bogen hinzufügen?</p><div class="choice-grid block-kind-choices">
    <button type="button" data-dialog-action="choose-kind" data-kind="area"><strong>Bewertungsbereich</strong><span>Allgemeine Kriterien auswählen</span></button>
    <button type="button" data-dialog-action="choose-kind" data-kind="product"><strong>Produkt</strong><span>Produktformat und Kriterien auswählen</span></button>
    </div><div class="dialog-actions"><button type="button" data-dialog-action="cancel">Abbrechen</button></div>`;
  if (kind === 'area' && dialogDraft.step === 2) return `<button type="button" class="secondary-button" data-dialog-action="back">← Bewertungsbereich auswählen</button>
    <p>Wähle Kriterien und Einstellungen für „${escapeHtml(dialogDraft.choice.title)}“.</p>
    <div class="form-stack">${dialogDraft.choice.items.map((item, index) => `<label class="checkbox-row"><input type="checkbox" data-item="${index}" ${dialogDraft.items.includes(item) ? 'checked' : ''} /><span>${escapeHtml(item)}</span></label>`).join('')}${scaleSelect(dialogDraft.scale)}<label class="field-label">Gewichtung in Prozent<input type="number" data-draft="weight" min="0" max="100" value="${escapeHtml(dialogDraft.weight)}" /></label></div>
    <div class="dialog-actions"><button type="button" data-dialog-action="cancel">Abbrechen</button><button type="button" class="primary-button" data-dialog-action="insert" ${dialogDraft.items.length ? '' : 'disabled'}>Zum Blatt hinzufügen</button></div>`;
  const groups = [...new Set(catalog[kind].map((entry) => entry.group))];
  const search = `<label class="field-label picker-search">${kind === 'product' ? 'Formate suchen' : 'Bereiche suchen'}<input type="search" id="picker-search" placeholder="Name oder Kriterium suchen" value="${escapeHtml(dialogDraft.query)}" /></label>`;
  if (kind === 'product') return `<button type="button" class="secondary-button picker-kind-back" data-dialog-action="back-kind">← Blockart wählen</button>${search}<div class="product-columns ${dialogDraft.choice ? 'has-choice' : ''}">
    <nav class="product-groups" aria-label="Produktgruppen"><h3>Produktgruppen</h3>${[['', 'Alle Formate'], ...groups.map((group) => [group, group])].map(([id, label]) => `<button type="button" data-group-choice="${escapeHtml(id)}" aria-pressed="${dialogDraft.group === id}"><span>${escapeHtml(label)}</span><span class="group-count" data-group-count="${escapeHtml(id)}"></span></button>`).join('')}</nav>
    <section class="product-pane" aria-label="Formate"><div class="product-pane-head"><h3 id="product-pane-title"></h3><span id="product-pane-count"></span></div>
    <div class="product-list">${catalog.product.map((entry) => `<button type="button" class="product-choice" data-dialog-action="choose" data-choice="${entry.id}" data-search="${escapeHtml((entry.title + ' ' + entry.items.join(' ')).toLowerCase())}" data-group="${escapeHtml(entry.group)}" aria-pressed="${dialogDraft.choice?.id === entry.id}"><strong>${escapeHtml(entry.title)}</strong><small>${escapeHtml(entry.group)}</small></button>`).join('')}</div>
    <p id="no-results" hidden>Keine passenden Formate in dieser Gruppe gefunden.</p></section>
    <section class="product-detail" aria-label="Kriterien und Einstellungen"><div class="product-detail-head"><button type="button" class="secondary-button product-back" data-dialog-action="back">← Formate</button><h3>${dialogDraft.choice ? escapeHtml(dialogDraft.choice.title) : 'Kriterien und Einstellungen'}</h3></div>
    ${dialogDraft.choice ? `<p>Wähle die Kriterien für dieses Format.</p><div class="product-detail-scroll">${dialogDraft.choice.items.map((item, index) => `<label class="checkbox-row"><input type="checkbox" data-item="${index}" ${dialogDraft.items.includes(item) ? 'checked' : ''} /><span>${escapeHtml(item)}</span></label>`).join('')}</div><div class="product-detail-settings">${scaleSelect(dialogDraft.scale)}<label class="field-label">Gewichtung in Prozent<input type="number" data-draft="weight" min="0" max="100" value="${escapeHtml(dialogDraft.weight)}" /></label></div>` : '<p class="product-placeholder">Wähle links ein Format. Hier erscheinen die zugehörigen Kriterien und Einstellungen.</p>'}
    <div class="dialog-actions"><button type="button" data-dialog-action="cancel">Abbrechen</button><button type="button" class="primary-button" data-dialog-action="insert" ${dialogDraft.items.length ? '' : 'disabled'}>Zum Blatt hinzufügen</button></div></section></div>`;
  return `<button type="button" class="secondary-button picker-kind-back" data-dialog-action="back-kind">← Blockart wählen</button>${search}<div class="picker-results">${groups.map((group) => `<h3 class="choice-group" data-group-heading="${escapeHtml(group)}">${escapeHtml(group)}</h3><div class="choice-grid">${catalog[kind].filter((entry) => entry.group === group).map((entry) => `<button type="button" data-dialog-action="choose" data-choice="${entry.id}" data-search="${escapeHtml((entry.title + ' ' + entry.items.join(' ')).toLowerCase())}" data-group="${escapeHtml(group)}">${escapeHtml(entry.title)}</button>`).join('')}</div>`).join('')}</div>
    <p id="no-results" hidden>Keine passenden Bereiche gefunden.</p>
    <div class="dialog-actions"><button type="button" data-dialog-action="cancel">Abbrechen</button></div>`;
}

function filterChoices() {
  const query = dialogDraft.query.toLocaleLowerCase().trim();
  const group = dialogDraft.group;
  if (activeDialog.kind === 'product') {
    let visible = 0;
    const counts = new Map();
    dialogContent.querySelectorAll('[data-choice]').forEach((button) => {
      const matches = !query || button.dataset.search.includes(query);
      counts.set(button.dataset.group, (counts.get(button.dataset.group) ?? 0) + Number(matches));
      button.hidden = !matches || Boolean(group && button.dataset.group !== group);
      if (!button.hidden) visible += 1;
    });
    dialogContent.querySelectorAll('[data-group-choice]').forEach((button) => {
      const id = button.dataset.groupChoice;
      button.setAttribute('aria-pressed', String(id === group));
      button.querySelector('[data-group-count]').textContent = String(id ? counts.get(id) ?? 0 : [...counts.values()].reduce((sum, count) => sum + count, 0));
    });
    $('#product-pane-title').textContent = group || 'Alle Formate';
    $('#product-pane-count').textContent = `${visible} ${visible === 1 ? 'Format' : 'Formate'}`;
    $('#no-results').hidden = visible > 0;
    return;
  }
  let visible = 0;
  dialogContent.querySelectorAll('[data-choice]').forEach((button) => {
    button.hidden = Boolean((group && button.dataset.group !== group) || (query && !button.dataset.search.includes(query)));
    if (!button.hidden) visible += 1;
  });
  dialogContent.querySelectorAll('[data-group-heading]').forEach((heading) => {
    heading.hidden = ![...dialogContent.querySelectorAll(`[data-group="${CSS.escape(heading.dataset.groupHeading)}"]`)].some((button) => !button.hidden);
  });
  $('#no-results').hidden = visible > 0;
}

function renderDialog() {
  const title = activeDialog.type === 'document' ? 'Dokument bearbeiten' : activeDialog.type === 'block' ? dialogDraft.title : !activeDialog.kind ? 'Block hinzufügen' : activeDialog.kind === 'product' ? 'Produkt auswählen' : (dialogDraft.step === 1 ? 'Bewertungsbereich auswählen' : dialogDraft.choice.title);
  $('#dialog-title').textContent = title;
  dialog.classList.toggle('dialog--product-picker', activeDialog.type === 'add' && activeDialog.kind === 'product');
  dialog.classList.toggle('dialog--product-selected', activeDialog.type === 'add' && activeDialog.kind === 'product' && Boolean(dialogDraft.choice));
  dialogContent.innerHTML = activeDialog.type === 'document' ? documentDialog() : activeDialog.type === 'block' ? blockDialog() : addDialog();
  if (activeDialog.type === 'add' && activeDialog.kind && (activeDialog.kind === 'product' || dialogDraft.step === 1)) filterChoices();
}

function closeDialog() { dialog.close(); }

function dragTargets() {
  return [...sheet.querySelectorAll('.sheet-body > .block')];
}

function updateDropTarget(clientX, clientY) {
  if (!dragState?.active) return;
  dragState.clientX = clientX;
  dragState.clientY = clientY;
  const targets = dragTargets();
  sheet.querySelectorAll('.drop-target,.drop-before,.drop-after').forEach((target) => target.classList.remove('drop-target', 'drop-before', 'drop-after'));
  if (dragState.kind === 'block') {
    const insertion = targets.findIndex((target) => clientY < target.getBoundingClientRect().top + target.getBoundingClientRect().height / 2);
    const position = insertion === -1 ? targets.length : insertion;
    dragState.destination = position > dragState.sourceIndex ? position - 1 : position;
    if (dragState.destination !== dragState.sourceIndex) targets[dragState.destination]?.classList.add('drop-target');
  } else {
    const destinationBlock = targets.find((target) => clientY <= target.getBoundingClientRect().bottom) ?? targets.at(-1);
    const criteria = [...destinationBlock.querySelectorAll('.criterion')];
    const insertion = criteria.findIndex((target) => clientY < target.getBoundingClientRect().top + target.getBoundingClientRect().height / 2);
    dragState.destinationBlockId = destinationBlock.dataset.blockId;
    dragState.destinationInsertion = insertion === -1 ? criteria.length : insertion;
    const unchanged = dragState.destinationBlockId === dragState.id &&
      (dragState.destinationInsertion === dragState.sourceIndex || dragState.destinationInsertion === dragState.sourceIndex + 1);
    if (!unchanged) {
      destinationBlock.classList.add('drop-target');
      if (criteria.length) (criteria[dragState.destinationInsertion] ?? criteria.at(-1)).classList.add(dragState.destinationInsertion < criteria.length ? 'drop-before' : 'drop-after');
    }
  }
  dragState.chip.style.left = `${Math.min(clientX + 16, innerWidth - dragState.chip.offsetWidth - 12)}px`;
  dragState.chip.style.top = `${Math.max(12, Math.min(clientY + 16, innerHeight - dragState.chip.offsetHeight - 12))}px`;
}

function scrollWhileDragging() {
  if (!dragState?.active) return;
  const edge = 72;
  const speed = dragState.clientY < edge ? -15 : dragState.clientY > innerHeight - edge ? 15 : 0;
  if (speed) {
    window.scrollBy(0, speed);
    updateDropTarget(dragState.clientX, dragState.clientY);
  }
  requestAnimationFrame(scrollWhileDragging);
}

function clearDrag() {
  if (!dragState) return;
  dragState.sourceElement.classList.remove('drag-source');
  sheet.querySelectorAll('.drop-target,.drop-before,.drop-after').forEach((target) => target.classList.remove('drop-target', 'drop-before', 'drop-after'));
  dragState.chip?.remove();
  document.body.classList.remove('is-dragging');
  if (dragState.handle.hasPointerCapture(dragState.pointerId)) dragState.handle.releasePointerCapture(dragState.pointerId);
  dragState = null;
}

sheet.addEventListener('pointerdown', (event) => {
  const handle = event.target.closest('[data-drag-kind]');
  if (!handle || state.preview || dragState || (event.pointerType === 'mouse' && event.button !== 0)) return;
  const kind = handle.dataset.dragKind;
  const id = handle.dataset.id;
  const sourceIndex = kind === 'block' ? state.blocks.findIndex((block) => block.id === id) : Number(handle.dataset.itemIndex);
  const sourceElement = handle.closest(kind === 'block' ? '.block' : '.criterion');
  dragState = { handle, pointerId: event.pointerId, kind, id, sourceIndex, sourceElement, startX: event.clientX, startY: event.clientY, clientX: event.clientX, clientY: event.clientY, destination: sourceIndex, active: false, chip: null };
  handle.setPointerCapture(event.pointerId);
  event.preventDefault();
});

window.addEventListener('pointermove', (event) => {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  if (!dragState.active && Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) < 7) return;
  if (!dragState.active) {
    dragState.active = true;
    dragState.sourceElement.classList.add('drag-source');
    document.body.classList.add('is-dragging');
    const label = dragState.kind === 'block' ? state.blocks[dragState.sourceIndex].title : state.blocks.find((block) => block.id === dragState.id).items[dragState.sourceIndex];
    dragState.chip = document.createElement('div');
    dragState.chip.className = 'drag-chip';
    dragState.chip.textContent = label;
    document.body.append(dragState.chip);
    requestAnimationFrame(scrollWhileDragging);
  }
  updateDropTarget(event.clientX, event.clientY);
});

window.addEventListener('pointerup', (event) => {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  updateDropTarget(event.clientX, event.clientY);
  const { active, kind, id, sourceIndex, destination, destinationBlockId, destinationInsertion } = dragState;
  clearDrag();
  if (!active) return;
  if (kind === 'block') {
    if (destination === sourceIndex) return;
    commit((next) => { const [block] = next.blocks.splice(sourceIndex, 1); next.blocks.splice(destination, 0, block); });
    focusGrip('block', id);
    announce('Bewertungsblock verschoben.');
  } else {
    const finalIndex = moveItem(id, sourceIndex, destinationBlockId, destinationInsertion);
    if (finalIndex === null) return;
    focusGrip('item', destinationBlockId, finalIndex);
    announce('Kriterium verschoben.');
  }
});
window.addEventListener('pointercancel', (event) => { if (dragState?.pointerId === event.pointerId) clearDrag(); });

sheet.addEventListener('keydown', (event) => {
  const grip = event.target.closest('[data-drag-kind]');
  if (!grip || state.preview || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === 'ArrowUp' ? -1 : 1;
  const id = grip.dataset.id;
  if (grip.dataset.dragKind === 'block') {
    const index = state.blocks.findIndex((block) => block.id === id);
    const destination = index + step;
    if (index < 0 || destination < 0 || destination >= state.blocks.length) return;
    commit((next) => { [next.blocks[index], next.blocks[destination]] = [next.blocks[destination], next.blocks[index]]; });
    focusGrip('block', id);
    announce('Bewertungsblock verschoben.');
    return;
  }
  const blockIndex = state.blocks.findIndex((block) => block.id === id);
  const block = state.blocks[blockIndex];
  const index = Number(grip.dataset.itemIndex);
  if (!block) return;
  const destinationBlock = step < 0 && index === 0 ? state.blocks[blockIndex - 1] : step > 0 && index === block.items.length - 1 ? state.blocks[blockIndex + 1] : block;
  if (!destinationBlock) return;
  const insertion = destinationBlock === block ? index + (step < 0 ? -1 : 2) : step < 0 ? destinationBlock.items.length : 0;
  const finalIndex = moveItem(id, index, destinationBlock.id, insertion);
  if (finalIndex === null) return;
  focusGrip('item', destinationBlock.id, finalIndex);
  announce('Kriterium verschoben.');
});

sheet.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || state.preview) return;
  if (button.dataset.action === 'edit-document') openDialog('document', button, { tab: button.dataset.tab });
  if (button.dataset.action === 'edit-block') openDialog('block', button, { id: button.dataset.id });
  if (button.dataset.action === 'add-block') openDialog('add', button, { kind: null, position: state.blocks.length });
});

dialogContent.addEventListener('input', (event) => {
  const target = event.target;
  if (target.id === 'picker-search') { dialogDraft.query = target.value; dialogDraft.group = ''; filterChoices(); return; }
  if (target.dataset.fieldIndex !== undefined) { dialogDraft.fields[Number(target.dataset.fieldIndex)][target.dataset.part] = target.value; return; }
  if (target.dataset.draft) dialogDraft[target.dataset.draft] = target.value;
});
dialogContent.addEventListener('change', (event) => {
  const target = event.target;
  if (target.dataset.draft) dialogDraft[target.dataset.draft] = target.value;
  if (target.dataset.footer) { dialogDraft.footer[target.dataset.footer] = target.checked; return; }
  if (target.dataset.item !== undefined) {
    const available = activeDialog.type === 'block'
      ? [...new Set([...(catalog[dialogDraft.kind].find((entry) => entry.id === dialogDraft.catalogId)?.items ?? []), ...dialogDraft.items])]
      : dialogDraft.choice.items;
    const item = available[Number(target.dataset.item)];
    dialogDraft.items = target.checked ? [...new Set([...dialogDraft.items, item])] : dialogDraft.items.filter((value) => value !== item);
    const finish = dialogContent.querySelector('[data-dialog-action="insert"]');
    if (finish) finish.disabled = dialogDraft.items.length === 0;
  }
});
dialogContent.addEventListener('click', (event) => {
  const group = event.target.closest('[data-group-choice]');
  if (group) { dialogDraft.group = group.dataset.groupChoice; filterChoices(); return; }
  const tab = event.target.closest('[data-dialog-tab]');
  if (tab) { dialogTab = tab.dataset.dialogTab; renderDialog(); dialogContent.querySelector(`[data-dialog-tab="${dialogTab}"]`).focus(); return; }
  const button = event.target.closest('[data-dialog-action]');
  if (!button) return;
  const action = button.dataset.dialogAction;
  if (action === 'cancel') { closeDialog(); return; }
  if (action === 'choose-kind') {
    activeDialog.kind = button.dataset.kind;
    dialogDraft.step = 1;
    renderDialog();
    $('#picker-search').focus();
    return;
  }
  if (action === 'back-kind') {
    activeDialog.kind = null;
    dialogDraft = { step: 0, query: '', group: '', items: [], scale: state.defaultScale, weight: '', choice: null };
    renderDialog();
    dialogContent.querySelector('[data-dialog-action="choose-kind"]')?.focus();
    return;
  }
  if (action === 'add-field') { dialogDraft.fields.push({ label: 'Neues Feld', value: '' }); renderDialog(); return; }
  if (action === 'save-document') {
    commit((next) => { next.title = dialogDraft.title.trim() || 'Feedbackbogen'; next.fields = dialogDraft.fields.filter((field) => field.label.trim()); next.footer = dialogDraft.footer; next.defaultScale = dialogDraft.defaultScale; });
    closeDialog(); return;
  }
  if (action === 'save-block') {
    if (!dialogDraft.items.length) { announce('Wähle mindestens ein Kriterium.'); return; }
    commit((next) => { const index = next.blocks.findIndex((block) => block.id === dialogDraft.id); next.blocks[index] = clone(dialogDraft); });
    closeDialog(); return;
  }
  if (action === 'remove-block') {
    if (confirm(`„${dialogDraft.title}“ aus dem Klickdummy entfernen?`)) { commit((next) => { next.blocks = next.blocks.filter((block) => block.id !== dialogDraft.id); }); closeDialog(); }
    return;
  }
  if (action === 'choose') {
    const productScroll = activeDialog.kind === 'product' ? dialogContent.querySelector('.product-pane')?.scrollTop : null;
    dialogDraft.choice = catalog[activeDialog.kind].find((entry) => entry.id === button.dataset.choice);
    dialogDraft.step = 2;
    dialogDraft.items = [];
    dialogDraft.scale = state.defaultScale;
    dialogDraft.weight = '';
    renderDialog();
    if (productScroll !== null) dialogContent.querySelector('.product-pane').scrollTop = productScroll;
    dialogContent.querySelector('[data-item]')?.focus();
    return;
  }
  if (action === 'back') {
    if (activeDialog.kind === 'product') {
      dialogDraft.choice = null;
      dialogDraft.items = [];
    } else dialogDraft.step = 1;
    renderDialog();
    (activeDialog.kind === 'product' ? dialogContent.querySelector('[data-choice]:not([hidden])') : $('#picker-search'))?.focus();
    return;
  }
  if (action === 'insert') {
    if (!dialogDraft.items.length) return;
    commit((next) => { next.blocks.splice(activeDialog.position, 0, { id: `${dialogDraft.choice.id}-${++nextId}`, catalogId: dialogDraft.choice.id, kind: activeDialog.kind, title: dialogDraft.choice.title, items: clone(dialogDraft.items), scale: dialogDraft.scale, weight: dialogDraft.weight }); });
    closeDialog();
  }
});

$('#dialog-close').addEventListener('click', closeDialog);
dialog.addEventListener('close', () => {
  activeDialog = null;
  dialogDraft = null;
  const returnTarget = [...sheet.querySelectorAll('button[data-action]')].find((button) =>
    Object.entries(dialogReturnTarget ?? {}).every(([key, value]) => value === undefined || button.dataset[key] === value));
  (dialogTrigger?.isConnected ? dialogTrigger : returnTarget ?? $('#preview-button')).focus({ preventScroll: true });
  dialogTrigger = null;
  dialogReturnTarget = null;
});
$('#project-trigger').addEventListener('click', () => toggleMenu('project'));
$('#export-trigger').addEventListener('click', () => toggleMenu('export'));
$('#project-menu').addEventListener('click', (event) => {
  const action = event.target.closest('button')?.dataset.project;
  if (!action) return;
  closeMenus();
  if (action === 'reset') {
    if (confirm('Den Klickdummy auf den Ausgangsbogen zurücksetzen?')) { commit((next) => Object.assign(next, clone(initialState))); announce('Klickdummy zurückgesetzt.'); }
  } else announce(`${action === 'open' ? 'Config öffnen' : 'Config herunterladen'} ist im Klickdummy nur als Bedienweg dargestellt.`);
});
$('#export-menu').addEventListener('click', (event) => {
  const format = event.target.closest('button')?.dataset.export;
  if (!format) return;
  closeMenus();
  announce(`Klickdummy: ${format} würde hier erzeugt. Es wurde keine Datei erstellt.`);
});
$('#mode-scales').addEventListener('click', () => commit((next) => { next.mode = 'scales'; }));
$('#mode-checklist').addEventListener('click', () => commit((next) => { next.mode = 'checklist'; }));
$('#preview-button').addEventListener('click', () => { state.preview = !state.preview; render(); announce(state.preview ? 'Saubere Vorschau angezeigt.' : 'Bearbeitung wieder aktiv.'); });
$('#undo-button').addEventListener('click', () => { if (snapshotIndex > 0) { const preview = state.preview; state = clone(snapshots[--snapshotIndex]); state.preview = preview; render(); announce('Änderung rückgängig gemacht.'); } });
$('#redo-button').addEventListener('click', () => { if (snapshotIndex < snapshots.length - 1) { const preview = state.preview; state = clone(snapshots[++snapshotIndex]); state.preview = preview; render(); announce('Änderung wiederholt.'); } });
$('#language-choice').addEventListener('change', (event) => { event.target.value = 'Deutsch'; announce('Der Klickdummy ist nur auf Deutsch ausgearbeitet.'); });
document.addEventListener('click', (event) => { if (!event.target.closest('.menu-anchor')) closeMenus(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenus(); });
render();
void loadCatalog();
