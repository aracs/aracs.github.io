/* Attachments, recording, analysis and app bootstrap */

/* --- Initialization --- */
function initApp() {
    lucide.createIcons(); 
    populatePhonePrefixes();
    
    // Apply Theme
    const savedTheme = localStorage.getItem('yaqeen_theme');
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        const themeCb = document.getElementById('theme-checkbox');
        if(themeCb) themeCb.checked = (savedTheme === 'light');
    }

    // Apply Language
    const savedLang = localStorage.getItem('yaqeen_lang') || 'en';
    changeLanguage(savedLang);

    // Restore User
    const storedUser = localStorage.getItem('yaqeen_current_user');
    if (storedUser) {
        currentUser = storedUser;
        updateAuthUI();
        renderHistory();
    }
    
    // Render default trending
    renderTrending();

    // Deep link from a shared "?intel=<id>" URL (opens the item if it exists locally)
    const sharedId = new URLSearchParams(window.location.search).get('intel');
    if (sharedId && currentUser) {
        try {
            const db = JSON.parse(localStorage.getItem('yaqeen_users_db'));
            const item = db?.[currentUser]?.history?.find(h => h.id === sharedId);
            if (item) loadHistoryItem(item);
        } catch (err) {
            console.warn('Could not open shared intel item:', err);
        }
    }
}

/* --- Media Attachment Handlers --- */
function triggerFileSelect(position) {
    if (!requireAuth(i18n[currentLang].auth_required_media)) return;
    document.getElementById(`${position}-file-input`).click();
}

function handleFile(event, position) {
    const file = event.target.files[0];
    if(!file) return;
    attachments[position] = file;

    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            renderAttachment(position, file.name, file.type, e.target.result);
        }
        reader.readAsDataURL(file);
    } else {
        renderAttachment(position, file.name, file.type);
    }
}

function renderAttachment(position, name, type, dataUrl = null) {
    const zone = document.getElementById(`${position}-attachment-zone`);
    
    let visualContent = '';
    let icon = 'file';
    
    if(type.startsWith('image/')) {
        if (dataUrl) {
            visualContent = `<img src="${dataUrl}" style="width: 24px; height: 24px; object-fit: cover; border-radius: 4px; border: 1px solid var(--border);">`;
        } else {
            icon = 'image';
        }
    }
    else if(type.startsWith('video/')) icon = 'video';
    else if(type.startsWith('audio/') || name.endsWith('.wav')) {
        visualContent = `<div class="audio-waveform"><div class="bar"></div><div class="bar"></div><div class="bar"></div><div class="bar"></div></div>`;
    }
    
    if (!visualContent) {
        visualContent = `<i data-lucide="${icon}"></i>`;
    }
    
    zone.innerHTML = `
        <div class="attachment-chip">
            ${visualContent}
            <span>${name}</span>
            <button class="remove-btn" onclick="removeAttachment('${position}')">
                <i data-lucide="x"></i>
            </button>
        </div>
    `;
    zone.style.display = 'flex';
    lucide.createIcons();
}

function removeAttachment(position) {
    attachments[position] = null;
    document.getElementById(`${position}-attachment-zone`).style.display = 'none';
    document.getElementById(`${position}-attachment-zone`).innerHTML = '';
    document.getElementById(`${position}-file-input`).value = '';
}

/* --- Voice Recording Handlers --- */
function startRecording(position) {
    if (!requireAuth(i18n[currentLang].auth_required_audio)) return;
    
    document.getElementById(`${position}-actions-bar`).style.display = 'none';
    document.getElementById(`${position}-recording-zone`).style.display = 'flex';
    recSeconds[position] = 0;
    document.getElementById(`${position}-rec-time`).innerText = "00:00";
    
    recTimers[position] = setInterval(() => {
        recSeconds[position]++;
        const m = String(Math.floor(recSeconds[position] / 60)).padStart(2, '0');
        const s = String(recSeconds[position] % 60).padStart(2, '0');
        document.getElementById(`${position}-rec-time`).innerText = `${m}:${s}`;
    }, 1000);
}

function cancelRecording(position) {
    clearInterval(recTimers[position]);
    document.getElementById(`${position}-recording-zone`).style.display = 'none';
    document.getElementById(`${position}-actions-bar`).style.display = 'flex';
}

