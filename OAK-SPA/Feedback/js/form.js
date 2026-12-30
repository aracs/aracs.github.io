/** OAK Serinity SPA — Guest feedback form logic (connected, compressed photos) */
import { I18N } from './i18n.js';
import {
  RITUAL_MEDIA, MAX_PHOTOS, MAX_UPLOAD_BYTES, LOCAL_STORAGE_KEY,
} from './config.js';
import { getOverallIconSvg, getOakLeafSvg, renderLeafRowHtml } from './icons.js';
import { compressImageSource, createSamplePhoto } from './photos.js';
import { submitFeedback } from './client.js';
import {
  escapeHtml, getTodayISO, formatDisplayDate, generateReference,
  normalizePhotos, photoSrc, showToast,
} from './utils.js';

const state = {
  lang: 'en',
  selectedRituals: new Set(),
  overallRating: null,
  returnIntent: null,
  serviceRatings: {},
  souvenirPhotos: [],
  sampleCursor: 0,
  lastSubmittedEntry: null,
  submitting: false,
};

const dom = {
  langEnBtn: document.getElementById('langEnBtn'),
  langFrBtn: document.getElementById('langFrBtn'),
  introSection: document.getElementById('introSection'),
  form: document.getElementById('spaFeedbackForm'),
  formErrorBanner: document.getElementById('formErrorBanner'),
  formErrorTitle: document.getElementById('formErrorTitle'),
  formErrorDetail: document.getElementById('formErrorDetail'),
  ritualChips: document.getElementById('ritualChips'),
  overallScale: document.getElementById('overallScale'),
  overallSelectedText: document.getElementById('overallSelectedText'),
  returnOptions: document.getElementById('returnOptions'),
  serviceRatingsContainer: document.getElementById('serviceRatingsContainer'),
  guestNote: document.getElementById('guestNote'),
  noteCharCount: document.getElementById('noteCharCount'),
  guestName: document.getElementById('guestName'),
  visitDate: document.getElementById('visitDate'),
  allowShowcase: document.getElementById('allowShowcase'),
  photoDropzone: document.getElementById('photoDropzone'),
  photoInput: document.getElementById('photoInput'),
  generateSamplePhotoBtn: document.getElementById('generateSamplePhotoBtn'),
  photoErrorMsg: document.getElementById('photoErrorMsg'),
  photoGalleryWrapper: document.getElementById('photoGalleryWrapper'),
  photoGalleryGrid: document.getElementById('photoGalleryGrid'),
  photoCountBadge: document.getElementById('photoCountBadge'),
  addMorePhotoBtn: document.getElementById('addMorePhotoBtn'),
  addAnotherSampleBtn: document.getElementById('addAnotherSampleBtn'),
  submitFeedbackBtn: document.getElementById('submitFeedbackBtn'),
  submitBtnText: document.getElementById('submitBtnText'),
  receiptSection: document.getElementById('receiptSection'),
  keepsakeCard: document.getElementById('keepsakeCard'),
  toggleJsonBtn: document.getElementById('toggleJsonBtn'),
  jsonToggleCaret: document.getElementById('jsonToggleCaret'),
  jsonPanel: document.getElementById('jsonPanel'),
  jsonOutput: document.getElementById('jsonOutput'),
  copyJsonBtn: document.getElementById('copyJsonBtn'),
  newEntryBtn: document.getElementById('newEntryBtn'),
  receiptOpenArchiveBtn: document.getElementById('receiptOpenArchiveBtn'),
  openArchiveBtn: document.getElementById('openArchiveBtn'),
  archiveCount: document.getElementById('archiveCount'),
  archiveModal: document.getElementById('archiveModal'),
  archiveList: document.getElementById('archiveList'),
  closeArchiveBtn: document.getElementById('closeArchiveBtn'),
  closeArchiveFooterBtn: document.getElementById('closeArchiveFooterBtn'),
  clearArchiveBtn: document.getElementById('clearArchiveBtn'),
  lightbox: document.getElementById('lightbox'),
  lightboxImg: document.getElementById('lightboxImg'),
  lightboxCaption: document.getElementById('lightboxCaption'),
  lightboxClose: document.getElementById('lightboxClose'),
};

function t(key) { return I18N[state.lang][key]; }

