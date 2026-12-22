/* Toasts, share links and verdict card image export */

/* --- Custom Toast Notification --- */
function showToast(message) {
    let container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i data-lucide="check-circle"></i> <span>${message}</span>`;
    container.appendChild(toast);
    lucide.createIcons();
    
    setTimeout(() => {
        if (container.contains(toast)) container.removeChild(toast);
    }, 3000);
}

/* --- Share Feature --- */
function getSiteBaseUrl() {
    return window.location.origin + window.location.pathname;
}

function openShareModal(id) {
    const shareLink = id ? `${getSiteBaseUrl()}?intel=${encodeURIComponent(id)}` : getSiteBaseUrl();
    document.getElementById('share-link-input').value = shareLink;
    document.getElementById('share-modal').classList.add('active');
}

function closeShareModal() {
    document.getElementById('share-modal').classList.remove('active');
}

function copyShareLink() {
    const input = document.getElementById('share-link-input');
    input.select();
    document.execCommand('copy');
    const prefix = i18n[currentLang]?.toast_copied || "Link copied:";
    showToast(`${prefix} ${input.value}`);
    closeShareModal();
}

function shareSocial(platform) {
    const link = document.getElementById('share-link-input').value;
    const encoded = encodeURIComponent(link);
    const text = encodeURIComponent("Yaqeen | Navigate the Noise");
    const shareUrls = {
        Facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
        WhatsApp: `https://wa.me/?text=${text}%20${encoded}`,
        X: `https://twitter.com/intent/tweet?text=${text}&url=${encoded}`
    };

    if (shareUrls[platform]) {
        window.open(shareUrls[platform], '_blank', 'noopener,noreferrer,width=640,height=560');
        showToast(`Sharing to ${platform}...`);
        setTimeout(closeShareModal, 600);
    } else {
        // Instagram has no direct web share endpoint: copy the link instead.
        copyShareLink();
        showToast("Link copied - paste it into your Instagram story or bio.");
    }
}

