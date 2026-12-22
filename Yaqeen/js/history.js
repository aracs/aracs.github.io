/* Modals, intelligence history and downloads */

/* --- Global Modal & Menu Behaviors --- */
function closeModal() {
    els.authModal.classList.remove('active');
}

document.addEventListener('click', (e) => {
    if (e.target === els.authModal) closeModal();
    if (e.target === els.profileModal) closeProfileModal();
    if (e.target === els.preferencesModal) closePreferencesModal();
    if (e.target === els.dataModal) closeDataModal();
    if (e.target === els.renameModal) closeRenameModal();
    if (e.target === els.dangerModal) closeDangerModal();
    if (e.target === document.getElementById('share-modal')) closeShareModal();
    
    if (!e.target.closest('.action-dropdown') && !e.target.closest('.action-menu-btn')) {
        document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
        
        if (els.historyList) {
            els.historyList.classList.remove('has-active-menu');
            els.historyList.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
        }
    }
    
    if (!e.target.closest('.settings-dropdown') && !e.target.closest('.sidebar-footer .btn-outline')) {
        const sd = document.getElementById('settings-dropdown');
        if (sd) sd.classList.remove('active');
    }
    
    // Close mobile sidebar when clicking outside of it
    if (window.innerWidth <= 800 && 
        document.body.classList.contains('is-logged-in') &&
        els.sidebar.classList.contains('active') &&
        !e.target.closest('.sidebar') && 
        !e.target.closest('.mobile-menu-toggle')) {
        els.sidebar.classList.remove('active');
    }
});

/* --- History Management --- */
function saveToHistory(prompt, apiData) {
    if (!currentUser) return;

    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    if (!usersDb || !usersDb[currentUser]) return;

    const historyRecord = {
        id: Date.now().toString(),
        date: new Date().toLocaleDateString(),
        prompt: prompt,
        data: apiData,
        pinned: false,
        archived: false
    };

    usersDb[currentUser].history.unshift(historyRecord);
    localStorage.setItem('yaqeen_users_db', JSON.stringify(usersDb));
    
    renderHistory();
}

/* --- Sidebar Collapse Logic --- */
function toggleSidebarCollapse() {
    isSidebarCollapsed = !isSidebarCollapsed;
    const currentIcon = document.getElementById('sidebar-collapse-icon');
    
    if (isSidebarCollapsed) {
        els.sidebar.classList.add('collapsed');
        if (currentIcon) {
            const newIcon = document.createElement('i');
            newIcon.id = 'sidebar-collapse-icon';
            newIcon.setAttribute('data-lucide', 'panel-left-open');
            currentIcon.replaceWith(newIcon);
        }
        document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
        els.historyList.classList.remove('has-active-menu');
        document.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
    } else {
        els.sidebar.classList.remove('collapsed');
        if (currentIcon) {
            const newIcon = document.createElement('i');
            newIcon.id = 'sidebar-collapse-icon';
            newIcon.setAttribute('data-lucide', 'panel-left-close');
            currentIcon.replaceWith(newIcon);
        }
    }
    lucide.createIcons();
}

function toggleArchiveView() {
    showingArchive = !showingArchive;
    const btn = document.getElementById('archive-toggle-btn');
    const title = document.getElementById('sidebar-main-title');
    
    if (showingArchive) {
        btn.style.color = 'var(--accent)';
        btn.style.background = 'rgba(201, 168, 76, 0.1)';
        title.innerText = i18n[currentLang].archived_logs;
    } else {
        btn.style.color = 'var(--text-main)';
        btn.style.background = 'transparent';
        title.innerText = i18n[currentLang].log_title;
    }
    renderHistory();
}

