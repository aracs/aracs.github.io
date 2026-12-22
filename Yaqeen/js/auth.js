/* Language, theme, authentication and profile settings */

/* --- Language Management --- */
function changeLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('yaqeen_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    
    const langRadio = document.querySelector(`input[name="ui-lang"][value="${lang}"]`);
    if (langRadio) langRadio.checked = true;

    document.getElementById('prompt-input').placeholder = i18n[lang].input_placeholder;
    document.getElementById('bottom-prompt-input').placeholder = i18n[lang].input_placeholder;
    
    const searchInput = document.getElementById('history-search');
    if (searchInput) searchInput.placeholder = i18n[lang].search_log || 'Search logs...';

    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (i18n[lang][key]) {
            el.innerText = i18n[lang][key];
        }
    });

    const title = document.getElementById('sidebar-main-title');
    if (title) {
        title.innerText = showingArchive ? i18n[lang].archived_logs : i18n[lang].log_title;
    }
    
    if(document.getElementById('trending-view').style.display !== 'none') {
        renderTrending();
    }

    updateAuthUI();
}

/* --- Theme Management --- */
function toggleTheme() {
    const root = document.documentElement;
    const currentTheme = root.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', newTheme);
    localStorage.setItem('yaqeen_theme', newTheme);
    
    const themeCb = document.getElementById('theme-checkbox');
    if(themeCb) themeCb.checked = (newTheme === 'light');
}

/* --- Authentication Logic --- */
function handleAuthClick() {
    if (currentUser) {
        openDangerModal(
            i18n[currentLang]?.logout_title || "Confirm Logout",
            i18n[currentLang]?.logout_desc || "Are you sure you want to log out of the agent system?",
            i18n[currentLang]?.logout_confirm || "Log Out",
            () => {
                currentUser = null;
                localStorage.removeItem('yaqeen_current_user');
                updateAuthUI();
                resetUI();
            },
            false,
            'power'
        );
    } else {
        isLoginMode = true;
        els.formError.style.display = 'none';
        els.authUsername.value = '';
        els.authPassword.value = '';
        document.getElementById('auth-contact').value = '';
        document.getElementById('auth-password-confirm').value = '';
        updateModalUI();
        els.authModal.classList.add('active');
    }
}

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    els.formError.style.display = 'none';
    updateModalUI();
}

function updateModalUI() {
    const contactField = document.getElementById('auth-contact');
    const confirmField = document.getElementById('auth-password-confirm');

    if (isLoginMode) {
        els.modalTitle.innerHTML = `<i data-lucide="shield"></i> Agent Login`;
        els.authSubmitBtn.innerHTML = `<i data-lucide="unlock"></i> Access Systems`;
        els.authToggleText.innerHTML = "No account? <span>Initialize a new agent profile.</span>";
        if(contactField) contactField.style.display = 'none';
        if(confirmField) confirmField.style.display = 'none';
    } else {
        els.modalTitle.innerHTML = `<i data-lucide="user-plus"></i> Register Profile`;
        els.authSubmitBtn.innerHTML = `<i data-lucide="database-zap"></i> Create Account`;
        els.authToggleText.innerHTML = "Already an agent? <span>Access existing systems.</span>";
        if(contactField) contactField.style.display = 'block';
        if(confirmField) confirmField.style.display = 'block';
    }
    lucide.createIcons();
}

