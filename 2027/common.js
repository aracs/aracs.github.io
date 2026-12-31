const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const ar = localStorage.getItem('fd-lang') === 'ar';
const t = (en, arabic) => (ar ? arabic : en);
document.documentElement.lang = t('en', 'ar');
document.documentElement.dir = t('ltr', 'rtl');
function switchLanguage() {
  localStorage.setItem('fd-lang', t('ar', 'en'));
  location.reload();
}
const icon = (name) =>
  `<svg class="icon i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const esc = (value) =>
  String(value ?? '').replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c],
  );
const brand =
  '<a class="brand" dir="ltr" href="./"><img src="assets/aracs.png" alt="" width="44" height="44"><span>ARACS <b>FairDraw</b></span></a>';
const lang = `<button class="lang" onclick="switchLanguage()">${icon('globe')}${t('العربية', 'English')}</button>`;
const date = (time) =>
  time
    ? new Intl.DateTimeFormat(t('en-GB', 'ar-DZ'), {
        timeZone: 'Africa/Algiers',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(time))
    : t('To be announced', 'يُعلن لاحقاً');
const states = {
  submitted: t('Submitted', 'تم الاستلام'),
  review: t('Under review', 'قيد المراجعة'),
  evidence: t('More information needed', 'معلومات إضافية مطلوبة'),
  eligible: t('Eligible', 'مؤهل'),
  rejected: t('Not eligible', 'غير مؤهل'),
  duplicate: t('Duplicate', 'مشاركة مكررة'),
};
const labels = {
  name: t('Full name', 'الاسم الكامل'),
  city: t('Wilaya or location', 'الولاية أو مكان الإقامة'),
  instagram: t('Instagram username', 'اسم المستخدم على إنستغرام'),
  team: t('Team name (leave blank for solo)', 'اسم الفريق (اتركه فارغاً للمشاركة الفردية)'),
  title: t('Project name', 'اسم المشروع'),
  category: t('Category', 'الفئة'),
  problem: t('What problem are you solving, and for whom?', 'ما المشكلة التي تحلّها ومن المستفيد؟'),
  solution: t(
    'How would your idea work? Describe its main features.',
    'كيف تعمل فكرتك؟ صف وظائفها الأساسية.',
  ),
  evidence: t('Social proof link (optional)', 'رابط إثبات المشاركة (اختياري)'),
};
const categories = [
  t('Web or mobile app', 'تطبيق ويب أو هاتف'),
  t('AI & automation', 'الذكاء الاصطناعي والأتمتة'),
  t('Education', 'التعليم'),
  t('Health', 'الصحة'),
  t('IoT & smart systems', 'إنترنت الأشياء والأنظمة الذكية'),
  t('Digital services', 'الخدمات الرقمية'),
  t('Other', 'أخرى'),
];
const details = (item) =>
  Object.entries(labels)
    .map(([k, v]) => (item[k] ? `<dt>${v}</dt><dd dir="auto">${esc(item[k])}</dd>` : ''))
    .join('');
const panel = $('#panel');
panel.addEventListener('close', () => {
  if (!panel.open) panel.replaceChildren();
});
function popup(title, body) {
  panel.innerHTML = `<div class="modal-head"><h2 id="panel-title">${title}</h2><button class="round" aria-label="${t('Close', 'إغلاق')}" onclick="panel.close()">${icon('x')}</button></div><div class="modal-body">${body}</div>`;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
panel.onclick = (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      panel.close();
  }
};
function download(name, content, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const offline = t(
  'Sign-in is unavailable until the organizer connects Supabase.',
  'لا يمكن تسجيل الدخول حتى يربط المنظم الموقع بخدمة Supabase.',
);
const retry = t(
  'Could not complete this request. Check your connection and try again.',
  'تعذّر إتمام الطلب. تحقق من الاتصال وحاول مجدداً.',
);
const db =
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
    ? supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { storageKey: 'fairdraw-auth' },
      })
    : null;
let user = null;
async function session() {
  if (db) user = (await db.auth.getSession()).data.session?.user || null;
}
async function rpc(name, params = {}) {
  const { data, error } = await db.rpc('fairdraw_' + name, params);
  if (error) throw error;
  return data;
}
async function signOut() {
  if (db) await db.auth.signOut({ scope: 'local' });
  location.reload();
}
const action = (op, payload = {}) => rpc('action', { op, payload });
function login(done, staff = false, signup = false) {
  if (!db) return popup(t('Sign in', 'تسجيل الدخول'), `<p>${offline}</p>`);
  const sign = t('Sign in', 'تسجيل الدخول'),
    create = t('Create account', 'إنشاء حساب');
  const title = staff ? t('Staff sign in', 'دخول الفريق') : signup ? create : sign;
  popup(
    title,
    `
    ${staff ? '' : `<p>${t('FairDraw and SAYL share sign-in. If you already have a SAYL account, use that email and password.', 'يستخدم FairDraw وSAYL حساباً مشتركاً. إذا كان لديك حساب في SAYL فاستخدم بريده الإلكتروني وكلمة مروره.')}</p>`}
    <form id="auth">
      <label>${t('Email address', 'البريد الإلكتروني')}<input type="email" name="email" dir="ltr" required autocomplete="email"></label>
      <label>${t('Password', 'كلمة المرور')}<input type="password" name="password" dir="ltr" required autocomplete="${signup ? 'new' : 'current'}-password" ${signup ? 'minlength="8"' : ''}></label>
      ${signup ? `<small>${t('Use at least 8 characters.', 'استخدم ثمانية أحرف على الأقل.')}</small><label>${t('Confirm password', 'تأكيد كلمة المرور')}<input type="password" name="confirm" dir="ltr" required autocomplete="new-password"></label>` : ''}
      <p class="error" role="alert"></p>
      <button class="btn primary">${signup ? create : sign} ${icon('arrow-right')}</button>
    </form>
    ${staff ? `<button type="button" class="link" id="staff-email">${t('Email me a sign-in link', 'أرسل لي رابط تسجيل الدخول')}</button>` : `<button class="link" id="mode">${signup ? t('Already registered? Sign in', 'لديك حساب؟ سجّل الدخول') : t('New here? Create an account', 'مشارك جديد؟ أنشئ حساباً')}</button>`}`,
  );
  if (!staff) $('#mode').onclick = () => login(done, staff, !signup);
  if (staff)
    $('#staff-email').onclick = async (event) => {
      const email = $('#auth').elements.email;
      if (!email.reportValidity()) return;
      const button = event.currentTarget;
      const error = $('#auth .error');
      button.disabled = true;
      try {
        const result = await db.auth.signInWithOtp({
          email: email.value.trim(),
          options: { shouldCreateUser: false, emailRedirectTo: new URL('./', location.href).href },
        });
        if (result.error) throw result.error;
        popup(
          t('Check your email', 'تحقق من بريدك'),
          `<p>${t(
            'Open the link in this browser, then return to the staff portal and refresh. Only authorized accounts can access entries.',
            'افتح الرابط في هذا المتصفح، ثم عد إلى بوابة الفريق وحدّث الصفحة. لا يطّلع على المشاركات إلا المخوّلون.',
          )}</p>`,
        );
      } catch {
        error.textContent = t(
          'Could not send the link. Check your email address or try again later.',
          'تعذّر إرسال الرابط. تحقّق من عنوان البريد أو حاول لاحقاً.',
        );
      } finally {
        button.disabled = false;
      }
    };
  $('#auth').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      button = form.querySelector('button'),
      error = form.querySelector('.error');
    const { email, password, confirm } = Object.fromEntries(new FormData(form));
    if (signup && password !== confirm) {
      error.textContent = t('Passwords do not match.', 'كلمتا المرور غير متطابقتين.');
      return;
    }
    button.disabled = true;
    try {
      const res = signup
        ? await db.auth.signUp({
            email,
            password,
            // One return URL for both / and /index.html, including when visitors arrive via social links.
            options: { emailRedirectTo: new URL('./', location.href).href },
          })
        : await db.auth.signInWithPassword({ email, password });
      if (res.error) throw res.error;
      if (!res.data.session) {
        popup(
          t('Verify your email', 'تحقق من بريدك'),
          `<p>${t('Use the confirmation link in your inbox, then return here to sign in. If you already have an account, sign in with your existing password.', 'افتح رابط التأكيد في بريدك ثم عُد لتسجيل الدخول. إذا كان لديك حساب، استخدم كلمة المرور الحالية.')}</p><button class="btn primary" id="back-login">${sign}</button>`,
        );
        $('#back-login').onclick = () => login(done, staff);
        return;
      }
      user = res.data.user;
      panel.close();
      done();
    } catch (err) {
      error.textContent =
        err.status === 429
          ? t(
              'Too many attempts. Please wait before trying again.',
              'محاولات كثيرة. انتظر قبل إعادة المحاولة.',
            )
          : signup
            ? t(
                'Could not register. Check the email and password or try again later.',
                'تعذر التسجيل. تحقق من البيانات أو حاول لاحقاً.',
              )
            : t(
                'Check your email, password and email confirmation.',
                'تحقق من البريد وكلمة المرور وتأكيد الحساب.',
              );
    } finally {
      button.disabled = false;
    }
  };
}
