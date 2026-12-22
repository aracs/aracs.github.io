/* Trending Radar view and comments */

/* --- Commenting Feature --- */
function addEmoji(trendId, emoji) {
    const input = document.getElementById(`comment-input-${trendId}`);
    if(input) {
        input.value += emoji;
        input.focus();
    }
}

function submitComment(trendId) {
    if (!requireAuth("Agent authentication required to comment.")) return;
    const input = document.getElementById(`comment-input-${trendId}`);
    const text = input.value.trim();
    if (!text) return;

    const thread = document.getElementById(`thread-${trendId}`);
    
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db')) || {};
    let displayString = usersDb[currentUser]?.fullName || currentUser || "Agent";
    let userPhoto = usersDb[currentUser]?.photo;

    let avatarHTML = userPhoto 
        ? `<div class="agent-avatar" style="background: transparent; padding: 0;"><img src="${userPhoto}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid var(--accent);"></div>`
        : `<div class="agent-avatar" style="background: var(--accent); color: var(--bg-color);"><i data-lucide="user"></i></div>`;

    const newComment = document.createElement('div');
    newComment.className = 'comment-node';
    newComment.innerHTML = `
        ${avatarHTML}
        <div class="comment-body">
            <div class="comment-author">${displayString} <span>Just now</span></div>
            <div class="comment-text">${text}</div>
            <div class="comment-actions">
                <span onclick="likeComment(this)"><i data-lucide="thumbs-up"></i> <b class="like-count">0</b></span>
                <span onclick="showReplyInput(this)"><i data-lucide="corner-down-right"></i> ${i18n[currentLang].lbl_reply}</span>
            </div>
        </div>
    `;
    thread.prepend(newComment);
    input.value = '';
    lucide.createIcons();
}

function likeComment(elem) {
    if (!requireAuth("Agent authentication required.")) return;
    const countElem = elem.querySelector('.like-count');
    let count = parseInt(countElem.innerText);
    
    if (elem.classList.contains('liked')) {
        elem.classList.remove('liked');
        countElem.innerText = count - 1;
    } else {
        elem.classList.add('liked');
        countElem.innerText = count + 1;
    }
}

function showReplyInput(elem) {
    if (!requireAuth("Agent authentication required.")) return;
    const parentBody = elem.closest('.comment-body');
    
    if(parentBody.querySelector('.reply-input-wrapper')) {
        parentBody.querySelector('.reply-input-wrapper').remove();
        return;
    }

    const replyWrapper = document.createElement('div');
    replyWrapper.className = 'reply-input-wrapper';
    replyWrapper.style.cssText = 'display: flex; gap: 0.5rem; margin-top: 1rem; align-items: center;';
    replyWrapper.innerHTML = `
        <input type="text" class="form-input" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; border-radius: 20px;" placeholder="${i18n[currentLang].lbl_reply}...">
        <button class="btn-primary" style="padding: 0.4rem; width: 32px; height: 32px; border-radius: 50%; min-width: auto;" onclick="submitReply(this)">
            <i data-lucide="send" style="width:14px; height:14px; margin:0;"></i>
        </button>
    `;
    parentBody.appendChild(replyWrapper);
    lucide.createIcons();
    replyWrapper.querySelector('input').focus();
}