function renderHistory() {
    if (!currentUser) return;
    
    els.historyList.classList.remove('has-active-menu');
    
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    const history = usersDb[currentUser]?.history || [];

    els.historyList.innerHTML = '';
    
    // Search Filtering
    const searchInput = document.getElementById('history-search');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

    const filteredHistory = history.filter(h => {
        const matchesArchive = showingArchive ? h.archived : !h.archived;
        const matchesSearch = h.prompt.toLowerCase().includes(searchTerm) || (h.data.details && h.data.details.toLowerCase().includes(searchTerm));
        return matchesArchive && matchesSearch;
    });

    if (filteredHistory.length === 0) {
        const emptyMsg = showingArchive ? i18n[currentLang].archived_logs : i18n[currentLang].log_title;
        els.historyList.innerHTML = `
            <div class="empty-history">
                <i data-lucide="folder-search" style="width: 2rem; height: 2rem; color: var(--border);"></i>
                <span>No records found in databanks.</span>
            </div>`;
        lucide.createIcons();
        return;
    }

    const sortedHistory = [...filteredHistory].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return b.id - a.id; 
    });

    sortedHistory.forEach(item => {
        const trustScore = item.data.trust_score !== undefined ? item.data.trust_score : (item.data.final_result ? 80 : 20);
        
        let badgeClass, badgeText, statusColor;
        if (trustScore >= 40 && trustScore <= 60) {
            badgeClass = 'badge-uncertain'; badgeText = 'UNCERTAIN'; statusColor = 'var(--neutral)';
        } else if (trustScore > 60) {
            badgeClass = 'badge-true'; badgeText = 'TRUE'; statusColor = 'var(--success)';
        } else {
            badgeClass = 'badge-false'; badgeText = 'FALSE'; statusColor = 'var(--danger)';
        }

        const el = document.createElement('div');
        el.className = `history-item ${item.archived ? 'archived-item' : ''}`;
        el.style.setProperty('--status-color', statusColor);
        
        const iconName = item.pinned ? 'pin' : (item.archived ? 'archive' : 'file-text');
        const iconColor = item.pinned ? 'var(--accent)' : 'var(--text-muted)';

        el.innerHTML = `
            <button class="action-menu-btn" onclick="toggleHistoryMenu(event, '${item.id}')">
                <i data-lucide="more-vertical"></i>
            </button>
            <div class="action-dropdown" id="menu-${item.id}">
                <button onclick="togglePin(event, '${item.id}')">
                    <i data-lucide="${item.pinned ? 'pin-off' : 'pin'}"></i> ${item.pinned ? 'Unpin' : 'Pin'}
                </button>
                <button onclick="openRenameModal(event, '${item.id}')">
                    <i data-lucide="edit-2"></i> Edit Label
                </button>
                <button onclick="toggleArchive(event, '${item.id}')">
                    <i data-lucide="${item.archived ? 'archive-restore' : 'archive'}"></i> ${item.archived ? 'Unarchive' : 'Archive'}
                </button>
                <button onclick="generateVerdictCard('${item.id}', event)">
                    <i data-lucide="image"></i> Export Card
                </button>
                <button onclick="downloadHistory(event, '${item.id}', 'txt')">
                    <i data-lucide="file-text"></i> Download TXT
                </button>
                <button onclick="downloadHistory(event, '${item.id}', 'pdf')">
                    <i data-lucide="file-down"></i> Export PDF
                </button>
                <button class="danger-action" style="color: var(--danger);" onclick="deleteHistory(event, '${item.id}')">
                    <i data-lucide="trash-2"></i> Delete
                </button>
            </div>
            
            <div class="history-icon-wrapper" style="color: ${iconColor}; margin-right: 1rem; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
                <i data-lucide="${iconName}"></i>
            </div>
            
            <div class="history-content-wrapper">
                <div class="history-prompt"><span>${item.prompt}</span></div>
                <div class="history-meta">
                    <span>${item.date}</span>
                    <span class="history-badge ${badgeClass}">${badgeText}</span>
                </div>
            </div>
        `;
        
        el.onclick = (e) => {
            if(!e.target.closest('.action-menu-btn') && !e.target.closest('.action-dropdown')) {
                loadHistoryItem(item);
            }
        };
        els.historyList.appendChild(el);
    });

    lucide.createIcons(); 
}

/* --- UI Action Handlers --- */
function toggleHistoryMenu(event, id) {
    event.stopPropagation();
    
    const menuToToggle = document.getElementById(`menu-${id}`);
    const isCurrentlyActive = menuToToggle.classList.contains('active');
    
    document.querySelectorAll('.action-dropdown').forEach(menu => menu.classList.remove('active'));
    document.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
    
    if (!isCurrentlyActive) {
        menuToToggle.classList.add('active');
        const historyItem = menuToToggle.closest('.history-item');
        if (historyItem) historyItem.classList.add('focus-active');
        els.historyList.classList.add('has-active-menu');
    } else {
        els.historyList.classList.remove('has-active-menu');
    }
}

function toggleSettings(event) {
    event.stopPropagation();
    document.getElementById('settings-dropdown').classList.toggle('active');
}

function updateHistoryItem(id, updateFn) {
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    let history = usersDb[currentUser].history;
    let index = history.findIndex(h => h.id === id);
    if (index > -1) {
        updateFn(history[index], history, index);
        localStorage.setItem('yaqeen_users_db', JSON.stringify(usersDb));
        renderHistory();
    }
}