function stopRecording(position) {
    clearInterval(recTimers[position]);
    document.getElementById(`${position}-recording-zone`).style.display = 'none';
    document.getElementById(`${position}-actions-bar`).style.display = 'flex';
    
    const m = String(Math.floor(recSeconds[position] / 60)).padStart(2, '0');
    const s = String(recSeconds[position] % 60).padStart(2, '0');
    
    const voiceName = `${i18n[currentLang].voice_note}_${m}${s}.wav`;
    attachments[position] = { name: voiceName, type: 'audio/wav' };
    renderAttachment(position, voiceName, 'audio/wav');
}

/* --- Core Analysis Logic --- */
async function startAnalysis() {
    let prompt = els.promptInput.value.trim();
    const attachment = attachments['top'];
    
    if (!prompt && !attachment) {
        els.promptInput.focus();
        return;
    }

    els.errorBanner.style.display = 'none';
    els.analyzeBtn.disabled = true;
    els.btnText.innerText = "Processing";
    
    const currentBtnIcon = document.getElementById('btn-icon');
    if (currentBtnIcon) currentBtnIcon.style.display = "none"; 
    
    els.promptInput.disabled = true;
    els.loadingArea.style.display = 'flex';
    
    const msgs = getDynamicLoadingMessages(prompt, attachment);
    
    let msgIdx = 0;
    els.loadingText.innerText = msgs[msgIdx];
    loadingInterval = setInterval(() => {
        msgIdx = (msgIdx + 1) % msgs.length;
        els.loadingText.innerText = msgs[msgIdx];
    }, 1500);

    if (attachment) {
        prompt = prompt ? `${prompt}\n\n[Attached: ${attachment.name}]` : `[Attached: ${attachment.name}]`;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': API_KEY,
                'Authorization': `Bearer ${API_KEY}`
            },
            // Setting debug to false as per request, updating request payload schema
            body: JSON.stringify({ prompt: prompt, debug: false }) 
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        renderResults(data, true, prompt);

    } catch (error) {
        const errorStr = error.toString().toLowerCase();
        if (errorStr.includes('fetch') || errorStr.includes('network')) {
            console.warn("Network or CORS error detected. Falling back to mock data to demonstrate the UI.");
            
            const mockData = {
                trust_score: 32,
                confidence_level: 88,
                details: "This is a simulated response. The live API request failed (likely due to CORS restrictions on the Supabase Edge Function or a network timeout).\n\nThe provided claim could not be independently verified. Cross-referencing against trusted databases shows conflicting timelines and lacks primary source attribution.",
                provided_links: [
                    { link: "https://reuters.com/fact-check/example", safe_score: 95 },
                    { link: "https://unknown-news-source.xyz/article", safe_score: 15 }
                ],
                references: 2,
                report_lang: "en"
            };
            renderResults(mockData, true, prompt);
        } else {
            console.error("Analysis failed:", error);
            showError();
        }
    } finally {
        stopLoadingState();
    }
}

async function startBottomAnalysis() {
    let prompt = document.getElementById('bottom-prompt-input').value.trim();
    const attachment = attachments['bottom'];
    
    if (!prompt && !attachment) {
        document.getElementById('bottom-prompt-input').focus();
        return;
    }
    
    resetUI();
    
    els.promptInput.value = prompt;
    if(attachment) {
        attachments['top'] = attachment;
        if(attachment.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) { renderAttachment('top', attachment.name, attachment.type, e.target.result); }
            reader.readAsDataURL(attachment);
        } else {
            renderAttachment('top', attachment.name, attachment.type);
        }
    }
    
    document.getElementById('bottom-prompt-input').value = ''; 
    removeAttachment('bottom');
    
    setTimeout(() => {
        startAnalysis();
    }, 60);
}

