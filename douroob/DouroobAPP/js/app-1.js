    /* ==========================================================================
       1. DATA MODULE (data.js)
       ========================================================================== */
// --- DATA ---
        var communities = [
            { 
                id: 'it', 
                name: 'IT & Devs', 
                icon: 'fa-laptop-code', 
                color: 'text-blue-400', 
                description: 'For developers, engineers, and tech enthusiasts.', 
                members: 1250, 
                moderators: ['founder1', 'u_sarah'], 
                rules: ['Be respectful to all members', 'No spam or self-promotion without permission', 'Keep discussions tech-related', 'Use English or Arabic for posts'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'python', name: 'Python', icon: 'fa-brands fa-python', color: 'text-yellow-400' },
                    { id: 'javascript', name: 'JavaScript', icon: 'fa-brands fa-js', color: 'text-yellow-300' },
                    { id: 'backend', name: 'Backend', icon: 'fa-solid fa-server', color: 'text-green-400' },
                    { id: 'frontend', name: 'Frontend', icon: 'fa-solid fa-desktop', color: 'text-blue-400' },
                    { id: 'mobile', name: 'Mobile Dev', icon: 'fa-solid fa-mobile-screen', color: 'text-purple-400' },
                    { id: 'devops', name: 'DevOps', icon: 'fa-solid fa-infinity', color: 'text-orange-400' },
                    { id: 'ai-ml', name: 'AI/ML', icon: 'fa-solid fa-brain', color: 'text-pink-400' },
                    { id: 'data', name: 'Data Science', icon: 'fa-solid fa-chart-line', color: 'text-teal-400' },
                    { id: 'security', name: 'Cybersecurity', icon: 'fa-solid fa-shield-halved', color: 'text-red-400' },
                    { id: 'cloud', name: 'Cloud', icon: 'fa-solid fa-cloud', color: 'text-sky-400' }
                ]
            },
            { 
                id: 'culture', 
                name: 'Culture & Arts', 
                icon: 'fa-palette', 
                color: 'text-purple-400', 
                description: 'Celebrating Algerian heritage, art, and traditions.', 
                members: 890, 
                moderators: ['u_meriem'], 
                rules: ['Celebrate Algerian culture respectfully', 'No offensive content', 'Share original work when possible', 'Credit sources when sharing'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'painting', name: 'Painting', icon: 'fa-solid fa-palette', color: 'text-pink-400' },
                    { id: 'drawing', name: 'Drawing', icon: 'fa-solid fa-pencil', color: 'text-gray-400' },
                    { id: 'photography', name: 'Photography', icon: 'fa-solid fa-camera', color: 'text-blue-400' },
                    { id: 'music', name: 'Music', icon: 'fa-solid fa-music', color: 'text-purple-400' },
                    { id: 'literature', name: 'Literature', icon: 'fa-solid fa-book', color: 'text-amber-400' },
                    { id: 'heritage', name: 'Heritage', icon: 'fa-solid fa-landmark', color: 'text-orange-400' },
                    { id: 'food', name: 'Food', icon: 'fa-solid fa-utensils', color: 'text-red-400' },
                    { id: 'fashion', name: 'Fashion', icon: 'fa-solid fa-shirt', color: 'text-pink-300' },
                    { id: 'calligraphy', name: 'Calligraphy', icon: 'fa-solid fa-pen-nib', color: 'text-teal-400' },
                    { id: 'pottery', name: 'Pottery', icon: 'fa-solid fa-mug-hot', color: 'text-amber-600' }
                ]
            },
            { 
                id: 'sports', 
                name: 'Sports', 
                icon: 'fa-futbol', 
                color: 'text-green-400', 
                description: 'Football, handball, and all things sports.', 
                members: 3400, 
                moderators: ['min_sports', 'u_amine'], 
                rules: ['No toxic behavior or hate speech', 'Respect all teams and players', 'No spoilers without warning', 'Keep debates friendly'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'soccer', name: 'Soccer', icon: 'fa-solid fa-futbol', color: 'text-green-400' },
                    { id: 'basketball', name: 'Basketball', icon: 'fa-solid fa-basketball', color: 'text-orange-400' },
                    { id: 'volleyball', name: 'Volleyball', icon: 'fa-solid fa-volleyball', color: 'text-blue-400' },
                    { id: 'handball', name: 'Handball', icon: 'fa-solid fa-hand-fist', color: 'text-red-400' },
                    { id: 'athletics', name: 'Athletics', icon: 'fa-solid fa-person-running', color: 'text-yellow-400' },
                    { id: 'swimming', name: 'Swimming', icon: 'fa-solid fa-person-swimming', color: 'text-cyan-400' },
                    { id: 'martial-arts', name: 'Martial Arts', icon: 'fa-solid fa-fist-raised', color: 'text-red-500' },
                    { id: 'fitness', name: 'Fitness', icon: 'fa-solid fa-dumbbell', color: 'text-purple-400' },
                    { id: 'cycling', name: 'Cycling', icon: 'fa-solid fa-bicycle', color: 'text-emerald-400' },
                    { id: 'esports', name: 'eSports', icon: 'fa-solid fa-gamepad', color: 'text-pink-400' }
                ]
            },
            { 
                id: 'mech', 
                name: 'Mechanics', 
                icon: 'fa-wrench', 
                color: 'text-orange-400', 
                description: 'Engines, cars, and mechanical engineering.', 
                members: 600, 
                moderators: ['u_yacine'], 
                rules: ['Share accurate information only', 'No illegal modification advice', 'Help fellow members learn', 'No spam for parts/services'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'automotive', name: 'Automotive', icon: 'fa-solid fa-car', color: 'text-red-400' },
                    { id: 'motorcycles', name: 'Motorcycles', icon: 'fa-solid fa-motorcycle', color: 'text-orange-400' },
                    { id: 'engines', name: 'Engines', icon: 'fa-solid fa-cogs', color: 'text-gray-400' },
                    { id: 'diy', name: 'DIY', icon: 'fa-solid fa-screwdriver-wrench', color: 'text-blue-400' },
                    { id: 'restoration', name: 'Restoration', icon: 'fa-solid fa-spray-can', color: 'text-purple-400' },
                    { id: 'racing', name: 'Racing', icon: 'fa-solid fa-flag-checkered', color: 'text-red-500' }
                ]
            },
            { 
                id: 'elec', 
                name: 'Electronics', 
                icon: 'fa-microchip', 
                color: 'text-yellow-400', 
                description: 'Circuits, robotics, and electronic systems.', 
                members: 450, 
                moderators: ['neochipclub'], 
                rules: ['Follow safety guidelines', 'Share schematics when possible', 'No counterfeit component promotion', 'Help beginners learn'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'arduino', name: 'Arduino', icon: 'fa-solid fa-microchip', color: 'text-teal-400' },
                    { id: 'raspberry', name: 'Raspberry Pi', icon: 'fa-solid fa-microchip', color: 'text-red-400' },
                    { id: 'robotics', name: 'Robotics', icon: 'fa-solid fa-robot', color: 'text-blue-400' },
                    { id: 'iot', name: 'IoT', icon: 'fa-solid fa-wifi', color: 'text-green-400' },
                    { id: 'circuits', name: 'Circuits', icon: 'fa-solid fa-bolt', color: 'text-yellow-400' },
                    { id: 'embedded', name: 'Embedded', icon: 'fa-solid fa-memory', color: 'text-purple-400' },
                    { id: 'sensors', name: 'Sensors', icon: 'fa-solid fa-satellite-dish', color: 'text-orange-400' }
                ]
            },
            { 
                id: 'startups', 
                name: 'Startups', 
                icon: 'fa-rocket', 
                color: 'text-indigo-400', 
                description: 'Entrepreneurship, funding, and business growth.', 
                members: 1100, 
                moderators: ['min_startups', 'founder1'], 
                rules: ['No get-rich-quick schemes', 'Be transparent about opportunities', 'Respect NDAs and confidentiality', 'Support fellow entrepreneurs'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'ideas', name: 'Ideas', icon: 'fa-regular fa-lightbulb', color: 'text-yellow-400' },
                    { id: 'funding', name: 'Funding', icon: 'fa-solid fa-sack-dollar', color: 'text-green-400' },
                    { id: 'marketing', name: 'Marketing', icon: 'fa-solid fa-bullhorn', color: 'text-pink-400' },
                    { id: 'networking', name: 'Networking', icon: 'fa-solid fa-users', color: 'text-blue-400' },
                    { id: 'volunteering', name: 'Volunteering', icon: 'fa-solid fa-hands-helping', color: 'text-purple-400' },
                    { id: 'mentorship', name: 'Mentorship', icon: 'fa-solid fa-chalkboard-user', color: 'text-teal-400' },
                    { id: 'pitch', name: 'Pitch Deck', icon: 'fa-solid fa-file-powerpoint', color: 'text-orange-400' },
                    { id: 'legal', name: 'Legal', icon: 'fa-solid fa-scale-balanced', color: 'text-gray-400' }
                ]
            },
            { 
                id: 'astrology', 
                name: 'Astrology', 
                icon: 'fa-star', 
                color: 'text-violet-300', 
                description: 'Exploring the stars and zodiac signs.', 
                members: 230, 
                moderators: [], 
                rules: ['Respect different beliefs', 'No harmful predictions', 'Keep it fun and educational', 'No scam readings'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'zodiac', name: 'Zodiac', icon: 'fa-solid fa-star-and-crescent', color: 'text-purple-400' },
                    { id: 'tarot', name: 'Tarot', icon: 'fa-solid fa-clone', color: 'text-red-400' },
                    { id: 'horoscope', name: 'Horoscope', icon: 'fa-solid fa-eye', color: 'text-blue-400' },
                    { id: 'numerology', name: 'Numerology', icon: 'fa-solid fa-hashtag', color: 'text-green-400' },
                    { id: 'crystals', name: 'Crystals', icon: 'fa-regular fa-gem', color: 'text-cyan-400' }
                ]
            },
            { 
                id: 'acting', 
                name: 'Acting & Theater', 
                icon: 'fa-masks-theater', 
                color: 'text-red-400', 
                description: 'Drama, cinema, and performance arts.', 
                members: 310, 
                moderators: [], 
                rules: ['Be constructive with critiques', 'No piracy or illegal streams', 'Support local artists', 'Share opportunities respectfully'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'theater', name: 'Theater', icon: 'fa-solid fa-masks-theater', color: 'text-red-400' },
                    { id: 'cinema', name: 'Cinema', icon: 'fa-solid fa-film', color: 'text-purple-400' },
                    { id: 'tv', name: 'TV Series', icon: 'fa-solid fa-tv', color: 'text-blue-400' },
                    { id: 'casting', name: 'Casting', icon: 'fa-solid fa-clipboard-user', color: 'text-green-400' },
                    { id: 'directing', name: 'Directing', icon: 'fa-solid fa-clapperboard', color: 'text-orange-400' }
                ]
            },
            { 
                id: 'singing', 
                name: 'Music & Singing', 
                icon: 'fa-music', 
                color: 'text-pink-400', 
                description: 'Vocals, instruments, and musical theory.', 
                members: 540, 
                moderators: [], 
                rules: ['No copyright infringement', 'Give credit for covers', 'Be supportive of all skill levels', 'No unsolicited self-promotion'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'vocals', name: 'Vocals', icon: 'fa-solid fa-microphone', color: 'text-pink-400' },
                    { id: 'guitar', name: 'Guitar', icon: 'fa-solid fa-guitar', color: 'text-orange-400' },
                    { id: 'piano', name: 'Piano', icon: 'fa-solid fa-music', color: 'text-blue-400' },
                    { id: 'production', name: 'Production', icon: 'fa-solid fa-sliders', color: 'text-purple-400' },
                    { id: 'rap', name: 'Rap/Hip-Hop', icon: 'fa-solid fa-microphone-lines', color: 'text-red-400' },
                    { id: 'traditional', name: 'Traditional', icon: 'fa-solid fa-drum', color: 'text-amber-400' }
                ]
            },
            { 
                id: 'gaming', 
                name: 'Gaming', 
                icon: 'fa-gamepad', 
                color: 'text-emerald-300', 
                description: 'Esports, casual gaming, and game dev.', 
                members: 2100, 
                moderators: ['u_amine', 'min_sports'], 
                rules: ['No toxic behavior or griefing', 'Respect all skill levels', 'No cheating/hacking promotion', 'Keep LFG posts organized'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'valorant', name: 'Valorant', icon: 'fa-solid fa-crosshairs', color: 'text-red-400' },
                    { id: 'fifa', name: 'FIFA', icon: 'fa-solid fa-futbol', color: 'text-green-400' },
                    { id: 'lol', name: 'League of Legends', icon: 'fa-solid fa-chess', color: 'text-blue-400' },
                    { id: 'csgo', name: 'CS2', icon: 'fa-solid fa-gun', color: 'text-orange-400' },
                    { id: 'rocket-league', name: 'Rocket League', icon: 'fa-solid fa-car', color: 'text-sky-400' },
                    { id: 'mobile-legends', name: 'Mobile Legends', icon: 'fa-solid fa-mobile-screen', color: 'text-purple-400' },
                    { id: 'retro', name: 'Retro', icon: 'fa-solid fa-gamepad', color: 'text-pink-400' },
                    { id: 'indie', name: 'Indie Games', icon: 'fa-solid fa-puzzle-piece', color: 'text-teal-400' },
                    { id: 'gamedev', name: 'Game Dev', icon: 'fa-solid fa-code', color: 'text-green-300' }
                ]
            },
            { 
                id: 'literature', 
                name: 'Literature', 
                icon: 'fa-book-open', 
                color: 'text-amber-700', 
                description: 'Books, poetry, and writing.', 
                members: 400, 
                moderators: [], 
                rules: ['No plagiarism', 'Be respectful in critiques', 'No spoilers without warning', 'Share diverse perspectives'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'poetry', name: 'Poetry', icon: 'fa-solid fa-feather', color: 'text-purple-400' },
                    { id: 'novels', name: 'Novels', icon: 'fa-solid fa-book', color: 'text-blue-400' },
                    { id: 'short-stories', name: 'Short Stories', icon: 'fa-solid fa-scroll', color: 'text-amber-400' },
                    { id: 'book-reviews', name: 'Book Reviews', icon: 'fa-solid fa-star', color: 'text-yellow-400' },
                    { id: 'writing-tips', name: 'Writing Tips', icon: 'fa-solid fa-pen-fancy', color: 'text-green-400' },
                    { id: 'algerian-lit', name: 'Algerian Literature', icon: 'fa-solid fa-book-quran', color: 'text-emerald-400' }
                ]
            },
            { 
                id: 'showcase', 
                name: 'Showcase', 
                icon: 'fa-star', 
                color: 'text-amber-400', 
                description: 'Share your projects, works, and creations with the community.', 
                members: 2500, 
                moderators: ['founder2', 'u_meriem'], 
                rules: ['Show your own work only', 'Be open to feedback', 'No stolen content', 'Credit collaborators'], 
                pinnedPosts: [],
                subTags: [
                    { id: 'projects', name: 'Projects', icon: 'fa-solid fa-folder-open', color: 'text-blue-400' },
                    { id: 'artwork', name: 'Artwork', icon: 'fa-solid fa-palette', color: 'text-pink-400' },
                    { id: 'code', name: 'Code', icon: 'fa-solid fa-code', color: 'text-green-400' },
                    { id: 'videos', name: 'Videos', icon: 'fa-solid fa-video', color: 'text-red-400' },
                    { id: 'music', name: 'Music', icon: 'fa-solid fa-music', color: 'text-purple-400' },
                    { id: 'design', name: 'Design', icon: 'fa-solid fa-pen-ruler', color: 'text-orange-400' },
                    { id: 'photography', name: 'Photography', icon: 'fa-solid fa-camera', color: 'text-cyan-400' }
                ]
            }
        ];

        var state = {
            currentUser: null,
            activeChatUserId: null,
            selectedProfileId: null,
            currentQuotePostId: null,
            currentCommentPostId: null,
            currentCommentParentId: null,
            currentEditPostId: null,
            currentNotificationId: null,
            currentFullPostId: null,
            currentCommunityId: null,
            fullChatActiveId: null,
            communityNewsCache: {},
            tempMedia: { post: [], comment: [] },
            events: [
                { id: 'e1', community: 'it', title: 'Algeria AI Summit 2024', date: 'May 15, 2024', time: '09:00 AM', location: 'Cyberparc Sidi Abdellah', type: 'Conference', participants: 450, image: 'https://picsum.photos/seed/event1/800/400' },
                { id: 'e2', community: 'it', title: 'React Algiers Meetup', date: 'April 20, 2024', time: '06:00 PM', location: 'The Address, Hydra', type: 'Meetup', participants: 85, image: 'https://picsum.photos/seed/event2/800/400' },
                { id: 'e3', community: 'gaming', title: 'Valorant DZ Championship', date: 'May 5, 2024', time: '02:00 PM', location: 'Online', type: 'Tournament', participants: 1200, image: 'https://picsum.photos/seed/event3/800/400' },
                { id: 'e4', community: 'sports', title: 'Algiers City Marathon', date: 'June 10, 2024', time: '07:00 AM', location: 'Place des Martyrs', type: 'Sports', participants: 3000, image: 'https://picsum.photos/seed/event4/800/400' },
                { id: 'e5', community: 'culture', title: 'Traditional Art Exhibition', date: 'April 25, 2024', time: '10:00 AM', location: 'Palais de la Culture', type: 'Exhibition', participants: 200, image: 'https://picsum.photos/seed/event5/800/400' }
            ],
            userAchievements: {},
            communityMembers: {}, // Store member roles per community
            chats: {}, // Store messages with metadata
            typingUsers: {}, // Track who is typing in each chat
            messageSearchQuery: '', // Current search query
            groups: [
                { id: 'g1', name: 'Algiers Devs', members: 45, icon: 'fa-code', bg: 'bg-blue-500/20', color: 'text-blue-400', created: 'Jan 2024', activity: 'Very Active', description: 'A place for developers in Algiers to connect, share resources, and collaborate on projects.' },
                { id: 'g2', name: 'Gaming Squad', members: 12, icon: 'fa-gamepad', bg: 'bg-emerald-500/20', color: 'text-emerald-400', created: 'Mar 2023', activity: 'High', description: 'Daily Valorant, CS2, and FIFA sessions. All ranks welcome!' },
                { id: 'g3', name: 'Uni Friends', members: 8, icon: 'fa-graduation-cap', bg: 'bg-purple-500/20', color: 'text-purple-400', created: 'Sep 2023', activity: 'Medium', description: 'Study group and project discussions for USTHB students.' }
            ],
            users: [
                // Admin Account (Default Login)
                { id: 'admin', name: 'Admin', username: 'admin', email: 'admin@dzhub.dz', password: 'admin123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Admin&background=275c6d&color=fff', bio: 'Platform Administrator', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 9999, following: 0, likes: 0, joined: '2023', blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                
                // Demo User Account (For Testing)
                { id: 'demo', name: 'Demo User', username: 'demo', email: 'demo@dzhub.dz', password: 'demo123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=275c6d&color=fff', bio: 'Demo Account for Testing', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 100, following: 50, likes: 200, joined: '2024', blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                
                // NeoChip Club Account
                { id: 'neochipclub', name: 'NeoChip Club', username: 'neochipclub', email: 'contact@neochip.dz', password: 'neodev', type: 'user', avatar: 'https://ui-avatars.com/api/?name=NeoChip+Club&background=275c6d&color=fff', bio: 'Official NeoChip Smart Club Account', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 5000, following: 100, likes: 10000, joined: '2023', verified: true, skills: ['Electronics', 'Programming', 'IoT', 'STEM Education'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },

                // Founders (Friends)
                { id: 'founder1', name: 'Friend One', username: 'friend_one', email: 'friend1@simulation.dz', password: 'founder123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff', bio: 'Simulated Friend One | Tech Enthusiast', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 1540, following: 200, likes: 5200, joined: '2023', verified: true, skills: ['Electronics Engineering', 'Leadership', 'Public Speaking'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'founder2', name: 'Friend Two', username: 'friend_two', email: 'friend2@simulation.dz', password: 'founder123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+Two&background=275c6d&color=fff', bio: 'Simulated Friend Two | UI Designer', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 1420, following: 180, likes: 4800, joined: '2023', verified: true, skills: ['Software Development', 'Management', 'Innovation'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },

                // Regular Users (Some Friends, Some Suggested)
                { id: 'u_sarah', name: 'Friend Three', username: 'sarah', email: 'sarah@tech.dz', password: 'user123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', bio: 'Full Stack Dev | React & Django', location: 'Oran', lat: 35.6987, lng: -0.6359, followers: 890, following: 120, likes: 2300, joined: '2024', skills: ['JavaScript', 'React', 'Django', 'Python', 'PostgreSQL'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'u_amine', name: 'Friend Four', username: 'amine', email: 'amine@gamer.dz', password: 'user123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', bio: 'Valorant Immortal 3 🇩🇿', location: 'Annaba', lat: 36.9, lng: 7.7667, followers: 3400, following: 50, likes: 12000, joined: '2023', skills: ['Gaming', 'Streaming', 'Content Creation'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'u_yacine', name: 'Friend Five', username: 'yacine', email: 'yacine@auto.dz', password: 'user123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', bio: 'Mechanic & Car Enthusiast', location: 'Setif', lat: 36.1911, lng: 5.4097, followers: 560, following: 300, likes: 1200, joined: '2024', skills: ['Auto Mechanics', 'Diagnostics', 'Engine Tuning'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'u_meriem', name: 'Friend Six', username: 'meriem', email: 'meriem@art.dz', password: 'user123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff', bio: 'Digital Artist & Illustrator', location: 'Constantine', lat: 36.365, lng: 6.6147, followers: 2100, following: 400, likes: 8900, joined: '2023', verified: true, skills: ['Digital Art', 'Illustration', 'Photoshop', 'Procreate'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' }, portfolio: [
                    { title: 'Algerian Landscape', image: 'https://picsum.photos/seed/art1/400/400' },
                    { title: 'Portrait Study', image: 'https://picsum.photos/seed/art2/400/400' },
                    { title: 'Abstract Design', image: 'https://picsum.photos/seed/art3/400/400' },
                    { title: 'Character Art', image: 'https://picsum.photos/seed/art4/400/400' }
                ]},
                { id: 'u_redha', name: 'Friend Seven', username: 'redha', email: 'redha@vlog.dz', password: 'user123', type: 'user', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', bio: 'Discovering Algeria 📸', location: 'Bejaia', lat: 36.755, lng: 5.0843, followers: 5600, following: 10, likes: 45000, joined: '2022', verified: true, skills: ['Videography', 'Photography', 'Video Editing', 'Storytelling'], blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' }, portfolio: [
                    { title: 'Algiers Sunset', image: 'https://picsum.photos/seed/photo1/400/400' },
                    { title: 'Mountain Adventure', image: 'https://picsum.photos/seed/photo2/400/400' },
                    { title: 'Street Photography', image: 'https://picsum.photos/seed/photo3/400/400' }
                ]},

                // Ministries (One per major field/community group)
                { id: 'min_startups', name: 'Min. of Knowledge Economy', username: 'ministry_startups', email: 'startups@ministry.dz', password: 'ministry123', type: 'ministry', avatar: 'https://ui-avatars.com/api/?name=M+K&background=2563eb&color=fff', bio: 'Supporting Startups & Innovation.', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 60000, following: 0, likes: 150000, joined: '2021', verified: true, blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'min_digit', name: 'Min. of Digitalization', username: 'ministry_digital', email: 'digital@ministry.dz', password: 'ministry123', type: 'ministry', avatar: 'https://ui-avatars.com/api/?name=M+D&background=0891b2&color=fff', bio: 'Off Account for Digital Transformation.', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 45000, following: 0, likes: 98000, joined: '2022', verified: true, blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'min_culture', name: 'Ministry of Culture', username: 'ministry_culture', email: 'culture@ministry.dz', password: 'ministry123', type: 'ministry', avatar: 'https://ui-avatars.com/api/?name=M+C&background=7c3aed&color=fff', bio: 'Preserving Algerian Heritage & Arts.', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 38000, following: 0, likes: 76000, joined: '2021', verified: true, blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'min_sports', name: 'Ministry of Youth & Sports', username: 'ministry_sports', email: 'sports@ministry.dz', password: 'ministry123', type: 'ministry', avatar: 'https://ui-avatars.com/api/?name=M+S&background=16a34a&color=fff', bio: 'Official Sports Authority.', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 92000, following: 0, likes: 210000, joined: '2020', verified: true, blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'min_ind', name: 'Ministry of Industry', username: 'ministry_industry', email: 'industry@ministry.dz', password: 'ministry123', type: 'ministry', avatar: 'https://ui-avatars.com/api/?name=M+I&background=ea580c&color=fff', bio: 'Industrial Development Sector.', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 25000, following: 0, likes: 45000, joined: '2022', verified: true, blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
                { id: 'min_he', name: 'Min. Higher Education', username: 'ministry_education', email: 'education@ministry.dz', password: 'ministry123', type: 'ministry', avatar: 'https://ui-avatars.com/api/?name=M+H&background=0d9488&color=fff', bio: 'Universities & Research.', location: 'Algiers', lat: 36.7538, lng: 3.0588, followers: 110000, following: 0, likes: 300000, joined: '2020', verified: true, blockedUsers: [], reportedUsers: [], privacySettings: { seeLocation: 'everyone' } },
            ],
            posts: [
                {
                    id: 1, userId: 'min_startups', name: 'Ministry of Startups', avatar: 'https://ui-avatars.com/api/?name=M+S&background=3b82f6&color=fff',
                    content: '🇩🇿 We are announcing the "Algeria 2.0" Initiative. Funding available for young entrepreneurs in Tech! Apply before next Sunday.',
                    type: 'job_offer', community: 'startups', subTag: 'funding', likes: 342, comments: 4, reposts: 120, isMinistry: true, timestamp: '2 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                         { id: 101, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Great initiative! Is there a link for requirements?', timestamp: '1h ago', likes: 5, likedByMe: false, replies: [] },
                         { id: 102, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Does this apply to game dev studios?', timestamp: '55m ago', likes: 2, likedByMe: false, replies: [] },
                         { id: 103, userId: 'u_meriem', name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff', text: 'Finally! Waiting for this.', timestamp: '40m ago', likes: 8, likedByMe: false, replies: [] },
                         { id: 104, userId: 'min_startups', name: 'Ministry of Startups', avatar: 'https://ui-avatars.com/api/?name=M+S&background=3b82f6&color=fff', text: 'Yes Friend Four, gaming studios are eligible under the digital creation category.', timestamp: '10m ago', likes: 15, likedByMe: false, replies: [] }
                    ]
                },
                {
                    id: 2, userId: 'min_he', name: 'Min. Higher Education', avatar: 'https://ui-avatars.com/api/?name=M+H&background=0d9488&color=fff',
                    content: '🇫🇷 Nous annonçons l\'initiative "Algérie 2.0". Financement disponible pour les jeunes entrepreneurs en Tech ! Postulez avant dimanche prochain.',
                    type: 'job_offer', community: 'startups', subTag: 'funding', likes: 289, comments: 3, reposts: 95, isMinistry: true, timestamp: '3 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                         { id: 201, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Belle initiative ! Y a-t-il un lien pour les exigences ?', timestamp: '2h ago', likes: 5, likedByMe: false, replies: [] },
                         { id: 202, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Est-ce que ça s\'applique aux studios de développement de jeux ?', timestamp: '1h ago', likes: 2, likedByMe: false, replies: [] },
                         { id: 203, userId: 'u_meriem', name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff', text: 'Enfin ! J\'attendais ça.', timestamp: '45m ago', likes: 8, likedByMe: false, replies: [] }
                    ]
                },
                {
                    id: 3, userId: 'min_startups', name: 'Ministry of Startups', avatar: 'https://ui-avatars.com/api/?name=M+S&background=3b82f6&color=fff',
                    content: '🇸🇦 نعلن عن مبادرة "الجزائر 2.0". تمويل متاح للشباب المقاولين في التكنولوجيا! قدموا قبل الأحد القادم.',
                    type: 'job_offer', community: 'startups', subTag: 'funding', likes: 312, comments: 5, reposts: 110, isMinistry: true, timestamp: '4 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                         { id: 301, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'مبادرة رائعة! هل هناك رابط للمتطلبات؟', timestamp: '3h ago', likes: 5, likedByMe: false, replies: [] },
                         { id: 302, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'هل ينطبق هذا على استوديوهات تطوير الألعاب؟', timestamp: '2h ago', likes: 2, likedByMe: false, replies: [] },
                         { id: 303, userId: 'u_meriem', name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff', text: 'أخيراً! كنت أنتظر هذا.', timestamp: '1h ago', likes: 8, likedByMe: false, replies: [] }
                    ]
                },
                { id: 4, userId: 'founder1', name: 'Friend One', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff', content: 'Excited to announce the launch of NeoChip Club! Join us to innovate and create. #Tech #Algeria', type: 'general', community: 'it', subTag: 'backend', likes: 89, comments: 3, reposts: 15, isMinistry: false, timestamp: '1 day ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                  comments_list: [
                      { id: 401, userId: 'u_yacine', name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', text: 'Congrats! Best of luck.', timestamp: '20h ago', likes: 10, likedByMe: false, replies: [] },
                      { id: 402, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Count me in! Where do we sign up?', timestamp: '18h ago', likes: 5, likedByMe: false, replies: [] },
                      { id: 403, userId: 'founder1', name: 'Friend One', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff', text: 'Link is in the bio Friend Three!', timestamp: '15h ago', likes: 3, likedByMe: false, replies: [] }
                  ]
                },
                { id: 5, userId: 'founder2', name: 'Friend Two', avatar: 'https://ui-avatars.com/api/?name=Friend+Two&background=275c6d&color=fff', content: '🇫🇷 Ravi d\'annoncer le lancement du NeoChip Club ! Rejoignez-nous pour innover et créer. #Tech #Algérie', type: 'general', community: 'it', subTag: 'backend', likes: 76, comments: 2, reposts: 12, isMinistry: false, timestamp: '1 day ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                  comments_list: [
                      { id: 501, userId: 'u_yacine', name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', text: 'Félicitations ! Bonne chance.', timestamp: '20h ago', likes: 10, likedByMe: false, replies: [] },
                      { id: 502, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Je suis dedans ! Où s\'inscrire ?', timestamp: '18h ago', likes: 5, likedByMe: false, replies: [] }
                  ]
                },
                { id: 6, userId: 'founder1', name: 'Friend One', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff', content: '🇸🇦 متحمس للإعلان عن إطلاق نادي NeoChip! انضموا إلينا للابتكار والإبداع. #تكنولوجيا #الجزائر', type: 'general', community: 'it', subTag: 'backend', likes: 95, comments: 4, reposts: 18, isMinistry: false, timestamp: '1 day ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                  comments_list: [
                      { id: 601, userId: 'u_yacine', name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', text: 'مبروك! بالتوفيق.', timestamp: '20h ago', likes: 10, likedByMe: false, replies: [] },
                      { id: 602, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'أحسبوني معاكم! أين نسجل؟', timestamp: '18h ago', likes: 5, likedByMe: false, replies: [] }
                  ]
                },
                { id: 7, userId: 'u305', name: 'Fares Goal', avatar: 'https://ui-avatars.com/api/?name=Fares+G&background=16a34a&color=fff', content: 'Riyad Mahrez is pure magic! That assist yesterday was world class. ⚽🪄', type: 'general', community: 'sports', subTag: 'soccer', likes: 310, comments: 4, reposts: 45, isMinistry: false, timestamp: '10 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 701, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'Left foot of gold! 🎩', timestamp: '9h ago', likes: 12, likedByMe: false, replies: [] },
                        { id: 702, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Legend.', timestamp: '8h ago', likes: 5, likedByMe: false, replies: [] },
                        { id: 703, userId: 'u_yacine', name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', text: 'Still the best winger in Africa.', timestamp: '5h ago', likes: 8, likedByMe: false, replies: [] },
                        { id: 704, userId: 'u305', name: 'Fares Goal', avatar: 'https://ui-avatars.com/api/?name=Fares+G&background=16a34a&color=fff', text: 'Facts.', timestamp: '1h ago', likes: 2, likedByMe: false, replies: [] }
                    ]
                },
                { id: 8, userId: 'u306', name: 'Karim Foot', avatar: 'https://ui-avatars.com/api/?name=Karim+F&background=16a34a&color=fff', content: '🇫🇷 Riyad Mahrez c\'est de la magie pure ! Cette passe d\'hier était world class. ⚽🪄', type: 'general', community: 'sports', subTag: 'soccer', likes: 285, comments: 3, reposts: 38, isMinistry: false, timestamp: '11 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 801, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'Pied gauche en or ! 🎩', timestamp: '9h ago', likes: 12, likedByMe: false, replies: [] },
                        { id: 802, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Légende.', timestamp: '8h ago', likes: 5, likedByMe: false, replies: [] },
                        { id: 803, userId: 'u_yacine', name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', text: 'Toujours le meilleur ailier en Afrique.', timestamp: '5h ago', likes: 8, likedByMe: false, replies: [] }
                    ]
                },
                { id: 9, userId: 'u307', name: 'Ahmed Sport', avatar: 'https://ui-avatars.com/api/?name=Ahmed+S&background=16a34a&color=fff', content: '🇸🇦 رياض محرز سحر خالص! تلك التمريرة الحاسمة أمس كانت عالمية. ⚽🪄', type: 'general', community: 'sports', subTag: 'soccer', likes: 298, comments: 4, reposts: 42, isMinistry: false, timestamp: '12 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 901, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'قدم ذهبية! 🎩', timestamp: '9h ago', likes: 12, likedByMe: false, replies: [] },
                        { id: 902, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'أسطورة.', timestamp: '8h ago', likes: 5, likedByMe: false, replies: [] },
                        { id: 903, userId: 'u_yacine', name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff', text: 'لا يزال أفضل جناح في أفريقيا.', timestamp: '5h ago', likes: 8, likedByMe: false, replies: [] }
                    ]
                },
                { id: 10, userId: 'u315', name: 'Pro Gamer DZ', avatar: 'https://ui-avatars.com/api/?name=Pro+G&background=275c6d&color=fff', content: 'Valorant Tournament this Friday! Prize pool: 50,000 DZD. Who is in? 🏆🎮', type: 'general', community: 'gaming', subTag: 'valorant', likes: 500, comments: 5, reposts: 150, isMinistry: false, timestamp: '3 days ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 1001, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'My team is ready. Where do we register?', timestamp: '2d ago', likes: 20, likedByMe: false, replies: [] },
                        { id: 1002, userId: 'u315', name: 'Pro Gamer DZ', avatar: 'https://ui-avatars.com/api/?name=Pro+G&background=275c6d&color=fff', text: 'Check DM bro.', timestamp: '2d ago', likes: 5, likedByMe: false, replies: [] },
                        { id: 1003, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Do you stream the matches?', timestamp: '1d ago', likes: 10, likedByMe: false, replies: [] },
                        { id: 1004, userId: 'u315', name: 'Pro Gamer DZ', avatar: 'https://ui-avatars.com/api/?name=Pro+G&background=275c6d&color=fff', text: 'Yes, live on Twitch @ProGamerDZ', timestamp: '1d ago', likes: 15, likedByMe: false, replies: [] },
                        { id: 1005, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'Good luck to everyone!', timestamp: '5h ago', likes: 3, likedByMe: false, replies: [] }
                    ]
                },
                { id: 11, userId: 'u316', name: 'Nassim Gaming', avatar: 'https://ui-avatars.com/api/?name=Nassim+G&background=275c6d&color=fff', content: '🇫🇷 Tournoi Valorant ce vendredi ! Cagnotte : 50,000 DZD. Qui est partant ? 🏆🎮', type: 'general', community: 'gaming', subTag: 'valorant', likes: 478, comments: 4, reposts: 142, isMinistry: false, timestamp: '3 days ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 1101, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Mon équipe est prête. Où s\'inscrire ?', timestamp: '2d ago', likes: 20, likedByMe: false, replies: [] },
                        { id: 1102, userId: 'u316', name: 'Nassim Gaming', avatar: 'https://ui-avatars.com/api/?name=Nassim+G&background=275c6d&color=fff', text: 'Check DM bro.', timestamp: '2d ago', likes: 5, likedByMe: false, replies: [] },
                        { id: 1103, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Est-ce que vous streamez les matchs ?', timestamp: '1d ago', likes: 10, likedByMe: false, replies: [] }
                    ]
                },
                { id: 12, userId: 'u317', name: 'Bilal Esport', avatar: 'https://ui-avatars.com/api/?name=Bilal+E&background=275c6d&color=fff', content: '🇸🇦 بطولة Valorant هذا الجمعة! الجائزة: 50,000 دينار جزائري. من معنا؟ 🏆🎮', type: 'general', community: 'gaming', subTag: 'valorant', likes: 492, comments: 5, reposts: 148, isMinistry: false, timestamp: '3 days ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 1201, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'فريقي جاهز. أين نسجل؟', timestamp: '2d ago', likes: 20, likedByMe: false, replies: [] },
                        { id: 1202, userId: 'u317', name: 'Bilal Esport', avatar: 'https://ui-avatars.com/api/?name=Bilal+E&background=275c6d&color=fff', text: 'تحقق من الرسائل الخاصة أخي.', timestamp: '2d ago', likes: 5, likedByMe: false, replies: [] },
                        { id: 1203, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'هل ستبثون المباريات؟', timestamp: '1d ago', likes: 10, likedByMe: false, replies: [] }
                    ]
                },
                { id: 13, userId: 'u_meriem', name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff', content: 'Just finished my latest digital artwork! Inspired by Algerian landscapes. Would love your feedback! 🎨', type: 'showcase', community: 'showcase', subTag: 'artwork', likes: 245, comments: 3, reposts: 12, isMinistry: false, timestamp: '5 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 1301, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Stunning work! The colors are breathtaking.', timestamp: '4h ago', likes: 8, likedByMe: false, replies: [] },
                        { id: 1302, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'This captures the beauty of our country perfectly!', timestamp: '3h ago', likes: 15, likedByMe: false, replies: [] },
                        { id: 1303, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'You have incredible talent!', timestamp: '2h ago', likes: 5, likedByMe: false, replies: [] }
                    ]
                },
                { id: 14, userId: 'u_amina', name: 'Amina Design', avatar: 'https://ui-avatars.com/api/?name=Amina+D&background=a78bfa&color=fff', content: '🇫🇷 Je viens de finir ma dernière œuvre numérique ! Inspirée par les paysages algériens. J\'aimerais avoir vos avis ! 🎨', type: 'showcase', community: 'showcase', subTag: 'artwork', likes: 232, comments: 3, reposts: 10, isMinistry: false, timestamp: '6 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 1401, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Travail époustouflant ! Les couleurs sont à couper le souffle.', timestamp: '4h ago', likes: 8, likedByMe: false, replies: [] },
                        { id: 1402, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'Ça capture parfaitement la beauté de notre pays !', timestamp: '3h ago', likes: 15, likedByMe: false, replies: [] },
                        { id: 1403, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Tu as un talent incroyable !', timestamp: '2h ago', likes: 5, likedByMe: false, replies: [] }
                    ]
                },
                { id: 15, userId: 'u_lina', name: 'Lina Art', avatar: 'https://ui-avatars.com/api/?name=Lina+A&background=a78bfa&color=fff', content: '🇸🇦 انتهيت للتو من آخر عمل فني رقمي! مستوحى من المناظر الطبيعية الجزائرية. أود سماع آرائكم! 🎨', type: 'showcase', community: 'showcase', subTag: 'artwork', likes: 251, comments: 3, reposts: 14, isMinistry: false, timestamp: '7 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    comments_list: [
                        { id: 1501, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'عمل مذهل! الألوان خلابة.', timestamp: '4h ago', likes: 8, likedByMe: false, replies: [] },
                        { id: 1502, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'هذا يلتقط جمال بلادنا بشكل مثالي!', timestamp: '3h ago', likes: 15, likedByMe: false, replies: [] },
                        { id: 1503, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'لديك موهبة لا تصدق!', timestamp: '2h ago', likes: 5, likedByMe: false, replies: [] }
                    ]
                },
                // POST WITH POLL
                {
                    id: 16, userId: 'founder1', name: 'Friend One', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff',
                    content: '📊 We\'re planning the next NeoChip event! Help us decide on the theme. Your vote matters!',
                    type: 'poll', community: 'it', subTag: 'ai-ml', likes: 156, comments: 12, reposts: 8, isMinistry: false, timestamp: '1 hour ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    poll: {
                        question: 'What topic should our next NeoChip event focus on?',
                        options: [
                            { text: '🤖 AI & Machine Learning', votes: 45, votedBy: ['u_sarah', 'u_amine'] },
                            { text: '📱 Mobile App Development', votes: 32, votedBy: ['u_yacine'] },
                            { text: '🌐 Web3 & Blockchain', votes: 28, votedBy: [] },
                            { text: '🎮 Game Development', votes: 51, votedBy: ['u_meriem', 'u_redha'] }
                        ],
                        totalVotes: 156,
                        endsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
                    },
                    comments_list: [
                        { id: 1601, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'AI/ML would be amazing! So much to learn.', timestamp: '55m ago', likes: 8, likedByMe: false, replies: [] },
                        { id: 1602, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Game dev all the way! 🎮', timestamp: '45m ago', likes: 12, likedByMe: false, replies: [] },
                        { id: 1603, userId: 'founder1', name: 'Friend One', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff', text: 'Great feedback everyone! We\'ll announce the winner soon.', timestamp: '30m ago', likes: 5, likedByMe: false, replies: [] }
                    ]
                },
                // POST WITH EVENT
                {
                    id: 17, userId: 'min_sports', name: 'Ministry of Youth & Sports', avatar: 'https://ui-avatars.com/api/?name=M+S&background=16a34a&color=fff',
                    content: '🏆 Join us for the National Gaming Championship! Open to all gamers across Algeria. Register now!',
                    type: 'event', community: 'gaming', subTag: 'esports', likes: 892, comments: 45, reposts: 234, isMinistry: true, timestamp: '4 hours ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    event: {
                        id: 101,
                        title: 'National Gaming Championship 2025',
                        date: '2025-04-15',
                        time: '10:00',
                        location: 'Algiers Convention Center',
                        description: 'The biggest gaming tournament in Algeria! Compete in Valorant, FIFA, and League of Legends. Prize pool: 500,000 DZD. Open to all skill levels.',
                        organizer: 'min_sports',
                        organizerName: 'Ministry of Youth & Sports',
                        attendees: ['u_amine', 'u_redha', 'founder1', 'founder2'],
                        rsvps: { going: 4, interested: 12, notGoing: 0 }
                    },
                    comments_list: [
                        { id: 1701, userId: 'u_amine', name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff', text: 'Finally! Been waiting for this! 🔥', timestamp: '3h ago', likes: 25, likedByMe: false, replies: [] },
                        { id: 1702, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'I\'ll be there to cover the event! 📸', timestamp: '2h ago', likes: 18, likedByMe: false, replies: [] },
                        { id: 1703, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Will there be live streaming?', timestamp: '1h ago', likes: 10, likedByMe: false, replies: [] }
                    ]
                },
                // ANOTHER POLL POST
                {
                    id: 18, userId: 'u_meriem', name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff',
                    content: '🎨 Working on a new art series! Which style should I explore next?',
                    type: 'poll', community: 'culture', subTag: 'painting', likes: 234, comments: 18, reposts: 15, isMinistry: false, timestamp: '2 days ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    poll: {
                        question: 'Which art style should I try for my next series?',
                        options: [
                            { text: '🌊 Watercolor Landscapes', votes: 67, votedBy: ['u_sarah', 'u_redha'] },
                            { text: '👤 Portrait Realism', votes: 89, votedBy: ['u_amine', 'u_yacine', 'founder1'] },
                            { text: '🔮 Abstract/Surreal', votes: 45, votedBy: [] },
                            { text: '🏛️ Traditional Algerian Art', votes: 102, votedBy: ['founder2'] }
                        ],
                        totalVotes: 303,
                        endsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
                    },
                    comments_list: [
                        { id: 1801, userId: 'founder2', name: 'Friend Two', avatar: 'https://ui-avatars.com/api/?name=Friend+Two&background=275c6d&color=fff', text: 'Traditional Algerian art would be beautiful!', timestamp: '1d ago', likes: 15, likedByMe: false, replies: [] },
                        { id: 1802, userId: 'u_sarah', name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff', text: 'Your watercolors are amazing!', timestamp: '18h ago', likes: 12, likedByMe: false, replies: [] }
                    ]
                },
                // ANOTHER EVENT POST
                {
                    id: 19, userId: 'min_culture', name: 'Ministry of Culture', avatar: 'https://ui-avatars.com/api/?name=M+C&background=7c3aed&color=fff',
                    content: '🎭 Annual Cultural Festival is coming! Join us for a week of art, music, and heritage celebration.',
                    type: 'event', community: 'culture', subTag: 'heritage', likes: 567, comments: 32, reposts: 189, isMinistry: true, timestamp: '1 day ago', likedByMe: false, repostedByMe: false, commentedByMe: false, showComments: false, visibleComments: 5,
                    event: {
                        id: 102,
                        title: 'Annual Algerian Cultural Festival',
                        date: '2025-05-01',
                        time: '09:00',
                        location: 'Constantine Art Center',
                        description: 'A week-long celebration of Algerian culture featuring traditional music, art exhibitions, theater performances, and local cuisine. Free entry for all!',
                        organizer: 'min_culture',
                        organizerName: 'Ministry of Culture',
                        attendees: ['u_meriem', 'u_redha', 'founder2'],
                        rsvps: { going: 3, interested: 8, notGoing: 0 }
                    },
                    comments_list: [
                        { id: 1901, userId: 'u_meriem', name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff', text: 'Can\'t wait! Will there be an art exhibition?', timestamp: '20h ago', likes: 20, likedByMe: false, replies: [] },
                        { id: 1902, userId: 'u_redha', name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff', text: 'Perfect opportunity for content! 📹', timestamp: '15h ago', likes: 14, likedByMe: false, replies: [] }
                    ]
                }
            ],
            notifications: [
                { id: 1, type: 'like', user: 'Friend Four', text: 'liked your post "Excited to announce..."', time: '2m ago', read: false, relatedPostId: 2 },
                { id: 2, type: 'comment', user: 'Friend Three', text: 'commented: "Great initiative!"', time: '1h ago', read: false, relatedPostId: 1 },
                { id: 3, type: 'system', user: 'System', text: 'Welcome to Douroob! Complete your profile.', time: '1d ago', read: true },
                { id: 4, type: 'repost', user: 'Friend Five', text: 'reposted your job offer', time: '3h ago', read: false, relatedPostId: 1 },
                { id: 5, type: 'quote', user: 'Friend Seven', text: 'quoted your post: "This is exactly what we needed"', time: '5h ago', read: true, relatedPostId: 2 }
            ],
            chats: {}
        };

        let mediaRecorder = null;
        let audioChunks = [];
        let isRecording = false;
        let recordingContext = null; 

        // --- CONTENT GENERATION ---
        function generateMoreUsers() {
            // Generate extra mock users for suggestions if needed
            if (state.users.length > 20) return;
            
            const roles = ["Student @ USTHB", "Freelance Designer", "Mobile Dev", "Civil Engineer", "Photographer", "Architect", "Entrepreneur", "Content Creator"];
            const locs = ["01 - Adrar", "02 - Chlef", "03 - Laghouat", "04 - Oum El Bouaghi", "05 - Batna", "06 - Béjaïa", "07 - Biskra", "08 - Béchar", "09 - Blida", "10 - Bouira", "11 - Tamanrasset", "12 - Tébessa", "13 - Tlemcen", "14 - Tiaret", "15 - Tizi Ouzou", "16 - Algiers", "17 - Djelfa", "18 - Jijel", "19 - Sétif", "20 - Saïda", "21 - Skikda", "22 - Sidi Bel Abbès", "23 - Annaba", "24 - Guelma", "25 - Constantine", "26 - Médéa", "27 - Mostaganem", "28 - M'Sila", "29 - Mascara", "30 - Ouargla", "31 - Oran", "32 - El Bayadh", "33 - Illizi", "34 - Bordj Bou Arreridj", "35 - Boumerdès", "36 - El Tarf", "37 - Tindouf", "38 - Tissemsilt", "39 - El Oued", "40 - Khenchela", "41 - Souk Ahras", "42 - Tipaza", "43 - Mila", "44 - Aïn Defla", "45 - Naâma", "46 - Aïn Témouchent", "47 - Ghardaïa", "48 - Relizane", "49 - Timimoun", "50 - Bordj Badji Mokhtar", "51 - Ouled Djellal", "52 - Béni Abbès", "53 - In Salah", "54 - In Guezzam", "55 - Touggourt", "56 - Djanet", "57 - El M'Ghair", "58 - El Meniaa"];
            
            for(let i=0; i<20; i++) {
                const id = 'mock_u_' + Math.random().toString(36).substr(2,6);
                const name = `NeoChip ${Math.floor(Math.random()*1000)}`;
                const gender = Math.random() > 0.5 ? 'male' : 'female';
                // Using UI avatars with random background
                const avatar = `https://ui-avatars.com/api/?name=${name.replace(' ','+')}&background=random&color=fff`;
                
                state.users.push({
                    id: id,
                    name: name,
                    type: 'user',
                    avatar: avatar,
                    bio: roles[Math.floor(Math.random() * roles.length)],
                    location: locs[Math.floor(Math.random() * locs.length)],
                    followers: Math.floor(Math.random() * 500),
                    following: Math.floor(Math.random() * 500),
                    likes: Math.floor(Math.random() * 1000),
                    joined: '2024'
                });
            }
        }

        function generatePosts() {
            // Only generate if empty or very few posts
            if (state.posts.length > 20) return;

            const contentTemplates = {
                'it': [
                    // English posts
                    { text: "Just finished building my new portfolio with React and Tailwind! Check it out. 💻🚀", img: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600", type: "general", lang: "en" },
                    { text: "Anyone hiring for a Junior Frontend Developer role in Algiers? Here is my GitHub link.", type: "job_hunt", lang: "en" },
                    { text: "Python vs Node.js for backend in 2024? Thoughts? 🤔", type: "general", lang: "en" },
                    { text: "Hackathon alert! University of Boumerdes is hosting a coding night next weekend.", img: "https://images.unsplash.com/photo-1504384308090-c54be3852d33?w=600", type: "job_offer", lang: "en" },
                    { text: "My setup for tonight's coding session. Coffee + Lo-Fi beats. ☕🎧", img: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600", type: "general", lang: "en" },
                    // French posts
                    { text: "🇫🇷 Je viens de finir mon nouveau portfolio avec React et Tailwind ! Jetez-y un coup d'œil. 💻🚀", img: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Quelqu'un embauche pour un poste de Développeur Frontend Junior à Alger ? Voici mon lien GitHub.", type: "job_hunt", lang: "fr" },
                    { text: "🇫🇷 Python vs Node.js pour le backend en 2024 ? Vos avis ? 🤔", type: "general", lang: "fr" },
                    { text: "🇫🇷 Alerte Hackathon ! L'université de Boumerdes organise une nuit de code le week-end prochain.", img: "https://images.unsplash.com/photo-1504384308090-c54be3852d33?w=600", type: "job_offer", lang: "fr" },
                    { text: "🇫🇷 Mon setup pour la session de code de ce soir. Café + Lo-Fi beats. ☕🎧", img: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600", type: "general", lang: "fr" },
                    // Arabic posts
                    { text: "🇸🇦 انتهيت للتو من بناء موقعي الشخصي باستخدام React وTailwind! ألقوا نظرة. 💻🚀", img: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 هل أحد يوظف مطور واجهات أمامية مبتدئ في الجزائر؟ هذا رابط GitHub الخاص بي.", type: "job_hunt", lang: "ar" },
                    { text: "🇸🇦 بايثون أم Node.js للواجهة الخلفية في 2024؟ آراؤكم؟ 🤔", type: "general", lang: "ar" },
                    { text: "🇸🇦 تنبيه هاكاثون! جامعة بومرداس تستضيف ليلة برمجة الأسبوع القادم.", img: "https://images.unsplash.com/photo-1504384308090-c54be3852d33?w=600", type: "job_offer", lang: "ar" },
                    { text: "🇸🇦 تجهيزتي لجلسة البرمجة الليلة. قهوة + موسيقى Lo-Fi. ☕🎧", img: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600", type: "general", lang: "ar" }
                ],
                'culture': [
                    // English
                    { text: "Sunset at the Casbah. Absolutely magical. 🌅🇩🇿", img: "https://images.unsplash.com/photo-1628108423640-1090623326e4?w=600", type: "general", lang: "en" },
                    { text: "Who is excited for the upcoming Timgad Festival?", img: "https://images.unsplash.com/photo-1565611145152-5a41757831f5?w=600", type: "general", lang: "en" },
                    { text: "Traditional Couscous Friday with the family. Blessed. 🥘", img: "https://images.unsplash.com/photo-1582576163090-09d3b6f8a969?w=600", type: "general", lang: "en" },
                    // French
                    { text: "🇫🇷 Coucher de soleil à la Casbah. Absolument magique. 🌅🇩🇿", img: "https://images.unsplash.com/photo-1628108423640-1090623326e4?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Qui est excité pour le prochain Festival de Timgad ?", img: "https://images.unsplash.com/photo-1565611145152-5a41757831f5?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Vendredi Couscous traditionnel avec la famille. Béni. 🥘", img: "https://images.unsplash.com/photo-1582576163090-09d3b6f8a969?w=600", type: "general", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 غروب الشمس في القصبة. سحر مطلق. 🌅🇩🇿", img: "https://images.unsplash.com/photo-1628108423640-1090623326e4?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 من متحمس لمهرجان تيمقاد القادم؟", img: "https://images.unsplash.com/photo-1565611145152-5a41757831f5?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 جمعة الكسكس التقليدية مع العائلة. بركة. 🥘", img: "https://images.unsplash.com/photo-1582576163090-09d3b6f8a969?w=600", type: "general", lang: "ar" }
                ],
                'sports': [
                    // English
                    { text: "Riyad Mahrez with another assist! World class. ⚽🔥", img: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600", type: "general", lang: "en" },
                    { text: "Looking for a 5-a-side team in Hydra. Anyone interested?", type: "collaboration", lang: "en" },
                    { text: "Gym motivation! Early morning workout done. 💪", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600", type: "general", lang: "en" },
                    // French
                    { text: "🇫🇷 Riyad Mahrez avec une autre passe décisive ! Classe mondiale. ⚽🔥", img: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Je cherche une équipe de 5-a-side à Hydra. Intéressé ?", type: "collaboration", lang: "fr" },
                    { text: "🇫🇷 Motivation gym ! Séance du matin terminée. 💪", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600", type: "general", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 رياض محرز بتمريرة حاسمة أخرى! مستوى عالمي. ⚽🔥", img: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 أبحث عن فريق كرة قدم خماسي في حيدرة. أحد مهتم؟", type: "collaboration", lang: "ar" },
                    { text: "🇸🇦 تحفيز الصالة! تمرين الصباح انتهى. 💪", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600", type: "general", lang: "ar" }
                ],
                'startups': [
                    // English
                    { text: "Pitching our idea at the Algeria Startup Conference tomorrow! Wish us luck. 🚀", img: "https://images.unsplash.com/photo-1559136555-930b7e47e61d?w=600", type: "general", lang: "en" },
                    { text: "Looking for a UI/UX designer for a fintech app MVP. Paid gig.", type: "job_offer", lang: "en" },
                    { text: "Yassir's growth is inspiring for all of us in the ecosystem.", type: "general", lang: "en" },
                    // French
                    { text: "🇫🇷 On présente notre idée à la conférence Algeria Startup demain ! Souhaitez-nous bonne chance. 🚀", img: "https://images.unsplash.com/photo-1559136555-930b7e47e61d?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Je cherche un designer UI/UX pour un MVP d'app fintech. Payé.", type: "job_offer", lang: "fr" },
                    { text: "🇫🇷 La croissance de Yassir est inspirante pour nous tous dans l'écosystème.", type: "general", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 سنعرض فكرتنا في مؤتمر الجزائر للشركات الناشئة غداً! تمنوا لنا الحظ. 🚀", img: "https://images.unsplash.com/photo-1559136555-930b7e47e61d?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 أبحث عن مصمم UI/UX لتطبيق fintech. عمل مدفوع.", type: "job_offer", lang: "ar" },
                    { text: "🇸🇦 نمو ياسير ملهم لنا جميعاً في النظام البيئي.", type: "general", lang: "ar" }
                ],
                'gaming': [
                    // English
                    { text: "Just reached Diamond rank in Valorant! 💎🎮", img: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600", type: "general", lang: "en" },
                    { text: "Anyone down for some CS2 tonight?", type: "collaboration", lang: "en" },
                    { text: "My new PC build is finally complete. RGB everything!", img: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600", type: "general", lang: "en" },
                    // French
                    { text: "🇫🇷 Je viens d'atteindre le rang Diamant sur Valorant ! 💎🎮", img: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Quelqu'un pour du CS2 ce soir ?", type: "collaboration", lang: "fr" },
                    { text: "🇫🇷 Mon nouveau PC est enfin terminé. Tout en RGB !", img: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600", type: "general", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 وصلت للتو إلى رتبة الماس في Valorant! 💎🎮", img: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 أحد مهتم بلعب CS2 الليلة؟", type: "collaboration", lang: "ar" },
                    { text: "🇸🇦 جهاز الكمبيوتر الجديد الخاص بي اكتمل أخيراً. كل شيء RGB!", img: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600", type: "general", lang: "ar" }
                ],
                'mech': [
                    // English
                    { text: "Does anyone know a good mechanic for VW Golf 7 in Blida?", type: "general", lang: "en" },
                    { text: "Fixed the engine overheating issue finally. It was the thermostat.", img: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600", type: "general", lang: "en" },
                    { text: "Checking out the new auto show in Algiers.", img: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=600", type: "general", lang: "en" },
                    // French
                    { text: "🇫🇷 Quelqu'un connaît un bon mécano pour VW Golf 7 à Blida ?", type: "general", lang: "fr" },
                    { text: "🇫🇷 J'ai enfin résolu le problème de surchauffe du moteur. C'était le thermostat.", img: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Je visite le nouveau salon auto à Alger.", img: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=600", type: "general", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 هل أحد يعرف ميكانيكي جيد لـ VW Golf 7 في البليدة؟", type: "general", lang: "ar" },
                    { text: "🇸🇦 أصلحت مشكلة ارتفاع حرارة المحرك أخيراً. كان الترموستات.", img: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 أزور معرض السيارات الجديد في الجزائر.", img: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=600", type: "general", lang: "ar" }
                ],
                'elec': [
                    // English
                    { text: "Arduino project: Automated plant watering system. 🌿🤖", img: "https://images.unsplash.com/photo-1555664424-778a696335b5?w=600", type: "general", lang: "en" },
                    { text: "Where can I buy Raspberry Pi 5 in Algiers?", type: "job_hunt", lang: "en" },
                    { text: "Soldering station upgrade! Hakko is the best.", img: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=600", type: "general", lang: "en" },
                    // French
                    { text: "🇫🇷 Projet Arduino : Système d'arrosage automatique de plantes. 🌿🤖", img: "https://images.unsplash.com/photo-1555664424-778a696335b5?w=600", type: "general", lang: "fr" },
                    { text: "🇫🇷 Où puis-je acheter un Raspberry Pi 5 à Alger ?", type: "job_hunt", lang: "fr" },
                    { text: "🇫🇷 Mise à niveau de la station de soudure ! Hakko est le meilleur.", img: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=600", type: "general", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 مشروع Arduino: نظام ري النباتات الآلي. 🌿🤖", img: "https://images.unsplash.com/photo-1555664424-778a696335b5?w=600", type: "general", lang: "ar" },
                    { text: "🇸🇦 أين يمكنني شراء Raspberry Pi 5 في الجزائر؟", type: "job_hunt", lang: "ar" },
                    { text: "🇸🇦 ترقية محطة اللحام! Hakko هو الأفضل.", img: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=600", type: "general", lang: "ar" }
                ],
                'showcase': [
                    // English
                    { text: "Just finished my new mobile app design! Would love some feedback. 🎨📱", img: "https://images.unsplash.com/photo-1512941937669-908d601b4011?w=600", type: "showcase", lang: "en" },
                    { text: "My latest photography project from downtown Algiers. What do you think? 📷", img: "https://images.unsplash.com/photo-1506260408121-e353d10b87c7?w=600", type: "showcase", lang: "en" },
                    { text: "Just launched my portfolio website! Built with React and Tailwind. 🚀", img: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=600", type: "showcase", lang: "en" },
                    // French
                    { text: "🇫🇷 Je viens de finir le design de ma nouvelle app mobile ! J'aimerais avoir vos avis. 🎨📱", img: "https://images.unsplash.com/photo-1512941937669-908d601b4011?w=600", type: "showcase", lang: "fr" },
                    { text: "🇫🇷 Mon dernier projet photo du centre d'Alger. Qu'en pensez-vous ? 📷", img: "https://images.unsplash.com/photo-1506260408121-e353d10b87c7?w=600", type: "showcase", lang: "fr" },
                    { text: "🇫🇷 Je viens de lancer mon site portfolio ! Construit avec React et Tailwind. 🚀", img: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=600", type: "showcase", lang: "fr" },
                    // Arabic
                    { text: "🇸🇦 انتهيت للتو من تصميم تطبيقي المحمول الجديد! أود الحصول على تعليقاتكم. 🎨📱", img: "https://images.unsplash.com/photo-1512941937669-908d601b4011?w=600", type: "showcase", lang: "ar" },
                    { text: "🇸🇦 آخر مشروع تصوير فوتوغرافي من وسط الجزائر. ما رأيكم؟ 📷", img: "https://images.unsplash.com/photo-1506260408121-e353d10b87c7?w=600", type: "showcase", lang: "ar" },
                    { text: "🇸🇦 للتو أطلقت موقعي الشخصي! بُني باستخدام React وTailwind. 🚀", img: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=600", type: "showcase", lang: "ar" }
                ]
            };

            const randomUsers = [
                { name: "Amine K.", avatar: "https://ui-avatars.com/api/?name=Amine+K&background=random" },
                { name: "Sarah M.", avatar: "https://ui-avatars.com/api/?name=Sarah+M&background=random" },
                { name: "Yassine B.", avatar: "https://ui-avatars.com/api/?name=Yassine+B&background=random" },
                { name: "Nadia L.", avatar: "https://ui-avatars.com/api/?name=Nadia+L&background=random" },
                { name: "Karim Z.", avatar: "https://ui-avatars.com/api/?name=Karim+Z&background=random" },
                { name: "Leila H.", avatar: "https://ui-avatars.com/api/?name=Leila+H&background=random" },
                { name: "Walid R.", avatar: "https://ui-avatars.com/api/?name=Walid+R&background=random" },
                { name: "Fatima S.", avatar: "https://ui-avatars.com/api/?name=Fatima+S&background=random" }
            ];

            const commentTemplates = {
                'it': ["Great resource!", "Which framework did you use?", "Can you share the GitHub link?", "Awesome work!", "I faced a similar issue yesterday.", "Check DM please.", "Is this open source?", "Keep it up!", "Python is definitely the way to go.", "Nice UI."],
                'culture': ["Absolutely beautiful.", "Proud of our heritage 🇩🇿", "Where exactly is this place?", "Saha!", "Mashallah.", "I need to visit this.", "Culture is everything.", "Great photo!", "Love this.", "Viva l'Algérie."],
                'sports': ["What a player!", "1 2 3 Viva l'Algérie!", "Next match is going to be tough.", "Top performance.", "Needs more training though.", "Good luck!", "We support you.", "Unbelievable goal.", "Legend.", "Respect."],
                'general': ["Interesting.", "Thanks for sharing.", "Agreed.", "Wow!", "Nice.", "Follow back?", "Great post.", "Sent you a message.", "True.", "Good vibes."],
                'showcase': ["Amazing work!", "Beautiful design!", "Great creativity!", "Impressive skills!", "Love the concept!", "Stunning visuals!", "Incredible craftsmanship!", "Brilliant execution!", "Outstanding work!", "Fantastic creation!"]
            };

            let newPosts = [];
            let idCounter = 1000;

            Object.keys(contentTemplates).forEach(category => {
                contentTemplates[category].forEach(template => {
                    const randomUser = randomUsers[Math.floor(Math.random() * randomUsers.length)];
                    const timeAgo = Math.floor(Math.random() * 23) + 1 + "h ago";
                    
                    const media = template.img ? [{ type: 'image', src: template.img }] : [];
                    
                    // Generate Comments
                    const numComments = Math.floor(Math.random() * 8) + 1; 
                    const postComments = [];
                    for(let i=0; i<numComments; i++) {
                        const cUser = randomUsers[Math.floor(Math.random() * randomUsers.length)];
                        const specificComments = commentTemplates[category] || commentTemplates['general'];
                        const text = specificComments[Math.floor(Math.random() * specificComments.length)];
                        postComments.push({
                            id: Date.now() + Math.random(),
                            userId: 'u_' + Math.random().toString(36).substr(2, 5),
                            name: cUser.name,
                            avatar: cUser.avatar,
                            text: text,
                            timestamp: Math.floor(Math.random() * 59) + "m ago",
                            likes: Math.floor(Math.random() * 10),
                            likedByMe: false,
                            replies: []
                        });
                    }

                    newPosts.push({
                        id: idCounter++,
                        userId: 'u_' + Math.random().toString(36).substr(2, 5),
                        name: randomUser.name,
                        avatar: randomUser.avatar,
                        content: template.text,
                        media: media,
                        type: template.type || 'general',
                        community: category,
                        likes: Math.floor(Math.random() * 100),
                        comments: numComments,
                        reposts: Math.floor(Math.random() * 10),
                        isMinistry: false,
                        timestamp: timeAgo,
                        likedByMe: false,
                        repostedByMe: false,
                        commentedByMe: false,
                        showComments: false,
                        visibleComments: 5,
                        comments_list: postComments
                    });
                });
            });

            // Shuffle posts
            state.posts = [...state.posts, ...newPosts.sort(() => Math.random() - 0.5)];
        }

        // --- LOCAL STORAGE HELPERS ---
        function saveData() {
            try { localStorage.setItem('dz_hub_data', JSON.stringify(state)); updateNavUI(); } 
            catch (e) { if (e.name === 'QuotaExceededError') showToast('Storage full! Media not saved permanently.', 'error'); }
        }
        function loadData() {
            const saved = localStorage.getItem('dz_hub_data');
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    // We need to ensure new hardcoded users exist even if loaded from old state
                    const mergedUsers = [...state.users]; // Start with hardcoded (fresh list)
                    
                    // Add users from saved state if they aren't already in the list
                    if (parsed.users) {
                        parsed.users.forEach(u => {
                            if (!mergedUsers.find(mu => mu.id === u.id)) {
                                mergedUsers.push(u);
                            }
                        });
                    }
                    
                    state = { ...parsed, users: mergedUsers };
                    
                    // Sanitize any cached names from localStorage to ensure strictly simulated names
                    const nameMap = {
                        'founder1': { name: 'Friend One', avatar: 'https://ui-avatars.com/api/?name=Friend+One&background=275c6d&color=fff' },
                        'founder2': { name: 'Friend Two', avatar: 'https://ui-avatars.com/api/?name=Friend+Two&background=275c6d&color=fff' },
                        'u_sarah': { name: 'Friend Three', avatar: 'https://ui-avatars.com/api/?name=Friend+Three&background=f472b6&color=fff' },
                        'u_amine': { name: 'Friend Four', avatar: 'https://ui-avatars.com/api/?name=Friend+Four&background=60a5fa&color=fff' },
                        'u_yacine': { name: 'Friend Five', avatar: 'https://ui-avatars.com/api/?name=Friend+Five&background=fb923c&color=fff' },
                        'u_meriem': { name: 'Friend Six', avatar: 'https://ui-avatars.com/api/?name=Friend+Six&background=a78bfa&color=fff' },
                        'u_redha': { name: 'Friend Seven', avatar: 'https://ui-avatars.com/api/?name=Friend+Seven&background=ef4444&color=fff' }
                    };
                    if (state.users) {
                        state.users.forEach(u => {
                            if (nameMap[u.id]) {
                                u.name = nameMap[u.id].name;
                                u.avatar = nameMap[u.id].avatar;
                            }
                        });
                    }
                    if (state.posts) {
                        state.posts.forEach(p => {
                            if (nameMap[p.userId]) {
                                p.name = nameMap[p.userId].name;
                                p.avatar = nameMap[p.userId].avatar;
                            }
                            if (p.comments_list) {
                                p.comments_list.forEach(c => {
                                    if (nameMap[c.userId]) {
                                        c.name = nameMap[c.userId].name;
                                        c.avatar = nameMap[c.userId].avatar;
                                    }
                                });
                            }
                        });
                    }
                    if (typeof window !== 'undefined') window.state = state;
                    if (typeof globalThis !== 'undefined') globalThis.state = state;
                    
                    // Force update currentUser details if it's stored
                    if(state.currentUser && state.currentUser.id === 'current') {
                        // Ensure friends list is valid
                        if(!state.currentUser.friends || state.currentUser.friends.length === 0) {
                             state.currentUser.friends = ['founder1', 'founder2', 'u_sarah', 'u_amine'];
                        }
                    }
                    
                    if(!state.chats) state.chats = {};
                    if(!state.groups) state.groups = [
                        { id: 'g1', name: 'Algiers Devs', members: 45, icon: 'fa-code', bg: 'bg-blue-500/20', color: 'text-blue-400', created: 'Jan 2024', activity: 'Very Active', description: 'A place for developers in Algiers to connect, share resources, and collaborate on projects.' },
                        { id: 'g2', name: 'Gaming Squad', members: 12, icon: 'fa-gamepad', bg: 'bg-emerald-500/20', color: 'text-emerald-400', created: 'Mar 2023', activity: 'High', description: 'Daily Valorant, CS2, and FIFA sessions. All ranks welcome!' },
                        { id: 'g3', name: 'Uni Friends', members: 8, icon: 'fa-graduation-cap', bg: 'bg-purple-500/20', color: 'text-purple-400', created: 'Sep 2023', activity: 'Medium', description: 'Study group and project discussions for USTHB students.' }
                    ];

                    // Ensure showComments property exists on all posts
                    if (state.posts) {
                        state.posts.forEach(p => {
                            if (typeof p.showComments === 'undefined') p.showComments = false;
                            if (!p.comments_list) p.comments_list = [];
                            
                            // Migrate old likedByMe to new reactions system
                            if (p.likedByMe && state.currentUser) {
                                if (!p.reactions) p.reactions = {};
                                if (!p.reactions[state.currentUser.id]) {
                                    p.reactions[state.currentUser.id] = 'like';
                                }
                                // Remove old property
                                delete p.likedByMe;
                            }
                            // Ensure likes count is based on reactions
                            if (p.reactions) {
                                p.likes = Object.keys(p.reactions).length;
                            } else {
                                p.reactions = {};
                                p.likes = p.likes || 0;
                            }
                        });
                    }

                } catch(e) { console.error(e); }
            }
            // Generate mock users if not enough
            generateMoreUsers();
        }

        // --- ACHIEVEMENTS SYSTEM ---
        const ACHIEVEMENTS = [
            { id: 'first_post', name: 'First Post', icon: 'fa-pen', tier: 'bronze', description: 'Created your first post', condition: (user, state) => state.posts.filter(p => p.userId === user.id).length >= 1 },
            { id: '100_likes', name: 'Popular', icon: 'fa-heart', tier: 'bronze', description: 'Received 100 total likes', condition: (user, state) => (user.likes || 0) >= 100 },
            { id: '500_likes', name: 'Influencer', icon: 'fa-star', tier: 'silver', description: 'Received 500 total likes', condition: (user, state) => (user.likes || 0) >= 500 },
            { id: '1000_likes', name: 'Legend', icon: 'fa-trophy', tier: 'gold', description: 'Received 1000 total likes', condition: (user, state) => (user.likes || 0) >= 1000 },
            { id: 'first_follow', name: 'Getting Known', icon: 'fa-user-plus', tier: 'bronze', description: 'Got your first follower', condition: (user, state) => (user.followers || 0) >= 1 },
            { id: '100_followers', name: 'Popular Person', icon: 'fa-users', tier: 'silver', description: 'Reached 100 followers', condition: (user, state) => (user.followers || 0) >= 100 },
            { id: '500_followers', name: 'Celebrity', icon: 'fa-crown', tier: 'gold', description: 'Reached 500 followers', condition: (user, state) => (user.followers || 0) >= 500 },
            { id: 'community_join', name: 'Team Player', icon: 'fa-people-group', tier: 'bronze', description: 'Joined your first community', condition: (user, state) => (user.interests || []).length >= 1 },
            { id: '5_communities', name: 'Social Butterfly', icon: 'fa-rectangle-list', tier: 'silver', description: 'Joined 5 communities', condition: (user, state) => (user.interests || []).length >= 5 },
            { id: 'verified', name: 'Verified', icon: 'fa-circle-check', tier: 'platinum', description: 'Received verified badge', condition: (user, state) => user.verified === true },
            { id: 'first_comment', name: 'Voice Heard', icon: 'fa-comment', tier: 'bronze', description: 'Made your first comment', condition: (user, state) => state.posts.some(p => p.comments_list && p.comments_list.some(c => c.userId === user.id)) },
            { id: 'event_rsvp', name: 'Event Goer', icon: 'fa-calendar-check', tier: 'bronze', description: 'RSVPed to your first event', condition: (user, state) => state.events && state.events.some(e => e.attendees && e.attendees.includes(user.id)) }
        ];

        // Check and unlock achievements for user
        function checkAchievements(user) {
            if (!state.userAchievements) state.userAchievements = {};
            if (!state.userAchievements[user.id]) state.userAchievements[user.id] = [];

            const unlocked = state.userAchievements[user.id];
            let newAchievements = 0;

            ACHIEVEMENTS.forEach(achievement => {
                if (!unlocked.includes(achievement.id) && achievement.condition(user, state)) {
                    unlocked.push(achievement.id);
                    newAchievements++;
                    // Show notification for new achievement
                    setTimeout(() => {
                        showNotification(`🏆 Achievement Unlocked: ${achievement.name}!`, 'success', 5000, {
                            isAchievement: true,
                            achievementName: achievement.name,
                            achievementIcon: achievement.icon,
                            achievementTier: achievement.tier
                        });
                    }, 1000);
                }
            });

            if (newAchievements > 0) {
                saveData();
            }

            return unlocked;
        }

        // Get user's achievements with progress
        function getUserAchievements(userId) {
            const user = findUser(userId);
            const unlocked = checkAchievements(user);

            return ACHIEVEMENTS.map(achievement => ({
                ...achievement,
                unlocked: unlocked.includes(achievement.id)
            }));
        }

        // Render achievements badge grid
        function renderAchievements(userId, containerId) {
            const container = document.getElementById(containerId);
            if (!container) return;

            const achievements = getUserAchievements(userId);

            container.innerHTML = achievements.map(badge => `
                <div class="badge-item ${badge.unlocked ? 'unlocked' : 'locked'}" title="${badge.description}">
                    <div class="badge-tooltip">${badge.description}</div>
                    <div class="badge-icon ${badge.tier}">
                        <i class="fa-solid ${badge.icon}"></i>
                    </div>
                    <div class="badge-name">${badge.name}</div>
                    ${!badge.unlocked ? '<div class="badge-progress">🔒 Locked</div>' : ''}
                </div>
            `).join('');
        }

        // --- HELPER: FIND USER ---
        function findUser(id) {
            if (id === 'current') return state.currentUser;
            let user = state.users.find(u => u.id === id);
            if (user) return user;
            const post = state.posts.find(p => p.userId === id);
            if (post) return { id: id, name: post.name, avatar: post.avatar, bio: 'Community Member', followers: 0, following: 0, likes: 0, joined: '2024' };
            // Simple mock for users not in list
            return { id: id, name: 'NeoChip Member', avatar: 'https://ui-avatars.com/api/?name=NeoChip+Member&background=275c6d&color=fff', bio: 'Community Member' };
        }

        // Global exposure for cross-file and modular access
        if (typeof window !== 'undefined') {
            window.state = state;
            window.communities = communities;
            window.findUser = findUser;
            window.getUserAchievements = getUserAchievements;
            window.renderAchievements = renderAchievements;
            window.saveData = saveData;
            window.loadData = loadData;
            if (typeof ACHIEVEMENTS !== 'undefined') window.ACHIEVEMENTS = ACHIEVEMENTS;
            if (typeof TEMPLATES !== 'undefined') window.TEMPLATES = TEMPLATES;
            if (typeof BADGE_DEFINITIONS !== 'undefined') window.BADGE_DEFINITIONS = BADGE_DEFINITIONS;
            if (typeof DEFAULT_BADGES !== 'undefined') window.DEFAULT_BADGES = DEFAULT_BADGES;
        }
        if (typeof globalThis !== 'undefined') {
            globalThis.state = state;
            globalThis.communities = communities;
            globalThis.findUser = findUser;
            globalThis.getUserAchievements = getUserAchievements;
            globalThis.renderAchievements = renderAchievements;
            globalThis.saveData = saveData;
            globalThis.loadData = loadData;
        }
    
