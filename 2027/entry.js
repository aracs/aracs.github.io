let draft = {};
async function account(enter = false) {
  if (!user) return login(() => account(enter));
  setAccount();
  try {
    const entry = await action('mine');
    if (!entry && enter) return wizard(0, true);
    const won = entry && eventData.proof?.winner === entry.number;
    popup(
      t('My entry', 'مشاركتي'),
      `
      <div class="row"><span dir="ltr">${esc(user.email)}</span>
      <button class="link" onclick="signOut()">${icon('log-out')}${t('Sign out', 'خروج')}</button></div>
      ${
        entry
          ? `
        <div class="note"><b dir="ltr">${esc(entry.number)}</b><h3>${won ? t('You won! Contact ARACS by email.', 'لقد فزت! تواصل مع ARACS عبر البريد.') : states[entry.status]}</h3>
        ${entry.status === 'submitted' ? t('Your number confirms receipt. Eligibility is still pending.', 'رقمك يؤكد الاستلام فقط. لم تُحدد الأهلية بعد.') : ''}
        ${entry.message ? `<p dir="auto">${esc(entry.message)}</p><a class="link" href="mailto:aracstechnologies@gmail.com?subject=${encodeURIComponent(entry.number)}">${t('Contact the team', 'تواصل مع الفريق')}</a>` : ''}</div>
        <p>${date(entry.submitted_at)} · ${t('Algiers', 'الجزائر')}</p>
        <dl>${details(entry.form)}</dl>`
          : `
        <p class="note">${t('You haven’t submitted an idea yet.', 'لم تقدّم فكرة بعد.')}</p>
        <button class="btn primary" onclick="panel.close();startEntry()">${$('#enter').innerHTML}</button>`
      }
      <a class="link" href="#draw" onclick="panel.close()">${nav.draw} ${icon('arrow-right')}</a>`,
    );
  } catch {
    popup(
      t('My entry', 'مشاركتي'),
      `<p>${retry}</p><button class="link" onclick="signOut()">${t('Sign out', 'خروج')}</button>`,
    );
  }
}
function startEntry() {
  if (phase() === 'open' && !connectionFailed) return account(true);
  if (phase() === 'soon' || connectionFailed) return wizard(0, false);
  location.hash = 'draw';
}
const checks = [
  ...social,
  t('I own this idea or have permission to submit it.', 'أملك هذه الفكرة أو لديّ إذن بتقديمها.'),
  t('I accept the challenge rules and privacy notice.', 'أوافق على شروط التحدي وإشعار الخصوصية.'),
];
const groups = [
  ['name', 'city', 'instagram', 'team'],
  ['title', 'category', 'problem', 'solution'],
  ['evidence'],
];
function field(k) {
  const value = esc(draft[k]);
  let input;
  if (k === 'category')
    input = `<select name="category" required><option value="">${t('Choose one', 'اختر فئة')}</option>${categories.map((s) => `<option ${s === draft[k] ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
  else if (['solution', 'problem'].includes(k))
    input = `<textarea name="${k}" dir="auto" maxlength="1600" required>${value}</textarea>`;
  else
    input = `<input name="${k}" value="${value}" dir="auto" ${k === 'evidence' ? 'type="url" pattern="https://.+" placeholder="https://…" maxlength="500"' : k === 'instagram' ? 'pattern="@?[A-Za-z0-9_.]{1,30}" maxlength="31" placeholder="@username" required' : 'maxlength="100" ' + (k === 'team' ? '' : 'required')}>`;
  return `<label>${labels[k]}${input}</label>`;
}
function wizard(i, live) {
  const titles = [
    t('About you', 'بياناتك'),
    t('Your idea', 'فكرتك'),
    t('Review your entry', 'راجع مشاركتك'),
  ];
  popup(
    i + 1 + ' / 3 · ' + titles[i],
    `
    ${!live ? `<div class="note">${connectionFailed ? retry : t('Registration hasn’t opened yet. Prepare a private draft now and import it when registration opens. Nothing is submitted.', 'لم يفتح التسجيل بعد. حضّر مسودة خاصة واستوردها عند فتح التسجيل. لن يُرسل أي طلب الآن.')}</div>` : ''}
    ${!i ? `<button class="link" id="import">${icon('file-text')} ${t('Import a saved draft', 'استيراد مسودة محفوظة')}</button><input style="display:none" type="file" id="file" accept=".json">` : ''}
    <form id="entry" novalidate>
      ${i === 2 ? `<dl>${details({ ...draft, evidence: '' })}</dl>` : ''}
      ${groups[i].map(field).join('')}
      ${i === 2 && live ? `<div class="note">${privacy}</div>${checks.map((s) => `<label><input type="checkbox" required>${s}</label>`).join('')}<small>${t('One submission only. Check everything before sending.', 'مشاركة واحدة فقط. تحقق من البيانات قبل الإرسال.')}</small>` : ''}
      ${i === 2 && !live ? `<small>${t('This file contains your contact details and idea. Keep it private.', 'يحتوي الملف على بياناتك وفكرتك. احتفظ به في مكان خاص.')}</small>` : ''}
      <div class="error" role="alert"></div>
      <div class="row"><button type="button" class="btn secondary" id="back">${i ? t('Back', 'رجوع') : t('Close', 'إغلاق')}</button>
      <button class="btn primary">${i !== 2 ? t('Continue', 'متابعة') : live ? t('Submit idea', 'إرسال الفكرة') : t('Download draft', 'تنزيل المسودة')} ${icon(i === 2 && !live ? 'download' : 'arrow-right')}</button></div>
    </form>`,
  );
  const form = $('#entry'),
    error = form.querySelector('.error');
  const remember = () => {
    for (const [key, value] of new FormData(form)) draft[key] = value.trim();
    if (draft.instagram) draft.instagram = draft.instagram.replace(/^@/, '').toLowerCase();
  };
  form.oninput = remember;
  $('#back').onclick = () => {
    remember();
    if (i) wizard(i - 1, live);
    else panel.close();
  };
  if (i === 0) {
    $('#import').onclick = () => $('#file').click();
    $('#file').onchange = async (e) => {
      try {
        const f = e.target.files[0];
        if (f.size > 40000) throw Error();
        const data = JSON.parse(await f.text());
        if (data.format !== 'fairdraw-draft-1') throw Error();
        draft = {};
        for (const key of groups.flat()) if (typeof data[key] === 'string') draft[key] = data[key];
        if (Number.isInteger(data.categoryIndex)) draft.category = categories[data.categoryIndex] || '';
        wizard(0, live);
      } catch {
        error.textContent = t('Choose a FairDraw draft file.', 'اختر ملف مسودة من FairDraw.');
      }
    };
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    remember();
    const invalid = [...form.querySelectorAll('input,select,textarea')].find(
      (el) => !el.validity.valid || (el.required && !el.value.trim()),
    );
    if (invalid) {
      invalid.focus();
      error.textContent = t(
        'Check the highlighted field and complete all required steps.',
        'راجع الحقل المحدد وأكمل جميع الخطوات المطلوبة.',
      );
      return;
    }
    if (i < 2) return wizard(i + 1, live);
    if (!live) {
      download(
        'fairdraw-draft.json',
        JSON.stringify(
          { ...draft, format: 'fairdraw-draft-1', categoryIndex: categories.indexOf(draft.category) },
          null,
          2,
        ),
        'application/json',
      );
      popup(
        t('Draft exported', 'تم تصدير المسودة'),
        `<p>${t('Your draft is for your own records. Import it here when registration opens to submit your idea.', 'هذه المسودة للاحتفاظ بها. استوردها هنا عند فتح التسجيل لإرسال فكرتك.')}</p><button class="btn primary" onclick="panel.close()">${t('Done', 'تم')}</button>`,
      );
      return;
    }
    const button = form.querySelector('.primary');
    button.disabled = true;
    try {
      await action('submit', { ...draft, agreed: true });
      draft = {};
      await account();
    } catch (err) {
      error.textContent =
        err.code === '23505'
          ? t(
              'This account, Instagram handle or team has already entered. Check My entry or contact ARACS.',
              'سبق تسجيل الحساب أو اسم إنستغرام أو الفريق. راجع مشاركتك أو تواصل مع ARACS.',
            )
          : err.message === 'registration closed'
            ? t('Registration is closed.', 'التسجيل مغلق.')
            : retry;
      button.disabled = false;
    }
  };
}