function processAuth() {
    const username = els.authUsername.value.trim();
    const password = els.authPassword.value;
    const contact = document.getElementById('auth-contact').value.trim();
    const confirmPassword = document.getElementById('auth-password-confirm').value;

    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db')) || {};

    if (isLoginMode) {
        if (!username || !password) {
            showAuthError("Fields cannot be empty.");
            return;
        }

        if (usersDb[username] && usersDb[username].password === password) {
            currentUser = username;
            localStorage.setItem('yaqeen_current_user', currentUser);
            closeModal();
            updateAuthUI();
            renderHistory();
        } else {
            showAuthError("Invalid credentials or agent not found.");
        }
    } else {
        if (!username || !contact || !password || !confirmPassword) {
            showAuthError("All fields are required.");
            return;
        }
        if (password !== confirmPassword) {
            showAuthError("Passcodes do not match.");
            return;
        }

        if (usersDb[username]) {
            showAuthError("Agent profile already exists.");
        } else {
            let email = "", phone = "";
            if (contact.includes('@')) {
                email = contact;
            } else {
                phone = contact;
            }

            usersDb[username] = { 
                password: password, 
                history: [],
                fullName: "",
                email: email,
                phoneCode: "+213",
                phone: phone,
                photo: "" // NEW: Initialize photo storage
            };
            localStorage.setItem('yaqeen_users_db', JSON.stringify(usersDb));
            currentUser = username;
            localStorage.setItem('yaqeen_current_user', currentUser);
            closeModal();
            updateAuthUI();
            renderHistory();
        }
    }
}

function showAuthError(msg) {
    els.formError.querySelector('span').innerText = msg;
    els.formError.style.display = 'flex';
}

function requireAuth(reason) {
    if (!currentUser) {
        isLoginMode = true;
        els.formError.style.display = 'none';
        els.authUsername.value = '';
        els.authPassword.value = '';
        document.getElementById('auth-contact').value = '';
        document.getElementById('auth-password-confirm').value = '';
        updateModalUI();
        showAuthError(reason);
        els.authModal.classList.add('active');
        return false;
    }
    return true;
}

/* --- Toggle Sidebar on Mobile --- */
function toggleMobileSidebar() {
    els.sidebar.classList.toggle('active');
    if (els.sidebar.classList.contains('active')) {
        els.sidebar.classList.remove('collapsed');
    }
}

function updateAuthUI() {
    const trendingView = document.getElementById('trending-view');
    const mobileMenuBtn = document.querySelector('.mobile-menu-toggle');
    
    const currentAuthIcon = document.getElementById('auth-btn-icon');
    
    if (currentUser) {
        document.body.classList.add('is-logged-in');
        
        els.authBtnText.innerText = i18n[currentLang].logout_sys;
        
        // Fix icon DOM reference issue and use universally distinct 'power' icon
        if (currentAuthIcon) {
            const newIcon = document.createElement('i');
            newIcon.id = 'auth-btn-icon';
            newIcon.setAttribute('data-lucide', 'power');
            currentAuthIcon.replaceWith(newIcon);
        }
        
        let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db')) || {};
        let displayString = usersDb[currentUser]?.fullName || currentUser;
        let userPhoto = usersDb[currentUser]?.photo;
        
        if (userPhoto) {
            els.navGreeting.innerHTML = `<img src="${userPhoto}" style="width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 1px solid var(--accent);"> <span>Agent [${displayString}]</span>`;
        } else {
            els.navGreeting.innerHTML = `<i data-lucide="shield-check"></i> <span>Agent [${displayString}]</span>`;
        }
        
        els.navGreeting.style.display = 'flex';
        els.sidebar.style.display = 'flex';
        
        if (window.innerWidth > 800) {
            setTimeout(() => els.sidebar.classList.add('active'), 10);
        } else {
            els.sidebar.classList.remove('active');
        }
        
        if (trendingView) trendingView.classList.remove('locked');
    } else {
        document.body.classList.remove('is-logged-in');
        
        els.authBtnText.innerText = i18n[currentLang].signin_btn;
        
        if (currentAuthIcon) {
            const newIcon = document.createElement('i');
            newIcon.id = 'auth-btn-icon';
            newIcon.setAttribute('data-lucide', 'log-in');
            currentAuthIcon.replaceWith(newIcon);
        }
        
        els.navGreeting.style.display = 'none';
        els.sidebar.classList.remove('active');
        setTimeout(() => els.sidebar.style.display = 'none', 400); 
        
        if (trendingView) trendingView.classList.add('locked');
    }
    lucide.createIcons();
    
    // Refresh trending to update user avatars in input boxes and comments if they change
    if(document.getElementById('trending-view').style.display !== 'none') {
        renderTrending();
    }
}