function submitReply(btn) {
    const input = btn.previousElementSibling;
    const text = input.value.trim();
    if (!text) return;

    const parentNode = btn.closest('.comment-node');
    
    let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db')) || {};
    let displayString = usersDb[currentUser]?.fullName || currentUser || "Agent";
    let userPhoto = usersDb[currentUser]?.photo;

    let avatarHTML = userPhoto 
        ? `<div class="agent-avatar" style="width: 28px; height: 28px; background: transparent; padding: 0;"><img src="${userPhoto}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid var(--accent);"></div>`
        : `<div class="agent-avatar" style="width: 28px; height: 28px; background: var(--accent); color: var(--bg-color);"><i data-lucide="user"></i></div>`;

    const replyNode = document.createElement('div');
    replyNode.className = 'comment-node reply';
    replyNode.style.marginTop = '1rem';
    replyNode.innerHTML = `
        ${avatarHTML}
        <div class="comment-body" style="padding: 0.75rem;">
            <div class="comment-author" style="font-size: 0.75rem;">${displayString} <span>Just now</span></div>
            <div class="comment-text" style="font-size: 0.85rem;">${text}</div>
            <div class="comment-actions">
                <span onclick="likeComment(this)"><i data-lucide="thumbs-up" style="width:12px;height:12px;"></i> <b class="like-count">0</b></span>
            </div>
        </div>
    `;
    
    parentNode.parentNode.insertBefore(replyNode, parentNode.nextSibling);
    btn.closest('.reply-input-wrapper').remove();
    lucide.createIcons();
}

/* --- Navigation Tabs --- */
function switchView(viewName) {
    document.querySelectorAll('.app-tab').forEach(tab => tab.classList.remove('active'));
    document.getElementById(`tab-${viewName}`).classList.add('active');
    
    if(viewName === 'analysis') {
        document.getElementById('trending-view').style.display = 'none';
        document.getElementById('analysis-view').style.display = 'flex';
    } else {
        document.getElementById('analysis-view').style.display = 'none';
        document.getElementById('trending-view').style.display = 'flex';
        renderTrending(); 
    }
}

/* --- Trending Logic --- */
function setTrendingScope(scope) {
    currentTrendingScope = scope;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`filter-${scope}`).classList.add('active');
    renderTrending();
}

function toggleComments(id) {
    const drawer = document.getElementById(`comments-${id}`);
    if (drawer) {
        drawer.classList.toggle('active');
    }
}

function handleReaction(btnElem, type) {
    if (!requireAuth("Agent authentication required to log intelligence reactions.")) return;
    
    const isActive = btnElem.classList.contains('active');
    const parent = btnElem.parentElement;
    
    parent.querySelectorAll('.react-btn').forEach(btn => {
        if (btn !== btnElem && (btn.classList.contains('upvote') || btn.classList.contains('downvote'))) {
            btn.classList.remove('active');
        }
    });

    if (isActive) {
        btnElem.classList.remove('active');
    } else {
        btnElem.classList.add('active');
    }
}

