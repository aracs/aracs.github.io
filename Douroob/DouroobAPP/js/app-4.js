    /* ==========================================================================
       4. APPLICATION CORE MODULE (app.js)
       ========================================================================== */
// ==================== APPLICATION LOGIC MODULE ====================

// --- DRAG TO SCROLL LOGIC ---
        let isDragging = false;
        let startX;
        let scrollLeft;

        function startDrag(e, slider) {
            isDragging = true;
            slider.classList.add('cursor-grabbing');
            slider.classList.remove('cursor-grab');
            // Remove snap while dragging for smoother feel
            slider.classList.remove('snap-x');
            startX = e.pageX - slider.offsetLeft;
            scrollLeft = slider.scrollLeft;
        }

        function stopDrag(slider) {
            isDragging = false;
            slider.classList.remove('cursor-grabbing');
            slider.classList.add('cursor-grab');
            // Re-add snap when done
            slider.classList.add('snap-x');
        }

        function doDrag(e, slider) {
            if (!isDragging) return;
            e.preventDefault();
            const x = e.pageX - slider.offsetLeft;
            const walk = (x - startX) * 2; // Scroll speed multiplier
            slider.scrollLeft = scrollLeft - walk;
        }

        function getSuggestedPeopleHTML(title, start, count) {
            if (!state.currentUser) return '';
            
            // Get potential suggestions (exclude self, friends, and blocked)
            const blocked = state.currentUser.blockedUsers || [];
            const suggestions = state.users.filter(u => 
                u.type === 'user' && 
                u.id !== 'current' && 
                !(state.currentUser.friends || []).includes(u.id) &&
                !blocked.includes(u.id)
            );
            
            // Get slice for this specific carousel
            const slice = suggestions.slice(start, start + count);
            if (slice.length === 0) return '';
            
            const carouselId = 'suggested-' + Math.random().toString(36).substr(2,9);

            const cardsHtml = slice.map(u => `
                <div class="glass min-w-[150px] w-[150px] shrink-0 snap-start rounded-xl p-4 flex flex-col items-center text-center border border-slate-700/50 hover:border-slate-500 transition group relative overflow-hidden select-none" onclick="openMiniProfile('${u.id}')">
                    <div class="absolute top-0 left-0 w-full h-12 bg-gradient-to-b from-dz-primary/20 to-transparent opacity-50"></div>
                    <!-- pointer-events-none prevents image dragging interfering with scroll -->
                    <img src="${u.avatar}" class="w-16 h-16 rounded-full border-2 border-slate-700 group-hover:border-dz-primary transition mb-3 object-cover relative z-10 bg-slate-800 pointer-events-none">
                    <h4 class="text-sm font-bold text-slate-200 truncate w-full relative z-10">${u.name}</h4>
                    <p class="text-[10px] text-slate-500 truncate w-full mb-3 relative z-10">${u.bio}</p>
                    <button class="bg-slate-800 hover:bg-dz-primary hover:text-white text-dz-primary text-xs font-medium py-1.5 px-4 rounded-full transition w-full border border-dz-primary/30 relative z-10" onclick="event.stopPropagation(); openMiniProfile('${u.id}')">View Profile</button>
                </div>
            `).join('');

            return `
            <div class="mb-6 mt-2 fade-in relative group/carousel">
                <h3 class="text-sm font-bold text-white mb-3 flex items-center gap-2 px-1"><i class="fa-solid fa-user-plus text-dz-primary"></i> ${title}</h3>
                
                <!-- Left Nav Button -->
                <button onclick="document.getElementById('${carouselId}').scrollBy({left: -200, behavior: 'smooth'})" class="absolute left-0 top-[60%] -translate-y-1/2 z-20 bg-slate-900/90 hover:bg-dz-primary text-white w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition shadow-lg backdrop-blur-sm border border-slate-600">
                    <i class="fa-solid fa-chevron-left text-xs"></i>
                </button>

                <div id="${carouselId}" class="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x px-1 cursor-grab active:cursor-grabbing"
                    onmousedown="startDrag(event, this)" 
                    onmouseleave="stopDrag(this)" 
                    onmouseup="stopDrag(this)" 
                    onmousemove="doDrag(event, this)">
                    ${cardsHtml}
                </div>

                <!-- Right Nav Button -->
                <button onclick="document.getElementById('${carouselId}').scrollBy({left: 200, behavior: 'smooth'})" class="absolute right-0 top-[60%] -translate-y-1/2 z-20 bg-slate-900/90 hover:bg-dz-primary text-white w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition shadow-lg backdrop-blur-sm border border-slate-600">
                    <i class="fa-solid fa-chevron-right text-xs"></i>
                </button>
            </div>
            `;
        }

        function renderSidebars() {
            if (!state.currentUser || !state.currentUser.interests) return;
            
            // Render Communities
            const list = state.currentUser.interests.map(id => communities.find(c => c.id === id)).filter(c=>c);
            const myCommsContainer = document.getElementById('my-communities-list');
            if(myCommsContainer) myCommsContainer.innerHTML = list.map(c => `<li class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition cursor-pointer" onclick="openCommunityProfile('${c.id}')"><div class="w-8 h-8 shrink-0 rounded-lg bg-slate-800/50 flex items-center justify-center"><i class="fa-solid ${c.icon} ${c.color}"></i></div><span class="text-xs font-semibold text-slate-300 sidebar-text break-words whitespace-normal leading-snug">${c.name}</span></li>`).join('');
            
            const otherList = communities.filter(c => !state.currentUser.interests.includes(c.id));
            const allCommsContainer = document.getElementById('all-communities-list');
            if(allCommsContainer) {
                allCommsContainer.innerHTML = otherList.map(c => `
                    <li class="explore-community-item relative flex items-center p-2 rounded-xl transition-all duration-300 group overflow-hidden min-h-[48px] select-none cursor-pointer" onclick="openCommunityProfile('${c.id}')">
                        <!-- Blurry Community Icon Backdrop (active on hover) -->
                        <div class="explore-hover-backdrop absolute inset-0 rounded-xl overflow-hidden pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-0 sidebar-action">
                            <div class="blurry-community-icon absolute inset-0 flex items-center justify-center overflow-hidden">
                                <i class="fa-solid ${c.icon} ${c.color}"></i>
                            </div>
                            <div class="explore-hover-glass absolute inset-0"></div>
                        </div>

                        <!-- Anchor Community Icon (Always visible) -->
                        <div class="relative z-10 w-8 h-8 shrink-0 rounded-lg bg-slate-800/60 border border-slate-700/50 flex items-center justify-center overflow-hidden mr-3 rtl:mr-0 rtl:ml-3 shadow-sm transition-transform duration-200 group-hover:scale-105">
                            <i class="fa-solid ${c.icon} ${c.color} text-sm"></i>
                        </div>

                        <!-- Name & Actions Slot -->
                        <div class="relative z-10 flex-1 min-w-0 flex items-center h-full sidebar-text">
                            <!-- Full Community Name (Always shown, never truncated, hidden on hover) -->
                            <span class="community-full-name text-xs font-semibold text-slate-200 group-hover:opacity-0 group-hover:scale-95 group-hover:pointer-events-none transition-all duration-200 break-words whitespace-normal leading-snug">
                                ${c.name}
                            </span>

                            <!-- Explore & Join Buttons (Hidden normally, shown on hover on blurry icon background) -->
                            <div class="explore-hover-actions absolute inset-0 flex items-center justify-end rtl:justify-start gap-1.5 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 pr-1 rtl:pr-0 rtl:pl-1 sidebar-action">
                                <button onclick="event.stopPropagation(); openCommunityProfile('${c.id}')" class="explore-btn" title="Explore ${c.name}">
                                    <i class="fa-regular fa-compass"></i>
                                    <span>Explore</span>
                                </button>
                                <button onclick="event.stopPropagation(); confirmJoinCommunity('${c.id}')" class="join-btn" title="Join ${c.name}">
                                    <i class="fa-solid fa-plus"></i>
                                    <span>Join</span>
                                </button>
                            </div>
                        </div>
                    </li>`).join('');
            }

            // Render Friends List
            const friendsContainer = document.getElementById('friends-list');
            if (friendsContainer) {
                const blocked = state.currentUser.blockedUsers || [];
                const friends = (state.currentUser.friends || [])
                    .filter(id => !blocked.includes(id))
                    .map(id => findUser(id))
                    .filter(u => u);

                document.getElementById('online-count').textContent = friends.length;
                const fabBadge = document.getElementById('fab-online-badge');
                if (fabBadge) fabBadge.textContent = friends.length;
                friendsContainer.innerHTML = friends.map(u => `
                    <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/60 transition cursor-pointer group user-row" title="${u.name} (Online)" onclick="openFullChat(); setTimeout(()=>openFCActive('${u.id}', 'user'), 100)">
                        <div class="relative user-avatar-container shrink-0">
                            <img src="${u.avatar}" class="w-9 h-9 rounded-full border border-slate-600">
                            <span class="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-slate-900 rounded-full"></span>
                        </div>
                        <div class="flex-1 min-w-0 sidebar-text">
                            <p class="text-sm font-bold text-slate-200 truncate group-hover:text-white">${u.name}</p>
                            <p class="text-[10px] text-slate-500 truncate">Online</p>
                        </div>
                        <button class="opacity-0 group-hover:opacity-100 text-dz-primary sidebar-action shrink-0"><i class="fa-regular fa-comment-dots"></i></button>
                    </div>
                `).join('');
            }

            // Render Groups List
            const groupsContainer = document.getElementById('groups-list');
            if (groupsContainer) {
                groupsContainer.innerHTML = (state.groups || []).map(g => `
                    <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/60 transition cursor-pointer group user-row" title="${g.name} (${g.members} members)" onclick="openFullChat(); setTimeout(()=>openFCActive('${g.id}', 'group'), 100)">
                        <div class="relative user-avatar-container shrink-0 w-9 h-9 rounded-xl ${g.bg} flex items-center justify-center">
                            <i class="fa-solid ${g.icon} ${g.color} text-sm"></i>
                        </div>
                        <div class="flex-1 min-w-0 sidebar-text">
                            <p class="text-sm font-bold text-slate-200 truncate group-hover:text-white">${g.name}</p>
                            <p class="text-[10px] text-slate-500 truncate">${g.members} members</p>
                        </div>
                        <button class="opacity-0 group-hover:opacity-100 text-dz-primary sidebar-action shrink-0"><i class="fa-solid fa-users"></i></button>
                    </div>
                `).join('');
            }

            const ministryMap = {
                'min_startups': ['startups'],
                'min_digit': ['it'],
                'min_culture': ['culture', 'acting', 'singing', 'literature', 'showcase'],
                'min_sports': ['sports', 'gaming'],
                'min_ind': ['mech', 'elec'],
                'min_he': ['literature', 'showcase']
            };
            const userInterests = state.currentUser.interests || [];
            const relevantMinistries = state.users.filter(u => {
                if (u.type !== 'ministry') return false;
                const linkedComms = ministryMap[u.id] || [];
                return linkedComms.some(c => userInterests.includes(c));
            });

            const supervisorsList = document.getElementById('supervisors-list');
            if(supervisorsList) {
                if(relevantMinistries.length > 0) {
                    supervisorsList.innerHTML = relevantMinistries.map(u => `
                        <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/40 transition group cursor-pointer user-row" onclick="openFullChat(); setTimeout(()=>openFCActive('${u.id}', 'ministry'), 100)">
                            <div class="user-avatar-container shrink-0"><img src="${u.avatar}" class="w-9 h-9 rounded-full border border-slate-600"></div>
                            <div class="flex-1 min-w-0 sidebar-text">
                                <p class="text-sm font-bold text-slate-200 truncate group-hover:text-white">${u.name}</p>
                                <p class="text-[10px] text-slate-500 truncate">${u.bio}</p>
                            </div>
                        </div>
                    `).join('');
                } else {
                    supervisorsList.innerHTML = '<p class="text-xs text-slate-500 p-2 sidebar-text">Join communities to see their ministries.</p>';
                }
            }

            // Render Nearby Users
            renderNearbyUsers();
        }

        function toggleNearbyUsers() {
            const list = document.getElementById('nearby-users-list');
            const arrow = document.getElementById('nearby-arrow');
            if (list) {
                const isExpanded = list.classList.toggle('expanded');
                list.classList.toggle('collapsed', !isExpanded);
                if (arrow) {
                    arrow.style.transform = '';
                    arrow.classList.toggle('-rotate-90', !isExpanded);
                }
            }
        }
        window.toggleNearbyUsers = toggleNearbyUsers;

        function renderNearbyUsers() {
            const container = document.getElementById('nearby-users-list');
            if (!container || !state.currentUser) return;

            // Check if current user has valid location
            if (!state.currentUser.lat || !state.currentUser.lng) {
                container.innerHTML = `
                    <div class="text-center p-3">
                        <i class="fa-solid fa-location-crosshairs text-2xl text-slate-600 mb-2"></i>
                        <p class="text-[10px] text-slate-500 sidebar-text">Set your location to see nearby users</p>
                        <button onclick="openPrivacySettingsModal()" class="mt-2 text-[10px] bg-dz-primary/20 text-dz-primary px-3 py-1.5 rounded-full hover:bg-dz-primary/30 transition">
                            <i class="fa-solid fa-gear mr-1"></i> Edit Settings
                        </button>
                    </div>
                `;
                return;
            }

            // Sort all users (except current and blocked) by distance
            const blocked = state.currentUser.blockedUsers || [];
            const nearby = state.users
                .filter(u => u.id !== state.currentUser.id && u.id !== 'current' && !blocked.includes(u.id) && u.lat && u.lng)
                .map(u => {
                    const privacy = u.privacySettings?.distanceVisibility || u.privacySettings?.seeLocation || 'everyone';
                    const isFriend = state.currentUser.friends && state.currentUser.friends.includes(u.id);
                    let dist = null;
                    if (privacy === 'everyone' || (privacy === 'friends' && isFriend)) {
                        dist = calculateDistance(state.currentUser.lat, state.currentUser.lng, u.lat, u.lng);
                    }
                    return { ...u, distance: dist };
                })
                .filter(u => u.distance !== null)
                .sort((a, b) => a.distance - b.distance)
                .slice(0, 10); // Show top 10 nearest

            if (nearby.length > 0) {
                container.innerHTML = nearby.map(u => `
                    <div class="user-row flex items-center justify-between p-2 rounded-xl hover:bg-slate-800/80 transition group cursor-pointer" onclick="openMiniProfile('${u.id}')">
                        <div class="flex items-center gap-3 overflow-hidden">
                            <div class="relative user-avatar-container">
                                <img src="${u.avatar}" class="w-9 h-9 rounded-full border border-slate-700 object-cover shadow-sm group-hover:border-dz-primary transition-colors">
                                ${u.verified ? '<div class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-dz-primary border-2 border-slate-900 rounded-full flex items-center justify-center shadow-md"><i class="fa-solid fa-check text-[7px] text-white"></i></div>' : ''}
                            </div>
                            <div class="flex-1 min-w-0">
                                <p class="text-xs font-bold text-white truncate group-hover:text-dz-primary transition-colors">${u.name}</p>
                                <p class="text-[10px] text-dz-primary font-medium"><i class="fa-solid fa-route mr-1"></i>${u.distance.toFixed(1)} km away</p>
                            </div>
                        </div>
                    </div>
                `).join('');
            } else {
                container.innerHTML = `
                    <div class="text-center p-3">
                        <i class="fa-solid fa-user-slash text-2xl text-slate-600 mb-2"></i>
                        <p class="text-[10px] text-slate-500 sidebar-text">No nearby users visible</p>
                        <p class="text-[9px] text-slate-600 mt-1">Users may have hidden their location</p>
                    </div>
                `;
            }
        }

        // --- PROFILE & COMMUNITY LOGIC ---
        function openMiniProfile(id) {
            let user = findUser(id);
            if (user) {
                state.selectedProfileId = user.id;
                document.getElementById('mini-avatar').src = user.avatar;
                document.getElementById('mini-name').textContent = user.name;
                document.getElementById('mini-bio').textContent = user.bio || 'Member';
                document.getElementById('mini-location').textContent = user.location || 'Algeria';
                document.getElementById('mini-joined').textContent = user.joined || '2024';
                document.getElementById('mini-followers').textContent = formatNumber(user.followers || 0);
                document.getElementById('mini-following').textContent = formatNumber(user.following || 0);
                document.getElementById('mini-likes').textContent = formatNumber(user.likes || 0);

                // Distance calculation for mini profile
                const miniDistContainer = document.getElementById('mini-distance-container');
                const miniDistSpan = document.getElementById('mini-distance');
                if (miniDistContainer && miniDistSpan) {
                    if (user.id !== state.currentUser.id && user.id !== 'current') {
                        const privacy = user.privacySettings?.distanceVisibility || user.privacySettings?.seeLocation || 'everyone';
                        const isFriend = state.currentUser.friends && state.currentUser.friends.includes(user.id);

                        if (privacy === 'everyone' || (privacy === 'friends' && isFriend)) {
                            const dist = calculateDistance(state.currentUser.lat, state.currentUser.lng, user.lat, user.lng);
                            if (dist !== null) {
                                miniDistSpan.textContent = `${dist.toFixed(1)} km away`;
                                miniDistContainer.classList.remove('hidden');
                            } else {
                                miniDistContainer.classList.add('hidden');
                            }
                        } else {
                            miniDistContainer.classList.add('hidden');
                        }
                    } else {
                        miniDistContainer.classList.add('hidden');
                    }
                }

                // Block/Report buttons visibility for mini profile
                const miniSocialActions = document.getElementById('mini-social-actions');
                const miniBlockBtn = document.getElementById('mini-block-btn');
                const miniReportBtn = document.getElementById('mini-report-btn');
                if (miniSocialActions) {
                    if (user.id === state.currentUser.id || user.id === 'current') {
                        miniSocialActions.classList.add('hidden');
                    } else {
                        miniSocialActions.classList.remove('hidden');
                        if (miniBlockBtn) miniBlockBtn.onclick = () => blockUser(user.id);
                        if (miniReportBtn) miniReportBtn.onclick = () => reportUser(user.id);
                    }
                }

                // Display verified badge
                const verifiedBadge = document.getElementById('mini-verified-badge');
                if (user.verified) {
                    verifiedBadge.classList.remove('hidden');
                    verifiedBadge.classList.remove('ministry', 'founder', 'notable');
                    if (user.type === 'ministry') {
                        verifiedBadge.classList.add('ministry');
                    } else if (user.id === 'founder1' || user.id === 'founder2' || user.id === 'neochipclub') {
                        verifiedBadge.classList.add('founder');
                    } else {
                        verifiedBadge.classList.add('notable');
                    }
                } else {
                    verifiedBadge.classList.add('hidden');
                }

                // Apply custom banner if available
                const bannerDiv = document.getElementById('mini-profile-banner');
                if (user.bannerTheme) {
                    // Remove any existing custom banner classes
                    bannerDiv.className = 'h-24 relative';

                    if (user.bannerTheme === 'custom' && user.customBanner) {
                        // Apply custom banner image
                        bannerDiv.style.backgroundImage = `url("${user.customBanner}")`;
                        bannerDiv.style.backgroundSize = 'cover';
                        bannerDiv.style.backgroundPosition = 'center';
                    } else {
                        // Apply theme-based gradient using CSS classes
                        switch(user.bannerTheme) {
                            case 'blue':
                                bannerDiv.className += ' banner-theme-blue';
                                break;
                            case 'purple':
                                bannerDiv.className += ' banner-theme-purple';
                                break;
                            case 'red':
                                bannerDiv.className += ' banner-theme-red';
                                break;
                            case 'orange':
                                bannerDiv.className += ' banner-theme-orange';
                                break;
                            case 'teal':
                                bannerDiv.className += ' banner-theme-teal';
                                break;
                            case 'indigo':
                                bannerDiv.className += ' banner-theme-indigo';
                                break;
                            case 'color':
                                // Apply custom color gradient
                                if (user.customColorSettings) {
                                    bannerDiv.style.background = `linear-gradient(${user.customColorSettings.direction}, ${user.customColorSettings.mainColor}, ${user.customColorSettings.secondaryColor})`;
                                } else {
                                    bannerDiv.className += ' banner-theme-default';
                                }
                                break;
                            case 'default':
                            default:
                                bannerDiv.className += ' banner-theme-default'; // Original class
                                break;
                        }
                    }
                } else {
                    // Default banner
                    bannerDiv.className = 'h-24 banner-theme-default relative';
                }

                const chatBtn = document.getElementById('btn-mini-chat');
                const fullProfileBtn = document.getElementById('btn-view-full-profile');
                
                if (chatBtn) {
                    if (user.id === state.currentUser.id || user.id === 'current') {
                        // Hide chat button for own profile
                        chatBtn.classList.add('hidden');
                        // Make full profile button full width
                        if (fullProfileBtn) fullProfileBtn.className = 'flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl font-medium transition border border-slate-700 group text-sm';
                    } else {
                        // Show chat button for other users
                        chatBtn.classList.remove('hidden');
                        chatBtn.onclick = startChatFromProfile;
                        // Reset full profile button width
                        if (fullProfileBtn) fullProfileBtn.className = 'flex-1 bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl font-medium transition border border-slate-700 group text-sm';
                    }
                }

                modals.mini.classList.remove('hidden-section');
            }
        }

        function closeMiniProfile() { modals.mini.classList.add('hidden-section'); }
        
        function openEditModal() {
            document.getElementById('edit-name').value = state.currentUser.name;
            document.getElementById('edit-job').value = state.currentUser.bio;
            document.getElementById('edit-location').value = state.currentUser.location || 'Algiers';
            if(document.getElementById('edit-bio-text')) document.getElementById('edit-bio-text').value = state.currentUser.bio;

            // Set additional fields
            document.getElementById('edit-username').value = state.currentUser.username || state.currentUser.name.split(' ').join('').toLowerCase();
            document.getElementById('edit-email').value = state.currentUser.email || '';
            document.getElementById('edit-phone').value = state.currentUser.phone || '';
            document.getElementById('edit-dob').value = state.currentUser.dob || '';

            // Set current avatar preview
            document.getElementById('current-avatar-preview').src = state.currentUser.avatar;

            // Set current banner theme
            if (state.currentUser.bannerTheme) {
                document.getElementById(`banner-${state.currentUser.bannerTheme}`).checked = true;
                // Show the indicator for the current theme
                const selectedLabel = document.querySelector(`label[for="banner-${state.currentUser.bannerTheme}"]`);
                if (selectedLabel) {
                    const indicator = selectedLabel.querySelector('.selected-indicator');
                    if (indicator) {
                        indicator.style.opacity = '1';
                        indicator.style.transform = 'scale(1)';
                    }
                }

                if (state.currentUser.bannerTheme === 'custom' && state.currentUser.customBanner) {
                    document.getElementById('custom-banner-upload').classList.remove('hidden');
                    document.getElementById('custom-color-picker').classList.add('hidden');
                    // Display current banner
                    document.getElementById('current-banner-display').innerHTML = `<img src="${state.currentUser.customBanner}" class="w-full h-full object-cover rounded-lg">`;
                    document.getElementById('banner-preview').innerHTML = 'New banner preview will appear here';
                } else if (state.currentUser.bannerTheme === 'color' && state.currentUser.customColorSettings) {
                    document.getElementById('custom-color-picker').classList.remove('hidden');
                    document.getElementById('custom-banner-upload').classList.add('hidden');
                    // Display current color banner
                    document.getElementById('current-banner-display').style.background = `linear-gradient(${state.currentUser.customColorSettings.direction}, ${state.currentUser.customColorSettings.mainColor}, ${state.currentUser.customColorSettings.secondaryColor})`;
                    document.getElementById('current-banner-display').innerHTML = 'Current color banner';
                    // Set color settings
                    document.getElementById('main-color-picker').value = state.currentUser.customColorSettings.mainColor;
                    document.getElementById('gradient-direction').value = state.currentUser.customColorSettings.direction;
                    // Set intensity based on the relationship between main and secondary colors
                    const mainColor = state.currentUser.customColorSettings.mainColor;
                    const secondaryColor = state.currentUser.customColorSettings.secondaryColor;
                    if (isDarkerColor(secondaryColor, mainColor)) {
                        document.getElementById('color-intensity').value = 'dark';
                    } else if (isLighterColor(secondaryColor, mainColor)) {
                        document.getElementById('color-intensity').value = 'light';
                    } else {
                        document.getElementById('color-intensity').value = 'normal';
                    }
                    updateColorPreview();
                } else {
                    document.getElementById('custom-banner-upload').classList.add('hidden');
                    document.getElementById('custom-color-picker').classList.add('hidden');
                    // Display default banner
                    document.getElementById('current-banner-display').className = 'h-20 rounded-lg bg-gradient-to-r from-dz-primary to-emerald-800 flex items-center justify-center text-white text-sm';
                    document.getElementById('current-banner-display').innerHTML = 'Current default banner';
                }
            } else {
                document.getElementById('banner-default').checked = true;
                // Show the indicator for the default theme
                const selectedLabel = document.querySelector('label[for="banner-default"]');
                if (selectedLabel) {
                    const indicator = selectedLabel.querySelector('.selected-indicator');
                    if (indicator) {
                        indicator.style.opacity = '1';
                        indicator.style.transform = 'scale(1)';
                    }
                }
                // Display default banner
                document.getElementById('current-banner-display').className = 'h-20 rounded-lg bg-gradient-to-r from-dz-primary to-emerald-800 flex items-center justify-center text-white text-sm';
                document.getElementById('current-banner-display').innerHTML = 'Current default banner';
            }

            // Populate interests from communities
            populateInterestsAndSkills();

            // Render skills from user's current skills
            renderEditSkills();

            // Store original values for undo functionality
            storeOriginalProfileValues();

            modals.edit.classList.remove('hidden-section');
        }

        // Function to populate interests and skills from communities
        function populateInterestsAndSkills() {
            const interestsContainer = document.getElementById('interests-container');
            const skillsContainer = document.getElementById('skills-container');

            // Clear existing content
            interestsContainer.innerHTML = '';
            skillsContainer.innerHTML = '';

            // Populate interests based on user's current interests
            communities.forEach(community => {
                const isSelected = state.currentUser.interests && state.currentUser.interests.includes(community.id);
                const interestDiv = document.createElement('div');
                interestDiv.className = 'flex items-center';

                interestDiv.innerHTML = `
                    <input type="checkbox" id="interest-${community.id}" value="${community.id}" class="hidden" ${isSelected ? 'checked' : ''}>
                    <label for="interest-${community.id}" class="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer border ${isSelected ? 'bg-dz-primary text-white border-dz-primary' : 'bg-slate-800/50 text-slate-300 border-slate-700 hover:bg-slate-700/50'}">
                        <i class="fa-solid ${community.icon}"></i> ${community.name}
                    </label>
                `;

                interestsContainer.appendChild(interestDiv);
            });

            // Populate skills based on communities
            communities.forEach(community => {
                const isSkill = state.currentUser.skills && state.currentUser.skills.includes(community.id);
                const skillDiv = document.createElement('div');
                skillDiv.className = 'flex items-center';

                skillDiv.innerHTML = `
                    <input type="checkbox" id="skill-${community.id}" value="${community.id}" class="hidden" ${isSkill ? 'checked' : ''}>
                    <label for="skill-${community.id}" class="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer border ${isSkill ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-800/50 text-slate-300 border-slate-700 hover:bg-slate-700/50'}">
                        <i class="fa-solid ${community.icon}"></i> ${community.name}
                    </label>
                `;

                skillsContainer.appendChild(skillDiv);
            });

            // Add event listeners to update user data when selections change
            // Use a MutationObserver to detect when elements are added to the DOM
            const observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.type === 'childList') {
                        // Process newly added checkboxes
                        mutation.addedNodes.forEach(function(node) {
                            if (node.nodeType === 1 && node.tagName === 'INPUT' && node.type === 'checkbox') {
                                attachCheckboxListener(node);
                            }
                        });
                    }
                });
            });

            // Attach listeners to existing checkboxes
            document.querySelectorAll('#interests-container input[type="checkbox"], #skills-container input[type="checkbox"]').forEach(attachCheckboxListener);

            // Start observing for new elements
            observer.observe(document.getElementById('interests-container'), { childList: true, subtree: true });
            observer.observe(document.getElementById('skills-container'), { childList: true, subtree: true });

            function attachCheckboxListener(checkbox) {
                // Remove existing listeners to avoid duplicates
                checkbox.removeEventListener('change', checkbox.changeHandler);

                // Create a new handler function based on the checkbox ID
                const handler = function() {
                    if (this.id.startsWith('interest-')) {
                        if (!state.currentUser.interests) state.currentUser.interests = [];
                        if (this.checked) {
                            if (!state.currentUser.interests.includes(this.value)) {
                                state.currentUser.interests.push(this.value);
                            }
                        } else {
                            state.currentUser.interests = state.currentUser.interests.filter(id => id !== this.value);
                        }
                        saveData();

                        // Update the label class to reflect the selection
                        const label = document.querySelector(`label[for="${this.id}"]`);
                        if (label) {
                            if (this.checked) {
                                label.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer border bg-dz-primary text-white border-dz-primary';
                            } else {
                                label.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer border bg-slate-800/50 text-slate-300 border-slate-700 hover:bg-slate-700/50';
                            }
                        }
                    } else if (this.id.startsWith('skill-')) {
                        if (!state.currentUser.skills) state.currentUser.skills = [];
                        if (this.checked) {
                            if (!state.currentUser.skills.includes(this.value)) {
                                state.currentUser.skills.push(this.value);
                            }
                        } else {
                            state.currentUser.skills = state.currentUser.skills.filter(id => id !== this.value);
                        }
                        saveData();

                        // Update the label class to reflect the selection
                        const label = document.querySelector(`label[for="${this.id}"]`);
                        if (label) {
                            if (this.checked) {
                                label.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer border bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
                            } else {
                                label.className = 'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs cursor-pointer border bg-slate-800/50 text-slate-300 border-slate-700 hover:bg-slate-700/50';
                            }
                        }
                    }
                };

                // Store the handler for removal later
                checkbox.changeHandler = handler;
                checkbox.addEventListener('change', handler);
            }
        }

        // Render skills in edit profile (text-based)
        function renderEditSkills() {
            const skillsContainer = document.getElementById('skills-container');
            const userSkills = state.currentUser.skills || [];

            if (userSkills.length === 0) {
                skillsContainer.innerHTML = '<p class="text-slate-500 text-sm italic">No skills added yet. Add your first skill above!</p>';
            } else {
                skillsContainer.innerHTML = userSkills.map(skill => `
                    <span class="skill-tag cursor-pointer hover:bg-red-500/20 hover:border-red-500/50 hover:text-red-400" onclick="removeSkillFromProfile('${skill}')">
                        <i class="fa-solid fa-bolt"></i> ${skill}
                        <i class="fa-solid fa-xmark text-[8px] ml-1"></i>
                    </span>
                `).join('');
            }
        }

        // Add skill to profile
        function addSkillToProfile() {
            const skillInput = document.getElementById('edit-skill-input');
            const skill = skillInput.value.trim();

            if (!skill) {
                showToast('Please enter a skill', 'error');
                return;
            }

            if (!state.currentUser.skills) state.currentUser.skills = [];
            if (state.currentUser.skills.includes(skill)) {
                showToast('This skill is already added', 'error');
                return;
            }

            state.currentUser.skills.push(skill);
            saveData();
            renderEditSkills();
            skillInput.value = '';
            skillInput.focus();
        }

        // Remove skill from profile
        function removeSkillFromProfile(skill) {
            if (!state.currentUser.skills) return;
            state.currentUser.skills = state.currentUser.skills.filter(s => s !== skill);
            saveData();
            renderEditSkills();
        }

        // Function to calculate age from date of birth
        function calculateAge(dobString) {
            if (!dobString) return null;
            const dob = new Date(dobString);
            const today = new Date();
            let age = today.getFullYear() - dob.getFullYear();
            const monthDiff = today.getMonth() - dob.getMonth();

            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
                age--;
            }

            return age;
        }

        // Add event listener to update age when date of birth changes
        document.getElementById('edit-dob')?.addEventListener('change', function() {
            const age = calculateAge(this.value);
            if (age !== null) {
                // Optionally display age somewhere on the form
                console.log(`Calculated age: ${age}`);
            }
        });
        
        function closeEditModal() { modals.edit.classList.add('hidden-section'); }

        function selectBannerTheme(theme) {
            // Remove selected class from all theme labels
            document.querySelectorAll('label[for^="banner-"]').forEach(label => {
                // Remove the indicator inside the label
                const indicator = label.querySelector('.selected-indicator');
                if (indicator) {
                    indicator.style.opacity = '0';
                    indicator.style.transform = 'scale(0.9)';
                }
            });

            // Uncheck all radio buttons
            document.querySelectorAll('input[name="banner-theme"]').forEach(radio => radio.checked = false);

            // Check the selected theme
            document.getElementById(`banner-${theme}`).checked = true;

            // Add selected class to the clicked label
            const selectedLabel = document.querySelector(`label[for="banner-${theme}"]`);
            if (selectedLabel) {
                // Show the indicator inside the label with animation
                const indicator = selectedLabel.querySelector('.selected-indicator');
                if (indicator) {
                    indicator.style.opacity = '1';
                    indicator.style.transform = 'scale(1)';
                }
            }

            // Show/hide sections based on selection
            const customUploadSection = document.getElementById('custom-banner-upload');
            const customColorPickerSection = document.getElementById('custom-color-picker');

            if (theme === 'color') {
                customColorPickerSection.classList.remove('hidden');
                customUploadSection.classList.add('hidden');
                updateColorPreview();
            } else if (theme === 'custom') {
                customUploadSection.classList.remove('hidden');
                customColorPickerSection.classList.add('hidden');
            } else {
                customUploadSection.classList.add('hidden');
                customColorPickerSection.classList.add('hidden');
            }

            // Clear previews if not custom theme
            if (theme !== 'custom') {
                document.getElementById('banner-preview').innerHTML = 'Banner preview will appear here';
            }
            if (theme !== 'color') {
                document.getElementById('color-preview').innerHTML = 'Color preview will appear here';
            }

            // Apply the changes directly for preset themes
            if (theme !== 'color' && theme !== 'custom') {
                // Update the user's banner theme
                state.currentUser.bannerTheme = theme;

                // Update the preview immediately
                updatePreview();

                // Save the changes
                saveData();

                // Update navigation UI
                updateNavUI();
            }
        }

        // Update color preview based on selections
        function updateColorPreview() {
            const mainColor = document.getElementById('main-color-picker').value;
            const direction = document.getElementById('gradient-direction').value;
            const intensity = document.getElementById('color-intensity').value;

            // Calculate secondary color based on intensity
            let secondaryColor;
            switch(intensity) {
                case 'light':
                    secondaryColor = lightenColor(mainColor, 40);
                    break;
                case 'dark':
                    secondaryColor = darkenColor(mainColor, 40);
                    break;
                default:
                    secondaryColor = darkenColor(mainColor, 20);
            }

            const previewDiv = document.getElementById('color-preview');
            previewDiv.style.background = `linear-gradient(${direction}, ${mainColor}, ${secondaryColor})`;
            previewDiv.innerHTML = `<div class="text-white text-sm font-medium">Preview</div>`;

            // Apply changes directly if color theme is selected
            if (document.getElementById('banner-color').checked) {
                // Update the user's banner theme and settings
                state.currentUser.bannerTheme = 'color';
                state.currentUser.customColorSettings = {
                    mainColor: mainColor,
                    secondaryColor: secondaryColor,
                    direction: direction
                };

                // Update the preview immediately
                updatePreview();

                // Save the changes
                saveData();

                // Update navigation UI
                updateNavUI();
            }
        }

        // Helper function to lighten a hex color
        function lightenColor(color, percent) {
            let R = parseInt(color.substring(1, 3), 16);
            let G = parseInt(color.substring(3, 5), 16);
            let B = parseInt(color.substring(5, 7), 16);

            R = Math.min(255, Math.floor(R + (255 - R) * percent / 100));
            G = Math.min(255, Math.floor(G + (255 - G) * percent / 100));
            B = Math.min(255, Math.floor(B + (255 - B) * percent / 100));

            return `#${R.toString(16).padStart(2, '0')}${G.toString(16).padStart(2, '0')}${B.toString(16).padStart(2, '0')}`;
        }

        // Helper function to darken a hex color
        function darkenColor(color, percent) {
            let R = parseInt(color.substring(1, 3), 16);
            let G = parseInt(color.substring(3, 5), 16);
            let B = parseInt(color.substring(5, 7), 16);

            R = Math.max(0, Math.floor(R - R * percent / 100));
            G = Math.max(0, Math.floor(G - G * percent / 100));
            B = Math.max(0, Math.floor(B - B * percent / 100));

            return `#${R.toString(16).padStart(2, '0')}${G.toString(16).padStart(2, '0')}${B.toString(16).padStart(2, '0')}`;
        }

        // Helper function to determine if one color is darker than another
        function isDarkerColor(color1, color2) {
            const r1 = parseInt(color1.substring(1, 3), 16);
            const g1 = parseInt(color1.substring(3, 5), 16);
            const b1 = parseInt(color1.substring(5, 7), 16);
            const brightness1 = (r1 * 299 + g1 * 587 + b1 * 114) / 1000;

            const r2 = parseInt(color2.substring(1, 3), 16);
            const g2 = parseInt(color2.substring(3, 5), 16);
            const b2 = parseInt(color2.substring(5, 7), 16);
            const brightness2 = (r2 * 299 + g2 * 587 + b2 * 114) / 1000;

            return brightness1 < brightness2;
        }

        // Helper function to determine if one color is lighter than another
        function isLighterColor(color1, color2) {
            const r1 = parseInt(color1.substring(1, 3), 16);
            const g1 = parseInt(color1.substring(3, 5), 16);
            const b1 = parseInt(color1.substring(5, 7), 16);
            const brightness1 = (r1 * 299 + g1 * 587 + b1 * 114) / 1000;

            const r2 = parseInt(color2.substring(1, 3), 16);
            const g2 = parseInt(color2.substring(3, 5), 16);
            const b2 = parseInt(color2.substring(5, 7), 16);
            const brightness2 = (r2 * 299 + g2 * 587 + b2 * 114) / 1000;

            return brightness1 > brightness2;
        }

        function openCommunityProfile(id) {
            const comm = communities.find(c => c.id === id);
            if (!comm) return;
            state.currentCommunityId = id;

            // Hide other main views
            views.feed.classList.add('hidden-section');
            views.fullProfile.classList.add('hidden-section');
            views.fullChat.classList.add('hidden-section');

            // Set basic info
            document.getElementById('community-title').textContent = comm.name;
            document.getElementById('community-desc').textContent = comm.description;
            document.getElementById('community-members').textContent = formatNumber(comm.members);
            document.getElementById('community-badge-container').innerHTML = `<i class="fa-solid ${comm.icon} ${comm.color} group-hover:scale-110 transition-transform duration-300 relative z-10"></i><div class="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl z-0"></div>`;

            // Reset Sub-tag filter
            currentSubTagFilter = null;
            const subTagContainer = document.getElementById('sub-tag-filters-container');
            if (subTagContainer) subTagContainer.classList.add('hidden');

            // Reset tabs to Discussions
            const tabButtons = document.querySelectorAll('.community-tab-btn');
            const tabContents = document.querySelectorAll('.community-tab-content');

            tabButtons.forEach(btn => {
                btn.classList.remove('text-dz-primary', 'border-b-2', 'border-dz-primary');
                btn.classList.add('text-slate-500');
                if (btn.dataset.tab === 'discussions') {
                    btn.classList.remove('text-slate-500');
                    btn.classList.add('text-dz-primary', 'border-b-2', 'border-dz-primary');
                }
            });

            tabContents.forEach(content => {
                content.classList.add('hidden-section');
            });

            const discussionsTab = document.getElementById('community-tab-discussions');
            if (discussionsTab) discussionsTab.classList.remove('hidden-section');

            // Get pinned posts and regular posts
            const pinnedPosts = getPinnedPosts(id);
            const regularPosts = state.posts.filter(p => p.community === id && !pinnedPosts.some(pp => pp.id === p.id));
            const allPosts = [...pinnedPosts, ...regularPosts];

            document.getElementById('community-posts-count').textContent = allPosts.length;

            // Render Discussions
            const feedContainer = document.getElementById('community-feed-container');
            if (feedContainer) {
                if (allPosts.length === 0) {
                    feedContainer.innerHTML = '<div class="glass flex flex-col items-center justify-center p-12 rounded-2xl border border-slate-700/50 text-center"><i class="fa-solid fa-box-open text-5xl text-slate-600 mb-4 opacity-50"></i><p class="text-slate-400">No posts in this community yet.</p></div>';
                } else {
                    feedContainer.innerHTML = allPosts.map(p => {
                        const isPinned = pinnedPosts.some(pp => pp.id === p.id);
                        const postHtml = renderPostHTML(p, false);
                        return isPinned ? postHtml.replace('class="glass rounded-xl', 'class="pinned-post glass border border-dz-primary/30 shadow-[0_0_15px_rgba(16,185,129,0.1)] rounded-xl') : postHtml;
                    }).join('');
                }
            }

            // Render sub-tag filters
            renderSubTagFilters(id);

            // Set join button state
            const btn = document.getElementById('community-join-btn');
            if (state.currentUser && state.currentUser.interests.includes(id)) {
                btn.innerHTML = '<i class="fa-solid fa-check"></i> Joined';
                btn.className = 'w-full bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold py-3 px-6 rounded-xl border border-slate-700 transition flex items-center justify-center gap-2 shadow-md hover:shadow-lg';
                btn.onclick = () => confirmLeaveCommunity(id);
            } else {
                btn.innerHTML = '<i class="fa-solid fa-users"></i> Join';
                btn.className = 'w-full bg-gradient-to-r from-dz-primary to-emerald-600 hover:from-emerald-500 hover:to-emerald-700 text-white py-3 px-6 rounded-xl font-bold shadow-[0_0_20px_rgba(16,185,129,0.3)] transition transform hover:-translate-y-1 flex items-center justify-center gap-2';
                btn.onclick = () => confirmJoinCommunity(id);
            }

            views.community.classList.remove('hidden-section');

            // Load About tab data
            document.getElementById('community-about-desc').textContent = comm.description;
            document.getElementById('about-members-count').textContent = formatNumber(comm.members);
            document.getElementById('about-posts-count').textContent = allPosts.length;

            // Load community rules
            const rulesList = document.getElementById('community-rules-list');
            if (rulesList && comm.rules) {
                rulesList.innerHTML = comm.rules.map(rule => `<li>${rule}</li>`).join('');
            }
        }
        // ============================================
        // COMMUNITY NEWS FEATURE
        // ============================================

        // Community Tab Switching
        function initCommunityTabs() {
            const tabButtons = document.querySelectorAll('.community-tab-btn');
            const tabContents = document.querySelectorAll('.community-tab-content');

            tabButtons.forEach(btn => {
                btn.addEventListener('click', function() {
                    const selectedTab = this.dataset.tab;

                    // Update button styles
                    tabButtons.forEach(b => {
                        b.classList.remove('text-dz-primary', 'border-b-2', 'border-dz-primary');
                        b.classList.add('text-slate-500');
                    });
                    this.classList.remove('text-slate-500');
                    this.classList.add('text-dz-primary', 'border-b-2', 'border-dz-primary');

                    // Hide all tab contents
                    tabContents.forEach(content => {
                        content.classList.add('hidden-section');
                    });

                    // Show selected tab content
                    const selectedContent = document.getElementById(`community-tab-${selectedTab}`);
                    if (selectedContent) {
                        selectedContent.classList.remove('hidden-section');
                    }

                    // Load content based on tab
                    if (selectedTab === 'news' && state.currentCommunityId) {
                        loadCommunityNews(state.currentCommunityId, 'full');
                    } else if (selectedTab === 'members' && state.currentCommunityId) {
                        setTimeout(() => loadCommunityMembers(state.currentCommunityId), 100);
                    } else if (selectedTab === 'events' && state.currentCommunityId) {
                        setTimeout(() => loadCommunityEvents(state.currentCommunityId), 100);
                    }
                    // About tab is pre-loaded when community opens
                });
            });
        }

        // Initialize tabs after DOM loads
        setTimeout(initCommunityTabs, 500);

        // Load community members for Members tab
        function loadCommunityMembers(communityId) {
            const container = document.getElementById('community-members-list');
            const countEl = document.getElementById('members-tab-count');
            if (!container) return;

            const comm = communities.find(c => c.id === communityId);
            if (!comm) return;

            // Get moderators for this community
            const moderators = comm.moderators || [];
            const memberCount = comm.members || 0;

            if (countEl) {
                countEl.textContent = `${formatNumber(memberCount)} members`;
            }

            // Show sample members (moderators first)
            const moderatorUsers = state.users.filter(u => moderators.includes(u.id));
            const otherUsers = state.users.filter(u => !moderators.includes(u.id)).slice(0, 5);

            let html = '';

            // Show moderators
            moderatorUsers.forEach(u => {
                html += `
                    <div class="bg-slate-800/50 rounded-xl p-3 flex flex-col items-center text-center cursor-pointer hover:bg-slate-800 transition" onclick="openMiniProfile('${u.id}')">
                        <img src="${u.avatar}" class="w-16 h-16 rounded-full border-2 border-dz-primary mb-2 object-cover">
                        <p class="text-sm font-bold text-white truncate w-full">${u.name}</p>
                        <span class="text-[10px] bg-dz-primary/20 text-dz-primary px-2 py-0.5 rounded-full">Moderator</span>
                    </div>
                `;
            });

            // Show other members
            otherUsers.forEach(u => {
                html += `
                    <div class="bg-slate-800/50 rounded-xl p-3 flex flex-col items-center text-center cursor-pointer hover:bg-slate-800 transition" onclick="openMiniProfile('${u.id}')">
                        <img src="${u.avatar}" class="w-16 h-16 rounded-full border-2 border-slate-600 mb-2 object-cover">
                        <p class="text-sm font-bold text-white truncate w-full">${u.name}</p>
                        <span class="text-[10px] text-slate-500">Member</span>
                    </div>
                `;
            });

            container.innerHTML = html || '<p class="text-slate-500 text-sm col-span-full text-center py-8">No members to display</p>';
        }

        // Load community events for Events tab
        function loadCommunityEvents(communityId) {
            const container = document.getElementById('community-events-list');
            if (!container) return;

            const communityEvents = state.events.filter(e => e.community === communityId);

            if (communityEvents.length === 0) {
                container.innerHTML = `
                    <div class="glass flex flex-col items-center justify-center p-12 rounded-2xl border border-slate-700/50 text-center">
                        <i class="fa-regular fa-calendar-xmark text-5xl text-slate-600 mb-4 opacity-50"></i>
                        <p class="text-slate-400">No upcoming events scheduled for this community.</p>
                        <button onclick="openCreateEventModal()" class="mt-4 text-dz-primary text-sm font-bold hover:underline">
                            Be the first to suggest one!
                        </button>
                    </div>
                `;
                return;
            }

            container.innerHTML = communityEvents.map(event => `
                <div class="event-card glass rounded-2xl overflow-hidden border border-slate-700/50 hover:border-dz-primary/30 transition group cursor-pointer">
                    <div class="relative h-48 overflow-hidden">
                        <img src="${event.image}" alt="${event.title}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700">
                        <div class="absolute top-4 left-4 bg-dz-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                            ${event.type}
                        </div>
                    </div>
                    <div class="p-5">
                        <h4 class="text-xl font-bold text-white mb-3 group-hover:text-dz-primary transition-colors">${event.title}</h4>
                        <div class="grid grid-cols-2 gap-4 mb-4">
                            <div class="flex items-center gap-2 text-slate-400 text-sm">
                                <i class="fa-regular fa-calendar text-dz-primary"></i>
                                <span>${event.date}</span>
                            </div>
                            <div class="flex items-center gap-2 text-slate-400 text-sm">
                                <i class="fa-regular fa-clock text-dz-primary"></i>
                                <span>${event.time}</span>
                            </div>
                            <div class="flex items-center gap-2 text-slate-400 text-sm col-span-2">
                                <i class="fa-solid fa-location-dot text-dz-primary"></i>
                                <span>${event.location}</span>
                            </div>
                        </div>
                        <div class="flex items-center justify-between pt-4 border-t border-slate-700/50">
                            <div class="flex -space-x-2 overflow-hidden">
                                <img class="inline-block h-8 w-8 rounded-full ring-2 ring-slate-800" src="https://ui-avatars.com/api/?name=User+1" alt="">
                                <img class="inline-block h-8 w-8 rounded-full ring-2 ring-slate-800" src="https://ui-avatars.com/api/?name=User+2" alt="">
                                <img class="inline-block h-8 w-8 rounded-full ring-2 ring-slate-800" src="https://ui-avatars.com/api/?name=User+3" alt="">
                                <div class="flex items-center justify-center h-8 w-8 rounded-full bg-slate-700 ring-2 ring-slate-800 text-[10px] text-white font-bold">
                                    +${event.participants - 3}
                                </div>
                            </div>
                            <button class="bg-dz-primary hover:bg-emerald-600 text-white text-sm font-bold px-6 py-2 rounded-xl transition shadow-lg shadow-dz-primary/20">
                                Interested
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        }

        function openCreateEventModal() {
            showToast('Event suggestion system will be available in the next update!', 'info');
        }

        function shareNewsToCommunity(index) {
            const communityId = state.currentCommunityId;
            if (!communityId) return;

            const news = getNewsForCommunity(communityId);
            const article = news[index];
            if (!article) return;

            // Pre-fill create post area
            const postInput = document.getElementById('post-content');
            if (postInput) {
                // Check if community view is open and close it to show the feed
                closeCommunityView();
                
                // Scroll to top to see the create post area
                document.getElementById('main-scroll').scrollTop = 0;
                
                // Set the content
                postInput.value = `Just read this interesting article in our community news: "${article.title}"\n\nWhat do you guys think?\n\nSource: ${article.source}`;
                
                // Set the community selector if possible
                const communitySelect = document.getElementById('post-community-select');
                if (communitySelect) {
                    communitySelect.value = communityId;
                    // Trigger change event to update sub-tags
                    communitySelect.dispatchEvent(new Event('change'));
                }

                postInput.focus();
                showToast('Article added to post. Add your thoughts!', 'success');
            }
        }


        // News categories for each community
        const COMMUNITY_NEWS_TOPICS = {
            'it': ['technology', 'programming', 'artificial-intelligence', 'cybersecurity'],
            'culture': ['culture', 'arts', 'music', 'literature'],
            'sports': ['sports', 'football', 'basketball', 'esports'],
            'mech': ['automotive', 'engineering', 'mechanical'],
            'elec': ['electronics', 'robotics', 'iot', 'arduino'],
            'startups': ['business', 'startups', 'entrepreneurship', 'innovation'],
            'astrology': ['astronomy', 'space', 'science'],
            'acting': ['entertainment', 'movies', 'theater', 'celebrity'],
            'singing': ['music', 'entertainment', 'concerts'],
            'gaming': ['gaming', 'esports', 'video-games', 'technology'],
            'literature': ['books', 'literature', 'publishing', 'writing'],
            'showcase': ['technology', 'innovation', 'design', 'arts']
        };

        // Sample news data (in production, this would come from an API)
        const NEWS_SOURCES = {
            'technology': [
                { title: 'AI Breakthrough: New Model Achieves Human-Level Performance', source: 'TechCrunch', url: '#', image: 'https://picsum.photos/seed/tech1/400/200', description: 'Researchers announce major advancement in artificial intelligence capabilities.', publishedAt: '2 hours ago' },
                { title: 'Quantum Computing Reaches New Milestone', source: 'Wired', url: '#', image: 'https://picsum.photos/seed/tech2/400/200', description: 'Scientists achieve quantum supremacy with 1000-qubit processor.', publishedAt: '5 hours ago' },
                { title: 'Cybersecurity Threats Rise in 2024', source: 'The Verge', url: '#', image: 'https://picsum.photos/seed/tech3/400/200', description: 'New report shows 40% increase in cyber attacks globally.', publishedAt: '1 day ago' }
            ],
            'programming': [
                { title: 'Rust 1.77.0 Released with New Features', source: 'Rust Blog', url: '#', image: 'https://picsum.photos/seed/prog1/400/200', description: 'The latest version of Rust brings significant improvements to the developer experience.', publishedAt: '1 day ago' },
                { title: 'Top 10 Frameworks to Watch in 2024', source: 'Dev.to', url: '#', image: 'https://picsum.photos/seed/prog2/400/200', description: 'A comprehensive look at the libraries shaping the future of web development.', publishedAt: '3 days ago' }
            ],
            'sports': [
                { title: 'World Cup 2026: Algeria Qualifies!', source: 'ESPN', url: '#', image: 'https://picsum.photos/seed/sport1/400/200', description: 'National team secures spot in upcoming World Cup.', publishedAt: '3 hours ago' },
                { title: 'Champions League Final Set', source: 'BBC Sport', url: '#', image: 'https://picsum.photos/seed/sport2/400/200', description: 'Two giants clash in what promises to be an epic final.', publishedAt: '6 hours ago' },
                { title: 'Olympic Records Broken', source: 'Reuters', url: '#', image: 'https://picsum.photos/seed/sport3/400/200', description: 'Athletes shatter multiple world records at Paris Olympics.', publishedAt: '12 hours ago' }
            ],
            'business': [
                { title: 'Startup Funding Reaches Record High', source: 'Bloomberg', url: '#', image: 'https://picsum.photos/seed/biz1/400/200', description: 'Venture capital investments surge in Q1 2024.', publishedAt: '4 hours ago' },
                { title: 'New Economic Policy Announced', source: 'Financial Times', url: '#', image: 'https://picsum.photos/seed/biz2/400/200', description: 'Government unveils plan to boost entrepreneurship.', publishedAt: '8 hours ago' },
                { title: 'Tech Giants Report Earnings', source: 'CNBC', url: '#', image: 'https://picsum.photos/seed/biz3/400/200', description: 'Major companies exceed analyst expectations.', publishedAt: '1 day ago' }
            ],
            'culture': [
                { title: 'Algerian Film Festival Announces Winners', source: 'Variety', url: '#', image: 'https://picsum.photos/seed/culture1/400/200', description: 'Local filmmakers take home top awards.', publishedAt: '5 hours ago' },
                { title: 'Traditional Art Exhibition Opens', source: 'Art News', url: '#', image: 'https://picsum.photos/seed/culture2/400/200', description: 'Museum showcases centuries of Algerian heritage.', publishedAt: '10 hours ago' },
                { title: 'Music Festival Lineup Revealed', source: 'Rolling Stone', url: '#', image: 'https://picsum.photos/seed/culture3/400/200', description: 'International artists to perform in Algiers.', publishedAt: '1 day ago' }
            ],
            'gaming': [
                { title: 'New Game Release Breaks Records', source: 'IGN', url: '#', image: 'https://picsum.photos/seed/game1/400/200', description: 'Most anticipated game of the year delivers.', publishedAt: '2 hours ago' },
                { title: 'Esports Tournament Prize Pool Reaches $50M', source: 'Polygon', url: '#', image: 'https://picsum.photos/seed/game2/400/200', description: 'Competitive gaming continues explosive growth.', publishedAt: '7 hours ago' },
                { title: 'Gaming Console Shortage Ends', source: 'GameSpot', url: '#', image: 'https://picsum.photos/seed/game3/400/200', description: 'Manufacturers catch up with demand.', publishedAt: '1 day ago' }
            ],
            'science': [
                { title: 'Mars Mission Discovers Water Evidence', source: 'NASA', url: '#', image: 'https://picsum.photos/seed/science1/400/200', description: 'Rover finds signs of ancient water systems.', publishedAt: '3 hours ago' },
                { title: 'Climate Study Reveals Urgent Findings', source: 'Nature', url: '#', image: 'https://picsum.photos/seed/science2/400/200', description: 'Scientists call for immediate action on emissions.', publishedAt: '9 hours ago' },
                { title: 'Medical Breakthrough in Cancer Research', source: 'Science Daily', url: '#', image: 'https://picsum.photos/seed/science3/400/200', description: 'New treatment shows promising results in trials.', publishedAt: '1 day ago' }
            ]
        };

        function getNewsForCommunity(communityId) {
            if (!communityId) return [];

            // Check cache first
            if (state.communityNewsCache[communityId]) {
                return state.communityNewsCache[communityId];
            }

            const topics = COMMUNITY_NEWS_TOPICS[communityId] || ['technology'];
            const allNews = [];

            topics.forEach(topic => {
                const newsForTopic = NEWS_SOURCES[topic] || NEWS_SOURCES['technology'];
                if (newsForTopic) {
                    allNews.push(...newsForTopic);
                }
            });

            // Shuffle and return top 5
            const selectedNews = allNews.sort(() => Math.random() - 0.5).slice(0, 5);

            // Cache it
            state.communityNewsCache[communityId] = selectedNews;
            return selectedNews;
        }

        function loadCommunityNews(communityId, containerType = 'default') {
            if (!communityId) return;

            let container, communityNameEl;

            if (containerType === 'full') {
                container = document.getElementById('community-news-container-full');
                communityNameEl = document.getElementById('news-community-name-full');
            } else {
                container = document.getElementById('community-news-container');
                communityNameEl = document.getElementById('news-community-name');
            }

            if (!container) return;

            const comm = communities.find(c => c.id === communityId);
            if (comm) {
                if (communityNameEl) {
                    communityNameEl.textContent = `for ${comm.name}`;
                }
            }

            // Show loading skeleton
            container.innerHTML = `
                <div class="space-y-3">
                    <div class="skeleton-card" style="height: 100px;"></div>
                    <div class="skeleton-card" style="height: 100px;"></div>
                    <div class="skeleton-card" style="height: 100px;"></div>
                </div>
            `;

            // Simulate API delay
            setTimeout(() => {
                const news = getNewsForCommunity(communityId);
                renderCommunityNews(news, container, containerType);
            }, 800);
        }

        function renderCommunityNews(news, container, containerType = 'default') {
            if (!news || news.length === 0) {
                container.innerHTML = `
                    <div class="text-center py-8 text-slate-500">
                        <i class="fa-regular fa-newspaper text-3xl mb-2"></i>
                        <p class="text-sm">No news available</p>
                    </div>
                `;
                return;
            }

            // For full news tab, show more detailed layout
            if (containerType === 'full') {
                container.innerHTML = news.map((item, index) => `
                    <div class="news-item glass rounded-xl p-5 border border-slate-700/50 hover:border-dz-primary/50 transition cursor-pointer group" onclick="openNewsArticle(${index})" data-news-index="${index}">
                        <div class="flex flex-col md:flex-row gap-5">
                            <div class="w-full md:w-1/3 shrink-0">
                                <img src="${item.image}" alt="${item.title}" class="w-full h-40 object-cover rounded-xl group-hover:scale-[1.02] transition-transform duration-500 lazy-image">
                            </div>
                            <div class="flex-1">
                                <div class="flex items-center gap-2 mb-2">
                                    <span class="text-[10px] bg-dz-primary/10 text-dz-primary px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">${item.source}</span>
                                    <span class="text-[10px] text-slate-500 font-medium">${item.publishedAt}</span>
                                </div>
                                <h4 class="text-lg font-bold text-white mb-2 group-hover:text-dz-primary transition-colors line-clamp-2">${item.title}</h4>
                                <p class="text-sm text-slate-400 line-clamp-2 mb-4">${item.description}</p>
                                <div class="flex items-center gap-4">
                                    <span class="text-xs text-dz-primary font-bold flex items-center gap-1">Read Article <i class="fa-solid fa-arrow-right text-[10px]"></i></span>
                                    <button class="ml-auto flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-dz-primary transition bg-slate-800/50 hover:bg-dz-primary/10 px-3 py-1.5 rounded-lg border border-slate-700/50 hover:border-dz-primary/30" onclick="event.stopPropagation(); shareNewsToCommunity(${index});">
                                        <i class="fa-solid fa-share-from-square"></i>
                                        <span>Share to Feed</span>
                                    </button>
                                    <button class="text-slate-500 hover:text-white transition p-1.5" onclick="event.stopPropagation(); shareNewsArticle();">
                                        <i class="fa-solid fa-share-nodes"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('');
            } else {
                // Compact layout for discussions tab
                container.innerHTML = news.map((item, index) => `
                    <div class="news-item glass rounded-xl p-4 border border-slate-700/50 hover:border-dz-primary/50 transition cursor-pointer group" onclick="openNewsArticle(${index})" data-news-index="${index}">
                        <div class="flex gap-3">
                            <div class="w-20 h-20 rounded-lg overflow-hidden shrink-0">
                                <img src="${item.image}" alt="${item.title}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300 lazy-image">
                            </div>
                            <div class="flex-1 min-w-0">
                                <div class="flex items-center gap-2 mb-1">
                                    <span class="text-[10px] bg-dz-primary/20 text-dz-primary px-2 py-0.5 rounded-full font-medium">${item.source}</span>
                                    <span class="text-[10px] text-slate-500">${item.publishedAt}</span>
                                </div>
                                <h4 class="text-sm font-bold text-white group-hover:text-dz-primary transition-colors line-clamp-2">${item.title}</h4>
                                <p class="text-xs text-slate-400 line-clamp-1 mt-1">${item.description}</p>
                            </div>
                        </div>
                    </div>
                `).join('');
            }

            // Initialize lazy loading
            setTimeout(initLazyImages, 100);
        }

        function refreshCommunityNews() {
            if (state.currentCommunityId) {
                // Clear cache to get new news
                delete state.communityNewsCache[state.currentCommunityId];
                loadCommunityNews(state.currentCommunityId, 'full');
                showToast('Refreshing news feed...', 'info');
            }
        }

        function openNewsArticle(index) {
            const communityId = state.currentCommunityId;
            if (!communityId) return;

            const news = getNewsForCommunity(communityId);
            const article = news[index];
            if (!article) return;

            // Populate modal
            document.getElementById('news-source-name').textContent = `${article.source} • ${article.publishedAt}`;
            document.getElementById('news-article-content').innerHTML = `
                <img src="${article.image}" alt="${article.title}" class="w-full h-64 object-cover rounded-xl mb-4 lazy-image">
                <h2 class="text-2xl font-bold text-white mb-3">${article.title}</h2>
                <div class="flex items-center gap-2 mb-4">
                    <span class="text-sm bg-dz-primary/20 text-dz-primary px-3 py-1 rounded-full font-medium">${article.source}</span>
                    <span class="text-sm text-slate-500">${article.publishedAt}</span>
                </div>
                <p class="text-slate-300 leading-relaxed mb-4">${article.description}</p>
                <p class="text-slate-400 text-sm">Click "Read Full Article" to continue reading on the source website.</p>
            `;
            document.getElementById('news-read-more-btn').href = article.url;

            // Show modal
            document.getElementById('news-article-modal').classList.remove('hidden-section');

            // Initialize lazy loading
            setTimeout(initLazyImages, 100);
        }

        function closeNewsModal() {
            document.getElementById('news-article-modal').classList.add('hidden-section');
        }

        function shareNewsArticle() {
            const articleLink = document.getElementById('news-read-more-btn').href;
            if (navigator.share) {
                navigator.share({
                    title: 'Check out this article',
                    url: articleLink
                });
            } else {
                navigator.clipboard.writeText(articleLink);
                showToast('Link copied to clipboard', 'success');
            }
        }

        function closeCommunityView() {
            views.community.classList.add('hidden-section');
            views.feed.classList.remove('hidden-section');
            state.currentCommunityId = null;
        }

        // New function to handle join confirmation with better UI
        function confirmJoinCommunity(id) {
            const comm = communities.find(c => c.id === id);
            if (!comm) return;

            // Show community rules before joining
            showCommunityRules(id);
        }

        function joinCommunity(id) {
            if (!state.currentUser.interests.includes(id)) {
                state.currentUser.interests.push(id);

                // Record the join date to enforce 7-day rule
                if (!state.currentUser.communityJoinDates) state.currentUser.communityJoinDates = {};
                state.currentUser.communityJoinDates[id] = Date.now();

                saveData();
                renderSidebars();
                updateNavUI();
                closeConfirmModal(); // Close modal after confirming
                
                // Create notification for joining community
                const community = communities.find(c => c.id === id);
                const notification = {
                    id: Date.now(),
                    type: 'system',
                    user: community.name,
                    text: `You joined the ${community.name} community!`,
                    time: 'Just now',
                    read: false,
                    relatedCommunity: id
                };
                
                if (!state.notifications) state.notifications = [];
                state.notifications.unshift(notification);
                
                // Update notification badge
                updateNavUI();
                
                // Show enhanced floating notification
                showNotification(`You joined the ${community.name} community!`, 'success', 10000, {
                    isCommunityAction: true,
                    title: 'Community Joined!',
                    community: community.name,
                    actionButton: 'View Community',
                    actionCallback: `openCommunityProfile('${community.id}')`
                });
                
                if (state.currentCommunityId === id) openCommunityProfile(id);
                renderFeed('all');
            }
        }

        function confirmLeaveCommunity(id) {
            const comm = communities.find(c => c.id === id);
            if (!comm) return;

            // Enforce 7-day rule
            if (state.currentUser.communityJoinDates && state.currentUser.communityJoinDates[id]) {
                const joinDate = state.currentUser.communityJoinDates[id];
                const now = Date.now();
                const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
                const timeDiff = now - joinDate;

                if (timeDiff < sevenDaysMs) {
                    const daysLeft = Math.ceil((sevenDaysMs - timeDiff) / (24 * 60 * 60 * 1000));

                    // Use the new Modal for this warning too
                    openCommunityLockModal(
                        "Commitment Period Active",
                        `<p>You joined <strong>${comm.name}</strong> less than 7 days ago.</p>
                         <p class="mt-2 text-slate-400">To prevent community hopping and maintain stability, new members must stay for at least one week.</p>
                         <div class="mt-4 inline-block bg-red-500/10 text-red-400 px-4 py-2 rounded-lg border border-red-500/20 font-bold">
                            ${daysLeft} day${daysLeft > 1 ? 's' : ''} remaining
                         </div>`,
                        null, // No action button needed, just cancel/ok
                        null
                    );
                    return; // Stop execution
                }
            }

            openConfirmModal(
                `Leave ${comm.name}?`,
                `You'll no longer be able to post or interact in this community.`,
                `Leave Community`,
                () => leaveCommunity(id)
            );
        }

        function leaveCommunity(id) {
            state.currentUser.interests = state.currentUser.interests.filter(i => i !== id);
            // Optional: clean up join date to keep data clean, or keep it for history
            if(state.currentUser.communityJoinDates) delete state.currentUser.communityJoinDates[id];

            saveData();
            renderSidebars();
            updateNavUI();
            if (state.currentCommunityId === id) openCommunityProfile(id);
            closeConfirmModal();
            
            // Create notification for leaving community
            const community = communities.find(c => c.id === id);
            const notification = {
                id: Date.now(),
                type: 'system',
                user: community.name,
                text: `You left the ${community.name} community.`,
                time: 'Just now',
                read: false,
                relatedCommunity: id
            };
            
            if (!state.notifications) state.notifications = [];
            state.notifications.unshift(notification);
            
            // Update notification badge
            updateNavUI();
            
            // Show enhanced floating notification
            showNotification(`You left the ${community.name} community.`, 'info', 10000, {
                isCommunityAction: true,
                title: 'Community Left',
                community: community.name,
                actionButton: 'Rejoin',
                actionCallback: `joinCommunity('${community.id}')`
            });

            renderFeed('all');
        }

        // --- COMMUNITY MODERATION FEATURES ---

        // Get user's role in a community
        function getUserCommunityRole(userId, communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community) return 'member';

            // Check if user is a moderator
            if (community.moderators && community.moderators.includes(userId)) {
                return 'moderator';
            }

            // Check if user is in communityMembers state with a role
            if (state.communityMembers[communityId]) {
                const memberData = state.communityMembers[communityId].find(m => m.userId === userId);
                if (memberData) return memberData.role;
            }

            return 'member';
        }

        // Check if user is moderator of a community
        function isCommunityModerator(userId, communityId) {
            const role = getUserCommunityRole(userId, communityId);
            return role === 'moderator' || role === 'admin';
        }

        // Share community function
        function shareCommunity() {
            const communityId = state.currentCommunityId;
            if (!communityId) return;
            
            const community = communities.find(c => c.id === communityId);
            if (!community) return;
            
            // Store community info for sharing
            window.currentShareCommunity = community;
            
            // Show share modal
            const modal = document.getElementById('community-share-modal');
            if (modal) modal.classList.remove('hidden-section');
        }

        function closeCommunityShareModal() {
            const modal = document.getElementById('community-share-modal');
            if (modal) modal.classList.add('hidden-section');
            window.currentShareCommunity = null;
        }

        function getCommunityShareUrl() {
            const community = window.currentShareCommunity;
            if (!community) return window.location.href;
            return `${window.location.origin}${window.location.pathname}#community-${community.id}`;
        }

        function getCommunityShareText() {
            const community = window.currentShareCommunity;
            if (!community) return '';
            return `Check out ${community.name} on Douroob! ${community.description}`;
        }

        function shareCommunityToWhatsApp() {
            const url = getCommunityShareUrl();
            const text = encodeURIComponent(getCommunityShareText());
            window.open(`https://wa.me/?text=${text} ${url}`, '_blank');
            closeCommunityShareModal();
            showToast('Opening WhatsApp...', 'success');
        }

        function shareCommunityToFacebook() {
            const url = getCommunityShareUrl();
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
            closeCommunityShareModal();
            showToast('Opening Facebook...', 'success');
        }

        function shareCommunityToTwitter() {
            const url = getCommunityShareUrl();
            const text = encodeURIComponent(getCommunityShareText());
            window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`, '_blank');
            closeCommunityShareModal();
            showToast('Opening Twitter...', 'success');
        }

        function copyCommunityLink() {
            const url = getCommunityShareUrl();
            navigator.clipboard.writeText(url).then(() => {
                closeCommunityShareModal();
                showToast('Link copied to clipboard!', 'success');
            }).catch(() => {
                showToast('Failed to copy link', 'error');
            });
        }

        function shareCommunityViaEmail() {
            const community = window.currentShareCommunity;
            if (!community) return;
            const url = getCommunityShareUrl();
            const subject = encodeURIComponent(`Check out ${community.name} on Douroob!`);
            const body = encodeURIComponent(`${getCommunityShareText()}\n\n${url}`);
            window.open(`mailto:?subject=${subject}&body=${body}`, '_self');
            closeCommunityShareModal();
        }

        function shareCommunityMoreOptions() {
            const url = getCommunityShareUrl();
            const text = getCommunityShareText();
            
            if (navigator.share) {
                navigator.share({
                    title: window.currentShareCommunity?.name || 'Douroob Community',
                    text: text,
                    url: url
                }).then(() => {
                    closeCommunityShareModal();
                    showToast('Shared successfully!', 'success');
                }).catch(() => {
                    showToast('Share cancelled', 'info');
                });
            } else {
                copyCommunityLink();
            }
        }

        // Modern Community & Topic Selector Functions
        let selectedCommunity = null;
        let selectedTopic = null;
        let customTopics = {}; // Store custom topics per community

        // Load saved custom topics from localStorage
        function loadCustomTopics() {
            const saved = localStorage.getItem('douroob_custom_topics');
            if (saved) {
                customTopics = JSON.parse(saved);
            }
        }

        // Save custom topics to localStorage
        function saveCustomTopics() {
            localStorage.setItem('douroob_custom_topics', JSON.stringify(customTopics));
        }

        function selectCommunity(communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community) return;

            selectedCommunity = community;
            selectedTopic = null;

            // Hide grid, show selected display
            document.getElementById('community-selector-grid').classList.add('hidden');
            document.getElementById('selected-community-display').classList.remove('hidden');
            document.getElementById('topic-selector-container').classList.add('hidden');

            // Update selected display
            document.getElementById('selected-community-name').textContent = community.name;
            document.getElementById('selected-community-icon').className = `fa-solid ${community.icon} text-white text-lg`;
            document.getElementById('selected-topic-badge').classList.add('hidden');

            // Clear custom topic input
            const customInput = document.getElementById('custom-topic-input');
            if (customInput) customInput.value = '';

            // Show topic selector
            renderTopicPills(communityId);
            
            // Load saved custom topics for this community
            renderSavedCustomTopics(communityId);
        }

        function renderTopicPills(communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community || !community.subTags) return;

            const container = document.getElementById('topic-pills-container');
            container.innerHTML = community.subTags.map(tag => `
                <button type="button" 
                    onclick="selectTopic('${tag.id}', '${tag.name}', '${tag.icon}', '${tag.color}')"
                    class="topic-pill px-3 py-1.5 rounded-full text-[10px] font-medium transition-all bg-slate-800/50 text-slate-400 border border-slate-700 hover:border-dz-primary hover:text-dz-primary hover:bg-dz-primary/10 flex items-center gap-1.5">
                    <i class="${tag.icon} ${tag.color}"></i>
                    ${tag.name}
                </button>
            `).join('');

            document.getElementById('topic-selector-container').classList.remove('hidden');
        }

        function renderSavedCustomTopics(communityId) {
            const section = document.getElementById('saved-custom-topics-section');
            const container = document.getElementById('saved-custom-topics-pills');
            
            if (!customTopics[communityId] || customTopics[communityId].length === 0) {
                section.classList.add('hidden');
                return;
            }

            section.classList.remove('hidden');
            container.innerHTML = customTopics[communityId].map((topic, index) => `
                <button type="button" 
                    onclick="selectCustomTopic('${topic.id}', '${topic.name}', ${index}, false)"
                    class="custom-topic-pill px-3 py-1.5 rounded-full text-[10px] font-medium transition-all bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:border-amber-400 hover:bg-amber-400/20 flex items-center gap-1.5">
                    <i class="fa-solid fa-bookmark"></i>
                    ${topic.name}
                </button>
            `).join('');
        }

        function addCustomTopic() {
            const input = document.getElementById('custom-topic-input');
            const topicName = input.value.trim();
            
            if (!topicName || !selectedCommunity) {
                showToast('Please enter a topic name', 'error');
                return;
            }

            if (topicName.length < 2) {
                showToast('Topic must be at least 2 characters', 'error');
                return;
            }

            const topicId = 'custom_' + Date.now();
            const newTopic = {
                id: topicId,
                name: topicName,
                isCustom: true,
                createdAt: Date.now()
            };

            // Initialize community array if needed
            if (!customTopics[selectedCommunity.id]) {
                customTopics[selectedCommunity.id] = [];
            }

            // Add to saved topics
            customTopics[selectedCommunity.id].push(newTopic);
            saveCustomTopics();

            // Select the new topic
            selectCustomTopic(topicId, topicName, customTopics[selectedCommunity.id].length - 1, true);

            // Re-render saved topics
            renderSavedCustomTopics(selectedCommunity.id);

            // Clear input
            input.value = '';
            showToast('Custom topic saved!', 'success');
        }

        function selectCustomTopic(topicId, topicName, index, isNew = false) {
            selectedTopic = { 
                id: topicId, 
                name: topicName, 
                icon: 'fa-solid fa-bookmark', 
                color: 'text-amber-400',
                isCustom: true,
                customIndex: index
            };

            // Update all topic pills (default and custom)
            document.querySelectorAll('.topic-pill, .custom-topic-pill').forEach(pill => {
                pill.classList.remove('bg-dz-primary', 'text-white', 'border-dz-primary');
                if (pill.classList.contains('custom-topic-pill')) {
                    pill.classList.add('bg-amber-500/10', 'text-amber-400', 'border-amber-500/30');
                } else {
                    pill.classList.add('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
                }
            });

            // If not a new topic (clicked from saved), highlight the clicked one
            if (!isNew) {
                const clickedPill = event.target.closest('.custom-topic-pill');
                if (clickedPill) {
                    clickedPill.classList.remove('bg-amber-500/10', 'text-amber-400', 'border-amber-500/30');
                    clickedPill.classList.add('bg-dz-primary', 'text-white', 'border-dz-primary');
                }
            } else {
                // For new topics, find and highlight the last rendered pill
                const container = document.getElementById('saved-custom-topics-pills');
                if (container && container.lastElementChild) {
                    container.lastElementChild.classList.remove('bg-amber-500/10', 'text-amber-400', 'border-amber-500/30');
                    container.lastElementChild.classList.add('bg-dz-primary', 'text-white', 'border-dz-primary');
                }
            }

            // Show topic badge
            const badge = document.getElementById('selected-topic-badge');
            badge.classList.remove('hidden');
            badge.innerHTML = `<i class="fa-solid fa-bookmark mr-1"></i> ${topicName}`;
        }

        function clearSavedCustomTopics() {
            if (!selectedCommunity) return;
            
            openConfirmModal(
                'Clear Saved Topics?',
                'This will remove all your custom topics for this community. This action cannot be undone.',
                'Clear All',
                () => {
                    customTopics[selectedCommunity.id] = [];
                    saveCustomTopics();
                    renderSavedCustomTopics(selectedCommunity.id);
                    closeConfirmModal();
                    showToast('Custom topics cleared', 'info');
                }
            );
        }

        function selectTopic(topicId, topicName, topicIcon, topicColor) {
            selectedTopic = { id: topicId, name: topicName, icon: topicIcon, color: topicColor };

            // Update all topic pills
            document.querySelectorAll('.topic-pill').forEach(pill => {
                pill.classList.remove('bg-dz-primary', 'text-white', 'border-dz-primary');
                pill.classList.add('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
            });

            // Highlight selected
            event.target.closest('.topic-pill').classList.remove('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
            event.target.closest('.topic-pill').classList.add('bg-dz-primary', 'text-white', 'border-dz-primary');

            // Show topic badge
            const badge = document.getElementById('selected-topic-badge');
            badge.classList.remove('hidden');
            badge.innerHTML = `<i class="fa-solid fa-tag mr-1"></i> ${topicName}`;
        }

        function changeCommunity() {
            selectedCommunity = null;
            selectedTopic = null;
            document.getElementById('selected-community-display').classList.add('hidden');
            document.getElementById('topic-selector-container').classList.add('hidden');
            document.getElementById('saved-custom-topics-section').classList.add('hidden');
            document.getElementById('community-selector-grid').classList.remove('hidden');
        }

        function clearCommunitySelection() {
            selectedCommunity = null;
            selectedTopic = null;
            document.getElementById('selected-community-display').classList.add('hidden');
            document.getElementById('topic-selector-container').classList.add('hidden');
            document.getElementById('saved-custom-topics-section').classList.add('hidden');
            document.getElementById('community-selector-grid').classList.remove('hidden');
        }

        function getSelectedCommunityData() {
            return {
                community: selectedCommunity ? selectedCommunity.id : null,
                subTag: selectedTopic ? selectedTopic.id : null,
                subTagName: selectedTopic ? selectedTopic.name : null
            };
        }

        // Show community rules modal when joining
        function showCommunityRules(communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community) return;

            const rulesHtml = community.rules && community.rules.length > 0
                ? `<ol class="rules-list">${community.rules.map(rule => `<li>${rule}</li>`).join('')}</ol>`
                : '<p class="text-slate-400 text-sm">No rules set for this community yet.</p>';

            openConfirmModal(
                `Community Rules: ${community.name}`,
                rulesHtml,
                'I Agree & Join',
                () => {
                    joinCommunity(communityId);
                    closeConfirmModal();
                }
            );

            // Style the modal for rules
            setTimeout(() => {
                const msg = document.getElementById('confirm-msg');
                if (msg) {
                    msg.style.textAlign = 'left';
                    msg.style.maxHeight = '300px';
                    msg.style.overflowY = 'auto';
                }
            }, 10);
        }

        // Pin a post in a community
        function pinPost(postId, communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community || !isCommunityModerator(state.currentUser.id, communityId)) {
                showToast('Only moderators can pin posts', 'error');
                return;
            }

            if (!community.pinnedPosts) community.pinnedPosts = [];
            if (!community.pinnedPosts.includes(postId)) {
                community.pinnedPosts.push(postId);
                saveData();
                showToast('Post pinned!', 'success');
                if (state.currentCommunityId === communityId) {
                    openCommunityProfile(communityId);
                } else {
                    renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
                }
            }
        }

        // Unpin a post
        function unpinPost(postId, communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community || !isCommunityModerator(state.currentUser.id, communityId)) {
                showToast('Only moderators can unpin posts', 'error');
                return;
            }

            if (community.pinnedPosts) {
                community.pinnedPosts = community.pinnedPosts.filter(id => id !== postId);
                saveData();
                showToast('Post unpinned', 'info');
                if (state.currentCommunityId === communityId) {
                    openCommunityProfile(communityId);
                } else {
                    renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
                }
            }
        }

        // Get pinned posts for a community
        function getPinnedPosts(communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community || !community.pinnedPosts) return [];

            return state.posts.filter(p => community.pinnedPosts.includes(p.id));
        }

        // Assign moderator role
        function assignModerator(userId, communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community) return;

            if (!community.moderators) community.moderators = [];
            if (!community.moderators.includes(userId)) {
                community.moderators.push(userId);
                saveData();
                showToast(`${findUser(userId).name} is now a moderator!`, 'success');
                openCommunityProfile(communityId);
            }
        }

        // Remove moderator role
        function removeModerator(userId, communityId) {
            const community = communities.find(c => c.id === communityId);
            if (!community) return;

            if (community.moderators) {
                community.moderators = community.moderators.filter(id => id !== userId);
                saveData();
                showToast('Moderator role removed', 'info');
                openCommunityProfile(communityId);
            }
        }

        // Render role badge HTML
        function renderRoleBadge(userId, communityId) {
            const role = getUserCommunityRole(userId, communityId);
            const user = findUser(userId);
            const isCurrentUser = userId === state.currentUser.id || userId === 'current';

            if (role === 'admin' || (user && user.type === 'ministry')) {
                return `<span class="role-badge admin"><i class="fa-solid fa-shield-halved"></i> Admin</span>`;
            } else if (role === 'moderator') {
                return `<span class="role-badge moderator"><i class="fa-solid fa-gavel"></i> Mod</span>`;
            } else if (isCurrentUser) {
                return `<span class="role-badge member"><i class="fa-solid fa-user"></i> You</span>`;
            }
            return '';
        }
        
        function calculateDistance(lat1, lon1, lat2, lon2) {
            if (!lat1 || !lon1 || !lat2 || !lon2) return null;
            const R = 6371; // Radius of the earth in km
            const dLat = deg2rad(lat2 - lat1);
            const dLon = deg2rad(lon2 - lon1);
            const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
                      Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            const d = R * c; // Distance in km
            return d;
        }

        function deg2rad(deg) {
            return deg * (Math.PI / 180);
        }

        function getCurrentLocation() {
            if (!navigator.geolocation) {
                showToast('Geolocation is not supported by your browser', 'error');
                return;
            }

            const latInput = document.getElementById('privacy-lat');
            const lngInput = document.getElementById('privacy-lng');
            const locationInput = document.getElementById('privacy-location');

            showToast('Getting your location...', 'info');

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude.toFixed(6);
                    const lng = position.coords.longitude.toFixed(6);
                    
                    latInput.value = lat;
                    lngInput.value = lng;
                    
                    // Try to get city name using reverse geocoding (optional)
                    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
                        .then(response => response.json())
                        .then(data => {
                            const city = data.address.city || data.address.town || data.address.village || data.address.county || 'Unknown';
                            locationInput.value = city;
                            showToast('Location detected successfully!', 'success');
                        })
                        .catch(() => {
                            showToast('Location detected! Please enter city name manually.', 'info');
                        });
                },
                (error) => {
                    console.error('Geolocation error:', error);
                    let message = 'Unable to get your location. Please enter manually.';
                    if (error.code === 1) {
                        message = 'Location permission denied. Please enable location access.';
                    }
                    showToast(message, 'error');
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        }

        function blockUser(userId) {
            if (!state.currentUser) return;
            if (userId === state.currentUser.id || userId === 'current') return showToast("You can't block yourself!", "error");
            
            if (!state.currentUser.blockedUsers) state.currentUser.blockedUsers = [];
            
            openConfirmModal("Block User?", "Are you sure you want to block this user? You won't see their posts or be able to message them.", "Block", () => {
                if (!state.currentUser.blockedUsers.includes(userId)) {
                    state.currentUser.blockedUsers.push(userId);
                    saveData();
                    showToast("User blocked", "info");
                    backToFeed();
                    renderFeed(currentFilter);
                }
            });
        }

        function reportUser(userId) {
             if (!state.currentUser) return;
             if (userId === state.currentUser.id || userId === 'current') return showToast("You can't report yourself!", "error");
             
             if (!state.currentUser.reportedUsers) state.currentUser.reportedUsers = [];
             
             openConfirmModal("Report User?", "Are you sure you want to report this user for violating community guidelines?", "Report", () => {
                 if (!state.currentUser.reportedUsers.includes(userId)) {
                     state.currentUser.reportedUsers.push(userId);
                     saveData();
                 }
                 showToast("User reported. Thank you for helping keep our community safe!", "success");
             });
        }

        function openBlockedModal() {
            const modal = document.getElementById('blocked-users-modal');
            const container = document.getElementById('blocked-users-list-container');
            if (!modal || !container || !state.currentUser) return;

            const blockedIds = state.currentUser.blockedUsers || [];
            if (blockedIds.length === 0) {
                container.innerHTML = `
                    <div class="flex flex-col items-center justify-center py-12 text-center">
                        <div class="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
                            <i class="fa-solid fa-user-check text-2xl text-slate-600"></i>
                        </div>
                        <p class="text-slate-400 font-medium">No blocked users</p>
                        <p class="text-xs text-slate-500 mt-1">Everyone is welcome!</p>
                    </div>
                `;
            } else {
                container.innerHTML = blockedIds.map(id => {
                    const user = findUser(id);
                    if (!user) return '';
                    return `
                        <div class="flex items-center justify-between p-3 bg-slate-800/40 border border-white/5 rounded-2xl hover:bg-slate-800/60 transition group">
                            <div class="flex items-center gap-3 overflow-hidden">
                                <img src="${user.avatar}" class="w-10 h-10 rounded-full border border-slate-700 object-cover">
                                <div class="flex-1 min-w-0">
                                    <p class="text-sm font-bold text-white truncate">${user.name}</p>
                                    <p class="text-[10px] text-slate-500">@${user.username || 'user'}</p>
                                </div>
                            </div>
                            <button onclick="unblockUser('${user.id}')" class="text-xs font-bold text-dz-primary hover:text-emerald-400 px-4 py-2 rounded-xl bg-dz-primary/10 hover:bg-dz-primary/20 transition border border-dz-primary/20">
                                Unblock
                            </button>
                        </div>
                    `;
                }).join('');
            }

            modal.classList.remove('hidden-section');
        }

        function closeBlockedModal() {
            const modal = document.getElementById('blocked-users-modal');
            if (modal) modal.classList.add('hidden-section');
        }

        // --- PRIVACY & VISIBILITY SETTINGS ---
        function openPrivacySettingsModal() {
            const modal = document.getElementById('privacy-settings-modal');
            if (!modal || !state.currentUser) return;

            // Migrate old privacy settings structure to new one
            if (!state.currentUser.privacySettings) {
                state.currentUser.privacySettings = {};
            }
            // Migrate seeLocation to distanceVisibility if needed
            if (state.currentUser.privacySettings.seeLocation && !state.currentUser.privacySettings.distanceVisibility) {
                state.currentUser.privacySettings.distanceVisibility = state.currentUser.privacySettings.seeLocation;
            }

            // Load current privacy settings
            const privacySettings = state.currentUser.privacySettings || {
                showSkills: true,
                showInsights: true,
                showActivity: true,
                distanceVisibility: 'everyone',
                allowMessagesFromEveryone: true,
                showOnlineStatus: true
            };

            document.getElementById('privacy-visibility-skills').checked = privacySettings.showSkills !== false;
            document.getElementById('privacy-visibility-insights').checked = privacySettings.showInsights !== false;
            document.getElementById('privacy-visibility-activity').checked = privacySettings.showActivity !== false;
            document.getElementById('privacy-distance').value = privacySettings.distanceVisibility || privacySettings.seeLocation || 'everyone';
            document.getElementById('privacy-messages').checked = privacySettings.allowMessagesFromEveryone !== false;
            document.getElementById('privacy-online-status').checked = privacySettings.showOnlineStatus !== false;
            
            // Load location settings
            document.getElementById('privacy-location').value = state.currentUser.location || '';
            document.getElementById('privacy-lat').value = state.currentUser.lat || '';
            document.getElementById('privacy-lng').value = state.currentUser.lng || '';

            modal.classList.remove('hidden-section');
        }

        function closePrivacySettingsModal() {
            const modal = document.getElementById('privacy-settings-modal');
            if (modal) modal.classList.add('hidden-section');
        }

        function savePrivacySettings() {
            if (!state.currentUser) return;

            const privacySettings = {
                showSkills: document.getElementById('privacy-visibility-skills').checked,
                showInsights: document.getElementById('privacy-visibility-insights').checked,
                showActivity: document.getElementById('privacy-visibility-activity').checked,
                distanceVisibility: document.getElementById('privacy-distance').value,
                allowMessagesFromEveryone: document.getElementById('privacy-messages').checked,
                showOnlineStatus: document.getElementById('privacy-online-status').checked
            };

            state.currentUser.privacySettings = privacySettings;
            
            // Save location settings
            const lat = parseFloat(document.getElementById('privacy-lat').value);
            const lng = parseFloat(document.getElementById('privacy-lng').value);
            const location = document.getElementById('privacy-location').value.trim();
            
            if (location) state.currentUser.location = location;
            if (!isNaN(lat)) state.currentUser.lat = lat;
            if (!isNaN(lng)) state.currentUser.lng = lng;
            
            saveData();
            closePrivacySettingsModal();
            showToast('Privacy settings saved', 'success');

            // Refresh views to apply new settings
            renderFeed(currentFilter);
            renderSidebars();
            renderNearbyUsers();
        }

        function unblockUser(userId) {
            if (!state.currentUser || !state.currentUser.blockedUsers) return;

            state.currentUser.blockedUsers = state.currentUser.blockedUsers.filter(id => id !== userId);
            saveData();
            showToast('User unblocked', 'success');
            
            // Refresh modal content
            openBlockedModal();
            
            // Refresh main views
            renderFeed(currentFilter);
            renderSidebars();
            
            // If we are on the profile of the user we just unblocked, refresh it
            if (state.selectedProfileId === userId) {
                loadFullProfile(userId);
            }
        }

        function loadFullProfile(userId) {
            let user = findUser(userId);
            if(!user) return;
            views.feed.classList.add('hidden-section');
            if(views.community) views.community.classList.add('hidden-section');
            views.fullChat.classList.add('hidden-section');
            views.fullProfile.classList.remove('hidden-section');
            document.getElementById('main-scroll').scrollTop = 0;
            document.getElementById('profile-full-avatar').src = user.avatar;
            document.getElementById('profile-full-name').textContent = user.name;
            document.getElementById('profile-full-role').textContent = user.bio || 'Member';
            document.getElementById('profile-full-location').textContent = user.location || 'Algeria';
            document.getElementById('profile-full-join').textContent = user.joined || '2024';
            document.getElementById('profile-full-followers').textContent = formatNumber(user.followers || 0);
            document.getElementById('profile-full-following').textContent = formatNumber(user.following || 0);
            document.getElementById('profile-full-likes').textContent = formatNumber(user.likes || 0);
            document.getElementById('profile-full-bio').textContent = user.bio ? `"${user.bio}"` : "This user hasn't written a bio yet.";

            // Distance calculation
            const distContainer = document.getElementById('profile-distance-container');
            const distSpan = document.getElementById('profile-distance');
            if (distContainer && distSpan) {
                if (user.id !== state.currentUser.id && user.id !== 'current') {
                    // Check privacy setting of the target user
                    const privacy = user.privacySettings?.distanceVisibility || user.privacySettings?.seeLocation || 'everyone';
                    const isFriend = state.currentUser.friends && state.currentUser.friends.includes(user.id);

                    if (privacy === 'everyone' || (privacy === 'friends' && isFriend)) {
                        const dist = calculateDistance(state.currentUser.lat, state.currentUser.lng, user.lat, user.lng);
                        if (dist !== null) {
                            distSpan.textContent = `${dist.toFixed(1)} km away`;
                            distContainer.classList.remove('hidden');
                        } else {
                            distContainer.classList.add('hidden');
                        }
                    } else {
                        distContainer.classList.add('hidden');
                    }
                } else {
                    distContainer.classList.add('hidden');
                }
            }

            // Block/Report buttons visibility
            const socialActions = document.getElementById('profile-social-actions');
            const blockBtn = document.getElementById('profile-block-btn');
            const reportBtn = document.getElementById('profile-report-btn');
            if (socialActions) {
                if (user.id === state.currentUser.id || user.id === 'current') {
                    socialActions.classList.add('hidden');
                } else {
                    socialActions.classList.remove('hidden');
                    if (blockBtn) blockBtn.onclick = () => blockUser(user.id);
                    if (reportBtn) reportBtn.onclick = () => reportUser(user.id);
                }
            }

            // Display verified badge
            const verifiedBadge = document.getElementById('profile-verified-badge');
            if (user.verified) {
                verifiedBadge.classList.remove('hidden');
                // Set badge type based on user type
                verifiedBadge.classList.remove('ministry', 'founder', 'notable');
                if (user.type === 'ministry') {
                    verifiedBadge.classList.add('ministry');
                } else if (user.id === 'founder1' || user.id === 'founder2' || user.id === 'neochipclub') {
                    verifiedBadge.classList.add('founder');
                } else {
                    verifiedBadge.classList.add('notable');
                }
            } else {
                verifiedBadge.classList.add('hidden');
            }

            // Display skills
            const skillsContainer = document.getElementById('profile-skills-container');
            if (user.skills && user.skills.length > 0) {
                skillsContainer.innerHTML = user.skills.map(skill => 
                    `<span class="skill-tag"><i class="fa-solid fa-bolt"></i> ${skill}</span>`
                ).join('');
            } else {
                skillsContainer.innerHTML = '<p class="text-slate-500 text-sm italic">No skills listed yet</p>';
            }

            // Display activity timeline
            renderActivityTimeline(user);

            // Display portfolio section for showcase community members
            const portfolioSection = document.getElementById('portfolio-section');
            const portfolioGrid = document.getElementById('portfolio-grid');
            if (user.portfolio && user.portfolio.length > 0) {
                portfolioSection.classList.remove('hidden');
                portfolioGrid.innerHTML = user.portfolio.map((item, index) => `
                    <div class="portfolio-item" onclick="viewPortfolioItem('${user.id}', ${index})">
                        <img src="${item.image}" alt="${item.title}">
                        <div class="portfolio-overlay">
                            <i class="fa-solid fa-image text-white text-2xl mb-2"></i>
                            <p class="text-white text-sm font-medium">${item.title}</p>
                        </div>
                    </div>
                `).join('');
            } else {
                portfolioSection.classList.add('hidden');
            }

            // Apply custom banner if available
            const bannerDiv = document.getElementById('profile-banner');
            // Clear the banner div first but preserve the back button if it exists
            const backButton = bannerDiv.querySelector('button');
            bannerDiv.innerHTML = '';

            if (user.bannerTheme) {
                // Remove any existing custom banner classes
                bannerDiv.className = 'h-48 md:h-64 relative w-full overflow-hidden';

                if (user.bannerTheme === 'custom' && user.customBanner) {
                    // Apply custom banner image
                    bannerDiv.style.backgroundImage = `url("${user.customBanner}")`;
                    bannerDiv.style.backgroundSize = 'cover';
                    bannerDiv.style.backgroundPosition = 'center';
                } else {
                    // Apply theme-based gradient using CSS classes
                    switch(user.bannerTheme) {
                        case 'blue':
                            bannerDiv.className += ' banner-theme-blue';
                            break;
                        case 'purple':
                            bannerDiv.className += ' banner-theme-purple';
                            break;
                        case 'red':
                            bannerDiv.className += ' banner-theme-red';
                            break;
                        case 'orange':
                            bannerDiv.className += ' banner-theme-orange';
                            break;
                        case 'teal':
                            bannerDiv.className += ' banner-theme-teal';
                            break;
                        case 'indigo':
                            bannerDiv.className += ' banner-theme-indigo';
                            break;
                        case 'color':
                            // Apply custom color gradient
                            if (user.customColorSettings) {
                                bannerDiv.style.background = `linear-gradient(${user.customColorSettings.direction}, ${user.customColorSettings.mainColor}, ${user.customColorSettings.secondaryColor})`;
                            } else {
                                bannerDiv.className += ' banner-theme-default';
                            }
                            break;
                        case 'default':
                        default:
                            bannerDiv.className += ' banner-theme-default'; // Original class
                            break;
                    }
                }
            } else {
                // Default banner
                bannerDiv.className = 'h-48 md:h-64 banner-theme-default relative w-full overflow-hidden';
            }

            // Add texture overlay and back button
            bannerDiv.innerHTML += `<div class="absolute inset-0 bg-[url('../../assets/DouroobAPP/cubes.png')] opacity-30"></div>`;
            if (backButton) {
                bannerDiv.appendChild(backButton);
            } else {
                bannerDiv.innerHTML += `<button onclick="backToFeed()" class="absolute top-4 left-4 bg-black/30 hover:bg-black/50 text-white px-4 py-2 rounded-full backdrop-blur-sm transition border border-white/10 text-sm font-medium"><i class="fa-solid fa-arrow-left mr-1"></i> Back to Feed</button>`;
            }

            // Apply privacy visibility preferences
            const prefs = user.preferences || { showSkills: true, showInsights: true, showActivity: true };
            const skillsSection = document.getElementById('profile-skills-section');
            const insightsSection = document.getElementById('profile-insights-section');
            const activitySection = document.getElementById('profile-activity-section');
            
            if (skillsSection) {
                if (prefs.showSkills !== false) skillsSection.style.display = '';
                else skillsSection.style.display = 'none';
            }
            if (insightsSection) {
                if (prefs.showInsights !== false) insightsSection.style.display = '';
                else insightsSection.style.display = 'none';
            }
            if (activitySection) {
                if (prefs.showActivity !== false) activitySection.style.display = '';
                else activitySection.style.display = 'none';
            }

            const btn = document.getElementById('profile-action-btn');
            const chatBtn = document.getElementById('profile-chat-btn');

            if (user.id === state.currentUser.id || user.id === 'current') {
                btn.textContent = 'Edit Profile';
                btn.className = 'bg-slate-700 hover:bg-slate-600 text-white py-2 px-4 rounded-xl font-semibold transition';
                btn.onclick = openEditModal;

                // Hide chat button for own profile (can't message yourself)
                if (chatBtn) chatBtn.classList.add('hidden');
            } else {
                const isFriend = state.currentUser.friends && state.currentUser.friends.includes(user.id);
                btn.textContent = isFriend ? 'Following' : 'Follow';
                btn.className = isFriend
                    ? 'bg-slate-700 text-white py-2 px-4 rounded-xl font-semibold transition'
                    : 'bg-dz-primary hover:bg-emerald-600 text-white py-2 px-4 rounded-xl font-semibold shadow-lg shadow-dz-primary/20 transition';

                btn.onclick = () => {
                    if(!state.currentUser.friends) state.currentUser.friends = [];
                    if(state.currentUser.friends.includes(user.id)) {
                        // Unfollow action
                        state.currentUser.friends = state.currentUser.friends.filter(fid => fid !== user.id);
                        btn.textContent = 'Follow';
                        btn.className = 'bg-dz-primary hover:bg-emerald-600 text-white py-2 px-4 rounded-xl font-semibold shadow-lg shadow-dz-primary/20 transition';
                        showToast('Unfollowed', 'info');

                        // Update the user's followers count
                        const targetUser = state.users.find(u => u.id === user.id);
                        if(targetUser) {
                            targetUser.followers = Math.max(0, (targetUser.followers || 0) - 1);
                        }

                        // Update current user's following count
                        state.currentUser.following = Math.max(0, (state.currentUser.following || 0) - 1);
                    } else {
                        // Follow action
                        state.currentUser.friends.push(user.id);
                        btn.textContent = 'Following';
                        btn.className = 'bg-slate-700 text-white py-2 px-4 rounded-xl font-semibold transition';
                        showToast('You are now following!', 'success');

                        // Update the user's followers count
                        const targetUser = state.users.find(u => u.id === user.id);
                        if(targetUser) {
                            targetUser.followers = (targetUser.followers || 0) + 1;
                        }

                        // Update current user's following count
                        state.currentUser.following = (state.currentUser.following || 0) + 1;
                    }
                    saveData();
                    renderSidebars();
                    updateNavUI(); // Update the navigation UI to reflect changes

                    // Update the profile view if it's the same user
                    if(state.selectedProfileId === user.id) {
                        document.getElementById('profile-full-followers').textContent = formatNumber(user.followers || 0);
                        document.getElementById('profile-full-following').textContent = formatNumber(state.currentUser.following || 0);
                    }
                };

                // Show chat button for other users
                if (chatBtn) chatBtn.classList.remove('hidden');
            }
            
            // Update profile analytics
            updateProfileAnalytics(state.selectedProfileId);
            
            // Load the active tab (default to activity)
            switchProfileTab('all');
        }
        
        function switchProfileTab(tab) {
            console.log('Switching to tab:', tab);
            
            // Update all tab buttons
            const tabs = ['all', 'posts', 'reposts', 'events', 'live', 'cv', 'saved'];
            tabs.forEach(t => {
                const btn = document.getElementById(t + '-tab');
                if (btn) {
                    if (t === tab) {
                        // Active tab
                        btn.className = 'pb-3 px-3 h-12 flex items-center justify-center gap-2 text-xl font-bold text-dz-primary border-b-2 border-dz-primary tab-button transition';
                    } else {
                        // Inactive tab
                        btn.className = 'pb-3 px-3 h-12 flex items-center justify-center gap-2 text-xl font-bold text-slate-500 tab-button transition';
                    }
                }
            });

            // Hide all containers
            ['all', 'posts', 'reposts', 'events', 'live', 'cv', 'saved'].forEach(t => {
                const container = document.getElementById('profile-' + t + '-container');
                if (container) container.classList.add('hidden');
            });

            const userId = state.selectedProfileId;
            const isOwnProfile = userId === state.currentUser.id || userId === 'current';
            
            // Get user's posts
            const userPosts = state.posts.filter(p => p.userId === userId || p.userId === 'current');
            
            if (tab === 'all') {
                const container = document.getElementById('profile-all-container');
                container.classList.remove('hidden');
                
                // Show all: posts, reposts, quotes, events, live
                const allContent = userPosts.filter(p => !p.savedByMe);
                if (allContent.length === 0) {
                    container.innerHTML = '<div class="p-8 text-center text-slate-500">No activity yet.</div>';
                } else {
                    container.innerHTML = allContent.map(post => renderPostHTML(post)).join('');
                }
            } else if (tab === 'posts') {
                const container = document.getElementById('profile-posts-container');
                container.classList.remove('hidden');
                
                // Only original posts (not reposts/quotes)
                const posts = userPosts.filter(p => p.type !== 'repost' && p.type !== 'quote' && p.type !== 'event' && p.type !== 'live' && p.type !== 'live_event');
                if (posts.length === 0) {
                    container.innerHTML = '<div class="p-8 text-center text-slate-500">No posts yet.</div>';
                } else {
                    container.innerHTML = posts.map(post => renderPostHTML(post)).join('');
                }
            } else if (tab === 'reposts') {
                const container = document.getElementById('profile-reposts-container');
                container.classList.remove('hidden');
                
                // Only reposts and quotes
                const reposts = userPosts.filter(p => p.type === 'repost' || p.type === 'quote');
                if (reposts.length === 0) {
                    container.innerHTML = '<div class="p-8 text-center text-slate-500">No reposts or quotes yet.</div>';
                } else {
                    container.innerHTML = reposts.map(post => renderPostHTML(post)).join('');
                }
            } else if (tab === 'events') {
                const container = document.getElementById('profile-events-container');
                container.classList.remove('hidden');
                
                // Only event posts
                const events = userPosts.filter(p => p.type === 'event');
                if (events.length === 0) {
                    container.innerHTML = '<div class="p-8 text-center text-slate-500">No events yet.</div>';
                } else {
                    container.innerHTML = events.map(post => renderPostHTML(post)).join('');
                }
            } else if (tab === 'live') {
                const container = document.getElementById('profile-live-container');
                container.classList.remove('hidden');
                
                // Only live and scheduled live posts
                const live = userPosts.filter(p => p.type === 'live' || p.type === 'live_event');
                if (live.length === 0) {
                    container.innerHTML = '<div class="p-8 text-center text-slate-500">No live streams yet.</div>';
                } else {
                    container.innerHTML = live.map(post => renderPostHTML(post)).join('');
                }
            } else if (tab === 'cv') {
                const container = document.getElementById('profile-cv-container');
                container.classList.remove('hidden');
                renderCVView();
            } else if (tab === 'saved') {
                const container = document.getElementById('profile-saved-container');
                container.classList.remove('hidden');
                
                if (!state.currentUser.savedPosts || state.currentUser.savedPosts.length === 0) {
                    container.innerHTML = '<div class="p-8 text-center text-slate-500">No saved posts yet.</div>';
                } else {
                    const savedPosts = state.posts.filter(p => state.currentUser.savedPosts.includes(p.id));
                    container.innerHTML = savedPosts.map(post => renderPostHTML(post)).join('');
                }
            }
        }
        
        function toggleProfileInsights() {
            const content = document.getElementById('profile-insights-content');
            const toggleBtn = document.getElementById('insights-toggle-btn');
            const icon = toggleBtn.querySelector('i');

            if (content.classList.contains('collapsed')) {
                // Expand
                content.classList.remove('collapsed');
                icon.className = 'fa-solid fa-chevron-up';
            } else {
                // Collapse
                content.classList.add('collapsed');
                icon.className = 'fa-solid fa-chevron-down';
            }
        }

        function toggleActivityTimeline() {
            const container = document.getElementById('activity-timeline-container');
            const toggleBtn = document.getElementById('activity-toggle-btn');
            const icon = toggleBtn.querySelector('i');

            if (container.style.maxHeight === '0px' || container.style.opacity === '0') {
                // Expand
                container.style.maxHeight = '500px';
                container.style.opacity = '1';
                icon.className = 'fa-solid fa-chevron-up';
            } else {
                // Collapse
                container.style.maxHeight = '0';
                container.style.opacity = '0';
                icon.className = 'fa-solid fa-chevron-down';
            }
        }
        
        function updateProfileAnalytics(userId) {
            // Get user's posts
            const userPosts = state.posts.filter(p => p.userId === userId);
            const user = findUser(userId);
            
            // Calculate stats
            const totalPosts = userPosts.length;
            const totalLikes = userPosts.reduce((sum, post) => sum + post.likes, 0);
            const totalComments = userPosts.reduce((sum, post) => sum + post.comments, 0);
            const avgLikesPerPost = totalPosts > 0 ? Math.round(totalLikes / totalPosts) : 0;
            const avgCommentsPerPost = totalPosts > 0 ? Math.round(totalComments / totalPosts) : 0;
            
            // Find most liked post
            const mostLikedPost = userPosts.length > 0 
                ? Math.max(...userPosts.map(post => post.likes)) 
                : 0;
                
            // Calculate engagement rate (likes + comments per post)
            const engagementRate = totalPosts > 0 
                ? Math.round((totalLikes + totalComments) / totalPosts) 
                : 0;
                
            // Calculate post frequency (posts per day since joining)
            const joinYear = user.joined || new Date().getFullYear();
            const joinDate = new Date(joinYear, 0, 1); // January 1st of join year
            const today = new Date();
            const daysSinceJoin = Math.max(1, Math.ceil((today - joinDate) / (1000 * 60 * 60 * 24)));
            const postFrequency = totalPosts > 0 ? Math.round((totalPosts / daysSinceJoin) * 100) / 100 : 0;
            
            // Calculate follower growth (simplified - just showing current count)
            const followers = user.followers || 0;
            const following = user.following || 0;
            
            // Update the analytics elements
            document.getElementById('analytics-followers').textContent = formatNumber(followers);
            document.getElementById('analytics-likes').textContent = formatNumber(totalLikes);
            document.getElementById('avg-likes-per-post').textContent = avgLikesPerPost;
            document.getElementById('analytics-engagement').textContent = engagementRate + '%';
            document.getElementById('total-posts').textContent = totalPosts;
            document.getElementById('most-liked-post').textContent = mostLikedPost;
            document.getElementById('avg-comments').textContent = avgCommentsPerPost;
            document.getElementById('post-frequency').textContent = postFrequency + '/day';
            document.getElementById('active-days').textContent = daysSinceJoin;
            
            // Calculate growth percentage (comparing to average user)
            const allUsers = state.users.filter(u => u.type === 'user');
            if (allUsers.length > 0) {
                const avgFollowers = allUsers.reduce((sum, u) => sum + (u.followers || 0), 0) / allUsers.length;
                const growthPercent = avgFollowers > 0 ? Math.round(((followers - avgFollowers) / avgFollowers) * 100) : 0;
                document.getElementById('followers-growth').textContent = (growthPercent >= 0 ? '+' : '') + growthPercent + '%';
                
                // Update growth bar width (0-100%)
                const growthBarWidth = Math.min(100, Math.abs(growthPercent));
                document.getElementById('followers-growth-bar').style.width = growthBarWidth + '%';
            }
            
            // Update engagement bar (based on how many likes per post compared to max possible)
            const maxPossibleLikes = 100; // Assuming 100 is a high number of likes per post
            const engagementBarWidth = Math.min(100, (avgLikesPerPost / maxPossibleLikes) * 100);
            document.getElementById('likes-engagement-bar').style.width = engagementBarWidth + '%';
            
            // Update engagement rate bar
            const maxEngagementRate = 50; // Assuming 50 is a high engagement rate
            const engagementRateBarWidth = Math.min(100, (engagementRate / maxEngagementRate) * 100);
            document.getElementById('engagement-rate-bar').style.width = engagementRateBarWidth + '%';
        }

        // Render Activity Timeline
        function renderActivityTimeline(user) {
            const container = document.getElementById('activity-timeline-container');
            const activities = [];

            // Get user's posts
            const userPosts = state.posts.filter(p => p.userId === user.id);

            // Add post activities
            userPosts.slice(0, 5).forEach(post => {
                activities.push({
                    type: 'post',
                    icon: 'fa-newspaper',
                    text: `Created a post in ${getCommunityName(post.community)}`,
                    time: post.timestamp,
                    likes: post.likes
                });
            });

            // Add like activities (from comments on user's posts)
            const totalLikes = userPosts.reduce((sum, post) => sum + post.likes, 0);
            if (totalLikes > 0) {
                activities.push({
                    type: 'like',
                    icon: 'fa-heart',
                    text: `Received ${totalLikes} total likes on posts`,
                    time: 'Recently'
                });
            }

            // Add follow activity
            if (user.followers && user.followers > 0) {
                activities.push({
                    type: 'follow',
                    icon: 'fa-user-plus',
                    text: `Gained ${formatNumber(user.followers)} followers`,
                    time: 'Since ' + user.joined
                });
            }

            // Add join activity
            activities.push({
                type: 'join',
                icon: 'fa-calendar-check',
                text: `Joined Douroob`,
                time: user.joined
            });

            // Sort by recency (simplified - just reverse for now)
            activities.reverse();

            // Render timeline
            if (activities.length === 0) {
                container.innerHTML = '<p class="text-slate-500 text-sm italic pl-4">No recent activity</p>';
            } else {
                container.innerHTML = activities.map(activity => `
                    <div class="activity-item ${activity.type}">
                        <div class="flex items-start gap-3">
                            <div class="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
                                <i class="fa-solid ${activity.icon} text-xs text-slate-400"></i>
                            </div>
                            <div class="flex-1">
                                <p class="text-sm text-slate-300">${activity.text}</p>
                                <p class="text-xs text-slate-500 mt-1">${activity.time}</p>
                            </div>
                        </div>
                    </div>
                `).join('');
            }

            // Reset collapse state when rendering new user
            container.style.maxHeight = '500px';
            container.style.opacity = '1';
            document.getElementById('activity-toggle-btn').querySelector('i').className = 'fa-solid fa-chevron-up';
        }

        // Helper function to get community name
        function getCommunityName(communityId) {
            const comm = communities.find(c => c.id === communityId);
            return comm ? comm.name : 'General';
        }

        // View portfolio item
        function viewPortfolioItem(userId, itemIndex) {
            const user = findUser(userId);
            if (user && user.portfolio && user.portfolio[itemIndex]) {
                const item = user.portfolio[itemIndex];
                showToast(`Viewing: ${item.title}`, 'info');
                // Could open a modal with full details here
            }
        }
        
        function scrollToCreatePost() {
            // Switch to feed view and scroll to create post
            views.fullProfile.classList.add('hidden-section');
            views.feed.classList.remove('hidden-section');
            
            // Scroll to the top of the page where the create post is
            document.getElementById('main-scroll').scrollTop = 0;
            
            // Focus on the post content input
            const postInput = document.getElementById('post-content');
            if (postInput) {
                postInput.focus();
            }
        }
        
        // --- ADVANCED FILTERING SYSTEM ---
        window.toggleAdvancedFilters = function() {
            const panel = document.getElementById('advanced-filters-panel');
            const btn = document.getElementById('advanced-filter-btn');
            
            if (!panel) return;
            
            panel.classList.toggle('hidden-section');
            
            // Update button icon and state
            if (btn) {
                const icon = btn.querySelector('i');
                const isHidden = panel.classList.contains('hidden-section');
                
                if (isHidden) {
                    if (icon) icon.className = 'fa-solid fa-sliders text-dz-primary group-hover:rotate-90 transition-transform duration-300';
                    btn.classList.remove('bg-dz-primary/10', 'border-dz-primary/50');
                    btn.classList.add('bg-slate-800');
                } else {
                    if (icon) icon.className = 'fa-solid fa-xmark text-dz-primary group-hover:rotate-90 transition-transform duration-300';
                    btn.classList.add('bg-dz-primary/10', 'border-dz-primary/50');
                    btn.classList.remove('bg-slate-800');
                }
            }
        };
        
        // ============================================
        // FILTER MODAL FUNCTIONS
        // ============================================

        function openFilterModal() {
            const modal = document.getElementById('filter-modal');
            if (!modal) return;

            // Populate communities dropdown
            populateCommunityFilter();

            // Sync filter type buttons with current active filter
            const currentFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
            document.querySelectorAll('.filter-type-btn').forEach(btn => {
                const isActive = btn.dataset.type === currentFilter;
                
                btn.classList.toggle('active', isActive);
                btn.classList.toggle('bg-dz-primary/20', isActive);
                btn.classList.toggle('border-dz-primary', isActive);
                btn.classList.toggle('text-dz-primary', isActive);
                
                btn.classList.toggle('bg-slate-800/50', !isActive);
                btn.classList.toggle('border-slate-700', !isActive);
                btn.classList.toggle('text-slate-400', !isActive);
            });

            modal.classList.remove('hidden-section');
            
            // Re-initialize listeners to ensure they work on the new buttons
            initFilterTypeButtons();
        }

        function closeFilterModal() {
            const modal = document.getElementById('filter-modal');
            if (modal) modal.classList.add('hidden-section');
        }

        function populateCommunityFilter() {
            const select = document.getElementById('filter-community');
            if (!select) return;

            // Keep "All Communities" as the first option
            const currentValue = select.value;
            select.innerHTML = '<option value="">All Communities</option>';

            if (typeof communities !== 'undefined' && Array.isArray(communities)) {
                communities.forEach(community => {
                    const option = document.createElement('option');
                    option.value = community.id;
                    option.textContent = community.name;
                    select.appendChild(option);
                });
            }
            
            // Restore previous value if it still exists
            select.value = currentValue;
        }

        function resetFilters() {
            // Reset all form fields
            const dateFrom = document.getElementById('date-from');
            const dateTo = document.getElementById('date-to');
            const sortBy = document.getElementById('sort-by');
            const minLikes = document.getElementById('min-likes');
            const community = document.getElementById('filter-community');
            const search = document.getElementById('feed-search');

            if (dateFrom) dateFrom.value = '';
            if (dateTo) dateTo.value = '';
            if (sortBy) sortBy.value = 'newest';
            if (minLikes) minLikes.value = '0';
            if (community) community.value = '';
            if (search) search.value = '';

            // Reset content type checkboxes
            const types = ['text', 'image', 'video', 'audio'];
            types.forEach(t => {
                const cb = document.getElementById(`filter-${t}`);
                if (cb) cb.checked = true;
            });

            // Reset filter type buttons to 'all'
            document.querySelectorAll('.filter-type-btn').forEach(btn => {
                const isAll = btn.dataset.type === 'all';
                btn.classList.toggle('active', isAll);
                btn.classList.toggle('bg-dz-primary/20', isAll);
                btn.classList.toggle('border-dz-primary', isAll);
                btn.classList.toggle('text-dz-primary', isAll);
                
                btn.classList.toggle('bg-slate-800/50', !isAll);
                btn.classList.toggle('border-slate-700', !isAll);
                btn.classList.toggle('text-slate-400', !isAll);
            });

            showToast('Filters reset', 'info');
        }

        function clearAllFilters() {
            resetFilters();
            applyFilters();
            closeFilterModal();
        }

        function clearFeedSearch() {
            document.getElementById('feed-search').value = '';
        }

        function applyFilters() {
            // Get the selected filter type from the modal
            const selectedTypeBtn = document.querySelector('.filter-type-btn.active');
            const selectedType = selectedTypeBtn ? selectedTypeBtn.dataset.type : 'all';

            // Update the main filter buttons
            document.querySelectorAll('.filter-btn').forEach(btn => {
                const isActive = btn.dataset.filter === selectedType;
                btn.classList.toggle('active', isActive);
                btn.classList.toggle('bg-slate-800/80', isActive);
                btn.classList.toggle('border-dz-primary', isActive);
                btn.classList.toggle('text-dz-primary', isActive);
                btn.classList.toggle('bg-slate-800/50', !isActive);
                btn.classList.toggle('text-slate-400', !isActive);
            });

            // Render feed with new filter
            renderFeed(selectedType);

            // Close the modal
            closeFilterModal();

            // Also close the old panel if open
            const oldPanel = document.getElementById('advanced-filters-panel');
            if (oldPanel) {
                oldPanel.classList.add('hidden-section');
                const btn = document.getElementById('advanced-filter-btn');
                if (btn) {
                    const icon = btn.querySelector('i');
                    if (icon) icon.className = 'fa-solid fa-sliders text-dz-primary group-hover:rotate-90 transition-transform duration-300';
                    btn.classList.remove('bg-dz-primary/10', 'border-dz-primary/50');
                    btn.classList.add('bg-slate-800');
                }
            }

            showToast('Filters applied', 'success');
        }

        function saveFilterPreset() {
            const presetName = prompt('Enter a name for this filter preset:');
            if (!presetName) return;

            const preset = {
                name: presetName,
                postType: document.querySelector('.filter-type-btn.active')?.dataset.type || 'all',
                dateFrom: document.getElementById('date-from').value,
                dateTo: document.getElementById('date-to').value,
                sortBy: document.getElementById('sort-by').value,
                minLikes: document.getElementById('min-likes').value,
                community: document.getElementById('filter-community').value,
                searchText: document.getElementById('feed-search').value,
                contentTypes: {
                    text: document.getElementById('filter-text').checked,
                    image: document.getElementById('filter-image').checked,
                    video: document.getElementById('filter-video').checked,
                    audio: document.getElementById('filter-audio').checked
                }
            };

            if (!state.currentUser) return;
            if (!state.currentUser.filterPresets) state.currentUser.filterPresets = [];

            state.currentUser.filterPresets.push(preset);
            saveData();
            loadFilterPresets();
            showToast(`Preset "${presetName}" saved`, 'success');
        }

        function deleteFilterPreset() {
            const select = document.getElementById('filter-presets-select');
            const selectedIndex = parseInt(select.value);

            if (selectedIndex >= 0 && state.currentUser && state.currentUser.filterPresets) {
                const preset = state.currentUser.filterPresets[selectedIndex];
                if (preset) {
                    if (confirm(`Are you sure you want to delete the preset "${preset.name}"?`)) {
                        state.currentUser.filterPresets.splice(selectedIndex, 1);
                        saveData();
                        loadFilterPresets();
                        select.value = '';
                        showToast(`Preset "${preset.name}" deleted`, 'info');
                    }
                }
            } else {
                showToast('Please select a preset to delete', 'error');
            }
        }

        function loadSelectedPreset(e) {
            const select = e?.target || document.getElementById('filter-presets-select');
            if (!select || !state?.currentUser?.filterPresets) return;
            const selectedIndex = parseInt(select.value);
            if (!isNaN(selectedIndex) && selectedIndex >= 0 && state.currentUser.filterPresets[selectedIndex]) {
                const preset = state.currentUser.filterPresets[selectedIndex];
                applyFilterPreset(preset);
            }
        }

        function loadFilterPresets() {
            const select = document.getElementById('filter-presets-select');
            if (!select || !state.currentUser || !state.currentUser.filterPresets) return;

            select.innerHTML = '<option value="">Load Preset...</option>';
            state.currentUser.filterPresets.forEach((preset, index) => {
                const option = document.createElement('option');
                option.value = index;
                option.textContent = preset.name;
                select.appendChild(option);
            });

            // Add change listener
            select.onchange = loadSelectedPreset;
        }

        function applyFilterPreset(preset) {
            // Set post type
            document.querySelectorAll('.filter-type-btn').forEach(btn => {
                const isActive = btn.dataset.type === preset.postType;
                btn.classList.toggle('active', isActive);
                btn.classList.toggle('bg-dz-primary/20', isActive);
                btn.classList.toggle('border-dz-primary', isActive);
                btn.classList.toggle('text-dz-primary', isActive);
                btn.classList.toggle('bg-slate-800', !isActive);
                btn.classList.toggle('text-slate-400', !isActive);
            });

            // Set other values
            document.getElementById('date-from').value = preset.dateFrom || '';
            document.getElementById('date-to').value = preset.dateTo || '';
            document.getElementById('sort-by').value = preset.sortBy || 'newest';
            document.getElementById('min-likes').value = preset.minLikes || '0';
            document.getElementById('filter-community').value = preset.community || '';
            document.getElementById('feed-search').value = preset.searchText || '';

            // Set content types
            if (preset.contentTypes) {
                document.getElementById('filter-text').checked = preset.contentTypes.text !== false;
                document.getElementById('filter-image').checked = preset.contentTypes.image !== false;
                document.getElementById('filter-video').checked = preset.contentTypes.video !== false;
                document.getElementById('filter-audio').checked = preset.contentTypes.audio !== false;
            }

            // Apply filters
            applyFilters();
            showToast(`Preset "${preset.name}" loaded`, 'success');
        }

        // Initialize filter type button listeners
        function initFilterTypeButtons() {
            document.querySelectorAll('.filter-type-btn').forEach(btn => {
                // Remove existing listeners by cloning (if any)
                const newBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(newBtn, btn);
                
                newBtn.addEventListener('click', function() {
                    document.querySelectorAll('.filter-type-btn').forEach(b => {
                        b.classList.remove('active', 'bg-dz-primary/20', 'border-dz-primary', 'text-dz-primary');
                        b.classList.add('bg-slate-800/50', 'border-slate-700', 'text-slate-400');
                    });
                    this.classList.add('active', 'bg-dz-primary/20', 'border-dz-primary', 'text-dz-primary');
                    this.classList.remove('bg-slate-800/50', 'border-slate-700', 'text-slate-400');
                });
            });
        }

        // Initialize on load
        setTimeout(() => {
            initFilterTypeButtons();
            loadFilterPresets();
        }, 200);

        function getFilteredPosts(posts, filter) {
            // Get filter values checking both modal and in-feed panel safely
            const dateFrom = document.getElementById('af-date-from')?.value || document.getElementById('date-from')?.value || '';
            const dateTo = document.getElementById('af-date-to')?.value || document.getElementById('date-to')?.value || '';
            const sortBy = document.getElementById('af-sort-by')?.value || document.getElementById('sort-by')?.value || 'newest';
            const minLikesEl = document.getElementById('min-likes');
            const minLikes = minLikesEl ? (parseInt(minLikesEl.value) || 0) : 0;
            const selectedCommunity = document.getElementById('filter-community')?.value || '';
            const searchText = (document.getElementById('af-feed-search')?.value || document.getElementById('feed-search')?.value || '').trim();

            // Content type filters
            const textChecked = (document.getElementById('af-filter-text') ? document.getElementById('af-filter-text').checked : true) &&
                                (document.getElementById('filter-text') ? document.getElementById('filter-text').checked : true);
            const imageChecked = (document.getElementById('af-filter-image') ? document.getElementById('af-filter-image').checked : true) &&
                                 (document.getElementById('filter-image') ? document.getElementById('filter-image').checked : true);
            const videoChecked = (document.getElementById('af-filter-video') ? document.getElementById('af-filter-video').checked : true) &&
                                 (document.getElementById('filter-video') ? document.getElementById('filter-video').checked : true);
            const audioChecked = (document.getElementById('af-filter-audio') ? document.getElementById('af-filter-audio').checked : true) &&
                                 (document.getElementById('filter-audio') ? document.getElementById('filter-audio').checked : true);

            // Apply date filters
            let filteredPosts = posts.filter(post => {
                // Date filtering - convert relative timestamps to actual dates
                if (dateFrom || dateTo) {
                    const postDate = convertRelativeTimeToDate(post.timestamp);
                    if (dateFrom && postDate < new Date(dateFrom)) return false;
                    if (dateTo && postDate > new Date(dateTo)) return false;
                }

                // Community filter
                if (selectedCommunity && post.community !== selectedCommunity) return false;

                // Search text filter
                if (searchText) {
                    const searchLower = searchText.toLowerCase();
                    const postContent = (post.content || '').toLowerCase();
                    const postHashtags = (post.hashtags || []).join(' ').toLowerCase();
                    if (!postContent.includes(searchLower) && !postHashtags.includes(searchLower)) return false;
                }

                // Minimum likes filter
                if (post.likes < minLikes) return false;

                // Content type filter
                // Check if all checkboxes are unchecked - if so, show all content types
                const allUnchecked = !textChecked && !imageChecked && !videoChecked && !audioChecked;

                if (allUnchecked) {
                    return true; // Show all posts if no content type is selected
                }

                // If no media, it's a text post
                if (!post.media || post.media.length === 0) {
                    if (!textChecked) return false;
                } else {
                    // Check if any media matches the allowed types
                    const hasAllowedMedia = post.media.some(media =>
                        (media.type === 'image' && imageChecked) ||
                        (media.type === 'video' && videoChecked) ||
                        (media.type === 'audio' && audioChecked)
                    );

                    // If there's media but none of the allowed types are checked, filter out
                    if (!hasAllowedMedia && !textChecked) return false;
                }

                return true;
            });


            // Apply sorting
            switch(sortBy) {
                case 'oldest':
                    filteredPosts.sort((a, b) => {
                        const dateA = convertRelativeTimeToDate(a.timestamp);
                        const dateB = convertRelativeTimeToDate(b.timestamp);
                        return dateA - dateB;
                    });
                    break;
                case 'popular':
                    filteredPosts.sort((a, b) => b.likes - a.likes);
                    break;
                case 'comments':
                    filteredPosts.sort((a, b) => b.comments - a.comments);
                    break;
                case 'newest':
                default:
                    // Sort by newest by converting relative time to actual dates
                    filteredPosts.sort((a, b) => {
                        const dateA = convertRelativeTimeToDate(a.timestamp);
                        const dateB = convertRelativeTimeToDate(b.timestamp);
                        return dateB - dateA; // Descending order for newest first
                    });
                    break;
            }

            return filteredPosts;
        }
        
        // Helper function to convert relative time to actual date
        function convertRelativeTimeToDate(relativeTime) {
            // Handle different relative time formats
            const now = new Date();
            
            // Match patterns like "2 hours ago", "1 day ago", "3 weeks ago", etc.
            const match = relativeTime.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s*ago/i);
            if (match) {
                const amount = parseInt(match[1]);
                const unit = match[2].toLowerCase();
                
                switch(unit) {
                    case 'second':
                        return new Date(now.getTime() - (amount * 1000));
                    case 'minute':
                        return new Date(now.getTime() - (amount * 60 * 1000));
                    case 'hour':
                        return new Date(now.getTime() - (amount * 60 * 60 * 1000));
                    case 'day':
                        return new Date(now.getTime() - (amount * 24 * 60 * 60 * 1000));
                    case 'week':
                        return new Date(now.getTime() - (amount * 7 * 24 * 60 * 60 * 1000));
                    case 'month':
                        return new Date(now.getFullYear(), now.getMonth() - amount, now.getDate());
                    case 'year':
                        return new Date(now.getFullYear() - amount, now.getMonth(), now.getDate());
                }
            }
            
            // If no match, return current date
            return now;
        }

        function backToFeed() {
            if (views.fullProfile) views.fullProfile.classList.add('hidden-section');
            if (views.community) views.community.classList.add('hidden-section');
            if (views.fullChat) views.fullChat.classList.add('hidden-section');
            if (views.feed) views.feed.classList.remove('hidden-section');
            
            activeCommunityId = null;
            renderFeed();
            
            const mainScroll = document.getElementById('main-scroll');
            if (mainScroll) mainScroll.scrollTop = 0;
        }

        // --- NOTIFICATIONS LOGIC ---
        let currentNotifFilter = 'all';

        function toggleNotifications(e) {
            const ev = e || window.event;
            if (ev && typeof ev.stopPropagation === 'function') {
                ev.stopPropagation();
            }
            const panel = document.getElementById('notifications-panel');
            const backdrop = document.getElementById('notifications-mobile-backdrop');
            if (!panel) return;

            const isOpening = panel.classList.contains('hidden-section');
            if (isOpening) {
                renderNotifications(currentNotifFilter);
                panel.classList.remove('hidden-section');
                if (backdrop) {
                    backdrop.classList.remove('hidden-section');
                    backdrop.classList.remove('hidden');
                }
                if (typeof updateMobileNavActiveState === 'function') {
                    updateMobileNavActiveState('notifications');
                }
            } else {
                panel.classList.add('hidden-section');
                if (backdrop) {
                    backdrop.classList.add('hidden-section');
                    backdrop.classList.add('hidden');
                }
                if (typeof updateMobileNavActiveState === 'function') {
                    updateMobileNavActiveState('home');
                }
            }
        }

        function filterNotifications(filter, btn) {
            currentNotifFilter = filter;
            document.querySelectorAll('.notif-filter-btn').forEach(b => {
                b.classList.remove('active', 'bg-dz-primary', 'text-white');
                b.classList.add('text-slate-400');
            });
            if (btn) {
                btn.classList.add('active', 'bg-dz-primary', 'text-white');
                btn.classList.remove('text-slate-400');
            }
            renderNotifications(filter);
        }
        window.filterNotifications = filterNotifications;

        function renderNotifications(filter = currentNotifFilter) {
            const container = document.getElementById('notifications-list');
            if (!container) return;
            const notifs = state.notifications || [];
            const unreadCount = notifs.filter(n => !n.read).length;

            const unreadPill = document.getElementById('notif-unread-count-pill');
            if (unreadPill) {
                if (unreadCount > 0) {
                    unreadPill.textContent = `${unreadCount} new`;
                    unreadPill.classList.remove('hidden');
                } else {
                    unreadPill.classList.add('hidden');
                }
            }

            let filtered = notifs;
            if (filter === 'unread') {
                filtered = notifs.filter(n => !n.read);
            } else if (filter === 'mentions') {
                filtered = notifs.filter(n => n.type === 'comment' || n.type === 'quote' || n.type === 'repost');
            }

            if (filtered.length === 0) {
                container.innerHTML = `
                <div class="py-10 px-4 text-center flex flex-col items-center justify-center text-slate-400">
                    <div class="w-14 h-14 rounded-2xl bg-dz-primary/10 border border-dz-primary/20 flex items-center justify-center text-dz-primary text-2xl mb-3 shadow-inner">
                        <i class="fa-regular fa-bell-slash"></i>
                    </div>
                    <p class="text-white font-semibold text-sm">All caught up!</p>
                    <p class="text-slate-400 text-xs mt-1 max-w-[220px]">
                        ${filter === 'unread' ? 'No unread notifications right now.' : filter === 'mentions' ? 'No mentions or replies yet.' : 'No alerts right now. Check back soon!'}
                    </p>
                </div>`;
                return;
            }

            container.innerHTML = filtered.map(n => {
                const isUnread = !n.read;
                const cardClass = isUnread 
                    ? 'notif-item-card is-unread bg-slate-800/70 border-l-4 border-dz-primary shadow-sm' 
                    : 'notif-item-card bg-slate-800/30 opacity-80 hover:opacity-100';

                // Look up avatar or fallback
                let avatarUrl = '';
                if (state.users) {
                    const foundUser = state.users.find(u => u.name === n.user || u.id === n.userId);
                    if (foundUser) avatarUrl = foundUser.avatar;
                }
                if (!avatarUrl) {
                    avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(n.user || 'User')}&background=275c6d&color=fff`;
                }

                let badgeIcon = '<i class="fa-solid fa-bell"></i>';
                let badgeBg = 'bg-dz-primary text-white';
                if(n.type === 'like') {
                    badgeIcon = '<i class="fa-solid fa-heart"></i>';
                    badgeBg = 'bg-rose-500 text-white';
                } else if(n.type === 'comment') {
                    badgeIcon = '<i class="fa-solid fa-comment"></i>';
                    badgeBg = 'bg-sky-500 text-white';
                } else if(n.type === 'repost') {
                    badgeIcon = '<i class="fa-solid fa-retweet"></i>';
                    badgeBg = 'bg-emerald-500 text-white';
                } else if(n.type === 'quote') {
                    badgeIcon = '<i class="fa-solid fa-pen-nib"></i>';
                    badgeBg = 'bg-amber-500 text-white';
                } else if(n.type === 'system') {
                    badgeIcon = '<i class="fa-solid fa-circle-info"></i>';
                    badgeBg = 'bg-purple-500 text-white';
                }

                return `
                <div class="p-3 rounded-xl border border-slate-700/50 hover:bg-slate-800/90 hover:border-slate-600 transition-all cursor-pointer ${cardClass} mb-1.5" onclick="viewNotification(${n.id})">
                    <div class="flex items-start gap-3">
                        <div class="relative shrink-0 mt-0.5">
                            <img src="${avatarUrl}" class="w-10 h-10 rounded-full object-cover border border-slate-600 shadow-sm" alt="${n.user}">
                            <span class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full ${badgeBg} flex items-center justify-center text-[9px] ring-2 ring-slate-900 shadow">
                                ${badgeIcon}
                            </span>
                        </div>
                        <div class="flex-1 min-w-0">
                            <p class="text-xs text-slate-200 leading-snug">
                                <span class="font-bold text-white hover:text-dz-primary">${n.user}</span>
                                <span class="text-slate-300 ml-1">${n.text}</span>
                            </p>
                            <div class="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                                <span><i class="fa-regular fa-clock mr-1"></i>${n.time}</span>
                                ${isUnread ? '<span class="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-semibold bg-dz-primary/20 text-dz-primary">New</span>' : ''}
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0 self-center">
                            <button class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/60 transition text-xs" onclick="event.stopPropagation(); snoozeSingleNotification(${n.id})" title="Snooze 10m">
                                <i class="fa-solid fa-clock"></i>
                            </button>
                            <button class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-dz-primary hover:bg-slate-700/60 transition text-xs" onclick="event.stopPropagation(); markNotificationRead(${n.id})" title="${isUnread ? 'Mark read' : 'Mark unread'}">
                                <i class="fa-solid ${isUnread ? 'fa-check' : 'fa-envelope'}"></i>
                            </button>
                            <button class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition text-xs" onclick="event.stopPropagation(); removeNotification(${n.id})" title="Dismiss">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>
                </div>`;
            }).join('');
        }

        function markAllNotificationsRead() {
            if (state.notifications) {
                state.notifications.forEach(n => n.read = true);
                saveData(); renderNotifications(); updateNavUI();
            }
        }
        
        function markNotificationRead(id) {
            const notification = state.notifications.find(n => n.id === id);
            if (notification) {
                // Toggle the read status
                notification.read = !notification.read;
                saveData();
                renderNotifications();
                updateNavUI();
            }
        }

        function removeNotification(id) {
            state.notifications = state.notifications.filter(n => n.id !== id);
            saveData();
            renderNotifications();
            updateNavUI();
        }
        
        function snoozeNotifications() {
            // Temporarily hide notifications for 10 minutes
            const notificationsPanel = document.getElementById('notifications-panel');
            notificationsPanel.classList.add('hidden-section');

            // Show a temporary message
            showToast('Notifications snoozed for 10 minutes', 'info');

            // Automatically show notifications again after 10 minutes
            setTimeout(() => {
                // Only show if the panel was closed by the user
                if (notificationsPanel.classList.contains('hidden-section')) {
                    notificationsPanel.classList.remove('hidden-section');
                    showToast('Notifications are back!', 'success');
                }
            }, 10 * 60 * 1000); // 10 minutes
        }

        function snoozeSingleNotification(id) {
            // Remove the specific notification temporarily
            const notification = state.notifications.find(n => n.id === id);
            if (notification) {
                // Remove the notification temporarily
                state.notifications = state.notifications.filter(n => n.id !== id);
                saveData();
                renderNotifications();
                updateNavUI();

                showToast('Notification snoozed', 'info');

                // Add it back after 10 minutes
                setTimeout(() => {
                    // Create a copy of the notification with updated time
                    const snoozedNotification = {...notification, time: 'Just now', read: false};

                    if (!state.notifications) state.notifications = [];
                    state.notifications.unshift(snoozedNotification);
                    saveData();
                    renderNotifications();
                    updateNavUI();
                }, 10 * 60 * 1000); // 10 minutes
            }
        }

        // --- MEDIA HANDLERS ---
        function triggerMediaUpload(context) {
            const input = document.getElementById('global-media-input');
            input.onchange = (e) => handleFileSelect(e, context);
            input.click();
        }

        function triggerFileUpload(context) {
            const input = document.getElementById('global-file-input');
            input.onchange = (e) => handleFileSelect(e, context);
            input.click();
        }

        function handleFileSelect(e, context) {
            const files = Array.from(e.target.files);
            if (!files.length) return;
            const validFiles = files.filter(file => {
                // Max size 5MB for files
                if (file.size > 5 * 1024 * 1024) { showToast(`File ${file.name} too large (max 5MB)`, 'error'); return false; }
                return true;
            });
            if (validFiles.length === 0) return;
            if (!Array.isArray(state.tempMedia[context])) state.tempMedia[context] = [];
            
            validFiles.forEach(file => {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const src = event.target.result;
                    let type = 'file';
                    if (file.type.startsWith('image/')) type = 'image';
                    else if (file.type.startsWith('video/')) type = 'video';
                    else if (file.type.startsWith('audio/')) type = 'audio';
                    
                    state.tempMedia[context].push({ 
                        type, 
                        src, 
                        name: file.name, 
                        size: (file.size / 1024).toFixed(1) + ' KB' 
                    });
                    renderMediaPreview(context);
                };
                reader.readAsDataURL(file);
            });
        }

        async function addVoiceNote(context) {
            if (isRecording) {
                if (recordingContext === context) stopRecording();
                else showToast("Already recording elsewhere!", "error");
                return;
            }
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                startRecording(stream, context);
            } catch (err) { console.error(err); showToast("Microphone access denied", "error"); }
        }

        function startRecording(stream, context) {
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];
            mediaRecorder.ondataavailable = event => { if (event.data.size > 0) audioChunks.push(event.data); };
            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/mp3' });
                const reader = new FileReader();
                reader.onloadend = () => {
                    if (!Array.isArray(state.tempMedia[context])) state.tempMedia[context] = [];
                    state.tempMedia[context].push({ type: 'audio', src: reader.result });
                    renderMediaPreview(context);
                    const btn = document.getElementById(context === 'post' ? 'btn-post-mic' : 'btn-comment-mic');
                    if (btn) { btn.innerHTML = '<i class="fa-solid fa-microphone"></i>'; btn.classList.remove('text-red-500', 'animate-pulse'); }
                    showToast('Recording saved!', 'success');
                };
                reader.readAsDataURL(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };
            mediaRecorder.start();
            isRecording = true;
            recordingContext = context;
            const btn = document.getElementById(context === 'post' ? 'btn-post-mic' : 'btn-comment-mic');
            if (btn) { btn.innerHTML = '<i class="fa-solid fa-stop"></i>'; btn.classList.add('text-red-500', 'animate-pulse'); }
            const previewId = context === 'post' ? 'post-media-preview' : 'comment-media-preview';
            const container = document.getElementById(previewId);
            container.innerHTML += `<div id="recording-indicator" class="flex items-center gap-2 bg-slate-800/80 px-3 py-2 rounded-full border border-red-500/50"><span class="recording-wave"></span><span class="recording-wave"></span><span class="text-xs text-red-400 font-bold">Recording...</span></div>`;
            container.classList.remove('hidden');
        }

        function stopRecording() {
            if (mediaRecorder && mediaRecorder.state !== 'inactive') {
                mediaRecorder.stop();
                isRecording = false;
                const ind = document.getElementById('recording-indicator');
                if(ind) ind.remove();
            }
        }

        function addEmoji(context) {
            const inputId = context === 'post' ? 'post-content' : 'comment-content-input';
            const input = document.getElementById(inputId);
            input.value += " 😊"; input.focus();
        }
        
        function addGif(context) {
             const inputId = context === 'post' ? 'post-content' : 'comment-content-input';
             const input = document.getElementById(inputId);
             input.value += " [GIF] "; input.focus();
        }

        function renderMediaPreview(context) {
            const previewId = context === 'post' ? 'post-media-preview' : 'comment-media-preview';
            const container = document.getElementById(previewId);
            const mediaList = state.tempMedia[context] || [];
            
            // Clear container but preserve recording indicator if present
            const recordingIndicator = container.querySelector('#recording-indicator');
            container.innerHTML = '';
            
            if(isRecording && recordingContext === context && recordingIndicator) {
                container.appendChild(recordingIndicator);
            }
            
            if (mediaList.length > 0) {
                container.classList.remove('hidden');
                
                // Create media preview container
                const mediaContainer = document.createElement('div');
                mediaContainer.className = 'media-preview-container';
                
                mediaList.forEach((media, index) => {
                    const mediaItem = document.createElement('div');
                    mediaItem.className = 'media-preview-item';
                    
                    if (media.type === 'image') {
                        const img = document.createElement('img');
                        img.src = media.src;
                        mediaItem.appendChild(img);
                    } else if (media.type === 'video') {
                        const videoThumb = document.createElement('div');
                        videoThumb.style.backgroundColor = '#000';
                        videoThumb.style.display = 'flex';
                        videoThumb.style.alignItems = 'center';
                        videoThumb.style.justifyContent = 'center';
                        
                        const videoIcon = document.createElement('i');
                        videoIcon.className = 'fa-solid fa-video text-white text-lg';
                        videoThumb.appendChild(videoIcon);
                        
                        mediaItem.appendChild(videoThumb);
                    } else if (media.type === 'audio') {
                        const audioPlayer = document.createElement('div');
                        const audioIcon = document.createElement('i');
                        audioIcon.className = 'fa-solid fa-microphone text-dz-primary text-lg';
                        audioPlayer.appendChild(audioIcon);
                        
                        const audioText = document.createElement('span');
                        audioText.className = 'text-[10px] text-white ml-1';
                        audioText.textContent = 'Audio';
                        audioPlayer.appendChild(audioText);
                        
                        mediaItem.appendChild(audioPlayer);
                    } else if (media.type === 'file') {
                        const filePreview = document.createElement('div');
                        filePreview.className = 'file-preview-card flex flex-col items-center justify-center h-full bg-slate-800 rounded-lg p-2 text-center';
                        
                        let fileIcon = 'fa-file';
                        if (media.name.endsWith('.pdf')) fileIcon = 'fa-file-pdf text-red-400';
                        else if (media.name.endsWith('.rar') || media.name.endsWith('.zip')) fileIcon = 'fa-file-zipper text-yellow-500';
                        else if (media.name.endsWith('.doc') || media.name.endsWith('.docx')) fileIcon = 'fa-file-word text-blue-500';
                        else if (media.name.endsWith('.xlsx') || media.name.endsWith('.xls')) fileIcon = 'fa-file-excel text-emerald-500';
                        else if (media.name.endsWith('.pptx')) fileIcon = 'fa-file-powerpoint text-orange-500';
                        
                        filePreview.innerHTML = `
                            <i class="fa-solid ${fileIcon} text-2xl mb-1"></i>
                            <p class="text-[9px] text-white truncate w-full px-1 font-medium">${media.name}</p>
                            <p class="text-[8px] text-slate-500">${media.size}</p>
                        `;
                        mediaItem.appendChild(filePreview);
                    }
                    
                    // Add media type indicator
                    const mediaType = document.createElement('div');
                    mediaType.className = 'media-type';
                    mediaType.textContent = media.type === 'file' ? 'DOC' : media.type.charAt(0).toUpperCase();
                    mediaItem.appendChild(mediaType);
                    
                    // Add remove button
                    const removeBtn = document.createElement('div');
                    removeBtn.className = 'remove-media';
                    removeBtn.innerHTML = '<i class="fa-solid fa-times"></i>';
                    removeBtn.onclick = () => removeMedia(context, index);
                    mediaItem.appendChild(removeBtn);
                    
                    mediaContainer.appendChild(mediaItem);
                });
                
                container.appendChild(mediaContainer);
            } else if (!isRecording) {
                container.classList.add('hidden');
            }
        }

        function removeMedia(context, index) { if (state.tempMedia[context]) { state.tempMedia[context].splice(index, 1); renderMediaPreview(context); } }
        function clearMedia(context) { state.tempMedia[context] = []; renderMediaPreview(context); }
        function openMediaLightbox(src, type) { const container = document.getElementById('lightbox-content'); container.innerHTML = ''; if (type === 'image') container.innerHTML = `<img src="${src}" class="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl">`; else if (type === 'video') container.innerHTML = `<video src="${src}" class="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl" controls autoplay></video>`; document.getElementById('media-lightbox-modal').classList.remove('hidden-section'); }
        function closeMediaLightbox() { document.getElementById('media-lightbox-modal').classList.add('hidden-section'); document.getElementById('lightbox-content').innerHTML = ''; }

        // --- CHAT LOGIC ---
        function toggleContactsModal(e) {
            if (e) e.stopPropagation();
            const modal = document.getElementById('contacts-modal');
            if (!modal) return;
            modal.classList.toggle('hidden-section');
            if(!modal.classList.contains('hidden-section')) {
                 const container = document.getElementById('contacts-list');
                 const friends = (state.currentUser.friends || []).map(id => findUser(id)).filter(u => u);
                 if (friends.length === 0) container.innerHTML = '<p class="text-center text-slate-500 text-xs p-4">Follow people to add them to your chat list.</p>';
                 else container.innerHTML = friends.map(u => `
                    <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 cursor-pointer" onclick="openChat('${u.id}'); toggleContactsModal(event)">
                        <div class="relative"><img src="${u.avatar}" class="w-8 h-8 rounded-full"><div class="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border border-slate-900"></div></div>
                        <span class="text-sm text-slate-200 font-medium">${u.name}</span>
                    </div>`).join('');
            }
        }

        function openChat(userId) {
            const user = findUser(userId);
            if(!user) return;
            
            // Check if user is trying to message themselves
            if (userId === state.currentUser.id || userId === 'current') {
                showToast('Cannot message yourself', 'error');
                return;
            }
            
            // Check if user is already friends (followed)
            if (!state.currentUser.friends || !state.currentUser.friends.includes(userId)) {
                // Show confirmation modal to follow first
                openConfirmModal("Follow User?", "You need to follow this user first to send a message. Would you like to follow them?", "Follow", () => {
                    // Add to friends list
                    if (!state.currentUser.friends) state.currentUser.friends = [];
                    state.currentUser.friends.push(userId);

                    // Update the user's followers count
                    const targetUser = state.users.find(u => u.id === userId);
                    if (targetUser) {
                        targetUser.followers = (targetUser.followers || 0) + 1;
                    }

                    // Update current user's following count
                    state.currentUser.following = (state.currentUser.following || 0) + 1;

                    saveData();
                    renderSidebars();
                    updateNavUI();

                    // Now open the chat
                    state.activeChatUserId = userId;
                    document.getElementById('chat-window-name').textContent = user.name;
                    document.getElementById('chat-window-avatar').src = user.avatar;
                    const chatWin = document.getElementById('floating-chat-window');
                    if (chatWin) {
                        chatWin.classList.remove('hidden-section');
                        chatWin.style.setProperty('display', 'flex', 'important');
                    }
                    renderChatMessages(userId);

                    // Focus input
                    setTimeout(() => {
                        const input = document.getElementById('chat-window-input');
                        if (input) input.focus();
                    }, 100);

                    closeConfirmModal();

                    // Show success message
                    showToast(`You are now following ${user.name} and can send a message!`, 'success');
                });
                return;
            }
            
            // If already following, proceed normally
            state.activeChatUserId = userId;
            document.getElementById('chat-window-name').textContent = user.name;
            document.getElementById('chat-window-avatar').src = user.avatar;
            const chatWin = document.getElementById('floating-chat-window');
            if (chatWin) {
                chatWin.classList.remove('hidden-section');
                chatWin.style.setProperty('display', 'flex', 'important');
            }
            renderChatMessages(userId);

            // Focus input
            setTimeout(() => {
                const input = document.getElementById('chat-window-input');
                if (input) input.focus();
            }, 100);
        }

        function closeFloatingChat(e) {
            if (e) {
                if (typeof e.stopPropagation === 'function') e.stopPropagation();
                if (typeof e.preventDefault === 'function') e.preventDefault();
            }
            const win = document.getElementById('floating-chat-window');
            if (win) {
                win.classList.add('hidden-section');
                win.style.setProperty('display', 'none', 'important');
            }
            const searchContainer = document.getElementById('chat-search-container');
            if (searchContainer) searchContainer.classList.remove('active');
            const searchInput = document.getElementById('chat-search-input');
            if (searchInput) searchInput.value = '';

            state.activeChatUserId = null;
        }

        window.openChat = openChat;
        window.closeFloatingChat = closeFloatingChat;
        window.toggleContactsModal = toggleContactsModal;

        function startChatFromProfile() {
            if(state.selectedProfileId) {
                closeMiniProfile();
                
                // Check if user is trying to message themselves
                if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                    showToast('Cannot message yourself', 'error');
                    return;
                }
                
                // Check if user is already friends (followed)
                if(!state.currentUser.friends || !state.currentUser.friends.includes(state.selectedProfileId)) {
                    // Show confirmation modal to follow first
                    openConfirmModal("Follow User?", "You need to follow this user first to send a message. Would you like to follow them?", "Follow", () => {
                        // Add to friends list
                        if(!state.currentUser.friends) state.currentUser.friends = [];
                        state.currentUser.friends.push(state.selectedProfileId);

                        // Update the user's followers count
                        const targetUser = state.users.find(u => u.id === state.selectedProfileId);
                        if(targetUser) {
                            targetUser.followers = (targetUser.followers || 0) + 1;
                        }

                        // Update current user's following count
                        state.currentUser.following = (state.currentUser.following || 0) + 1;

                        saveData();
                        renderSidebars();
                        updateNavUI();

                        // Now start the chat
                        openChat(state.selectedProfileId);
                        closeConfirmModal();

                        // Show success message
                        const targetUserObj = findUser(state.selectedProfileId);
                        showToast(`You are now following ${targetUserObj.name} and can send a message!`, 'success');
                    });
                    return;
                }
                
                // If already following, proceed with chat
                openChat(state.selectedProfileId);
            }
        }

        function renderReadReceipt(message) {
            if (!message) return '';
            if (message.read) {
                return '<i class="fa-solid fa-check-double text-[9px] text-blue-400" title="Read"></i>';
            }
            return '<i class="fa-solid fa-check text-[9px] text-slate-400" title="Sent"></i>';
        }

        function renderChatMessages(userId) {
            const container = document.getElementById('chat-window-messages');
            const messages = state.chats[userId] || [];

            if (messages.length === 0) {
                container.innerHTML = `<div class="flex flex-col items-center justify-center h-full text-slate-500 opacity-60"><i class="fa-regular fa-comments text-4xl mb-2"></i><p class="text-xs">Say Salam! (Simulated Chat)</p></div>`;
            } else {
                container.innerHTML = messages.map(m => {
                    const isReceived = m.sender === 'them';
                    const formattedText = m.text.replace(/\n/g, '<br>');
                    return `
                    <div class="chat-bubble ${isReceived ? 'received' : 'sent'}" oncontextmenu="showMessageOptions('${m.text.replace(/'/g, "\\'")}', event)">
                        ${isReceived ? `
                            <div class="flex items-center gap-1.5 text-[10px] font-bold text-dz-primary mb-1 pb-1 border-b border-dz-primary/20 select-none">
                                <i class="fa-solid fa-robot text-[10px]"></i>
                                <span>Simulated Answer</span>
                            </div>
                        ` : ''}
                        <div class="break-words leading-relaxed">${formattedText}</div>
                        <div class="flex items-center justify-end gap-1 text-[9px] opacity-70 mt-1.5">
                            ${m.forwarded ? '<i class="fa-solid fa-share text-[8px]" title="Forwarded"></i>' : ''}
                            ${m.timestamp}
                            ${!isReceived ? renderReadReceipt(m) : ''}
                        </div>
                    </div>
                `}).join('');
            }
            container.scrollTop = container.scrollHeight;
            
            // Mark messages as read when viewing chat
            markMessagesAsRead(userId);
            
            // Update typing indicator
            showTypingIndicator(userId);
        }

        function handleChatSubmit(e) {
            e.preventDefault();
            const input = document.getElementById('chat-window-input');
            const text = input.value.trim();
            if(!text || !state.activeChatUserId) return;

            const userId = state.activeChatUserId;
            
            // Check if user is trying to message themselves
            if (userId === state.currentUser.id || userId === 'current') {
                showToast('Cannot send message to yourself', 'error');
                return;
            }
            
            // Check if user is already friends (followed)
            if (!state.currentUser.friends || !state.currentUser.friends.includes(userId)) {
                showToast('You need to follow this user first to send a message', 'error');
                return;
            }

            if(!state.chats[userId]) state.chats[userId] = [];

            // Add my message
            state.chats[userId].push({
                sender: 'me',
                text: text,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });

            input.value = '';
            renderChatMessages(userId);
            saveData();

            // Mock Auto Reply Logic
            const container = document.getElementById('chat-window-messages');
            container.innerHTML += `<div id="typing-${userId}" class="chat-bubble received"><div class="flex items-center gap-1.5 text-[10px] font-bold text-dz-primary mb-1 pb-0.5 border-b border-dz-primary/20 select-none"><i class="fa-solid fa-robot text-[10px]"></i><span>Simulated Answer</span></div><div class="flex gap-1 py-1"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
            container.scrollTop = container.scrollHeight;

            setTimeout(() => {
                const typing = document.getElementById(`typing-${userId}`);
                if(typing) typing.remove();

                const reply = getAutoReply(text, findUser(userId));
                state.chats[userId].push({
                    sender: 'them',
                    text: reply,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                });
                renderChatMessages(userId);
                saveData();
            }, 1500 + Math.random() * 2000);
        }

        function getAutoReply(text, user) {
            const lower = text.toLowerCase();
            const greetings = ['salam', 'hi', 'hello', 'bonjour', 'azul', 'hey', 'bonsoir', 'coucou'];
            const thanks = ['thanks', 'merci', 'saha', 'choukran', 'shukran', 'thx'];
            
            const userName = user && user.name ? user.name : 'Simulated Profile';
            const userRole = user && user.bio ? user.bio : 'Community Member';
            const cleanText = text.replace(/[\r\n]+/g, ' ').trim();
            const shortMsg = cleanText.length > 60 ? cleanText.substring(0, 57) + '...' : cleanText;
            
            // --- INSTITUTIONAL / MINISTRY ACCOUNTS ---
            if (user && user.type === 'ministry') {
                if (greetings.some(w => lower.includes(w))) {
                    return `[Simulated Institutional Response]\nGreetings from ${userName}. This is an automated simulation demonstrating institutional query routing. Received inquiry: "${shortMsg}".`;
                }
                if (lower.includes('fund') || lower.includes('grant') || lower.includes('money') || lower.includes('invest')) {
                    return `[Simulated Institutional Response]\nAutomated simulation: Inquiries regarding funding and programs for "${shortMsg}" are simulated in this demo environment.`;
                }
                return `[Simulated Institutional Response]\nAutomated simulation: Your inquiry ("${shortMsg}") has been received by ${userName}'s simulated portal for demonstration purposes.`;
            }

            // --- SIMULATED USER PROFILES ---
            if (greetings.some(w => lower.includes(w))) {
                return `[Simulated Answer]\nSalam / Hello! This is an automated demo simulation response from ${userName} (${userRole}). How can this simulation assist you?`;
            }
            if (thanks.some(w => lower.includes(w))) {
                return `[Simulated Answer]\nYou're welcome! This is an automated demonstration reply confirming receipt of your message.`;
            }
            if (lower.includes('help') || lower.includes('question') || lower.includes('how') || lower.includes('?')) {
                return `[Simulated Answer]\nAutomated simulation: Query noted ("${shortMsg}"). This demonstrates interactive messaging between simulated profiles.`;
            }

            // Default simulated answer
            return `[Simulated Answer]\nThis is an automated simulation response (not a real message) from ${userName}. Received: "${shortMsg}".`;
        }

        // --- FLOATING CHAT HELPER FUNCTIONS ---
        function toggleChatSearch(e) {
            if (e) {
                e.stopPropagation();
                e.preventDefault();
            }
            const container = document.getElementById('chat-search-container');
            const input = document.getElementById('chat-search-input');
            if (!container) return;
            container.classList.toggle('active');
            if (container.classList.contains('active') && input) {
                input.focus();
            } else if (input) {
                input.value = '';
                const results = document.getElementById('chat-search-results');
                if (results) results.innerHTML = '';
            }
        }
        window.toggleChatSearch = toggleChatSearch;

        function searchChatMessages(query) {
            const resultsContainer = document.getElementById('chat-search-results');
            if (!resultsContainer) return;
            if (!query || !query.trim()) {
                resultsContainer.innerHTML = '';
                return;
            }

            const userId = state.activeChatUserId;
            if (!userId || !state.chats || !state.chats[userId]) return;

            const messages = state.chats[userId];
            const results = messages.filter(m => m.text && m.text.toLowerCase().includes(query.toLowerCase()));

            if (results.length === 0) {
                resultsContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-4">No messages found</p>';
                return;
            }

            resultsContainer.innerHTML = results.map((msg, idx) => `
                <div class="message-search-result-item p-2 hover:bg-slate-800 rounded cursor-pointer border-b border-slate-700/50" onclick="jumpToMessage(${idx})">
                    <p class="text-xs text-slate-300">${typeof highlightText === 'function' ? highlightText(msg.text, query) : msg.text}</p>
                    <p class="text-[10px] text-slate-500 mt-1">${msg.timestamp}</p>
                </div>
            `).join('');
        }

        function jumpToMessage(index) {
            const container = document.getElementById('chat-window-messages');
            if (!container) return;
            const messages = container.querySelectorAll('.chat-bubble');
            if (messages[index]) {
                messages[index].scrollIntoView({ behavior: 'smooth', block: 'center' });
                messages[index].classList.add('highlighted');
                setTimeout(() => messages[index].classList.remove('highlighted'), 2000);
            }
        }

        let typingTimeout;
        function handleChatTyping() {
            const userId = state.activeChatUserId;
            if (!userId || !state.currentUser) return;

            if (!state.typingUsers) state.typingUsers = {};
            if (!state.typingUsers[userId]) state.typingUsers[userId] = {};
            state.typingUsers[userId][state.currentUser.id] = true;

            clearTimeout(typingTimeout);
            typingTimeout = setTimeout(() => {
                if (state.typingUsers && state.typingUsers[userId]) {
                    delete state.typingUsers[userId][state.currentUser.id];
                }
            }, 2000);
        }

        function showTypingIndicator(userId) {
            const indicator = document.getElementById('chat-typing-indicator');
            const status = document.getElementById('chat-typing-status');
            if (!status) return;

            if (state.typingUsers && state.typingUsers[userId] && Object.keys(state.typingUsers[userId]).length > 0) {
                status.textContent = 'typing...';
                if (indicator) indicator.classList.remove('hidden');
            } else {
                status.textContent = 'Online';
                if (indicator) indicator.classList.add('hidden');
            }
        }

        function markMessagesAsRead(userId) {
            if (!userId || !state.chats || !state.chats[userId]) return;
            let changed = false;
            state.chats[userId].forEach(msg => {
                if (msg.sender === 'them' && !msg.read) {
                    msg.read = true;
                    changed = true;
                }
            });
            if (changed) {
                saveData();
                updateUnreadChatBadges();
            }
        }

        function getUnreadMessageCount(userId) {
            if (!userId || !state.chats || !state.chats[userId]) return 0;
            return state.chats[userId].filter(m => m.sender === 'them' && !m.read).length;
        }

        function updateUnreadChatBadges() {
            const unreadBadge = document.getElementById('chat-unread-count');
            if (unreadBadge && state.activeChatUserId) {
                const count = getUnreadMessageCount(state.activeChatUserId);
                if (count > 0) {
                    unreadBadge.textContent = count;
                    unreadBadge.classList.remove('hidden');
                } else {
                    unreadBadge.classList.add('hidden');
                }
            }
        }

        function openForwardModal(messageText) {
            messageToForward = messageText;
            selectedRecipients = [];
            
            document.getElementById('forward-message-preview').textContent = messageText;
            
            // Build recipients list (exclude current chat user)
            const currentChatUser = state.activeChatUserId;
            const users = state.users.filter(u => u.type === 'user' && u.id !== state.currentUser.id && u.id !== 'current' && u.id !== currentChatUser);
            
            const list = document.getElementById('forward-recipients-list');
            list.innerHTML = users.map(u => `
                <div class="forward-user-item" onclick="toggleForwardRecipient('${u.id}', this)">
                    <img src="${u.avatar}" class="w-10 h-10 rounded-full border border-slate-600">
                    <div class="flex-1">
                        <p class="text-sm font-semibold text-white">${u.name}</p>
                        <p class="text-xs text-slate-400">${u.bio || 'Member'}</p>
                    </div>
                    <div class="w-5 h-5 rounded border border-slate-600 flex items-center justify-center">
                        <i class="fa-solid fa-check text-dz-primary text-xs hidden"></i>
                    </div>
                </div>
            `).join('');
            
            document.getElementById('forward-message-modal').classList.remove('hidden-section');
        }

        function closeForwardModal() {
            document.getElementById('forward-message-modal').classList.add('hidden-section');
            messageToForward = null;
            selectedRecipients = [];
        }

        function toggleForwardRecipient(userId, element) {
            const index = selectedRecipients.indexOf(userId);
            const checkbox = element.querySelector('.fa-check');
            
            if (index === -1) {
                selectedRecipients.push(userId);
                element.classList.add('selected');
                checkbox.classList.remove('hidden');
            } else {
                selectedRecipients.splice(index, 1);
                element.classList.remove('selected');
                checkbox.classList.add('hidden');
            }
        }

        function forwardSelectedMessages() {
            if (!messageToForward || selectedRecipients.length === 0) {
                showToast('Please select at least one recipient', 'error');
                return;
            }
            
            let forwardedCount = 0;
            selectedRecipients.forEach(recipientId => {
                if (!state.chats[recipientId]) state.chats[recipientId] = [];
                
                state.chats[recipientId].push({
                    sender: 'me',
                    text: messageToForward,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    forwarded: true,
                    forwardedFrom: state.currentUser.id
                });
                forwardedCount++;
            });
            
            saveData();
            closeForwardModal();
            showToast(`Message forwarded to ${forwardedCount} ${forwardedCount === 1 ? 'person' : 'people'}`, 'success');
        }

        // Add forward option to message context menu (long press or right-click)
        function showMessageOptions(messageText, event) {
            event.preventDefault();
            event.stopPropagation();
            
            if (confirm(`Message options:\n\n"${messageText.substring(0, 50)}..."`)) {
                openForwardModal(messageText);
            }
        }


        // --- POST/COMMENT FUNCTIONS ---
        function createPost(scheduledTime = null) {
            const content = document.getElementById('post-content').value;
            const media = state.tempMedia['post'] || [];
            
            // Get selected community and topic from new selector
            const { community, subTag } = getSelectedCommunityData();

            if(!content.trim() && media.length === 0) return showToast('Write something or attach files!', 'error');            
            
            const isScheduled = scheduledTime !== null;
            const newPost = {
                id: Date.now(),
                userId: 'current',
                name: state.currentUser.name,
                avatar: state.currentUser.avatar,
                content: content,
                media: media,
                type: document.getElementById('post-type').value,
                community: community || 'general',
                subTag: subTag || null,
                likes: 0,
                comments: 0,
                reposts: 0,
                isMinistry: false,
                timestamp: isScheduled ? 'Scheduled' : 'Just now',
                createdAt: Date.now(),
                likedByMe: false,
                repostedByMe: false,
                commentedByMe: false,
                comments_list: [],
                showComments: false,
                visibleComments: 5,
                isScheduled: isScheduled,
                scheduledFor: scheduledTime,
                isBlurry: isScheduled
            };
            state.posts.unshift(newPost);

            // Update the user's post count
            if(!state.currentUser.postsCount) state.currentUser.postsCount = 0;
            state.currentUser.postsCount += 1;

            // Reset form
            document.getElementById('post-content').value = '';
            clearCommunitySelection();
            clearMedia('post');
            saveData();
            refreshActiveViews();
            
            if (isScheduled) {
                const dateStr = new Date(scheduledTime).toLocaleString();
                showToast(`Post scheduled for ${dateStr}`, 'info');
            } else {
                showToast('Posted!', 'success');
            }

            // Update profile analytics if viewing own profile
            if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                updateProfileAnalytics(state.selectedProfileId);
            }
        }

        function submitComment() {
            const text = document.getElementById('comment-content-input').value;
            const media = state.tempMedia['comment'] || [];
            if (!text.trim() && media.length === 0) return showToast('Empty reply', 'error');
            if (!state.currentCommentPostId) return;

            const post = state.posts.find(p => p.id === state.currentCommentPostId);
            const newComment = {
                id: Date.now(),
                userId: state.currentUser.id,
                name: state.currentUser.name,
                avatar: state.currentUser.avatar,
                text: text,
                media: media,
                timestamp: 'Just now',
                likes: 0,
                likedByMe: false,
                replies: []
            };

            if (state.currentCommentParentId) {
                // Reply to a comment
                const parentComment = post.comments_list.find(c => c.id === state.currentCommentParentId);
                if (parentComment) {
                    parentComment.replies.push(newComment);
                }
            } else {
                // Top-level comment
                post.comments_list.unshift(newComment);
                post.comments = post.comments_list.length;
            }

            post.commentedByMe = true;
            post.showComments = true;

            // Update the comment count to match the actual length of comments_list
            post.comments = post.comments_list.length;

            clearMedia('comment');
            saveData();
            refreshActiveViews();
            closeCommentModal();
            
            // Show enhanced notification if commenting on someone else's post
            if(post.userId !== state.currentUser.id && post.userId !== 'current') {
                const postAuthor = findUser(post.userId);
                showNotification(`${postAuthor.name} commented on your post`, 'success', 10000, {
                    isSocial: true,
                    socialType: 'comment',
                    user: postAuthor.name,
                    postPreview: post.content.substring(0, 60) + (post.content.length > 60 ? '...' : '')
                });
            } else {
                showToast('Reply sent!', 'success');
            }
            
            // Update profile analytics if viewing own profile
            if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                updateProfileAnalytics(state.selectedProfileId);
            }
        }

        // --- POLL & EVENT FUNCTIONS ---
        let currentPollContext = 'post', currentEventContext = 'post';
        function openPollCreator(context) { currentPollContext = context; document.getElementById('poll-question').value = ''; document.getElementById('poll-options-container').innerHTML = '<div class="poll-option-input"><input type="text" class="poll-option-text-input" placeholder="Option 1"><button type="button" onclick="removePollOption(this)" class="text-slate-400 hover:text-red-400"><i class="fa-solid fa-xmark"></i></button></div><div class="poll-option-input"><input type="text" class="poll-option-text-input" placeholder="Option 2"><button type="button" onclick="removePollOption(this)" class="text-slate-400 hover:text-red-400"><i class="fa-solid fa-xmark"></i></button></div>'; document.getElementById('poll-creator-modal').classList.remove('hidden-section'); }
        function closePollCreator() { document.getElementById('poll-creator-modal').classList.add('hidden-section'); }
        function addPollOption() { const c = document.getElementById('poll-options-container'), n = c.children.length + 1, d = document.createElement('div'); d.className = 'poll-option-input'; d.innerHTML = '<input type="text" class="poll-option-text-input" placeholder="Option ' + n + '"><button type="button" onclick="removePollOption(this)" class="text-slate-400 hover:text-red-400"><i class="fa-solid fa-xmark"></i></button>'; c.appendChild(d); }
        function removePollOption(btn) { const c = document.getElementById('poll-options-container'); if (c.children.length > 2) btn.parentElement.remove(); else showToast('Poll needs at least 2 options', 'error'); }
        function createPoll() { const q = document.getElementById('poll-question').value.trim(), o = Array.from(document.querySelectorAll('.poll-option-text-input')).map(i => i.value.trim()).filter(v => v); if (!q) { showToast('Please enter a poll question', 'error'); return; } if (o.length < 2) { showToast('Poll needs at least 2 options', 'error'); return; } window.pendingPoll = { question: q, options: o.map(opt => ({ text: opt, votes: 0, votedBy: [] })), totalVotes: 0, endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() }; showToast('Poll created! Write your post and click Post', 'success'); closePollCreator(); }
        function openEventCreator(context) { currentEventContext = context; document.getElementById('event-title').value = ''; document.getElementById('event-date').value = ''; document.getElementById('event-time').value = ''; document.getElementById('event-location').value = ''; document.getElementById('event-description').value = ''; document.getElementById('event-creator-modal').classList.remove('hidden-section'); }

        // Live Stream Functions
        let currentLiveContext = 'post';
        function openLiveCreator(context = 'post') { currentLiveContext = context; document.getElementById('live-modal').classList.remove('hidden-section'); }
        function closeLiveModal() { const modal = document.getElementById('live-modal'); if (modal) modal.classList.add('hidden-section'); document.getElementById('live-now-title').value = ''; document.getElementById('live-now-description').value = ''; document.getElementById('live-schedule-title').value = ''; document.getElementById('live-schedule-description').value = ''; document.getElementById('live-schedule-date').value = ''; document.getElementById('live-schedule-time').value = ''; }
        function switchLiveTab(tab) { const nowSection = document.getElementById('live-now-section'); const scheduleSection = document.getElementById('live-schedule-section'); const nowTab = document.getElementById('live-now-tab'); const scheduleTab = document.getElementById('live-schedule-tab'); if (tab === 'now') { nowSection.classList.remove('hidden'); scheduleSection.classList.add('hidden'); nowTab.className = 'flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg text-sm font-medium transition'; scheduleTab.className = 'flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-lg text-sm font-medium transition'; } else { nowSection.classList.add('hidden'); scheduleSection.classList.remove('hidden'); nowTab.className = 'flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-lg text-sm font-medium transition'; scheduleTab.className = 'flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg text-sm font-medium transition'; } }
        function startLiveNow() { const title = document.getElementById('live-now-title').value.trim(); const description = document.getElementById('live-now-description').value.trim(); if (!title) { showToast('Please enter a live stream title', 'error'); return; } const livePost = { id: Date.now(), userId: 'current', name: state.currentUser.name, avatar: state.currentUser.avatar, content: '🔴 **GOING LIVE NOW!**\n\n' + title + '\n\n' + (description ? description + '\n\n' : '') + 'Join my live stream!', type: 'live', isLive: true, liveStatus: 'active', community: 'general', likes: 0, comments: 0, reposts: 0, isMinistry: false, timestamp: 'Just now', createdAt: Date.now(), likedByMe: false, repostedByMe: false, commentedByMe: false, comments_list: [], showComments: false, visibleComments: 5, liveViewers: 0, liveStartedAt: new Date().toISOString() }; state.posts.unshift(livePost); saveData(); closeLiveModal(); refreshActiveViews(); showToast('🔴 You are now LIVE!', 'success'); setTimeout(() => { const post = state.posts.find(p => p.id === livePost.id); if (post) { post.liveViewers = Math.floor(Math.random() * 50) + 1; saveData(); } }, 3000); }
        function scheduleLiveEvent() { const title = document.getElementById('live-schedule-title').value.trim(); const description = document.getElementById('live-schedule-description').value.trim(); const date = document.getElementById('live-schedule-date').value; const time = document.getElementById('live-schedule-time').value; if (!title || !date || !time) { showToast('Please fill in all fields', 'error'); return; } const scheduledLive = { id: Date.now(), userId: 'current', name: state.currentUser.name, avatar: state.currentUser.avatar, content: '📅 **SCHEDULED LIVE STREAM**\n\n' + title + '\n\n' + (description ? description + '\n\n' : '') + '🗓️ Date: ' + new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + '\n⏰ Time: ' + time + '\n\nSet a reminder to join!', type: 'live_event', isLive: false, isScheduled: true, scheduledDate: date, scheduledTime: time, community: 'general', likes: 0, comments: 0, reposts: 0, isMinistry: false, timestamp: 'Just now', createdAt: Date.now(), likedByMe: false, repostedByMe: false, commentedByMe: false, comments_list: [], showComments: false, visibleComments: 5 }; state.posts.unshift(scheduledLive); saveData(); closeLiveModal(); refreshActiveViews(); showToast('📅 Live stream scheduled!', 'success'); }
        function closeEventCreator() { document.getElementById('event-creator-modal').classList.add('hidden-section'); }
        function createEventPost() { const title = document.getElementById('event-title').value.trim(), date = document.getElementById('event-date').value, time = document.getElementById('event-time').value, loc = document.getElementById('event-location').value.trim(), desc = document.getElementById('event-description').value.trim(); if (!title || !date) { showToast('Please fill in title and date', 'error'); return; } const e = { id: Date.now(), title, date, time: time || '12:00', location: loc || 'TBA', description: desc, organizer: state.currentUser.id, organizerName: state.currentUser.name, attendees: [], rsvps: { going: 0, interested: 0, notGoing: 0 } }; state.events.push(e); saveData(); if (currentEventContext === 'post') { window.pendingEvent = e; showToast('Event created! Write your post and click Post', 'success'); } else showToast('Event created!', 'success'); closeEventCreator(); }
        function renderPollHTML(poll, postId) { const tv = poll.totalVotes || 0, hv = poll.options.some(o => o.votedBy && o.votedBy.includes(state.currentUser.id)); if (hv) return '<div class="poll-container"><div class="poll-question"><i class="fa-solid fa-square-poll-vertical text-blue-400 mr-2"></i>' + poll.question + '</div>' + poll.options.map((o, i) => { const p = tv > 0 ? Math.round((o.votes / tv) * 100) : 0; return '<div class="poll-option voted"><div class="poll-bar" style="width:' + p + '%"></div><span class="poll-option-text">' + o.text + '</span><span class="poll-votes">' + p + '% (' + o.votes + ')</span></div>'; }).join('') + '<div class="poll-footer"><span>' + tv + ' votes • Ends ' + new Date(poll.endsAt).toLocaleDateString() + '</span><span class="text-dz-primary"><i class="fa-solid fa-check-circle mr-1"></i>Voted</span></div></div>'; return '<div class="poll-container"><div class="poll-question"><i class="fa-solid fa-square-poll-vertical text-blue-400 mr-2"></i>' + poll.question + '</div>' + poll.options.map((o, i) => '<div class="poll-option" onclick="voteOnPoll(' + postId + ',' + i + ')"><span class="poll-option-text">' + o.text + '</span></div>').join('') + '<div class="poll-footer"><span>' + tv + ' votes • Ends ' + new Date(poll.endsAt).toLocaleDateString() + '</span></div></div>'; }
        function voteOnPoll(postId, oi) { const p = state.posts.find(x => x.id === postId); if (!p || !p.poll) return; p.poll.options[oi].votes++; if (!p.poll.options[oi].votedBy) p.poll.options[oi].votedBy = []; p.poll.options[oi].votedBy.push(state.currentUser.id); p.poll.totalVotes++; saveData(); renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all'); showToast('Vote recorded!', 'success'); }
        function renderEventHTML(e) { const d = new Date(e.date), m = d.toLocaleString('default', { month: 'short' }), dy = d.getDate(), ia = e.attendees && e.attendees.includes(state.currentUser.id); return '<div class="event-card"><div class="event-header"><div class="event-date-badge"><div class="event-month">' + m + '</div><div class="event-day">' + dy + '</div></div><div class="event-info"><div class="event-title">' + e.title + '</div><div class="event-meta"><span><i class="fa-regular fa-clock"></i> ' + e.time + '</span><span><i class="fa-solid fa-location-dot"></i> ' + e.location + '</span></div></div></div><p class="event-description">' + (e.description || 'No description') + '</p><div class="event-footer"><div class="event-attendees"><span>' + (e.attendees ? e.attendees.length : 0) + ' going</span>' + (e.attendees && e.attendees.length > 0 ? '<div class="event-attendees-avatars">' + e.attendees.slice(0, 3).map(uid => { const u = findUser(uid); return '<img src="' + u.avatar + '" title="' + u.name + '">'; }).join('') + '</div>' : '') + '</div><button class="event-rsvp-btn ' + (ia ? 'going' : '') + '" onclick="rsvpToEvent(' + e.id + ')">' + (ia ? '✓ Going' : 'RSVP') + '</button></div></div>'; }
        function rsvpToEvent(eid) { const e = state.events.find(x => x.id === eid); if (!e) return; if (!e.attendees) e.attendees = []; const idx = e.attendees.indexOf(state.currentUser.id); if (idx === -1) { e.attendees.push(state.currentUser.id); e.rsvps.going++; showToast('You\'re going to "' + e.title + '"!', 'success'); checkAchievements(state.currentUser); } else { e.attendees.splice(idx, 1); e.rsvps.going--; showToast('RSVP cancelled', 'info'); } saveData(); renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all'); }

        // --- RENDERING HELPERS ---
        function createCarouselHTML(mediaItems, uniqueId) {
            if (!mediaItems || mediaItems.length === 0) return '';
            if (mediaItems.length === 1) {
                const m = mediaItems[0];
                if (m.type === 'image') return `<img src="${m.src}" loading="lazy" class="mt-3 rounded-xl border border-slate-700 w-full max-h-[500px] object-cover cursor-pointer" onclick="event.stopPropagation(); openMediaLightbox('${m.src}', 'image')">`;
                if (m.type === 'video') return `<div class="relative mt-3 group"><video src="${m.src}" class="rounded-xl border border-slate-700 w-full" controls onclick="event.stopPropagation();"></video><button class="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition" onclick="event.stopPropagation(); openMediaLightbox('${m.src}', 'video')"><i class="fa-solid fa-expand"></i></button></div>`;
                if (m.type === 'audio') return `<div class="mt-3 audio-player" onclick="event.stopPropagation();"><i class="fa-solid fa-play text-dz-primary"></i> <span class="text-xs text-white">Voice Note</span> <audio src="${m.src}" controls class="w-32 h-6 ml-2"></audio></div>`;
                if (m.type === 'file') {
                    let fileIcon = 'fa-file';
                    if (m.name.endsWith('.pdf')) fileIcon = 'fa-file-pdf text-red-400';
                    else if (m.name.endsWith('.rar') || m.name.endsWith('.zip')) fileIcon = 'fa-file-zipper text-yellow-500';
                    else if (m.name.endsWith('.doc') || m.name.endsWith('.docx')) fileIcon = 'fa-file-word text-blue-500';
                    
                    return `
                        <div class="mt-3 bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center justify-between group/file hover:bg-slate-800 transition" onclick="event.stopPropagation();">
                            <div class="flex items-center gap-3 overflow-hidden">
                                <div class="w-12 h-12 rounded-lg bg-slate-900 flex items-center justify-center shrink-0">
                                    <i class="fa-solid ${fileIcon} text-2xl"></i>
                                </div>
                                <div class="overflow-hidden">
                                    <p class="text-sm font-bold text-white truncate">${m.name}</p>
                                    <p class="text-xs text-slate-500">${m.size}</p>
                                </div>
                            </div>
                            <a href="${m.src}" download="${m.name}" class="w-10 h-10 rounded-full bg-dz-primary/10 text-dz-primary flex items-center justify-center hover:bg-dz-primary hover:text-white transition shadow-sm">
                                <i class="fa-solid fa-download"></i>
                            </a>
                        </div>
                    `;
                }
            }
            const slidesHtml = mediaItems.map((m, idx) => {
                let content = '';
                if (m.type === 'image') content = `<img src="${m.src}" loading="lazy" class="w-full h-full object-cover cursor-pointer" onclick="event.stopPropagation(); openMediaLightbox('${m.src}', 'image')">`;
                else if (m.type === 'video') content = `<div class="relative w-full h-full"><video src="${m.src}" class="w-full h-full object-cover" controls onclick="event.stopPropagation();"></video><button class="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition" onclick="event.stopPropagation(); openMediaLightbox('${m.src}', 'video')"><i class="fa-solid fa-expand"></i></button></div>`;
                else if (m.type === 'file') {
                    let fileIcon = 'fa-file';
                    if (m.name.endsWith('.pdf')) fileIcon = 'fa-file-pdf text-red-400';
                    else if (m.name.endsWith('.rar') || m.name.endsWith('.zip')) fileIcon = 'fa-file-zipper text-yellow-500';
                    
                    content = `
                        <div class="flex flex-col items-center gap-4 text-center p-6">
                            <div class="w-20 h-20 rounded-2xl bg-slate-900 flex items-center justify-center shadow-2xl">
                                <i class="fa-solid ${fileIcon} text-4xl"></i>
                            </div>
                            <div>
                                <p class="text-lg font-bold text-white mb-1 line-clamp-1 px-4">${m.name}</p>
                                <p class="text-sm text-slate-500">${m.size}</p>
                            </div>
                            <a href="${m.src}" download="${m.name}" class="bg-dz-primary hover:bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold transition flex items-center gap-2">
                                <i class="fa-solid fa-download"></i> Download File
                            </a>
                        </div>
                    `;
                }
                else content = `<div class="w-full h-full flex items-center justify-center bg-slate-800"><audio src="${m.src}" controls></audio></div>`;
                return `<div class="snap-center shrink-0 w-full h-full flex items-center justify-center bg-black">${content}</div>`;
            }).join('');
            return `<div class="relative group mt-3 w-full h-[300px] md:h-[400px] rounded-xl overflow-hidden border border-slate-700" onclick="event.stopPropagation();"><div id="carousel-${uniqueId}" class="flex w-full h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide scroll-smooth">${slidesHtml}</div><button onclick="event.stopPropagation(); document.getElementById('carousel-${uniqueId}').scrollBy({left: -300, behavior:'smooth'})" class="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition"><i class="fa-solid fa-chevron-left"></i></button><button onclick="event.stopPropagation(); document.getElementById('carousel-${uniqueId}').scrollBy({left: 300, behavior:'smooth'})" class="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition"><i class="fa-solid fa-chevron-right"></i></button><div class="absolute bottom-2 right-2 bg-black/60 px-2 py-1 rounded text-[10px] text-white">${mediaItems.length} items</div></div>`;
        }

        // --- COMMENT HELPERS ---
        function openCommentModal(postId) {
            const post = state.posts.find(p => p.id === postId);
            if (!post) return;
            
            // Check membership before allowing comment
            if (!checkCommunityMembership(post)) return;

            state.currentCommentPostId = postId;
            state.currentCommentParentId = null; // Reset parent ID
            document.getElementById('comment-modal-title').innerHTML = '<i class="fa-regular fa-comment text-blue-400"></i> Reply to Post';
            document.getElementById('comment-user-avatar').src = state.currentUser.avatar;
            document.getElementById('comment-content-input').value = '';
            document.getElementById('comment-preview-container').innerHTML = `<div class="flex gap-2 mb-1"><span class="text-xs text-slate-400">Replying to <span class="text-dz-primary">@${post.name}</span></span></div><p class="text-slate-300 text-xs line-clamp-2">${post.content}</p>`;
            modals.comment.classList.remove('hidden-section');
        }

        function openReplyModal(postId, commentId) {
            const post = state.posts.find(p => p.id === postId);
            const comment = post.comments_list.find(c => c.id === commentId);
            if (!post || !comment) return;

            // Check membership before allowing reply
            if (!checkCommunityMembership(post)) return;

            state.currentCommentPostId = postId;
            state.currentCommentParentId = commentId;
            
            document.getElementById('comment-modal-title').innerHTML = '<i class="fa-solid fa-reply text-blue-400"></i> Reply to Comment';
            document.getElementById('comment-user-avatar').src = state.currentUser.avatar;
            document.getElementById('comment-content-input').value = '';
            document.getElementById('comment-preview-container').innerHTML = `<div class="flex gap-2 mb-1"><span class="text-xs text-slate-400">Replying to <span class="text-dz-primary">@${comment.name}</span></span></div><p class="text-slate-300 text-xs line-clamp-2">${comment.text}</p>`;
            modals.comment.classList.remove('hidden-section');
        }

        function closeCommentModal() {
            modals.comment.classList.add('hidden-section');
            state.currentCommentPostId = null;
            state.currentCommentParentId = null;
        }
        
        function toggleCommentLike(postId, commentId) {
            const post = state.posts.find(p => p.id === postId);
            if(!post) return;

            // Check membership before allowing like on comment
            if (!checkCommunityMembership(post)) return;

            // Helper to toggle like on a comment object
            const toggle = (c) => {
                c.likedByMe = !c.likedByMe;
                c.likes += c.likedByMe ? 1 : -1;
            };

            // Check top level
            let comment = post.comments_list.find(c => c.id === commentId);
            if (comment) {
                toggle(comment);
            } else {
                // Check nested replies
                post.comments_list.forEach(c => {
                    const reply = c.replies.find(r => r.id === commentId);
                    if(reply) toggle(reply);
                });
            }
            
            saveData();
            refreshActiveViews();
            
            // Update profile analytics if viewing own profile
            if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                updateProfileAnalytics(state.selectedProfileId);
            }
        }

        function loadMoreComments(id) { const p=state.posts.find(x=>x.id===id); if(p){p.visibleComments=(p.visibleComments||5)+5; saveData(); refreshActiveViews();}}

        // Reaction types configuration with creative custom SVG icons
        const REACTION_TYPES = {
            like: {
                label: 'Like',
                color: 'text-blue-400',
                icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/></svg>`
            },
            love: {
                label: 'Love',
                color: 'text-rose-500',
                icon: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
            },
            fire: {
                label: 'Fire',
                color: 'text-orange-500',
                icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
            },
            haha: {
                label: 'Haha',
                color: 'text-amber-400',
                icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><circle cx="12" cy="12" r="10"/><path d="M8 13c0 2 2 4 4 4s4-2 4-4"/><circle cx="9" cy="9" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.5" fill="currentColor" stroke="none"/><path d="M7 10l-2 1M17 10l2 1" stroke-width="2"/></svg>`
            },
            wow: {
                label: 'Wow',
                color: 'text-violet-400',
                icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><circle cx="12" cy="12" r="10"/><path d="M12 6v2M12 16v2M6 12H4M20 12h-2"/><path d="M7.5 7.5l1.5 1.5M15 15l1.5 1.5M7.5 16.5L9 15M15 9l1.5-1.5"/><circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.2"/></svg>`
            },
            sad: {
                label: 'Sad',
                color: 'text-sky-400',
                icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><circle cx="12" cy="12" r="10"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/><path d="M8 15c1-1 2.5-1.5 4-1.5s3 .5 4 1.5" opacity="0.5"/><path d="M10 19l4 0" stroke-width="2"/></svg>`
            },
            angry: {
                label: 'Angry',
                color: 'text-orange-600',
                icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-6 h-6"><circle cx="12" cy="12" r="10"/><path d="M8 8l3 1M16 8l-3 1"/><circle cx="9" cy="11" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="11" r="1.5" fill="currentColor" stroke="none"/><path d="M9 16c1-.5 2-.8 3-.8s2 .3 3 .8" stroke-width="2"/><path d="M7 14l-2 2M17 14l2 2" stroke-width="2"/></svg>`
            }
        };

        function renderPostHTML(post, isFullView = false, highlightConfig = null) {
            const blurClass = post.isBlurry ? 'blurry-post' : '';
            const scheduledOverlay = post.isBlurry ? `
                <div class="scheduled-overlay">
                    <div class="scheduled-badge">
                        <i class="fa-solid fa-clock"></i> Scheduled
                    </div>
                    <p class="text-sm font-bold text-white mb-1">Unlocking Soon</p>
                    <p class="text-[10px] text-slate-400">${new Date(post.scheduledFor).toLocaleString()}</p>
                </div>
            ` : '';

            // Get user's reaction for this post
            const userReaction = post.reactions && state.currentUser ? post.reactions[state.currentUser.id] : null;
            const likeColor = userReaction ? REACTION_TYPES[userReaction].color : 'text-slate-400 hover:text-dz-accent';
            const likeIcon = userReaction ? REACTION_TYPES[userReaction].icon : '<i class="fa-regular fa-heart"></i>';
            const likeLabel = userReaction ? REACTION_TYPES[userReaction].label : 'Like';
            const repostColor = post.repostedByMe ? 'text-emerald-400' : 'text-slate-400 hover:text-emerald-400';
            const commentColor = (post.showComments || post.commentedByMe) ? 'text-blue-400' : 'text-slate-400 hover:text-blue-400';
            const quoteColor = post.quotedByMe ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400';
            const saveColor = post.savedByMe ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400';
            const saveIcon = post.savedByMe ? 'fa-solid fa-bookmark' : 'fa-regular fa-bookmark';

            // Check if post can be edited (within 30 minutes of posting)
            const canEdit = (post.userId === state.currentUser.id || post.userId === 'current');
            let editTimeRemaining = '';
            if (canEdit && post.createdAt) {
                const now = Date.now();
                const timeDiff = now - post.createdAt;
                const editWindow = 30 * 60 * 1000; // 30 minutes
                if (timeDiff < editWindow) {
                    const remaining = Math.round((editWindow - timeDiff) / 60000);
                    editTimeRemaining = `<span class="edit-time-remaining">(${remaining}m left)</span>`;
                }
            }

            let menuHtml = '';
            if (canEdit || !canEdit) {
                // Show menu for all posts (with different options)
                const editBtn = canEdit ? `<button onclick="editPost(${post.id})"><i class="fa-solid fa-pen"></i> Edit${editTimeRemaining}</button>` : '';
                const deleteBtn = canEdit ? `<button class="delete" onclick="deletePost(${post.id})"><i class="fa-solid fa-trash"></i> Delete</button>` : '';
                const saveBtn = `<button class="save" onclick="savePost(${post.id})"><i class="${post.savedByMe ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> ${post.savedByMe ? 'Saved' : 'Save'}</button>`;
                const shareBtn = `<button class="share" onclick="sharePost(${post.id})"><i class="fa-solid fa-share-nodes"></i> Share</button>`;
                const reportBtn = `<button class="report" onclick="openReportModal(${post.id})"><i class="fa-solid fa-flag"></i> Report</button>`;
                
                menuHtml = `<div class="absolute top-4 right-4 z-20"><button class="text-slate-400 hover:text-white p-1" onclick="togglePostMenu(this, ${post.id})"><i class="fa-solid fa-ellipsis"></i></button><div class="post-menu">${editBtn}${deleteBtn}${saveBtn}${shareBtn}${reportBtn}</div></div>`;
            }

            let commentsHtml = '';
            // Safe guard to prevent undefined error if post.comments_list is undefined
            let commentsList = post.comments_list || [];
            
            // Filter out comments from blocked users
            const blocked = (state.currentUser && state.currentUser.blockedUsers) || [];
            if (blocked.length > 0) {
                commentsList = commentsList.filter(c => !blocked.includes(c.userId));
            }
            
            if (post.showComments || isFullView) {
                const visible = isFullView ? commentsList : commentsList.slice(0, post.visibleComments || 5);
                const commentsListHtml = visible.map(c => {
                    // Check for highlighting
                    let highlightClass = 'bg-slate-800/50 border-slate-700/50';
                    if (highlightConfig && highlightConfig.type === 'comment' && c.name === highlightConfig.user) {
                        highlightClass = 'bg-dz-primary/10 border-dz-primary shadow-[0_0_15px_rgba(16,185,129,0.3)] animate-pulse'; 
                    }
                    
                    const likeClass = c.likedByMe ? 'text-dz-accent' : 'text-slate-500 hover:text-white';
                    
                    // Render replies if any (filter blocked users)
                    let replies = c.replies || [];
                    if (blocked.length > 0) {
                        replies = replies.filter(r => !blocked.includes(r.userId));
                    }
                    
                    const repliesHtml = replies.length > 0 ? replies.map(r => `
                        <div class="flex gap-2 mt-2 ml-4 pl-3 border-l border-slate-700">
                             <img src="${r.avatar}" class="w-6 h-6 rounded-full cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${r.userId}')">
                             <div class="flex-1">
                                 <div class="flex justify-between items-baseline">
                                     <span class="font-bold text-[10px] text-white hover:underline cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${r.userId}')">${r.name}</span>
                                     <span class="text-[9px] text-slate-600">${r.timestamp}</span>
                                 </div>
                                 <p class="text-xs text-slate-300">${r.text}</p>
                                 <div class="flex gap-3 mt-1">
                                    <button class="text-[9px] ${r.likedByMe ? 'text-dz-accent' : 'text-slate-500 hover:text-white'}" onclick="event.stopPropagation(); toggleCommentLike(${post.id}, ${r.id})">Like ${r.likes > 0 ? r.likes : ''}</button>
                                </div>
                             </div>
                        </div>
                    `).join('') : '';

                    return `
                    <div class="flex gap-3 fade-in group">
                        <img src="${c.avatar}" class="w-8 h-8 rounded-full border border-slate-600 cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${c.userId}')">
                        <div class="flex-1">
                            <div class="rounded-2xl px-4 py-2 border transition duration-500 ${highlightClass}">
                                <div class="flex justify-between items-center mb-1">
                                    <span class="font-bold text-xs text-white hover:underline cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${c.userId}')">${c.name}</span>
                                    <span class="text-[10px] text-slate-500">${c.timestamp}</span>
                                </div>
                                <p class="text-sm text-slate-300">${c.text}</p>
                                ${createCarouselHTML(c.media, 'c-'+Math.random().toString(36).substr(2,9))}
                            </div>
                            <!-- Comment Actions -->
                            <div class="flex gap-4 mt-1 ml-2">
                                <button class="text-xs font-medium ${likeClass} transition" onclick="event.stopPropagation(); toggleCommentLike(${post.id}, ${c.id})">Like ${c.likes > 0 ? c.likes : ''}</button>
                                <button class="text-xs font-medium text-slate-500 hover:text-white transition" onclick="event.stopPropagation(); openReplyModal(${post.id}, ${c.id})">Reply</button>
                            </div>
                            <!-- Replies Container -->
                            ${repliesHtml}
                        </div>
                    </div>`;
                }).join('');
                
                const moreBtn = (!isFullView && commentsList.length > (post.visibleComments || 5)) ? `<button onclick="event.stopPropagation(); loadMoreComments(${post.id})" class="w-full py-2 text-xs text-slate-400 hover:bg-slate-800/30 rounded-lg mt-2">View more comments</button>` : '';
                commentsHtml = `<div class="mt-4 pt-4 border-t border-slate-700/50 fade-in"><div class="flex gap-3 mb-4 cursor-pointer" onclick="event.stopPropagation(); openCommentModal(${post.id})"><img src="${state.currentUser.avatar}" class="w-8 h-8 rounded-full border border-slate-600"><div class="flex-1 bg-slate-900/50 border border-slate-700 rounded-full px-4 py-1.5 text-sm text-slate-500 hover:bg-slate-800 transition">Write a reply...</div></div><div class="space-y-4">${commentsListHtml || '<p class="text-center text-xs text-slate-500">No comments yet.</p>'}</div>${moreBtn}</div>`;
            }

            let contentHtml = '', headerBadge = '';
            const postMedia = Array.isArray(post.media) ? post.media : (post.media ? [post.media] : []);

            if (post.type === 'repost') {
                const orig = post.originalPost;
                const origMedia = Array.isArray(orig.media) ? orig.media : (orig.media ? [orig.media] : []);
                headerBadge = `<div class="text-xs text-dz-primary mb-2 flex items-center gap-2 font-medium"><i class="fa-solid fa-retweet"></i> ${post.name} reposted</div>`;
                contentHtml = `<div class="pl-3 border-l-2 border-slate-700"><div class="flex gap-3 mb-2"><img src="${orig.avatar}" class="w-6 h-6 rounded-full border border-slate-600"><span class="font-bold text-white text-sm hover:underline cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${orig.userId}')">${orig.name}</span><span class="text-xs text-slate-500 mt-0.5">• ${orig.timestamp}</span></div><p class="text-slate-300 text-sm leading-relaxed whitespace-pre-line">${orig.content}</p>${createCarouselHTML(origMedia, 'p-'+post.id)}</div>`;
            } else if (post.type === 'quote') {
                const orig = post.originalPost;
                const origMedia = Array.isArray(orig.media) ? orig.media : (orig.media ? [orig.media] : []);
                contentHtml = `<div class="flex gap-3 mb-3"><img src="${post.avatar}" class="w-10 h-10 rounded-full border border-slate-600 cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${post.userId}')"><div><div class="flex items-center gap-2"><span class="font-bold text-white hover:underline cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${post.userId}')">${post.name}</span><span class="text-xs text-slate-500">• ${post.timestamp}</span></div></div></div><p class="text-slate-200 text-sm leading-relaxed mb-3 whitespace-pre-line">${post.content}</p><div class="border border-slate-700 rounded-lg p-3 bg-slate-800/30"><div class="flex gap-2 mb-2"><img src="${orig.avatar}" class="w-5 h-5 rounded-full border border-slate-600"><span class="font-bold text-white text-xs">${orig.name}</span><span class="text-xs text-slate-500 mt-0.5">• ${orig.timestamp}</span></div><p class="text-slate-300 text-xs leading-relaxed line-clamp-3">${orig.content}</p>${createCarouselHTML(origMedia, 'p-q-'+post.id)}</div>`;
            } else {
                const comm = communities.find(c => c.id === post.community) || {name:'',icon:''};
                
                // Get author info for distance and location
                const author = findUser(post.userId);
                let distanceHtml = '';
                let locationName = author ? `${author.location || 'Algiers'}, Algeria` : 'Algeria';

                if (author && state.currentUser && author.id !== state.currentUser.id && author.id !== 'current') {
                    const privacy = author.privacySettings?.distanceVisibility || author.privacySettings?.seeLocation || 'everyone';
                    const isFriend = state.currentUser.friends && state.currentUser.friends.includes(author.id);

                    if (privacy === 'everyone' || (privacy === 'friends' && isFriend)) {
                        const dist = calculateDistance(state.currentUser.lat, state.currentUser.lng, author.lat, author.lng);
                        if (dist !== null) {
                            distanceHtml = `<span class="text-[10px] text-dz-primary font-medium ml-1 inline-flex items-center gap-1 bg-dz-primary/10 px-2 py-0.5 rounded-full"><i class="fa-solid fa-route"></i> ${dist.toFixed(1)} km</span>`;
                        }
                    }
                }
                const locationHtml = `<span class="text-[10px] text-slate-500 italic ml-1">• <i class="fa-solid fa-location-dot mr-0.5"></i> ${locationName}</span>`;

                // Get sub-tag info
                const subTagInfo = comm.subTags ? comm.subTags.find(t => t.id === post.subTag) : null;
                const subTagHtml = subTagInfo ? 
                    `<span class="post-sub-tag ml-2"><i class="${subTagInfo.icon}"></i> ${subTagInfo.name}</span>` : '';

                // Helper to generate join button for standard posts
                const isMember = state.currentUser && state.currentUser.interests.includes(post.community);
                const joinButtonHtml = (!isMember && post.community) ?
                    `<button onclick="event.stopPropagation(); confirmJoinCommunity('${post.community}')" class="ml-2 text-[10px] bg-dz-primary/10 hover:bg-dz-primary text-dz-primary hover:text-white px-2 py-0.5 rounded border border-dz-primary/30 transition flex items-center gap-1 group-join"><i class="fa-solid fa-plus"></i> Join</button>` : '';

                const postTimestamp = post.isScheduled && post.isBlurry ? `Starts at ${new Date(post.scheduledFor).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : post.timestamp;

                contentHtml = `<div class="flex gap-3 mb-3"><img src="${post.avatar}" class="w-10 h-10 rounded-full border border-slate-600 cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${post.userId}')"><div><div class="flex items-center gap-2"><span class="font-bold text-white hover:underline cursor-pointer" onclick="event.stopPropagation(); openMiniProfile('${post.userId}')">${post.name}</span><span class="text-xs text-slate-500">• ${postTimestamp}</span>${locationHtml}${distanceHtml}</div><div class="flex items-center gap-2 mt-0.5 flex-wrap"><span class="text-xs text-slate-400"><i class="fa-solid ${comm.icon} ${comm.color}"></i> ${comm.name}</span>${subTagHtml}${joinButtonHtml}</div></div></div><p class="text-slate-200 text-sm leading-relaxed mb-1 whitespace-pre-line">${post.content}</p>${createCarouselHTML(postMedia, 'p-'+post.id)}`;
            }

            // Add poll HTML if post has a poll
            // Add live stream indicator if post is live
            if (post.isLive && post.liveStatus === 'active') {
                contentHtml += `
                    <div class="live-indicator bg-red-500/20 border border-red-500/50 rounded-lg p-3 mb-3">
                        <div class="flex items-center gap-2 mb-2">
                            <span class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                            <span class="text-red-400 font-bold text-sm">🔴 LIVE NOW</span>
                            <span class="text-slate-400 text-xs ml-auto"><i class="fa-solid fa-eye"></i> ${post.liveViewers || 0} watching</span>
                        </div>
                        <p class="text-slate-300 text-sm">Join this live stream!</p>
                    </div>
                `;
            }
            
            // Add scheduled live indicator
            if (post.isScheduled && !post.isBlurry) {
                const scheduledDate = new Date(post.scheduledDate || post.scheduledFor);
                contentHtml += `
                    <div class="live-indicator bg-slate-700/50 border border-slate-600 rounded-lg p-3 mb-3">
                        <div class="flex items-center gap-2 mb-2">
                            <span class="w-3 h-3 bg-slate-400 rounded-full"></span>
                            <span class="text-slate-300 font-bold text-sm">📅 SCHEDULED LIVE</span>
                        </div>
                        <p class="text-slate-400 text-sm">
                            <i class="fa-regular fa-calendar"></i> ${scheduledDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                            <i class="fa-regular fa-clock ml-2"></i> ${post.scheduledTime}
                        </p>
                    </div>
                `;
            }

            if (post.poll) {
                contentHtml += renderPollHTML(post.poll, post.id);
            }

            // Add event HTML if post has an event
            if (post.event) {
                contentHtml += renderEventHTML(post.event);
            }

            const containerClick = isFullView ? '' : `onclick="openFullPost(${post.id})"`;
            const cursorClass = isFullView ? '' : 'cursor-pointer';

            return `
            <div class="post-card-container">
                ${scheduledOverlay}
                <div class="glass rounded-xl p-5 fade-in hover:border-slate-600 transition mb-4 relative ${cursorClass} ${blurClass}" ${containerClick}>
                    ${menuHtml}${headerBadge}${contentHtml}
                    <div class="flex gap-5 mt-3 pt-3 border-t border-slate-700/50 relative">
                        <div class="relative">
                            <button class="flex items-center gap-2 text-sm ${likeColor} transition group" 
                                onclick="event.stopPropagation();"
                                ontouchstart="event.stopPropagation(); touchStartY = event.touches[0].clientY; handleReactionButtonPress(${post.id}, this)"
                                ontouchend="event.stopPropagation(); handleReactionButtonRelease(${post.id})"
                                ontouchmove="event.stopPropagation(); handleReactionTouchMove(${post.id}, event)"
                                onmousedown="event.stopPropagation(); handleReactionButtonPress(${post.id}, this)"
                                onmouseup="event.stopPropagation(); handleReactionButtonRelease(${post.id})"
                                onmouseleave="event.stopPropagation(); clearTimeout(reactionTimeout); pressHandled = true;">
                                <span class="text-lg group-hover:scale-110 transition-transform">${likeIcon}</span> <span>${post.likes || 0}</span>
                            </button>
                            <!-- Reaction Picker -->
                            <div id="reaction-picker-${post.id}" class="hidden absolute bottom-full left-0 mb-2 bg-slate-800 border border-slate-600 rounded-full shadow-2xl p-1.5 z-50 reaction-picker">
                                <div class="flex gap-1">
                                    ${Object.entries(REACTION_TYPES).map(([key, config]) => `
                                        <button onclick="event.stopPropagation(); addReaction(${post.id}, '${key}'); closeAllReactionPickers();" class="w-10 h-10 flex items-center justify-center hover:bg-slate-700 rounded-full transition transform hover:scale-110 ${config.color}" title="${config.label}">
                                            ${config.icon}
                                        </button>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        <button class="flex items-center gap-2 text-sm ${commentColor} transition" onclick="event.stopPropagation(); toggleComments(${post.id})">
                            <i class="fa-regular fa-comment"></i> <span>${post.comments}</span>
                        </button>
                        <button class="flex items-center gap-2 text-sm ${repostColor} transition" onclick="event.stopPropagation(); repostPost(${post.id})">
                            <i class="fa-solid fa-retweet"></i> <span>${post.reposts}</span>
                        </button>
                        <button class="flex items-center gap-2 text-sm ${quoteColor} transition" onclick="event.stopPropagation(); handleQuoteClick(${post.id})">
                            <i class="fa-solid fa-pen-nib"></i> <span class="hidden sm:inline">Quote</span>
                        </button>
                        <button class="flex items-center gap-2 text-sm ${saveColor} transition" onclick="event.stopPropagation(); savePost(${post.id})">
                            <i class="${saveIcon}"></i>
                        </button>
                    </div>
                    ${commentsHtml}
                </div>
            </div>`;
        }

        // --- ACTIONS ---
        function togglePostMenu(btn, postId) {
            if (event) event.stopPropagation();
            document.querySelectorAll('.post-menu').forEach(el => el.classList.remove('show'));
            const menu = btn.nextElementSibling;
            menu.classList.toggle('show');
            const closeMenu = (e) => { if (!menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) { menu.classList.remove('show'); document.removeEventListener('click', closeMenu); }};
            setTimeout(() => document.addEventListener('click', closeMenu), 0);
        }
        function deletePost(postId) { 
            if (event) event.stopPropagation(); 
            openConfirmModal("Delete this post permanently?", () => { 
                // Find the post to delete
                const postToDelete = state.posts.find(p => p.id === postId);
                
                // If it's the current user's post, update their post count
                if(postToDelete && (postToDelete.userId === state.currentUser.id || postToDelete.userId === 'current')) {
                    if(state.currentUser.postsCount) {
                        state.currentUser.postsCount = Math.max(0, state.currentUser.postsCount - 1);
                    }
                }
                
                state.posts = state.posts.filter(p => p.id !== postId); 
                saveData(); 
                refreshActiveViews(); 
                closeConfirmModal(); 
                showToast('Post deleted.', 'info'); 
                closeFullPost(); 
                
                // Update profile analytics if viewing own profile
                if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                    updateProfileAnalytics(state.selectedProfileId);
                }
            }); 
        }
        function editPost(postId) {
            if (event) event.stopPropagation();
            const post = state.posts.find(p => p.id === postId);
            if(!post) return;
            
            // Check if post can still be edited (within 30 minutes)
            if (post.createdAt) {
                const now = Date.now();
                const timeDiff = now - post.createdAt;
                const editWindow = 30 * 60 * 1000; // 30 minutes
                
                if (timeDiff > editWindow) {
                    showToast('Edit window expired. Posts can only be edited within 30 minutes of posting.', 'error');
                    return;
                }
            }
            
            state.currentEditPostId = postId;
            document.getElementById('edit-post-content').value = post.content;
            modals.editPost.classList.remove('hidden-section');
        }
        
        function closeEditPostModal() { 
            modals.editPost.classList.add('hidden-section'); 
            state.currentEditPostId = null; 
        }
        
        document.getElementById('save-edit-post-btn').onclick = () => { 
            if(!state.currentEditPostId) return; 
            const post = state.posts.find(p => p.id === state.currentEditPostId); 
            if(post) { 
                post.content = document.getElementById('edit-post-content').value; 
                saveData(); 
                refreshActiveViews(); 
                closeEditPostModal(); 
                showToast('Post updated.', 'success'); 
                
                // Update profile analytics if viewing own profile
                if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                    updateProfileAnalytics(state.selectedProfileId);
                }
            } 
        };

        function openFullPost(id) { 
            state.currentFullPostId = id; 
            const p = state.posts.find(x=>x.id===id); 
            if (p) {
                p.showComments = true;
                saveData();
                document.getElementById('full-post-content').innerHTML = renderPostHTML(p, true); 
                modals.fullPost.classList.remove('hidden-section'); 
            }
        }
        // Backward compatibility alias
        if (typeof window !== 'undefined') window.viewFullPost = openFullPost;
        function closeFullPost() { modals.fullPost.classList.add('hidden-section'); state.currentFullPostId = null; refreshActiveViews(); }

        // Reaction picker functions
        let reactionTimeout = null;
        let pressStartTime = 0;
        let pressHandled = false;

        function showReactionPicker(postId, btn, isHover = false) {
            // Don't show on hover anymore, only on long press or swipe
            return;
        }

        function hideReactionPicker(postId) {
            const picker = document.getElementById(`reaction-picker-${postId}`);
            if (picker) {
                picker.classList.add('hidden');
            }
        }

        function handleReactionTouchMove(postId, event) {
            const touchY = event.touches[0].clientY;
            const deltaY = touchStartY - touchY;
            
            // Detect swipe up (positive delta means finger moved up)
            if (deltaY > 50) {
                clearTimeout(reactionTimeout);
                pressHandled = true;
                const btn = event.target.closest('button');
                showReactionPickerPanel(postId, btn);
            }
        }

        

        function handleReactionButtonRelease(postId) {
            clearTimeout(reactionTimeout);
            
            // If not handled by long press, trigger quick like
            if (!pressHandled) {
                pressHandled = true;
                addReaction(postId, 'like');
            }
        }

        function handleReactionButtonSwipe(postId, btn, direction) {
            clearTimeout(reactionTimeout);
            
            // If swipe up, show reaction picker
            if (direction === 'up') {
                pressHandled = true;
                showReactionPickerPanel(postId, btn);
            }
        }

        function handleReactionButtonPress(postId, btn) {
            if (!state.currentUser) {
                showToast('Please log in to react', 'error');
                return;
            }

            pressStartTime = Date.now();
            pressHandled = false;
            
            // Store initial touch/mouse position for swipe detection
            if (event) {
                touchStartY = event.touches ? event.touches[0].clientY : event.clientY;
            }

            // Set timeout for long press (1 second)
            reactionTimeout = setTimeout(() => {
                if (!pressHandled) {
                    pressHandled = true;
                    showReactionPickerPanel(postId, btn);
                }
            }, 1000);
        }

        function showReactionPickerPanel(postId, btn) {
            const picker = document.getElementById(`reaction-picker-${postId}`);
            if (picker) {
                picker.classList.remove('hidden');
            }
        }

        function closeAllReactionPickers() {
            document.querySelectorAll('.reaction-picker').forEach(picker => {
                picker.classList.add('hidden');
            });
        }

        function addReaction(postId, reactionType) {
            if (!state.currentUser) {
                showToast('Please log in to react', 'error');
                return;
            }

            const post = state.posts.find(p => p.id === postId);
            if (!post) return;

            // Check membership before reacting
            if (!checkCommunityMembership(post)) return;

            // Initialize reactions object if not exists
            if (!post.reactions) {
                post.reactions = {};
            }

            const currentReaction = post.reactions[state.currentUser.id];
            
            // If clicking the same reaction, remove it (unreact)
            if (currentReaction === reactionType) {
                delete post.reactions[state.currentUser.id];
                // Recalculate total reactions
                post.likes = Math.max(0, Object.keys(post.reactions).length);
            } else {
                // Add new reaction
                post.reactions[state.currentUser.id] = reactionType;
                post.likes = Object.keys(post.reactions).length;
            }

            // Update post owner's total likes
            updatePostOwnerLikes(post);

            saveData();
            refreshActiveViews();

            // Show notification to post author if reacting to someone else's post
            if (post.userId !== state.currentUser.id && post.userId !== 'current' && currentReaction !== reactionType) {
                const postAuthor = findUser(post.userId);
                if (postAuthor) {
                    const reactionLabel = REACTION_TYPES[reactionType].label;
                    showNotification(`${postAuthor.name} reacted ${reactionLabel} to your post`, 'success', 10000, {
                        isSocial: true,
                        socialType: 'reaction',
                        reactionType: reactionType,
                        user: postAuthor.name,
                        postPreview: post.content.substring(0, 60) + (post.content.length > 60 ? '...' : '')
                    });
                }
            }

            showToast(`${REACTION_TYPES[reactionType].label} reaction added!`, 'success');
        }

        function updatePostOwnerLikes(post) {
            if (post.userId === state.currentUser.id || post.userId === 'current') {
                const userPosts = state.posts.filter(p => p.userId === state.currentUser.id || p.userId === 'current');
                const totalLikes = userPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
                state.currentUser.likes = totalLikes;
            } else {
                const postOwner = state.users.find(u => u.id === post.userId);
                if (postOwner) {
                    const userPosts = state.posts.filter(p => p.userId === post.userId);
                    const totalLikes = userPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
                    postOwner.likes = totalLikes;
                }
            }
        }

        function toggleLike(id) {
            // Default to 'like' reaction for backward compatibility
            addReaction(id, 'like');
        }

        function toggleComments(id) {
            const p = state.posts.find(x => x.id === id); 
            if(p){
                // Allow expanding/viewing comments even if not a member (Read-only access)
                p.showComments = !p.showComments; 
                saveData(); 
                refreshActiveViews();
            }
        }

        function repostPost(id) {
            let p=state.posts.find(x=>x.id===id); if(!p)return;

            // Check membership before reposting
            if (!checkCommunityMembership(p)) return;

            if(p.type==='repost') { if(p.userId===state.currentUser.id) return showToast('Cannot repost own','error'); p=p.originalPost||state.posts.find(x=>x.id===p.originalPost.id); }
            if(p.repostedByMe) { 
                const idx=state.posts.findIndex(x=>x.type==='repost'&&x.originalPost.id===p.id&&x.userId===state.currentUser.id); 
                if(idx>-1) state.posts.splice(idx,1); 
                p.reposts--; 
                p.repostedByMe=false; 
                showToast('Repost removed','info'); 
            }
            else { 
                state.posts.unshift({
                    id:Date.now(), 
                    userId:state.currentUser.id, 
                    name:state.currentUser.name, 
                    avatar:state.currentUser.avatar, 
                    type:'repost', 
                    originalPost:p, 
                    timestamp:'Just now', 
                    community:p.community, 
                    likes:0, 
                    comments:0, 
                    reposts:0, 
                    showComments:false, 
                    comments_list:[]
                }); 
                p.reposts++;
                p.repostedByMe=true;
                showToast('Reposted!','success');
                
                // Show enhanced notification if reposting someone else's post
                if(p.userId !== state.currentUser.id && p.userId !== 'current') {
                    const postAuthor = findUser(p.userId);
                    showNotification(`${postAuthor.name} reposted your post`, 'success', 10000, {
                        isSocial: true,
                        socialType: 'repost',
                        user: postAuthor.name,
                        postPreview: p.content.substring(0, 60) + (p.content.length > 60 ? '...' : '')
                    });
                }
            }
            saveData();
            refreshActiveViews();

            // Update profile analytics if viewing own profile
            if(state.selectedProfileId === state.currentUser.id || state.selectedProfileId === 'current') {
                updateProfileAnalytics(state.selectedProfileId);
            }
        }
        
        function handleQuoteClick(id) { 
            const p=state.posts.find(x=>x.id===id); 
            
            // Check membership before quoting
            if (!checkCommunityMembership(p)) return;

            if(p.quotedByMe) openConfirmModal("Delete quote?",()=>deleteQuote(id)); else openQuoteModal(id); 
        }
        function openQuoteModal(postId) { const originalPost = state.posts.find(p => p.id === postId); if (!originalPost) return; state.currentQuotePostId = postId; document.getElementById('quote-user-avatar').src = state.currentUser.avatar; document.getElementById('quote-content-input').value = ''; document.getElementById('quote-preview-container').innerHTML = `<div class="flex gap-2"><img src="${originalPost.avatar}" class="w-5 h-5 rounded-full border border-slate-600"><span class="font-bold text-slate-300 text-xs">${originalPost.name}</span></div><p class="text-slate-400 text-xs mt-1 line-clamp-2">${originalPost.content}</p>`; modals.quote.classList.remove('hidden-section'); }
        function closeQuoteModal() { modals.quote.classList.add('hidden-section'); state.currentQuotePostId = null; }
        function submitQuote() {
            const content = document.getElementById('quote-content-input').value;
            if (!state.currentQuotePostId) return;
            const originalPost = state.posts.find(p => p.id === state.currentQuotePostId);
            const quote = { id: Date.now(), userId: state.currentUser.id, name: state.currentUser.name, avatar: state.currentUser.avatar, type: 'quote', content: content || "Quoted this post", originalPost: originalPost, timestamp: 'Just now', community: originalPost.community, likes: 0, comments: 0, reposts: 0, likedByMe: false, repostedByMe: false, commentedByMe: false, comments_list: [], showComments: false, visibleComments: 5 };
            state.posts.unshift(quote); 
            originalPost.quotedByMe = true;
            
            saveData(); 
            refreshActiveViews(); 
            closeQuoteModal(); 
            
            // Show enhanced notification if quoting someone else's post
            if(originalPost.userId !== state.currentUser.id && originalPost.userId !== 'current') {
                const postAuthor = findUser(originalPost.userId);
                showNotification(`${postAuthor.name} quoted your post`, 'success', 10000, {
                    isSocial: true,
                    socialType: 'quote',
                    user: postAuthor.name,
                    postPreview: originalPost.content.substring(0, 60) + (originalPost.content.length > 60 ? '...' : '')
                });
            }
            
            showToast('Quote published!', 'success');
        }
        function deleteQuote(id) { 
            const p = state.posts.find(x => x.id === id); 
            const idx = state.posts.findIndex(x => x.type === 'quote' && x.originalPost.id === id && x.userId === state.currentUser.id); 
            if(idx > -1) state.posts.splice(idx, 1); 
            if(p) p.quotedByMe = false; 
            saveData(); 
            refreshActiveViews(); 
            closeConfirmModal(); 
            
            // Show notification if deleting a quote of someone else's post
            if(p && p.userId !== state.currentUser.id && p.userId !== 'current') {
                const postAuthor = findUser(p.userId);
                showNotification(`Removed quote of ${postAuthor.name}'s post`, 'info', 10000, {
                    isSocial: true,
                    socialType: 'quote',
                    user: postAuthor.name,
                    postPreview: p.content.substring(0, 60) + (p.content.length > 60 ? '...' : '')
                });
            }

            showToast('Quote deleted','info');
        }

        // --- SAVE/BOOKMARK POST ---
        function savePost(postId) {
            if (event) event.stopPropagation();
            const post = state.posts.find(p => p.id === postId);
            if (!post) return;

            // Initialize savedPosts array if it doesn't exist
            if (!state.currentUser.savedPosts) {
                state.currentUser.savedPosts = [];
            }

            const savedIndex = state.currentUser.savedPosts.indexOf(postId);
            
            if (savedIndex > -1) {
                // Already saved, so unsave it
                state.currentUser.savedPosts.splice(savedIndex, 1);
                post.savedByMe = false;
                showToast('Post removed from saved', 'info');
            } else {
                // Save the post
                state.currentUser.savedPosts.push(postId);
                post.savedByMe = true;
                showToast('Post saved to bookmarks!', 'success');
            }

            saveData();
            refreshActiveViews();

            // Update profile analytics if viewing profile
            if (state.selectedProfileId) {
                updateProfileAnalytics(state.selectedProfileId);
            }
        }

        // --- SHARE POST FUNCTIONS ---
        let currentSharePostId = null;

        function sharePost(postId) {
            if (event) event.stopPropagation();
            currentSharePostId = postId;
            modals.share.classList.remove('hidden-section');
        }

        function closeShareModal() {
            modals.share.classList.add('hidden-section');
            currentSharePostId = null;
        }

        function getShareableLink(postId) {
            const post = state.posts.find(p => p.id === postId);
            if (!post) return window.location.href;
            
            // Generate a shareable link (in production, this would be a real URL)
            const baseUrl = window.location.origin + window.location.pathname;
            return `${baseUrl}#post-${postId}`;
        }

        function getShareText(post) {
            const authorName = post.name;
            const content = post.content.substring(0, 100) + (post.content.length > 100 ? '...' : '');
            return `Check out this post by ${authorName} on Douroob:\n\n"${content}"\n\n`;
        }

        function shareToWhatsApp() {
            if (!currentSharePostId) return;
            const post = state.posts.find(p => p.id === currentSharePostId);
            if (!post) return;

            const text = encodeURIComponent(getShareText(post) + getShareableLink(currentSharePostId));
            const url = `https://wa.me/?text=${text}`;
            window.open(url, '_blank');
            closeShareModal();
            showToast('Opening WhatsApp...', 'info');
        }

        function shareToFacebook() {
            if (!currentSharePostId) return;
            const url = encodeURIComponent(getShareableLink(currentSharePostId));
            const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
            window.open(shareUrl, '_blank', 'width=600,height=400');
            closeShareModal();
            showToast('Opening Facebook share...', 'info');
        }

        function shareToTwitter() {
            if (!currentSharePostId) return;
            const post = state.posts.find(p => p.id === currentSharePostId);
            if (!post) return;

            const text = encodeURIComponent(getShareText(post).substring(0, 100));
            const url = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(getShareableLink(currentSharePostId))}`;
            window.open(url, '_blank', 'width=600,height=400');
            closeShareModal();
            showToast('Opening Twitter share...', 'info');
        }

        function copyPostLink() {
            if (!currentSharePostId) return;
            
            const link = getShareableLink(currentSharePostId);
            navigator.clipboard.writeText(link).then(() => {
                showToast('Link copied to clipboard!', 'success');
                closeShareModal();
            }).catch(() => {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = link;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                showToast('Link copied to clipboard!', 'success');
                closeShareModal();
            });
        }

        function shareViaEmail() {
            if (!currentSharePostId) return;
            const post = state.posts.find(p => p.id === currentSharePostId);
            if (!post) return;

            const subject = encodeURIComponent(`Check out this post from ${post.name}`);
            const body = encodeURIComponent(getShareText(post) + '\n\n' + getShareableLink(currentSharePostId));
            window.location.href = `mailto:?subject=${subject}&body=${body}`;
            closeShareModal();
            showToast('Opening email client...', 'info');
        }

        function shareMoreOptions() {
            if (!currentSharePostId) return;
            const post = state.posts.find(p => p.id === currentSharePostId);
            if (!post) return;

            // Use Web Share API if available
            if (navigator.share) {
                navigator.share({
                    title: 'Douroob Post',
                    text: getShareText(post),
                    url: getShareableLink(currentSharePostId)
                }).then(() => {
                    showToast('Shared successfully!', 'success');
                    closeShareModal();
                }).catch(() => {
                    showToast('Share cancelled', 'info');
                });
            } else {
                showToast('Web Share not supported, use other options', 'info');
            }
        }

        // --- REPORT POST/USER FUNCTIONS ---
        let currentReportPostId = null;
        let currentReportReason = null;

        function openReportModal(postId) {
            if (event) event.stopPropagation();
            currentReportPostId = postId;
            currentReportReason = null;
            
            // Reset the modal
            document.querySelectorAll('.report-reason-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            document.getElementById('report-details').value = '';
            document.getElementById('report-details').classList.add('hidden');
            document.getElementById('submit-report-btn').disabled = true;
            
            modals.report.classList.remove('hidden-section');
        }

        function closeReportModal() {
            modals.report.classList.add('hidden-section');
            currentReportPostId = null;
            currentReportReason = null;
        }

        function selectReportReason(element, reason) {
            // Clear previous selection
            document.querySelectorAll('.report-reason-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            
            // Select new reason
            element.classList.add('selected');
            currentReportReason = reason;
            
            // Show details textarea for "other" reason
            const detailsTextarea = document.getElementById('report-details');
            if (reason === 'other') {
                detailsTextarea.classList.remove('hidden');
                detailsTextarea.focus();
            } else {
                detailsTextarea.classList.add('hidden');
            }
            
            // Enable submit button
            document.getElementById('submit-report-btn').disabled = false;
        }

        function submitReport() {
            if (!currentReportPostId || !currentReportReason) {
                showToast('Please select a reason for reporting', 'error');
                return;
            }

            const post = state.posts.find(p => p.id === currentReportPostId);
            if (!post) return;

            const details = document.getElementById('report-details').value;
            
            // Create report object
            const report = {
                id: Date.now(),
                postId: currentReportPostId,
                postAuthor: post.userId,
                postContent: post.content.substring(0, 100),
                reason: currentReportReason,
                details: details,
                reportedBy: state.currentUser.id,
                reporterName: state.currentUser.name,
                timestamp: new Date().toISOString(),
                status: 'pending'
            };

            // Initialize reports array if it doesn't exist
            if (!state.reports) {
                state.reports = [];
            }
            
            state.reports.push(report);
            saveData();
            closeReportModal();

            // Show appropriate message based on reason
            const reasonMessages = {
                spam: 'Spam',
                harassment: 'Harassment',
                violence: 'Violence',
                nsfw: 'Inappropriate Content',
                copyright: 'Copyright Issue',
                other: 'Other'
            };

            showToast(`Report submitted for ${reasonMessages[currentReportReason] || 'review'}. Thank you for helping keep our community safe!`, 'success');
        }

        // --- CONFIRMATION MODAL LOGIC ---
        let onConfirmAction = null;
        function openConfirmModal(title, message, confirmText, action) {
            // Handle both old and new function signatures
            if (typeof message === 'function') {
                // Old signature: openConfirmModal(msg, action)
                action = message;
                confirmText = "Yes, Remove";
                message = title;
                title = "Are you sure?";
            }

            document.getElementById('confirm-title').textContent = title;
            document.getElementById('confirm-msg').innerHTML = message;

            // Update icon based on action type
            const icon = document.getElementById('confirm-modal-icon');
            if (confirmText === 'Join Community' || confirmText === 'Follow') {
                icon.className = 'fa-solid fa-user-check text-2xl text-emerald-400';
            } else if (confirmText === 'Leave Community') {
                icon.className = 'fa-solid fa-right-from-bracket text-2xl text-red-400';
            } else {
                // Default delete/remove action
                icon.className = 'fa-solid fa-triangle-exclamation text-2xl text-red-400';
            }

            // Update confirm button text and styling
            const confirmBtn = document.getElementById('confirm-yes-btn');
            if (confirmText === 'Join Community' || confirmText === 'Follow') {
                confirmBtn.className = 'flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition bg-blue-600 hover:bg-blue-700 text-white';
                confirmBtn.innerHTML = '<i class="fa-solid fa-user-plus mr-2"></i>Follow';
            } else if (confirmText === 'Leave Community') {
                confirmBtn.className = 'flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition bg-red-500 hover:bg-red-600 text-white';
                confirmBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket mr-2"></i>Leave Community';
            } else if (confirmText === 'Log Out') {
                confirmBtn.className = 'flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition bg-red-500 hover:bg-red-600 text-white';
                confirmBtn.innerHTML = '<i class="fa-solid fa-arrow-right-from-bracket mr-2"></i>' + confirmText;
            } else if (typeof confirmText === 'string' && confirmText.includes('Remove')) {
                confirmBtn.className = 'flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition bg-red-500 hover:bg-red-600 text-white';
                confirmBtn.innerHTML = '<i class="fa-solid fa-trash mr-2"></i>' + confirmText;
            } else {
                // Default styling
                confirmBtn.className = 'flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition bg-dz-primary hover:bg-emerald-600 text-white';
                confirmBtn.innerHTML = confirmText || 'Confirm';
            }

            onConfirmAction = action;
            modals.confirm.classList.remove('hidden-section');
        }
        function closeConfirmModal() {
            modals.confirm.classList.add('hidden-section');
            onConfirmAction = null;
        }
        document.getElementById('confirm-yes-btn').onclick = () => { if(onConfirmAction) onConfirmAction(); };

        function saveProfileEdit(e) {
            e.preventDefault();
            applyProfileChanges();
            closeEditModal();
            showToast('Profile saved!', 'success');
        }

        // Store original values for undo functionality
        let originalProfileValues = {};

        function storeOriginalProfileValues() {
            originalProfileValues = {
                name: state.currentUser.name,
                bio: state.currentUser.bio,
                location: state.currentUser.location,
                bannerTheme: state.currentUser.bannerTheme,
                customBanner: state.currentUser.customBanner,
                customColorSettings: state.currentUser.customColorSettings,
                avatar: state.currentUser.avatar
            };
        }

        function applyProfileChanges() {
            const newName = document.getElementById('edit-name').value;
            if(newName) {
                state.currentUser.name = newName;
                state.currentUser.username = document.getElementById('edit-username').value;
                state.currentUser.bio = document.getElementById('edit-job').value;
                state.currentUser.email = document.getElementById('edit-email').value;
                state.currentUser.phone = document.getElementById('edit-phone').value;
                const newLocation = document.getElementById('edit-location').value;
                if (state.currentUser.location !== newLocation) {
                    state.currentUser.location = newLocation;
                    // Update coordinates
                    const cityCoords = {
                        '16 - Algiers': { lat: 36.7538, lng: 3.0588 },
                        '31 - Oran': { lat: 35.6987, lng: -0.6359 },
                        '23 - Annaba': { lat: 36.9, lng: 7.7667 },
                        '19 - Sétif': { lat: 36.1911, lng: 5.4097 },
                        '25 - Constantine': { lat: 36.365, lng: 6.6147 },
                        '06 - Béjaïa': { lat: 36.755, lng: 5.0843 }
                    };
                    const coords = cityCoords[newLocation] || { lat: 36.7538, lng: 3.0588 };
                    state.currentUser.lat = coords.lat;
                    state.currentUser.lng = coords.lng;
                }
                state.currentUser.dob = document.getElementById('edit-dob').value;
                // Save banner theme
                const selectedTheme = document.querySelector('input[name="banner-theme"]:checked').value;
                state.currentUser.bannerTheme = selectedTheme;

                // Save custom banner if uploaded
                if (selectedTheme === 'custom') {
                    const bannerPreview = document.getElementById('banner-preview');
                    if (bannerPreview.querySelector('img')) {
                        state.currentUser.customBanner = bannerPreview.querySelector('img').src;
                    }
                }
                // Save custom color if selected
                else if (selectedTheme === 'color') {
                    const mainColor = document.getElementById('main-color-picker').value;
                    const direction = document.getElementById('gradient-direction').value;
                    const intensity = document.getElementById('color-intensity').value;

                    // Calculate secondary color based on intensity
                    let secondaryColor;
                    switch(intensity) {
                        case 'light':
                            secondaryColor = lightenColor(mainColor, 40);
                            break;
                        case 'dark':
                            secondaryColor = darkenColor(mainColor, 40);
                            break;
                        default:
                            secondaryColor = darkenColor(mainColor, 20);
                    }

                    // Store the custom color settings
                    state.currentUser.customColorSettings = {
                        mainColor: mainColor,
                        secondaryColor: secondaryColor,
                        direction: direction
                    };
                } else {
                    // Clear custom banner/color if switching away from custom options
                    if (originalProfileValues.bannerTheme === 'custom' && selectedTheme !== 'custom') {
                        state.currentUser.customBanner = null;
                    }
                    if (originalProfileValues.bannerTheme === 'color' && selectedTheme !== 'color') {
                        state.currentUser.customColorSettings = null;
                    }
                }

                // Save custom avatar if uploaded
                const avatarPreview = document.getElementById('avatar-preview');
                if (avatarPreview.querySelector('img')) {
                    state.currentUser.avatar = avatarPreview.querySelector('img').src;
                }

                // Save bio
                const bioText = document.getElementById('edit-bio-text').value;
                if (bioText) {
                    state.currentUser.bio = bioText;
                }

                saveData();
                updateNavUI();
                loadFullProfile('current');
                updatePreview(); // Update the live preview
                showToast('Changes applied!', 'success');
            }
        }

        // Function to update the live preview
        function updatePreview() {
            // Update text fields (only the ones that exist in the simplified preview)
            const nameElement = document.getElementById('preview-name');
            const roleElement = document.getElementById('preview-role');

            if (nameElement) {
                nameElement.textContent = document.getElementById('edit-name').value || 'User Name';
            }
            if (roleElement) {
                roleElement.textContent = document.getElementById('edit-job').value || 'Full Stack Developer';
            }

            // Update avatar
            const avatarPreview = document.getElementById('avatar-preview');
            const previewAvatar = document.getElementById('preview-avatar');
            if (previewAvatar) {
                if (avatarPreview && avatarPreview.querySelector('img')) {
                    previewAvatar.src = avatarPreview.querySelector('img').src;
                } else {
                    const currentAvatarPreview = document.getElementById('current-avatar-preview');
                    if (currentAvatarPreview) {
                        previewAvatar.src = currentAvatarPreview.src;
                    }
                }
            }

            // Update banner based on selected theme
            const selectedTheme = document.querySelector('input[name="banner-theme"]:checked');
            const previewBanner = document.getElementById('preview-banner');

            if (selectedTheme && previewBanner) {
                // Reset classes
                previewBanner.className = 'h-48 md:h-64 relative w-full overflow-hidden';

                const themeValue = selectedTheme.value;

                if (themeValue === 'custom') {
                    const bannerPreview = document.getElementById('banner-preview');
                    if (bannerPreview && bannerPreview.querySelector('img')) {
                        previewBanner.style.backgroundImage = `url("${bannerPreview.querySelector('img').src}")`;
                        previewBanner.style.backgroundSize = 'cover';
                        previewBanner.style.backgroundPosition = 'center';
                    } else {
                        previewBanner.className += ' banner-theme-default';
                    }
                } else if (themeValue === 'color') {
                    const mainColor = document.getElementById('main-color-picker');
                    const directionSelect = document.getElementById('gradient-direction');
                    const intensitySelect = document.getElementById('color-intensity');

                    if (mainColor && directionSelect && intensitySelect) {
                        const mainColorVal = mainColor.value;
                        const direction = directionSelect.value;
                        const intensity = intensitySelect.value;

                        let secondaryColor;
                        switch(intensity) {
                            case 'light':
                                secondaryColor = lightenColor(mainColorVal, 40);
                                break;
                            case 'dark':
                                secondaryColor = darkenColor(mainColorVal, 40);
                                break;
                            default:
                                secondaryColor = darkenColor(mainColorVal, 20);
                        }

                        previewBanner.style.background = `linear-gradient(${direction}, ${mainColorVal}, ${secondaryColor})`;
                    }
                } else {
                    // Apply theme-based gradient using CSS classes
                    switch(themeValue) {
                        case 'blue':
                            previewBanner.className += ' banner-theme-blue';
                            break;
                        case 'purple':
                            previewBanner.className += ' banner-theme-purple';
                            break;
                        case 'red':
                            previewBanner.className += ' banner-theme-red';
                            break;
                        case 'orange':
                            previewBanner.className += ' banner-theme-orange';
                            break;
                        case 'teal':
                            previewBanner.className += ' banner-theme-teal';
                            break;
                        case 'indigo':
                            previewBanner.className += ' banner-theme-indigo';
                            break;
                        case 'default':
                        default:
                            previewBanner.className += ' banner-theme-default';
                            break;
                    }
                }

                // Add texture overlay
                if (!previewBanner.querySelector('.texture-overlay')) {
                    const textureOverlay = document.createElement('div');
                    textureOverlay.className = 'texture-overlay absolute inset-0 bg-[url(\'../../assets/DouroobAPP/cubes.png\')] opacity-30';
                    previewBanner.appendChild(textureOverlay);
                }
            }
        }

        // Add event listeners to update preview in real-time
        document.getElementById('edit-name')?.addEventListener('input', updatePreview);
        document.getElementById('edit-job')?.addEventListener('input', updatePreview);
        document.getElementById('edit-location')?.addEventListener('change', updatePreview);
        document.getElementById('edit-bio-text')?.addEventListener('input', updatePreview);

        // Add event listeners for banner theme changes
        document.querySelectorAll('input[name="banner-theme"]').forEach(radio => {
            radio.addEventListener('change', updatePreview);
        });

        // Add event listeners for color picker changes
        document.getElementById('main-color-picker')?.addEventListener('input', updatePreview);
        document.getElementById('gradient-direction')?.addEventListener('change', updatePreview);
        document.getElementById('color-intensity')?.addEventListener('change', updatePreview);

        // Add event listener for avatar preview changes
        const avatarPreviewElement = document.getElementById('avatar-preview');
        if (avatarPreviewElement) {
            // Create a MutationObserver to watch for changes in the avatar preview
            const observer = new MutationObserver(updatePreview);
            observer.observe(avatarPreviewElement, {
                childList: true,
                subtree: true
            });
        }

        function undoProfileChanges() {
            // Restore original values
            state.currentUser.name = originalProfileValues.name;
            state.currentUser.bio = originalProfileValues.bio;
            state.currentUser.location = originalProfileValues.location;
            state.currentUser.bannerTheme = originalProfileValues.bannerTheme;
            state.currentUser.customBanner = originalProfileValues.customBanner;
            state.currentUser.customColorSettings = originalProfileValues.customColorSettings;
            state.currentUser.avatar = originalProfileValues.avatar;

            // Update the form fields to reflect original values
            document.getElementById('edit-name').value = originalProfileValues.name;
            document.getElementById('edit-job').value = originalProfileValues.bio;
            document.getElementById('edit-location').value = originalProfileValues.location;

            // Select the original banner theme
            if (originalProfileValues.bannerTheme) {
                document.getElementById(`banner-${originalProfileValues.bannerTheme}`).checked = true;
                if (originalProfileValues.bannerTheme === 'custom' && originalProfileValues.customBanner) {
                    document.getElementById('custom-banner-upload').classList.remove('hidden');
                    document.getElementById('custom-color-picker').classList.add('hidden');
                    // Restore current banner display
                    document.getElementById('current-banner-display').innerHTML = `<img src="${originalProfileValues.customBanner}" class="w-full h-full object-cover rounded-lg">`;
                    document.getElementById('banner-preview').innerHTML = 'New banner preview will appear here';
                } else if (originalProfileValues.bannerTheme === 'color' && originalProfileValues.customColorSettings) {
                    document.getElementById('custom-color-picker').classList.remove('hidden');
                    document.getElementById('custom-banner-upload').classList.add('hidden');
                    // Restore current banner display
                    document.getElementById('current-banner-display').style.background = `linear-gradient(${originalProfileValues.customColorSettings.direction}, ${originalProfileValues.customColorSettings.mainColor}, ${originalProfileValues.customColorSettings.secondaryColor})`;
                    document.getElementById('current-banner-display').innerHTML = 'Current color banner';
                    // Restore color settings
                    document.getElementById('main-color-picker').value = originalProfileValues.customColorSettings.mainColor;
                    document.getElementById('gradient-direction').value = originalProfileValues.customColorSettings.direction;
                    // Set intensity based on the relationship between main and secondary colors
                    const mainColor = originalProfileValues.customColorSettings.mainColor;
                    const secondaryColor = originalProfileValues.customColorSettings.secondaryColor;
                    if (isDarkerColor(secondaryColor, mainColor)) {
                        document.getElementById('color-intensity').value = 'dark';
                    } else if (isLighterColor(secondaryColor, mainColor)) {
                        document.getElementById('color-intensity').value = 'light';
                    } else {
                        document.getElementById('color-intensity').value = 'normal';
                    }
                    updateColorPreview();
                } else {
                    document.getElementById('custom-banner-upload').classList.add('hidden');
                    document.getElementById('custom-color-picker').classList.add('hidden');
                    // Restore default banner display
                    document.getElementById('current-banner-display').className = 'h-20 rounded-lg bg-gradient-to-r from-dz-primary to-emerald-800 flex items-center justify-center text-white text-sm';
                    document.getElementById('current-banner-display').innerHTML = 'Current default banner';
                }
            } else {
                // Restore default banner display
                document.getElementById('current-banner-display').className = 'h-20 rounded-lg bg-gradient-to-r from-dz-primary to-emerald-800 flex items-center justify-center text-white text-sm';
                document.getElementById('current-banner-display').innerHTML = 'Current default banner';
            }

            // Update avatar preview
            document.getElementById('current-avatar-preview').src = originalProfileValues.avatar;
            document.getElementById('avatar-preview').innerHTML = 'Avatar preview will appear here';

            saveData();
            updateNavUI();
            loadFullProfile('current');
            showToast('Changes reverted!', 'info');
        }
        
        function viewFullProfileFromMini() {
             closeMiniProfile();
             loadFullProfile(state.selectedProfileId);
        }

        function viewNotification(notifId, isRefresh = false) {
            const notif = state.notifications.find(n => n.id === notifId);
            if(!notif) return;

            if(!isRefresh) {
                state.currentNotificationId = notifId;
                notif.read = true;
                saveData();
                renderNotifications();
                updateNavUI();
                modals.notifDetail.classList.remove('hidden-section');
            }

            const titleEl = document.getElementById('notif-detail-title');
            const contentEl = document.getElementById('notif-detail-content');

            // Set Title
            let icon = '';
            if(notif.type === 'like') icon = '<i class="fa-solid fa-heart text-dz-accent"></i>';
            else if(notif.type === 'comment') icon = '<i class="fa-solid fa-comment text-blue-400"></i>';
            else if(notif.type === 'repost') icon = '<i class="fa-solid fa-retweet text-emerald-400"></i>';
            else if(notif.type === 'quote') icon = '<i class="fa-solid fa-pen-nib text-amber-400"></i>';
            else if(notif.type === 'system') icon = '<i class="fa-solid fa-circle-info text-slate-400"></i>';
            titleEl.innerHTML = `${icon} ${notif.user}`;

            // Build Content with Real Interactive Post
            let html = `<p class="mb-4 text-base px-2"><span class="font-bold text-white">${notif.user}</span> ${notif.text}</p>`;

            if (notif.relatedPostId) {
                const post = state.posts.find(p => p.id === notif.relatedPostId);
                if (post) {

                    // Determine highlighting based on notification type
                    let highlightConfig = null;
                    if (notif.type === 'comment') {
                        // Extract text from "commented: \"Great initiative!\""
                        // This is a simple mock extraction. In a real app, use comment IDs.
                        const match = notif.text.match(/"([^"]+)"/);
                        const commentText = match ? match[1] : null;
                        highlightConfig = { type: 'comment', user: notif.user, text: commentText };
                    }

                    // Force full view to show comments for context
                    html += renderPostHTML(post, true, highlightConfig);
                } else {
                    html += `<div class="p-4 bg-slate-800 rounded-xl text-slate-500 italic text-center">Content unavailable or deleted.</div>`;
                }
            } else if (notif.relatedCommunity) {
                // Handle community-related notifications
                const community = communities.find(c => c.id === notif.relatedCommunity);
                if (community) {
                    html += `
                    <div class="p-4 bg-slate-800 rounded-xl border border-slate-700">
                        <div class="flex items-center gap-3 mb-3">
                            <div class="w-12 h-12 rounded-xl bg-slate-700 flex items-center justify-center">
                                <i class="fa-solid ${community.icon} ${community.color} text-xl"></i>
                            </div>
                            <div>
                                <h3 class="font-bold text-white">${community.name}</h3>
                                <p class="text-sm text-slate-400">${community.description}</p>
                            </div>
                        </div>
                        <div class="flex gap-2 mt-4">
                            <button class="flex-1 bg-dz-primary hover:bg-emerald-600 text-white py-2 px-4 rounded-xl font-semibold shadow-lg" onclick="openCommunityProfile('${community.id}')">View Community</button>
                            <button class="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-300 py-2 px-4 rounded-xl font-medium border border-slate-700" onclick="closeNotificationDetail()">Close</button>
                        </div>
                    </div>`;
                }
            } else {
                html += `<div class="p-4 bg-slate-800 rounded-xl text-slate-300">System message content would appear here.</div>`;
            }

            contentEl.innerHTML = html;
        }

        function closeNotificationDetail() {
            modals.notifDetail.classList.add('hidden-section');
            state.currentNotificationId = null;
        }
        
        // --- MOBILE SIDEBAR MANAGEMENT ---
        function closeMobileSidebars() {
            const leftSidebar = document.getElementById('left-sidebar');
            const rightSidebar = document.getElementById('right-sidebar');
            const overlay = document.getElementById('mobile-overlay');
            const notifBackdrop = document.getElementById('notifications-mobile-backdrop');
            const notifPanel = document.getElementById('notifications-panel');
            
            if (leftSidebar) {
                leftSidebar.classList.remove('active');
            }
            if (rightSidebar) {
                rightSidebar.classList.remove('active');
            }
            if (overlay) {
                overlay.classList.remove('active');
            }
            if (notifBackdrop) {
                notifBackdrop.classList.add('hidden-section');
                notifBackdrop.classList.add('hidden');
            }
            if (notifPanel && window.innerWidth < 768) {
                notifPanel.classList.add('hidden-section');
            }
        }
        
        function toggleLeftSidebar() {
            const leftSidebar = document.getElementById('left-sidebar');
            const overlay = document.getElementById('mobile-overlay');
            
            if (leftSidebar) {
                leftSidebar.classList.toggle('active');
            }
            
            if (overlay) {
                overlay.classList.toggle('active');
            }
        }
        
        function toggleRightSidebar() {
            // Open communities explore view on mobile
            toggleCommunitiesDropdown();
        }

        // Toggle Communities Dropdown (Mobile)
        function toggleCommunitiesDropdown(event) {
            if (event) event.stopPropagation();
            const dropdown = document.getElementById('communities-dropdown');
            if (!dropdown) return;
            
            if (dropdown.classList.contains('hidden')) {
                dropdown.classList.remove('hidden');
                renderCommunitiesDropdown();
            } else {
                dropdown.classList.add('hidden');
            }
        }

        function closeCommunitiesDropdown() {
            const dropdown = document.getElementById('communities-dropdown');
            if (dropdown) {
                dropdown.classList.add('hidden');
            }
        }

        function renderCommunitiesDropdown() {
            const container = document.getElementById('communities-dropdown-content');
            if (!container) return;

            if (!state.currentUser || !state.currentUser.interests) {
                container.innerHTML = '<div class="p-4 text-center text-slate-400 text-sm"><i class="fa-solid fa-users text-2xl mb-2 opacity-50"></i><p>Please log in to view communities</p></div>';
                return;
            }

            const myCommunities = state.currentUser.interests.map(id => communities.find(c => c.id === id)).filter(c => c);
            const otherCommunities = communities.filter(c => !state.currentUser.interests.includes(c.id));

            let html = '';

            // My Communities Section
            if (myCommunities.length > 0) {
                html += '<div class="mb-3"><p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-2">Your Communities</p>';
                html += '<div class="space-y-1">';
                myCommunities.forEach(c => {
                    html += `
                        <div onclick="openCommunityProfile('${c.id}'); closeCommunitiesDropdown();" class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition cursor-pointer">
                            <div class="w-9 h-9 rounded-lg ${c.bg || 'bg-gradient-to-br from-slate-700 to-slate-800'} flex items-center justify-center shrink-0">
                                <i class="fa-solid ${c.icon} text-white text-sm"></i>
                            </div>
                            <div class="flex-1 min-w-0">
                                <h4 class="text-sm font-bold text-white break-words leading-snug">${c.name}</h4>
                                <p class="text-xs text-slate-400">${formatNumber(c.members)} members</p>
                            </div>
                            <i class="fa-solid fa-chevron-right text-slate-500 text-xs"></i>
                        </div>
                    `;
                });
                html += '</div></div>';
            }

            // All Communities Section
            html += '<div class="border-t border-slate-700 pt-3"><p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-2">Explore All</p>';
            html += '<div class="space-y-1">';
            otherCommunities.forEach(c => {
                html += `
                    <div onclick="openCommunityProfile('${c.id}'); closeCommunitiesDropdown();" class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition cursor-pointer">
                        <div class="w-9 h-9 rounded-lg ${c.bg || 'bg-gradient-to-br from-slate-700 to-slate-800'} flex items-center justify-center shrink-0">
                            <i class="fa-solid ${c.icon} text-white text-sm"></i>
                        </div>
                        <div class="flex-1 min-w-0">
                            <h4 class="text-sm font-bold text-white break-words leading-snug">${c.name}</h4>
                            <p class="text-xs text-slate-400">${formatNumber(c.members)} members</p>
                        </div>
                        <button onclick="event.stopPropagation(); confirmJoinCommunity('${c.id}'); closeCommunitiesDropdown();" class="bg-dz-primary/20 hover:bg-dz-primary/30 text-dz-primary text-xs font-bold px-3 py-1.5 rounded-lg transition border border-dz-primary/30 shrink-0">
                            Join
                        </button>
                    </div>
                `;
            });
            html += '</div></div>';

            container.innerHTML = html;
        }

        // --- MOBILE BOTTOM NAVIGATION ---
        function updateMobileNavActiveState(page) {
            document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
                btn.classList.remove('active', 'text-dz-primary');
                btn.classList.add('text-slate-400');
                
                if (btn.dataset.page === page) {
                    btn.classList.add('active', 'text-dz-primary');
                    btn.classList.remove('text-slate-400');
                }
            });
        }

        // Update mobile nav avatar when user changes
        function updateMobileNavAvatar() {
            const mobileAvatar = document.getElementById('mobile-nav-avatar');
            const navAvatar = document.getElementById('nav-avatar');
            
            if (mobileAvatar && navAvatar && state.currentUser) {
                mobileAvatar.src = state.currentUser.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(state.currentUser.name || 'User') + '&background=275c6d&color=fff';
            }
        }

        // Update mobile notification badge
        function updateMobileNotifBadge(count) {
            const mobileBadge = document.getElementById('mobile-notif-badge');
            const desktopBadge = document.getElementById('notif-badge');
            
            if (mobileBadge) {
                if (count > 0) {
                    mobileBadge.textContent = count > 9 ? '9+' : count;
                    mobileBadge.classList.remove('hidden');
                } else {
                    mobileBadge.classList.add('hidden');
                }
            }
        }

        // --- SEARCH FUNCTIONALITY ---
        let currentSearchFilter = 'all';
        let recentSearches = JSON.parse(localStorage.getItem('recentSearches') || '[]');
        let searchTimeout = null;

        function performHeaderSearch() {
            const searchTerm = document.getElementById('header-search-input').value.trim();
            const dropdown = document.getElementById('search-results-dropdown');
            const content = document.getElementById('search-results-content');
            
            if (!searchTerm) {
                // Show recent searches instead
                showRecentSearchesInDropdown();
                return;
            }

            // Show dropdown
            dropdown.classList.remove('hidden');

            // Save to recent searches (debounced)
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                saveRecentSearch(searchTerm);
            }, 1000);

            const searchTermLower = searchTerm.toLowerCase();

            // Search through posts, users, and communities
            const filteredUsers = state.users.filter(user =>
                user.name.toLowerCase().includes(searchTermLower) ||
                (user.bio && user.bio.toLowerCase().includes(searchTermLower)) ||
                (user.location && user.location.toLowerCase().includes(searchTermLower))
            );

            const filteredCommunities = communities.filter(community =>
                community.name.toLowerCase().includes(searchTermLower) ||
                community.description.toLowerCase().includes(searchTermLower)
            );

            const filteredPosts = state.posts.filter(post =>
                post.content.toLowerCase().includes(searchTermLower) ||
                post.name.toLowerCase().includes(searchTermLower) ||
                (post.community && post.community.toLowerCase().includes(searchTermLower))
            );

            // Calculate totals
            const totalResults = filteredUsers.length + filteredCommunities.length + filteredPosts.length;

            // Build dropdown content with all features
            let html = '';

            // Header with stats and filters
            html += `
            <div class="mb-4 pb-3 border-b border-slate-700">
                <div class="flex items-center justify-between mb-3">
                    <h3 class="text-sm font-bold text-white">Search Results</h3>
                    <span class="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-full">${totalResults} results</span>
                </div>
                
                <!-- Filter Tabs -->
                <div class="flex gap-2">
                    <button class="search-filter-btn active bg-dz-primary/20 text-dz-primary border border-dz-primary/30 px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="all" onclick="setHeaderSearchFilter('all', '${searchTerm}')">
                        <i class="fa-solid fa-layer-group mr-1"></i>All
                    </button>
                    <button class="search-filter-btn bg-slate-800/50 text-slate-400 border border-slate-700 hover:text-white hover:border-slate-500 px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="people" onclick="setHeaderSearchFilter('people', '${searchTerm}')">
                        <i class="fa-solid fa-users mr-1"></i>People
                    </button>
                    <button class="search-filter-btn bg-slate-800/50 text-slate-400 border border-slate-700 hover:text-white hover:border-slate-500 px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="communities" onclick="setHeaderSearchFilter('communities', '${searchTerm}')">
                        <i class="fa-solid fa-users-rectangle mr-1"></i>Communities
                    </button>
                    <button class="search-filter-btn bg-slate-800/50 text-slate-400 border border-slate-700 hover:text-white hover:border-slate-500 px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="posts" onclick="setHeaderSearchFilter('posts', '${searchTerm}')">
                        <i class="fa-solid fa-newspaper mr-1"></i>Posts
                    </button>
                </div>
            </div>`;

            let currentFilter = 'all';
            
            // Apply filter
            let displayUsers = filteredUsers;
            let displayCommunities = filteredCommunities;
            let displayPosts = filteredPosts;

            // People results
            if (displayUsers.length > 0 && (currentFilter === 'all' || currentFilter === 'people')) {
                const showCount = Math.min(displayUsers.length, 5);
                html += `<div class="mb-4"><div class="flex items-center justify-between mb-2"><h3 class="text-xs font-bold text-dz-primary uppercase tracking-wider"><i class="fa-solid fa-users mr-1"></i> People</h3><span class="text-xs text-slate-500">${displayUsers.length} found</span></div><div class="space-y-2">`;
                displayUsers.slice(0, 5).forEach(user => {
                    html += `
                    <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/50 transition cursor-pointer" onclick="loadFullProfile('${user.id}'); document.getElementById('search-results-dropdown').classList.add('hidden');">
                        <img src="${user.avatar}" class="w-10 h-10 rounded-full border border-slate-600">
                        <div class="flex-1 min-w-0">
                            <h4 class="font-bold text-white text-sm truncate">${highlightText(user.name, searchTerm)}</h4>
                            <p class="text-xs text-slate-400 truncate">${highlightText(user.bio || 'User', searchTerm)}</p>
                            ${user.location ? `<p class="text-[10px] text-slate-500"><i class="fa-solid fa-location-dot mr-1"></i>${highlightText(user.location, searchTerm)}</p>` : ''}
                        </div>
                    </div>`;
                });
                if (displayUsers.length > 5) {
                    html += `<button onclick="setHeaderSearchFilter('people', '${searchTerm}')" class="w-full text-center text-xs text-dz-primary hover:text-emerald-400 font-medium py-2">View all ${displayUsers.length} people →</button>`;
                }
                html += '</div></div>';
            }

            // Communities results
            if (displayCommunities.length > 0 && (currentFilter === 'all' || currentFilter === 'communities')) {
                const showCount = Math.min(displayCommunities.length, 5);
                html += `<div class="mb-4"><div class="flex items-center justify-between mb-2"><h3 class="text-xs font-bold text-dz-primary uppercase tracking-wider"><i class="fa-solid fa-users-rectangle mr-1"></i> Communities</h3><span class="text-xs text-slate-500">${displayCommunities.length} found</span></div><div class="space-y-2">`;
                displayCommunities.slice(0, 5).forEach(community => {
                    html += `
                    <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/50 transition cursor-pointer" onclick="openCommunityProfile('${community.id}'); document.getElementById('search-results-dropdown').classList.add('hidden');">
                        <div class="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                            <i class="fa-solid ${community.icon} ${community.color}"></i>
                        </div>
                        <div class="flex-1 min-w-0">
                            <h4 class="font-bold text-white text-sm truncate">${highlightText(community.name, searchTerm)}</h4>
                            <p class="text-xs text-slate-400 truncate">${highlightText(community.description, searchTerm)}</p>
                            <p class="text-[10px] text-slate-500">${community.members} members</p>
                        </div>
                    </div>`;
                });
                if (displayCommunities.length > 5) {
                    html += `<button onclick="setHeaderSearchFilter('communities', '${searchTerm}')" class="w-full text-center text-xs text-dz-primary hover:text-emerald-400 font-medium py-2">View all ${displayCommunities.length} communities →</button>`;
                }
                html += '</div></div>';
            }

            // Posts results
            if (displayPosts.length > 0 && (currentFilter === 'all' || currentFilter === 'posts')) {
                const showCount = Math.min(displayPosts.length, 5);
                html += `<div class="mb-4"><div class="flex items-center justify-between mb-2"><h3 class="text-xs font-bold text-dz-primary uppercase tracking-wider"><i class="fa-solid fa-newspaper mr-1"></i> Posts</h3><span class="text-xs text-slate-500">${displayPosts.length} found</span></div><div class="space-y-2">`;
                displayPosts.slice(0, 5).forEach(post => {
                    html += `
                    <div class="p-2 rounded-lg hover:bg-slate-800/50 transition cursor-pointer" onclick="openFullPost(${post.id}); document.getElementById('search-results-dropdown').classList.add('hidden');">
                        <p class="text-sm text-slate-300 line-clamp-2">${highlightText(post.content, searchTerm)}</p>
                        <div class="flex items-center gap-2 mt-1 text-xs text-slate-500">
                            <span>${post.name}</span>
                            <span>•</span>
                            <span>${post.timestamp}</span>
                            ${post.type ? `<span class="bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">${post.type}</span>` : ''}
                        </div>
                    </div>`;
                });
                if (displayPosts.length > 5) {
                    html += `<button onclick="setHeaderSearchFilter('posts', '${searchTerm}')" class="w-full text-center text-xs text-dz-primary hover:text-emerald-400 font-medium py-2">View all ${displayPosts.length} posts →</button>`;
                }
                html += '</div></div>';
            }

            // No results
            if (filteredUsers.length === 0 && filteredCommunities.length === 0 && filteredPosts.length === 0) {
                html = `
                <div class="text-center py-8">
                    <div class="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-3">
                        <i class="fa-solid fa-magnifying-glass text-2xl text-slate-600"></i>
                    </div>
                    <p class="text-slate-400 text-sm mb-1">No results found for "<span class="text-white font-semibold">${searchTerm}</span>"</p>
                    <p class="text-slate-500 text-xs mb-3">Try different keywords or filters</p>
                    <button onclick="document.getElementById('search-results-dropdown').classList.add('hidden'); performSearch();" class="bg-dz-primary hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
                        View Full Search Page
                    </button>
                </div>`;
            } else {
                // View all results link
                if (totalResults > 0) {
                    html += `<div class="border-t border-slate-700 pt-3 mt-3 text-center"><button onclick="document.getElementById('search-results-dropdown').classList.add('hidden'); performSearch();" class="text-xs text-dz-primary hover:text-emerald-400 font-medium">View all ${totalResults} results in full page →</button></div>`;
                }
            }

            content.innerHTML = html;
        }

        function showRecentSearchesInDropdown() {
            const dropdown = document.getElementById('search-results-dropdown');
            const content = document.getElementById('search-results-content');
            
            if (recentSearches.length === 0) {
                content.innerHTML = `
                <div class="text-center py-8">
                    <div class="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-3">
                        <i class="fa-solid fa-clock-rotate-left text-2xl text-slate-600"></i>
                    </div>
                    <p class="text-slate-400 text-sm">No recent searches</p>
                    <p class="text-slate-500 text-xs">Start typing to search</p>
                </div>`;
            } else {
                let html = '<div class="mb-3 pb-3 border-b border-slate-700"><h3 class="text-sm font-bold text-white"><i class="fa-solid fa-clock-rotate-left mr-2"></i>Recent Searches</h3></div>';
                html += '<div class="space-y-2">';
                recentSearches.slice(0, 8).forEach(search => {
                    html += `
                    <button onclick="document.getElementById('header-search-input').value='${search}'; performHeaderSearch();" class="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/50 transition text-left">
                        <span class="text-sm text-slate-300">${search}</span>
                        <div class="flex items-center gap-2">
                            <span class="text-xs text-slate-500"><i class="fa-solid fa-arrow-right"></i></span>
                            <button onclick="event.stopPropagation(); removeRecentSearch('${search}');" class="text-slate-500 hover:text-red-400 transition">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </button>`;
                });
                html += '</div>';
                html += `<div class="border-t border-slate-700 mt-3 pt-3 text-center"><button onclick="clearRecentSearches()" class="text-xs text-slate-400 hover:text-red-400 font-medium"><i class="fa-solid fa-trash-can mr-1"></i>Clear all recent searches</button></div>`;
            }
            
            dropdown.classList.remove('hidden');
        }

        

        function setHeaderSearchFilter(filter, searchTerm) {
            // Update button styles
            document.querySelectorAll('#search-results-dropdown .search-filter-btn').forEach(btn => {
                if (btn.dataset.filter === filter) {
                    btn.classList.add('active', 'bg-dz-primary/20', 'text-dz-primary', 'border-dz-primary/30');
                    btn.classList.remove('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
                } else {
                    btn.classList.remove('active', 'bg-dz-primary/20', 'text-dz-primary', 'border-dz-primary/30');
                    btn.classList.add('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
                }
            });

            // Re-run search with filter applied in the display logic
            const content = document.getElementById('search-results-content');
            const searchTermLower = searchTerm.toLowerCase();

            const filteredUsers = state.users.filter(user =>
                user.name.toLowerCase().includes(searchTermLower) ||
                (user.bio && user.bio.toLowerCase().includes(searchTermLower))
            );

            const filteredCommunities = communities.filter(community =>
                community.name.toLowerCase().includes(searchTermLower) ||
                community.description.toLowerCase().includes(searchTermLower)
            );

            const filteredPosts = state.posts.filter(post =>
                post.content.toLowerCase().includes(searchTermLower) ||
                post.name.toLowerCase().includes(searchTermLower)
            );

            let html = `
            <div class="mb-4 pb-3 border-b border-slate-700">
                <div class="flex items-center justify-between mb-3">
                    <h3 class="text-sm font-bold text-white">Search Results</h3>
                    <span class="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-full">${filter === 'all' ? filteredUsers.length + filteredCommunities.length + filteredPosts.length : (filter === 'people' ? filteredUsers.length : filter === 'communities' ? filteredCommunities.length : filteredPosts.length)} results</span>
                </div>
                
                <div class="flex gap-2">
                    <button class="search-filter-btn ${filter === 'all' ? 'active bg-dz-primary/20 text-dz-primary border-dz-primary/30' : 'bg-slate-800/50 text-slate-400 border border-slate-700'} px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="all" onclick="setHeaderSearchFilter('all', '${searchTerm}')">
                        <i class="fa-solid fa-layer-group mr-1"></i>All
                    </button>
                    <button class="search-filter-btn ${filter === 'people' ? 'active bg-dz-primary/20 text-dz-primary border-dz-primary/30' : 'bg-slate-800/50 text-slate-400 border border-slate-700'} px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="people" onclick="setHeaderSearchFilter('people', '${searchTerm}')">
                        <i class="fa-solid fa-users mr-1"></i>People
                    </button>
                    <button class="search-filter-btn ${filter === 'communities' ? 'active bg-dz-primary/20 text-dz-primary border-dz-primary/30' : 'bg-slate-800/50 text-slate-400 border border-slate-700'} px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="communities" onclick="setHeaderSearchFilter('communities', '${searchTerm}')">
                        <i class="fa-solid fa-users-rectangle mr-1"></i>Communities
                    </button>
                    <button class="search-filter-btn ${filter === 'posts' ? 'active bg-dz-primary/20 text-dz-primary border-dz-primary/30' : 'bg-slate-800/50 text-slate-400 border border-slate-700'} px-3 py-1.5 rounded-full text-xs font-medium transition" data-filter="posts" onclick="setHeaderSearchFilter('posts', '${searchTerm}')">
                        <i class="fa-solid fa-newspaper mr-1"></i>Posts
                    </button>
                </div>
            </div>`;

            // Display based on filter
            if (filter === 'all' || filter === 'people') {
                if (filteredUsers.length > 0) {
                    html += `<div class="mb-4"><h3 class="text-xs font-bold text-dz-primary uppercase tracking-wider mb-2"><i class="fa-solid fa-users mr-1"></i> People (${filteredUsers.length})</h3><div class="space-y-2">`;
                    filteredUsers.slice(0, 10).forEach(user => {
                        html += `
                        <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/50 transition cursor-pointer" onclick="loadFullProfile('${user.id}'); document.getElementById('search-results-dropdown').classList.add('hidden');">
                            <img src="${user.avatar}" class="w-10 h-10 rounded-full border border-slate-600">
                            <div class="flex-1 min-w-0">
                                <h4 class="font-bold text-white text-sm truncate">${highlightText(user.name, searchTerm)}</h4>
                                <p class="text-xs text-slate-400 truncate">${highlightText(user.bio || 'User', searchTerm)}</p>
                            </div>
                        </div>`;
                    });
                    html += '</div></div>';
                }
            }

            if (filter === 'all' || filter === 'communities') {
                if (filteredCommunities.length > 0) {
                    html += `<div class="mb-4"><h3 class="text-xs font-bold text-dz-primary uppercase tracking-wider mb-2"><i class="fa-solid fa-users-rectangle mr-1"></i> Communities (${filteredCommunities.length})</h3><div class="space-y-2">`;
                    filteredCommunities.slice(0, 10).forEach(community => {
                        html += `
                        <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/50 transition cursor-pointer" onclick="openCommunityProfile('${community.id}'); document.getElementById('search-results-dropdown').classList.add('hidden');">
                            <div class="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                                <i class="fa-solid ${community.icon} ${community.color}"></i>
                            </div>
                            <div class="flex-1 min-w-0">
                                <h4 class="font-bold text-white text-sm truncate">${highlightText(community.name, searchTerm)}</h4>
                                <p class="text-xs text-slate-400 truncate">${highlightText(community.description, searchTerm)}</p>
                            </div>
                        </div>`;
                    });
                    html += '</div></div>';
                }
            }

            if (filter === 'all' || filter === 'posts') {
                if (filteredPosts.length > 0) {
                    html += `<div class="mb-4"><h3 class="text-xs font-bold text-dz-primary uppercase tracking-wider mb-2"><i class="fa-solid fa-newspaper mr-1"></i> Posts (${filteredPosts.length})</h3><div class="space-y-2">`;
                    filteredPosts.slice(0, 10).forEach(post => {
                        html += `
                        <div class="p-2 rounded-lg hover:bg-slate-800/50 transition cursor-pointer" onclick="openFullPost(${post.id}); document.getElementById('search-results-dropdown').classList.add('hidden');">
                            <p class="text-sm text-slate-300 line-clamp-2">${highlightText(post.content, searchTerm)}</p>
                            <div class="flex items-center gap-2 mt-1 text-xs text-slate-500">
                                <span>${post.name}</span>
                                <span>•</span>
                                <span>${post.timestamp}</span>
                            </div>
                        </div>`;
                    });
                    html += '</div></div>';
                }
            }

            if (filteredUsers.length === 0 && filteredCommunities.length === 0 && filteredPosts.length === 0) {
                html += `<div class="text-center py-8"><p class="text-slate-400 text-sm">No results found</p></div>`;
            }

            html += `<div class="border-t border-slate-700 pt-3 mt-3 text-center"><button onclick="document.getElementById('search-results-dropdown').classList.add('hidden'); performSearch();" class="text-xs text-dz-primary hover:text-emerald-400 font-medium">View all results in full page →</button></div>`;

            content.innerHTML = html;
        }

        function clearHeaderSearch() {
            const searchInput = document.getElementById('header-search-input');
            searchInput.value = '';
            renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
            searchInput.focus();
        }

        function toggleSearchBar() {
            const searchBar = document.getElementById('search-bar');
            const searchInput = document.getElementById('search-input');

            if (searchBar.classList.contains('hidden')) {
                searchBar.classList.remove('hidden');
                searchInput.focus();
                loadRecentSearches();

                // Change search button to close button temporarily
                const searchBtn = document.getElementById('search-btn');
                if (searchBtn) {
                    searchBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
                    searchBtn.setAttribute('onclick', 'toggleSearchBar()');
                }
            } else {
                searchBar.classList.add('hidden');
                searchInput.value = '';

                // Restore search button
                const searchBtn = document.getElementById('search-btn');
                if (searchBtn) {
                    searchBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
                    searchBtn.setAttribute('onclick', 'toggleSearchBar()');
                }

                // Restore original feed
                renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
            }
        }

        function setSearchFilter(filter) {
            currentSearchFilter = filter;
            
            // Update button styles
            document.querySelectorAll('.search-filter-btn').forEach(btn => {
                if (btn.dataset.filter === filter) {
                    btn.classList.add('active', 'bg-dz-primary/20', 'text-dz-primary', 'border-dz-primary/30');
                    btn.classList.remove('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
                } else {
                    btn.classList.remove('active', 'bg-dz-primary/20', 'text-dz-primary', 'border-dz-primary/30');
                    btn.classList.add('bg-slate-800/50', 'text-slate-400', 'border-slate-700');
                }
            });
            
            // Re-run search with new filter
            performSearch();
        }

        function loadRecentSearches() {
            const container = document.getElementById('recent-searches-container');
            const recentSearchesDiv = document.getElementById('recent-searches');
            
            if (recentSearches.length === 0) {
                recentSearchesDiv.classList.add('hidden');
                return;
            }
            
            recentSearchesDiv.classList.remove('hidden');
            container.innerHTML = recentSearches.slice(0, 5).map(search => `
                <button onclick="searchFromRecent('${search}')" class="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                    <span>${search}</span>
                    <i class="fa-solid fa-xmark hover:text-red-400" onclick="event.stopPropagation(); removeRecentSearch('${search}')"></i>
                </button>
            `).join('');
        }

        function searchFromRecent(searchTerm) {
            document.getElementById('search-input').value = searchTerm;
            performSearch();
        }

        function removeRecentSearch(searchTerm) {
            recentSearches = recentSearches.filter(s => s !== searchTerm);
            localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
            loadRecentSearches();
        }

        function clearRecentSearches() {
            recentSearches = [];
            localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
            loadRecentSearches();
            showToast('Recent searches cleared', 'info');
        }

        function saveRecentSearch(searchTerm) {
            if (!searchTerm || searchTerm.trim() === '') return;
            // Remove if already exists, then add to front
            recentSearches = recentSearches.filter(s => s !== searchTerm);
            recentSearches.unshift(searchTerm);
            // Keep only last 10
            recentSearches = recentSearches.slice(0, 10);
            localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
            loadRecentSearches();
        }

        function performSearch() {
            const searchTerm = document.getElementById('search-input').value.trim();
            const searchStats = document.getElementById('search-stats');

            if (!searchTerm) {
                // If search is empty, restore original feed
                renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
                searchStats.classList.add('hidden');
                return;
            }

            // Save to recent searches (debounced - save after user stops typing)
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                saveRecentSearch(searchTerm);
            }, 1000);

            const searchTermLower = searchTerm.toLowerCase();

            // Search through posts, users, and communities
            const filteredPosts = state.posts.filter(post =>
                post.content.toLowerCase().includes(searchTermLower) ||
                post.name.toLowerCase().includes(searchTermLower) ||
                (post.community && post.community.toLowerCase().includes(searchTermLower)) ||
                (post.type && post.type.toLowerCase().includes(searchTermLower)) ||
                (post.originalPost && post.originalPost.content.toLowerCase().includes(searchTermLower))
            );

            const filteredUsers = state.users.filter(user =>
                user.name.toLowerCase().includes(searchTermLower) ||
                (user.bio && user.bio.toLowerCase().includes(searchTermLower)) ||
                (user.location && user.location.toLowerCase().includes(searchTermLower))
            );

            const filteredCommunities = communities.filter(community =>
                community.name.toLowerCase().includes(searchTermLower) ||
                community.description.toLowerCase().includes(searchTermLower)
            );

            // Apply filter
            let results = { posts: filteredPosts, users: filteredUsers, communities: filteredCommunities };
            
            if (currentSearchFilter === 'people') {
                results = { posts: [], users: filteredUsers, communities: [] };
            } else if (currentSearchFilter === 'communities') {
                results = { posts: [], users: [], communities: filteredCommunities };
            } else if (currentSearchFilter === 'posts') {
                results = { posts: filteredPosts, users: [], communities: [] };
            }

            // Update stats
            const totalResults = results.posts.length + results.users.length + results.communities.length;
            searchStats.textContent = `Found ${totalResults} result${totalResults !== 1 ? 's' : ''} (${results.users.length} people, ${results.communities.length} communities, ${results.posts.length} posts)`;
            searchStats.classList.remove('hidden');

            // Display search results
            displaySearchResults(results.posts, results.users, results.communities, searchTerm);
        }

        function displaySearchResults(posts, users, communities, searchTerm) {
            const container = document.getElementById('feed-container');
            if (!container) return;

            let html = '<div class="mb-6"><h2 class="text-xl font-bold text-white mb-4">Search Results</h2>';

            // Display user results
            if (users.length > 0) {
                html += '<div class="mb-6"><h3 class="text-lg font-bold text-dz-primary mb-3"><i class="fa-solid fa-users mr-2"></i>People</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">';
                users.forEach(user => {
                    html += `
                    <div class="glass rounded-xl p-4 flex items-center gap-3 hover:border-slate-600 transition cursor-pointer" onclick="loadFullProfile('${user.id}')">
                        <img src="${user.avatar}" class="w-12 h-12 rounded-full border border-slate-600">
                        <div class="flex-1 min-w-0">
                            <h4 class="font-bold text-white truncate">${highlightText(user.name, searchTerm)}</h4>
                            <p class="text-sm text-dz-muted truncate">${highlightText(user.bio || 'User', searchTerm)}</p>
                            ${user.location ? `<p class="text-xs text-slate-500"><i class="fa-solid fa-location-dot mr-1"></i>${user.location}</p>` : ''}
                        </div>
                    </div>`;
                });
                html += '</div></div>';
            }

            // Display community results
            if (communities.length > 0) {
                html += '<div class="mb-6"><h3 class="text-lg font-bold text-dz-primary mb-3"><i class="fa-solid fa-users-rectangle mr-2"></i>Communities</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">';
                communities.forEach(community => {
                    html += `
                    <div class="glass rounded-xl p-4 flex items-center gap-3 hover:border-slate-600 transition cursor-pointer" onclick="openCommunityProfile('${community.id}')">
                        <div class="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center">
                            <i class="fa-solid ${community.icon} ${community.color}"></i>
                        </div>
                        <div class="flex-1 min-w-0">
                            <h4 class="font-bold text-white">${highlightText(community.name, searchTerm)}</h4>
                            <p class="text-sm text-dz-muted">${highlightText(community.description, searchTerm)}</p>
                            <p class="text-xs text-slate-500">${community.members} members</p>
                        </div>
                    </div>`;
                });
                html += '</div></div>';
            }

            // Display post results
            if (posts.length > 0) {
                html += '<div class="mb-6"><h3 class="text-lg font-bold text-dz-primary mb-3"><i class="fa-solid fa-newspaper mr-2"></i>Posts</h3>';
                posts.forEach(post => {
                    html += renderPostHTML(post, false);
                });
                html += '</div>';
            } else if (users.length === 0 && communities.length === 0) {
                html += `<div class="glass rounded-xl p-8 text-center"><div class="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4"><i class="fa-solid fa-magnifying-glass text-3xl text-slate-600"></i></div><p class="text-slate-400 mb-2">No results found for "<span class="text-white font-semibold">${searchTerm}</span>"</p><p class="text-sm text-slate-500">Try different keywords or filters</p></div>`;
            }

            html += '</div>';
            container.innerHTML = html;
        }

        function highlightText(text, searchTerm) {
            if (!text || !searchTerm) return text || '';
            const regex = new RegExp(`(${searchTerm})`, 'gi');
            return text.replace(regex, '<mark class="bg-dz-primary/30 text-white px-0.5 rounded">$1</mark>');
        }
        
        function refreshActiveViews() {
            // Refresh main feed
            renderFeed(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');

            // Refresh Full Post Modal if open
            if (!modals.fullPost.classList.contains('hidden-section') && state.currentFullPostId) {
                const p = state.posts.find(x=>x.id===state.currentFullPostId);
                if(p) document.getElementById('full-post-content').innerHTML = renderPostHTML(p, true);
            }

            // Refresh Notification Detail if open
            if (!modals.notifDetail.classList.contains('hidden-section') && state.currentNotificationId) {
                viewNotification(state.currentNotificationId, true);
            }

            // Refresh Community view if open
            if (!views.community.classList.contains('hidden-section') && state.currentCommunityId) {
                openCommunityProfile(state.currentCommunityId);
            }

            // Refresh Full Chat if open
            if (!views.fullChat.classList.contains('hidden-section') && state.fullChatActiveId) {
                renderFCMessages(state.fullChatActiveId);
            }

            // Initialize lazy loading for images
            setTimeout(initLazyImages, 100);
        }

        // --- LAZY LOADING & INFINITE SCROLL ---
        const POSTS_PER_PAGE = 5;
        let currentPage = 1;
        let currentFilter = 'all';
        let currentSubTagFilter = null; // Track selected sub-tag
        let isLoading = false;
        let hasMorePosts = true;
        let allPosts = [];

        // Sub-tag filter functions
        function renderSubTagFilters(communityId) {
            const container = document.getElementById('sub-tag-filters');
            const containerWrapper = document.getElementById('sub-tag-filters-container');
            if (!container || !containerWrapper) return;

            const community = communities.find(c => c.id === communityId);
            if (!community || !community.subTags) {
                containerWrapper.classList.add('hidden');
                return;
            }

            containerWrapper.classList.remove('hidden');
            container.innerHTML = community.subTags.map(tag => `
                <button class="sub-tag-pill ${currentSubTagFilter === tag.id ? 'active' : ''}" 
                        onclick="filterBySubTag('${tag.id}', '${communityId}')">
                    <i class="${tag.icon} ${tag.color}"></i>
                    ${tag.name}
                </button>
            `).join('');
        }

        function filterBySubTag(subTagId, communityId) {
            currentSubTagFilter = subTagId;
            // Update active state
            document.querySelectorAll('.sub-tag-pill').forEach(pill => {
                pill.classList.remove('active');
            });
            event.target.closest('.sub-tag-pill').classList.add('active');
            
            // Make sure filter container is visible
            const container = document.getElementById('sub-tag-filters-container');
            if (container) container.classList.remove('hidden');
            
            // Filter posts within the community view (not main feed)
            const feedContainer = document.getElementById('community-feed-container');
            if (!feedContainer) return;
            
            const community = communities.find(c => c.id === communityId);
            if (!community) return;
            
            // Get all posts for this community
            const allCommunityPosts = state.posts.filter(p => p.community === communityId);
            
            // Apply sub-tag filter
            const filteredPosts = currentSubTagFilter 
                ? allCommunityPosts.filter(p => p.subTag === currentSubTagFilter)
                : allCommunityPosts;
            
            // Get pinned posts
            const pinnedPosts = getPinnedPosts(communityId);
            
            if (filteredPosts.length === 0) {
                feedContainer.innerHTML = '<div class="glass flex flex-col items-center justify-center p-12 rounded-2xl border border-slate-700/50 text-center"><i class="fa-solid fa-filter-circle-xmark text-5xl text-slate-600 mb-4"></i><p class="text-slate-400">No posts with this topic yet.</p><button onclick="clearSubTagFilterInCommunity()" class="mt-4 text-dz-primary hover:text-emerald-400 text-sm"><i class="fa-solid fa-xmark"></i> Clear filter</button></div>';
            } else {
                feedContainer.innerHTML = filteredPosts.map(p => {
                    const isPinned = pinnedPosts.some(pp => pp.id === p.id);
                    const postHtml = renderPostHTML(p, false);
                    return isPinned ? postHtml.replace('class="glass rounded-xl', 'class="pinned-post glass border border-dz-primary/30 shadow-[0_0_15px_rgba(16,185,129,0.1)] rounded-xl') : postHtml;
                }).join('');
            }
            
            // Update posts count
            const countEl = document.getElementById('community-posts-count');
            if (countEl) {
                countEl.textContent = filteredPosts.length;
            }
        }

        function clearSubTagFilterInCommunity() {
            currentSubTagFilter = null;
            const activeCommunity = state.currentCommunityId;
            
            // Hide the filter container
            const container = document.getElementById('sub-tag-filters-container');
            if (container) container.classList.add('hidden');
            
            if (!activeCommunity) return;
            
            // Re-render community page without filter
            openCommunityProfile(activeCommunity);
        }

        function clearSubTagFilter() {
            currentSubTagFilter = null;
            document.getElementById('sub-tag-filters-container').classList.add('hidden');
            renderFeed(currentFilter, true);
        }

        function applySubTagFilter(posts) {
            if (!currentSubTagFilter) return posts;
            return posts.filter(post => post.subTag === currentSubTagFilter);
        }

        function renderCommunitySubTags() {
            const communitySelect = document.getElementById('post-community-select');
            const subTagSelect = document.getElementById('post-subtag-select');
            if (!communitySelect || !subTagSelect) return;

            const communityId = communitySelect.value;
            if (!communityId) {
                subTagSelect.disabled = true;
                subTagSelect.innerHTML = '<option value="">Select community first...</option>';
                return;
            }

            const community = communities.find(c => c.id === communityId);
            if (!community || !community.subTags) {
                subTagSelect.disabled = true;
                subTagSelect.innerHTML = '<option value="">No sub-tags available</option>';
                return;
            }

            subTagSelect.disabled = false;
            subTagSelect.innerHTML = '<option value="">Select a topic...</option>' + 
                community.subTags.map(tag => `
                    <option value="${tag.id}">${tag.name}</option>
                `).join('');
        }

        function toggleSubTagFilters() {
            const container = document.getElementById('sub-tag-filters-container');
            if (!container) return;
            
            const isActive = !container.classList.contains('hidden');
            
            if (isActive) {
                // Hide filters
                container.classList.add('hidden');
            } else {
                // Show filters - render them if not already rendered
                const communityId = state.currentCommunityId;
                if (communityId) {
                    renderSubTagFilters(communityId);
                }
            }
        }

        function renderFeed(f, reset = true) {
            const container = document.getElementById('feed-container');
            if(!container) return;

            // Reset pagination on filter change
            if (reset) {
                currentPage = 1;
                currentFilter = f;
                isLoading = false;

                // Get all posts for this filter
                if (f === 'all') {
                    allPosts = state.posts;
                } else if (f === 'showcase') {
                    allPosts = state.posts.filter(x => x.type === 'showcase' || x.type === 'collaboration');
                } else if (f === 'my_posts') {
                    if (state.currentUser) {
                        allPosts = state.posts.filter(x => x.userId === state.currentUser.id || x.userId === 'current');
                    } else {
                        allPosts = [];
                    }
                } else {
                    allPosts = state.posts.filter(x => x.type === f);
                }

                // Filter out posts from blocked users
                if (state.currentUser && state.currentUser.blockedUsers) {
                    allPosts = allPosts.filter(p => !state.currentUser.blockedUsers.includes(p.userId));
                }

                // Apply advanced filters
                allPosts = getFilteredPosts(allPosts, f);
                
                // Apply sub-tag filter
                allPosts = applySubTagFilter(allPosts);
                
                hasMorePosts = allPosts.length > 0;
            }

            if (allPosts.length === 0) {
                container.innerHTML = '<p class="text-center text-slate-500 py-10">No posts match your filters.</p>';
                return;
            }

            // Calculate posts to show
            const startIndex = 0;
            const endIndex = currentPage * POSTS_PER_PAGE;
            const postsToShow = allPosts.slice(startIndex, endIndex);
            hasMorePosts = endIndex < allPosts.length;

            let html = '';
            const staticSuggested = document.getElementById('suggested-people-section');
            if(staticSuggested) staticSuggested.classList.add('hidden-section');

            postsToShow.forEach((post, index) => {
                html += renderPostHTML(post, false);

                // Inject "Suggested Connections" after the 2nd post
                if (index === 1 && f === 'all') {
                    html += getSuggestedPeopleHTML("Suggested Connections", 0, 5);
                }

                // Inject "People You May Know" after the 7th post
                if (index === 6 && f === 'all') {
                    html += getSuggestedPeopleHTML("People You May Know", 5, 5);
                }
            });

            container.innerHTML = html;

            // Initialize lazy loading for images
            setTimeout(initLazyImages, 100);

            // Add load more trigger
            if (hasMorePosts) {
                container.innerHTML += `
                    <div id="load-more-trigger" class="py-8 text-center">
                        <div class="inline-block w-8 h-8 border-4 border-dz-primary border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-slate-400 text-sm mt-2">Loading more posts...</p>
                    </div>
                `;

                // Setup intersection observer
                setTimeout(setupInfiniteScroll, 100);
            } else {
                container.innerHTML += '<div class="py-8 text-center text-slate-500 text-sm"><i class="fa-solid fa-check-circle text-dz-primary mr-2"></i>You\'ve seen all posts!</div>';
            }
        }

        function setupInfiniteScroll() {
            const trigger = document.getElementById('load-more-trigger');
            if (!trigger) return;

            const observer = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && !isLoading && hasMorePosts) {
                    loadMorePosts();
                }
            }, {
                root: null,
                rootMargin: '100px',
                threshold: 0.1
            });

            observer.observe(trigger);
        }

        function loadMorePosts() {
            if (isLoading || !hasMorePosts) return;
            isLoading = true;

            currentPage++;
            const endIndex = currentPage * POSTS_PER_PAGE;
            const newPosts = allPosts.slice((currentPage - 1) * POSTS_PER_PAGE, endIndex);
            hasMorePosts = endIndex < allPosts.length;

            const container = document.getElementById('feed-container');
            const trigger = document.getElementById('load-more-trigger');

            if (trigger) {
                // Replace loading spinner with new posts
                let html = '';
                newPosts.forEach((post, index) => {
                    html += renderPostHTML(post, false);
                });

                trigger.outerHTML = html;

                // Add new load more trigger if there are more posts
                if (hasMorePosts) {
                    const newTrigger = document.createElement('div');
                    newTrigger.id = 'load-more-trigger';
                    newTrigger.className = 'py-8 text-center';
                    newTrigger.innerHTML = `
                        <div class="inline-block w-8 h-8 border-4 border-dz-primary border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-slate-400 text-sm mt-2">Loading more posts...</p>
                    `;
                    container.appendChild(newTrigger);
                    setupInfiniteScroll();
                } else {
                    const endMsg = document.createElement('div');
                    endMsg.className = 'py-8 text-center text-slate-500 text-sm';
                    endMsg.innerHTML = '<i class="fa-solid fa-check-circle text-dz-primary mr-2"></i>You\'ve seen all posts!';
                    container.appendChild(endMsg);
                }
            }

            isLoading = false;
            
            // Initialize lazy loading for newly loaded images
            setTimeout(initLazyImages, 100);
        }

        

        // Update renderPostHTML to use lazy loading for images
        // (Add data-src instead of src for images)

        // --- REGISTRATION FORM FUNCTIONS ---
        let currentStep = 1;
        let selectedInterests = [];
        let selectedSkills = [];
        let usernameAvailable = false;
        let usernameCheckTimeout = null;
        
        function checkUsernameAvailability() {
            const usernameInput = document.getElementById('reg-username');
            const feedbackEl = document.getElementById('username-feedback');
            const feedbackText = document.getElementById('username-feedback-text');
            const checkIcon = document.getElementById('username-check-icon');
            const username = usernameInput.value.trim();
            
            // Clear previous timeout
            if (usernameCheckTimeout) clearTimeout(usernameCheckTimeout);
            
            // Reset states
            feedbackEl.classList.add('hidden');
            checkIcon.querySelector('i').className = 'fa-solid fa-circle-check text-emerald-400 hidden';
            usernameInput.classList.remove('border-emerald-500', 'border-red-500', 'input-success', 'input-error');
            usernameAvailable = false;
            
            // Check if username is empty
            if (!username) {
                return;
            }
            
            // Validate username format (alphanumeric, underscores, 3-20 chars)
            const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
            if (!usernameRegex.test(username)) {
                feedbackEl.classList.remove('hidden');
                feedbackText.textContent = 'Username must be 3-20 characters (letters, numbers, underscores only)';
                feedbackText.className = 'text-red-400 font-medium';
                usernameInput.classList.add('border-red-500', 'input-error');
                checkIcon.querySelector('i').className = 'fa-solid fa-circle-xmark text-red-400';
                checkIcon.querySelector('i').classList.remove('hidden');
                return;
            }
            
            // Show loading state
            feedbackEl.classList.remove('hidden');
            feedbackText.textContent = 'Checking availability...';
            feedbackText.className = 'text-slate-400';
            checkIcon.querySelector('i').className = 'fa-solid fa-circle-notch text-slate-400 username-checking';
            checkIcon.querySelector('i').classList.remove('hidden');
            
            // Debounce the check (wait 500ms after user stops typing)
            usernameCheckTimeout = setTimeout(() => {
                // Check if username already exists in the system
                const usernameExists = state.users.some(u => 
                    u.username && u.username.toLowerCase() === username.toLowerCase()
                );
                
                feedbackEl.classList.remove('hidden');
                
                if (usernameExists) {
                    // Username is taken
                    feedbackText.textContent = 'This username is already taken';
                    feedbackText.className = 'text-red-400 font-medium';
                    checkIcon.querySelector('i').className = 'fa-solid fa-circle-xmark text-red-400';
                    checkIcon.querySelector('i').classList.remove('hidden');
                    usernameInput.classList.add('border-red-500', 'input-error');
                    usernameAvailable = false;
                } else {
                    // Username is available
                    feedbackText.textContent = '✓ Username is available';
                    feedbackText.className = 'text-emerald-400 font-medium';
                    checkIcon.querySelector('i').className = 'fa-solid fa-circle-check text-emerald-400';
                    checkIcon.querySelector('i').classList.remove('hidden');
                    usernameInput.classList.remove('border-red-500', 'input-error');
                    usernameInput.classList.add('border-emerald-500', 'input-success');
                    usernameAvailable = true;
                }
            }, 500);
        }
        
        function switchAuthTab(tab) {
            const stage = document.getElementById('auth-stage-wrapper');
            const innerWrapper = document.querySelector('.auth-form-inner-wrapper');
            const glider = document.getElementById('auth-tab-glider');
            const tabLogin = document.getElementById('tab-btn-login');
            const tabRegister = document.getElementById('tab-btn-register');
            const loginContainer = document.getElementById('login-form-container');
            const registerContainer = document.getElementById('register-form-container');

            if (tab === 'register') {
                if (tabLogin) tabLogin.classList.remove('active');
                if (tabRegister) tabRegister.classList.add('active');
                if (glider) glider.style.transform = 'translateX(100%)';
                if (stage) {
                    stage.classList.remove('max-w-[380px]');
                    stage.classList.add('max-w-[440px]');
                }
                if (innerWrapper) {
                    innerWrapper.classList.remove('max-w-md');
                    innerWrapper.classList.add('max-w-xl');
                }
                if (loginContainer) {
                    loginContainer.classList.add('hidden-section');
                    loginContainer.classList.remove('active-tab-panel');
                }
                if (registerContainer) {
                    registerContainer.classList.remove('hidden-section');
                    registerContainer.classList.add('active-tab-panel');
                }
                if (typeof populateRegistrationInterests === 'function') {
                    populateRegistrationInterests();
                }
            } else {
                if (tabRegister) tabRegister.classList.remove('active');
                if (tabLogin) tabLogin.classList.add('active');
                if (glider) glider.style.transform = 'translateX(0%)';
                if (stage) {
                    stage.classList.remove('max-w-[440px]');
                    stage.classList.add('max-w-[380px]');
                }
                if (innerWrapper) {
                    innerWrapper.classList.remove('max-w-xl');
                    innerWrapper.classList.add('max-w-md');
                }
                if (registerContainer) {
                    registerContainer.classList.add('hidden-section');
                    registerContainer.classList.remove('active-tab-panel');
                }
                if (loginContainer) {
                    loginContainer.classList.remove('hidden-section');
                    loginContainer.classList.add('active-tab-panel');
                }
            }
        }
        window.switchAuthTab = switchAuthTab;

        function showLoginForm() {
            switchAuthTab('login');
        }
        
        function showRegisterForm() {
            switchAuthTab('register');
        }

        function toggleAboutModal() {
            const modal = document.getElementById('about-modal');
            if (modal.classList.contains('hidden-section')) {
                modal.classList.remove('hidden-section');
            } else {
                modal.classList.add('hidden-section');
            }
        }

        function togglePasswordVisibility(inputId, btnEl) {
            const input = document.getElementById(inputId);
            if (!input) return;
            const button = btnEl || (typeof event !== 'undefined' && event && event.currentTarget) || (input.parentElement && input.parentElement.querySelector('button'));
            const icon = button ? button.querySelector('i') : null;
            if (input.type === 'password') {
                input.type = 'text';
                if (icon) {
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                }
            } else {
                input.type = 'password';
                if (icon) {
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
            }
        }
        
        function updateStepIndicator(stepNum, status) {
            const indicators = document.querySelectorAll(`.auth-step-indicator[data-step="${stepNum}"], .step-indicator[data-step="${stepNum}"]`);
            indicators.forEach(el => {
                if (status === 'completed') {
                    el.classList.add('completed');
                    el.classList.remove('active');
                } else if (status === 'active') {
                    el.classList.add('active');
                    el.classList.remove('completed');
                } else if (status === 'inactive') {
                    el.classList.remove('active', 'completed');
                }
            });
        }
        
        function nextStep(step) {
            // Validate Step 1: Account Information
            if (currentStep === 1) {
                const fname = document.getElementById('reg-fname').value.trim();
                const lname = document.getElementById('reg-lname').value.trim();
                const email = document.getElementById('reg-email').value.trim();
                const username = document.getElementById('reg-username').value.trim();
                const password = document.getElementById('reg-password').value;
                
                // Check if all required fields are filled
                if (!fname) {
                    showToast('Please enter your first name', 'error');
                    document.getElementById('reg-fname').focus();
                    return;
                }
                
                if (!lname) {
                    showToast('Please enter your last name', 'error');
                    document.getElementById('reg-lname').focus();
                    return;
                }
                
                if (!username) {
                    showToast('Please choose a username', 'error');
                    document.getElementById('reg-username').focus();
                    return;
                }
                
                // Check if username is available
                if (!usernameAvailable) {
                    showToast('Please choose a different username', 'error');
                    document.getElementById('reg-username').focus();
                    return;
                }
                
                if (!email) {
                    showToast('Please enter your email address', 'error');
                    document.getElementById('reg-email').focus();
                    return;
                }
                
                // Validate email format
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    showToast('Please enter a valid email address', 'error');
                    document.getElementById('reg-email').focus();
                    return;
                }
                
                if (!password) {
                    showToast('Please create a password', 'error');
                    document.getElementById('reg-password').focus();
                    return;
                }
                
                // Validate password strength
                if (password.length < 6) {
                    showToast('Password must be at least 6 characters', 'error');
                    document.getElementById('reg-password').focus();
                    return;
                }
                
                // Check password strength (at least medium)
                let strength = 0;
                if (password.length >= 6) strength++;
                if (password.length >= 8) strength++;
                if (/[A-Z]/.test(password) && /[a-z]/.test(password)) strength++;
                if (/[0-9]/.test(password)) strength++;
                if (/[^A-Za-z0-9]/.test(password)) strength++;
                
                if (strength < 2) {
                    showToast('Please choose a stronger password (use numbers or special characters)', 'warning');
                    return;
                }
            }
            
            // Validate Step 2: Profile Information
            if (currentStep === 2) {
                const job = document.getElementById('reg-job').value.trim();
                const dob = document.getElementById('reg-dob').value;
                const phone = document.getElementById('reg-phone').value.trim();
                const location = document.getElementById('reg-location').value;
                const bio = document.getElementById('reg-bio').value.trim();
                
                // Validate date of birth if provided (must be at least 13 years old)
                if (dob) {
                    const birthDate = new Date(dob);
                    const today = new Date();
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const monthDiff = today.getMonth() - birthDate.getMonth();
                    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                    }
                    
                    if (age < 13) {
                        showToast('You must be at least 13 years old to register', 'error');
                        return;
                    }
                    
                    if (age > 120) {
                        showToast('Please enter a valid date of birth', 'error');
                        return;
                    }
                }
                
                // Validate phone number if provided (Algerian format)
                if (phone) {
                    const phoneRegex = /^(\+213|0)[5-7][0-9]{8}$/;
                    if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
                        showToast('Please enter a valid Algerian phone number', 'warning');
                        // Don't return, just warn
                    }
                }
            }
            
            // Validate Step 3: Interests
            if (currentStep === 3) {
                if (selectedInterests.length < 3) {
                    showToast('Please select at least 3 interests to continue', 'error');
                    // Highlight the interests section
                    document.getElementById('reg-interests-container').classList.add('ring-2', 'ring-red-500', 'rounded-xl');
                    setTimeout(() => {
                        document.getElementById('reg-interests-container').classList.remove('ring-2', 'ring-red-500', 'rounded-xl');
                    }, 2000);
                    return;
                }
                
                if (selectedInterests.length > 8) {
                    showToast('Please select no more than 8 interests', 'warning');
                    return;
                }
            }
            
            // All validations passed, proceed to next step
            // Add exit animation to current step
            const currentStepEl = document.getElementById(`register-step-${currentStep}`);
            if (currentStepEl) currentStepEl.classList.add('exit-left');
            
            setTimeout(() => {
                // Hide current step
                if (currentStepEl) {
                    currentStepEl.classList.add('hidden-section');
                    currentStepEl.classList.remove('exit-left');
                }
                
                // Update progress indicators
                updateStepIndicator(currentStep, 'completed');
                
                // Show next step with entrance animation
                currentStep = step;
                const nextStepEl = document.getElementById(`register-step-${currentStep}`);
                if (nextStepEl) {
                    nextStepEl.classList.remove('hidden-section');
                }
                updateStepIndicator(currentStep, 'active');
                
                // Update progress bar
                const progress = ((currentStep - 1) / 2) * 100;
                document.querySelectorAll('.step-progress').forEach(bar => {
                    bar.style.width = `${progress}%`;
                });
                
                // Scroll to top of form
                const registerFormContainer = document.getElementById('register-form-container');
                if (registerFormContainer) registerFormContainer.scrollTop = 0;
            }, 300);
        }
        
        function previousStep(step) {
            // Add exit animation to current step
            const currentStepEl = document.getElementById(`register-step-${currentStep}`);
            if (currentStepEl) currentStepEl.classList.add('exit-right');
            
            setTimeout(() => {
                // Hide current step
                if (currentStepEl) {
                    currentStepEl.classList.add('hidden-section');
                    currentStepEl.classList.remove('exit-right');
                }
                
                // Update progress indicators
                updateStepIndicator(currentStep, 'inactive');
                
                // Show previous step
                currentStep = step;
                const prevStepEl = document.getElementById(`register-step-${currentStep}`);
                if (prevStepEl) {
                    prevStepEl.classList.remove('hidden-section');
                }
                updateStepIndicator(currentStep, 'active');
                
                // Update progress bar
                const progress = ((currentStep - 1) / 2) * 100;
                document.querySelectorAll('.step-progress').forEach(bar => {
                    bar.style.width = `${progress}%`;
                });
                
                // Scroll to top of form
                const registerFormContainer = document.getElementById('register-form-container');
                if (registerFormContainer) registerFormContainer.scrollTop = 0;
            }, 300);
        }
        
        function populateRegistrationInterests() {
            const container = document.getElementById('reg-interests-container');
            container.innerHTML = communities.map(c => `
                <div class="interest-chip" data-id="${c.id}" onclick="toggleRegistrationInterest('${c.id}', this)">
                    <i class="fa-solid ${c.icon}"></i>
                    <span>${c.name}</span>
                </div>
            `).join('');
        }
        
        function toggleRegistrationInterest(id, element) {
            element.classList.toggle('selected');

            if (selectedInterests.includes(id)) {
                selectedInterests = selectedInterests.filter(i => i !== id);
            } else {
                selectedInterests.push(id);
            }

            // Visual feedback
            if (element.classList.contains('selected')) {
                element.style.transform = 'scale(1.05)';
                setTimeout(() => {
                    element.style.transform = '';
                }, 200);
            }
        }

        // Skills functions for registration
        function addSkillToRegistration() {
            const skillInput = document.getElementById('reg-skill-input');
            const skill = skillInput.value.trim();

            if (!skill) {
                showToast('Please enter a skill', 'error');
                return;
            }

            if (selectedSkills.includes(skill)) {
                showToast('This skill is already added', 'error');
                return;
            }

            selectedSkills.push(skill);
            renderSelectedSkills();
            skillInput.value = '';
            skillInput.focus();
        }

        function removeSkillFromRegistration(skill) {
            selectedSkills = selectedSkills.filter(s => s !== skill);
            renderSelectedSkills();
        }

        function renderSelectedSkills() {
            const container = document.getElementById('reg-selected-skills');
            if (selectedSkills.length === 0) {
                container.innerHTML = '<p class="text-slate-500 text-sm italic">No skills added yet</p>';
            } else {
                container.innerHTML = selectedSkills.map(skill => `
                    <span class="skill-tag cursor-pointer hover:bg-red-500/20 hover:border-red-500/50 hover:text-red-400" onclick="removeSkillFromRegistration('${skill}')">
                        <i class="fa-solid fa-bolt"></i> ${skill}
                        <i class="fa-solid fa-xmark text-[8px] ml-1"></i>
                    </span>
                `).join('');
            }
        }

        // Allow Enter key to add skills
        document.getElementById('reg-skill-input')?.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                addSkillToRegistration();
            }
        });
        
        function previewAvatar(input) {
            if (input.files && input.files[0]) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    document.getElementById('reg-avatar-preview').src = e.target.result;
                    document.getElementById('reg-avatar-preview').classList.remove('hidden-section');
                    document.getElementById('reg-avatar-placeholder').classList.add('hidden-section');
                    
                    // Add success animation
                    document.getElementById('reg-avatar-preview').classList.add('registration-success');
                    setTimeout(() => {
                        document.getElementById('reg-avatar-preview').classList.remove('registration-success');
                    }, 500);
                };
                reader.readAsDataURL(input.files[0]);
            }
        }
        
        // Create confetti celebration effect
        function createConfetti() {
            const colors = ['#275c6d', '#3b82f6', '#8b5cf6', '#f43f5e', '#f97316', '#14b8a6'];
            const confettiCount = 100;
            
            for (let i = 0; i < confettiCount; i++) {
                setTimeout(() => {
                    const confetti = document.createElement('div');
                    confetti.className = 'confetti';
                    confetti.style.left = Math.random() * 100 + 'vw';
                    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                    confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
                    confetti.style.width = (Math.random() * 10 + 5) + 'px';
                    confetti.style.height = (Math.random() * 10 + 5) + 'px';
                    
                    document.body.appendChild(confetti);
                    
                    // Remove confetti after animation
                    setTimeout(() => {
                        confetti.remove();
                    }, 4000);
                }, i * 30);
            }
        }
        
        // Password strength checker
        document.getElementById('reg-password')?.addEventListener('input', function(e) {
            const password = e.target.value;
            const bars = document.querySelectorAll('.password-strength-bar');
            const strengthText = document.getElementById('password-strength-text');
            
            const checks = {
                length: password.length >= 6,
                length8: password.length >= 8,
                mixedCase: /[A-Z]/.test(password) && /[a-z]/.test(password),
                number: /[0-9]/.test(password),
                special: /[^A-Za-z0-9]/.test(password)
            };
            
            // Calculate strength score
            let strength = 0;
            if (checks.length) strength++;
            if (checks.length8) strength++;
            if (checks.mixedCase) strength++;
            if (checks.number) strength++;
            if (checks.special) strength++;
            
            // Update bars
            bars.forEach((bar, index) => {
                bar.className = 'password-strength-bar flex-1 h-2 rounded-full transition-all duration-300';
                if (index < strength) {
                    if (strength <= 2) {
                        bar.classList.add('weak');
                    } else if (strength <= 3) {
                        bar.classList.add('medium');
                    } else {
                        bar.classList.add('strong');
                    }
                }
            });
            
            // Update strength text
            if (password.length === 0) {
                strengthText.textContent = '';
                strengthText.className = 'text-[10px] font-medium text-slate-500 transition-all duration-300';
            } else if (strength <= 2) {
                strengthText.textContent = 'Weak';
                strengthText.className = 'text-[10px] font-medium text-red-400 transition-all duration-300';
            } else if (strength <= 3) {
                strengthText.textContent = 'Medium';
                strengthText.className = 'text-[10px] font-medium text-amber-400 transition-all duration-300';
            } else {
                strengthText.textContent = 'Strong';
                strengthText.className = 'text-[10px] font-medium text-emerald-400 transition-all duration-300';
            }
            
            // Update requirement checklist
            document.getElementById('req-length').classList.toggle('met', checks.length);
            document.getElementById('req-mixed').classList.toggle('met', checks.mixedCase);
            document.getElementById('req-number').classList.toggle('met', checks.number);
            document.getElementById('req-special').classList.toggle('met', checks.special);
        });
        
        // Bio character counter
        document.getElementById('reg-bio')?.addEventListener('input', function(e) {
            const maxLength = 150;
            const currentLength = e.target.value.length;
            e.target.nextElementSibling.textContent = `${currentLength}/${maxLength} characters`;
        });
        
        // --- AUTH ---
        function loginUser(userData, isRestore = false) {
            if (!isRestore) {
                // Check if this is an existing user from state (by id)
                const existingUserIndex = state.users.findIndex(u => u.id === userData.id);
                
                if (existingUserIndex !== -1 && userData.id !== 'current') {
                    // Update existing user data in state
                    state.users[existingUserIndex] = { 
                        ...state.users[existingUserIndex], 
                        ...userData 
                    };
                    state.currentUser = state.users[existingUserIndex];
                } else {
                    // New user or 'current' placeholder
                    if(!state.users.find(u => u.id === 'current')) {
                        state.users.push({ 
                            id: 'current', 
                            type: 'user', 
                            ...userData, 
                            followers: userData.followers || 0, 
                            following: userData.following || 0, 
                            likes: userData.likes || 0, 
                            joined: userData.joined || '2025' 
                        });
                    }
                    state.currentUser = state.users.find(u => u.id === 'current');
                    Object.assign(state.currentUser, userData);
                }
                
                if(!state.currentUser.friends || state.currentUser.friends.length < 2) {
                    state.currentUser.friends = ['founder1', 'founder2', 'u_sarah', 'u_amine'];
                }
                // Initialize join dates map on new login
                if(!state.currentUser.communityJoinDates) {
                    state.currentUser.communityJoinDates = {};
                }
                saveData();
            }
            views.auth.classList.add('hidden-section');
            views.auth.style.setProperty('display', 'none', 'important');
            views.app.classList.remove('hidden-section');
            views.app.style.setProperty('display', 'flex', 'important');
            views.app.classList.add('fade-in');

            // Show mobile bottom navigation & fab-messages when inside app
            const mobileBottomNav = document.getElementById('mobile-bottom-nav');
            if (mobileBottomNav) {
                mobileBottomNav.classList.remove('hidden-section', 'hidden');
            }
            const fabMessages = document.getElementById('fab-messages');
            if (fabMessages) {
                fabMessages.classList.remove('hidden');
            }

            updateNavUI();
            renderSidebars();
            generateMoreUsers(); // Ensure we have users for suggestions
            generatePosts(); // Ensure feed is populated
            renderFeed('all');

            if(!isRestore) {
                // Show welcome toast with user's name
                const firstName = userData.name.split(' ')[0];
                showToast(`👋 Welcome to Douroob, ${firstName}! Let's get you started...`, 'success');

                // Show onboarding tips
                setTimeout(() => {
                    showToast('💡 Tip: Complete your profile to get better recommendations', 'info');
                }, 3000);

                setTimeout(() => {
                    showToast('🎯 Join communities to see posts from your interests', 'info');
                }, 6000);
            }
        }

        // --- SETUP LISTENERS ---
        function setupEventListeners() {
            document.getElementById('btn-view-full-profile').onclick = viewFullProfileFromMini;
            
            // Login form with credential validation
            document.getElementById('login-form').onsubmit = (e) => {
                e.preventDefault();
                const identifier = document.getElementById('login-email').value.trim();
                const password = document.getElementById('login-password').value;
                
                // Validate input
                if (!identifier || !password) {
                    showToast('Please enter both username/email and password', 'error');
                    return;
                }
                
                // Search for user by username or email
                const user = state.users.find(u => 
                    (u.username && u.username.toLowerCase() === identifier.toLowerCase()) ||
                    (u.email && u.email.toLowerCase() === identifier.toLowerCase())
                );
                
                if (!user) {
                    showToast('Invalid credentials. Please check your username/email and try again.', 'error');
                    return;
                }
                
                // Validate password
                if (user.password !== password) {
                    showToast('Invalid password. Please try again.', 'error');
                    return;
                }
                
                // Successful login - load user data
                loginUser({
                    id: user.id,
                    name: user.name,
                    username: user.username,
                    email: user.email,
                    avatar: user.avatar,
                    bio: user.bio,
                    location: user.location,
                    interests: user.interests || [],
                    type: user.type,
                    followers: user.followers,
                    following: user.following,
                    likes: user.likes,
                    joined: user.joined
                }, false);
                
                showToast(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');
            };
            document.getElementById('register-form').onsubmit=(e)=>{
                e.preventDefault();

                // Collect all registration data
                const fname = document.getElementById('reg-fname').value.trim();
                const lname = document.getElementById('reg-lname').value.trim();
                const username = document.getElementById('reg-username').value.trim();
                const email = document.getElementById('reg-email').value.trim();
                const password = document.getElementById('reg-password').value;
                const job = document.getElementById('reg-job').value.trim();
                const dob = document.getElementById('reg-dob').value;
                const phone = document.getElementById('reg-phone').value.trim();
                const location = document.getElementById('reg-location').value;
                const bio = document.getElementById('reg-bio').value.trim();

                // Validate password
                if (!password || password.length < 6) {
                    showToast('Password must be at least 6 characters', 'error');
                    return;
                }

                // Validate minimum interests
                if (selectedInterests.length < 3) {
                    showToast('Please select at least 3 interests', 'error');
                    return;
                }

                // Final username availability check
                if (!usernameAvailable) {
                    showToast('This username is already taken. Please choose another.', 'error');
                    return;
                }

                // Check if username or email already exists
                const existingUser = state.users.find(u => 
                    (u.username && u.username.toLowerCase() === username.toLowerCase()) ||
                    (u.email && u.email.toLowerCase() === email.toLowerCase())
                );
                
                if (existingUser) {
                    showToast('This username or email is already registered. Please login instead.', 'error');
                    return;
                }

                // Get coordinates for location
                const cityCoords = {
                    '16 - Algiers': { lat: 36.7538, lng: 3.0588 },
                    '31 - Oran': { lat: 35.6987, lng: -0.6359 },
                    '23 - Annaba': { lat: 36.9, lng: 7.7667 },
                    '19 - Sétif': { lat: 36.1911, lng: 5.4097 },
                    '25 - Constantine': { lat: 36.365, lng: 6.6147 },
                    '06 - Béjaïa': { lat: 36.755, lng: 5.0843 }
                };
                const coords = cityCoords[location] || { lat: 36.7538, lng: 3.0588 };

                // Create user account with all information including password
                const userData = {
                    name: `${fname} ${lname}`,
                    username: username,
                    email: email,
                    password: password,
                    avatar: 'https://ui-avatars.com/api/?name=' + encodeURIComponent(fname + '+' + lname) + '&background=275c6d&color=fff',
                    bio: bio || 'Member',
                    location: location || '16 - Algiers',
                    lat: coords.lat,
                    lng: coords.lng,
                    interests: selectedInterests,
                    skills: selectedSkills,
                    job: job,
                    dob: dob,
                    phone: phone,
                    blockedUsers: [],
                    reportedUsers: [],
                    privacySettings: { seeLocation: 'everyone' },
                    followers: 0,
                    following: 0,
                    likes: 0,
                    joined: new Date().getFullYear().toString()
                };

                // Show success animation
                const registerContainer = document.getElementById('register-form-container');
                registerContainer.classList.add('registration-success');

                // Create confetti effect
                createConfetti();

                loginUser(userData, false);
                showToast('🎉 Account created successfully! Welcome to Douroob!', 'success');

                // Remove animation class
                setTimeout(() => {
                    registerContainer.classList.remove('registration-success');
                }, 500);
            };
            document.getElementById('submit-post').onclick=openPostOptions;

            // Post Type Pills functionality
            document.querySelectorAll('.post-type-pill').forEach(pill => {
                pill.addEventListener('click', function() {
                    // Remove active class from all pills
                    document.querySelectorAll('.post-type-pill').forEach(p => {
                        p.classList.remove('active', 'bg-dz-primary', 'text-white', 'shadow-md');
                        p.classList.add('bg-slate-800', 'text-slate-400', 'border', 'border-slate-700');
                    });
                    // Add active class to clicked pill
                    this.classList.remove('bg-slate-800', 'text-slate-400', 'border', 'border-slate-700');
                    this.classList.add('active', 'bg-dz-primary', 'text-white', 'shadow-md');
                    // Update hidden select value
                    document.getElementById('post-type').value = this.dataset.type;
                });
            });

            // Update filter button event listeners to work with advanced filters
            document.querySelectorAll('.filter-btn').forEach(button => {
                const originalOnClick = function(e) {
                    document.querySelectorAll('.filter-btn').forEach(x=>x.classList.replace('active','bg-slate-800/80'));
                    document.querySelectorAll('.filter-btn').forEach(x=>x.classList.remove('border-dz-primary','text-dz-primary'));
                    document.querySelectorAll('.filter-btn').forEach(x=>x.classList.add('bg-slate-800/50','border-slate-700','text-slate-400'));
                    e.target.classList.remove('bg-slate-800/50','border-slate-700','text-slate-400');
                    e.target.classList.add('active','border-dz-primary','text-dz-primary','bg-slate-800/80');
                    
                    // Clear sub-tag filter when changing main filter
                    currentSubTagFilter = null;
                    document.getElementById('sub-tag-filters-container')?.classList.add('hidden');
                    
                    renderFeed(e.target.dataset.filter);
                };

                button.onclick = function(e) {
                    originalOnClick(e);

                    // Close advanced filters panel if open when clicking a filter
                    const panel = document.getElementById('advanced-filters-panel');
                    if (panel && !panel.classList.contains('hidden-section')) {
                        panel.classList.add('hidden-section');
                        const btn = document.getElementById('advanced-filter-btn');
                        if (btn) {
                            const icon = btn.querySelector('i');
                            if (icon) icon.className = 'fa-solid fa-sliders text-dz-primary group-hover:rotate-90 transition-transform duration-300';
                            btn.classList.remove('bg-dz-primary/10', 'border-dz-primary/50');
                            btn.classList.add('bg-slate-800');
                        }
                    }
                };
            });
            
            // Add event listener for advanced filter changes to re-render feed
            document.getElementById('sort-by').addEventListener('change', function() {
                const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
                renderFeed(activeFilter);
            });
            
            document.getElementById('min-likes').addEventListener('change', function() {
                const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
                renderFeed(activeFilter);
            });
            
            // Add event listeners for content type checkboxes
            document.querySelectorAll('#filter-text, #filter-image, #filter-video, #filter-audio').forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
                    renderFeed(activeFilter);
                });
            });
            
            // Add event listeners for date inputs
            document.getElementById('date-from')?.addEventListener('change', function() {
                const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
                renderFeed(activeFilter);
            });
            
            document.getElementById('date-to')?.addEventListener('change', function() {
                const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
                renderFeed(activeFilter);
            });
            
            // Add event listener for filter presets
            document.getElementById('filter-presets-select')?.addEventListener('change', loadSelectedPreset);
            
            // Advanced filter toggle is handled via inline onclick in HTML
            // to avoid conflicts with multiple dynamic re-bindings

            // Mobile Sidebar Toggle
            document.getElementById('mobile-users-toggle').onclick = toggleRightSidebar;
            document.getElementById('close-mobile-sidebar').onclick = closeMobileSidebars;
            document.getElementById('desktop-sidebar-toggle').onclick = toggleLeftSidebar;

            // Desktop Sidebar Toggles
            const desktopSidebarToggle = document.getElementById('desktop-sidebar-toggle');
            if(desktopSidebarToggle) desktopSidebarToggle.onclick = () => document.getElementById('left-sidebar').classList.toggle('mini-sidebar');

            const desktopUsersToggle = document.getElementById('desktop-users-toggle');
            if(desktopUsersToggle) desktopUsersToggle.onclick = toggleFriendsPanel;
            
            const desktopRightSidebarToggle = document.getElementById('desktop-right-sidebar-toggle');
            if(desktopRightSidebarToggle) desktopRightSidebarToggle.onclick = toggleDesktopRightSidebar;
            
            function toggleFriendsPanel() {
                const friendsList = document.getElementById('friends-list');
                const btn = document.getElementById('desktop-users-toggle');
                const arrow = btn ? btn.querySelector('i') : null;
                if (!friendsList) return;
                
                const isExpanded = friendsList.classList.toggle('expanded');
                friendsList.classList.toggle('collapsed', !isExpanded);
                if (arrow) arrow.classList.toggle('rotate-180', isExpanded);
            }
            window.toggleFriendsPanel = toggleFriendsPanel;

            function toggleMyCommunities() {
                const list = document.getElementById('my-communities-list');
                const arrow = document.getElementById('my-communities-arrow');
                if (list) {
                    const isExpanded = list.classList.toggle('expanded');
                    list.classList.toggle('collapsed', !isExpanded);
                    if (arrow) arrow.classList.toggle('-rotate-90', !isExpanded);
                }
            }
            window.toggleMyCommunities = toggleMyCommunities;

            function toggleAllCommunities() {
                const list = document.getElementById('all-communities-list');
                const arrow = document.getElementById('all-communities-arrow');
                if (list) {
                    const isExpanded = list.classList.toggle('expanded');
                    list.classList.toggle('collapsed', !isExpanded);
                    if (arrow) arrow.classList.toggle('-rotate-90', !isExpanded);
                }
            }
            window.toggleAllCommunities = toggleAllCommunities;
            
            function toggleDesktopRightSidebar() {
                const rightSidebar = document.getElementById('right-sidebar');
                const toggleBtn = document.getElementById('desktop-right-sidebar-toggle');
                if (!rightSidebar) return;
                const chevron = toggleBtn ? toggleBtn.querySelector('i') : null;
                const friendsToggle = document.getElementById('desktop-users-toggle');
                const friendsList = document.getElementById('friends-list');
                const groupsList = document.getElementById('groups-list');
                
                // Toggle mini-sidebar class on the right sidebar
                const isMini = rightSidebar.classList.toggle('mini-sidebar');
                document.body.classList.toggle('has-mini-sidebar', isMini);
                
                // Show/hide the friends toggle button based on sidebar state
                if (isMini) {
                    // Hide the friends toggle button when sidebar is collapsed
                    if (friendsToggle) friendsToggle.classList.add('hidden');
                    
                    // Expand friends and groups lists to show avatars (not ministries)
                    if (friendsList) friendsList.classList.add('expanded');
                    if (groupsList) groupsList.classList.add('expanded');
                    
                    // Change chevron to point left (indicating click will expand panel back out)
                    if (chevron) {
                        chevron.className = 'fa-solid fa-chevron-left transition-transform duration-300 pointer-events-none';
                    }
                    if (toggleBtn) toggleBtn.title = 'Expand Right Panel';
                } else {
                    // Show the friends toggle button when sidebar is expanded
                    if (friendsToggle) friendsToggle.classList.remove('hidden');
                    
                    // Change chevron to point right (indicating click will collapse panel to the right edge)
                    if (chevron) {
                        chevron.className = 'fa-solid fa-chevron-right transition-transform duration-300 pointer-events-none';
                    }
                    if (toggleBtn) toggleBtn.title = 'Collapse Right Panel';
                }
            }
            window.toggleDesktopRightSidebar = toggleDesktopRightSidebar;

            document.getElementById('logout-btn').onclick = () => {
                openConfirmModal(
                    'Logout',
                    'Are you sure you want to log out of your Douroob session?',
                    'Log Out',
                    () => {
                        const fabMessages = document.getElementById('fab-messages');
                        if (fabMessages) fabMessages.classList.add('hidden');
                        const mobileBottomNav = document.getElementById('mobile-bottom-nav');
                        if (mobileBottomNav) mobileBottomNav.classList.add('hidden-section');
                        localStorage.removeItem('dz_hub_data');
                        location.reload();
                    }
                );
            };
            document.getElementById('to-register').onclick = (e) => { e.preventDefault(); showRegisterForm(); };
            document.getElementById('to-login').onclick = (e) => { e.preventDefault(); showLoginForm(); };
            document.getElementById('profile-form').onsubmit = (e) => { e.preventDefault(); state.currentUser.name = document.getElementById('edit-name').value; saveData(); updateNavUI(); closeEditModal(); showToast('Profile saved!', 'success'); };

            const chatForm = document.getElementById('chat-window-form');
            if(chatForm) chatForm.onsubmit = handleChatSubmit;

            // Add event listeners for custom color picker
            document.getElementById('main-color-picker')?.addEventListener('input', updateColorPreview);
            document.getElementById('gradient-direction')?.addEventListener('change', updateColorPreview);
            document.getElementById('color-intensity')?.addEventListener('change', updateColorPreview);

            // Add event listeners for banner and avatar uploads
            document.getElementById('banner-upload')?.addEventListener('change', function(e) {
                if (e.target.files[0]) {
                    handleBannerFile(e.target.files[0]);
                }
            });

            document.getElementById('avatar-upload')?.addEventListener('change', function(e) {
                if (e.target.files[0]) {
                    handleAvatarFile(e.target.files[0]);
                }
            });

            // Add event listener to update preview when avatar preview changes
            const avatarPreviewElement = document.getElementById('avatar-preview');
            if (avatarPreviewElement) {
                // Create a MutationObserver to watch for changes in the avatar preview
                const observer = new MutationObserver(function(mutations) {
                    mutations.forEach(function(mutation) {
                        if (mutation.type === 'childList') {
                            updatePreview(); // Update preview when children change
                        }
                    });
                });
                observer.observe(avatarPreviewElement, {
                    childList: true,
                    subtree: true
                });
            }
        }

        // Variables to hold temporary image data
        let tempBannerImage = null;
        let tempAvatarImage = null;

        // Function to handle image cropping
        function cropImage(image, canvas, aspectRatio, callback) {
            const ctx = canvas.getContext('2d');
            const imageAspect = image.width / image.height;

            let cropWidth, cropHeight, offsetX = 0, offsetY = 0;

            if (aspectRatio > imageAspect) {
                // Fit to width
                cropWidth = image.width;
                cropHeight = image.width / aspectRatio;
                offsetY = (image.height - cropHeight) / 2;
            } else {
                // Fit to height
                cropHeight = image.height;
                cropWidth = image.height * aspectRatio;
                offsetX = (image.width - cropWidth) / 2;
            }

            canvas.width = cropWidth;
            canvas.height = cropHeight;

            ctx.drawImage(
                image,
                offsetX, offsetY, cropWidth, cropHeight,
                0, 0, cropWidth, cropHeight
            );

            callback(canvas.toDataURL('image/jpeg', 0.85));
        }

        // Function to open banner crop modal
        function openBannerCropModal(image) {
            tempBannerImage = image;
            const canvas = document.getElementById('banner-canvas');
            cropImage(image, canvas, 3, (croppedDataUrl) => {
                document.getElementById('banner-crop-modal').classList.remove('hidden-section');
            });
        }

        // Function to open avatar crop modal
        function openAvatarCropModal(image) {
            tempAvatarImage = image;
            const canvas = document.getElementById('avatar-canvas');
            cropImage(image, canvas, 1, (croppedDataUrl) => {
                document.getElementById('avatar-crop-modal').classList.remove('hidden-section');
            });
        }

        // Function to setup all event listeners after DOM is loaded
        function setupImageUploadListeners() {
            // Setup event listeners for crop modals
            document.getElementById('cancel-banner-crop')?.addEventListener('click', () => {
                document.getElementById('banner-crop-modal').classList.add('hidden-section');
            });

            document.getElementById('apply-banner-crop')?.addEventListener('click', () => {
                const canvas = document.getElementById('banner-canvas');
                const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
                document.getElementById('banner-preview').innerHTML = `<img src="${croppedDataUrl}" class="w-full h-full object-cover rounded-lg">`;
                document.getElementById('banner-crop-modal').classList.add('hidden-section');

                // Apply changes directly if custom banner theme is selected
                if (document.getElementById('banner-custom').checked) {
                    // Update the user's banner theme and settings
                    state.currentUser.bannerTheme = 'custom';
                    state.currentUser.customBanner = croppedDataUrl;

                    // Update the preview immediately
                    updatePreview();

                    // Save the changes
                    saveData();

                    // Update navigation UI
                    updateNavUI();
                }
            });

            document.getElementById('cancel-avatar-crop')?.addEventListener('click', () => {
                document.getElementById('avatar-crop-modal').classList.add('hidden-section');
            });

            document.getElementById('apply-avatar-crop')?.addEventListener('click', () => {
                const canvas = document.getElementById('avatar-canvas');
                const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
                document.getElementById('avatar-preview').innerHTML = `<img src="${croppedDataUrl}" class="w-full h-full object-cover rounded-full">`;
                document.getElementById('avatar-crop-modal').classList.add('hidden-section');

                // Update the user's avatar directly
                state.currentUser.avatar = croppedDataUrl;

                // Update the preview immediately
                updatePreview();

                // Save the changes
                saveData();

                // Update navigation UI
                updateNavUI();
            });

            // Setup drag and drop for banner upload
            const bannerDropArea = document.querySelector('label[for="banner-upload"]');
            if (bannerDropArea) {
                bannerDropArea.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    bannerDropArea.classList.add('drag-over');
                });

                bannerDropArea.addEventListener('dragleave', () => {
                    bannerDropArea.classList.remove('drag-over');
                });

                bannerDropArea.addEventListener('drop', (e) => {
                    e.preventDefault();
                    bannerDropArea.classList.remove('drag-over');

                    if (e.dataTransfer.files.length) {
                        handleBannerFile(e.dataTransfer.files[0]);
                    }
                });
            }

            // Setup drag and drop for avatar upload
            const avatarDropArea = document.querySelector('label[for="avatar-upload"]');
            if (avatarDropArea) {
                avatarDropArea.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    avatarDropArea.classList.add('drag-over');
                });

                avatarDropArea.addEventListener('dragleave', () => {
                    avatarDropArea.classList.remove('drag-over');
                });

                avatarDropArea.addEventListener('drop', (e) => {
                    e.preventDefault();
                    avatarDropArea.classList.remove('drag-over');

                    if (e.dataTransfer.files.length) {
                        handleAvatarFile(e.dataTransfer.files[0]);
                    }
                });
            }
        }

        // Handle banner file
        function handleBannerFile(file) {
            if (!file.type.match('image.*')) {
                showToast('Please select an image file', 'error');
                return;
            }

            if (file.size > 2 * 1024 * 1024) {
                showToast('File size exceeds 2MB limit', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onload = function(event) {
                const img = new Image();
                img.onload = function() {
                    openBannerCropModal(img);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }

        // Handle avatar file
        function handleAvatarFile(file) {
            if (!file.type.match('image.*')) {
                showToast('Please select an image file', 'error');
                return;
            }

            if (file.size > 2 * 1024 * 1024) {
                showToast('File size exceeds 2MB limit', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onload = function(event) {
                const img = new Image();
                img.onload = function() {
                    openAvatarCropModal(img);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }

        // Override the openAvatarCropModal function to trigger preview update after crop
        

        // --- THEME TOGGLE FUNCTIONALITY ---
        function initializeTheme() {
            if (typeof initThemePersistence === 'function') {
                initThemePersistence();
            } else {
                const savedTheme = localStorage.getItem('dz-theme');
                if (savedTheme !== 'dark') {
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
            }
        }

        

        // --- LANGUAGE / RTL SUPPORT ---
        let currentLang = 'en';

        const translations = {
            en: {
                // Navigation
                'youth-hub': 'Douroob',
                'link-up-algeria': 'من سار على الدرب وصل',
                'search-placeholder': 'Search for people, communities, posts... (Ctrl+K)',
                'toggle-theme': 'Toggle theme',
                'switch-language': 'Switch Language',
                'logout': 'Logout',
                
                // Feed Filters
                'all-posts': 'All Posts',
                'job-offers': 'Job Offers',
                'job-seekers': 'Job Seekers',
                'showcase': 'Showcase',
                'my-posts': 'My Posts',
                'filters': 'Filters',
                
                // Create Post
                'post-placeholder': 'Share a project idea, job offer, or ask for help...',
                'post': 'Post',
                'general': 'General',
                'hiring': 'Hiring',
                'job-seeking': 'Job Seeking',
                
                // Communities
                'your-communities': 'Your Communities',
                'explore': 'Explore',
                
                // Profile
                'followers': 'Followers',
                'following': 'Following',
                'likes': 'Likes',
                'about': 'About',
                'skills': 'Skills',
                'activity': 'Activity',
                'saved': 'Saved',
                'edit-profile': 'Edit Profile',
                'message': 'Message',
                'follow': 'Follow',
                'full-profile': 'Full Profile',
                
                // Notifications
                'notifications': 'Notifications',
                'mark-all-read': 'Mark all as read',
                
                // Common
                'loading': 'Loading...',
                'no-results': 'No results found',
                'view-all': 'View All',
                'cancel': 'Cancel',
                'confirm': 'Confirm',
                'delete': 'Delete',
                'save': 'Save',
                'share': 'Share',
                'comment': 'Comment',
                'like': 'Like',
                'repost': 'Repost',
                'reply': 'Reply'
            },
            ar: {
                // Navigation
                'youth-hub': 'منصة',
                'link-up-algeria': 'تواصل الجزائر',
                'search-placeholder': 'ابحث عن أشخاص، مجتمعات، منشورات... (Ctrl+K)',
                'toggle-theme': 'تبديل السمة',
                'switch-language': 'تبديل اللغة',
                'logout': 'تسجيل خروج',
                
                // Feed Filters
                'all-posts': 'جميع المنشورات',
                'job-offers': 'عروض عمل',
                'job-seekers': 'باحثون عن عمل',
                'showcase': 'معرض الأعمال',
                'my-posts': 'منشوراتي',
                'filters': 'تصفية',
                
                // Create Post
                'post-placeholder': 'شارك فكرة مشروع، عرض عمل، أو اطلب المساعدة...',
                'post': 'نشر',
                'general': 'عام',
                'hiring': 'توظيف',
                'job-seeking': 'بحث عن عمل',
                
                // Communities
                'your-communities': 'مجتمعاتك',
                'explore': 'استكشاف',
                
                // Profile
                'followers': 'متابعون',
                'following': 'متابَعون',
                'likes': 'إعجابات',
                'about': 'حول',
                'skills': 'المهارات',
                'activity': 'النشاط',
                'saved': 'المحفوظات',
                'edit-profile': 'تعديل الملف الشخصي',
                'message': 'رسالة',
                'follow': 'متابعة',
                'full-profile': 'الملف الكامل',
                
                // Notifications
                'notifications': 'الإشعارات',
                'mark-all-read': 'تحديد الكل كمقروء',
                
                // Common
                'loading': 'جاري التحميل...',
                'no-results': 'لا توجد نتائج',
                'view-all': 'عرض الكل',
                'cancel': 'إلغاء',
                'confirm': 'تأكيد',
                'delete': 'حذف',
                'save': 'حفظ',
                'share': 'مشاركة',
                'comment': 'تعليق',
                'like': 'إعجاب',
                'repost': 'إعادة نشر',
                'reply': 'رد'
            }
        };

        function toggleLanguage() {
            currentLang = currentLang === 'en' ? 'ar' : 'en';
            const html = document.documentElement;
            
            if (currentLang === 'ar') {
                html.setAttribute('dir', 'rtl');
                html.setAttribute('lang', 'ar');
                document.body.classList.add('font-arabic');
                showToast('تم التبديل إلى العربية', 'success');
            } else {
                html.setAttribute('dir', 'ltr');
                html.setAttribute('lang', 'en');
                document.body.classList.remove('font-arabic');
                showToast('Switched to English', 'success');
            }
            
            // Save preference
            localStorage.setItem('dz_hub_lang', currentLang);
            
            // Apply translations
            applyTranslations();
        }

        function applyTranslations() {
            const t = translations[currentLang];
            
            // Translate placeholders
            const searchInputs = document.querySelectorAll('[data-translate-placeholder="search"]');
            searchInputs.forEach(input => {
                input.placeholder = t['search-placeholder'];
            });
            
            const postInputs = document.querySelectorAll('[data-translate-placeholder="post"]');
            postInputs.forEach(input => {
                input.placeholder = t['post-placeholder'];
            });
            
            // Translate elements with data-translate attribute
            document.querySelectorAll('[data-translate]').forEach(el => {
                const key = el.getAttribute('data-translate');
                if (t[key]) {
                    el.textContent = t[key];
                }
            });
        }

        // Load saved language preference
        function loadLanguagePreference() {
            const saved = localStorage.getItem('dz_hub_lang');
            if (saved && saved !== currentLang) {
                currentLang = saved;
                const html = document.documentElement;
                
                if (currentLang === 'ar') {
                    html.setAttribute('dir', 'rtl');
                    html.setAttribute('lang', 'ar');
                    document.body.classList.add('font-arabic');
                }
            }
        }

        // --- INIT CALL ---
        document.addEventListener('DOMContentLoaded', () => {
            initializeTheme(); // Initialize theme before other functions
            loadData();
            loadCustomTopics(); // Load saved custom topics

            // Initialize sample events if none exist
            if (!state.events || state.events.length === 0) {
                state.events = [
                    {
                        id: 1,
                        title: 'Algiers Tech Meetup',
                        description: 'Join us for a night of networking and tech talks with local developers and entrepreneurs.',
                        date: '2025-03-15',
                        time: '18:00',
                        location: 'Algiers Convention Center',
                        organizer: 'min_startups',
                        attendees: ['u_sarah', 'u_amine', 'founder1'],
                        rsvps: { going: 3, interested: 5, notGoing: 0 }
                    },
                    {
                        id: 2,
                        title: 'Gaming Tournament - Valorant',
                        description: '5v5 Valorant tournament with prizes for the top 3 teams. Registration required.',
                        date: '2025-03-20',
                        time: '14:00',
                        location: 'Online',
                        organizer: 'min_sports',
                        attendees: ['u_amine', 'u_redha'],
                        rsvps: { going: 2, interested: 8, notGoing: 1 }
                    },
                    {
                        id: 3,
                        title: 'Digital Art Workshop',
                        description: 'Learn digital art techniques from professional artists. Bring your tablet or laptop.',
                        date: '2025-03-25',
                        time: '10:00',
                        location: 'Constantine Art Center',
                        organizer: 'min_culture',
                        attendees: ['u_meriem', 'u_redha', 'founder2'],
                        rsvps: { going: 3, interested: 4, notGoing: 0 }
                    }
                ];
            }

            renderInterestChips();
            setupEventListeners();
            setupImageUploadListeners(); // Setup image upload listeners after DOM is loaded

            // Initialize lazy loading for images
            setTimeout(initLazyImages, 200);

            // Initialize mobile features
            initSwipeGestures();

            // Initialize Auth Constellation, CapsLock Detector & Smart Login
            if (typeof initAuthConstellation === 'function') initAuthConstellation();
            if (typeof initCapsLockDetector === 'function') initCapsLockDetector();
            if (typeof initSmartLoginDetector === 'function') initSmartLoginDetector();

            // Hide bottom navigation and floating messenger by default on login/signup
            const fabMessages = document.getElementById('fab-messages');
            if (fabMessages) fabMessages.classList.add('hidden');
            const mobileBottomNav = document.getElementById('mobile-bottom-nav');
            if (mobileBottomNav) mobileBottomNav.classList.add('hidden-section');

            if (state.currentUser) {
                loginUser(state.currentUser, true);
                if (fabMessages) fabMessages.classList.remove('hidden');
                if (mobileBottomNav) mobileBottomNav.classList.remove('hidden-section', 'hidden');
                
                // Update mobile navigation avatar
                updateMobileNavAvatar();
            }

            // Add event listener for theme toggle
            const themeToggleBtn = document.getElementById('theme-toggle');
            if (themeToggleBtn) {
                themeToggleBtn.onclick = function(e) {
                    if (e) e.stopPropagation();
                    toggleTheme();
                };
            }

            // Add event listener for language toggle
            document.getElementById('lang-toggle').onclick = toggleLanguage;

            // Load saved language preference
            loadLanguagePreference();

            // Load filter presets if user is logged in
            if (state.currentUser) {
                loadFilterPresets();
            }

            // Initially hide the advanced filters panel
            const advancedPanel = document.getElementById('advanced-filters-panel');
            if (advancedPanel) {
                advancedPanel.classList.add('hidden');
            }

            // Sync theme toggle icon with current active theme
            const isCurrentLight = document.body.classList.contains('light-mode');
            if (typeof updateThemeIcon === 'function') {
                updateThemeIcon(isCurrentLight);
            }

            // Close reaction pickers when clicking outside
            document.addEventListener('click', (event) => {
                const reactionPicker = event.target.closest('.reaction-picker');
                const reactionButton = event.target.closest('[onclick*="handleReactionButton"]');
                if (!reactionPicker && !reactionButton) {
                    closeAllReactionPickers();
                }
            });

            // Close communities dropdown when clicking outside
            document.addEventListener('click', (event) => {
                const dropdown = document.getElementById('communities-dropdown');
                const toggleBtn = document.getElementById('mobile-users-toggle');
                if (dropdown && !dropdown.contains(event.target) && toggleBtn && !toggleBtn.contains(event.target)) {
                    closeCommunitiesDropdown();
                }
            });

            // Close communities dropdown when clicking on other dropdowns
            document.addEventListener('click', (event) => {
                const communitiesDropdown = document.getElementById('communities-dropdown');
                const communitiesBtn = document.getElementById('mobile-users-toggle');

                if (communitiesDropdown && !communitiesDropdown.contains(event.target) && communitiesBtn && !communitiesBtn.contains(event.target)) {
                    closeCommunitiesDropdown();
                }
            });

            // Load recent searches
            loadRecentSearches();

            // Add keyboard shortcut for search (Ctrl+K or Cmd+K) & Escape to close panels
            document.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                    e.preventDefault();
                    const headerSearch = document.getElementById('header-search-input');
                    if (headerSearch) {
                        headerSearch.focus();
                        headerSearch.select();
                    } else {
                        toggleSearchBar();
                    }
                }
                if (e.key === 'Escape') {
                    const notifPanel = document.getElementById('notifications-panel');
                    if (notifPanel && !notifPanel.classList.contains('hidden-section')) {
                        notifPanel.classList.add('hidden-section');
                    }
                    const floatingChat = document.getElementById('floating-chat-window');
                    if (floatingChat && !floatingChat.classList.contains('hidden-section')) {
                        closeFloatingChat();
                    }
                    const contactsModal = document.getElementById('contacts-modal');
                    if (contactsModal && !contactsModal.classList.contains('hidden-section')) {
                        contactsModal.classList.add('hidden-section');
                    }
                }
            });

            // Settings button click handler
            const settingsBtn = document.getElementById('settings-btn');
            if (settingsBtn) {
                settingsBtn.addEventListener('click', (e) => {
                    toggleSettingsDropdown(e);
                });
            }

            // Close dropdowns when clicking outside
            document.addEventListener('click', (e) => {
                // Notifications panel - close when clicking outside panel and toggle button
                const notificationsPanel = document.getElementById('notifications-panel');
                const notificationsBtn = document.getElementById('notifications-btn');
                if (notificationsPanel && !notificationsPanel.classList.contains('hidden-section')) {
                    const clickedInsidePanel = notificationsPanel.contains(e.target);
                    const clickedOnBtn = (notificationsBtn && notificationsBtn.contains(e.target)) ||
                                         e.target.closest('#notifications-btn') ||
                                         e.target.closest('[data-page="notifications"]') ||
                                         e.target.closest('[onclick*="toggleNotifications"]');
                    if (!clickedInsidePanel && !clickedOnBtn) {
                        notificationsPanel.classList.add('hidden-section');
                        const backdrop = document.getElementById('notifications-mobile-backdrop');
                        if (backdrop) {
                            backdrop.classList.add('hidden-section');
                            backdrop.classList.add('hidden');
                        }
                        if (typeof updateMobileNavActiveState === 'function') {
                            updateMobileNavActiveState('home');
                        }
                    }
                }

                // Contacts Modal - close when clicking outside modal and FAB button
                const contactsModal = document.getElementById('contacts-modal');
                const fabMessages = document.getElementById('fab-messages');
                if (contactsModal && !contactsModal.classList.contains('hidden-section')) {
                    const clickedInsideModal = contactsModal.contains(e.target);
                    const clickedOnFab = (fabMessages && fabMessages.contains(e.target)) ||
                                         e.target.closest('#fab-messages') ||
                                         e.target.closest('[onclick*="toggleContactsModal"]');
                    if (!clickedInsideModal && !clickedOnFab) {
                        contactsModal.classList.add('hidden-section');
                    }
                }

                // Search dropdown
                const searchDropdown = document.getElementById('search-results-dropdown');
                const searchInput = document.getElementById('header-search-input');
                if (searchDropdown && searchInput && !searchDropdown.contains(e.target) && !searchInput.contains(e.target)) {
                    searchDropdown.classList.add('hidden');
                }

                // Settings dropdown - only close if clicking outside both dropdown and button
                const settingsDropdown = document.getElementById('settings-dropdown');
                const settingsButton = document.getElementById('settings-btn');
                if (settingsDropdown && settingsButton) {
                    const clickedOnDropdown = settingsDropdown.contains(e.target);
                    const clickedOnButton = settingsButton.contains(e.target);
                    if (!clickedOnDropdown && !clickedOnButton) {
                        settingsDropdown.classList.add('opacity-0', 'invisible', 'scale-95', 'pointer-events-none');
                        settingsDropdown.classList.remove('opacity-100', 'visible', 'scale-100', 'pointer-events-auto');
                    }
                }
            });
            
            // Mobile bottom nav button click handlers
            document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const page = this.dataset.page;
                    updateMobileNavActiveState(page);
                });
            });

            // Explicit binding for close-chat-btn with redundant capture listener
            const closeChatBtn = document.getElementById('close-chat-btn');
            if (closeChatBtn) {
                closeChatBtn.onclick = function(e) {
                    closeFloatingChat(e);
                };
                closeChatBtn.addEventListener('click', function(e) {
                    closeFloatingChat(e);
                });
            }

            // Capture listener on document: guarantees close button click always fires even if propagation was stopped
            document.addEventListener('click', function(e) {
                const targetBtn = e.target && (e.target.id === 'close-chat-btn' || (typeof e.target.closest === 'function' && (e.target.closest('#close-chat-btn') || e.target.closest('.chat-close-btn'))));
                if (targetBtn) {
                    closeFloatingChat(e);
                }
            }, true);
            // Explicit binding for desktop right sidebar toggles
            const desktopRightToggle = document.getElementById('desktop-right-sidebar-toggle');
            if (desktopRightToggle) {
                desktopRightToggle.onclick = function(e) {
                    if (e) e.stopPropagation();
                    toggleDesktopRightSidebar();
                };
            }
            const desktopUsersTog = document.getElementById('desktop-users-toggle');
            if (desktopUsersTog) {
                desktopUsersTog.onclick = function(e) {
                    if (e) e.stopPropagation();
                    toggleFriendsPanel();
                };
            }
        });

        // Close Settings Dropdown
        window.closeSettingsDropdown = function() {
            const dropdown = document.getElementById('settings-dropdown');
            if (!dropdown) return;
            dropdown.classList.add('opacity-0', 'invisible', 'scale-95', 'pointer-events-none');
            dropdown.classList.remove('opacity-100', 'visible', 'scale-100', 'pointer-events-auto');
        };

        // Toggle Settings Dropdown visibility safely
        window.toggleSettingsDropdown = function(e) {
            if (e) e.stopPropagation();
            const dropdown = document.getElementById('settings-dropdown');
            if (!dropdown) return;

            const isOpen = dropdown.classList.contains('opacity-100') && !dropdown.classList.contains('invisible');
            if (isOpen) {
                window.closeSettingsDropdown();
            } else {
                dropdown.classList.remove('opacity-0', 'invisible', 'scale-95', 'pointer-events-none');
                dropdown.classList.add('opacity-100', 'visible', 'scale-100', 'pointer-events-auto');
            }
        };



        // --- POST SCHEDULING ---
        function openPostOptions() {
            const content = document.getElementById('post-content').value;
            const media = state.tempMedia['post'] || [];
            if(!content.trim() && media.length === 0) return showToast('Write something or attach files!', 'error');
            
            document.getElementById('post-options-modal').classList.remove('hidden-section');
        }

        function closePostOptions() {
            document.getElementById('post-options-modal').classList.add('hidden-section');
        }

        function createPostNow() {
            closePostOptions();
            createPost(); // Use existing function
        }

        function openScheduleModal() {
            closePostOptions();
            
            // Set default date to today
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            document.getElementById('schedule-date').value = `${year}-${month}-${day}`;

            // Set default time to 1 hour from now
            const hours = String((now.getHours() + 1) % 24).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            document.getElementById('schedule-time').value = `${hours}:${minutes}`;
            
            document.getElementById('schedule-post-modal').classList.remove('hidden-section');
        }

        function closeScheduleModal() {
            document.getElementById('schedule-post-modal').classList.add('hidden-section');
        }

        function confirmSchedulePost() {
            const date = document.getElementById('schedule-date').value;
            const time = document.getElementById('schedule-time').value;
            if (!date || !time) return showToast('Please select both date and time', 'error');
            
            const scheduledTime = new Date(`${date}T${time}`).getTime();
            if (scheduledTime <= Date.now()) return showToast('Scheduled time must be in the future!', 'error');
            
            closeScheduleModal();
            createPost(scheduledTime); // Pass scheduled time to createPost
        }

        function checkScheduledPosts() {
            let changed = false;
            const now = Date.now();
            state.posts.forEach(post => {
                if (post.isScheduled && now >= post.scheduledFor) {
                    post.isScheduled = false;
                    post.isBlurry = false;
                    changed = true;
                    showToast(`Scheduled post "${post.content.substring(0, 20)}..." is now live!`, 'success');
                }
            });
            if (changed) {
                saveData();
                renderFeed(currentFilter);
            }
        }

        // Check every 30 seconds
        setInterval(checkScheduledPosts, 30000);
    
