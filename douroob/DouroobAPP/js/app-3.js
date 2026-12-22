    /* ==========================================================================
       3. UI & HELPERS MODULE (ui.js)
       ========================================================================== */
// ==================== UI & HELPERS MODULE ====================

// --- DOM REFERENCES ---
        const views = { auth: document.getElementById('auth-view'), app: document.getElementById('app-view'), feed: document.getElementById('feed-view'), fullProfile: document.getElementById('full-profile-view'), community: document.getElementById('community-view'), fullChat: document.getElementById('full-chat-view') };
        const modals = {
            mini: document.getElementById('mini-profile-modal'),
            edit: document.getElementById('edit-profile-modal'),
            quote: document.getElementById('quote-modal'),
            comment: document.getElementById('comment-modal'),
            confirm: document.getElementById('confirm-modal'),
            editPost: document.getElementById('edit-post-modal'),
            fullPost: document.getElementById('full-post-modal'),
            mediaLightbox: document.getElementById('media-lightbox-modal'),
            notifDetail: document.getElementById('notification-detail-modal'),
            groupInfo: document.getElementById('group-info-modal'),
            lock: document.getElementById('community-lock-modal'),
            report: document.getElementById('report-modal'),
            share: document.getElementById('share-modal')
        };

        // --- COMMUNITY LOCK MODAL LOGIC ---
        function openCommunityLockModal(title, description, actionBtnText, actionFn) {
            document.getElementById('lock-modal-title').textContent = title;
            document.getElementById('lock-modal-desc').innerHTML = description;
            
            const actionContainer = document.getElementById('lock-modal-actions');
            actionContainer.innerHTML = '';
            
            if (actionBtnText && actionFn) {
                const btn = document.createElement('button');
                btn.className = "w-full py-3 rounded-xl text-sm font-bold bg-dz-primary text-white hover:bg-emerald-600 transition shadow-lg flex items-center justify-center gap-2";
                btn.innerHTML = `${actionBtnText} <i class="fa-solid fa-arrow-right"></i>`;
                btn.onclick = () => { actionFn(); closeCommunityLockModal(); };
                actionContainer.appendChild(btn);
            }
            
            const cancelBtn = document.createElement('button');
            cancelBtn.className = "w-full py-3 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition";
            cancelBtn.textContent = "Cancel";
            cancelBtn.onclick = closeCommunityLockModal;
            actionContainer.appendChild(cancelBtn);

            modals.lock.classList.remove('hidden-section');
        }

        function closeCommunityLockModal() {
            modals.lock.classList.add('hidden-section');
        }

        // --- HELPER: CHECK MEMBERSHIP (Updated to use Modal) ---
        function checkCommunityMembership(post) {
            if (!post.community) return true; // Allow interaction if no specific community

            // Check if user is a member of the community
            if (state.currentUser && state.currentUser.interests.includes(post.community)) {
                return true;
            }

            const comm = communities.find(c => c.id === post.community);
            const commName = comm ? comm.name : 'this community';

            // Open the new detailed modal instead of a simple toast
            openCommunityLockModal(
                "Community Membership Required",
                `<p>To ensure high-quality discussions in the <span class="text-dz-primary font-bold">${commName}</span> community, you must be a member to interact.</p>`,
                `Join ${commName}`,
                () => confirmJoinCommunity(post.community) // Chained to confirmation logic
            );

            return false;
        }

        // --- FULL CHAT VIEW LOGIC (NEW) ---
        function openFullChat() {
            views.feed.classList.add('hidden-section');
            views.fullProfile.classList.add('hidden-section');
            views.community.classList.add('hidden-section');
            views.fullChat.classList.remove('hidden-section');
            renderFullChatList();
        }

        function closeFullChat() {
            views.fullChat.classList.add('hidden-section');
            views.feed.classList.remove('hidden-section');
            state.fullChatActiveId = null;
        }

        function renderFullChatList() {
            const list = document.getElementById('fc-list');
            if(!list || !state.currentUser) return;
            
            const friends = (state.currentUser.friends || []).map(id => findUser(id)).filter(u => u);
            const groups = state.groups || [];
            
            const ministryMap = { 'min_startups': ['startups'], 'min_digit': ['it'], 'min_culture': ['culture', 'acting', 'singing', 'literature', 'showcase'], 'min_sports': ['sports', 'gaming'], 'min_ind': ['mech', 'elec'], 'min_he': ['literature', 'showcase'] };
            const userInterests = state.currentUser.interests || [];
            const ministries = state.users.filter(u => u.type === 'ministry' && (ministryMap[u.id] || []).some(c => userInterests.includes(c)));

            let html = '';
            
            if(friends.length > 0) {
                html += '<div class="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">Friends</div>';
                html += friends.map(u => createFCListItem(u, 'user')).join('');
            }
            if(groups.length > 0) {
                html += '<div class="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-4">Groups</div>';
                html += groups.map(g => createFCListItem(g, 'group')).join('');
            }
            if(ministries.length > 0) {
                html += '<div class="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-4">Ministries</div>';
                html += ministries.map(m => createFCListItem(m, 'ministry')).join('');
            }
            
            list.innerHTML = html;
        }

        function createFCListItem(entity, type) {
            const isActive = state.fullChatActiveId === entity.id ? 'bg-slate-800 border-l-2 border-dz-primary' : 'hover:bg-slate-800/60 border-l-2 border-transparent';
            const avatar = type === 'group' ? `<div class="w-10 h-10 rounded-xl ${entity.bg} flex items-center justify-center shrink-0"><i class="fa-solid ${entity.icon} ${entity.color}"></i></div>` : `<div class="relative shrink-0"><img src="${entity.avatar}" class="w-10 h-10 rounded-full border border-slate-600"><span class="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-slate-900 rounded-full"></span></div>`;
            const sub = type === 'group' ? `${entity.members} members` : (type === 'ministry' ? 'Official Support' : 'Online');
            
            return `
                <div class="flex items-center gap-3 p-3 cursor-pointer transition ${isActive} mx-2 rounded-lg mb-1" onclick="openFCActive('${entity.id}', '${type}')">
                    ${avatar}
                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-baseline mb-0.5">
                            <h4 class="text-sm font-bold text-slate-200 truncate">${entity.name}</h4>
                            <span class="text-[10px] text-slate-500">Just now</span>
                        </div>
                        <p class="text-xs text-slate-500 truncate">${sub}</p>
                    </div>
                </div>
            `;
        }

        function openFCActive(id, type) {
            state.fullChatActiveId = id;
            renderFullChatList(); // Highlight selected
            
            const entity = type === 'group' ? state.groups.find(g=>g.id===id) : findUser(id);
            if(!entity) return;

            const area = document.getElementById('fc-active-area');
            area.classList.remove('hidden'); // Mobile handling
            
            const avatar = type === 'group' ? `<div class="w-10 h-10 rounded-xl ${entity.bg} flex items-center justify-center shrink-0"><i class="fa-solid ${entity.icon} ${entity.color}"></i></div>` : `<img src="${entity.avatar}" class="w-10 h-10 rounded-full border border-slate-600 cursor-pointer" onclick="openMiniProfile('${id}')">`;
            const clickHandler = type !== 'group' ? `onclick="openMiniProfile('${id}')"` : '';
            
            let html = `
                <div class="p-4 border-b border-slate-700 bg-slate-900 flex justify-between items-center shadow-sm z-10 shrink-0">
                    <div class="flex items-center gap-3">
                        <button class="md:hidden text-slate-400 hover:text-white mr-1 p-2 bg-slate-800 rounded-lg" onclick="closeFCActive()"><i class="fa-solid fa-arrow-left"></i></button>
                        ${avatar}
                        <div class="cursor-pointer" ${clickHandler}>
                            <h3 class="font-bold text-white hover:underline">${entity.name}</h3>
                            <p class="text-[10px] text-dz-primary">${type === 'group' ? entity.members + ' members' : 'Active Now'}</p>
                        </div>
                    </div>
                    <div class="flex gap-2 text-slate-400">
                        <button onclick="showToast('Voice call coming soon!', 'info')" class="hover:text-dz-primary transition w-9 h-9 rounded-full hover:bg-slate-800 flex items-center justify-center"><i class="fa-solid fa-phone"></i></button>
                        <button onclick="showToast('Video call coming soon!', 'info')" class="hover:text-blue-400 transition w-9 h-9 rounded-full hover:bg-slate-800 flex items-center justify-center"><i class="fa-solid fa-video"></i></button>
                        <button onclick="${type === 'group' ? `openGroupInfo('${id}')` : `openMiniProfile('${id}')`}" class="hover:text-white transition w-9 h-9 rounded-full hover:bg-slate-800 flex items-center justify-center"><i class="fa-solid fa-circle-info"></i></button>
                    </div>
                </div>
                <div class="flex-1 overflow-y-auto p-4 md:p-6 space-y-4" id="fc-messages-container">
                    <!-- Messages go here -->
                </div>
                <div class="p-4 border-t border-slate-700 bg-slate-900 shrink-0">
                    <form id="fc-form" class="flex gap-2 items-end" onsubmit="submitFCForm(event, '${id}', '${type}')">
                        <div class="flex gap-2 pb-2.5 text-slate-400 px-2 shrink-0">
                            <button type="button" class="hover:text-dz-primary transition" title="Add Media"><i class="fa-solid fa-plus text-lg"></i></button>
                            <button type="button" class="hover:text-yellow-400 transition" title="Add Emoji"><i class="fa-regular fa-face-smile text-lg"></i></button>
                        </div>
                        <input type="text" id="fc-input" class="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-dz-primary placeholder-slate-500" placeholder="Message ${entity.name}..." autocomplete="off">
                        <button type="submit" class="w-12 h-11 shrink-0 flex items-center justify-center bg-dz-primary hover:bg-emerald-600 text-white rounded-xl shadow-lg transition"><i class="fa-solid fa-paper-plane"></i></button>
                    </form>
                </div>
            `;
            
            area.innerHTML = html;
            renderFCMessages(id);
            setTimeout(() => document.getElementById('fc-input')?.focus(), 100);
            
            // Mobile layout toggle
            if (window.innerWidth < 768) {
                document.getElementById('fc-sidebar').classList.add('hidden');
                document.getElementById('fc-active-area').classList.remove('hidden');
                document.getElementById('fc-active-area').classList.add('flex');
            }
        }

        function closeFCActive() {
            document.getElementById('fc-sidebar').classList.remove('hidden');
            document.getElementById('fc-active-area').classList.add('hidden');
            document.getElementById('fc-active-area').classList.remove('flex');
            state.fullChatActiveId = null;
            renderFullChatList();
        }

        function renderFCMessages(userId) {
            const container = document.getElementById('fc-messages-container');
            if(!container) return;
            const messages = state.chats[userId] || [];
            
            if (messages.length === 0) {
                container.innerHTML = `<div class="flex flex-col items-center justify-center h-full text-slate-500 opacity-60"><div class="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4"><i class="fa-regular fa-paper-plane text-3xl"></i></div><p class="text-sm font-medium text-slate-300">No messages yet</p><p class="text-xs mt-1">Send a message to start the conversation.</p></div>`;
            } else {
                container.innerHTML = messages.map(m => `
                    <div class="flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'} slide-in">
                        <div class="chat-bubble ${m.sender === 'me' ? 'bg-dz-primary text-white border-bottom-right-radius-2px' : 'bg-slate-800 text-slate-200 border-bottom-left-radius-2px'} px-4 py-2.5 text-sm shadow-sm max-w-[85%] md:max-w-[70%]">
                            ${m.text}
                        </div>
                        <span class="text-[10px] text-slate-500 mt-1 px-1">${m.timestamp}</span>
                    </div>
                `).join('');
            }
            container.scrollTop = container.scrollHeight;
        }

        function submitFCForm(e, id, type) {
            e.preventDefault();
            const input = document.getElementById('fc-input');
            const text = input.value.trim();
            if(!text) return;
            
            if(!state.chats[id]) state.chats[id] = [];
            
            state.chats[id].push({
                sender: 'me',
                text: text,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
            
            input.value = '';
            renderFCMessages(id);
            saveData();

            const container = document.getElementById('fc-messages-container');
            container.innerHTML += `<div id="fc-typing-${id}" class="flex flex-col items-start slide-in mt-4"><div class="chat-bubble bg-slate-800 text-slate-200 px-4 py-2.5 text-sm shadow-sm"><div class="flex gap-1 py-1"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div></div>`;
            container.scrollTop = container.scrollHeight;

            setTimeout(() => {
                const typing = document.getElementById(`fc-typing-${id}`);
                if(typing) typing.remove();
                
                let reply = '';
                if(type === 'group') {
                    reply = "This is a group broadcast! 🎮 (Automated Group Reply)";
                } else {
                    reply = getAutoReply(text, findUser(id));
                }

                state.chats[id].push({
                    sender: 'them',
                    text: reply,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                });
                renderFCMessages(id);
                saveData();
            }, 1500 + Math.random() * 2000);
        }

        // --- GROUP INFO MODAL LOGIC ---
        function openGroupInfo(id) {
            const group = state.groups.find(g => g.id === id);
            if (!group) return;
            
            document.getElementById('group-info-icon-container').className = `w-24 h-24 rounded-2xl mx-auto shadow-lg flex items-center justify-center text-4xl border-4 border-slate-900 ${group.bg} ${group.color}`;
            document.getElementById('group-info-icon').className = `fa-solid ${group.icon}`;
            document.getElementById('group-info-name').textContent = group.name;
            document.getElementById('group-info-desc').textContent = group.description || 'A community group.';
            document.getElementById('group-info-members-count').textContent = group.members;
            document.getElementById('group-info-created').textContent = group.created || '2024';
            document.getElementById('group-info-activity').textContent = group.activity || 'Active';
            
            modals.groupInfo.classList.remove('hidden-section');
        }

        function closeGroupInfo() {
            modals.groupInfo.classList.add('hidden-section');
        }

        // --- UI & HELPER FUNCTIONS ---
        function toggleMinistries() {
            const list = document.getElementById('supervisors-list');
            const arrow = document.getElementById('ministries-arrow');
            
            if(list) {
                const isExpanded = list.classList.toggle('expanded');
                list.classList.toggle('collapsed', !isExpanded);
                if(arrow) arrow.classList.toggle('-rotate-90', !isExpanded);
            }
        }
        window.toggleMinistries = toggleMinistries;

        function toggleGroups() {
            const list = document.getElementById('groups-list');
            const arrow = document.getElementById('groups-arrow');
            
            if(list) {
                const isExpanded = list.classList.toggle('expanded');
                list.classList.toggle('collapsed', !isExpanded);
                if(arrow) arrow.classList.toggle('-rotate-90', !isExpanded);
            }
        }
        window.toggleGroups = toggleGroups;

        function formatNumber(num) { return num > 999 ? (num/1000).toFixed(1) + 'k' : num; }

        // ============================================
        // UI/UX ENHANCEMENTS
        // ============================================

        // --- Lazy Image Loading ---
        function initLazyImages() {
            const lazyImages = document.querySelectorAll('img[data-src], img.lazy-image');
            const imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    const img = entry.target;
                    
                    // Handle different lazy load scenarios
                    if (img.dataset.src) {
                        const container = img.closest('.lazy-image');
                        const newImg = new Image();
                        
                        newImg.onload = () => {
                            if (container) {
                                container.classList.add('loaded');
                            }
                            img.src = img.dataset.src;
                            img.removeAttribute('data-src');
                        };
                        newImg.src = img.dataset.src;
                    } else if (img.classList.contains('lazy-image')) {
                        img.classList.add('loaded');
                    }
                    
                    observer.unobserve(img);
                });
            }, { rootMargin: '50px 0px', threshold: 0.01 });

            lazyImages.forEach(img => imageObserver.observe(img));
        }

        // --- Theme Persistence ---
        let lastThemeToggle = 0;
        function initThemePersistence() {
            // Load saved theme preference (default to light)
            const savedTheme = localStorage.getItem('dz-theme');
            const isLight = savedTheme !== 'dark';
            
            if (isLight) {
                document.body.classList.add('light-mode');
                document.documentElement.classList.add('light-mode');
                document.documentElement.classList.remove('dark');
                document.documentElement.classList.add('light');
                updateThemeIcon(true);
            } else {
                document.body.classList.remove('light-mode');
                document.documentElement.classList.remove('light-mode');
                document.documentElement.classList.remove('light');
                document.documentElement.classList.add('dark');
                updateThemeIcon(false);
            }

            // Theme toggle button handler (safely idempotent)
            const themeToggle = document.getElementById('theme-toggle');
            if (themeToggle) {
                themeToggle.onclick = function(e) {
                    if (e) e.stopPropagation();
                    toggleTheme();
                };
            }
        }

        function toggleTheme(forcedMode) {
            const now = Date.now();
            if (now - lastThemeToggle < 250) {
                return;
            }
            lastThemeToggle = now;

            const shouldBeLight = (typeof forcedMode === 'boolean') ? forcedMode : !document.body.classList.contains('light-mode');
            
            if (shouldBeLight) {
                document.body.classList.add('light-mode');
                document.documentElement.classList.add('light-mode');
                document.documentElement.classList.remove('dark');
                document.documentElement.classList.add('light');
            } else {
                document.body.classList.remove('light-mode');
                document.documentElement.classList.remove('light-mode');
                document.documentElement.classList.remove('light');
                document.documentElement.classList.add('dark');
            }
            
            try {
                localStorage.setItem('dz-theme', shouldBeLight ? 'light' : 'dark');
            } catch (e) {}

            updateThemeIcon(shouldBeLight);
            
            // Update button text if exists
            const themeText = document.querySelector('#theme-toggle span[data-translate="dark-mode"]');
            if (themeText) {
                themeText.textContent = shouldBeLight ? 'Light Mode' : 'Dark Mode';
            }
            
            if (typeof showToast === 'function') {
                showToast(shouldBeLight ? 'Light mode enabled' : 'Dark mode enabled', 'success');
            }
        }

        function updateThemeIcon(isLight) {
            const themeToggle = document.getElementById('theme-toggle');
            if (!themeToggle) return;
            
            const icon = themeToggle.querySelector('i');
            if (icon) {
                icon.className = isLight ? 'fa-solid fa-sun text-amber-500' : 'fa-solid fa-moon text-dz-primary';
            }
            const textSpan = themeToggle.querySelector('span');
            if (textSpan) {
                textSpan.textContent = isLight ? 'Light Mode' : 'Dark Mode';
            }
        }

        // --- Swipe Gestures for Mobile ---
        function initSwipeGestures() {
            let touchStartY = 0;
            let touchEndY = 0;
            const swipeThreshold = 50;

            // Handle swipe on modals with swipe indicators
            document.addEventListener('touchstart', (e) => {
                const swipeElement = e.target.closest('.swipe-to-close');
                if (swipeElement) {
                    touchStartY = e.touches[0].clientY;
                    swipeElement.dataset.swipeElement = 'true';
                }
            }, { passive: true });

            document.addEventListener('touchmove', (e) => {
                const swipeElement = e.target.closest('[data-swipe-element="true"]');
                if (!swipeElement) return;
                
                touchEndY = e.touches[0].clientY;
                const diff = touchEndY - touchStartY;
                
                // Visual feedback during swipe
                if (diff > 0 && diff < swipeThreshold) {
                    swipeElement.style.transform = `translateY(${diff}px)`;
                    swipeElement.style.opacity = 1 - (diff / swipeThreshold);
                }
            }, { passive: true });

            document.addEventListener('touchend', (e) => {
                const swipeElement = e.target.closest('[data-swipe-element="true"]');
                if (!swipeElement) return;
                
                const diff = touchEndY - touchStartY;
                
                if (diff > swipeThreshold) {
                    // Swipe down detected - close the modal
                    const closeHandler = swipeElement.getAttribute('data-swipe-close');
                    if (closeHandler) {
                        window[closeHandler]();
                    }
                }
                
                // Reset styles
                swipeElement.style.transform = '';
                swipeElement.style.opacity = '';
                delete swipeElement.dataset.swipeElement;
            }, { passive: true });

            // Add swipe indicator to mobile modals
            document.querySelectorAll('.glass-modal').forEach(modal => {
                if (!modal.querySelector('.swipe-indicator')) {
                    const indicator = document.createElement('div');
                    indicator.className = 'swipe-indicator';
                    modal.insertBefore(indicator, modal.firstChild);
                    modal.classList.add('swipe-to-close');
                    modal.setAttribute('data-swipe-close', modal.id.replace('-modal', '').replace(/-([a-z])/g, (m) => m[1].toUpperCase()) + 'Modal');
                }
            });
        }

        // --- Page Transitions ---
        function applyPageTransition(element, transitionType = 'fade') {
            if (!element) return;
            
            const transitionClass = `page-transition-${transitionType}`;
            element.classList.add(transitionClass);
            
            // Remove animation class after it completes
            setTimeout(() => {
                element.classList.remove(transitionClass);
            }, 500);
        }

        function applyStaggerAnimation(container, itemSelector = '.stagger-item') {
            if (!container) return;
            
            const items = container.querySelectorAll(itemSelector);
            items.forEach((item, index) => {
                item.style.animationDelay = `${index * 0.05}s`;
                item.classList.add('stagger-item');
            });
        }

        // --- Skeleton Loading Helpers ---
        function showSkeleton(containerId, type = 'post', count = 3) {
            const container = document.getElementById(containerId);
            if (!container) return;
            
            let skeletonHTML = '';
            
            switch(type) {
                case 'post':
                    for (let i = 0; i < count; i++) {
                        skeletonHTML += `
                            <div class="skeleton-card skeleton-post stagger-item">
                                <div class="skeleton-post-header">
                                    <div class="skeleton-avatar"></div>
                                    <div class="flex-1">
                                        <div class="skeleton-title"></div>
                                        <div class="skeleton-text-sm" style="width: 40%"></div>
                                    </div>
                                </div>
                                <div class="skeleton-post-content">
                                    <div class="skeleton-text"></div>
                                    <div class="skeleton-text"></div>
                                    <div class="skeleton-text" style="width: 70%"></div>
                                </div>
                                <div class="skeleton-image"></div>
                            </div>
                        `;
                    }
                    break;
                case 'comment':
                    for (let i = 0; i < count; i++) {
                        skeletonHTML += `
                            <div class="skeleton-comment stagger-item">
                                <div class="skeleton-avatar"></div>
                                <div class="flex-1">
                                    <div class="skeleton-text" style="width: 80%"></div>
                                    <div class="skeleton-text-sm" style="width: 60%"></div>
                                </div>
                            </div>
                        `;
                    }
                    break;
                case 'sidebar':
                    for (let i = 0; i < count; i++) {
                        skeletonHTML += `
                            <div class="skeleton-sidebar-item stagger-item">
                                <div class="skeleton-avatar"></div>
                                <div class="flex-1">
                                    <div class="skeleton-text" style="width: 70%"></div>
                                    <div class="skeleton-text-sm" style="width: 50%"></div>
                                </div>
                            </div>
                        `;
                    }
                    break;
                case 'card':
                    for (let i = 0; i < count; i++) {
                        skeletonHTML += `
                            <div class="skeleton-card stagger-item">
                                <div class="skeleton-image"></div>
                                <div class="skeleton-title" style="margin-top: 1rem"></div>
                                <div class="skeleton-text"></div>
                                <div class="skeleton-text" style="width: 60%"></div>
                            </div>
                        `;
                    }
                    break;
            }
            
            container.innerHTML = skeletonHTML;
        }

        function hideSkeleton(containerId) {
            const container = document.getElementById(containerId);
            if (container) {
                container.querySelectorAll('.skeleton-card, .skeleton-comment, .skeleton-sidebar-item').forEach(el => {
                    el.style.animation = 'none';
                    el.style.opacity = '0';
                    setTimeout(() => el.remove(), 300);
                });
            }
        }

        // Initialize all UI enhancements on load
        setTimeout(() => {
            initLazyImages();
            initThemePersistence();
            initSwipeGestures();
        }, 100);

        function showToast(msg, type = 'info') {
            const container = document.getElementById('toast-container');
            if (!container) return;

            const box = document.createElement('div');
            let iconHtml, borderClass;
            if (type === 'success') {
                iconHtml = '<i class="fa-solid fa-circle-check text-emerald-500 text-base shrink-0"></i>';
                borderClass = 'border-l-4 border-l-emerald-500';
            } else if (type === 'error') {
                iconHtml = '<i class="fa-solid fa-circle-xmark text-red-500 text-base shrink-0"></i>';
                borderClass = 'border-l-4 border-l-red-500';
            } else if (type === 'warning') {
                iconHtml = '<i class="fa-solid fa-triangle-exclamation text-amber-500 text-base shrink-0"></i>';
                borderClass = 'border-l-4 border-l-amber-500';
            } else { // info
                iconHtml = '<i class="fa-solid fa-circle-info text-blue-500 text-base shrink-0"></i>';
                borderClass = 'border-l-4 border-l-blue-500';
            }

            box.className = `toast-item toast-${type} ${borderClass} px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 min-w-[320px] max-w-md slide-in cursor-pointer select-none`;
            box.title = 'Click to dismiss';
            box.onclick = () => {
                box.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
                box.style.opacity = '0';
                box.style.transform = 'translateY(-8px)';
                setTimeout(() => box.remove(), 200);
            };
            box.innerHTML = `${iconHtml} <span class="toast-message text-sm font-semibold flex-1 leading-snug">${msg}</span>`;
            
            container.appendChild(box);
            setTimeout(() => {
                if (!box.parentNode) return;
                box.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                box.style.opacity = '0';
                box.style.transform = 'translateY(-8px)';
                setTimeout(() => box.remove(), 300);
            }, 3500);
        }
        
        function showNotification(msg, type = 'info', duration = 10000, options = {}) {
            const notificationBox = document.createElement('div');
            
            // Determine styling based on notification type
            let bgColor, borderColor, icon, pulseEffect;
            if (type === 'success') {
                bgColor = 'bg-gradient-to-br from-emerald-500/15 to-emerald-600/10';
                borderColor = 'border-emerald-500/30';
                icon = '<i class="fa-solid fa-circle-check text-emerald-400 text-lg"></i>';
                pulseEffect = 'animate-pulse-slow';
            } else if (type === 'info') {
                bgColor = 'bg-gradient-to-br from-blue-500/15 to-blue-600/10';
                borderColor = 'border-blue-500/30';
                icon = '<i class="fa-solid fa-circle-info text-blue-400 text-lg"></i>';
                pulseEffect = 'animate-pulse-slow';
            } else if (type === 'warning') {
                bgColor = 'bg-gradient-to-br from-amber-500/15 to-amber-600/10';
                borderColor = 'border-amber-500/30';
                icon = '<i class="fa-solid fa-circle-exclamation text-amber-400 text-lg"></i>';
                pulseEffect = 'animate-pulse-slow';
            } else { // error
                bgColor = 'bg-gradient-to-br from-red-500/15 to-red-600/10';
                borderColor = 'border-red-500/30';
                icon = '<i class="fa-solid fa-circle-xmark text-red-400 text-lg"></i>';
                pulseEffect = 'animate-pulse-slow';
            }
            
            // Special styling for community-related notifications
            if (options.isCommunityAction) {
                bgColor = 'bg-gradient-to-br from-indigo-600/20 via-purple-600/15 to-violet-600/10';
                borderColor = 'border-indigo-500/40';
                icon = '<i class="fa-solid fa-people-group text-indigo-400 text-lg"></i>';
                pulseEffect = 'animate-pulse-community';
            }
            
            // Special styling for social notifications (likes, comments, etc.)
            if (options.isSocial) {
                if (options.socialType === 'like') {
                    bgColor = 'bg-gradient-to-br from-rose-600/20 via-pink-600/15 to-rose-700/10';
                    borderColor = 'border-rose-500/40';
                    icon = '<i class="fa-solid fa-heart text-rose-400 text-lg"></i>';
                    pulseEffect = 'animate-pulse-like';
                } else if (options.socialType === 'comment') {
                    bgColor = 'bg-gradient-to-br from-blue-600/20 via-sky-600/15 to-blue-700/10';
                    borderColor = 'border-blue-500/40';
                    icon = '<i class="fa-solid fa-comment text-blue-400 text-lg"></i>';
                    pulseEffect = 'animate-pulse-comment';
                } else if (options.socialType === 'repost') {
                    bgColor = 'bg-gradient-to-br from-emerald-600/20 via-teal-600/15 to-emerald-700/10';
                    borderColor = 'border-emerald-500/40';
                    icon = '<i class="fa-solid fa-retweet text-emerald-400 text-lg"></i>';
                    pulseEffect = 'animate-pulse-repost';
                } else if (options.socialType === 'quote') {
                    bgColor = 'bg-gradient-to-br from-amber-600/20 via-orange-600/15 to-amber-700/10';
                    borderColor = 'border-amber-500/40';
                    icon = '<i class="fa-solid fa-quote-right text-amber-400 text-lg"></i>';
                    pulseEffect = 'animate-pulse-quote';
                } else if (options.socialType === 'save') {
                    bgColor = 'bg-gradient-to-br from-amber-600/20 via-yellow-600/15 to-amber-700/10';
                    borderColor = 'border-amber-500/40';
                    icon = '<i class="fa-solid fa-bookmark text-amber-400 text-lg"></i>';
                    pulseEffect = 'animate-pulse-save';
                } else {
                    bgColor = 'bg-gradient-to-br from-pink-600/20 via-rose-600/15 to-pink-700/10';
                    borderColor = 'border-pink-500/40';
                    icon = '<i class="fa-solid fa-bell text-pink-400 text-lg"></i>';
                    pulseEffect = 'animate-pulse-social';
                }
            }
            
            notificationBox.className = `floating-notification-box fixed bottom-4 right-4 glass-modal border ${borderColor} px-4 py-3 rounded-2xl shadow-2xl shadow-slate-900/30 flex items-start gap-3 min-w-[380px] max-w-md z-[1000] backdrop-blur-xl animate-slide-in ${pulseEffect}`;
            
            // Enhanced HTML with more detailed information for special notifications
            if (options.isCommunityAction) {
                notificationBox.innerHTML = `
                    <div class="flex-shrink-0 mt-1 w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center border border-slate-700/50">
                        ${icon}
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="text-sm font-bold text-white flex items-center gap-2">
                                    ${options.title || 'Community Update'}
                                    <span class="text-xs bg-dz-primary/20 text-dz-primary px-2 py-0.5 rounded-full">${options.community || 'Community'}</span>
                                </p>
                                <p class="text-sm text-slate-300 mt-1">${msg}</p>
                            </div>
                            <div class="flex gap-1 ml-2">
                                <button class="text-[10px] text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); snoozeSingleNotification(${Date.now()})" 
                                    title="Snooze for 10 minutes">
                                    <i class="fa-solid fa-clock"></i>
                                </button>
                                <button class="text-[10px] text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); markNotificationRead(${Date.now()})" 
                                    title="Mark as read">
                                    <i class="fa-solid fa-check"></i>
                                </button>
                                <button class="text-[10px] text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); this.parentElement.parentElement.parentElement.remove()" 
                                    title="Dismiss">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        </div>
                        ${options.actionButton ? `
                        <div class="mt-3 flex justify-end">
                            <button class="text-xs bg-gradient-to-r from-dz-primary to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white px-3 py-1.5 rounded-lg transition shadow-md shadow-dz-primary/20 font-medium" 
                                onclick="${options.actionCallback}">
                                ${options.actionButton}
                            </button>
                        </div>` : ''}
                    </div>
                    <div class="text-xs text-slate-500 mt-1.5">just now</div>
                `;
            } else if (options.isSocial) {
                notificationBox.innerHTML = `
                    <div class="flex-shrink-0 mt-1 w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center border border-slate-700/50">
                        ${icon}
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="text-sm font-bold text-white flex items-center gap-2">
                                    ${options.user || 'Notification'}
                                    <span class="text-xs bg-slate-700/50 text-slate-400 px-2 py-0.5 rounded-full capitalize">${options.socialType || 'Activity'}</span>
                                </p>
                                <p class="text-sm text-slate-300 mt-1">${msg}</p>
                                ${options.postPreview ? `
                                <div class="mt-2 p-2.5 bg-slate-800/40 rounded-lg border border-slate-700/30 text-xs text-slate-400 truncate">
                                    <i class="fa-solid fa-quote-left text-slate-600 mr-1"></i>
                                    ${options.postPreview}
                                </div>` : ''}
                            </div>
                            <div class="flex gap-1 ml-2">
                                <button class="text-[10px] text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); snoozeSingleNotification(${Date.now()})" 
                                    title="Snooze for 10 minutes">
                                    <i class="fa-solid fa-clock"></i>
                                </button>
                                <button class="text-[10px] text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); markNotificationRead(${Date.now()})" 
                                    title="Mark as read">
                                    <i class="fa-solid fa-check"></i>
                                </button>
                                <button class="text-[10px] text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); this.parentElement.parentElement.parentElement.remove()" 
                                    title="Dismiss">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="text-xs text-slate-500 mt-1.5">now</div>
                `;
            } else {
                notificationBox.innerHTML = `
                    <div class="flex-shrink-0 mt-1 w-10 h-10 rounded-full bg-slate-800/50 flex items-center justify-center border border-slate-700/50">
                        ${icon}
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="text-sm font-bold text-white">${options.title || 'Notification'}</p>
                                <p class="text-sm text-slate-300 mt-1">${msg}</p>
                            </div>
                            <div class="flex gap-1 ml-2">
                                <button class="text-[10px] text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); snoozeSingleNotification(${Date.now()})" 
                                    title="Snooze for 10 minutes">
                                    <i class="fa-solid fa-clock"></i>
                                </button>
                                <button class="text-[10px] text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); markNotificationRead(${Date.now()})" 
                                    title="Mark as read">
                                    <i class="fa-solid fa-check"></i>
                                </button>
                                <button class="text-[10px] text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-800/50 transition" 
                                    onclick="event.stopPropagation(); this.parentElement.parentElement.parentElement.remove()" 
                                    title="Dismiss">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="text-xs text-slate-500 mt-1.5">just now</div>
                `;
            }
            
            document.body.appendChild(notificationBox);
            
            // Auto-remove after specified duration
            setTimeout(() => {
                if (notificationBox.parentNode) {
                    notificationBox.remove();
                }
            }, duration || 10000); // Use 10 seconds as default if no duration specified
        }

        function renderInterestChips() {
            const chipContainer = document.getElementById('interest-chips');
            if (chipContainer) chipContainer.innerHTML = communities.map(c => `<div class="interest-chip cursor-pointer border border-slate-700 bg-slate-800/50 rounded-full px-3 py-1.5 text-xs text-slate-400 hover:border-dz-primary transition select-none flex items-center gap-1.5" data-id="${c.id}" onclick="this.classList.toggle('selected'); this.classList.toggle('bg-dz-primary'); this.classList.toggle('text-white');"><i class="fa-solid ${c.icon}"></i> ${c.name}</div>`).join('');
        }

        function updateNavUI() {
            if (!state.currentUser) return;
            document.getElementById('nav-username').textContent = state.currentUser.name;
            document.getElementById('nav-avatar').src = state.currentUser.avatar;
            const postAvatar = document.getElementById('post-input-avatar');
            if(postAvatar) postAvatar.src = state.currentUser.avatar;

            const badge = document.getElementById('notif-badge');
            const unreadCount = state.notifications ? state.notifications.filter(n => !n.read).length : 0;
            if (badge) {
                if (unreadCount > 0) {
                    badge.classList.remove('hidden');
                    // Update the count if needed
                    if (unreadCount > 9) {
                        badge.textContent = '9+';
                    } else {
                        badge.textContent = unreadCount.toString();
                    }
                } else {
                    badge.classList.add('hidden');
                }
            }
            
            // Update mobile notification badge
            if (typeof updateMobileNotifBadge === 'function') updateMobileNotifBadge(unreadCount);
            
            // Update mobile nav avatar
            if (typeof updateMobileNavAvatar === 'function') updateMobileNavAvatar();

            // Update mobile messages badge
            const mobileMsgBadge = document.getElementById('mobile-msg-badge');
            if (mobileMsgBadge && state.friends) {
                const onlineCount = state.friends.length;
                if (onlineCount > 0) {
                    mobileMsgBadge.textContent = onlineCount > 9 ? '9+' : onlineCount.toString();
                    mobileMsgBadge.classList.remove('hidden');
                } else {
                    mobileMsgBadge.classList.add('hidden');
                }
            }

            // Load filter presets
            if (typeof loadFilterPresets === 'function') loadFilterPresets();
        }

        function renderUserRow(u, isMin) {
            return `<div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/40 transition group cursor-pointer user-row" onclick="openMiniProfile('${u.id}')"><div class="user-avatar-container shrink-0"><img src="${u.avatar}" class="w-9 h-9 rounded-full border border-slate-600"></div><div class="flex-1 min-w-0 sidebar-text"><p class="text-sm font-bold text-slate-200 truncate group-hover:text-white">${u.name}</p><p class="text-[10px] text-slate-500 truncate">${u.bio}</p></div></div>`;
        }

        // --- AUTH CONSTELLATION & PORTAL ENHANCEMENTS ---
        function initAuthConstellation() {
            const canvas = document.getElementById('auth-constellation-canvas');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            let width, height;
            let animationFrameId;
            const particles = [];
            const particleCount = 45;
            const mouse = { x: null, y: null, radius: 140 };

            function resize() {
                if (!canvas.parentElement) return;
                width = canvas.width = window.innerWidth;
                height = canvas.height = window.innerHeight;
            }
            resize();
            window.addEventListener('resize', resize);

            window.addEventListener('mousemove', (e) => {
                mouse.x = e.clientX;
                mouse.y = e.clientY;
            });
            window.addEventListener('mouseout', () => {
                mouse.x = null;
                mouse.y = null;
            });

            class Node {
                constructor() {
                    this.x = Math.random() * width;
                    this.y = Math.random() * height;
                    this.vx = (Math.random() - 0.5) * 0.6;
                    this.vy = (Math.random() - 0.5) * 0.6;
                    this.radius = Math.random() * 2 + 1.2;
                    const colors = ['#10b981', '#275c6d', '#006233', '#38bdf8', '#fbbf24'];
                    this.color = colors[Math.floor(Math.random() * colors.length)];
                    this.pulse = Math.random() * Math.PI;
                }

                update() {
                    this.x += this.vx;
                    this.y += this.vy;
                    this.pulse += 0.03;

                    if (this.x < 0 || this.x > width) this.vx *= -1;
                    if (this.y < 0 || this.y > height) this.vy *= -1;

                    if (mouse.x !== null && mouse.y !== null) {
                        const dx = mouse.x - this.x;
                        const dy = mouse.y - this.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < mouse.radius) {
                            const force = (mouse.radius - dist) / mouse.radius;
                            this.x -= (dx / dist) * force * 2.2;
                            this.y -= (dy / dist) * force * 2.2;
                        }
                    }
                }

                draw() {
                    const currentRadius = this.radius + Math.sin(this.pulse) * 0.5;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, Math.max(0.8, currentRadius), 0, Math.PI * 2);
                    ctx.fillStyle = this.color;
                    ctx.shadowBlur = 8;
                    ctx.shadowColor = this.color;
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
            }

            for (let i = 0; i < particleCount; i++) {
                particles.push(new Node());
            }

            function animate() {
                const authView = document.getElementById('auth-view');
                if (authView && authView.classList.contains('hidden-section')) {
                    animationFrameId = requestAnimationFrame(animate);
                    return;
                }

                ctx.clearRect(0, 0, width, height);

                const isLight = document.body.classList.contains('light-mode');
                const maxDist = 130;

                for (let i = 0; i < particles.length; i++) {
                    particles[i].update();
                    particles[i].draw();

                    for (let j = i + 1; j < particles.length; j++) {
                        const dx = particles[i].x - particles[j].x;
                        const dy = particles[i].y - particles[j].y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < maxDist) {
                            const alpha = (1 - dist / maxDist) * (isLight ? 0.2 : 0.28);
                            ctx.beginPath();
                            ctx.moveTo(particles[i].x, particles[i].y);
                            ctx.lineTo(particles[j].x, particles[j].y);
                            ctx.strokeStyle = isLight ? `rgba(39, 92, 109, ${alpha})` : `rgba(16, 185, 129, ${alpha})`;
                            ctx.lineWidth = 0.85;
                            ctx.stroke();
                        }
                    }
                }

                animationFrameId = requestAnimationFrame(animate);
            }
            animate();
        }

        function fillPersona(username, password) {
            const emailInput = document.getElementById('login-email');
            const passInput = document.getElementById('login-password');
            if (!emailInput || !passInput) return;

            emailInput.value = '';
            passInput.value = '';

            let i = 0;
            const speed = 15;
            function typeUser() {
                if (i < username.length) {
                    emailInput.value += username.charAt(i);
                    i++;
                    setTimeout(typeUser, speed);
                } else {
                    passInput.value = password;
                    if (window._checkSmartLogin) window._checkSmartLogin();
                    if (typeof showToast === 'function') {
                        showToast(`⚡ Fast-Pass active: ${username}! Entering Douroob...`, 'info');
                    }
                    setTimeout(() => {
                        const form = document.getElementById('login-form');
                        if (form) {
                            form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                        }
                    }, 300);
                }
            }
            typeUser();
        }

        function initCapsLockDetector() {
            const passInput = document.getElementById('login-password');
            const warning = document.getElementById('capslock-warning');
            if (!passInput || !warning) return;

            passInput.addEventListener('keyup', (e) => {
                if (e.getModifierState && e.getModifierState('CapsLock')) {
                    warning.style.display = 'inline-flex';
                } else {
                    warning.style.display = 'none';
                }
            });
        }

        function initSmartLoginDetector() {
            const input = document.getElementById('login-email');
            const badge = document.getElementById('smart-user-detected');
            const avatar = document.getElementById('smart-avatar');
            const name = document.getElementById('smart-name');
            const role = document.getElementById('smart-role');

            if (!input || !badge) return;

            function checkUser() {
                const val = input.value.trim().toLowerCase();
                if (!val || val.length < 2) {
                    badge.classList.add('hidden-section');
                    badge.style.display = 'none';
                    return;
                }

                const usersList = (window.state && window.state.users) ? window.state.users : [];
                const user = usersList.find(u => 
                    (u.username && u.username.toLowerCase() === val) ||
                    (u.email && u.email.toLowerCase() === val) ||
                    (u.name && u.name.toLowerCase() === val)
                );

                if (user) {
                    if (avatar) avatar.src = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=275c6d&color=fff`;
                    if (name) name.textContent = user.name;
                    if (role) {
                        if (user.id === 'neochipclub' || user.id === 'founder1' || user.id === 'founder2') {
                            role.textContent = 'Founder • NeoChip Club';
                        } else if (user.id === 'admin') {
                            role.textContent = 'Platform Moderator';
                        } else {
                            role.textContent = user.bio ? user.bio.slice(0, 26) : 'Community Member';
                        }
                    }
                    badge.classList.remove('hidden-section');
                    badge.style.display = 'flex';
                } else {
                    badge.classList.add('hidden-section');
                    badge.style.display = 'none';
                }
            }

            input.addEventListener('input', checkUser);
            input.addEventListener('change', checkUser);
            window._checkSmartLogin = checkUser;
        }

        // Initialize detectors on ready
        setTimeout(() => {
            initCapsLockDetector();
            initSmartLoginDetector();
        }, 150);

        // Expose UI helpers globally
        if (typeof window !== 'undefined') {
            window.showToast = showToast;
            window.showNotification = showNotification;
            window.toggleTheme = toggleTheme;
            window.initThemePersistence = initThemePersistence;
            window.initLazyImages = initLazyImages;
            window.initSwipeGestures = initSwipeGestures;
            window.updateNavUI = updateNavUI;
            window.renderUserRow = renderUserRow;
            window.formatNumber = formatNumber;
            window.toggleMinistries = toggleMinistries;
            window.toggleGroups = toggleGroups;
            window.openFullChat = openFullChat;
            window.closeFullChat = closeFullChat;
            window.openFCActive = openFCActive;
            window.closeFCActive = closeFCActive;
            window.submitFCForm = submitFCForm;
            window.openGroupInfo = openGroupInfo;
            window.closeGroupInfo = closeGroupInfo;
            window.openCommunityLockModal = openCommunityLockModal;
            window.closeCommunityLockModal = closeCommunityLockModal;
            window.checkCommunityMembership = checkCommunityMembership;
            window.initAuthConstellation = initAuthConstellation;
            window.fillPersona = fillPersona;
            window.initCapsLockDetector = initCapsLockDetector;
            window.initSmartLoginDetector = initSmartLoginDetector;
        }


    