/* --- Settings Modals Management --- */
function manageProfile() {
    if (!currentUser) return;
    document.getElementById('settings-dropdown').classList.remove('active');
    
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    let user = usersDb[currentUser] || {};
    
    els.profileFullname.value = user.fullName || "";
    els.profileUsername.value = currentUser;
    els.profileEmail.value = user.email || "";
    els.profilePhoneCode.value = user.phoneCode || "+213";
    els.profilePhone.value = user.phone || "";
    els.profileCurrentPassword.value = ""; 
    els.profileNewPassword.value = ""; 
    
    // NEW: Load existing profile photo
    currentProfilePhoto = user.photo || "";
    updateProfilePhotoUI();

    els.profileModal.classList.add('active');
}

/* --- Profile Photo Handlers --- */
function handleProfilePhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Read as Data URL to store in localStorage (suitable for small mockups)
    const reader = new FileReader();
    reader.onload = function(e) {
        currentProfilePhoto = e.target.result;
        updateProfilePhotoUI();
    };
    reader.readAsDataURL(file);
}

function removeProfilePhoto() {
    currentProfilePhoto = "";
    document.getElementById('profile-photo-input').value = "";
    updateProfilePhotoUI();
}

function updateProfilePhotoUI() {
    const preview = document.getElementById('profile-avatar-preview');
    const actionContainer = document.getElementById('profile-photo-action');
    
    if (currentProfilePhoto) {
        preview.innerHTML = `<img src="${currentProfilePhoto}" style="width: 100%; height: 100%; object-fit: cover;">`;
        preview.style.borderStyle = 'solid';
        preview.style.borderColor = 'var(--accent)';
        
        actionContainer.innerHTML = `
            <button type="button" onclick="removeProfilePhoto(); event.stopPropagation();" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" style="width: 32px; height: 32px; padding: 0; border-radius: 50%; background: var(--danger); color: var(--bg-color); border: 3px solid var(--surface); box-shadow: 0 2px 8px rgba(0,0,0,0.3); display: flex; justify-content: center; align-items: center; cursor: pointer; transition: transform 0.2s;" title="Delete Photo">
                <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
            </button>
        `;
    } else {
        preview.innerHTML = `<i data-lucide="user" style="width: 36px; height: 36px; color: var(--text-muted);"></i>`;
        preview.style.borderStyle = 'dashed';
        preview.style.borderColor = 'var(--border)';
        
        actionContainer.innerHTML = `
            <button type="button" onclick="document.getElementById('profile-photo-input').click(); event.stopPropagation();" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'" style="width: 32px; height: 32px; padding: 0; border-radius: 50%; background: var(--accent); color: var(--bg-color); border: 3px solid var(--surface); box-shadow: 0 2px 8px rgba(0,0,0,0.3); display: flex; justify-content: center; align-items: center; cursor: pointer; transition: transform 0.2s;" title="Upload Photo">
                <i data-lucide="plus" style="width: 16px; height: 16px;"></i>
            </button>
        `;
    }
    lucide.createIcons();
}

function closeProfileModal() {
    els.profileModal.classList.remove('active');
}

function openPreferencesModal() {
    if (!currentUser) return;
    document.getElementById('settings-dropdown').classList.remove('active');
    els.preferencesModal.classList.add('active');
}

function closePreferencesModal() {
    els.preferencesModal.classList.remove('active');
}

function openDataModal() {
    if (!currentUser) return;
    document.getElementById('settings-dropdown').classList.remove('active');
    els.dataModal.classList.add('active');
}

function closeDataModal() {
    els.dataModal.classList.remove('active');
}

