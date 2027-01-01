let roster = [],
  contest = {},
  role;
const main = $('main');
const signIn = () => projectLogin(loadStaff);
const denied = t(
  'A staff account is required. Ask the organizer for access.',
  'يتطلب الدخول حساب فريق معتمداً. تواصل مع المنظم للحصول على الصلاحية.',
);
const fail = t(
  'Could not save. Check the dates, access permissions and review status. Refresh before retrying.',
  'تعذر الحفظ. تحقق من التواريخ والصلاحيات وحالة المراجعة. حدّث الصفحة قبل إعادة المحاولة.',
);
const passwordLink = `<a class="link" href="password.html">${t('Set or reset password', 'تعيين كلمة المرور أو استردادها')}</a>`;
const logout = `<button class="btn signin" onclick="signOut()">${t('Sign out', 'خروج')}</button>`;
function localDate(value) {
  return value ? new Date(Date.parse(value) + 3600000).toISOString().slice(0, 16) : '';
}
function dateInput(key, title) {
  // Algiers local time. A proposed value is never published without saving both dates.
  const value = localDate(contest[key]) || (key === 'opens' ? '2027-01-01T00:00' : '');
  return `<label>${title}<input name="${key}" type="datetime-local" required value="${value}"></label>`;
}
function setup() {
  const c = contest;
  const closed = c.closes && Date.parse(c.closes) <= Date.now();
  const submit = (title) => `<button class="btn primary">${title}</button>`;
  return `<article><h3>${t('Challenge schedule', 'جدول التحدي')}</h3><p>${t('Algiers time (UTC+1)', 'بتوقيت الجزائر (UTC+1)')}</p>
  ${
    !closed
      ? `<form id="dates" class="row">
    ${dateInput('opens', t('Registration opens', 'فتح التسجيل'))}
    ${dateInput('closes', t('Registration closes', 'غلق التسجيل'))}
    ${submit(t('Save dates', 'حفظ المواعيد'))}</form>`
      : !c.published_at
        ? `<form id="publish">${submit(t('Publish provisional numbers', 'نشر الأرقام المؤقتة'))}</form>`
        : !c.locked_at
          ? `<form id="lock">
    <p>${t('Finish all reviews first. Locking is permanent. Set the draw at least 10 minutes in the future and save the public list hash and round before the draw.', 'أكمل كل المراجعات أولاً. القفل نهائي. حدد موعداً بعد عشر دقائق على الأقل واحفظ بصمة القائمة ورقم الجولة قبل السحب.')}</p>
    ${dateInput('draw_at', t('Official draw', 'موعد القرعة'))}
    <label><input type="checkbox" required>${t('I understand the eligible list cannot be edited after this step.', 'أدرك أن القائمة لن تقبل أي تعديل بعد هذه الخطوة.')}</label>
    ${submit(t('Lock list & schedule', 'قفل القائمة وجدولة القرعة'))}</form>`
          : `<p dir="ltr">drand #${c.round} · ${date(c.draw_at)}</p><code>${c.list_hash}</code>
    ${
      c.proof
        ? `<h3>${t('Winner', 'الفائز')} <bdi>${c.proof.winner}</bdi></h3>`
        : `<form id="draw"><p>${t('After the scheduled time, verify the signed round and publish the result. If unavailable, retry the same round later.', 'بعد الموعد، تحقق من توقيع الجولة وانشر النتيجة. إذا تعذر ذلك أعد المحاولة بنفس الجولة لاحقاً.')}</p>
    ${submit(t('Verify & publish winner', 'تحقق وانشر الفائز'))}</form>`
    }`
  }
    <div role="alert" class="error"></div></article>`;
}
async function loadStaff() {
  await session();
  $('.bar').innerHTML = brand + `<div class="tools">${lang}${user ? logout : ''}</div>`;
  if (!user) {
    main.innerHTML = `<article class="narrow"><h2>${t('Staff portal', 'بوابة الفريق')}</h2><p>${denied}</p><button class="btn primary" onclick="signIn()">${t('Sign in', 'دخول')}</button><div>${passwordLink}</div></article>`;
    return;
  }
  try {
    role = await action('staff');
    if (!role) {
      main.innerHTML = `<article>${denied}</article>`;
      return;
    }
    [roster, contest] = await Promise.all([action('entries'), rpc('challenge_info')]);
    main.innerHTML = `
      <div class="row"><h2>${t('Staff portal', 'بوابة الفريق')}</h2><button class="link" onclick="loadStaff()">${icon('refresh-cw')}${t('Refresh', 'تحديث')}</button></div>
      ${passwordLink}
      ${role === 'organizer' ? setup() : ''}
      <article>
       <h3>${t('Entries', 'المشاركات')} (${roster.length})</h3>
       <div class="row">
        <input type="search" id="search" aria-label="${t('Search', 'بحث')}" placeholder="${t('Number, name, email, phone or project', 'رقم المشاركة أو الاسم أو البريد أو الهاتف أو المشروع')}">
        <select id="filter" aria-label="${t('Status', 'الحالة')}"><option value="">${t('All statuses', 'كل الحالات')}</option>
        ${Object.entries(states)
          .map(
            ([k, s]) =>
              `<option value="${k}">${s} (${roster.filter((e) => e.status === k).length})</option>`,
          )
          .join('')}</select>
       </div>
       <div id="rows"></div>
      </article>`;
    $('#search').oninput = $('#filter').onchange = listEntries;
    listEntries();
    const form = $('main form');
    if (form)
      form.onsubmit = async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button');
        btn.disabled = true;
        try {
          if (form.id === 'draw') {
            const result = await db.functions.invoke('fairdraw-draw', { body: {} });
            if (result.error) throw result.error;
          } else {
            const values = Object.fromEntries(new FormData(form));
            for (const k of Object.keys(values)) values[k] += ':00+01:00';
            await action(form.id, values);
          }
          await loadStaff();
        } catch {
          $('.error').textContent =
            form.id === 'draw'
              ? t(
                  'Draw paused. Refresh to check the result and retry the same round later.',
                  'توقفت القرعة. حدّث الصفحة للتحقق وأعد المحاولة بنفس الجولة لاحقاً.',
                )
              : fail;
          btn.disabled = false;
        }
      };
  } catch {
    main.innerHTML = `<article>${retry} <button class="link" onclick="loadStaff()">${t('Retry', 'حاول مجدداً')}</button></article>`;
  }
}
function listEntries() {
  const query = $('#search').value.trim().toLowerCase(),
    filter = $('#filter').value;
  $('#rows').innerHTML =
    roster
      .map((e, i) => {
        if (
          (filter && e.status !== filter) ||
          ![e.number, e.form.name, e.form.title, e.form.instagram, e.email, e.form.phone]
            .join(' ')
            .toLowerCase()
            .includes(query)
        )
          return '';
        return `<button class="entry row" onclick="review(${i})"><span dir="ltr">${esc(e.number)}</span><b>${esc(e.form.title)}</b><span>${states[e.status]} ${icon('chevron-right')}</span></button>`;
      })
      .join('') || `<p>${t('No matching entries.', 'لا توجد مشاركات مطابقة.')}</p>`;
}
function review(i) {
  const e = roster[i];
  popup(
    esc(e.number),
    `
   <p>${esc(e.email)} · ${date(e.submitted_at)}</p>
   <dl>${details(e.form)}</dl>
   <div class="note">${t('Check the social steps and evidence manually. Confirm ownership, feasibility, real need and duplicates. Do not rank ideas.', 'راجع الخطوات الاجتماعية والإثباتات يدوياً. تحقق من الملكية والجدوى والحاجة والتكرار. لا ترتب الأفكار حسب الأفضلية.')}</div>
   ${
     contest.locked_at
       ? `<p>${states[e.status]} · ${esc(e.message)}</p>`
       : `
   <form id="review">
   <label>${t('Decision', 'القرار')}<select name="status">${Object.entries(states)
     .filter(([key]) => key !== 'submitted')
     .map(
       ([key, title]) =>
         `<option value="${key}" ${key === e.status ? 'selected' : ''}>${title}</option>`,
     )
     .join('')}</select></label>
   <label>${t('Message to participant (required for requests and rejections)', 'رسالة للمشارك (مطلوبة في حالة الرفض أو طلب المعلومات)')}<textarea name="message" maxlength="1000">${esc(e.message)}</textarea></label>
   <p class="error" role="alert"></p>
   <button class="btn primary">${t('Save review', 'حفظ المراجعة')}</button></form>`
   }`,
  );
  if (!$('#review')) return;
  $('#review').onsubmit = async (ev) => {
    ev.preventDefault();
    const form = ev.target,
      values = Object.fromEntries(new FormData(form));
    if (['evidence', 'duplicate', 'rejected'].includes(values.status) && !values.message.trim()) {
      form.querySelector('.error').textContent = t(
        'Explain the decision in the message.',
        'وضّح القرار في الرسالة.',
      );
      return;
    }
    form.querySelector('button').disabled = true;
    try {
      await action('review', { number: e.number, ...values });
      panel.close();
      await loadStaff();
    } catch {
      form.querySelector('.error').textContent = fail;
      form.querySelector('button').disabled = false;
    }
  };
}
loadStaff();