/* ------------------------------ Local test log --------------------------- */
function loadArchive() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveArchive(entries) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    try { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries.slice(0, 5))); } catch { /* quota */ }
  }
  updateArchiveCounter();
}

function updateArchiveCounter() {
  dom.archiveCount.textContent = `(${loadArchive().length})`;
}

/* ------------------------- Interactive form controls -------------------- */
function renderRitualChips() {
  dom.ritualChips.innerHTML = '';
  t('rituals').forEach((item) => {
    const isActive = state.selectedRituals.has(item.id);
    const media = RITUAL_MEDIA[item.id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(isActive));
    btn.className = isActive
      ? 'group text-left rounded-2xl border border-oak bg-oak text-paper p-2 transition-all shadow-paper focus:outline-none'
      : 'group text-left rounded-2xl border border-sand bg-paper text-oak hover:border-oak p-2 transition-all focus:outline-none';
    btn.innerHTML = `
      <div class="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-stone mb-2.5">
        <img src="${media.url}" onerror="this.onerror=null;this.src='${media.fallback}';"
          alt="${escapeHtml(item.label)}" loading="lazy"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${isActive ? 'opacity-95' : 'sepia-[.08]'}" />
        <span class="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-[11px] transition-all ${
          isActive ? 'bg-paper text-oak shadow' : 'bg-linen/80 text-transparent border border-sand/80'
        }" aria-hidden="true">✓</span>
      </div>
      <span class="block px-1 pb-1 text-xs sm:text-[13px] font-medium leading-snug">${escapeHtml(item.label)}</span>`;
    btn.addEventListener('click', () => {
      if (state.selectedRituals.has(item.id)) state.selectedRituals.delete(item.id);
      else state.selectedRituals.add(item.id);
      renderRitualChips();
    });
    dom.ritualChips.appendChild(btn);
  });
}

function renderOverallScale() {
  const options = t('overallOptions');
  dom.overallScale.innerHTML = '';
  const activeOpt = options.find((o) => o.value === state.overallRating);
  dom.overallSelectedText.textContent = activeOpt ? activeOpt.label : '';

  options.forEach((opt) => {
    const selected = state.overallRating === opt.value;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(selected));
    btn.className = selected
      ? 'group flex flex-col items-center justify-center rounded-2xl border border-oak bg-oak text-paper py-3.5 sm:py-4 px-1.5 transition-all shadow-paper min-h-[76px]'
      : 'group flex flex-col items-center justify-center rounded-2xl border border-sand bg-paper text-oak hover:border-oak py-3.5 sm:py-4 px-1.5 transition-all min-h-[76px]';
    btn.innerHTML = `
      <span class="mb-1.5 transition-transform duration-300 group-hover:scale-110 ${selected ? 'text-paper' : 'text-oak/85 group-hover:text-oak'}">
        ${getOverallIconSvg(opt.value, 'w-7 h-7 sm:w-8 sm:h-8')}
      </span>
      <span class="text-[10px] sm:text-[11px] tracking-wide ${selected ? 'text-linen/95 font-medium' : 'text-bark group-hover:text-oak'}">${opt.label}</span>`;
    btn.addEventListener('click', () => {
      state.overallRating = opt.value;
      hideFormError();
      renderOverallScale();
    });
    dom.overallScale.appendChild(btn);
  });
}

function renderReturnOptions() {
  dom.returnOptions.innerHTML = '';
  t('returnChoices').forEach((choice) => {
    const selected = state.returnIntent === choice.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(selected));
    btn.className = selected
      ? 'rounded-xl border border-sage bg-sage-soft text-espresso font-medium px-4 py-3 text-xs sm:text-sm transition-all min-h-[44px] flex items-center justify-center gap-2'
      : 'rounded-xl border border-sand bg-paper text-oak hover:border-oak px-4 py-3 text-xs sm:text-sm transition-all min-h-[44px] flex items-center justify-center gap-2';
    btn.innerHTML = `<span class="w-2 h-2 rounded-full ${selected ? 'bg-sage' : 'bg-sand'}"></span><span>${choice.label}</span>`;
    btn.addEventListener('click', () => {
      state.returnIntent = state.returnIntent === choice.id ? null : choice.id;
      renderReturnOptions();
    });
    dom.returnOptions.appendChild(btn);
  });
}