/* --- Export Verdict Card (HTML Canvas Image Generation) --- */
function generateVerdictCard(historyId = null, event = null) {
    if (event) {
        event.stopPropagation();
        document.querySelectorAll('.action-dropdown').forEach(m => m.classList.remove('active'));
        if (els.historyList) {
            els.historyList.classList.remove('has-active-menu');
            els.historyList.querySelectorAll('.history-item').forEach(item => item.classList.remove('focus-active'));
        }
    }

    let claim, verdict, score, vColor = '#8b8b8b';

    if (historyId && currentUser) {
        let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db'));
        let item = usersDb[currentUser].history.find(h => h.id === historyId);
        if (!item) return;

        claim = item.prompt || "Unknown Intelligence Claim";
        const trustScore = item.data.trust_score !== undefined ? item.data.trust_score : (item.data.final_result ? 80 : 20);
        score = trustScore + "%";

        if (trustScore > 60) {
            verdict = "LIKELY TRUE";
            vColor = '#5ccea0';
        } else if (trustScore < 40) {
            verdict = "LIKELY FALSE";
            vColor = '#e05c5c';
        } else {
            verdict = "UNCERTAIN";
            vColor = '#8b8b8b';
        }
    } else {
        claim = els.promptInput.value || "Unknown Intelligence Claim";
        verdict = els.verdictTitle.innerText || "ANALYSIS INCOMPLETE";
        score = els.trustScoreVal.innerText || "0%";
        
        if(verdict.includes('TRUE')) vColor = '#5ccea0';
        else if(verdict.includes('FALSE')) vColor = '#e05c5c';
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');

    const drawContent = () => {
        // BG (Dark Gradient)
        const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grd.addColorStop(0, "#1a1a1a");
        grd.addColorStop(1, "#0f0f0f");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Frame Border
        ctx.strokeStyle = '#c9a84c';
        ctx.lineWidth = 12;
        ctx.strokeRect(50, 50, canvas.width - 100, canvas.height - 100);

        // Logo & Header
        ctx.textAlign = 'left';
        
        // Draw external logo image on canvas
        if (logoImg.complete && logoImg.naturalWidth !== 0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(400, 125, 35, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(logoImg, 365, 90, 70, 70);
            ctx.restore();
        } else {
            // Fallback to geometric icon
            ctx.strokeStyle = '#c9a84c';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.arc(400, 130, 20, -Math.PI/2, Math.PI, false);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(390, 130);
            ctx.lineTo(398, 138);
            ctx.lineTo(418, 118);
            ctx.stroke();
            ctx.beginPath();
            ctx.fillStyle = '#c9a84c';
            ctx.arc(384, 114, 4, 0, Math.PI*2);
            ctx.fill();
        }

        ctx.fillStyle = '#c9a84c';
        ctx.font = 'bold 44px monospace';
        ctx.fillText('YAQEEN', 455, 118);
        ctx.fillStyle = '#8b8b8b';
        ctx.font = 'italic 28px serif';
        ctx.fillText('Navigate the Noise', 455, 152);

        // Verdict Box
        ctx.fillStyle = vColor;
        ctx.globalAlpha = 0.1;
        ctx.fillRect(100, 200, canvas.width - 200, 150);
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = vColor;
        ctx.lineWidth = 4;
        ctx.strokeRect(100, 200, canvas.width - 200, 150);

        ctx.textAlign = 'center';
        ctx.fillStyle = vColor;
        ctx.font = 'bold 60px monospace';
        ctx.fillText(`VERDICT: ${verdict}`, canvas.width / 2, 295);

        // --- TEXT TRUNCATION AND WRAPPING ---
        // We keep line breaks intact, and smartly truncate at exactly 400 characters
        let safeClaim = claim.trim();
        if (safeClaim.length > 400) {
            // Try to cut at the last space within the 400 character limit to avoid splitting words
            let truncated = safeClaim.substring(0, 400);
            let lastSpaceIndex = truncated.lastIndexOf(' ');
            if (lastSpaceIndex > 0) {
                truncated = truncated.substring(0, lastSpaceIndex);
            }
            safeClaim = truncated + ' ... [still continues]';
        }

        // Claim Text Wrap - ALIGNED CENTER
        ctx.fillStyle = '#e8e4dc';
        ctx.font = 'italic 38px serif'; 
        ctx.textAlign = 'center'; // Make it flow from the center
        
        // Draw paragraph text perfectly centered (x = canvas.width / 2).
        // Max width is canvas.width - 260 (leaves 130px padding on each side, far from the 50px cadre).
        wrapText(ctx, `"${safeClaim}"`, canvas.width / 2, 460, canvas.width - 260, 60);

        // Trust Score Block
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(100, 1100, canvas.width - 200, 400);
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 2;
        ctx.strokeRect(100, 1100, canvas.width - 200, 400);

        ctx.fillStyle = '#c9a84c';
        ctx.font = '40px monospace';
        ctx.textAlign = 'center'; // Re-center alignment for score card
        ctx.fillText('TRUST SCORE', canvas.width / 2, 1200);

        ctx.fillStyle = '#e8e4dc';
        ctx.font = 'bold 160px serif';
        ctx.fillText(score, canvas.width / 2, 1380);

        // Footer
        ctx.textAlign = 'center';
        ctx.fillStyle = '#8b8b8b';
        ctx.font = '22px monospace';
        ctx.fillText('© 2026 Yaqeen | NeoChip Dev | NeoChip Smart Club - All Rights Reserved.', canvas.width / 2, 1780);
        
        ctx.fillStyle = '#c9a84c';
        ctx.font = 'bold 26px monospace';
        ctx.fillText('aracs.github.io/Yaqeen', canvas.width / 2, 1830);
    };

    // Load local brand logo (same-origin, so the canvas stays untainted)
    const logoImg = new Image();
    logoImg.src = "assets/yaqeen-logo.png";

    logoImg.onload = () => {
        drawContent();
        triggerDownload();
    };

    logoImg.onerror = () => {
        drawContent(); // Draw without image if blocked
        triggerDownload();
    };

    function triggerDownload() {
        const link = document.createElement('a');
        link.download = 'Yaqeen_Verdict_Card.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
}

// Helper Function to Wrap Canvas Text Safely
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    // Split by actual paragraph breaks (newlines) to preserve them
    const paragraphs = text.split('\n');
    let currentY = y;
    
    for(let p = 0; p < paragraphs.length; p++) {
        let words = paragraphs[p].split(' ');
        let line = '';
        
        for(let n = 0; n < words.length; n++) {
            let currentWord = words[n];
            
            // Prevent single massive words (like long URLs) from breaking outside the borders
            if (ctx.measureText(currentWord).width > maxWidth) {
                // Split massive word into smaller chunks of roughly 30 characters
                currentWord = currentWord.match(/.{1,30}/g).join(' ');
                const subWords = currentWord.split(' ');
                words.splice(n, 1, ...subWords);
                currentWord = words[n]; // reset current word to the first chunk
            }

            const testLine = line + currentWord + ' ';
            const metrics = ctx.measureText(testLine);
            
            if (metrics.width > maxWidth && n > 0) {
                ctx.fillText(line.trim(), x, currentY);
                line = currentWord + ' ';
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line.trim(), x, currentY);
        currentY += lineHeight; // add space for the next paragraph
    }
}