function saveProfile() {
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    
    let newFullName = els.profileFullname.value.trim();
    let newUsername = els.profileUsername.value.trim();
    let newEmail = els.profileEmail.value.trim();
    let newPhoneCode = els.profilePhoneCode.value;
    let newPhone = els.profilePhone.value.trim();
    let currentPassword = els.profileCurrentPassword.value;
    let newPassword = els.profileNewPassword.value;
    
    if (!newUsername) {
        alert("Agent ID (Username) cannot be empty.");
        return;
    }
    
    if (newUsername !== currentUser) {
        if (usersDb[newUsername]) {
            alert("This Agent ID is already registered to another user.");
            return;
        }
        usersDb[newUsername] = usersDb[currentUser];
        delete usersDb[currentUser];
        currentUser = newUsername;
        localStorage.setItem('yaqeen_current_user', currentUser);
    }

    if (newPassword) {
        if (currentPassword !== usersDb[currentUser].password) {
            alert("Incorrect current passcode. Passcode was not changed.");
            return;
        }
        usersDb[currentUser].password = newPassword;
    }
    
    usersDb[currentUser].fullName = newFullName;
    usersDb[currentUser].email = newEmail;
    usersDb[currentUser].phoneCode = newPhoneCode;
    usersDb[currentUser].phone = newPhone;
    usersDb[currentUser].photo = currentProfilePhoto; // NEW: Save the photo
    
    localStorage.setItem('yaqeen_users_db', JSON.stringify(usersDb));
    
    updateAuthUI();
    closeProfileModal();
}

function exportDatabank(format) {
    if (!currentUser) return;
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    let history = usersDb[currentUser]?.history || [];

    if (history.length === 0) {
        alert("No databank records to export.");
        return;
    }

    let dataStr, mimeType, extension;

    if (format === 'json') {
        dataStr = JSON.stringify(history, null, 2);
        mimeType = "application/json";
        extension = "json";
    } else if (format === 'csv') {
        const headers = "Date,Claim,Verdict,Trust Score,Confidence,Analysis,Sources Found\n";
        const rows = history.map(h => {
            const trustScore = h.data.trust_score !== undefined ? h.data.trust_score : (h.data.final_result ? 80 : 20);
            const verdict = trustScore > 60 ? 'TRUE' : (trustScore < 40 ? 'FALSE' : 'UNCERTAIN');
            const claim = `"${h.prompt.replace(/"/g, '""')}"`;
            const analysis = `"${(h.data.details || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`;
            const srcCount = (h.data.provided_links || h.data.provided_sources) ? (h.data.provided_links || h.data.provided_sources).length : 0;
            return `"${h.date}",${claim},"${verdict}","${trustScore}","${h.data.confidence_level || 0}",${analysis},"${srcCount}"`;
        }).join("\n");
        
        dataStr = headers + rows;
        mimeType = "text/csv";
        extension = "csv";
    }

    const blob = new Blob([dataStr], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Yaqeen_Databank_${currentUser}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    closeDataModal();
}

function clearUserHistory() {
    openDangerModal(
        "Clear Entire Log?",
        "CRITICAL: Are you sure you want to permanently wipe all intelligence logs?",
        "Clear All",
        () => {
            let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
            usersDb[currentUser].history = [];
            localStorage.setItem('yaqeen_users_db', JSON.stringify(usersDb));
            renderHistory();
            closeDataModal();
        }
    );
}

function deleteAccount() {
    openDangerModal(
        "Delete Agent Profile?",
        "WARNING: This will permanently eradicate your Agent Profile and all associated data. Proceed?",
        "Eradicate",
        () => {
            let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
            delete usersDb[currentUser];
            localStorage.setItem('yaqeen_users_db', JSON.stringify(usersDb));
            
            currentUser = null;
            localStorage.removeItem('yaqeen_current_user');
            
            closeDataModal();
            updateAuthUI();
            resetUI();
        }
    );
}
