marked.setOptions({ breaks: true, gfm: true });

        if (!window.DOUROOB_KNOWLEDGE) {
            window.DOUROOB_KNOWLEDGE = {
                ar: 'أنت دروبوت، المساعد الذكي لمنصة دروب / نادي NeoChip Club. اشرح دروب كبوصلة رقمية تربط الناس عبر المهارات والمعرفة والمشاريع والفرص. لا تخترع تفاصيل.',
                en: 'You are DourooBot, assistant for Douroob/NeoChip Club. Explain Douroob as a digital compass connecting people through skills, knowledge, projects and opportunities. Do not invent details.'
            };
        }

        const I18N = {
            ar: {
                pageTitle: "دروبوت | DourooBot AI Workspace",
                brandTitle: "دروبوت",
                brandSub: "| DourooBot",
                subtitle: "المساعد الذكي لملتقى المواهب الجزائرية | DZ Young Leaders",
                inputPlaceholder: "اسأل دروبوت عن مشروع دروب ونادي NeoChip...",
                micListeningPlaceholder: "🎤 جاري الاستماع... تحدث الآن",
                micTooltip: "تحدث صوتياً (تحويل الصوت إلى نص)",
                micNotSupported: "عذراً، متصفحك لا يدعم التعرف الصوتي المباشر.",
                voiceAutoEnabledText: "الصوت: مفعل",
                voiceAutoDisabledText: "الصوت: معطل",
                voiceToggleTooltip: "تبديل الرد الصوتي التلقائي",
                newChatText: "محادثة جديدة",
                untitledChat: "محادثة جديدة",
                welcomeHeadline: "كيف يمكن لـ دروبوت مساعدتك اليوم؟",
                welcomeSubline: "اختر من الأسئلة المقترحة أو اكتب سؤالك في الأسفل مباشرة:",
                footerRights: "جميع الحقوق محفوظة (All Rights Reserved).",
                copyTooltip: "نسخ النص",
                copiedText: "تم النسخ!",
                clearChatTooltip: "حذف هذه المحادثة",
                tourTooltip: "دليل البدء والمعلومات",
                welcomeModalBadge: "برعاية وزارة الشباب والمجلس الأعلى للشباب | DZ Young Leaders",
                welcomeModalTitle: "مرحباً بك في دروبوت!",
                welcomeModalTagline: "المساعد الذكي لشباب ومبدعي الجزائر | ابتكار نادي NeoChip Club",
                welcomeModalDesc: "دروبوت (DourooBot) هو المساعد الذكي المطور والمملوك رسمياً لنادي **NeoChip Club** برؤية المؤسس **جابر لوحايدية (Djaber Louhaidia)**، والجهة المطورة للثلاثية الابتكارية الفائزة بالكامل في البرنامج الوطني **DZ Young Leaders**: **دروب (Douroob)**، **يقين (Yaqeen)**، و**مُبادِر (Mubadir)** برعاية وزارة الشباب والمجلس الأعلى للشباب.",
                modalStartBtn: "ابدأ الآن واستكشف دروبوت",
                clearTitle: "حذف المحادثة",
                clearDesc: "هل أنت متأكد من حذف هذه المحادثة الحالية؟ لا يمكن استرجاعها بعد الحذف.",
                clearCancel: "إلغاء",
                clearConfirm: "نعم، حذف",
                speakingText: "جاري نطق الإجابة...",
                speakingStop: "إيقاف",
                searchPlaceholder: "بحث في سجل المحادثات...",
                systemPrompt: window.DOUROOB_KNOWLEDGE.ar
            },
            en: {
                pageTitle: "DourooBot | AI Workspace",
                brandTitle: "DourooBot",
                brandSub: "| دروبوت",
                subtitle: "The AI Assistant for Algerian Talent Hub | DZ Young Leaders",
                inputPlaceholder: "Ask DourooBot anything about Douroob, Yaqeen, Mubadir & NeoChip Club...",
                micListeningPlaceholder: "🎤 Listening... speak now",
                micTooltip: "Speak via Microphone (Voice-to-Text)",
                micNotSupported: "Speech recognition is not supported in this browser.",
                voiceAutoEnabledText: "Voice: On",
                voiceAutoDisabledText: "Voice: Off",
                voiceToggleTooltip: "Toggle Automatic Voice Replies",
                newChatText: "New Chat",
                untitledChat: "New Chat",
                welcomeHeadline: "How can DourooBot help you today?",
                welcomeSubline: "Pick a suggested topic or start typing your inquiry below:",
                footerRights: "All Rights Reserved.",
                copyTooltip: "Copy text",
                copiedText: "Copied!",
                clearChatTooltip: "Delete this conversation",
                tourTooltip: "Getting Started & Info",
                welcomeModalBadge: "Sponsored by Ministry of Youth & CSJ | DZ Young Leaders",
                welcomeModalTitle: "Welcome to DourooBot!",
                welcomeModalTagline: "The Smart AI Assistant for Algerian Creators | Powered by NeoChip Club",
                welcomeModalDesc: "DourooBot is the official AI Assistant powered by **NeoChip Club** and visionary founder **Djaber Louhaidia (جابر لوحايدية)**, the creators behind the 3 winning projects in **DZ Young Leaders**: **Douroob**, **Yaqeen**, and **Mubadir**, officially endorsed by the Ministry of Youth & CSJ.",
                modalStartBtn: "Get Started & Explore DourooBot",
                clearTitle: "Delete Conversation",
                clearDesc: "Are you sure you want to delete this current chat session? This action cannot be undone.",
                clearCancel: "Cancel",
                clearConfirm: "Yes, Delete",
                speakingText: "DourooBot is speaking...",
                speakingStop: "Stop",
                searchPlaceholder: "Search conversations...",
                systemPrompt: window.DOUROOB_KNOWLEDGE.en
            }
        };

        let currentLang = 'ar';
        let modalSelectedLang = 'ar';
        let sessions = [];
        let currentSessionId = null;
        let isAutoVoiceEnabled = false;
        let isSpeechRecognitionActive = false;
        let speechRecognitionInstance = null;
        let currentSpeakingBtn = null;
        let currentAudioPlayer = null;
        let speechCancellationToken = 0;

        const groqApiKey = window.DOUROOB_CONFIG.groqApiKey;
        const groqChatModelName = window.DOUROOB_CONFIG.groqChatModel;
        const groqTtsModel = window.DOUROOB_CONFIG.groqTtsModel;
        let selectedOrpheusVoice = localStorage.getItem('douroob_orpheus_voice') || window.DOUROOB_CONFIG.defaultVoice;

        const voiceLabels = {
            abdullah: "جابر ★",
            aisha: "هديل ★",
            fahad: "عبد الله",
            noura: "عبير",
            sultan: "حي الدين",
            lulwa: "ريان"
        };

        const htmlElement = document.documentElement;
        const pageTitle = document.getElementById('page-title');
        const activeSessionTitleEl = document.getElementById('active-session-title');
        const activeVoiceBadge = document.getElementById('active-voice-badge');
        const messagesContainer = document.getElementById('messages-container');
        const welcomeChipsContainer = document.getElementById('welcome-chips-container');
        const chatForm = document.getElementById('chat-form');
        const userInput = document.getElementById('user-input');
        const sendButton = document.getElementById('send-button');
        const micButton = document.getElementById('mic-button');
        const voiceToggleBtn = document.getElementById('voice-toggle-btn');
        const voiceToggleIcon = document.getElementById('voice-toggle-icon');
        const voiceToggleText = document.getElementById('voice-toggle-text');
        const speakingBanner = document.getElementById('speaking-banner');
        const sessionsListContainer = document.getElementById('sessions-list-container');
        const appSidebar = document.getElementById('app-sidebar');
        const sidebarBackdrop = document.getElementById('sidebar-backdrop');
        const welcomeOverlay = document.getElementById('welcome-modal-overlay');
        const confirmOverlay = document.getElementById('confirm-modal-overlay');
        const mobileActionsDropdown = document.getElementById('mobile-actions-dropdown');

        function toggleSidebar(forceState) {
            const isMobile = window.innerWidth < 768;

            if (isMobile) {
                const isCurrentlyOpen = appSidebar.classList.contains('translate-x-0') || appSidebar.classList.contains('rtl:translate-x-0');
                const shouldOpen = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;

                if (shouldOpen) {
                    appSidebar.classList.remove('-translate-x-full', 'rtl:translate-x-full');
                    appSidebar.classList.add('translate-x-0', 'rtl:translate-x-0');
                    sidebarBackdrop.classList.remove('hidden');
                    requestAnimationFrame(() => {
                        sidebarBackdrop.classList.remove('opacity-0');
                    });
                } else {
                    appSidebar.classList.remove('translate-x-0', 'rtl:translate-x-0');
                    appSidebar.classList.add('-translate-x-full', 'rtl:translate-x-full');
                    sidebarBackdrop.classList.add('opacity-0');
                    setTimeout(() => {
                        if (sidebarBackdrop.classList.contains('opacity-0')) {
                            sidebarBackdrop.classList.add('hidden');
                        }
                    }, 300);
                }
            } else {
                appSidebar.classList.toggle('md:hidden');
            }
        }

        function toggleMobileActionsMenu() {
            if (!mobileActionsDropdown) return;
            mobileActionsDropdown.classList.toggle('hidden');
        }

        function closeMobileActionsMenu() {
            if (!mobileActionsDropdown) return;
            mobileActionsDropdown.classList.add('hidden');
        }

        document.addEventListener('click', (e) => {
            const btn = document.getElementById('mobile-more-btn');
            if (mobileActionsDropdown && !mobileActionsDropdown.classList.contains('hidden')) {
                if (!mobileActionsDropdown.contains(e.target) && !btn?.contains(e.target)) {
                    closeMobileActionsMenu();
                }
            }
        });

        function createNewSessionObject() {
            return {
                id: 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                title: I18N[currentLang].untitledChat,
                timestamp: Date.now(),
                messages: []
            };
        }

        function loadSessionsFromStorage() {
            try {
                const stored = localStorage.getItem('douroob_sessions_v2');
                if (stored) {
                    sessions = JSON.parse(stored);
                }
            } catch (e) {
                sessions = [];
            }

            if (!Array.isArray(sessions) || sessions.length === 0) {
                startNewChatSession(false);
            } else {
                const lastActiveId = localStorage.getItem('douroob_active_session_id');
                const exists = sessions.find(s => s.id === lastActiveId);
                currentSessionId = exists ? lastActiveId : sessions[0].id;
                renderActiveSession();
                renderSessionsList();
            }
        }

        function saveSessionsToStorage() {
            try {
                localStorage.setItem('douroob_sessions_v2', JSON.stringify(sessions));
                if (currentSessionId) {
                    localStorage.setItem('douroob_active_session_id', currentSessionId);
                }
            } catch (e) {
                console.warn('Storage save failed:', e);
            }
        }

        function getCurrentSession() {
            let session = sessions.find(s => s.id === currentSessionId);
            if (!session) {
                session = createNewSessionObject();
                sessions.unshift(session);
                currentSessionId = session.id;
                saveSessionsToStorage();
            }
            return session;
        }

        function startNewChatSession(shouldSave = true) {
            stopSpeech();
            const newSession = createNewSessionObject();
            sessions.unshift(newSession);
            currentSessionId = newSession.id;
            if (shouldSave) saveSessionsToStorage();
            renderActiveSession();
            renderSessionsList();
            if (window.innerWidth < 768) {
                toggleSidebar(false);
            }
        }

        function switchSession(sessionId) {
            if (sessionId === currentSessionId) {
                if (window.innerWidth < 768) toggleSidebar(false);
                return;
            }
            stopSpeech();
            currentSessionId = sessionId;
            localStorage.setItem('douroob_active_session_id', currentSessionId);
            renderActiveSession();
            renderSessionsList();
            if (window.innerWidth < 768) {
                toggleSidebar(false);
            }
        }

        function renderActiveSession() {
            const session = getCurrentSession();
            activeSessionTitleEl.textContent = session.title || I18N[currentLang].untitledChat;
            messagesContainer.innerHTML = '';

            if (!session.messages || session.messages.length === 0) {
                welcomeChipsContainer.classList.remove('hidden');
                messagesContainer.appendChild(welcomeChipsContainer);
            } else {
                welcomeChipsContainer.classList.add('hidden');
                session.messages.forEach(msg => {
                    const isUser = msg.role === 'user';
                    const el = createMessageElement(msg.content, isUser);
                    messagesContainer.appendChild(el);
                });
                scrollToBottom();
            }
        }

        function renderSessionsList(filterText = '') {
            sessionsListContainer.innerHTML = '';
            const query = (filterText || '').trim().toLowerCase();
            const filtered = query 
                ? sessions.filter(s => (s.title || '').toLowerCase().includes(query))
                : sessions;

            if (filtered.length === 0) {
                const emptyEl = document.createElement('div');
                emptyEl.className = 'p-3 text-center text-xs text-gray-400';
                emptyEl.textContent = currentLang === 'ar' ? 'لا توجد محادثات' : 'No chats found';
                sessionsListContainer.appendChild(emptyEl);
                return;
            }

            filtered.forEach(session => {
                const isActive = session.id === currentSessionId;
                const item = document.createElement('div');
                item.className = `group flex items-center justify-between p-2 sm:p-2.5 rounded-xl cursor-pointer transition-all ${
                    isActive 
                        ? 'bg-douroob-accent/20 border border-douroob-accent/40 text-white shadow-sm' 
                        : 'hover:bg-white/5 text-gray-300 hover:text-white border border-transparent'
                }`;
                item.onclick = () => switchSession(session.id);

                const leftCol = document.createElement('div');
                leftCol.className = 'flex items-center gap-2 min-w-0 flex-1';

                const icon = document.createElement('i');
                icon.className = `fa-regular fa-message text-xs shrink-0 ${isActive ? 'text-douroob-accent' : 'text-gray-400'}`;
                leftCol.appendChild(icon);

                const titleSpan = document.createElement('span');
                titleSpan.className = 'text-xs truncate font-medium';
                titleSpan.textContent = session.title || I18N[currentLang].untitledChat;
                leftCol.appendChild(titleSpan);

                item.appendChild(leftCol);

                const delBtn = document.createElement('button');
                delBtn.className = 'w-6 h-6 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 flex items-center justify-center transition shrink-0';
                delBtn.title = currentLang === 'ar' ? 'حذف' : 'Delete';
                delBtn.innerHTML = '<i class="fa-solid fa-trash-can text-[10px]"></i>';
                delBtn.onclick = (e) => {
                    e.stopPropagation();
                    deleteSpecificSession(session.id);
                };
                item.appendChild(delBtn);

                sessionsListContainer.appendChild(item);
            });
        }

        function filterSessionsList(query) {
            renderSessionsList(query);
        }

        function deleteSpecificSession(sessionId) {
            sessions = sessions.filter(s => s.id !== sessionId);
            if (sessions.length === 0) {
                startNewChatSession();
            } else if (sessionId === currentSessionId) {
                currentSessionId = sessions[0].id;
                renderActiveSession();
            }
            saveSessionsToStorage();
            renderSessionsList();
        }

        function openClearModal() {
            confirmOverlay.classList.remove('pointer-events-none');
            confirmOverlay.classList.add('opacity-100');
        }

        function closeClearModal() {
            confirmOverlay.classList.remove('opacity-100');
            confirmOverlay.classList.add('pointer-events-none');
        }

        function executeDeleteCurrentSession() {
            if (currentSessionId) {
                deleteSpecificSession(currentSessionId);
            }
            closeClearModal();
        }

        function exportChatAsTxt() {
            const session = getCurrentSession();
            if (!session || !session.messages || session.messages.length === 0) {
                alertUserNotice(currentLang === 'ar' ? 'المحادثة فارغة للتصدير.' : 'Chat is empty.');
                return;
            }

            let txtContent = `DourooBot AI Assistant - Conversation Export\n`;
            txtContent += `Session: ${session.title || 'Untitled'}\n`;
            txtContent += `Date: ${new Date(session.timestamp).toLocaleString()}\n`;
            txtContent += `--------------------------------------------------\n\n`;

            session.messages.forEach(msg => {
                const sender = msg.role === 'user' ? 'User' : 'DourooBot';
                txtContent += `[${sender}]:\n${msg.content}\n\n`;
            });

            const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `DourooBot_${(session.title || 'chat').replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, '_').slice(0, 20)}_${Date.now()}.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        function exportChatAsPdf() {
            const session = getCurrentSession();
            if (!session || !session.messages || session.messages.length === 0) {
                alertUserNotice(currentLang === 'ar' ? 'المحادثة فارغة للطباعة.' : 'Chat is empty.');
                return;
            }

            const printDate = document.getElementById('print-date');
            if (printDate) {
                printDate.textContent = new Date().toLocaleString();
            }
            window.print();
        }

        function usePromptChip(text) {
            if (!text) return;
            userInput.value = text.trim();
            chatForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }

        function copyToClipboard(text, buttonElement) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                const orig = buttonElement.innerHTML;
                buttonElement.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i>';
                setTimeout(() => buttonElement.innerHTML = orig, 1800);
            } catch (e) {}
            document.body.removeChild(textarea);
        }

        function createMessageElement(text, isUser) {
            const wrapper = document.createElement('div');
            wrapper.className = `message-enter flex items-start gap-2 sm:gap-3.5 w-full max-w-[96%] sm:max-w-[85%] ${
                isUser ? 'self-end flex-row-reverse' : 'self-start flex-row'
            }`;

            const icon = document.createElement('div');
            icon.className = `w-7 h-7 sm:w-9 sm:h-9 rounded-xl shrink-0 overflow-hidden flex items-center justify-center shadow-md mt-0.5 border border-white/10 ${
                isUser ? 'bg-gradient-to-tr from-douroob-primary to-douroob-dark text-white' : 'bg-slate-900/80 p-1'
            }`;
            icon.innerHTML = isUser 
                ? '<i class="fa-solid fa-user text-xs"></i>' 
                : '<img src="../../assets/DourooBot/logo.png" alt="Douroob" class="w-full h-full object-contain">';

            const bubble = document.createElement('div');
            bubble.className = `p-3 sm:p-4 rounded-2xl text-[13px] sm:text-sm leading-relaxed shadow-lg relative min-w-0 max-w-full overflow-hidden ${
                isUser ? 'glass-message-user text-right font-medium' : 'glass-message-bot markdown-content text-left rtl:text-right'
            }`;

            if (isUser) {
                bubble.textContent = text;
            } else {
                const contentDiv = document.createElement('div');
                contentDiv.innerHTML = marked.parse(text);
                bubble.appendChild(contentDiv);

                const actionContainer = document.createElement('div');
                actionContainer.className = "flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-white/10 text-[10px] text-gray-400 no-print";

                const leftBadge = document.createElement('span');
                leftBadge.className = "flex items-center gap-1 opacity-70 text-[9px] text-douroob-light";
                leftBadge.innerHTML = '<i class="fa-solid fa-bolt-lightning text-douroob-accent text-[8px]"></i><span>DourooBot</span>';
                actionContainer.appendChild(leftBadge);

                const buttonsRow = document.createElement('div');
                buttonsRow.className = "flex items-center gap-1.5";

                const speakBtn = document.createElement('button');
                speakBtn.className = "speak-btn w-6 h-6 flex items-center justify-center rounded-lg bg-black/30 hover:bg-black/50 text-gray-300 hover:text-douroob-accent transition border border-white/10 text-[10px] active:scale-95";
                speakBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
                speakBtn.title = "استماع صوتياً";
                speakBtn.onclick = () => speakText(text, speakBtn);
                buttonsRow.appendChild(speakBtn);

                const copyBtn = document.createElement('button');
                copyBtn.className = "copy-btn w-6 h-6 flex items-center justify-center rounded-lg bg-black/30 hover:bg-black/50 text-gray-300 hover:text-white transition border border-white/10 text-[10px] active:scale-95";
                copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
                copyBtn.title = "نسخ النص";
                copyBtn.onclick = () => copyToClipboard(text, copyBtn);
                buttonsRow.appendChild(copyBtn);

                actionContainer.appendChild(buttonsRow);
                bubble.appendChild(actionContainer);
            }

            wrapper.appendChild(icon);
            wrapper.appendChild(bubble);
            return wrapper;
        }

        function scrollToBottom() {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }

        function showTypingIndicator() {
            const wrapper = document.createElement('div');
            wrapper.id = 'typing-indicator';
            wrapper.className = 'message-enter flex items-start gap-2 sm:gap-3.5 w-full max-w-[92%] sm:max-w-[85%] self-start flex-row';

            const icon = document.createElement('div');
            icon.className = 'w-7 h-7 sm:w-9 sm:h-9 rounded-xl shrink-0 overflow-hidden flex items-center justify-center shadow-md mt-0.5 border border-white/10 bg-slate-900/80 p-1';
            icon.innerHTML = '<img src="../../assets/DourooBot/logo.png" alt="Douroob" class="w-full h-full object-contain">';

            const bubble = document.createElement('div');
            bubble.className = 'glass-message-bot p-3 sm:p-4 rounded-2xl shadow-md flex items-center h-[42px] sm:h-[48px]';

            const indicator = document.createElement('div');
            indicator.className = 'typing-indicator';
            indicator.innerHTML = '<span></span><span></span><span></span>';

            bubble.appendChild(indicator);
            wrapper.appendChild(icon);
            wrapper.appendChild(bubble);

            messagesContainer.appendChild(wrapper);
            scrollToBottom();
        }

        function removeTypingIndicator() {
            const indicator = document.getElementById('typing-indicator');
            if (indicator) indicator.remove();
        }

        function alertUserNotice(msg) {
            const notice = document.createElement('div');
            notice.className = 'fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900/95 border border-douroob-accent text-douroob-light text-xs shadow-2xl backdrop-blur-md flex items-center gap-2 message-enter';
            notice.innerHTML = `<i class="fa-solid fa-circle-exclamation text-douroob-accent"></i><span>${msg}</span>`;
            document.body.appendChild(notice);
            setTimeout(() => {
                notice.style.opacity = '0';
                notice.style.transition = 'opacity 0.3s ease';
                setTimeout(() => notice.remove(), 300);
            }, 2500);
        }

        function updateUIForLanguage(lang) {
            const data = I18N[lang];
            currentLang = lang;

            if (lang === 'ar') {
                htmlElement.setAttribute('dir', 'rtl');
                htmlElement.setAttribute('lang', 'ar');
                document.body.classList.remove('font-en');
                document.body.classList.add('font-ar');
            } else {
                htmlElement.setAttribute('dir', 'ltr');
                htmlElement.setAttribute('lang', 'en');
                document.body.classList.remove('font-ar');
                document.body.classList.add('font-en');
            }

            pageTitle.textContent = data.pageTitle;
            userInput.placeholder = data.inputPlaceholder;
            document.getElementById('new-chat-text').textContent = data.newChatText;
            document.getElementById('welcome-headline').textContent = data.welcomeHeadline;
            document.getElementById('welcome-subline').textContent = data.welcomeSubline;
            document.getElementById('session-search-input').placeholder = data.searchPlaceholder;
            document.getElementById('clear-btn').title = data.clearChatTooltip;

            // Update starter prompt chips text
            const chip1El = document.getElementById('chip-1-text');
            const chip2El = document.getElementById('chip-2-text');
            const chip3El = document.getElementById('chip-3-text');
            const chip4El = document.getElementById('chip-4-text');
            if (chip1El) chip1El.textContent = data.chip1;
            if (chip2El) chip2El.textContent = data.chip2;
            if (chip3El) chip3El.textContent = data.chip3;
            if (chip4El) chip4El.textContent = data.chip4;

            const langBtnAr = document.getElementById('lang-btn-ar');
            const langBtnEn = document.getElementById('lang-btn-en');
            if (lang === 'ar') {
                langBtnAr.className = "px-2 py-1 text-xs font-bold rounded-lg transition bg-douroob-accent text-douroob-dark shadow";
                langBtnEn.className = "px-2 py-1 text-xs font-bold rounded-lg transition text-gray-300 hover:text-white";
            } else {
                langBtnEn.className = "px-2 py-1 text-xs font-bold rounded-lg transition bg-douroob-accent text-douroob-dark shadow";
                langBtnAr.className = "px-2 py-1 text-xs font-bold rounded-lg transition text-gray-300 hover:text-white";
            }

            document.getElementById('modal-badge').textContent = data.welcomeModalBadge;
            document.getElementById('modal-title').textContent = data.welcomeModalTitle;
            document.getElementById('modal-tagline').textContent = data.welcomeModalTagline;
            document.getElementById('modal-desc').innerHTML = marked.parse(data.welcomeModalDesc);
            document.getElementById('start-btn-text').textContent = data.modalStartBtn;

            document.getElementById('clear-dialog-title').textContent = data.clearTitle;
            document.getElementById('clear-dialog-desc').textContent = data.clearDesc;
            document.getElementById('clear-dialog-cancel').textContent = data.clearCancel;
            document.getElementById('clear-dialog-confirm').textContent = data.clearConfirm;

            document.getElementById('speaking-banner-text').textContent = data.speakingText;
            document.getElementById('speaking-stop-text').textContent = data.speakingStop;

            updateVoiceToggleUI();
            updateVoicePersonaBadge();
        }

        function setLanguage(lang) {
            if (lang === currentLang) return;
            updateUIForLanguage(lang);
            selectModalLanguage(lang);
            localStorage.setItem('douroob_preferred_lang', lang);
            renderSessionsList();
        }

        function selectModalLanguage(lang) {
            modalSelectedLang = lang;
            const cardAr = document.getElementById('modal-lang-card-ar');
            const cardEn = document.getElementById('modal-lang-card-en');
            const checkAr = document.getElementById('check-icon-ar');
            const checkEn = document.getElementById('check-icon-en');

            if (lang === 'ar') {
                cardAr.className = "group relative rounded-2xl p-3 border text-right transition bg-douroob-accent/15 border-douroob-accent ring-2 ring-douroob-accent/60 flex flex-col justify-between h-20 sm:h-24 cursor-pointer";
                checkAr.classList.remove('hidden');
                checkAr.classList.add('flex');

                cardEn.className = "group relative rounded-2xl p-3 border text-left transition bg-white/5 border-white/10 hover:border-douroob-accent/50 flex flex-col justify-between h-20 sm:h-24 cursor-pointer";
                checkEn.classList.add('hidden');
                checkEn.classList.remove('flex');
            } else {
                cardEn.className = "group relative rounded-2xl p-3 border text-left transition bg-douroob-accent/15 border-douroob-accent ring-2 ring-douroob-accent/60 flex flex-col justify-between h-20 sm:h-24 cursor-pointer";
                checkEn.classList.remove('hidden');
                checkEn.classList.add('flex');

                cardAr.className = "group relative rounded-2xl p-3 border text-right transition bg-white/5 border-white/10 hover:border-douroob-accent/50 flex flex-col justify-between h-20 sm:h-24 cursor-pointer";
                checkAr.classList.add('hidden');
                checkAr.classList.remove('flex');
            }
        }

        function openWelcomeModal(canClose = true) {
            selectModalLanguage(currentLang);
            const closeBtn = document.getElementById('modal-close-btn');
            if (closeBtn) {
                if (canClose) closeBtn.classList.remove('hidden');
                else closeBtn.classList.add('hidden');
            }
            welcomeOverlay.classList.remove('pointer-events-none');
            welcomeOverlay.classList.add('opacity-100');
        }

        function closeWelcomeModal() {
            welcomeOverlay.classList.remove('opacity-100');
            welcomeOverlay.classList.add('pointer-events-none');
        }

        function confirmOnboarding() {
            setLanguage(modalSelectedLang);
            localStorage.setItem('douroob_has_visited', 'true');
            closeWelcomeModal();
            if (window.innerWidth >= 768) userInput.focus();
        }

        function updateVoicePersonaBadge() {
            if (activeVoiceBadge) {
                activeVoiceBadge.textContent = voiceLabels[selectedOrpheusVoice] || "جابر ★";
            }
        }

        function updateVoiceToggleUI() {
            const data = I18N[currentLang];
            if (!voiceToggleBtn || !voiceToggleIcon || !voiceToggleText) return;

            if (isAutoVoiceEnabled) {
                voiceToggleIcon.className = "fa-solid fa-volume-high text-douroob-accent text-xs";
                voiceToggleText.textContent = data.voiceAutoEnabledText;
                voiceToggleBtn.classList.remove('bg-white/5', 'text-gray-300');
                voiceToggleBtn.classList.add('bg-douroob-accent/20', 'text-douroob-light', 'border-douroob-accent/40');
            } else {
                voiceToggleIcon.className = "fa-solid fa-volume-xmark text-gray-400 text-xs";
                voiceToggleText.textContent = data.voiceAutoDisabledText;
                voiceToggleBtn.classList.remove('bg-douroob-accent/20', 'text-douroob-light', 'border-douroob-accent/40');
                voiceToggleBtn.classList.add('bg-white/5', 'text-gray-300');
            }

            const modalCheck = document.getElementById('modal-voice-checkbox');
            if (modalCheck) modalCheck.checked = isAutoVoiceEnabled;
        }

        function toggleAutoVoice() {
            isAutoVoiceEnabled = !isAutoVoiceEnabled;
            localStorage.setItem('douroob_auto_voice', isAutoVoiceEnabled ? 'true' : 'false');
            updateVoiceToggleUI();
            if (!isAutoVoiceEnabled) stopSpeech();
        }

        function handleModalVoiceToggle(checked) {
            isAutoVoiceEnabled = checked;
            localStorage.setItem('douroob_auto_voice', isAutoVoiceEnabled ? 'true' : 'false');
            updateVoiceToggleUI();
        }

        function setOrpheusVoice(voice) {
            selectedOrpheusVoice = voice;
            localStorage.setItem('douroob_orpheus_voice', voice);
            updateVoicePersonaBadge();
        }

        function cleanTextForSpeech(rawMarkdown) {
            if (!rawMarkdown) return "";
            return rawMarkdown
                .replace(/<think>[\s\S]*?<\/think>/gi, '')
                .replace(/https?:\/\/\S+/gi, '')
                .replace(/[*_#`~>]/g, '')
                .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
                .replace(/[-+*]\s+/g, '')
                .replace(/\n+/g, '. ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function chunkTextForSpeech(text, maxChars = 180) {
            const sentences = text.match(/[^.!?،؟\n]+[.!?،؟\n]*/g) || [text];
            const chunks = [];
            let current = "";

            for (const sentence of sentences) {
                const trimmed = sentence.trim();
                if (!trimmed) continue;
                if ((current + " " + trimmed).trim().length <= maxChars) {
                    current = (current + " " + trimmed).trim();
                } else {
                    if (current) chunks.push(current);
                    if (trimmed.length <= maxChars) {
                        current = trimmed;
                    } else {
                        const words = trimmed.split(/\s+/);
                        current = "";
                        for (const word of words) {
                            if ((current + " " + word).trim().length <= maxChars) {
                                current = (current + " " + word).trim();
                            } else {
                                if (current) chunks.push(current);
                                current = word;
                            }
                        }
                    }
                }
            }
            if (current) chunks.push(current);
            return chunks.slice(0, 3);
        }

        async function playGroqOrpheusTts(textToSpeak) {
            const thisToken = ++speechCancellationToken;
            const chunks = chunkTextForSpeech(textToSpeak, 180);
            if (chunks.length === 0) return;

            for (let i = 0; i < chunks.length; i++) {
                if (speechCancellationToken !== thisToken) break;

                const response = await fetch(window.DOUROOB_CONFIG.groqTtsUrl, {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${groqApiKey}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        model: groqTtsModel,
                        input: chunks[i],
                        voice: selectedOrpheusVoice,
                        response_format: "wav"
                    })
                });

                if (!response.ok) {
                    throw new Error(`Orpheus TTS error: ${response.status}`);
                }

                if (speechCancellationToken !== thisToken) break;
                const audioBlob = await response.blob();
                if (speechCancellationToken !== thisToken) break;

                const audioUrl = URL.createObjectURL(audioBlob);
                const audio = new Audio(audioUrl);
                currentAudioPlayer = audio;

                await new Promise((resolve, reject) => {
                    audio.onended = () => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudioPlayer = null;
                        resolve();
                    };
                    audio.onerror = (err) => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudioPlayer = null;
                        reject(err);
                    };
                    audio.play().catch((err) => {
                        URL.revokeObjectURL(audioUrl);
                        currentAudioPlayer = null;
                        reject(err);
                    });
                });
            }
        }

        async function speakText(textToSpeak, triggerButton) {
            if (currentSpeakingBtn === triggerButton) {
                stopSpeech();
                return;
            }

            stopSpeech();
            const cleanText = cleanTextForSpeech(textToSpeak);
            if (!cleanText) return;

            currentSpeakingBtn = triggerButton;
            if (triggerButton) {
                triggerButton.innerHTML = '<i class="fa-solid fa-stop text-[10px] text-red-400"></i>';
                triggerButton.classList.add('border-red-400/50', 'bg-red-500/20');
            }

            speakingBanner.classList.remove('hidden');
            speakingBanner.classList.add('flex');

            try {
                await playGroqOrpheusTts(cleanText);
                resetSpeakingState();
            } catch (err) {
                console.warn('Groq Orpheus TTS fallback to Web Speech:', err);
                if ('speechSynthesis' in window) {
                    const utterance = new SpeechSynthesisUtterance(cleanText);
                    utterance.lang = currentLang === 'ar' ? 'ar-XA' : 'en-US';
                    utterance.onend = resetSpeakingState;
                    utterance.onerror = resetSpeakingState;
                    window.speechSynthesis.speak(utterance);
                } else {
                    resetSpeakingState();
                }
            }
        }

        function stopSpeech() {
            speechCancellationToken++;
            if (currentAudioPlayer) {
                try {
                    currentAudioPlayer.pause();
                    currentAudioPlayer.currentTime = 0;
                } catch (e) {}
                currentAudioPlayer = null;
            }
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
            resetSpeakingState();
        }

        function resetSpeakingState() {
            if (currentSpeakingBtn) {
                currentSpeakingBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
                currentSpeakingBtn.classList.remove('border-red-400/50', 'bg-red-500/20');
                currentSpeakingBtn = null;
            }
            speakingBanner.classList.add('hidden');
            speakingBanner.classList.remove('flex');
        }

        function toggleSpeechRecognition() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                alertUserNotice(I18N[currentLang].micNotSupported);
                return;
            }

            if (isSpeechRecognitionActive) {
                stopSpeechRecognition();
            } else {
                startSpeechRecognition();
            }
        }

        function startSpeechRecognition() {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            speechRecognitionInstance = new SpeechRecognition();
            speechRecognitionInstance.lang = currentLang === 'ar' ? 'ar-DZ' : 'en-US';
            speechRecognitionInstance.continuous = false;
            speechRecognitionInstance.interimResults = true;

            speechRecognitionInstance.onstart = () => {
                isSpeechRecognitionActive = true;
                micButton.classList.add('mic-listening');
                userInput.placeholder = I18N[currentLang].micListeningPlaceholder;
            };

            speechRecognitionInstance.onresult = (e) => {
                let transcript = '';
                for (let i = e.resultIndex; i < e.results.length; ++i) {
                    transcript += e.results[i][0].transcript;
                }
                userInput.value = transcript;
            };

            speechRecognitionInstance.onerror = () => stopSpeechRecognition();
            speechRecognitionInstance.onend = () => {
                stopSpeechRecognition();
                if (userInput.value.trim()) userInput.focus();
            };

            try {
                speechRecognitionInstance.start();
            } catch (err) {
                stopSpeechRecognition();
            }
        }

        function stopSpeechRecognition() {
            isSpeechRecognitionActive = false;
            micButton.classList.remove('mic-listening');
            userInput.placeholder = I18N[currentLang].inputPlaceholder;
            if (speechRecognitionInstance) {
                try { speechRecognitionInstance.stop(); } catch(e) {}
                speechRecognitionInstance = null;
            }
        }

        async function fetchAiResponse(userMessage, retries = 3, delay = 1500) {
            const session = getCurrentSession();
            const history = session.messages.slice(-12).map(m => ({
                role: m.role,
                content: m.content
            }));

            const payload = {
                model: groqChatModelName,
                messages: [
                    { role: "system", content: I18N[currentLang].systemPrompt },
                    ...history,
                    { role: "user", content: userMessage }
                ],
                temperature: 0.6,
                max_tokens: 1024
            };

            const apiUrl = window.DOUROOB_CONFIG.groqChatUrl;

            for (let attempt = 1; attempt <= retries; attempt++) {
                try {
                    const response = await fetch(apiUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${groqApiKey}`
                        },
                        body: JSON.stringify(payload)
                    });

                                        let result = {};
                    try {
                        result = await response.json();
                    } catch (_) {
                        result = {};
                    }

                    if (!response.ok) {
                        const errMsg = String(result?.error?.message || '').toLowerCase();
                        const isRateLimit =
                            response.status === 429 ||
                            errMsg.includes('rate limit') ||
                            errMsg.includes('quota') ||
                            errMsg.includes('tokens per minute') ||
                            errMsg.includes('token per minute') ||
                            errMsg.includes('too many requests') ||
                            errMsg.includes('tpm') ||
                            errMsg.includes('rpm');

                        // Retry transient overloads/rate-limits (short backoff), then show friendly message.
                        if ((response.status === 503 || response.status === 429) && attempt < retries) {
                            await new Promise(res => setTimeout(res, delay * attempt));
                            continue;
                        }

                                                if (isRateLimit) {
                            return currentLang === 'ar'
                                ? '⏳ تعذّر إكمال الطلب حالياً.. تم استنفاد حصة API. يرجى المحاولة لاحقاً.'
                                : '⏳ Try again later.. API quota consumed.';
                        }

                        return currentLang === 'ar'
                            ? '⚠️ حدث خطأ مؤقت. يرجى المحاولة مرة أخرى.'
                            : '⚠️ A temporary error occurred. Please try again later.';
                    }

                    if (result.choices && result.choices.length > 0 && result.choices[0].message?.content) {
                        let botMessage = result.choices[0].message.content;
                        botMessage = botMessage.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
                        return botMessage;
                    } else {
                        return currentLang === 'ar'
                            ? "عذراً، لم أتمكن من صياغة إجابة مناسبة. يرجى المحاولة مرة أخرى."
                            : "Sorry, I could not generate an appropriate response. Please try again.";
                    }
                } catch (err) {
                    if (attempt < retries) {
                        await new Promise(res => setTimeout(res, delay * attempt));
                        continue;
                    }
                    return currentLang === 'ar'
                        ? "🔌 **خطأ في الاتصال:** يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً."
                        : "🔌 **Connection Error:** Please check your internet connection.";
                }
            }
        }

        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = userInput.value.trim();
            if (!text) return;

            if (isSpeechRecognitionActive) stopSpeechRecognition();
            stopSpeech();

            const session = getCurrentSession();

            if (session.messages.length === 0) {
                const autoTitle = text.slice(0, 26) + (text.length > 26 ? '...' : '');
                session.title = autoTitle;
                activeSessionTitleEl.textContent = autoTitle;
            }

            session.messages.push({ role: 'user', content: text });
            saveSessionsToStorage();
            renderSessionsList();

            welcomeChipsContainer.classList.add('hidden');
            const userMsgEl = createMessageElement(text, true);
            messagesContainer.appendChild(userMsgEl);
            userInput.value = '';

            userInput.disabled = true;
            sendButton.disabled = true;
            micButton.disabled = true;
            scrollToBottom();

            showTypingIndicator();
            const botResponse = await fetchAiResponse(text);
            removeTypingIndicator();

            session.messages.push({ role: 'assistant', content: botResponse });
            saveSessionsToStorage();
            renderSessionsList();

            const botMsgEl = createMessageElement(botResponse, false);
            messagesContainer.appendChild(botMsgEl);

            userInput.disabled = false;
            sendButton.disabled = false;
            micButton.disabled = false;
            
            if (window.innerWidth >= 768) {
                userInput.focus();
            }
            scrollToBottom();

            if (isAutoVoiceEnabled) {
                const trigger = botMsgEl.querySelector('.speak-btn');
                speakText(botResponse, trigger);
            }
        });

        window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                startNewChatSession();
            }
            if (e.key === 'Escape') {
                closeClearModal();
                closeMobileActionsMenu();
                if (!welcomeOverlay.classList.contains('pointer-events-none')) {
                    const closeBtn = document.getElementById('modal-close-btn');
                    if (closeBtn && !closeBtn.classList.contains('hidden')) {
                        closeWelcomeModal();
                    }
                }
            }
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth >= 768) {
                appSidebar.classList.remove('-translate-x-full', 'rtl:translate-x-full', 'translate-x-0', 'rtl:translate-x-0');
                sidebarBackdrop.classList.add('hidden', 'opacity-0');
            } else if (sidebarBackdrop.classList.contains('hidden')) {
                appSidebar.classList.add('-translate-x-full', 'rtl:translate-x-full');
                appSidebar.classList.remove('translate-x-0', 'rtl:translate-x-0');
            }
        });

        window.addEventListener('DOMContentLoaded', () => {
            const savedLang = localStorage.getItem('douroob_preferred_lang') || 'ar';
            const hasVisited = localStorage.getItem('douroob_has_visited');
            isAutoVoiceEnabled = localStorage.getItem('douroob_auto_voice') === 'true';

            const orpheusSelect = document.getElementById('orpheus-voice-select');
            if (orpheusSelect) orpheusSelect.value = selectedOrpheusVoice;

            updateUIForLanguage(savedLang);
            loadSessionsFromStorage();

            if (!hasVisited) {
                openWelcomeModal(false);
            } else if (window.innerWidth >= 768) {
                userInput.focus();
            }
        });