function togglePin(event, id) {
    event.stopPropagation();
    updateHistoryItem(id, (item) => item.pinned = !item.pinned);
}

function toggleArchive(event, id) {
    event.stopPropagation();
    updateHistoryItem(id, (item) => item.archived = !item.archived);
}

/* --- Danger Modal Logic --- */
function openDangerModal(title, desc, confirmText, callback, showDownloadOption = false, iconName = 'trash-2') {
    document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
    if (els.historyList) {
        els.historyList.classList.remove('has-active-menu');
        els.historyList.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
    }
    
    els.dangerModalTitle.innerText = title;
    els.dangerModalDesc.innerText = desc;
    els.dangerModalConfirm.innerHTML = `<i data-lucide="${iconName}"></i> ${confirmText}`;
    
    if (els.dangerModalOptions) {
        els.dangerModalOptions.style.display = showDownloadOption ? 'block' : 'none';
        if (els.dangerDownloadCheck) els.dangerDownloadCheck.checked = showDownloadOption; 
    }
    
    lucide.createIcons();
    
    dangerActionCallback = callback;
    els.dangerModal.classList.add('active');
}

function closeDangerModal() {
    els.dangerModal.classList.remove('active');
    dangerActionCallback = null;
}

function executeDangerAction() {
    if (dangerActionCallback) dangerActionCallback();
    closeDangerModal();
}

function deleteHistory(event, id) {
    if (event) event.stopPropagation();
    
    openDangerModal(
        i18n[currentLang]?.del_record_title || "Delete Record?",
        i18n[currentLang]?.del_record_desc || "This action cannot be undone. This intelligence record will be permanently wiped.",
        i18n[currentLang]?.del_record_confirm || "Delete",
        () => {
            if (els.dangerDownloadCheck && els.dangerDownloadCheck.checked) {
                downloadHistory(null, id, 'pdf');
            }
            updateHistoryItem(id, (item, history, index) => history.splice(index, 1));
        },
        true 
    );
}

function openRenameModal(event, id) {
    event.stopPropagation();
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    let item = usersDb[currentUser].history.find(h => h.id === id);
    
    currentRenameId = id;
    els.renameInput.value = item.prompt;
    
    document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
    els.historyList.classList.remove('has-active-menu');
    document.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
    
    els.renameModal.classList.add('active');
    setTimeout(() => els.renameInput.focus(), 100);
}

function closeRenameModal() {
    els.renameModal.classList.remove('active');
    currentRenameId = null;
}

function confirmRename() {
    let newPrompt = els.renameInput.value;
    if (newPrompt !== null && newPrompt.trim() !== "") {
        updateHistoryItem(currentRenameId, (item) => item.prompt = newPrompt.trim());
    }
    closeRenameModal();
}

document.getElementById('rename-input').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') confirmRename();
});

