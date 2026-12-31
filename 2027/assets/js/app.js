import { ingestAuthFragment } from './core/supabase.js';
import { initI18n, t } from './core/i18n.js';
import { route, startRouter } from './core/router.js';
import { esc, icon } from './core/ui.js';
import { homePage } from './pages/home.js?v=2';
import { rulesPage, termsPage, timelinePage, faqPage, privacyPage } from './pages/content.js';
import { eligiblePage } from './pages/eligible.js';
import { liveDrawPage } from './pages/live-draw.js';
import { resultsPage } from './pages/results.js';
import { verifyPage } from './pages/verify.js';
import { applyPage } from './pages/apply.js';
import { loginPage, registerPage, forgotPasswordPage, resetPasswordPage, verifyEmailPage } from './pages/auth.js';
import { dashboardPage } from './pages/dashboard.js';
import { staffLoginPage, staffPage } from './pages/staff.js';

const notFoundPage = {
  title: () => t('common.pageNotFound'),
  render: () => `<div class="container section"><div class="card text-center stack" style="align-items:center;padding:3rem">
    <span style="color:var(--aracs-teal)">${icon('search', 48)}</span>
    <h1 class="page-title">${esc(t('common.pageNotFound'))}</h1>
    <a class="btn btn-primary" href="#/">${icon('homeIcon', 15)} ${esc(t('common.backToHome'))}</a>
  </div></div>`,
};

route('/', homePage);
route('/rules', rulesPage);
route('/terms', termsPage);
route('/timeline', timelinePage);
route('/faq', faqPage);
route('/privacy', privacyPage);
route('/eligible', eligiblePage);
route('/live-draw', liveDrawPage);
route('/results', resultsPage);
route('/verify', verifyPage);
route('/apply', applyPage);
route('/login', loginPage);
route('/register', registerPage);
route('/forgot-password', forgotPasswordPage);
route('/reset-password', resetPasswordPage);
route('/verify-email', verifyEmailPage);
route('/dashboard', dashboardPage);
route('/staff-login', staffLoginPage);
route('/staff', staffPage);
route('/404', notFoundPage);

async function boot() {
  await initI18n();
  await ingestAuthFragment().catch(() => {});
  startRouter();
}

boot();
