/************************************************************
     * SAYL - CONFIGURATION
     * 1) Create a Supabase project
     * 2) Run supabase.sql in the SQL Editor
     * 3) Paste your Project URL and anon public key below
     ************************************************************/
    const SUPABASE_URL = 'https://pbckupyteiyklcdrcmem.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBiY2t1cHl0ZWl5a2xjZHJjbWVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MDEwMDEsImV4cCI6MjExMjI3NzAwMX0.PjJqc7FxFlKsVuo_SBjj1DnUmvk2mes8zceSDKYuWq4';

    /************************************************************
     * STATE
     ************************************************************/
    const state = {
      currentUser: null,
      profiles: [],
      posts: [],
      mentions: [], // {post_id, mentioned_user_id}
      comments: [],
      reactions: [],
      openComments: {}, // postId: true
      conversations: [],
      conversationMembers: [],
      chatMessages: [],
      activeConversationId: null,
      notifications: [],
      notifLastSeen: 0,
      page: 'feed',
      feedFilter: 'all',
      feedSearch: '',
      messageFilter: 'inbox',
      realtimeChannel: null,
    };

    let db = null;

    /************************************************************
     * HELPERS
     ************************************************************/
    const $ = (id) => document.getElementById(id);
    const qsa = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function uid() { return Math.random().toString(36).slice(2, 10); }

    function toast(message, type='info') {
      const wrap = $('toastWrap');
      const el = document.createElement('div');
      el.className = `toast ${type}`;
      el.textContent = message;
      wrap.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(-6px)'; }, 2600);
      setTimeout(() => el.remove(), 3000);
    }

    function uiConfirm({ title, message, okText, cancelText, danger = false }) {
      return new Promise((resolve) => {
        const modal = $('confirmModal');
        const titleEl = $('confirmTitle');
        const msgEl = $('confirmMessage');
        const okBtn = $('confirmOkBtn');
        const cancelBtn = $('confirmCancelBtn');
        titleEl.textContent = title || (getLang() === 'ar' ? 'Ã˜ÂªÃ˜Â£Ã™Æ’Ã™Å Ã˜Â¯' : 'Confirm');
        msgEl.textContent = message || '';
        okBtn.textContent = okText || (getLang() === 'ar' ? 'Ã˜ÂªÃ˜Â£Ã™Æ’Ã™Å Ã˜Â¯' : 'Confirm');
        cancelBtn.textContent = cancelText || (getLang() === 'ar' ? 'Ã˜Â¥Ã™â€žÃ˜ÂºÃ˜Â§Ã˜Â¡' : 'Cancel');
        okBtn.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
        modal.classList.add('show');

        const cleanup = (result) => {
          modal.classList.remove('show');
          okBtn.onclick = null;
          cancelBtn.onclick = null;
          modal.onclick = null;
          document.removeEventListener('keydown', onKey);
          resolve(result);
        };
        const onKey = (e) => { if (e.key === 'Escape') cleanup(false); if (e.key === 'Enter') cleanup(true); };
        cancelBtn.onclick = () => cleanup(false);
        okBtn.onclick = () => cleanup(true);
        modal.onclick = (e) => { if (e.target === modal) cleanup(false); };
        document.addEventListener('keydown', onKey);
      });
    }

    function fmtDate(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' });
    }
    function fmtDateTime(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString(undefined, { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
    }
    function fmtEventDate(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(undefined, { weekday:'long', year:'numeric', month:'long', day:'numeric' });
    }
    function isTodayOrFuture(dateStr) {
      if (!dateStr) return false;
      const d = new Date(dateStr + 'T00:00:00');
      const today = new Date(); today.setHours(0,0,0,0);
      return d >= today;
    }
    function initials(name) {
      const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return '?';
      return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
    }
    function profileById(id) { return state.profiles.find(p => p.id === id) || null; }
    function displayNameById(id) {
      const p = profileById(id);
      return p ? p.display_name : 'Unknown user';
    }
    function isAdmin() { return state.currentUser && state.currentUser.role === 'super_admin'; }
    function myId() { return state.currentUser ? state.currentUser.id : null; }

    function escapeForAttr(str) { return esc(str).replace(/`/g, '&#96;'); }

    /************************************************************
     * AVATARS (inline SVGs)
     ************************************************************/
    const AVATARS = [
      // Male
      { id: 'male-1', label: 'Male 1', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><circle cx="32" cy="25" r="9" fill="#f2d6b3"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><path d="M22 24c0-8 4-13 10-13s10 5 10 13" fill="#4a3428"/></svg>` },
      { id: 'male-2', label: 'Male 2', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><circle cx="32" cy="25" r="9" fill="#e8c9a8"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><path d="M21 22c2-8 6-12 11-12s9 4 11 12c-2 2-6 3-11 3s-9-1-11-3Z" fill="#1f1f1f"/></svg>` },
      { id: 'male-3', label: 'Male 3', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><circle cx="32" cy="25" r="9" fill="#d9b38c"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><path d="M23 23c0-6 4-11 9-11s9 5 9 11" fill="#6b4a2f"/><rect x="27" y="33" width="10" height="3" rx="1.5" fill="#b07a5a" opacity="0.5"/></svg>` },
      { id: 'male-4', label: 'Male 4', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><circle cx="32" cy="25" r="9" fill="#f0d8c8"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><path d="M22 20h20v5c0 1-2 2-10 2s-10-1-10-2v-5Z" fill="#2b2b2b"/><circle cx="28" cy="26" r="1.2" fill="#333"/><circle cx="36" cy="26" r="1.2" fill="#333"/></svg>` },
      { id: 'male-5', label: 'Male 5', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><circle cx="32" cy="25" r="9" fill="#cfa67a"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><path d="M23 20c2-6 6-9 9-9s7 3 9 9l-1 5c-2-2-5-3-8-3s-6 1-8 3l-1-5Z" fill="#111"/></svg>` },
      // Female
      { id: 'female-1', label: 'Female 1', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><path d="M20 28c0-10 5-16 12-16s12 6 12 16v10c0 2-2 4-4 4H24c-2 0-4-2-4-4V28Z" fill="#6b3f2a"/><circle cx="32" cy="27" r="8.5" fill="#f2d6c2"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/></svg>` },
      { id: 'female-2', label: 'Female 2', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><path d="M19 30c0-12 5-18 13-18s13 6 13 18c0 8-2 14-4 16H23c-2-2-4-8-4-16Z" fill="#2f2a28"/><circle cx="32" cy="27" r="8.5" fill="#f0d9c8"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/></svg>` },
      { id: 'female-3', label: 'Female 3', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><path d="M20 27c0-9 5-15 12-15s12 6 12 15v7H20v-7Z" fill="#c98a5a"/><circle cx="32" cy="27" r="8.5" fill="#e7c7a8"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><circle cx="28" cy="28" r="1.1" fill="#333"/><circle cx="36" cy="28" r="1.1" fill="#333"/></svg>` },
      { id: 'female-4', label: 'Female 4', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><path d="M18 34c1-14 6-22 14-22s13 8 14 22l-2 6H20l-2-6Z" fill="#8a4b2f"/><circle cx="32" cy="27" r="8.5" fill="#dcb18f"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/></svg>` },
      { id: 'female-5', label: 'Female 5', svg: (c)=>`<svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="${c}18"/><path d="M21 25c0-8 4-13 11-13s11 5 11 13v14H21V25Z" fill="#3a2f2a"/><circle cx="32" cy="27" r="8.5" fill="#f5decf"/><path d="M18 54c2-10 10-15 14-15s12 5 14 15" fill="${c}"/><path d="M26 36c2 2 4 3 6 3s4-1 6-3" fill="none" stroke="#c97a7a" stroke-width="1.5" stroke-linecap="round"/></svg>` },
    ];

    function avatarSvg(avatarId, color) {
      const a = AVATARS.find(x => x.id === avatarId) || AVATARS[0];
      return a.svg(color || '#1f6f78').replace('width="44" height="44"', 'width="100%" height="100%"');
    }
    function renderAvatarHTML(user, size=36, extraClass='') {
      const color = (user && user.color) || '#1f6f78';
      const avatarId = (user && user.avatar) || 'male-1';
      const initialsText = initials(user ? user.display_name : '?');
      const useSvg = !!(user && (user.avatar || avatarId));
      const inner = useSvg ? avatarSvg(avatarId, color) : esc(initialsText);
      const cls = extraClass ? `avatar ${extraClass}` : 'avatar';
      const style = `background:${esc(color)}18; color:${esc(color)}; overflow:hidden;`;
      return `<div class="${cls}" style="${style}">${inner}</div>`;
    }

    function getMentionsForPost(postId) {
      return state.mentions.filter(m => m.post_id === postId);
    }
    function getMentionedNames(postId) {
      return getMentionsForPost(postId).map(m => displayNameById(m.mentioned_user_id));
    }
    function isMentioned(postId, userId) {
      return state.mentions.some(m => m.post_id === postId && m.mentioned_user_id === userId);
    }

    const REACTIONS = [
      { key: 'super', label: 'Super', emoji: 'Ã¢Ëœâ€¦' },
      { key: 'good', label: 'Good', emoji: 'Ã°Å¸â€˜Â' },
      { key: 'normal', label: 'Normal', emoji: 'Ã°Å¸â€˜Å’' },
      { key: 'not_bad', label: 'Not bad', emoji: 'Ã°Å¸ËœÂ' },
      { key: 'bad', label: 'Bad', emoji: 'Ã°Å¸â€˜Å½' },
    ];
    function reactionsForPost(postId) { return state.reactions.filter(r => r.post_id === postId); }
    function commentsForPost(postId) { return state.comments.filter(c => c.post_id === postId); }
    function myReaction(postId) { const me = myId(); return state.reactions.find(r => r.post_id === postId && r.user_id === me) || null; }
    function reactionLabel(key) {
      const map = { super: getLang()==='ar'?'Ã˜Â±Ã˜Â§Ã˜Â¦Ã˜Â¹':'Super', good: getLang()==='ar'?'Ã˜Â¬Ã™Å Ã˜Â¯':'Good', normal: getLang()==='ar'?'Ã˜Â¹Ã˜Â§Ã˜Â¯Ã™Å ':'Normal', not_bad: getLang()==='ar'?'Ã™â€žÃ™Å Ã˜Â³ Ã˜Â³Ã™Å Ã˜Â¦Ã™â€¹Ã˜Â§':'Not bad', bad: getLang()==='ar'?'Ã˜Â³Ã™Å Ã˜Â¦':'Bad' };
      return map[key] || key;
    }

    function visiblePosts() {
      const me = myId();
      return state.posts.filter(p => {
        if (p.visibility === 'public') return true;
        if (!me) return false;
        return p.author_id === me || p.recipient_id === me || isAdmin();
      });
    }

    function configureCheck() {
      const ok = SUPABASE_URL && SUPABASE_ANON_KEY &&
        !SUPABASE_URL.includes('PASTE_YOUR') && !SUPABASE_ANON_KEY.includes('PASTE_YOUR');
      const warn = $('configWarning');
      if (warn) warn.classList.toggle('hidden', ok);
      return ok;
    }

    function setLoading(btn, loading, label) {
      if (!btn) return;
      btn.disabled = loading;
      btn.dataset.originalLabel = btn.dataset.originalLabel || label || btn.textContent;
      btn.textContent = loading ? 'Please wait...' : (label || btn.dataset.originalLabel);
    }
    /************************************************************
     * DATA CLIENT INIT
     ************************************************************/
    function initSupabase() {
      if (db) return true;
      if (!configureCheck()) return false;
      db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false, storageKey: 'sayl-auth' }
      });
      return true;
    }

    /************************************************************
     * SESSION
     ************************************************************/
    const SESSION_KEY = 'sayl_session';

    function saveSession(user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
    function loadSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch { return null; }
    }
    function clearSession() {
      localStorage.removeItem(SESSION_KEY);
    }

    /************************************************************
     * AUTH
     ************************************************************/
    async function handleLogin(e) {
      e.preventDefault();
      if (!initSupabase()) { toast('App is not configured yet.', 'error'); return; }
      const identifier = $('loginIdentifier').value.trim();
      const password = $('loginPassword').value;
      if (!identifier || !password) { toast('Enter your identifier and password.', 'error'); return; }
      const btn = $('loginBtn');
      setLoading(btn, true, 'Sign in');
      try {
        const { data, error } = await db.rpc('login_user', {
          p_identifier: identifier,
          p_password: password
        });
        if (error) throw error;
        const user = Array.isArray(data) ? data[0] : data;
        if (!user) { toast('Invalid identifier or password.', 'error'); return; }
        state.currentUser = user;
        saveSession(user);
        await bootApp();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Login failed.', 'error');
      } finally {
        setLoading(btn, false, 'Sign in');
      }
    }

    function logout() {
      state.currentUser = null;
      clearSession();
      teardownRealtime();
      $('appView').style.display = 'none';
      $('loginView').style.display = 'flex';
      $('loginPassword').value = '';
      toast('Signed out.');
    }

    async function confirmLogout() {
      const ok = await uiConfirm({
        title: getLang()==='ar' ? 'Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â®Ã˜Â±Ã™Ë†Ã˜Â¬' : 'Sign out',
        message: getLang()==='ar' ? 'Ã™â€¡Ã™â€ž Ã˜ÂªÃ˜Â±Ã™Å Ã˜Â¯ Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â®Ã˜Â±Ã™Ë†Ã˜Â¬ Ã™â€¦Ã™â€  Ã˜Â­Ã˜Â³Ã˜Â§Ã˜Â¨Ã™Æ’Ã˜Å¸' : 'Are you sure you want to sign out?',
        okText: getLang()==='ar' ? 'Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â®Ã˜Â±Ã™Ë†Ã˜Â¬' : 'Sign out',
        danger: false
      });
      if (ok) logout();
    }

    async function restoreSession() {
      if (!initSupabase()) return;
      const saved = loadSession();
      if (!saved || !saved.id) return;
      // Re-fetch profile to ensure it's still active / up to date
      let { data, error } = await db
        .from('profiles')
        .select('id, identifier, display_name, role, title, color, avatar, can_mention, mentionable, is_active, created_at')
        .eq('id', saved.id)
        .maybeSingle();
      if (error) {
        const r2 = await db.from('profiles').select('id, identifier, display_name, role, title, color, can_mention, mentionable, is_active, created_at').eq('id', saved.id).maybeSingle();
        data = r2.data ? { ...r2.data, avatar: 'avatar-1' } : null;
        error = r2.error;
      }
      if (error || !data || !data.is_active) {
        clearSession();
        return;
      }
      state.currentUser = data;
      saveSession(data);
      await bootApp();
    }

    /************************************************************
     * DATA LOADING
     ************************************************************/
    async function loadProfiles() {
      let { data, error } = await db
        .from('profiles')
        .select('id, identifier, display_name, role, title, color, avatar, can_mention, mentionable, is_active, created_at')
        .order('created_at', { ascending: true });
      if (error) {
        // fallback if avatar column not migrated yet
        const r2 = await db.from('profiles').select('id, identifier, display_name, role, title, color, can_mention, mentionable, is_active, created_at').order('created_at', { ascending: true });
        if (r2.error) throw r2.error;
        data = (r2.data || []).map(p => ({ ...p, avatar: 'avatar-1' }));
      }
      state.profiles = data || [];
    }

    async function loadPosts() {
      const { data, error } = await db
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      state.posts = data || [];
    }

    async function loadMentions() {
      const { data, error } = await db
        .from('mentions')
        .select('post_id, mentioned_user_id');
      if (error) throw error;
      state.mentions = data || [];
    }

    async function loadComments() {
      const { data, error } = await db
        .from('post_comments')
        .select('id, post_id, author_id, body, created_at')
        .order('created_at', { ascending: true });
      if (error) { console.warn('Comments not available yet:', error.message); state.comments = []; return; }
      state.comments = data || [];
    }

    async function loadReactions() {
      const { data, error } = await db
        .from('post_reactions')
        .select('id, post_id, user_id, reaction, created_at');
      if (error) { console.warn('Reactions not available yet:', error.message); state.reactions = []; return; }
      state.reactions = data || [];
    }

    async function loadConversations() {
      const { data, error } = await db.from('conversations').select('*').order('created_at', { ascending: false });
      if (error) { console.warn('Chat conversations not available yet:', error.message); state.conversations = []; return; }
      state.conversations = data || [];
    }
    async function loadConversationMembers() {
      const { data, error } = await db.from('conversation_members').select('*');
      if (error) { console.warn('Chat members not available yet:', error.message); state.conversationMembers = []; return; }
      state.conversationMembers = data || [];
    }
    async function loadChatMessages() {
      const { data, error } = await db.from('chat_messages').select('*').order('created_at', { ascending: true }).limit(1000);
      if (error) { console.warn('Chat messages not available yet:', error.message); state.chatMessages = []; return; }
      state.chatMessages = data || [];
    }

    async function loadAll() {
      await Promise.all([loadProfiles(), loadPosts(), loadMentions(), loadComments(), loadReactions(), loadConversations(), loadConversationMembers(), loadChatMessages()]);
    }
    /************************************************************
     * REALTIME
     ************************************************************/
    function teardownRealtime() {
      if (state.realtimeChannel && db) {
        db.removeChannel(state.realtimeChannel);
        state.realtimeChannel = null;
      }
    }
    function setupRealtime() {
      teardownRealtime();
      if (!db) return;
      state.realtimeChannel = db.channel('sayl-realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, async () => {
          await loadPosts(); await loadMentions(); renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'mentions' }, async () => {
          await loadMentions(); renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, async () => {
          await loadComments(); renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'post_reactions' }, async () => {
          await loadReactions(); renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, async () => {
          await loadProfiles();
          const me = profileById(myId());
          if (me) { state.currentUser = me; saveSession(me); }
          else { logout(); return; }
          renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, async () => {
          await loadConversations(); await loadConversationMembers(); renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_members' }, async () => {
          await loadConversationMembers(); await loadConversations(); renderAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, async () => {
          await loadChatMessages(); renderAll(); scrollChatToBottom();
        })
        .subscribe();
    }

    /************************************************************
     * BOOT
     ************************************************************/
    async function bootApp() {
      if (!db) initSupabase();
      try {
        await loadAll();
      } catch (err) {
        console.error(err);
        toast('Failed to load data. Please try again.', 'error');
        return;
      }
      loadNotifSeen();
      $('loginView').style.display = 'none';
      $('appView').style.display = 'block';
      setupRealtime();
      applyUserToShell();
      showPage('feed');
      renderAll();
    }

    function avatarStyle(color) {
      const c = color || '#1f6f78';
      return `style="background:${esc(c)}22; color:${esc(c)};"`;
    }

    function roleLabel(u) {
      if (!u) return '';
      if (u.title && u.title.trim()) return u.title.trim();
      return u.role === 'super_admin' ? 'Super admin' : 'User';
    }

    function applyUserToShell() {
      const u = state.currentUser;
      if (!u) return;
      if (!state.selectedAvatar) state.selectedAvatar = u.avatar || 'male-1';
      $('sidebarUserName').textContent = u.display_name;
      $('sidebarUserRole').textContent = roleLabel(u);
      const c = u.color || '#1f6f78';
      $('sidebarAvatar').innerHTML = avatarSvg(u.avatar || 'male-1', c);
      $('sidebarAvatar').setAttribute('style', `background:${c}18; color:${c}; overflow:hidden;`);
      $('myIdentifier').value = u.identifier;
      $('myDisplayName').value = u.display_name;
      const myTitle = $('myTitle');
      if (myTitle) myTitle.value = u.title || '';
      const myColor = $('myColor');
      const myColorText = $('myColorText');
      if (myColor) myColor.value = c;
      if (myColorText) myColorText.value = c;
      renderAvatarPicker();

      const admin = isAdmin();
      $('adminNavItem').classList.toggle('hidden', !admin);
      $('adminNavLabel').classList.toggle('hidden', !admin);
      const bAdmin = $('bottomAdminNav');
      if (bAdmin) bAdmin.style.display = admin ? 'flex' : 'none';
    }

    /************************************************************
     * NAVIGATION
     ************************************************************/
    const PAGE_META = {
      feed: { title: 'Feed', subtitle: 'Everything shared across your team, in one place.' },
      myspace: { title: 'My space', subtitle: 'Your posts, mentions, and account settings.' },
      messages: { title: 'Messages', subtitle: 'Direct messages and public messages for the team.' },
      chat: { title: 'Chat', subtitle: 'Private direct chats and groups.' },
      admin: { title: 'Admin panel', subtitle: 'Manage users and mention permissions.' },
    };

    function showPage(page) {
      if (page === 'admin' && !isAdmin()) page = 'feed';
      state.page = page;
      qsa('.page').forEach(p => p.classList.add('hidden'));
      const el = $(`page-${page}`);
      if (el) {
        el.classList.remove('hidden');
        el.style.animation = 'none';
        // force reflow
        void el.offsetHeight;
        el.style.animation = '';
      }
      qsa('.nav-item[data-page]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === page);
      });
      qsa('.bottom-nav-item[data-page]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === page);
      });
      const meta = PAGE_META[page] || PAGE_META.feed;
      $('pageTitle').textContent = meta.title;
      $('pageSubtitle').textContent = meta.subtitle;
      closeSidebar();
      renderAll();
    }

    function openSidebar() {
      $('sidebar').classList.add('open');
      $('sidebarOverlay').classList.add('show');
    }
    function closeSidebar() {
      $('sidebar').classList.remove('open');
      $('sidebarOverlay').classList.remove('show');
    }

    /************************************************************
     * CHAT
     ************************************************************/
    function myConversations() {
      const me = myId();
      const myConvIds = new Set(state.conversationMembers.filter(m => m.user_id === me).map(m => m.conversation_id));
      return state.conversations
        .filter(c => myConvIds.has(c.id))
        .sort((a,b) => {
          const la = lastChatMessage(a.id); const lb = lastChatMessage(b.id);
          const ta = la ? new Date(la.created_at).getTime() : new Date(a.created_at).getTime();
          const tb = lb ? new Date(lb.created_at).getTime() : new Date(b.created_at).getTime();
          return tb - ta;
        });
    }
    function conversationMembers(conversationId) {
      return state.conversationMembers.filter(m => m.conversation_id === conversationId);
    }
    function conversationMemberUsers(conversationId) {
      return conversationMembers(conversationId).map(m => profileById(m.user_id)).filter(Boolean);
    }
    function lastChatMessage(conversationId) {
      const msgs = state.chatMessages.filter(m => m.conversation_id === conversationId);
      return msgs.length ? msgs[msgs.length - 1] : null;
    }
    function conversationTitle(conv) {
      if (!conv) return '';
      if (conv.type === 'group') return conv.name || 'Unnamed group';
      const me = myId();
      const others = conversationMemberUsers(conv.id).filter(u => u.id !== me);
      if (others.length === 1) return others[0].display_name;
      if (others.length > 1) return others.map(u => u.display_name).join(', ');
      return 'Direct chat';
    }
    function conversationSubtitle(conv) {
      if (!conv) return '';
      if (conv.type === 'group') {
        const names = conversationMemberUsers(conv.id).map(u => u.display_name);
        return names.length ? `Members: ${names.join(', ')}` : 'Group';
      }
      const other = conversationMemberUsers(conv.id).find(u => u.id !== myId());
      return other ? (other.title ? `${other.title} Ã‚Â· @${other.identifier}` : `@${other.identifier}`) : 'Direct conversation';
    }
    function openConversation(id) {
      state.activeConversationId = id;
      renderChat();
      scrollChatToBottom();
    }
    function scrollChatToBottom() {
      const el = $('chatThread');
      if (el) el.scrollTop = el.scrollHeight;
    }

    function renderChat() {
      const list = $('chatConversationList');
      const convs = myConversations();
      const me = myId();

      // Show/hide admin group button
      $('newGroupBtn').classList.toggle('hidden', !isAdmin());
      $('chatGroupNote').classList.toggle('hidden', isAdmin());

      if (!convs.length) {
        list.innerHTML = `<div class="empty" style="padding:24px 16px; border:none; background:transparent;"><p style="margin:0;">${esc(getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã™â€¦Ã˜Â­Ã˜Â§Ã˜Â¯Ã˜Â«Ã˜Â§Ã˜Âª Ã˜Â¨Ã˜Â¹Ã˜Â¯.':'No conversations yet.')}</p></div>`;
      } else {
        list.innerHTML = convs.map(c => {
          const last = lastChatMessage(c.id);
          const preview = last ? (profileById(last.sender_id)?.display_name?.split(' ')[0] || 'User') + ': ' + last.body : (c.type === 'group' ? 'Group created' : 'Start chatting');
          return `
            <div class="chat-conv ${state.activeConversationId === c.id ? 'active' : ''}" onclick="openConversation('${esc(c.id)}')">
              <div class="name">${esc(conversationTitle(c))}</div>
              <div class="meta">${esc(preview)}</div>
            </div>`;
        }).join('');
      }

      const active = state.conversations.find(c => c.id === state.activeConversationId);
      const canAccess = active && conversationMembers(active.id).some(m => m.user_id === me);
      if (!active || !canAccess) {
        state.activeConversationId = null;
        $('chatTitle').textContent = t('selectConversation');
        $('chatSubtitle').textContent = t('selectConversationSub');
        $('chatThread').innerHTML = `<div class="chat-empty"><h4>${esc(t('selectConversation'))}</h4><p>${esc(t('selectConversationSub'))}</p></div>`;
        return;
      }

      $('chatTitle').textContent = conversationTitle(active);
      $('chatSubtitle').textContent = conversationSubtitle(active);

      const msgs = state.chatMessages.filter(m => m.conversation_id === active.id);
      if (!msgs.length) {
        $('chatThread').innerHTML = `<div class="chat-empty"><h4>${esc(getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã˜Â¨Ã˜Â¹Ã˜Â¯':'No messages yet')}</h4><p>${esc(getLang()==='ar'?'Ã™â€šÃ™â€ž Ã™â€¦Ã˜Â±Ã˜Â­Ã˜Â¨Ã˜Â§Ã™â€¹ Ã™â€žÃ˜Â¨Ã˜Â¯Ã˜Â¡ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â­Ã˜Â§Ã˜Â¯Ã˜Â«Ã˜Â©.':'Say hello to start the conversation.')}</p></div>`;
        return;
      }
      $('chatThread').innerHTML = msgs.map(m => {
        const mine = m.sender_id === me;
        const sender = profileById(m.sender_id);
        const name = sender ? sender.display_name : 'Unknown';
        const color = sender?.color || '#1f6f78';
        return `
          <div class="chat-bubble ${mine ? 'mine' : ''}">
            ${!mine ? `<div class="who" style="color:${esc(color)};">${esc(name)}</div>` : ''}
            <div class="text">${esc(m.body)}</div>
            <div class="time">${esc(fmtDateTime(m.created_at))}</div>
          </div>`;
      }).join('');
    }

    function openDirectChatModal() {
      $('chatModalTitle').textContent = 'New direct chat';
      $('chatModalSubtitle').textContent = 'Start a private conversation with a user.';
      $('chatGroupNameField').style.display = 'none';
      $('chatGroupMembersField').style.display = 'none';
      $('chatTargetUser').parentElement.style.display = 'block';
      $('chatTargetLabel').textContent = 'Select user';
      $('chatTargetHint').textContent = 'Choose the person you want to chat with.';
      $('chatGroupName').value = '';
      $('chatModalForm').dataset.mode = 'direct';

      const me = myId();
      const others = state.profiles.filter(p => p.is_active && p.id !== me);
      $('chatTargetUser').innerHTML = '<option value="">Select a user...</option>' + others.map(p => `<option value="${esc(p.id)}">${esc(p.display_name)} (@${esc(p.identifier)})</option>`).join('');
      $('chatModal').classList.add('show');
    }

    function openGroupModal() {
      if (!isAdmin()) { toast('Only super admin can create groups.', 'error'); return; }
      $('chatModalTitle').textContent = 'Create group';
      $('chatModalSubtitle').textContent = 'Create a group and choose who can participate.';
      $('chatGroupNameField').style.display = 'block';
      $('chatGroupMembersField').style.display = 'block';
      $('chatTargetUser').parentElement.style.display = 'none';
      $('chatGroupName').value = '';
      $('chatModalForm').dataset.mode = 'group';

      const me = myId();
      const users = state.profiles.filter(p => p.is_active && p.id !== me);
      const wrap = $('chatMembersPicker');
      wrap.innerHTML = users.map(p => `
        <label class="mention-option" data-user-id="${esc(p.id)}">
          <input type="checkbox" value="${esc(p.id)}" />
          <span class="dot"></span>
          <span>${esc(p.display_name)}</span>
        </label>
      `).join('') || '<span class="muted" style="font-size:13px;">No other active users.</span>';
      qsa('.mention-option', wrap).forEach(label => {
        const cb = label.querySelector('input');
        label.addEventListener('click', (e) => { e.preventDefault(); cb.checked = !cb.checked; label.classList.toggle('selected', cb.checked); });
      });

      $('chatModal').classList.add('show');
    }

    function closeChatModal() { $('chatModal').classList.remove('show'); }

    async function submitChatModal(e) {
      e.preventDefault();
      const mode = $('chatModalForm').dataset.mode;
      if (mode === 'group') return createGroup();
      return createDirectChat();
    }

    async function createDirectChat() {
      const otherId = $('chatTargetUser').value;
      const me = myId();
      if (!otherId) { toast('Select a user.', 'error'); return; }
      if (otherId === me) return;

      // find existing direct conversation with exactly these 2 members
      const myConvs = myConversations().filter(c => c.type === 'direct');
      for (const c of myConvs) {
        const memberIds = conversationMembers(c.id).map(m => m.user_id).sort();
        const pair = [me, otherId].sort();
        if (memberIds.length === 2 && memberIds[0] === pair[0] && memberIds[1] === pair[1]) {
          closeChatModal();
          openConversation(c.id);
          return;
        }
      }

      try {
        const { data: conv, error } = await db.from('conversations').insert({ type: 'direct', name: '', created_by: me }).select('id').single();
        if (error) throw error;
        const { error: mErr } = await db.from('conversation_members').insert([
          { conversation_id: conv.id, user_id: me },
          { conversation_id: conv.id, user_id: otherId }
        ]);
        if (mErr) throw mErr;
        closeChatModal();
        await loadConversations(); await loadConversationMembers();
        state.activeConversationId = conv.id;
        renderAll();
        scrollChatToBottom();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to create chat.', 'error');
      }
    }

    async function createGroup() {
      if (!isAdmin()) { toast('Only super admin can create groups.', 'error'); return; }
      const name = $('chatGroupName').value.trim();
      const me = myId();
      const memberIds = qsa('#chatMembersPicker input[type="checkbox"]:checked').map(cb => cb.value);
      if (!name) { toast('Group name is required.', 'error'); return; }
      if (memberIds.length < 1) { toast('Select at least one member.', 'error'); return; }
      const uniqueMembers = Array.from(new Set([me, ...memberIds]));
      try {
        const { data: conv, error } = await db.from('conversations').insert({ type: 'group', name, created_by: me }).select('id').single();
        if (error) throw error;
        const rows = uniqueMembers.map(uid => ({ conversation_id: conv.id, user_id: uid }));
        const { error: mErr } = await db.from('conversation_members').insert(rows);
        if (mErr) throw mErr;
        closeChatModal();
        await loadConversations(); await loadConversationMembers();
        state.activeConversationId = conv.id;
        renderAll();
        scrollChatToBottom();
        toast('Group created.', 'success');
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to create group.', 'error');
      }
    }

    async function sendChatMessage() {
      const me = myId();
      const convId = state.activeConversationId;
      const input = $('chatMessageInput');
      const body = input.value.trim();
      if (!convId) { toast('Select a conversation first.', 'error'); return; }
      if (!body) return;
      const conv = state.conversations.find(c => c.id === convId);
      if (!conv || !conversationMembers(convId).some(m => m.user_id === me)) {
        toast('You are not a member of this conversation.', 'error'); return;
      }
      try {
        const { error } = await db.from('chat_messages').insert({ conversation_id: convId, sender_id: me, body });
        if (error) throw error;
        input.value = '';
        await loadChatMessages();
        renderChat();
        scrollChatToBottom();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to send message.', 'error');
      }
    }

    /************************************************************
     * NOTIFICATIONS
     ************************************************************/
    function notifKey() { return `sayl_notif_seen_${myId() || 'anon'}`; }
    function loadNotifSeen() {
      try {
        const raw = localStorage.getItem(notifKey());
        if (raw === null) {
          // First time: mark current moment as seen so old items don't flood as unread
          state.notifLastSeen = Date.now();
          localStorage.setItem(notifKey(), String(state.notifLastSeen));
        } else {
          state.notifLastSeen = Number(raw || 0);
        }
      } catch { state.notifLastSeen = Date.now(); }
    }
    function markNotifsRead() {
      state.notifLastSeen = Date.now();
      try { localStorage.setItem(notifKey(), String(state.notifLastSeen)); } catch {}
      renderNotifications();
    }
    function buildNotifications() {
      const me = myId();
      if (!me) return [];
      const items = [];
      // posts by others
      for (const p of state.posts) {
        if (p.author_id === me) continue;
        // respect visibility
        if (p.visibility === 'direct' && p.recipient_id !== me && !isAdmin()) continue;
        const t = new Date(p.created_at).getTime();
        let label = `${displayNameById(p.author_id)} posted a ${p.type}`;
        if (p.visibility === 'direct' && p.recipient_id === me) label = `${displayNameById(p.author_id)} sent you a direct ${p.type}`;
        if (isMentioned(p.id, me)) label = `${displayNameById(p.author_id)} mentioned you in a ${p.type}`;
        items.push({ id: 'post_'+p.id, ts: t, text: label, sub: p.title || '', page: p.type === 'message' ? 'messages' : 'feed' });
      }
      // chat messages by others in my conversations
      const myConvIds = new Set(myConversations().map(c => c.id));
      for (const m of state.chatMessages) {
        if (m.sender_id === me) continue;
        if (!myConvIds.has(m.conversation_id)) continue;
        const t = new Date(m.created_at).getTime();
        const conv = state.conversations.find(c => c.id === m.conversation_id);
        const convName = conv ? conversationTitle(conv) : 'chat';
        items.push({ id: 'chat_'+m.id, ts: t, text: `${displayNameById(m.sender_id)} sent a chat message`, sub: convName, page: 'chat', convId: m.conversation_id });
      }
      items.sort((a,b) => b.ts - a.ts);
      return items.slice(0, 30);
    }
    function renderNotifications() {
      const items = buildNotifications();
      state.notifications = items;
      const unread = items.filter(n => n.ts > state.notifLastSeen).length;
      const badge = $('notifBadge');
      badge.style.display = unread > 0 ? 'block' : 'none';
      badge.textContent = unread > 99 ? '99+' : String(unread);

      const list = $('notifList');
      if (!items.length) {
        list.innerHTML = `<div style="padding:20px 16px; font-size:13px; color:var(--muted); text-align:center;">${esc(getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â¥Ã˜Â´Ã˜Â¹Ã˜Â§Ã˜Â±Ã˜Â§Ã˜Âª Ã˜Â¨Ã˜Â¹Ã˜Â¯.':'No notifications yet.')}</div>`;
        return;
      }
      list.innerHTML = items.map(n => {
        const isUnread = n.ts > state.notifLastSeen;
        return `
          <button data-notif-id="${esc(n.id)}" data-page="${esc(n.page)}" data-conv="${esc(n.convId || '')}" style="display:block; width:100%; text-align:left; padding:12px 16px; border:none; border-bottom:1px solid #f0f3f3; background:${isUnread ? '#f6fbfb' : '#fff'}; cursor:pointer;">
            <div style="font-size:13px; color:var(--ink); font-weight:${isUnread ? '700' : '600'}; line-height:1.45;">${esc(n.text)}</div>
            <div style="font-size:12px; color:var(--muted); margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(n.sub || '')}</div>
            <div style="font-size:11px; color:#93a1a2; margin-top:4px;">${esc(fmtDateTime(new Date(n.ts).toISOString()))}</div>
          </button>`;
      }).join('');

      qsa('[data-notif-id]', list).forEach(btn => {
        btn.addEventListener('click', () => {
          const page = btn.getAttribute('data-page');
          const convId = btn.getAttribute('data-conv');
          $('notifPanel').style.display = 'none';
          showPage(page || 'feed');
          if (page === 'chat' && convId) { openConversation(convId); }
          markNotifsRead();
        });
      });
    }

    function toggleNotifPanel() {
      const panel = $('notifPanel');
      const open = panel.style.display === 'none';
      panel.style.display = open ? 'block' : 'none';
      if (open) renderNotifications();
    }

    /************************************************************
     * RENDER
     ************************************************************/
    function renderAll() {
      applyUserToShell();
      renderNavCounts();
      renderFeed();
      renderMySpace();
      renderMessages();
      renderChat();
      renderNotifications();
      renderAdmin();
    }

    function renderNavCounts() {
      const visible = visiblePosts();
      const me = myId();
      const mine = visible.filter(p => p.author_id === me);
      const inboxCount = visible.filter(p => p.type === 'message' && (p.recipient_id === me || (p.visibility === 'public'))).length;
      $('navCountFeed').textContent = visible.length;
      $('navCountMine').textContent = mine.length;
      $('navCountMessages').textContent = inboxCount;
      const chatEl = $('navCountChat');
      if (chatEl) chatEl.textContent = myConversations().length;
    }

    function postCard(p, opts={}) {
      const author = profileById(p.author_id);
      const authorName = author ? author.display_name : 'Unknown';
      const authorColor = author && author.color ? author.color : '#1f6f78';
      const authorTitle = author && author.title ? author.title : '';
      const mentionNames = getMentionedNames(p.id);
      const me = myId();
      const canDelete = isAdmin() || p.author_id === me;
      const typeBadge = `<span class="badge badge-${esc(p.type)}">${esc(p.type)}</span>`;
      const visBadge = p.visibility === 'direct'
        ? `<span class="badge badge-direct">Direct</span>`
        : `<span class="badge badge-public">Public</span>`;
      const recipient = p.recipient_id ? profileById(p.recipient_id) : null;
      const recipientHtml = (p.visibility === 'direct' && recipient)
        ? `<span class="post-direct-to">To: ${esc(recipient.display_name)}</span>` : '';
      const eventHtml = (p.type === 'event' && p.event_date)
        ? `<div class="event-date-pill">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18" stroke-linecap="round"/></svg>
            <span>${esc(fmtEventDate(p.event_date))}</span>
          </div>` : '';
      const rawLink = (p.media_link || '').trim();
      const safeLink = /^https?:\/\//i.test(rawLink) ? rawLink : '';
      const linkHtml = safeLink
        ? `<a href="${esc(safeLink)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:8px; margin:10px 0 4px; padding:9px 12px; border-radius:10px; background:#f3f8f8; border:1px solid #dbe8e8; color:#1f6f78; font-size:13px; font-weight:600; text-decoration:none;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke-linecap="round"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke-linecap="round"/></svg>
            <span>${esc(getLang()==='ar' ? 'Ã™ÂÃ˜ÂªÃ˜Â­ Ã˜Â±Ã˜Â§Ã˜Â¨Ã˜Â· Google Drive' : 'Open Google Drive link')}</span>
          </a>` : '';
      const mentionsHtml = mentionNames.length
        ? `<div class="post-mentions">${mentionNames.map(n => `<span class="mention-chip">@${esc(n)}</span>`).join('')}</div>`
        : `<div class="post-mentions"><span class="muted" style="font-size:12px;">${esc(getLang()==='ar' ? 'Ã˜Â¨Ã˜Â¯Ã™Ë†Ã™â€  Ã˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â§Ã˜Âª' : 'No mentions')}</span></div>`;

      // Reactions
      const rx = reactionsForPost(p.id);
      const mine = myReaction(p.id);
      const reactionBtns = REACTIONS.map(r => {
        const count = rx.filter(x => x.reaction === r.key).length;
        const active = mine && mine.reaction === r.key;
        return `<button class="reaction-btn ${active ? 'active' : ''}" onclick="reactToPost('${esc(p.id)}','${r.key}')">
          <span>${r.emoji}</span><span>${esc(reactionLabel(r.key))}</span>${count ? `<span class="reaction-count">${count}</span>` : ''}
        </button>`;
      }).join('');

      // Comments
      const cmts = commentsForPost(p.id);
      const isOpen = !!state.openComments[p.id];
      const commentsHtml = isOpen ? `
        <div class="comments-wrap">
          ${cmts.length ? cmts.map(c => {
            const cu = profileById(c.author_id);
            const canDel = isAdmin() || c.author_id === me;
            return `<div class="comment-item">
              <div class="comment-avatar" style="background:${esc((cu&&cu.color)||'#1f6f78')}18; color:${esc((cu&&cu.color)||'#1f6f78')};">${cu ? avatarSvg((cu.avatar||'male-1'), (cu.color||'#1f6f78')) : esc(initials(cu?.display_name))}</div>
              <div style="flex:1; min-width:0;">
                <div class="comment-meta">
                  <span class="comment-author">${esc(cu ? cu.display_name : 'Unknown')}</span>
                  <span>${esc(fmtDateTime(c.created_at))}</span>
                  ${canDel ? `<button class="comment-delete" onclick="deleteComment('${esc(c.id)}')">${esc(getLang()==='ar'?'Ã˜Â­Ã˜Â°Ã™Â':'Delete')}</button>` : ''}
                </div>
                <div class="comment-body">${esc(c.body || '')}</div>
              </div>
            </div>`;
          }).join('') : `<div class="comment-empty">${esc(getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã˜ÂªÃ˜Â¹Ã™â€žÃ™Å Ã™â€šÃ˜Â§Ã˜Âª Ã˜Â¨Ã˜Â¹Ã˜Â¯. Ã™Æ’Ã™â€  Ã˜Â£Ã™Ë†Ã™â€ž Ã™â€¦Ã™â€  Ã™Å Ã˜Â¹Ã™â€žÃ™â€š.':'No comments yet. Be the first to comment.')}</div>`}
          <div class="comment-form">
            <input class="comment-input" id="comment-input-${esc(p.id)}" placeholder="${esc(getLang()==='ar'?'Ã˜Â§Ã™Æ’Ã˜ÂªÃ˜Â¨ Ã˜ÂªÃ˜Â¹Ã™â€žÃ™Å Ã™â€šÃ™â€¹Ã˜Â§...':'Write a comment...')}" maxlength="1000" onkeydown="if(event.key==='Enter'){event.preventDefault(); addComment('${esc(p.id)}');}" />
            <button class="comment-send" onclick="addComment('${esc(p.id)}')">${esc(getLang()==='ar'?'Ã˜Â¥Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€ž':'Send')}</button>
          </div>
        </div>` : '';

      return `
        <article class="post-card">
          <div class="post-top">
            <div class="post-author">
              ${renderAvatarHTML(author || {display_name: authorName, color: authorColor, avatar: 'male-1'}, 36, '')}
              <div>
                <div class="name">${esc(authorName)}${authorTitle ? `<span style="margin-left:8px; font-size:11px; font-weight:600; color:#6b7c7d; background:#f3f6f6; padding:3px 8px; border-radius:999px; vertical-align:middle;">${esc(authorTitle)}</span>` : ''}</div>
                <div class="meta">
                  <span>${esc(fmtDateTime(p.created_at))}</span>
                  ${recipientHtml}
                </div>
              </div>
            </div>
            <div class="post-badges">
              ${typeBadge}
              ${visBadge}
            </div>
          </div>
          ${eventHtml}
          <h3 class="post-title">${esc(p.title || '(Untitled)')}</h3>
          ${linkHtml}
          <p class="post-body">${esc(p.body || '')}</p>
          <div class="post-footer">
            ${mentionsHtml}
            <div class="post-actions">
              ${canDelete ? `<button class="btn btn-danger btn-sm" onclick="deletePost('${esc(p.id)}')">${esc(getLang()==='ar'?'Ã˜Â­Ã˜Â°Ã™Â':'Delete')}</button>` : ''}
            </div>
          </div>
          <div class="post-engage">
            <div class="reaction-row">
              ${reactionBtns}
              <button class="reaction-btn comment-toggle" onclick="toggleComments('${esc(p.id)}')">
                <span>Ã°Å¸â€™Â¬</span><span>${esc(getLang()==='ar'?'Ã˜ÂªÃ˜Â¹Ã™â€žÃ™Å Ã™â€šÃ˜Â§Ã˜Âª':'Comments')}</span>${cmts.length ? `<span class="reaction-count">${cmts.length}</span>` : ''}
              </button>
            </div>
            ${commentsHtml}
          </div>
        </article>
      `;
    }

    function renderFeed() {
      const list = $('feedList');
      let posts = visiblePosts();

      // stats
      $('statAll').textContent = posts.length;
      $('statNotes').textContent = posts.filter(p => p.type === 'note').length;
      $('statEvents').textContent = posts.filter(p => p.type === 'event').length;
      $('statMessages').textContent = posts.filter(p => p.type === 'message').length;

      // filter
      if (state.feedFilter !== 'all') {
        posts = posts.filter(p => p.type === state.feedFilter);
      }
      // search
      const q = state.feedSearch.trim().toLowerCase();
      if (q) {
        posts = posts.filter(p => {
          const author = displayNameById(p.author_id).toLowerCase();
          const mentions = getMentionedNames(p.id).join(' ').toLowerCase();
          return (p.title || '').toLowerCase().includes(q)
            || (p.body || '').toLowerCase().includes(q)
            || author.includes(q)
            || mentions.includes(q);
        });
      }

      // sort: events with upcoming date first within events? keep simple: created_at desc (already)
      // but for events, maybe show upcoming soonest on top when filter=event
      if (state.feedFilter === 'event') {
        posts.sort((a,b) => {
          const da = a.event_date || '9999-12-31';
          const dbb = b.event_date || '9999-12-31';
          return da.localeCompare(dbb);
        });
      }

      if (!posts.length) {
        list.innerHTML = `
          <div class="empty">
            <div class="empty-icon">Ã°Å¸â€œÂ­</div>
            <h3>${esc(getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜Âª':'No posts to show')}</h3>
            <p>${q ? esc(getLang()==='ar'?'Ã˜Â¬Ã˜Â±Ã™â€˜Ã˜Â¨ Ã˜Â¨Ã˜Â­Ã˜Â«Ã™â€¹Ã˜Â§ Ã˜Â£Ã™Ë† Ã™ÂÃ™â€žÃ˜ÂªÃ˜Â±Ã™â€¹Ã˜Â§ Ã™â€¦Ã˜Â®Ã˜ÂªÃ™â€žÃ™ÂÃ™â€¹Ã˜Â§.':'Try a different search or filter.') : esc(getLang()==='ar'?'Ã™Æ’Ã™â€  Ã˜Â£Ã™Ë†Ã™â€ž Ã™â€¦Ã™â€  Ã™Å Ã˜Â´Ã˜Â§Ã˜Â±Ã™Æ’ Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â© Ã˜Â£Ã™Ë† Ã˜Â­Ã˜Â¯Ã˜Â«Ã™â€¹Ã˜Â§ Ã˜Â£Ã™Ë† Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€žÃ˜Â©.':'Be the first to share a note, event, or message.')}</p>
          </div>`;
        return;
      }
      list.innerHTML = posts.map(p => postCard(p)).join('');
    }

    function renderMySpace() {
      const me = myId();
      const mine = state.posts.filter(p => p.author_id === me);
      const mentionsOfMe = visiblePosts().filter(p => isMentioned(p.id, me));
      const directToMe = visiblePosts().filter(p => p.visibility === 'direct' && p.recipient_id === me);

      $('statMine').textContent = mine.length;
      $('statMentionsMe').textContent = mentionsOfMe.length;
      $('statDirectMe').textContent = directToMe.length;

      const list = $('myPostsList');
      if (!mine.length) {
        list.innerHTML = `
          <div class="empty">
            <div class="empty-icon">Ã¢Å“ÂÃ¯Â¸Â</div>
            <h3>${esc(getLang()==='ar'?'Ã™â€žÃ™â€¦ Ã˜ÂªÃ™â€ Ã˜Â´Ã˜Â± Ã˜Â¨Ã˜Â¹Ã˜Â¯':'You haven\'t posted yet')}</h3>
            <p>${esc(getLang()==='ar'?'Ã˜Â£Ã™â€ Ã˜Â´Ã˜Â¦ Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â© Ã˜Â£Ã™Ë† Ã˜Â­Ã˜Â¯Ã˜Â«Ã™â€¹Ã˜Â§ Ã˜Â£Ã™Ë† Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€žÃ˜Â© Ã™â€žÃ™â€¦Ã˜Â´Ã˜Â§Ã˜Â±Ã™Æ’Ã˜ÂªÃ™â€¡Ã˜Â§ Ã™â€¦Ã˜Â¹ Ã˜Â§Ã™â€žÃ™ÂÃ˜Â±Ã™Å Ã™â€š.':'Create a note, event, or message to share with the team.')}</p>
          </div>`;
        return;
      }
      list.innerHTML = mine.map(p => postCard(p)).join('');
    }

    function renderMessages() {
      const me = myId();
      let posts = visiblePosts().filter(p => p.type === 'message');
      if (state.messageFilter === 'inbox') {
        posts = posts.filter(p => p.recipient_id === me || (p.visibility === 'public' && p.author_id !== me));
      } else if (state.messageFilter === 'sent') {
        posts = posts.filter(p => p.author_id === me);
      } else {
        // all public messages
        posts = posts.filter(p => p.visibility === 'public');
      }

      const list = $('messagesList');
      if (!posts.length) {
        const msg = state.messageFilter === 'inbox'
          ? (getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã™â€žÃ™Æ’ Ã˜Â§Ã™â€žÃ˜Â¢Ã™â€ .':'No messages for you right now.')
          : state.messageFilter === 'sent'
            ? "You haven't sent any messages yet."
            : (getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã˜Â¹Ã˜Â§Ã™â€¦Ã˜Â© Ã˜Â¨Ã˜Â¹Ã˜Â¯.':'No public messages yet.');
        list.innerHTML = `
          <div class="empty">
            <div class="empty-icon">Ã°Å¸â€™Â¬</div>
            <h3>${esc(getLang()==='ar'?'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž':'No messages')}</h3>
            <p>${esc(msg)}</p>
          </div>`;
        return;
      }
      list.innerHTML = posts.map(p => postCard(p)).join('');
    }
    function renderAdmin() {
      if (!isAdmin()) return;
      const users = state.profiles;
      $('statUsers').textContent = users.length;
      $('statActiveUsers').textContent = users.filter(u => u.is_active).length;
      $('statMentionable').textContent = users.filter(u => u.mentionable).length;

      const tbody = $('usersTableBody');
      if (!users.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="padding:28px; text-align:center; color:var(--muted);">No users found.</td></tr>`;
        return;
      }
      tbody.innerHTML = users.map(u => {
        const isMe = u.id === myId();
        const roleBadge = u.role === 'super_admin'
          ? '<span class="badge badge-admin">Super admin</span>'
          : '<span class="badge badge-user">User</span>';
        const status = u.is_active
          ? '<span class="status-dot active">Active</span>'
          : '<span class="status-dot inactive">Inactive</span>';
        const uColor = u.color || '#1f6f78';
        return `
          <tr>
            <td>
              <div class="table-user">
                ${renderAvatarHTML(u, 28, 'sm')}
                <div>
                  <div class="name">${esc(u.display_name)} ${isMe ? '<span style="color:var(--muted); font-weight:600;">(you)</span>' : ''}</div>
                  <div class="id">@${esc(u.identifier)}${u.title ? ` Ã‚Â· <span style="color:#5f7f81;">${esc(u.title)}</span>` : ''}</div>
                </div>
              </div>
            </td>
            <td>${roleBadge}</td>
            <td>${status}</td>
            <td>
              <button class="toggle ${u.can_mention ? 'on' : ''}" onclick="toggleUserFlag('${esc(u.id)}','can_mention')" title="Toggle can mention"></button>
            </td>
            <td>
              <button class="toggle ${u.mentionable ? 'on' : ''}" onclick="toggleUserFlag('${esc(u.id)}','mentionable')" title="Toggle mentionable"></button>
            </td>
            <td style="color:var(--muted); font-size:13px;">${esc(fmtDate(u.created_at))}</td>
            <td>
              <div class="table-actions" style="justify-content:flex-end;">
                <button class="btn btn-ghost btn-sm" onclick="openEditUser('${esc(u.id)}')">Edit</button>
                ${isMe ? '' : `<button class="btn btn-danger btn-sm" onclick="confirmDeleteUser('${esc(u.id)}')">Delete</button>`}
              </div>
            </td>
          </tr>`;
      }).join('');
    }

    /************************************************************
     * COMPOSE POST
     ************************************************************/
    function openCompose() {
      $('composeModalTitle').textContent = 'Create a new post';
      $('composeForm').reset();
      $('postType').value = 'note';
      $('postVisibility').value = 'public';
      syncComposeFields();
      renderMentionPicker();
      $('composeModal').classList.add('show');
    }
    function closeCompose() {
      $('composeModal').classList.remove('show');
    }
    function syncComposeFields() {
      const type = $('postType').value;
      const visibility = $('postVisibility').value;
      $('eventDateField').style.display = type === 'event' ? 'block' : 'none';
      $('recipientField').style.display = visibility === 'direct' ? 'block' : 'none';
      // recipient required only when direct
      $('postRecipient').required = visibility === 'direct';
      $('postEventDate').required = type === 'event';

      // mentions availability
      const canMention = !!(state.currentUser && state.currentUser.can_mention);
      $('mentionsField').style.display = 'block';
      $('mentionsPicker').style.opacity = canMention ? '1' : '0.5';
      $('mentionsPicker').style.pointerEvents = canMention ? 'auto' : 'none';
      $('mentionsHint').textContent = canMention
        ? 'Select people to mention in this post.'
        : 'Mentioning is disabled for your account. Ask a super admin to enable it.';

      renderRecipientOptions();
    }

    function renderRecipientOptions() {
      const sel = $('postRecipient');
      const me = myId();
      const options = state.profiles.filter(p => p.is_active && p.id !== me);
      sel.innerHTML = '<option value="">Select a recipient...</option>' +
        options.map(p => `<option value="${esc(p.id)}">${esc(p.display_name)} (@${esc(p.identifier)})</option>`).join('');
    }

    function renderMentionPicker() {
      const wrap = $('mentionsPicker');
      const me = myId();
      const mentionable = state.profiles.filter(p => p.is_active && p.mentionable && p.id !== me);
      if (!mentionable.length) {
        wrap.innerHTML = '<span class="muted" style="font-size:13px;">No mentionable users available.</span>';
        return;
      }
      wrap.innerHTML = mentionable.map(p => `
        <label class="mention-option" data-user-id="${esc(p.id)}">
          <input type="checkbox" value="${esc(p.id)}" />
          <span class="dot"></span>
          <span>${esc(p.display_name)}</span>
        </label>
      `).join('');

      qsa('.mention-option', wrap).forEach(label => {
        const cb = label.querySelector('input');
        label.addEventListener('click', (e) => {
          e.preventDefault();
          if (!state.currentUser || !state.currentUser.can_mention) return;
          cb.checked = !cb.checked;
          label.classList.toggle('selected', cb.checked);
        });
      });
    }

    function getSelectedMentionIds() {
      if (!state.currentUser || !state.currentUser.can_mention) return [];
      return qsa('#mentionsPicker input[type="checkbox"]:checked').map(cb => cb.value);
    }

    async function submitPost(e) {
      e.preventDefault();
      const me = myId();
      if (!me) return;

      const type = $('postType').value;
      const visibility = $('postVisibility').value;
      const title = $('postTitle').value.trim();
      const mediaLink = $('postMediaLink').value.trim();
      const body = $('postBody').value.trim();
      const eventDate = $('postEventDate').value || null;
      const recipientId = visibility === 'direct' ? ($('postRecipient').value || null) : null;
      const mentionIds = getSelectedMentionIds();

      if (!title) { toast('Title is required.', 'error'); return; }
      if (!body) { toast('Content is required.', 'error'); return; }
      if (type === 'event' && !eventDate) { toast('Please pick an event date.', 'error'); return; }
      if (visibility === 'direct' && !recipientId) { toast('Please select a recipient.', 'error'); return; }
      if (visibility === 'direct' && recipientId === me) { toast('You cannot send a direct message to yourself.', 'error'); return; }

      const btn = $('submitPostBtn');
      setLoading(btn, true, 'Publish post');
      try {
        const payload = {
          author_id: me,
          type,
          title,
          body,
          media_link: mediaLink || '',
          event_date: type === 'event' ? eventDate : null,
          visibility,
          recipient_id: visibility === 'direct' ? recipientId : null,
        };
        const { data: inserted, error } = await db.from('posts').insert(payload).select('id').single();
        if (error) throw error;

        if (mentionIds.length) {
          const mentionRows = mentionIds.map(uid => ({ post_id: inserted.id, mentioned_user_id: uid }));
          const { error: mErr } = await db.from('mentions').insert(mentionRows);
          if (mErr) throw mErr;
        }

        toast('Post published.', 'success');
        closeCompose();
        await loadPosts();
        await loadMentions();
        renderAll();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to publish post.', 'error');
      } finally {
        setLoading(btn, false, 'Publish post');
      }
    }

    function toggleComments(postId) {
      state.openComments[postId] = !state.openComments[postId];
      renderAll();
      if (state.openComments[postId]) {
        const inp = document.getElementById('comment-input-' + postId);
        if (inp) inp.focus();
      }
    }

    async function reactToPost(postId, reaction) {
      if (!db || !state.currentUser) return;
      const me = myId();
      const existing = state.reactions.find(r => r.post_id === postId && r.user_id === me);
      try {
        if (existing && existing.reaction === reaction) {
          // toggle off
          state.reactions = state.reactions.filter(r => !(r.post_id === postId && r.user_id === me));
          renderAll();
          const { error } = await db.from('post_reactions').delete().eq('post_id', postId).eq('user_id', me);
          if (error) throw error;
        } else if (existing) {
          existing.reaction = reaction;
          renderAll();
          const { error } = await db.from('post_reactions').update({ reaction }).eq('post_id', postId).eq('user_id', me);
          if (error) throw error;
        } else {
          const temp = { id: 'tmp-' + uid(), post_id: postId, user_id: me, reaction, created_at: new Date().toISOString() };
          state.reactions.push(temp);
          renderAll();
          const { data, error } = await db.from('post_reactions').insert({ post_id: postId, user_id: me, reaction }).select().single();
          if (error) throw error;
          state.reactions = state.reactions.filter(r => r.id !== temp.id).concat(data);
          renderAll();
        }
      } catch (err) {
        console.error(err);
        toast(err.message || 'Could not save reaction.', 'error');
        try { await loadReactions(); renderAll(); } catch {}
      }
    }

    async function addComment(postId) {
      if (!db || !state.currentUser) return;
      const inp = document.getElementById('comment-input-' + postId);
      const body = (inp ? inp.value : '').trim();
      if (!body) return;
      try {
        const payload = { post_id: postId, author_id: myId(), body };
        const { data, error } = await db.from('post_comments').insert(payload).select().single();
        if (error) throw error;
        state.comments.push(data);
        if (inp) inp.value = '';
        renderAll();
        // keep focus
        const inp2 = document.getElementById('comment-input-' + postId);
        if (inp2) inp2.focus();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Could not add comment.', 'error');
      }
    }

    async function deleteComment(commentId) {
      const ok = await uiConfirm({
        title: getLang()==='ar' ? 'Ã˜Â­Ã˜Â°Ã™Â Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â¹Ã™â€žÃ™Å Ã™â€š' : 'Delete comment',
        message: getLang()==='ar' ? 'Ã™â€¡Ã™â€ž Ã˜ÂªÃ˜Â±Ã™Å Ã˜Â¯ Ã˜Â­Ã˜Â°Ã™Â Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â¹Ã™â€žÃ™Å Ã™â€šÃ˜Å¸ Ã™â€žÃ˜Â§ Ã™Å Ã™â€¦Ã™Æ’Ã™â€  Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â±Ã˜Â§Ã˜Â¬Ã˜Â¹ Ã˜Â¹Ã™â€  Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â¬Ã˜Â±Ã˜Â§Ã˜Â¡.' : 'Delete this comment? This cannot be undone.',
        okText: getLang()==='ar' ? 'Ã˜Â­Ã˜Â°Ã™Â' : 'Delete',
        danger: true
      });
      if (!ok) return;
      try {
        const { error } = await db.from('post_comments').delete().eq('id', commentId);
        if (error) throw error;
        state.comments = state.comments.filter(c => c.id !== commentId);
        renderAll();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Could not delete comment.', 'error');
      }
    }

    async function deletePost(postId) {
      const post = state.posts.find(p => p.id === postId);
      if (!post) return;
      if (!(isAdmin() || post.author_id === myId())) {
        toast('You can only delete your own posts.', 'error');
        return;
      }
      const ok = await uiConfirm({
        title: getLang()==='ar' ? 'Ã˜Â­Ã˜Â°Ã™Â Ã˜Â§Ã™â€žÃ™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±' : 'Delete post',
        message: getLang()==='ar' ? 'Ã™â€¡Ã™â€ž Ã˜ÂªÃ˜Â±Ã™Å Ã˜Â¯ Ã˜Â­Ã˜Â°Ã™Â Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Å¸ Ã˜Â³Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â­Ã˜Â°Ã™Â Ã˜Â§Ã™â€žÃ˜ÂªÃ˜Â¹Ã™â€žÃ™Å Ã™â€šÃ˜Â§Ã˜Âª Ã™Ë†Ã˜Â§Ã™â€žÃ˜ÂªÃ™ÂÃ˜Â§Ã˜Â¹Ã™â€žÃ˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã˜ÂªÃ˜Â¨Ã˜Â·Ã˜Â© Ã˜Â¨Ã™â€¡.' : 'Delete this post? Comments and reactions will also be removed.',
        okText: getLang()==='ar' ? 'Ã˜Â­Ã˜Â°Ã™Â' : 'Delete',
        danger: true
      });
      if (!ok) return;
      try {
        const { error } = await db.from('posts').delete().eq('id', postId);
        if (error) throw error;
        state.comments = state.comments.filter(c => c.post_id !== postId);
        state.reactions = state.reactions.filter(r => r.post_id !== postId);
        delete state.openComments[postId];
        toast('Post deleted.', 'success');
        await Promise.all([loadPosts(), loadMentions(), loadComments(), loadReactions()]);
        renderAll();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to delete post.', 'error');
      }
    }
    /************************************************************
     * ADMIN: USER MANAGEMENT
     ************************************************************/
    function setToggle(btn, on) {
      btn.dataset.toggle = on ? 'true' : 'false';
      btn.classList.toggle('on', !!on);
    }
    function readToggle(btn) {
      return btn.dataset.toggle === 'true';
    }
    function bindToggle(btn) {
      btn.addEventListener('click', () => {
        setToggle(btn, !readToggle(btn));
      });
    }

    function syncUserColorInputs(source) {
      const colorInput = $('userColor');
      const textInput = $('userColorText');
      let val = source === 'text' ? textInput.value.trim() : colorInput.value;
      if (!val) val = '#1f6f78';
      if (source === 'text') {
        // accept hex like #abc or #aabbcc
        if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val)) colorInput.value = val;
      } else {
        textInput.value = val;
      }
      const preview = $('userColorPreview');
      const safe = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val) ? val : '#1f6f78';
      preview.style.background = safe + '22';
      preview.style.color = safe;
      const name = $('userDisplayName').value.trim() || 'U';
      preview.textContent = initials(name);
    }

    function openCreateUser() {
      $('userModalTitle').textContent = 'Create user';
      $('userModalSubtitle').textContent = 'Add a new user to the workspace.';
      $('userForm').reset();
      $('userId').value = '';
      $('userPassword').required = true;
      $('userPasswordLabel').textContent = 'Password';
      $('userPasswordHint').textContent = 'Minimum 4 characters.';
      $('userPassword').placeholder = 'Set a password';
      $('userRole').value = 'user';
      $('userTitle').value = '';
      $('userColor').value = '#1f6f78';
      $('userColorText').value = '#1f6f78';
      syncUserColorInputs('picker');
      setToggle($('userCanMentionToggle'), true);
      setToggle($('userMentionableToggle'), true);
      setToggle($('userActiveToggle'), true);
      $('userActiveWrap').style.display = 'none'; // new users are active
      $('userModal').classList.add('show');
    }

    function openEditUser(userId) {
      const u = profileById(userId);
      if (!u) return;
      $('userModalTitle').textContent = 'Edit user';
      $('userModalSubtitle').textContent = 'Update account details and permissions.';
      $('userId').value = u.id;
      $('userIdentifier').value = u.identifier;
      $('userDisplayName').value = u.display_name;
      $('userPassword').value = '';
      $('userPassword').required = false;
      $('userPasswordLabel').textContent = 'New password (optional)';
      $('userPasswordHint').textContent = 'Leave blank to keep the current password.';
      $('userPassword').placeholder = 'Leave blank to keep unchanged';
      $('userRole').value = u.role;
      $('userTitle').value = u.title || '';
      $('userColor').value = u.color || '#1f6f78';
      $('userColorText').value = u.color || '#1f6f78';
      syncUserColorInputs('picker');
      setToggle($('userCanMentionToggle'), !!u.can_mention);
      setToggle($('userMentionableToggle'), !!u.mentionable);
      setToggle($('userActiveToggle'), !!u.is_active);
      $('userActiveWrap').style.display = 'flex';
      $('userModal').classList.add('show');
    }

    function closeUserModal() {
      $('userModal').classList.remove('show');
    }

    async function saveUser(e) {
      e.preventDefault();
      if (!isAdmin()) { toast('Admin only.', 'error'); return; }

      const id = $('userId').value.trim();
      const identifier = $('userIdentifier').value.trim();
      const displayName = $('userDisplayName').value.trim();
      const password = $('userPassword').value;
      const role = $('userRole').value;
      const title = $('userTitle').value.trim();
      const color = ($('userColorText').value.trim() || $('userColor').value || '#1f6f78');
      const canMention = readToggle($('userCanMentionToggle'));
      const mentionable = readToggle($('userMentionableToggle'));
      const isActive = readToggle($('userActiveToggle'));

      if (!identifier) { toast('Username is required.', 'error'); return; }
      if (!displayName) { toast('Display name is required.', 'error'); return; }
      if (!id && password.length < 4) { toast('Password must be at least 4 characters.', 'error'); return; }
      if (id && password && password.length < 4) { toast('New password must be at least 4 characters.', 'error'); return; }

      const btn = $('saveUserBtn');
      setLoading(btn, true, 'Save user');
      try {
        if (!id) {
          const { error } = await db.rpc('create_user', {
            p_identifier: identifier,
            p_display_name: displayName,
            p_password: password,
            p_role: role,
            p_can_mention: canMention,
            p_mentionable: mentionable,
            p_color: color,
            p_title: title
          });
          if (error) throw error;
          toast('User created.', 'success');
        } else {
          const { error } = await db.rpc('admin_update_user', {
            p_id: id,
            p_identifier: identifier,
            p_display_name: displayName,
            p_password: password.length ? password : null,
            p_role: role,
            p_can_mention: canMention,
            p_mentionable: mentionable,
            p_is_active: isActive,
            p_color: color,
            p_title: title
          });
          if (error) throw error;
          // if editing self, refresh session
          if (id === myId()) {
            const { data } = await db.from('profiles')
              .select('id, identifier, display_name, role, title, color, avatar, can_mention, mentionable, is_active, created_at')
              .eq('id', id).maybeSingle();
            if (data) { state.currentUser = data; saveSession(data); }
          }
          toast('User updated.', 'success');
        }
        closeUserModal();
        await loadProfiles();
        renderAll();
      } catch (err) {
        console.error(err);
        const msg = (err.message || '').includes('duplicate') ? 'That identifier is already in use.' : (err.message || 'Failed to save user.');
        toast(msg, 'error');
      } finally {
        setLoading(btn, false, 'Save user');
      }
    }

    async function toggleUserFlag(userId, field) {
      if (!isAdmin()) { toast('Admin only.', 'error'); return; }
      const u = profileById(userId);
      if (!u) return;
      // prevent admin from removing their own admin access accidentally? allow but be careful
      if (userId === myId() && field === 'can_mention') {
        // allow
      }
      try {
        const { error } = await db.from('profiles').update({ [field]: !u[field] }).eq('id', userId);
        if (error) throw error;
        await loadProfiles();
        // refresh self
        if (userId === myId()) {
          const me = profileById(myId());
          if (me) { state.currentUser = me; saveSession(me); }
        }
        renderAll();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to update user.', 'error');
      }
    }

    async function confirmDeleteUser(userId) {
      if (!isAdmin()) return;
      const u = profileById(userId);
      if (!u) return;
      if (u.id === myId()) { toast('You cannot delete your own account.', 'error'); return; }
      const ok = await uiConfirm({
        title: getLang()==='ar' ? 'Ã˜Â­Ã˜Â°Ã™Â Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦' : 'Delete user',
        message: getLang()==='ar'
          ? `Ã™â€¡Ã™â€ž Ã˜ÂªÃ˜Â±Ã™Å Ã˜Â¯ Ã˜Â­Ã˜Â°Ã™Â Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ "${u.display_name}" (@${u.identifier})Ã˜Å¸ Ã˜Â³Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â­Ã˜Â°Ã™Â Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜ÂªÃ™â€¡ Ã˜Â£Ã™Å Ã˜Â¶Ã™â€¹Ã˜Â§.`
          : `Delete user "${u.display_name}" (@${u.identifier})? Their posts will also be removed.`,
        okText: getLang()==='ar' ? 'Ã˜Â­Ã˜Â°Ã™Â Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦' : 'Delete user',
        danger: true
      });
      if (!ok) return;
      try {
        const { error } = await db.rpc('delete_user', { p_id: userId });
        if (error) throw error;
        toast('User deleted.', 'success');
        await loadProfiles();
        await loadPosts();
        await loadMentions();
        renderAll();
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to delete user.', 'error');
      }
    }

    /************************************************************
     * PROFILE CUSTOMIZATION
     ************************************************************/
    function renderAvatarPicker() {
      const wrap = $('avatarPicker');
      if (!wrap) return;
      const current = (state.currentUser && state.currentUser.avatar) || 'male-1';
      const color = ($('myColorText') && $('myColorText').value) || (state.currentUser && state.currentUser.color) || '#1f6f78';
      const male = AVATARS.filter(a => a.id.startsWith('male'));
      const female = AVATARS.filter(a => a.id.startsWith('female'));
      const group = (label, items) => `
        <div style="width:100%;">
          <div style="font-size:12px; font-weight:700; color:var(--muted); margin:4px 0 8px;">${label}</div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            ${items.map(a => `
              <button type="button" class="avatar-pick ${current === a.id ? 'selected' : ''}" data-avatar="${a.id}" title="${a.label}" style="width:56px; height:56px; border-radius:16px; border:2px solid ${current === a.id ? 'var(--primary)' : 'var(--line)'}; background:var(--surface); padding:4px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                ${a.svg(color)}
              </button>`).join('')}
          </div>
        </div>`;
      wrap.innerHTML = group(getLang() === 'ar' ? 'Ã˜Â°Ã™Æ’Ã™Ë†Ã˜Â±' : 'Male', male) + group(getLang() === 'ar' ? 'Ã˜Â¥Ã™â€ Ã˜Â§Ã˜Â«' : 'Female', female);
      qsa('.avatar-pick', wrap).forEach(btn => {
        btn.addEventListener('click', () => {
          state.selectedAvatar = btn.getAttribute('data-avatar');
          if (state.currentUser) state.currentUser.avatar = state.selectedAvatar;
          renderAvatarPicker();
          const c = ($('myColorText') && $('myColorText').value) || '#1f6f78';
          $('sidebarAvatar').innerHTML = avatarSvg(state.selectedAvatar, c);
        });
      });
    }

    async function saveProfile() {
      const me = myId();
      if (!me) return;
      const displayName = $('myDisplayName').value.trim();
      const title = $('myTitle').value.trim();
      const color = $('myColorText').value.trim() || $('myColor').value || '#1f6f78';
      const avatar = state.selectedAvatar || (state.currentUser && state.currentUser.avatar) || 'male-1';
      if (!displayName) { toast('Display name is required.', 'error'); return; }
      try {
        const { error } = await db.from('profiles').update({ display_name: displayName, title, color, avatar }).eq('id', me);
        if (error) throw error;
        const { data } = await db.from('profiles').select('id, identifier, display_name, role, title, color, avatar, can_mention, mentionable, is_active, created_at').eq('id', me).maybeSingle();
        if (data) { state.currentUser = data; saveSession(data); }
        state.selectedAvatar = avatar;
        applyUserToShell();
        renderAll();
        toast('Profile saved.', 'success');
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to save profile.', 'error');
      }
    }

    /************************************************************
     * PASSWORD CHANGE (SELF)
     ************************************************************/
    async function changeMyPassword() {
      const oldPw = $('myOldPassword').value;
      const newPw = $('myNewPassword').value;
      if (!oldPw || !newPw) { toast('Fill in both password fields.', 'error'); return; }
      if (newPw.length < 4) { toast('New password must be at least 4 characters.', 'error'); return; }
      const btn = $('changePasswordBtn');
      setLoading(btn, true, 'Update password');
      try {
        const { data, error } = await db.rpc('change_own_password', {
          p_id: myId(),
          p_old_password: oldPw,
          p_new_password: newPw
        });
        if (error) throw error;
        if (!data) { toast('Current password is incorrect.', 'error'); return; }
        $('myOldPassword').value = '';
        $('myNewPassword').value = '';
        toast('Password updated.', 'success');
      } catch (err) {
        console.error(err);
        toast(err.message || 'Failed to update password.', 'error');
      } finally {
        setLoading(btn, false, 'Update password');
      }
    }
    /************************************************************
     * SETTINGS (theme / language / sidebar)
     ************************************************************/
    const I18N = {
      en: {
        feed: 'Feed', myspace: 'My space', messages: 'Messages', chat: 'Chat', admin: 'Admin panel',
        feedSub: 'Everything shared across your team, in one place.',
        myspaceSub: 'Your posts, mentions, and account settings.',
        messagesSub: 'Direct messages and public messages for the team.',
        chatSub: 'Private direct chats and groups.',
        adminSub: 'Manage users and mention permissions.',
        newPost: 'New post', notifications: 'Notifications', markAllRead: 'Mark all read',
        workspace: 'Workspace', administration: 'Administration', signOut: 'Sign out',
        myProfile: 'My profile', myProfileSub: 'Customize your profile, avatar, and password.',
        saveProfile: 'Save profile', changePassword: 'Change password', updatePassword: 'Update password',
        loginSub: 'Sign in to your shared workspace', username: 'Username', password: 'Password', signIn: 'Sign in',
        all:'All', notes:'Notes', events:'Events', messagesFilterAll:'All public messages',
        inbox:'Inbox (for me)', sentByMe:'Sent by me',
        myPosts:'My posts', mentionsOfMe:'Mentions of me', directToMe:'Direct to me',
        displayName:'Display name', roleTitle:'Role / title', profileColor:'Profile color', chooseAvatar:'Choose avatar',
        currentPassword:'Current password', newPassword:'New password',
        allPosts:'All posts', visibleToYou:'Visible to you', sharedKnowledge:'Shared knowledge', datesHappenings:'Dates & happenings', forEveryoneDirect:'For everyone & direct',
        searchPosts:'Search posts...', writeMessage:'Write a message...', publishPost:'Publish post', cancel:'Cancel',
        createNewPost:'Create a new post', postSub:'Share a note, event, or message with your team.',
        title:'Title', type:'Type', visibility:'Visibility', content:'Content', eventDate:'Event date', sendTo:'Send to', mentionUsers:'Mention users',
        public:'Public (everyone)', direct:'Direct (specific user)', note:'Note', event:'Event', message:'Message',
        conversations:'Conversations', newDirectChat:'New direct chat', newGroup:'New group',
        selectConversation:'Select a conversation', selectConversationSub:'Direct messages and groups you belong to appear here.',
        needGroup:'Need a group? Contact your super admin to create one.',
        adminUsers:'User management', adminUsersSub:'Create users, manage roles, and control mention permissions.',
        createUser:'New user', totalUsers:'Total users', activeUsers:'Active users', mentionable:'Mentionable',
        myPostsSub:'Notes, events and messages you created.', noPosts:'No posts to show', beFirst:'Be the first to share a note, event, or message.',
        send:'Send'
      },
      ar: {
        feed: 'Ã˜Â§Ã™â€žÃ˜Â®Ã™â€žÃ˜Â§Ã˜ÂµÃ˜Â©', myspace: 'Ã™â€¦Ã˜Â³Ã˜Â§Ã˜Â­Ã˜ÂªÃ™Å ', messages: 'Ã˜Â§Ã™â€žÃ˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž', chat: 'Ã˜Â§Ã™â€žÃ˜Â¯Ã˜Â±Ã˜Â¯Ã˜Â´Ã˜Â©', admin: 'Ã™â€žÃ™Ë†Ã˜Â­Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â¯Ã˜Â§Ã˜Â±Ã˜Â©',
        feedSub: 'Ã™Æ’Ã™â€ž Ã™â€¦Ã˜Â§ Ã™Å Ã˜Â´Ã˜Â§Ã˜Â±Ã™Æ’Ã™â€¡ Ã˜Â§Ã™â€žÃ™ÂÃ˜Â±Ã™Å Ã™â€š Ã™ÂÃ™Å  Ã™â€¦Ã™Æ’Ã˜Â§Ã™â€  Ã™Ë†Ã˜Â§Ã˜Â­Ã˜Â¯.',
        myspaceSub: 'Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜ÂªÃ™Æ’ Ã™Ë†Ã˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â§Ã˜ÂªÃ™Æ’ Ã™Ë†Ã˜Â¥Ã˜Â¹Ã˜Â¯Ã˜Â§Ã˜Â¯Ã˜Â§Ã˜Âª Ã˜Â­Ã˜Â³Ã˜Â§Ã˜Â¨Ã™Æ’.',
        messagesSub: 'Ã˜Â§Ã™â€žÃ˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â±Ã˜Â© Ã™Ë†Ã˜Â§Ã™â€žÃ˜Â¹Ã˜Â§Ã™â€¦Ã˜Â© Ã™â€žÃ™â€žÃ™ÂÃ˜Â±Ã™Å Ã™â€š.',
        chatSub: 'Ã˜Â§Ã™â€žÃ˜Â¯Ã˜Â±Ã˜Â¯Ã˜Â´Ã˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ˜Â®Ã˜Â§Ã˜ÂµÃ˜Â© Ã™Ë†Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¬Ã™â€¦Ã™Ë†Ã˜Â¹Ã˜Â§Ã˜Âª.',
        adminSub: 'Ã˜Â¥Ã˜Â¯Ã˜Â§Ã˜Â±Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Å Ã™â€  Ã™Ë†Ã˜ÂµÃ™â€žÃ˜Â§Ã˜Â­Ã™Å Ã˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â©.',
        newPost: 'Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â± Ã˜Â¬Ã˜Â¯Ã™Å Ã˜Â¯', notifications: 'Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â´Ã˜Â¹Ã˜Â§Ã˜Â±Ã˜Â§Ã˜Âª', markAllRead: 'Ã˜ÂªÃ˜Â­Ã˜Â¯Ã™Å Ã˜Â¯ Ã˜Â§Ã™â€žÃ™Æ’Ã™â€ž Ã™Æ’Ã™â€¦Ã™â€šÃ˜Â±Ã™Ë†Ã˜Â¡',
        workspace: 'Ã™â€¦Ã˜Â³Ã˜Â§Ã˜Â­Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™â€ž', administration: 'Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â¯Ã˜Â§Ã˜Â±Ã˜Â©', signOut: 'Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â®Ã˜Â±Ã™Ë†Ã˜Â¬',
        myProfile: 'Ã™â€¦Ã™â€žÃ™ÂÃ™Å  Ã˜Â§Ã™â€žÃ˜Â´Ã˜Â®Ã˜ÂµÃ™Å ', myProfileSub: 'Ã˜Â®Ã˜ÂµÃ™â€˜Ã˜Âµ Ã™â€¦Ã™â€žÃ™ÂÃ™Æ’ Ã™Ë†Ã˜ÂµÃ™Ë†Ã˜Â±Ã˜ÂªÃ™Æ’ Ã™Ë†Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±.',
        saveProfile: 'Ã˜Â­Ã™ÂÃ˜Â¸ Ã˜Â§Ã™â€žÃ™â€¦Ã™â€žÃ™Â', changePassword: 'Ã˜ÂªÃ˜ÂºÃ™Å Ã™Å Ã˜Â± Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±', updatePassword: 'Ã˜ÂªÃ˜Â­Ã˜Â¯Ã™Å Ã˜Â« Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±',
        loginSub: 'Ã˜Â³Ã˜Â¬Ã™â€˜Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¯Ã˜Â®Ã™Ë†Ã™â€ž Ã˜Â¥Ã™â€žÃ™â€° Ã™â€¦Ã˜Â³Ã˜Â§Ã˜Â­Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™â€ž Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â´Ã˜ÂªÃ˜Â±Ã™Æ’Ã˜Â©', username: 'Ã˜Â§Ã˜Â³Ã™â€¦ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦', password: 'Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±', signIn: 'Ã˜ÂªÃ˜Â³Ã˜Â¬Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¯Ã˜Â®Ã™Ë†Ã™â€ž',
        all:'Ã˜Â§Ã™â€žÃ™Æ’Ã™â€ž', notes:'Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â§Ã˜Âª', events:'Ã˜Â£Ã˜Â­Ã˜Â¯Ã˜Â§Ã˜Â«', messagesFilterAll:'Ã™Æ’Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¹Ã˜Â§Ã™â€¦Ã˜Â©',
        inbox:'Ã˜Â§Ã™â€žÃ™Ë†Ã˜Â§Ã˜Â±Ã˜Â¯ (Ã™â€žÃ™Å )', sentByMe:'Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã˜Â³Ã™â€žÃ˜Â© Ã™â€¦Ã™â€ Ã™Å ',
        myPosts:'Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜ÂªÃ™Å ', mentionsOfMe:'Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â§Ã˜Âª Ã™â€žÃ™Å ', directToMe:'Ã™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â± Ã™â€žÃ™Å ',
        displayName:'Ã˜Â§Ã™â€žÃ˜Â§Ã˜Â³Ã™â€¦ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¹Ã˜Â±Ã™Ë†Ã˜Â¶', roleTitle:'Ã˜Â§Ã™â€žÃ˜Â¯Ã™Ë†Ã˜Â± / Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã™â€¦Ã™â€°', profileColor:'Ã™â€žÃ™Ë†Ã™â€  Ã˜Â§Ã™â€žÃ™â€¦Ã™â€žÃ™Â', chooseAvatar:'Ã˜Â§Ã˜Â®Ã˜ÂªÃ˜Â± Ã˜Â§Ã™â€žÃ˜ÂµÃ™Ë†Ã˜Â±Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â±Ã™â€¦Ã˜Â²Ã™Å Ã˜Â©',
        currentPassword:'Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â± Ã˜Â§Ã™â€žÃ˜Â­Ã˜Â§Ã™â€žÃ™Å Ã˜Â©', newPassword:'Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â± Ã˜Â§Ã™â€žÃ˜Â¬Ã˜Â¯Ã™Å Ã˜Â¯Ã˜Â©',
        allPosts:'Ã™Æ’Ã™â€ž Ã˜Â§Ã™â€žÃ™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜Âª', visibleToYou:'Ã™â€¦Ã˜Â±Ã˜Â¦Ã™Å Ã˜Â© Ã™â€žÃ™Æ’', sharedKnowledge:'Ã™â€¦Ã˜Â¹Ã˜Â±Ã™ÂÃ˜Â© Ã™â€¦Ã˜Â´Ã˜ÂªÃ˜Â±Ã™Æ’Ã˜Â©', datesHappenings:'Ã˜ÂªÃ™Ë†Ã˜Â§Ã˜Â±Ã™Å Ã˜Â® Ã™Ë†Ã˜Â£Ã˜Â­Ã˜Â¯Ã˜Â§Ã˜Â«', forEveryoneDirect:'Ã™â€žÃ™â€žÃ˜Â¬Ã™â€¦Ã™Å Ã˜Â¹ Ã™Ë†Ã™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â±',
        searchPosts:'Ã˜Â§Ã˜Â¨Ã˜Â­Ã˜Â« Ã™ÂÃ™Å  Ã˜Â§Ã™â€žÃ™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜Âª...', writeMessage:'Ã˜Â§Ã™Æ’Ã˜ÂªÃ˜Â¨ Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€žÃ˜Â©...', publishPost:'Ã™â€ Ã˜Â´Ã˜Â± Ã˜Â§Ã™â€žÃ™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±', cancel:'Ã˜Â¥Ã™â€žÃ˜ÂºÃ˜Â§Ã˜Â¡',
        createNewPost:'Ã˜Â¥Ã™â€ Ã˜Â´Ã˜Â§Ã˜Â¡ Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â± Ã˜Â¬Ã˜Â¯Ã™Å Ã˜Â¯', postSub:'Ã˜Â´Ã˜Â§Ã˜Â±Ã™Æ’ Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â© Ã˜Â£Ã™Ë† Ã˜Â­Ã˜Â¯Ã˜Â«Ã™â€¹Ã˜Â§ Ã˜Â£Ã™Ë† Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€žÃ˜Â© Ã™â€¦Ã˜Â¹ Ã™ÂÃ˜Â±Ã™Å Ã™â€šÃ™Æ’.',
        title:'Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€ Ã™Ë†Ã˜Â§Ã™â€ ', type:'Ã˜Â§Ã™â€žÃ™â€ Ã™Ë†Ã˜Â¹', visibility:'Ã˜Â§Ã™â€žÃ˜Â¸Ã™â€¡Ã™Ë†Ã˜Â±', content:'Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â­Ã˜ÂªÃ™Ë†Ã™â€°', eventDate:'Ã˜ÂªÃ˜Â§Ã˜Â±Ã™Å Ã˜Â® Ã˜Â§Ã™â€žÃ˜Â­Ã˜Â¯Ã˜Â«', sendTo:'Ã˜Â¥Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€ž Ã˜Â¥Ã™â€žÃ™â€°', mentionUsers:'Ã˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â© Ã™â€žÃ™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Å Ã™â€ ',
        public:'Ã˜Â¹Ã˜Â§Ã™â€¦ (Ã™â€žÃ™â€žÃ˜Â¬Ã™â€¦Ã™Å Ã˜Â¹)', direct:'Ã™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â± (Ã™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ Ã™â€¦Ã˜Â­Ã˜Â¯Ã˜Â¯)', note:'Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â©', event:'Ã˜Â­Ã˜Â¯Ã˜Â«', message:'Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€žÃ˜Â©',
        conversations:'Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â­Ã˜Â§Ã˜Â¯Ã˜Â«Ã˜Â§Ã˜Âª', newDirectChat:'Ã™â€¦Ã˜Â­Ã˜Â§Ã˜Â¯Ã˜Â«Ã˜Â© Ã™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â±Ã˜Â©', newGroup:'Ã™â€¦Ã˜Â¬Ã™â€¦Ã™Ë†Ã˜Â¹Ã˜Â© Ã˜Â¬Ã˜Â¯Ã™Å Ã˜Â¯Ã˜Â©',
        selectConversation:'Ã˜Â§Ã˜Â®Ã˜ÂªÃ˜Â± Ã™â€¦Ã˜Â­Ã˜Â§Ã˜Â¯Ã˜Â«Ã˜Â©', selectConversationSub:'Ã˜ÂªÃ˜Â¸Ã™â€¡Ã˜Â± Ã™â€¡Ã™â€ Ã˜Â§ Ã˜Â§Ã™â€žÃ˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â±Ã˜Â© Ã™Ë†Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¬Ã™â€¦Ã™Ë†Ã˜Â¹Ã˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ˜ÂªÃ™Å  Ã˜ÂªÃ™â€ Ã˜ÂªÃ™â€¦Ã™Å  Ã˜Â¥Ã™â€žÃ™Å Ã™â€¡Ã˜Â§.',
        needGroup:'Ã˜ÂªÃ˜Â­Ã˜ÂªÃ˜Â§Ã˜Â¬ Ã™â€¦Ã˜Â¬Ã™â€¦Ã™Ë†Ã˜Â¹Ã˜Â©Ã˜Å¸ Ã˜ÂªÃ™Ë†Ã˜Â§Ã˜ÂµÃ™â€ž Ã™â€¦Ã˜Â¹ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â´Ã˜Â±Ã™Â Ã˜Â§Ã™â€žÃ˜Â£Ã˜Â¹Ã™â€žÃ™â€° Ã™â€žÃ˜Â¥Ã™â€ Ã˜Â´Ã˜Â§Ã˜Â¦Ã™â€¡Ã˜Â§.',
        adminUsers:'Ã˜Â¥Ã˜Â¯Ã˜Â§Ã˜Â±Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Å Ã™â€ ', adminUsersSub:'Ã˜Â¥Ã™â€ Ã˜Â´Ã˜Â§Ã˜Â¡ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Å Ã™â€  Ã™Ë†Ã˜Â¥Ã˜Â¯Ã˜Â§Ã˜Â±Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â£Ã˜Â¯Ã™Ë†Ã˜Â§Ã˜Â± Ã™Ë†Ã˜ÂµÃ™â€žÃ˜Â§Ã˜Â­Ã™Å Ã˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â©.',
        createUser:'Ã™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦ Ã˜Â¬Ã˜Â¯Ã™Å Ã˜Â¯', totalUsers:'Ã˜Â¥Ã˜Â¬Ã™â€¦Ã˜Â§Ã™â€žÃ™Å  Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Å Ã™â€ ', activeUsers:'Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Ë†Ã™â€  Ã˜Â§Ã™â€žÃ™â€ Ã˜Â´Ã˜Â·Ã™Ë†Ã™â€ ', mentionable:'Ã™â€šÃ˜Â§Ã˜Â¨Ã™â€ž Ã™â€žÃ™â€žÃ˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â©',
        myPostsSub:'Ã˜Â§Ã™â€žÃ™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â§Ã˜Âª Ã™Ë†Ã˜Â§Ã™â€žÃ˜Â£Ã˜Â­Ã˜Â¯Ã˜Â§Ã˜Â« Ã™Ë†Ã˜Â§Ã™â€žÃ˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž Ã˜Â§Ã™â€žÃ˜ÂªÃ™Å  Ã˜Â£Ã™â€ Ã˜Â´Ã˜Â£Ã˜ÂªÃ™â€¡Ã˜Â§.', noPosts:'Ã™â€žÃ˜Â§ Ã˜ÂªÃ™Ë†Ã˜Â¬Ã˜Â¯ Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜Âª', beFirst:'Ã™Æ’Ã™â€  Ã˜Â£Ã™Ë†Ã™â€ž Ã™â€¦Ã™â€  Ã™Å Ã˜Â´Ã˜Â§Ã˜Â±Ã™Æ’ Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â© Ã˜Â£Ã™Ë† Ã˜Â­Ã˜Â¯Ã˜Â«Ã™â€¹Ã˜Â§ Ã˜Â£Ã™Ë† Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€žÃ˜Â©.',
        send:'Ã˜Â¥Ã˜Â±Ã˜Â³Ã˜Â§Ã™â€ž'
      }
    };

    function getLang() { return localStorage.getItem('sayl_lang') || 'en'; }
    function setLang(lang) {
      localStorage.setItem('sayl_lang', lang);
      applyLang(lang);
    }
    function t(key) {
      const lang = getLang();
      return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    }
    function applyLang(lang) {
      document.documentElement.lang = lang === 'ar' ? 'ar' : 'en';
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      const b = $('langToggleBtn');
      if (b) b.textContent = lang === 'ar' ? 'AR' : 'EN';

      // data-i18n elements
      qsa('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (key && t(key)) el.textContent = t(key);
      });

      const map = [
        ['newPostBtnLabel', 'newPost'],
        ['notifPanelTitle', 'notifications'],
        ['myProfileTitle', 'myProfile'],
        ['myProfileSub', 'myProfileSub'],
        ['saveProfileBtn', 'saveProfile'],
        ['changePwTitle', 'changePassword'],
        ['changePasswordBtn', 'updatePassword'],
      ];
      map.forEach(([id, key]) => { const el = $(id); if (el) el.textContent = t(key); });
      const mark = $('notifMarkReadBtn'); if (mark) mark.textContent = t('markAllRead');

      // nav labels
      const navMap = { feed: 'feed', myspace: 'myspace', messages: 'messages', chat: 'chat', admin: 'admin' };
      qsa('.nav-item[data-page]').forEach(btn => {
        const key = navMap[btn.dataset.page];
        const span = btn.querySelector('span:not(.nav-icon):not(.nav-count)');
        if (span && key) span.textContent = t(key);
      });
      const labels = qsa('.nav-label');
      if (labels[0]) labels[0].textContent = t('workspace');
      if (labels[1]) labels[1].textContent = t('administration');

      // page meta
      PAGE_META.feed.title = t('feed'); PAGE_META.feed.subtitle = t('feedSub');
      PAGE_META.myspace.title = t('myspace'); PAGE_META.myspace.subtitle = t('myspaceSub');
      PAGE_META.messages.title = t('messages'); PAGE_META.messages.subtitle = t('messagesSub');
      PAGE_META.chat.title = t('chat'); PAGE_META.chat.subtitle = t('chatSub');
      PAGE_META.admin.title = t('admin'); PAGE_META.admin.subtitle = t('adminSub');
      if (state.page && PAGE_META[state.page]) {
        $('pageTitle').textContent = PAGE_META[state.page].title;
        $('pageSubtitle').textContent = PAGE_META[state.page].subtitle;
      }

      // extra UI labels
      const setText = (id, val) => { const el=$(id); if(el) el.textContent = val; };
      setText('chatTitle', state.activeConversationId ? $('chatTitle').textContent : t('selectConversation'));
      if (!state.activeConversationId) setText('chatSubtitle', t('selectConversationSub'));
      setText('newDirectChatBtn', t('newDirectChat'));
      setText('newGroupBtn', t('newGroup'));
      setText('chatSendBtn', t('send'));
      const groupNote = $('chatGroupNote'); if (groupNote) groupNote.textContent = t('needGroup');
      // filter pills
      qsa('#feedFilters .filter-pill').forEach(btn => {
        const f = btn.dataset.filter;
        if (f==='all') btn.textContent = t('all');
        if (f==='note') btn.textContent = t('notes');
        if (f==='event') btn.textContent = t('events');
        if (f==='message') btn.textContent = t('messages');
      });
      qsa('[data-msgfilter]').forEach(btn => {
        const f = btn.dataset.msgfilter;
        if (f==='inbox') btn.textContent = t('inbox');
        if (f==='sent') btn.textContent = t('sentByMe');
        if (f==='allmessages') btn.textContent = t('messagesFilterAll');
      });

      // stat labels
      const statLabels = qsa('.stat-label');
      statLabels.forEach(el => {
        const txt = el.textContent.trim().toLowerCase();
        if (txt==='all posts' || txt==='Ã™Æ’Ã™â€ž Ã˜Â§Ã™â€žÃ™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜Âª') el.textContent = t('allPosts');
        if (txt==='notes' || txt==='Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â§Ã˜Âª') el.textContent = t('notes');
        if (txt==='events' || txt==='Ã˜Â£Ã˜Â­Ã˜Â¯Ã˜Â§Ã˜Â«') el.textContent = t('events');
        if (txt==='messages' || txt==='Ã˜Â§Ã™â€žÃ˜Â±Ã˜Â³Ã˜Â§Ã˜Â¦Ã™â€ž') el.textContent = t('messages');
        if (txt==='my posts' || txt==='Ã™â€¦Ã™â€ Ã˜Â´Ã™Ë†Ã˜Â±Ã˜Â§Ã˜ÂªÃ™Å ') el.textContent = t('myPosts');
        if (txt==='mentions of me' || txt==='Ã˜Â§Ã™â€žÃ˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â§Ã˜Âª Ã™â€žÃ™Å ') el.textContent = t('mentionsOfMe');
        if (txt==='direct to me' || txt==='Ã™â€¦Ã˜Â¨Ã˜Â§Ã˜Â´Ã˜Â± Ã™â€žÃ™Å ') el.textContent = t('directToMe');
        if (txt==='total users' || txt==='Ã˜Â¥Ã˜Â¬Ã™â€¦Ã˜Â§Ã™â€žÃ™Å  Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Å Ã™â€ ') el.textContent = t('totalUsers');
        if (txt==='active users' || txt==='Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦Ã™Ë†Ã™â€  Ã˜Â§Ã™â€žÃ™â€ Ã˜Â´Ã˜Â·Ã™Ë†Ã™â€ ') el.textContent = t('activeUsers');
        if (txt==='mentionable' || txt==='Ã™â€šÃ˜Â§Ã˜Â¨Ã™â€ž Ã™â€žÃ™â€žÃ˜Â¥Ã˜Â´Ã˜Â§Ã˜Â±Ã˜Â©') el.textContent = t('mentionable');
      });

      // admin panel headings
      const adminHeadings = qsa('#page-admin .panel-header h3');
      if (adminHeadings[0]) adminHeadings[0].textContent = t('adminUsers');
      const adminSubs = qsa('#page-admin .panel-header p');
      if (adminSubs[0]) adminSubs[0].textContent = t('adminUsersSub');
      const createBtn = $('openCreateUserBtn'); if (createBtn) { const span=createBtn.querySelector('span'); if(span) span.textContent = t('createUser'); }

      // placeholders
      if ($('chatMessageInput')) $('chatMessageInput').placeholder = t('writeMessage');
      if ($('feedSearch')) $('feedSearch').placeholder = t('searchPosts');
      if ($('loginIdentifier')) $('loginIdentifier').placeholder = lang === 'ar' ? 'Ã˜Â£Ã˜Â¯Ã˜Â®Ã™â€ž Ã˜Â§Ã˜Â³Ã™â€¦ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â³Ã˜ÂªÃ˜Â®Ã˜Â¯Ã™â€¦' : 'Enter your username';
      if ($('loginPassword')) $('loginPassword').placeholder = lang === 'ar' ? 'Ã˜Â£Ã˜Â¯Ã˜Â®Ã™â€ž Ã™Æ’Ã™â€žÃ™â€¦Ã˜Â© Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™Ë†Ã˜Â±' : 'Enter your password';

      // compose modal labels/buttons
      setText('composeModalTitle', t('createNewPost'));
      const composeSub = document.querySelector('#composeModal .modal-header p'); if (composeSub) composeSub.textContent = t('postSub');
      setText('submitPostBtn', t('publishPost'));
      setText('cancelComposeBtn', t('cancel'));

      // my space small headings
      const myPostsHeading = document.querySelector('#page-myspace h3[style*="font-size:18px"]');
      if (myPostsHeading) myPostsHeading.textContent = t('myPosts');
      const myPostsSub = document.querySelector('#page-myspace h3[style*="font-size:18px"] + p');
      if (myPostsSub) myPostsSub.textContent = t('myPostsSub');

      // re-render avatar picker labels
      if ($('avatarPicker')) renderAvatarPicker();
    }

    function getTheme() { return localStorage.getItem('sayl_theme') || 'light'; }
    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('sayl_theme', theme);
      const icon = $('themeIcon');
      if (icon) icon.innerHTML = theme === 'dark'
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8" stroke-linecap="round"/>'
        : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/>';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme === 'dark' ? '#141a1b' : '#1f6f78');
    }
    function toggleTheme() { applyTheme(getTheme() === 'dark' ? 'light' : 'dark'); }

    function applySidebarCollapsed(collapsed) {
      const sb = $('sidebar');
      if (!sb) return;
      sb.classList.toggle('collapsed', collapsed);
      localStorage.setItem('sayl_sidebar_collapsed', collapsed ? '1' : '0');
      const btn = $('sidebarCollapseBtn');
      if (btn) btn.innerHTML = collapsed
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 18 6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    function toggleSidebarCollapsed() {
      const collapsed = !$('sidebar').classList.contains('collapsed');
      applySidebarCollapsed(collapsed);
    }

    /************************************************************
     * EVENT WIRING
     ************************************************************/
    function bindEvents() {
      $('loginForm').addEventListener('submit', handleLogin);
      $('logoutBtn').addEventListener('click', confirmLogout);
      const ml = $('mobileLogoutBtn'); if (ml) ml.addEventListener('click', confirmLogout);

      // nav
      qsa('.nav-item[data-page]').forEach(btn => {
        btn.addEventListener('click', () => showPage(btn.dataset.page));
      });
      qsa('.bottom-nav-item[data-page]').forEach(btn => {
        btn.addEventListener('click', () => showPage(btn.dataset.page));
      });
      $('mobileMenuBtn').addEventListener('click', openSidebar);
      $('sidebarOverlay').addEventListener('click', closeSidebar);

      // compose
      $('openComposeBtn').addEventListener('click', openCompose);
      $('closeComposeBtn').addEventListener('click', closeCompose);
      $('cancelComposeBtn').addEventListener('click', closeCompose);
      $('composeForm').addEventListener('submit', submitPost);
      $('postType').addEventListener('change', syncComposeFields);
      $('postVisibility').addEventListener('change', syncComposeFields);

      // feed filters
      qsa('#feedFilters .filter-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          qsa('#feedFilters .filter-pill').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          state.feedFilter = btn.dataset.filter;
          renderFeed();
        });
      });
      $('feedSearch').addEventListener('input', (e) => {
        state.feedSearch = e.target.value;
        renderFeed();
      });

      // message filters
      qsa('[data-msgfilter]').forEach(btn => {
        btn.addEventListener('click', () => {
          qsa('[data-msgfilter]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          state.messageFilter = btn.dataset.msgfilter;
          renderMessages();
        });
      });

      // admin
      $('openCreateUserBtn').addEventListener('click', openCreateUser);
      $('closeUserModalBtn').addEventListener('click', closeUserModal);
      $('cancelUserModalBtn').addEventListener('click', closeUserModal);
      $('userForm').addEventListener('submit', saveUser);
      $('userColor').addEventListener('input', () => syncUserColorInputs('picker'));
      $('userColorText').addEventListener('input', () => syncUserColorInputs('text'));
      $('userDisplayName').addEventListener('input', () => syncUserColorInputs('picker'));

      // toggles
      bindToggle($('userCanMentionToggle'));
      bindToggle($('userMentionableToggle'));
      bindToggle($('userActiveToggle'));

      // password
      $('changePasswordBtn').addEventListener('click', changeMyPassword);

      // chat
      $('newDirectChatBtn').addEventListener('click', openDirectChatModal);
      $('newGroupBtn').addEventListener('click', openGroupModal);
      $('closeChatModalBtn').addEventListener('click', closeChatModal);
      $('cancelChatModalBtn').addEventListener('click', closeChatModal);
      $('chatModalForm').addEventListener('submit', submitChatModal);
      $('chatSendBtn').addEventListener('click', sendChatMessage);
      $('chatMessageInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); sendChatMessage(); }
      });

      // notifications
      $('notifBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleNotifPanel(); });
      $('notifMarkReadBtn').addEventListener('click', (e) => { e.stopPropagation(); markNotifsRead(); });
      document.addEventListener('click', (e) => {
        const panel = $('notifPanel');
        const btn = $('notifBtn');
        if (!panel || !btn) return;
        if (panel.style.display === 'block' && !panel.contains(e.target) && !btn.contains(e.target)) {
          panel.style.display = 'none';
        }
      });

      // settings
      $('themeToggleBtn').addEventListener('click', toggleTheme);
      $('langToggleBtn').addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));
      $('sidebarCollapseBtn').addEventListener('click', toggleSidebarCollapsed);
      $('saveProfileBtn').addEventListener('click', saveProfile);
      $('myColor').addEventListener('input', () => { $('myColorText').value = $('myColor').value; renderAvatarPicker(); });
      $('myColorText').addEventListener('input', () => { const v = $('myColorText').value.trim(); if(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v)) $('myColor').value = v; renderAvatarPicker(); });

      // close modals on overlay click
      $('composeModal').addEventListener('click', (e) => { if (e.target === $('composeModal')) closeCompose(); });
      $('userModal').addEventListener('click', (e) => { if (e.target === $('userModal')) closeUserModal(); });
      $('chatModal').addEventListener('click', (e) => { if (e.target === $('chatModal')) closeChatModal(); });

      // Escape closes modals
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { closeCompose(); closeUserModal(); closeChatModal(); closeSidebar(); }
      });
    }

    /************************************************************
     * PWA MANIFEST (inline)
     ************************************************************/
    function setupManifest() {
      // Manifest works reliably when served over http(s). Skip on file:// to avoid console warnings.
      if (!location.protocol.startsWith('http')) return;
      const manifest = {
        name: "SAYL",
        short_name: "SAYL",
        description: "SAYL - Souk Ahras Young Leaders platform to organize the work between the leaders of Souk Ahras. Developed by @aracstech.",
        start_url: "./index.html",
        scope: "./",
        display: "standalone",
        background_color: "#f6f8f7",
        theme_color: "#1f6f78",
        icons: [
          { src: "assets/images/favicon.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "assets/images/favicon.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }
        ]
      };
      const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('link');
      link.rel = 'manifest';
      link.href = url;
      document.head.appendChild(link);
    }

    function setupServiceWorker() {
      if (!('serviceWorker' in navigator)) return;
      // Only works when served over http(s). For a single-file local open, this will fail silently.
      const swCode = `
        const CACHE = 'sayl-shell-v1';
        self.addEventListener('install', (e) => {
          self.skipWaiting();
          e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './css/style.css', './js/app.js', './assets/images/favicon.png', './assets/images/logo.png', './assets/images/og-image.png']).catch(()=>{})));
        });
        self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
        self.addEventListener('fetch', (e) => {
          if (e.request.method !== 'GET') return;
          const url = new URL(e.request.url);
          // Network-first for API calls, cache-first for shell
          if (url.origin !== location.origin) return;
          e.respondWith(
            caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
              const copy = resp.clone();
              caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
              return resp;
            }).catch(() => cached))
          );
        });
      `;
      try {
        const blob = new Blob([swCode], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        navigator.serviceWorker.register(url).catch(() => {});
      } catch (e) { /* ignore */ }
    }

    /************************************************************
     * EXPOSE GLOBALS (for inline onclick)
     ************************************************************/
    window.deletePost = deletePost;
    window.toggleUserFlag = toggleUserFlag;
    window.openEditUser = openEditUser;
    window.confirmDeleteUser = confirmDeleteUser;
    window.openConversation = openConversation;

    /************************************************************
     * INIT
     ************************************************************/
    document.addEventListener('DOMContentLoaded', async () => {
      applyTheme(getTheme());
      applyLang(getLang());
      applySidebarCollapsed(localStorage.getItem('sayl_sidebar_collapsed') === '1');
      setupManifest();
      setupServiceWorker();
      bindEvents();
      configureCheck();
      await restoreSession();
    });