function renderServiceRatings() {
  const services = t('services');
  const overallOpts = t('overallOptions');
  dom.serviceRatingsContainer.innerHTML = '';

  services.forEach((service) => {
    const currentVal = state.serviceRatings[service.id] || 0;
    const row = document.createElement('div');
    row.className = 'py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4';

    const info = document.createElement('div');
    info.className = 'space-y-0.5';
    info.innerHTML = `
      <p class="text-sm font-medium text-espresso">${service.title}</p>
      <p class="text-xs text-bark font-light">${service.desc}</p>`;

    const controlsWrap = document.createElement('div');
    controlsWrap.className = 'flex items-center justify-between sm:justify-end gap-3 shrink-0';

    const statusTag = document.createElement('span');
    statusTag.className = 'text-xs font-serif italic text-sage min-w-[64px] sm:text-right';
    statusTag.textContent = currentVal ? (overallOpts.find((o) => o.value === currentVal) || {}).label || '' : '';

    const controls = document.createElement('div');
    controls.className = 'flex items-center gap-1.5 shrink-0';
    controls.setAttribute('role', 'radiogroup');
    controls.setAttribute('aria-label', service.title);

    const buttons = [];
    const applyPreview = (previewVal) => {
      const effective = previewVal || currentVal;
      const previewOpt = overallOpts.find((o) => o.value === effective);
      statusTag.textContent = previewOpt ? previewOpt.label : '';
      buttons.forEach((b, idx) => {
        const isFilled = idx + 1 <= effective;
        b.innerHTML = getOakLeafSvg(isFilled, 'w-5 h-5');
        b.className = isFilled
          ? 'w-10 h-10 sm:w-9 sm:h-9 rounded-full border border-oak/25 bg-sage-soft/75 text-oak transition-all duration-200 flex items-center justify-center hover:scale-105 focus:outline-none focus:ring-1 focus:ring-oak'
          : 'w-10 h-10 sm:w-9 sm:h-9 rounded-full border border-sand/90 bg-linen/70 text-bark/75 hover:border-oak/60 hover:text-oak transition-all duration-200 flex items-center justify-center hover:scale-105 focus:outline-none focus:ring-1 focus:ring-oak';
      });
    };

    for (let score = 1; score <= 5; score++) {
      const optMeta = overallOpts.find((o) => o.value === score);
      const leafBtn = document.createElement('button');
      leafBtn.type = 'button';
      leafBtn.setAttribute('role', 'radio');
      leafBtn.setAttribute('aria-checked', String(score === currentVal));
      leafBtn.setAttribute('aria-label', `${service.title}: ${optMeta ? optMeta.label : score}`);
      leafBtn.setAttribute('title', optMeta ? optMeta.label : '');
      leafBtn.addEventListener('mouseenter', () => applyPreview(score));
      leafBtn.addEventListener('focus', () => applyPreview(score));
      leafBtn.addEventListener('click', () => {
        if (state.serviceRatings[service.id] === score) delete state.serviceRatings[service.id];
        else state.serviceRatings[service.id] = score;
        renderServiceRatings();
      });
      buttons.push(leafBtn);
      controls.appendChild(leafBtn);
    }
    controls.addEventListener('mouseleave', () => applyPreview(0));
    controls.addEventListener('focusout', () => applyPreview(0));
    applyPreview(0);

    controlsWrap.appendChild(statusTag);
    controlsWrap.appendChild(controls);
    row.appendChild(info);
    row.appendChild(controlsWrap);
    dom.serviceRatingsContainer.appendChild(row);
  });
}

/* -------------------- Souvenir photos & compression --------------------- */
function showPhotoError(msg) {
  dom.photoErrorMsg.textContent = msg;
  dom.photoErrorMsg.classList.remove('hidden');
}
function clearPhotoError() {
  dom.photoErrorMsg.textContent = '';
  dom.photoErrorMsg.classList.add('hidden');
}

