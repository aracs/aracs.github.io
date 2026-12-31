import { auth } from '../assets/js/core/supabase.js';

const form = document.getElementById('login-form');
const panel = document.getElementById('panel');
const errorEl = document.getElementById('error');
const submitBtn = document.getElementById('submit');
const emailEl = document.getElementById('email');
const passwordEl = document.getElementById('password');
const userEmailEl = document.getElementById('user-email');
const userRoleEl = document.getElementById('user-role');
const logoutBtn = document.getElementById('logout');

function showError(message) {
  errorEl.textContent = message || '';
  errorEl.classList.toggle('show', Boolean(message));
}
function setLoading(loading) {
  submitBtn.disabled = loading;
  submitBtn.textContent = loading ? 'Signing in…' : 'Sign in';
}
function showLogin() {
  panel.classList.add('hidden');
  form.classList.remove('hidden');
  showError('');
}

async function getRoles(userId) {
  const { db } = await import('../assets/js/core/supabase.js');
  const data = await db.select('user_roles', {
    select: 'roles(name)',
    filters: { user_id: `eq.${userId}` },
  });
  return (data || []).map((r) => r.roles?.name).filter(Boolean);
}

async function showPanel(user) {
  form.classList.add('hidden');
  panel.classList.remove('hidden');
  userEmailEl.textContent = user.email || user.id;
  userRoleEl.textContent = 'Checking role…';
  try {
    const roles = await getRoles(user.id);
    const isStaff = roles.some((r) => ['ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(r));
    if (!isStaff) {
      userRoleEl.textContent = 'Signed in, but this account has no staff role. Run supabase/provision_admin.sql.';
      return;
    }
    const label = roles.includes('SUPER_ADMIN') ? 'Super Admin' : roles.includes('ADMIN') ? 'Admin' : 'Reviewer';
    userRoleEl.textContent = label + ' — access granted';
  } catch (err) {
    userRoleEl.textContent = 'Signed in. Role check failed: ' + (err?.message || 'unknown error');
  }
}

async function boot() {
  const { getUser } = await import('../assets/js/core/supabase.js');
  const user = getUser();
  if (user) await showPanel(user);
  else showLogin();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  setLoading(true);
  try {
    const res = await auth.signIn({ email: emailEl.value.trim(), password: passwordEl.value });
    const user = res?.user || (await import('../assets/js/core/supabase.js')).getUser();
    if (!user) throw new Error('Sign-in failed.');
    await showPanel(user);
  } catch (err) {
    const msg = String(err?.message || '');
    showError(msg.toLowerCase().includes('invalid') ? 'Invalid email or password.' : (msg || 'Sign-in failed.'));
  } finally {
    setLoading(false);
  }
});

logoutBtn.addEventListener('click', async () => {
  logoutBtn.disabled = true;
  await auth.signOut();
  logoutBtn.disabled = false;
  passwordEl.value = '';
  showLogin();
});

boot();