function downloadHistory(event, id, format = 'txt') {
    if (event) {
        event.stopPropagation();
        document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
        els.historyList.classList.remove('has-active-menu');
        document.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
    }
    
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
    let item = usersDb[currentUser].history.find(h => h.id === id);
    
    const trustScore = item.data.trust_score !== undefined ? item.data.trust_score : (item.data.final_result ? 80 : 20);
    const sources = item.data.provided_links || item.data.provided_sources || [];
    
    let vText = "UNCERTAIN";
    if (trustScore > 60) vText = "LIKELY TRUE";
    else if (trustScore < 40) vText = "LIKELY FALSE";

    const report = `YAQEEN INTELLIGENCE REPORT\n` +
                   `Maps the Noise\n` +
                   `==========================\n` +
                   `Date: ${item.date}\n` +
                   `Claim: ${item.prompt}\n\n` +
                   `Verdict: ${vText}\n` +
                   `Trust Score: ${trustScore}%\n` +
                   `Confidence: ${item.data.confidence_level || 0}%\n\n` +
                   `AI Reasoning:\n${item.data.details || 'N/A'}\n\n` +
                   `Sources Checked: ${sources.length || item.data.references || 0}\n`;
                   
    if (format === 'txt') {
        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Yaqeen_Report_${id}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    } else if (format === 'pdf') {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        // Color Palette matching Yaqeen App
        const darkBg = [15, 15, 15];
        const accent = [201, 168, 76];
        const textMain = [40, 40, 40];
        
        const confidence = item.data.confidence_level || 0;
        
        // Determine Colors based on Verdict Logic
        let vColor;
        if (trustScore >= 40 && trustScore <= 60) {
            vColor = [139, 139, 139];
        } else if (trustScore > 60) {
            vColor = [92, 206, 160];
        } else {
            vColor = [224, 92, 92];
        }

        // 1. Header Background
        doc.setFillColor(...darkBg);
        doc.rect(0, 0, 210, 35, 'F');
        
        // 2. Header Branding
        doc.setTextColor(...accent);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("YAQEEN", 15, 23);
        
        doc.setTextColor(200, 200, 200);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(11);
        doc.text("Navigate the Noise", 52, 23);

        // 3. Document Metadata
        doc.setTextColor(150, 150, 150);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(`DATE: ${item.date}`, 195, 18, { align: "right" });
        doc.text(`ID: ${item.id}`, 195, 24, { align: "right" });

        let cursorY = 50;

        // 4. The Claim Section
        doc.setTextColor(...accent);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("ANALYZED CLAIM", 15, cursorY);
        cursorY += 8;

        doc.setTextColor(...textMain);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(12);
        const claimLines = doc.splitTextToSize(`"${item.prompt}"`, 180);
        doc.text(claimLines, 15, cursorY);
        cursorY += (claimLines.length * 6) + 8;

        // 5. Verdict Banner
        doc.setFillColor(245, 245, 245);
        doc.rect(15, cursorY, 180, 25, 'F');
        
        // Verdict Banner Left Accent Line
        doc.setFillColor(...vColor);
        doc.rect(15, cursorY, 3, 25, 'F');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(...vColor);
        doc.text(vText, 25, cursorY + 16);

        doc.setTextColor(...textMain);
        doc.setFontSize(10);
        doc.text(`TRUST SCORE: ${trustScore}%`, 110, cursorY + 11);
        doc.text(`CONFIDENCE: ${confidence}%`, 110, cursorY + 19);

        cursorY += 40;

        // 6. AI Reasoning Section
        doc.setTextColor(...accent);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("AI REASONING", 15, cursorY);
        cursorY += 8;

        doc.setTextColor(...textMain);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        
        const details = item.data.details || "No detailed reasoning provided.";
        const reasonLines = doc.splitTextToSize(details, 180);
        
        // Text wrapping with automatic page breaking
        for (let i = 0; i < reasonLines.length; i++) {
            if (cursorY > 270) {
                doc.addPage();
                cursorY = 20;
            }
            // Implement simple layout direction for the pdf export if rtl
            if (item.data.report_lang === 'ar') {
                 doc.text(reasonLines[i], 195, cursorY, { align: "right" });
            } else {
                 doc.text(reasonLines[i], 15, cursorY);
            }
            cursorY += 6;
        }

        cursorY += 10;

        // 7. Sources Section
        if (cursorY > 250) {
            doc.addPage();
            cursorY = 20;
        }
        
        doc.setTextColor(...accent);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("SOURCES CHECKED", 15, cursorY);
        cursorY += 8;

        doc.setTextColor(...textMain);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        
        if (sources.length === 0) {
            doc.text("No specific sources were referenced in this analysis.", 15, cursorY);
        } else {
            sources.forEach((src, idx) => {
                if (cursorY > 270) {
                    doc.addPage();
                    cursorY = 20;
                }
                const srcUrl = src.link || "Unknown Source";
                const sScore = src.safe_score !== undefined ? src.safe_score : (src.trust_score || 0);
                const srcScoreLabel = sScore ? `[${sScore}% Safety]` : "";
                const srcLines = doc.splitTextToSize(`${idx + 1}. ${srcScoreLabel} ${srcUrl}`, 180);
                doc.text(srcLines, 15, cursorY);
                cursorY += (srcLines.length * 5) + 3;
            });
        }

        // 8. Dynamic Footer Loop
        const pageCount = doc.internal.getNumberOfPages();
        for(let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setTextColor(150, 150, 150);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text("yaqeen.oneapp.dev | Generated by Yaqeen Intelligence System", 105, 290, { align: "center" });
            doc.text(`Page ${i} of ${pageCount}`, 195, 290, { align: "right" });
        }

        doc.save(`Yaqeen_Report_${id}.pdf`);
    }
}

function loadHistoryItem(item) {
    resetUI();
    els.promptInput.value = item.prompt;
    renderResults(item.data, false); 
    
    // Auto close sidebar on mobile after selection
    if(window.innerWidth <= 800) {
        els.sidebar.classList.remove('active');
    }
}