async function processImageFiles(fileList) {
  clearPhotoError();
  if (!fileList || !fileList.length) return;

  const remainingSlots = MAX_PHOTOS - state.souvenirPhotos.length;
  if (remainingSlots <= 0) { showPhotoError(t('errorPhotoLimit')); return; }

  const files = Array.from(fileList);
  if (files.length > remainingSlots) showPhotoError(t('errorPhotoLimit'));

  for (const file of files.slice(0, remainingSlots)) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showPhotoError(t('errorPhotoType'));
      continue;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showPhotoError(t('errorPhotoSize'));
      continue;
    }

    try {
      const compressed = await compressImageSource(file, file.name);
      addSouvenirPhoto(compressed);
    } catch (err) {
      console.warn('Photo compression failed:', err);
      showPhotoError(t('errorPhotoType'));
    }
  }
}

async function addSampleSouvenirPrint() {
  clearPhotoError();
  if (state.souvenirPhotos.length >= MAX_PHOTOS) {
    showPhotoError(t('errorPhotoLimit'));
    return;
  }
  try {
    const photo = await createSamplePhoto(state.sampleCursor, state.lang);
    state.sampleCursor += 1;
    addSouvenirPhoto(photo);
    showToast(t('sampleToast'));
  } catch (err) {
    console.warn('Sample photo failed:', err);
    showPhotoError(t('errorPhotoType'));
  }
}

function addSouvenirPhoto(photo) {
  if (state.souvenirPhotos.length >= MAX_PHOTOS) return;
  state.souvenirPhotos.push(photo);
  renderPhotoGallery();
}

function removeSouvenirPhoto(photoId) {
  state.souvenirPhotos = state.souvenirPhotos.filter((p) => p.id !== photoId);
  clearPhotoError();
  renderPhotoGallery();
}

function clearSouvenirPhotos() {
  state.souvenirPhotos = [];
  dom.photoInput.value = '';
  clearPhotoError();
  renderPhotoGallery();
}

function renderPhotoGallery() {
  const count = state.souvenirPhotos.length;
  if (count === 0) {
    dom.photoGalleryWrapper.classList.add('hidden');
    dom.photoDropzone.classList.remove('hidden');
    dom.photoGalleryGrid.innerHTML = '';
    return;
  }

  dom.photoDropzone.classList.add('hidden');
  dom.photoGalleryWrapper.classList.remove('hidden');
  dom.photoCountBadge.textContent = `(${count} / ${MAX_PHOTOS})`;

  const atLimit = count >= MAX_PHOTOS;
  dom.addMorePhotoBtn.classList.toggle('hidden', atLimit);
  dom.addAnotherSampleBtn.classList.toggle('hidden', atLimit);

  const dateLabel = formatDisplayDate(dom.visitDate.value, state.lang);
  dom.photoGalleryGrid.innerHTML = '';

  state.souvenirPhotos.forEach((photo) => {
    const card = document.createElement('div');
    card.className = 'bg-paper p-3 pb-3.5 rounded-xl border border-sand/90 shadow-polaroid flex flex-col justify-between gap-2.5';
    card.innerHTML = `
      <div>
        <div class="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-stone">
          <img src="${escapeHtml(photoSrc(photo))}"
            onerror="this.onerror=null;this.src='${escapeHtml(photo.fallbackUrl)}';"
            alt="Souvenir photograph preview" class="w-full h-full object-cover" />
          <button type="button" data-remove-photo="${photo.id}" aria-label="${escapeHtml(t('removePhoto'))}"
            class="absolute top-2 right-2 w-7 h-7 rounded-full bg-espresso/75 hover:bg-espresso text-paper text-xs flex items-center justify-center transition-colors">✕</button>
        </div>
        <div class="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
          <span class="font-serif italic text-sm text-espresso truncate" data-caption-preview="${photo.id}">${escapeHtml(photo.caption || 'OAK Serinity')}</span>
          <span class="text-[10px] tracking-widest uppercase text-bark shrink-0">${escapeHtml(dateLabel)}</span>
        </div>
        ${photo.bytes ? `<p class="px-0.5 mt-1 text-[10px] text-bark">${escapeHtml(photo.meta || '')}</p>` : ''}
      </div>
      <div class="pt-1 border-t border-sand/60">
        <input type="text" maxlength="50" value="${escapeHtml(photo.caption)}"
          data-caption-input="${photo.id}" placeholder="${escapeHtml(t('captionPlaceholder'))}"
          class="w-full rounded-lg border border-sand/80 bg-linen/70 px-2.5 py-1.5 text-xs text-espresso placeholder:text-bark/55 focus:border-oak focus:bg-paper focus:outline-none transition-colors" />
      </div>`;

    card.querySelector(`[data-remove-photo="${photo.id}"]`).addEventListener('click', () => removeSouvenirPhoto(photo.id));
    const captionInput = card.querySelector(`[data-caption-input="${photo.id}"]`);
    const captionPreview = card.querySelector(`[data-caption-preview="${photo.id}"]`);
    captionInput.addEventListener('input', (e) => {
      photo.caption = e.target.value;
      captionPreview.textContent = photo.caption.trim() || 'OAK Serinity';
    });
    dom.photoGalleryGrid.appendChild(card);
  });
}