function renderResults(data, saveRecord = false, originalPrompt = "") {
    els.inputSection.style.display = 'none';
    els.resultsPanel.style.display = 'block';

    if (saveRecord && originalPrompt) {
        saveToHistory(originalPrompt, data);
    }

    // Using Fallbacks to gracefully handle old local storage data structures
    const trustScore = data.trust_score !== undefined ? data.trust_score : (data.final_result ? 80 : 20);
    const confidence = data.confidence_level || 0;
    const details = data.details || "No detailed reasoning provided by the AI.";
    const sources = data.provided_links || data.provided_sources || [];
    const reportLang = data.report_lang || 'en';
    
    let verdictText, verdictColor;
    
    // New strict evaluation structure based on standard trust indicators
    if (trustScore > 60) {
        verdictText = `<i data-lucide="check-circle"></i> LIKELY TRUE`;
        verdictColor = "var(--success)";
    } else if (trustScore < 40) {
        verdictText = `<i data-lucide="x-circle"></i> LIKELY FALSE`;
        verdictColor = "var(--danger)";
    } else {
        verdictText = `<i data-lucide="alert-triangle"></i> UNCERTAIN`;
        verdictColor = "var(--neutral)";
    }

    els.verdictBanner.style.setProperty('--status-color', verdictColor);
    els.verdictTitle.innerHTML = verdictText;

    els.trustScoreVal.innerText = `${trustScore}%`;
    els.confidenceVal.innerText = `${confidence}%`;
    els.referencesVal.innerText = sources.length || data.references || 0;
    
    els.trustBar.style.width = '0%';
    els.confidenceBar.style.width = '0%';

    setTimeout(() => {
        els.trustBar.style.width = `${trustScore}%`;
        if(trustScore < 40) els.trustBar.style.background = 'var(--danger)';
        else if(trustScore > 60) els.trustBar.style.background = 'var(--success)';
        else els.trustBar.style.background = 'var(--neutral)';

        els.confidenceBar.style.width = `${confidence}%`;
    }, 100);

    // Dynamic RTL behavior for analysis box
    const isRtl = reportLang === 'ar';
    els.analysisDetails.dir = isRtl ? 'rtl' : 'ltr';
    els.analysisDetails.style.textAlign = isRtl ? 'right' : 'left';
    if (isRtl) {
        els.analysisDetails.style.borderLeft = 'none';
        els.analysisDetails.style.borderRight = '3px solid var(--accent)';
        els.analysisDetails.style.borderRadius = '4px 0 0 4px';
    } else {
        els.analysisDetails.style.borderRight = 'none';
        els.analysisDetails.style.borderLeft = '3px solid var(--accent)';
        els.analysisDetails.style.borderRadius = '0 4px 4px 0';
    }

    els.analysisDetails.innerHTML = `<p>${details.replace(/\n/g, '<br>')}</p>`;

    els.sourcesCount.innerText = sources.length || data.references || 0;
    els.sourcesList.innerHTML = '';
    
    if (sources.length === 0) {
        els.sourcesList.innerHTML = `<div style="color: var(--text-muted); font-size: 0.9rem; display: flex; align-items: center; gap: 0.5rem;"><i data-lucide="info"></i> No specifically parsed sources returned by engine. Evaluated based on generalized heuristics.</div>`;
    } else {
        sources.forEach(src => {
            const safeScore = src.safe_score !== undefined ? src.safe_score : (src.trust_score || (src.result === 'authorized' ? 100 : 0));
            const isSafe = safeScore > 50;
            const badgeClass = isSafe ? 'badge-auth' : 'badge-unauth';
            const badgeText = isSafe ? `<i data-lucide="shield-check"></i> Safe Source` : `<i data-lucide="shield-alert"></i> Unsafe / Unknown`;
            const srcScore = `<span style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-muted);">Safety: ${safeScore}%</span>`;

            const item = document.createElement('div');
            item.className = 'source-item';
            item.innerHTML = `
                <a href="${src.link}" target="_blank" class="source-link" title="${src.link}"><i data-lucide="external-link" style="color: var(--text-muted);"></i> ${src.link}</a>
                <div style="display: flex; gap: 1rem; align-items: center;">
                    ${srcScore}
                    <span class="source-badge ${badgeClass}">${badgeText}</span>
                </div>
            `;
            els.sourcesList.appendChild(item);
        });
    }

    lucide.createIcons(); 
}

function showError() {
    els.errorBanner.style.display = 'flex';
}

function stopLoadingState() {
    clearInterval(loadingInterval);
    els.analyzeBtn.disabled = false;
    els.btnText.innerText = i18n[currentLang].analyze_btn;
    
    const currentBtnIcon = document.getElementById('btn-icon');
    if (currentBtnIcon) currentBtnIcon.style.display = "inline-block";
    
    els.promptInput.disabled = false;
    els.loadingArea.style.display = 'none';
}

function resetUI() {
    els.resultsPanel.style.display = 'none';
    els.inputSection.style.display = 'block';
    els.promptInput.value = '';
    els.errorBanner.style.display = 'none';
    
    removeAttachment('top');
    removeAttachment('bottom');
    
    els.trustBar.style.width = '0%';
    els.confidenceBar.style.width = '0%';
    els.trustBar.style.background = 'var(--accent)';
    
    els.inputSection.style.opacity = '0';
    setTimeout(() => {
        els.inputSection.style.opacity = '1';
        if (document.activeElement !== els.promptInput) {
            els.promptInput.focus();
        }
    }, 50);
    
    els.mainContent.scrollTo({ top: 0, behavior: 'smooth' });
}

// Run on start
initApp();
