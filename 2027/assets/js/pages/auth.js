import { ASSETS } from '../config.js';
import { auth } from '../core/supabase.js';
import { getLocale, t } from '../core/i18n.js';
import { navigate, refreshShellProfile } from '../core/router.js';
import { esc, icon, toast } from '../core/ui.js';

function authCard(title, subtitle, body, footer = '') {
  return `<div class="container section">
    <div class="card stack" style="max-width:32rem;margin-inline:auto;padding:2rem;gap:1.5rem">
      <div class="text-center stack" style="align-items:center;gap:.8rem">
        <img src="${ASSETS.logo}" alt="ARACS" style="height:72px;width:auto">
        <h1 class="page-title" style="font-size:1.6rem">${esc(title)}</h1>
        <p class="text-sm muted">${esc(subtitle)}</p>
      </div>
      ${body}
      ${footer ? `<p class="text-center text-sm muted">${footer}</p>` : ''}
    </div>
  </div>`;
}

export const loginPage = {
  title: () => t('authentication.loginTitle'),
  render() {
    return authCard(t('authentication.loginTitle'), t('authentication.loginSubtitle'), `
      <form id="login-form" class="stack" style="gap:1rem">
        <div class="field"><label for="email">${esc(t('authentication.email'))}</label>
          <input class="input" id="email" type="email" dir="ltr" required autocomplete="email" placeholder="name@example.com"></div>
        <div class="field">
          <div class="row-between"><label for="password">${esc(t('authentication.password'))}</label>
            <a href="#/forgot-password" class="text-xs text-blue">${esc(t('authentication.forgotPassword'))}</a></div>
          <input class="input" id="password" type="password" dir="ltr" required autocomplete="current-password">
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="login-submit">${icon('lock', 16)} ${esc(t('authentication.loginButton'))}</button>
      </form>`,
      `${esc(t('authentication.noAccount'))} <a href="#/register" class="text-blue fw-bold">${esc(t('navigation.register'))}</a>`);
  },
  mount(root) {
    const form = root.querySelector('#login-form');
    const onSubmit = async (e) => {
      e.preventDefault();
      const btn = root.querySelector('#login-submit');
      btn.disabled = true;
      try {
        await auth.signIn({
          email: form.email.value.trim(),
          password: form.password.value,
        });
        await refreshShellProfile();
        toast(t('authentication.loginSuccess'), 'success');
        navigate('/dashboard');
      } catch (err) {
        toast(err.message || t('errors.INVALID_CREDENTIALS'), 'error');
      } finally {
        btn.disabled = false;
      }
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  },
};

export const registerPage = {
  title: () => t('authentication.registerTitle'),
  render() {
    return authCard(t('authentication.registerTitle'), t('authentication.registerSubtitle'), `
      <form id="register-form" class="stack" style="gap:1rem">
        <div class="field"><label for="fullName">${esc(t('authentication.fullName'))}</label>
          <input class="input" id="fullName" required minlength="3"></div>
        <div class="field"><label for="email">${esc(t('authentication.email'))}</label>
          <input class="input" id="email" type="email" dir="ltr" required></div>
        <div class="field"><label for="phone">${esc(t('authentication.phone'))} (${esc(t('common.optional'))})</label>
          <input class="input" id="phone" type="tel" dir="ltr" placeholder="+213..."></div>
        <div class="grid grid-2" style="gap:1rem">
          <div class="field"><label for="password">${esc(t('authentication.password'))}</label>
            <input class="input" id="password" type="password" dir="ltr" required minlength="8"></div>
          <div class="field"><label for="confirmPassword">${esc(t('authentication.confirmPassword'))}</label>
            <input class="input" id="confirmPassword" type="password" dir="ltr" required minlength="8"></div>
        </div>
        <p class="text-xs muted">${esc(t('authentication.passwordRequirements'))}</p>
        <button class="btn btn-primary btn-block" type="submit" id="register-submit">${icon('plus', 16)} ${esc(t('authentication.registerButton'))}</button>
      </form>`,
      `${esc(t('authentication.haveAccount'))} <a href="#/login" class="text-blue fw-bold">${esc(t('navigation.login'))}</a>`);
  },
  mount(root) {
    const form = root.querySelector('#register-form');
    const onSubmit = async (e) => {
      e.preventDefault();
      if (form.password.value !== form.confirmPassword.value) {
        toast(t('validation.passwordMismatch'), 'error');
        return;
      }
      const btn = root.querySelector('#register-submit');
      btn.disabled = true;
      try {
        await auth.signUp({
          email: form.email.value.trim(),
          password: form.password.value,
          fullName: form.fullName.value.trim(),
          phone: form.phone.value.trim(),
          locale: getLocale(),
        });
        await refreshShellProfile();
        toast(t('authentication.registerSuccess'), 'success');
        navigate('/apply');
      } catch (err) {
        toast(err.message || t('errors.INTERNAL_ERROR'), 'error');
      } finally {
        btn.disabled = false;
      }
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  },
};

export const forgotPasswordPage = {
  title: () => t('authentication.forgotTitle'),
  render() {
    return authCard(t('authentication.forgotTitle'), t('authentication.forgotSubtitle'), `
      <form id="forgot-form" class="stack" style="gap:1rem">
        <div class="field"><label for="email">${esc(t('authentication.email'))}</label>
          <input class="input" id="email" type="email" dir="ltr" required></div>
        <button class="btn btn-primary btn-block" type="submit">${esc(t('authentication.sendResetLink'))}</button>
      </form>`,
      `<a href="#/login" class="text-blue fw-bold">${esc(t('navigation.login'))}</a>`);
  },
  mount(root) {
    const form = root.querySelector('#forgot-form');
    const onSubmit = async (e) => {
      e.preventDefault();
      try {
        await auth.recover(form.email.value.trim());
        form.innerHTML = `<div class="alert alert-info">${esc(t('authentication.resetLinkSent'))}</div>`;
      } catch (err) {
        toast(err.message || t('errors.INTERNAL_ERROR'), 'error');
      }
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  },
};

export const resetPasswordPage = {
  title: () => t('authentication.resetTitle'),
  render() {
    return authCard(t('authentication.resetTitle'), t('authentication.passwordRequirements'), `
      <form id="reset-form" class="stack" style="gap:1rem">
        <div class="field"><label for="password">${esc(t('authentication.newPassword'))}</label>
          <input class="input" id="password" type="password" dir="ltr" required minlength="8"></div>
        <div class="field"><label for="confirmPassword">${esc(t('authentication.confirmPassword'))}</label>
          <input class="input" id="confirmPassword" type="password" dir="ltr" required minlength="8"></div>
        <button class="btn btn-primary btn-block" type="submit">${esc(t('authentication.resetButton'))}</button>
      </form>`);
  },
  mount(root) {
    const form = root.querySelector('#reset-form');
    const onSubmit = async (e) => {
      e.preventDefault();
      if (form.password.value !== form.confirmPassword.value) {
        toast(t('validation.passwordMismatch'), 'error');
        return;
      }
      try {
        await auth.updateUser({ password: form.password.value });
        toast(t('authentication.resetSuccess'), 'success');
        navigate('/login');
      } catch (err) {
        toast(err.message || t('errors.INTERNAL_ERROR'), 'error');
      }
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  },
};

export const verifyEmailPage = {
  title: () => t('authentication.verifyEmailTitle'),
  async render(ctx) {
    const token = ctx.params.get('token');
    const type = ctx.params.get('type') || 'signup';
    let state = 'pending';
    if (token) {
      try {
        await auth.verifyEmail(token, type);
        state = 'ok';
      } catch {
        state = 'err';
      }
    } else if (location.hash.includes('access_token=')) {
      state = 'ok';
    }
    return authCard(t('authentication.verifyEmailTitle'), '', `
      <div class="text-center stack" style="align-items:center">
        ${state === 'ok' ? `<span style="color:var(--aracs-emerald)">${icon('check', 48)}</span><p class="fw-bold">${esc(t('authentication.verifyEmailSuccess'))}</p>`
          : state === 'err' ? `<div class="alert alert-rose">${esc(t('errors.NOT_FOUND'))}</div>`
            : `<p class="muted">${esc(t('authentication.verifyEmailPending'))}</p>`}
        <a class="btn btn-primary" href="#/dashboard">${esc(t('navigation.dashboard'))}</a>
      </div>`);
  },
};