/* --------------------------- Validation & submit ------------------------- */
function showFormError(title, detail) {
  dom.formErrorTitle.textContent = title;
  dom.formErrorDetail.textContent = detail;
  dom.formErrorBanner.classList.remove('hidden');
  dom.formErrorBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function hideFormError() { dom.formErrorBanner.classList.add('hidden'); }

function setSubmitting(isBusy) {
  state.submitting = isBusy;
  dom.submitFeedbackBtn.disabled = isBusy;
  dom.submitBtnText.textContent = isBusy ? t('submittingBtn') : t('submitBtn');
}

async function handleSubmit(event) {
  event.preventDefault();
  if (state.submitting) return;
  hideFormError();

  if (!state.overallRating) {
    showFormError(t('errorOverallTitle'), t('errorOverallDetail'));
    return;
  }

  const servicesList = t('services');
  const ratedScores = Object.values(state.serviceRatings);
  const averageDetailScore = ratedScores.length
    ? Number((ratedScores.reduce((a, b) => a + b, 0) / ratedScores.length).toFixed(1))
    : null;
  const overallObj = t('overallOptions').find((o) => o.value === state.overallRating);
  const returnObj = t('returnChoices').find((c) => c.id === state.returnIntent);

  const entry = {
    id: generateReference(),
    submittedAt: new Date().toISOString(),
    language: state.lang,
    guestName: dom.guestName.value.trim() || t('anonymous'),
    visitDate: dom.visitDate.value || getTodayISO(),
    rituals: Array.from(state.selectedRituals).map((id) => {
      const match = t('rituals').find((r) => r.id === id);
      return match ? match.label : id;
    }),
    overallRating: state.overallRating,
    overallLabel: overallObj ? overallObj.label : '',
    returnIntent: returnObj ? returnObj.label : null,
    serviceRatings: servicesList
      .filter((s) => state.serviceRatings[s.id])
      .map((s) => ({ id: s.id, title: s.title, score: state.serviceRatings[s.id] })),
    averageDetailScore,
    note: dom.guestNote.value.trim(),
    allowShowcase: dom.allowShowcase.checked,
  };

  setSubmitting(true);
  let finalEntry = null;

  try {
    finalEntry = await submitFeedback(entry, state.souvenirPhotos);
  } catch (err) {
    console.warn('Connection unavailable, saving locally:', err);
    finalEntry = {
      ...entry,
      source: 'local',
      souvenirPhotos: state.souvenirPhotos.map((p) => ({
        id: p.id,
        url: null,
        dataUrl: p.dataUrl,
        caption: (p.caption || '').trim() || 'OAK Serinity',
        meta: p.meta,
        bytes: p.bytes,
        width: p.width,
        height: p.height,
      })),
    };
    showToast(t('savedOfflineToast'));
  } finally {
    setSubmitting(false);
  }

  state.lastSubmittedEntry = finalEntry;
  // Keep the local test log lightweight for cloud entries (URLs instead of base64 photos)
  const localMirror = finalEntry.source === 'cloud'
    ? {
        ...finalEntry,
        souvenirPhotos: normalizePhotos(finalEntry).map((p) => ({
          id: p.id, url: p.url, caption: p.caption, meta: p.meta, bytes: p.bytes,
        })),
      }
    : finalEntry;
  const archive = loadArchive();
  archive.unshift(localMirror);
  saveArchive(archive);

  renderReceipt(finalEntry);
  dom.introSection.classList.add('hidden');
  dom.form.classList.add('hidden');
  dom.receiptSection.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderReceipt(entry) {
  const ritualsHtml = entry.rituals.length
    ? `<div class="flex flex-wrap gap-1.5">${entry.rituals
        .map((r) => `<span class="rounded-full bg-linen border border-sand px-3 py-1 text-[11px] text-oak">${escapeHtml(r)}</span>`)
        .join('')}</div>`
    : '';

  const servicesHtml = (entry.serviceRatings || []).length
    ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 pt-4 border-t border-sand/70">
        ${entry.serviceRatings.map((s) => `
          <div class="flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span class="text-bark">${escapeHtml(s.title)}</span>
            ${renderLeafRowHtml(s.score, 'w-4 h-4')}
          </div>`).join('')}
      </div>`
    : '';

  const noteHtml = entry.note
    ? `<blockquote class="border-l-2 border-sage pl-4 py-1 font-serif italic text-xl sm:text-2xl text-espresso leading-relaxed">“${escapeHtml(entry.note)}”</blockquote>`
    : '';

  const photos = normalizePhotos(entry);
  const photoHtml = photos.length
    ? `<div class="pt-4 border-t border-sand/70">
        <div class="grid grid-cols-1 ${photos.length === 1 ? 'sm:max-w-[300px]' : photos.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-4">
          ${photos.map((ph) => `
            <figure class="bg-linen p-3 pb-4 rounded-xl border border-sand shadow-polaroid">
              <button type="button" class="receipt-photo-trigger block w-full aspect-[4/3] overflow-hidden rounded-lg bg-stone"
                data-src="${escapeHtml(photoSrc(ph))}" data-caption="${escapeHtml(ph.caption || '')}">
                <img src="${escapeHtml(photoSrc(ph))}"
                  onerror="this.onerror=null;this.src='${escapeHtml(ph.fallbackUrl || 'https://placehold.co/800x600/EAE4DA/2D2722?text=OAK+Souvenir')}';"
                  alt="Souvenir photograph" class="w-full h-full object-cover" />
              </button>
              <figcaption class="mt-3 flex items-baseline justify-between gap-2 px-0.5">
                <span class="font-serif italic text-sm text-espresso truncate">${escapeHtml(ph.caption || 'OAK Serinity')}</span>
                <span class="text-[10px] uppercase tracking-widest text-bark shrink-0">${escapeHtml(formatDisplayDate(entry.visitDate, state.lang))}</span>
              </figcaption>
            </figure>`).join('')}
        </div>
      </div>`
    : '';

  dom.keepsakeCard.innerHTML = `
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-sand/70 pb-6">
      <div>
        <p class="text-[11px] uppercase tracking-[0.2em] text-bark mb-1">${escapeHtml(entry.id)} · ${escapeHtml(formatDisplayDate(entry.visitDate, state.lang))}</p>
        <h3 class="font-serif text-2xl sm:text-3xl text-espresso">${escapeHtml(entry.guestName)}</h3>
        ${entry.returnIntent ? `<p class="text-xs text-sage mt-1">${state.lang === 'fr' ? 'Recommandation :' : 'Would return:'} ${escapeHtml(entry.returnIntent)}</p>` : ''}
      </div>
      <div class="text-left sm:text-right rounded-2xl bg-linen border border-sand px-4 py-3 min-w-[120px] flex sm:flex-col items-center sm:items-end justify-between gap-2">
        <span class="text-oak">${getOverallIconSvg(entry.overallRating, 'w-8 h-8')}</span>
        <span class="block text-[11px] uppercase tracking-[0.16em] text-sage">${escapeHtml(entry.overallLabel)}</span>
      </div>
    </div>
    ${ritualsHtml}
    ${noteHtml}
    ${servicesHtml}
    ${photoHtml}`;

  const jsonPreview = {
    ...entry,
    souvenirPhotos: photos.map((ph) => ({
      caption: ph.caption,
      meta: ph.meta,
      bytes: ph.bytes,
      url: ph.url || (ph.dataUrl && ph.dataUrl.startsWith('data:')
        ? ph.dataUrl.slice(0, 48) + '... [compressed base64]'
        : ph.dataUrl),
    })),
  };
  dom.jsonOutput.textContent = JSON.stringify(jsonPreview, null, 2);
  dom.jsonPanel.classList.add('hidden');
  dom.jsonToggleCaret.textContent = '+';
}

function resetFormForNewTest() {
  state.selectedRituals.clear();
  state.overallRating = null;
  state.returnIntent = null;
  state.serviceRatings = {};
  clearSouvenirPhotos();

  dom.guestNote.value = '';
  dom.noteCharCount.textContent = '0 / 800';
  dom.guestName.value = '';
  dom.visitDate.value = getTodayISO();
  dom.allowShowcase.checked = false;
  hideFormError();

  renderRitualChips();
  renderOverallScale();
  renderReturnOptions();
  renderServiceRatings();

  dom.receiptSection.classList.add('hidden');
  dom.introSection.classList.remove('hidden');
  dom.form.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------------------- Local test log ----------------------------- */
function openArchiveModal() {
  renderArchiveList();
  dom.archiveModal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}
function closeArchiveModal() {
  dom.archiveModal.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

function renderArchiveList() {
  const entries = loadArchive();
  if (!entries.length) {
    dom.archiveList.innerHTML = `
      <div class="rounded-2xl border border-dashed border-sand bg-paper/70 px-6 py-12 text-center text-sm text-bark">
        ${escapeHtml(t('emptyArchive'))}
      </div>`;
    return;
  }

  dom.archiveList.innerHTML = entries.map((item) => {
    const photos = normalizePhotos(item);
    const thumb = photos.length
      ? `<div class="relative shrink-0">
          <img src="${escapeHtml(photoSrc(photos[0]))}"
            onerror="this.onerror=null;this.src='${escapeHtml(photos[0].fallbackUrl || 'https://placehold.co/160x160/EAE4DA/2D2722?text=OAK')}';"
            alt="Souvenir" class="w-16 h-16 rounded-lg object-cover border border-sand" />
          ${photos.length > 1 ? `<span class="absolute -bottom-1.5 -right-1.5 rounded-full bg-oak text-paper text-[10px] font-medium px-1.5 py-0.5 shadow">+${photos.length - 1}</span>` : ''}
        </div>`
      : '';

    return `
      <div class="rounded-2xl border border-sand bg-paper p-4 sm:p-5 flex gap-4 items-start">
        ${thumb}
        <div class="flex-1 min-w-0 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <p class="font-serif text-lg text-espresso truncate">${escapeHtml(item.guestName)}</p>
            <span class="inline-flex items-center gap-1.5 text-xs font-medium text-sage shrink-0">
              <span class="text-oak">${getOverallIconSvg(item.overallRating, 'w-4 h-4')}</span>
              <span>${escapeHtml(item.overallLabel)}</span>
            </span>
          </div>
          <p class="text-[11px] uppercase tracking-wider text-bark">${escapeHtml(item.id)} · ${escapeHtml(formatDisplayDate(item.visitDate, state.lang))} · ${escapeHtml(item.source === 'cloud' ? (state.lang === 'fr' ? 'Connecté' : 'Connected') : 'Local')}</p>
          ${item.note ? `<p class="text-xs sm:text-sm text-oak/90 line-clamp-2 italic">“${escapeHtml(item.note)}”</p>` : ''}
          ${(item.serviceRatings || []).length ? `<div class="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
            ${item.serviceRatings.map((s) => `<span class="inline-flex items-center gap-1 text-[11px] text-bark"><span>${escapeHtml(s.title.split(' ')[0])}</span>${renderLeafRowHtml(s.score, 'w-3 h-3')}</span>`).join('')}
          </div>` : ''}
        </div>
      </div>`;
  }).join('');
}

/* --------------------------- Language switcher --------------------------- */
function applyLanguage(lang) {
  state.lang = lang;
  document.documentElement.lang = lang;

  if (lang === 'en') {
    dom.langEnBtn.className = 'px-2.5 py-1 rounded-full font-medium transition-colors bg-oak text-paper';
    dom.langFrBtn.className = 'px-2.5 py-1 rounded-full font-medium transition-colors text-bark hover:text-oak';
  } else {
    dom.langFrBtn.className = 'px-2.5 py-1 rounded-full font-medium transition-colors bg-oak text-paper';
    dom.langEnBtn.className = 'px-2.5 py-1 rounded-full font-medium transition-colors text-bark hover:text-oak';
  }

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[lang][key]) el.textContent = I18N[lang][key];
  });
  dom.guestNote.placeholder = t('notePlaceholder');
  dom.guestName.placeholder = t('namePlaceholder');

  renderRitualChips();
  renderOverallScale();
  renderReturnOptions();
  renderServiceRatings();
  renderPhotoGallery();

  if (!dom.receiptSection.classList.contains('hidden') && state.lastSubmittedEntry) {
    renderReceipt(state.lastSubmittedEntry);
  }
}

/* ------------------------------ Lightbox -------------------------------- */
function openLightbox(src, caption) {
  dom.lightboxImg.src = src;
  dom.lightboxCaption.textContent = caption || 'OAK Serinity';
  dom.lightbox.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}
function closeLightbox() {
  dom.lightbox.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

/* ------------------------------- Events --------------------------------- */
function bindEvents() {
  dom.langEnBtn.addEventListener('click', () => applyLanguage('en'));
  dom.langFrBtn.addEventListener('click', () => applyLanguage('fr'));

  dom.guestNote.addEventListener('input', () => {
    dom.noteCharCount.textContent = `${dom.guestNote.value.length} / 800`;
  });
  dom.visitDate.addEventListener('change', renderPhotoGallery);

  dom.photoDropzone.addEventListener('click', (e) => {
    if (e.target.closest('#generateSamplePhotoBtn')) return;
    dom.photoInput.click();
  });
  dom.photoDropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dom.photoInput.click();
    }
  });
  ['dragenter', 'dragover'].forEach((evtName) => {
    dom.photoDropzone.addEventListener(evtName, (e) => {
      e.preventDefault();
      dom.photoDropzone.classList.add('border-oak', 'bg-sage-soft/40');
    });
  });
  ['dragleave', 'drop'].forEach((evtName) => {
    dom.photoDropzone.addEventListener(evtName, (e) => {
      e.preventDefault();
      dom.photoDropzone.classList.remove('border-oak', 'bg-sage-soft/40');
    });
  });
  dom.photoDropzone.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      processImageFiles(e.dataTransfer.files);
    }
  });
  dom.photoInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length) {
      processImageFiles(e.target.files);
      dom.photoInput.value = '';
    }
  });

  dom.generateSamplePhotoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    addSampleSouvenirPrint();
  });
  dom.addMorePhotoBtn.addEventListener('click', () => dom.photoInput.click());
  dom.addAnotherSampleBtn.addEventListener('click', addSampleSouvenirPrint);

  dom.form.addEventListener('submit', handleSubmit);
  dom.newEntryBtn.addEventListener('click', resetFormForNewTest);

  dom.toggleJsonBtn.addEventListener('click', () => {
    const isHidden = dom.jsonPanel.classList.toggle('hidden');
    dom.jsonToggleCaret.textContent = isHidden ? '+' : '−';
  });
  dom.copyJsonBtn.addEventListener('click', () => {
    try {
      const temp = document.createElement('textarea');
      temp.value = dom.jsonOutput.textContent;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      showToast(t('copiedToast'));
    } catch {
      showToast('Copy unavailable');
    }
  });

  dom.openArchiveBtn.addEventListener('click', openArchiveModal);
  dom.receiptOpenArchiveBtn.addEventListener('click', openArchiveModal);
  dom.closeArchiveBtn.addEventListener('click', closeArchiveModal);
  dom.closeArchiveFooterBtn.addEventListener('click', closeArchiveModal);
  dom.archiveModal.addEventListener('click', (e) => {
    if (e.target === dom.archiveModal) closeArchiveModal();
  });
  dom.clearArchiveBtn.addEventListener('click', () => {
    saveArchive([]);
    renderArchiveList();
    showToast(t('clearedToast'));
  });

  dom.keepsakeCard.addEventListener('click', (e) => {
    const trigger = e.target.closest('.receipt-photo-trigger');
    if (trigger) openLightbox(trigger.dataset.src, trigger.dataset.caption);
  });
  dom.lightboxClose.addEventListener('click', closeLightbox);
  dom.lightbox.addEventListener('click', (e) => {
    if (e.target === dom.lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dom.lightbox.classList.contains('hidden')) closeLightbox();
      else if (!dom.archiveModal.classList.contains('hidden')) closeArchiveModal();
    }
  });
}

dom.visitDate.value = getTodayISO();
bindEvents();
applyLanguage('en');
updateArchiveCounter();