function renderTrending() {
    const feed = document.getElementById('trending-feed');
    feed.innerHTML = '';
    
    const trends = mockTrendingData[currentTrendingScope];
    
    // Get current user photo if exists
    let userPhoto = "";
    if (currentUser) {
        let usersDb = JSON.parse(localStorage.getItem('yaqeen_users_db')) || {};
        userPhoto = usersDb[currentUser]?.photo || "";
    }
    let inputAvatarHTML = userPhoto 
        ? `<div class="agent-avatar" style="background: transparent; padding: 0;"><img src="${userPhoto}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid var(--border);"></div>`
        : `<div class="agent-avatar"><i data-lucide="user"></i></div>`;
    
    trends.forEach((t, idx) => {
        let badgeClass, badgeIcon, badgeText;
        
        if (t.verdict === 'verified') {
            badgeClass = 'trend-v-true'; badgeIcon = 'check-circle'; badgeText = i18n[currentLang].lbl_verified;
        } else if (t.verdict === 'debunked') {
            badgeClass = 'trend-v-false'; badgeIcon = 'x-circle'; badgeText = i18n[currentLang].lbl_debunked;
        } else {
            badgeClass = 'trend-v-uncertain'; badgeIcon = 'alert-triangle'; badgeText = i18n[currentLang].lbl_uncertain;
        }

        const animDelay = `${idx * 0.15}s`;
        
        // Agents Investigating Randomized
        const agentsCount = Math.floor(Math.random() * 80) + 12;
        const hotHTML = t.comments > 100 ? `<div class="hot-badge"><i data-lucide="flame"></i> ${i18n[currentLang].hot || "HOT"}</div>` : '';

        const cardHTML = `
            <div class="trend-card" style="animation-delay: ${animDelay};">
                <div class="trend-meta">
                    <div style="display: flex; gap: 1rem; align-items: center; margin-bottom: 0.5rem;">
                        <span class="trend-source"><i data-lucide="globe"></i> ${t.source}</span>
                        <span class="trend-time">${t.time}</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap;">
                        ${hotHTML}
                        <div class="live-pulse">
                            <span class="pulse-dot"></span>
                            <span>${agentsCount} ${i18n[currentLang].agents_investigating}</span>
                        </div>
                    </div>
                </div>
                
                <h3 class="trend-claim">${t.claim}</h3>
                
                <div class="trend-verdict-wrapper ${badgeClass}">
                    <i data-lucide="${badgeIcon}"></i> ${badgeText}
                </div>

                <div class="trend-interactions">
                    <button class="react-btn upvote" onclick="handleReaction(this, 'up')">
                        <i data-lucide="arrow-up-circle"></i> ${t.upvotes} <span style="margin-left:4px; opacity:0.7; display:none;" class="lbl-cor"></span>
                    </button>
                    <button class="react-btn downvote" onclick="handleReaction(this, 'down')">
                        <i data-lucide="arrow-down-circle"></i> ${t.downvotes}
                    </button>
                    <button class="react-btn comment-btn" onclick="toggleComments('${t.id}')">
                        <i data-lucide="message-square"></i> ${t.comments}
                    </button>
                    <button class="react-btn share" style="margin-left: auto;" onclick="openShareModal('${t.id}')">
                        <i data-lucide="share-2"></i>
                    </button>
                </div>

                <!-- Comments Drawer -->
                <div class="comments-drawer" id="comments-${t.id}">
                    <div class="comment-input-area">
                        ${inputAvatarHTML}
                        <div class="input-box">
                            <input type="text" id="comment-input-${t.id}" placeholder="${i18n[currentLang].ph_comment}" onkeypress="if(event.key === 'Enter') submitComment('${t.id}')"/>
                            <button class="emoji-btn" onclick="addEmoji('${t.id}', '🔥')">🔥</button>
                            <button class="emoji-btn" onclick="addEmoji('${t.id}', '👀')">👀</button>
                            <button class="emoji-btn" onclick="addEmoji('${t.id}', '🤔')">🤔</button>
                        </div>
                        <button class="send-btn" onclick="submitComment('${t.id}')"><i data-lucide="send" style="width:16px;height:16px;"></i></button>
                    </div>
                    <div class="comment-thread" id="thread-${t.id}">
                        <div class="comment-node">
                            <div class="agent-avatar"><i data-lucide="user-check"></i></div>
                            <div class="comment-body">
                                <div class="comment-author">Agent_X_99 <span>1h ago</span></div>
                                <div class="comment-text">Initial forensics confirm source manipulation. Metadata stripped from original file.</div>
                                <div class="comment-actions">
                                    <span onclick="likeComment(this)"><i data-lucide="thumbs-up"></i> <b class="like-count">45</b></span>
                                    <span onclick="showReplyInput(this)"><i data-lucide="corner-down-right"></i> ${i18n[currentLang].lbl_reply}</span>
                                </div>
                            </div>
                        </div>
                        <div class="comment-node reply">
                            <div class="agent-avatar"><i data-lucide="shield"></i></div>
                            <div class="comment-body">
                                <div class="comment-author">Yaqeen_Lead <span>45m ago</span></div>
                                <div class="comment-text">Understood. Global databanks updated to flag this payload. Good work.</div>
                                <div class="comment-actions">
                                    <span onclick="likeComment(this)"><i data-lucide="thumbs-up"></i> <b class="like-count">12</b></span>
                                    <span onclick="showReplyInput(this)"><i data-lucide="corner-down-right"></i> ${i18n[currentLang].lbl_reply}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        feed.innerHTML += cardHTML;
    });
    
    lucide.createIcons();
}
