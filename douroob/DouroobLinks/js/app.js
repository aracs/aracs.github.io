        const OFFICIAL_LINKS_URL = 'https://aracs.github.io/Douroob/';
        const LOGO_URL = '../../assets/DouroobLinks/Douroob.png';

        // Multilingual Dictionary
        const i18n = {
            ar: {
                badgeCountry: "سوق أهراس • 41",
                navQr: "رمز QR",
                ministry: "تحت رعاية وزارة الشباب والرياضة",
                program: "برنامج القيادات الشبانية الجزائرية (DZ Young Leaders)",
                title: "دُروب - Douroob",
                subtitle: "ملتقى الكفاءات والمواهب الجزائرية",
                bio: "المنصة الوطنية المتكاملة للتشبيك المهني والاجتماعي وتبادل الخبرات بين شباب الجزائر في كافة المجالات.",
                
                // DourooBot Spotlight
                botTitle: "DourooBot • مساعد دروب الذكي",
                botBadge: "ذكاء اصطناعي تفاعلي",
                botDesc: "اسأل عن كل تفاصيل منصة دروب، نادي NeoChip، أو مبادرات القيادات الشبانية وسيجيبك المساعد فوراً وبذكاء فائق!",
                botStatus: "متصل الآن وجاهز للرد على جميع استفساراتك ⚡",
                botCta: "تحدث مع DourooBot",

                secApps: "المنصات والخدمات الرسمية",
                secSocial: "قنوات التواصل الاجتماعي",
                secContact: "التواصل المباشر والموقع",
                officialBadge: "الرئيسية",
                webTitle: "منصة دروب الرسمية",
                webDesc: "التطبيق الرقمي ومجتمعات الكفاءات والمواهب الجزائرية",
                webAction: "دخول",
                joinTitle: "انضم إلينا • Join Us",
                joinDesc: "التسجيل في برامج ومبادرات دروب",
                joinBadge: "مفتوح",
                pptTitle: "العرض التقديمي • Pitch Deck",
                pptDesc: "استعراض تفاعلي لرؤية وأهداف المشروع",
                ganttTitle: "خارطة الطريق • Gantt",
                ganttDesc: "الجدول الزمني ومراحل تنفيذ المبادرة",
                ichikawaTitle: "مخطط إيشيكاوا • Fishbone",
                ichikawaDesc: "تحليل الأسباب والآثار للمشروع",
                kanbanTitle: "لوحة كانبان • Kanban",
                kanbanDesc: "متابعة المهام والمراحل",
                saylTitle: "منصة SAYL • Young Leaders",
                saylDesc: "بوابة شباب سوق أهراس والحاضنة الإقليمية",
                instaTitle: "إنستغرام • Instagram",
                fbTitle: "فيسبوك • Facebook",
                tiktokTitle: "تيك توك • TikTok",
                waTitle: "واتساب • WhatsApp",
                phoneTitle: "اتصال مباشر • Call",
                tgTitle: "تيليجرام • Telegram",
                tgDesc: "محادثة فورية مباشرة",
                mailTitle: "البريد الإلكتروني • Email",
                mapTitle: "سوق أهراس • Map",
                mapDesc: "عرض المقر على خرائط Google",
                mapBadge: "خريطة",
                mapSecTitle: "الموقع والمقر الميداني",
                mapSecSubtitle: "سوق أهراس • الجزائر",
                btnNavigate: "الاتجاهات • Navigate To",
                btnOpenMap: "فتح الخريطة",
                badgeViewGps: "عرض الموقع على Google Maps",
                fixedQrLive: "الرابط الرسمي المباشر",
                fixedQrZoom: "تكبير الرمز",
                fixedQrTitle: "امسح بكاميرا الهاتف",
                fixedQrDesc: "افتح كاميرا هاتفك لتصفح جميع روابط ومنصات دروب فوراً 📱",
                fixedQrVisit: "زيارة الرابط",
                fixedQrCopy: "نسخ الرابط",
                fixedQrBadge: "الرابط الرسمي المعتمد • Douroob",
                qrTitle: "امسح لمشاركة الروابط",
                qrDesc: "شارك صفحة روابط دروب الرسمية بسهولة أو حمّلها كصورة",
                qrBtn: "نسخ الرابط المباشر",
                copiedToast: "تم نسخ رابط صفحة دروب بنجاح!",
                downloadHead: "خيارات تحميل الرمز (PNG)",
                btnDownSimple: "رمز نقي",
                btnDownPoster: "بطاقة مصممة",
                modalDownSimple: "تحميل رمز QR (شعار بالمنتصف)",
                modalDownPoster: "تحميل بطاقة مشاركة مصممة (Poster PNG)",
                waTooltip: "تواصل فوري عبر واتساب",
                toastGenerating: "جارٍ إنشاء صورة الرمز...",
                toastDownloaded: "تم تحميل الصورة بنجاح! 📥",
                langBtnLabel: "EN",
                devBy: 'تطوير: <a href="https://aracs.netlify.app" target="_blank" rel="noopener noreferrer" class="text-douroob-deep hover:text-douroob-gold font-bold transition">Aracs Technologies</a>',
                supervisor: 'بإشراف: <a href="https://neochip.oneapp.dev" target="_blank" rel="noopener noreferrer" class="text-douroob-deep hover:text-douroob-gold font-bold transition">نادي NeoChip</a>'
            },
            en: {
                badgeCountry: "Souk Ahras • 41",
                navQr: "QR Code",
                ministry: "Under the Ministry of Youth & Sports",
                program: "DZ Young Leaders Program (برنامج القيادات الشبانية)",
                title: "Douroob - دُروب",
                subtitle: "The Hub for Algerian Talents & Competencies",
                bio: "The integrated national platform for youth professional and social networking across all Algerian provinces.",
                
                // DourooBot Spotlight
                botTitle: "DourooBot • Smart AI Assistant",
                botBadge: "Interactive AI ChatBot",
                botDesc: "Ask anything about Douroob, NeoChip Club, or youth leadership programs — our AI answers intelligently and instantly!",
                botStatus: "Online now & ready to answer all your questions ⚡",
                botCta: "Chat with DourooBot",

                secApps: "Official Platforms & Ecosystem",
                secSocial: "Social Media Channels",
                secContact: "Direct Contact & Location",
                officialBadge: "Main Hub",
                webTitle: "Douroob Official Platform",
                webDesc: "Digital web application and youth communities",
                webAction: "Launch",
                joinTitle: "Join Us • Register",
                joinDesc: "Sign up for Douroob programs & initiatives",
                joinBadge: "Open",
                pptTitle: "Pitch Deck • Presentation",
                pptDesc: "Interactive presentation of project vision & roadmap",
                ganttTitle: "Gantt Roadmap",
                ganttDesc: "Timeline and project execution milestones",
                ichikawaTitle: "Ishikawa Diagram • Fishbone",
                ichikawaDesc: "Cause-and-effect analysis for the project",
                kanbanTitle: "Kanban Board",
                kanbanDesc: "Track tasks and workflow stages",
                saylTitle: "SAYL Platform • Young Leaders",
                saylDesc: "Regional incubator and youth leaders portal",
                instaTitle: "Instagram",
                fbTitle: "Facebook",
                tiktokTitle: "TikTok",
                waTitle: "WhatsApp Support",
                phoneTitle: "Direct Call",
                tgTitle: "Telegram Support",
                tgDesc: "Instant direct chat & updates",
                mailTitle: "Email Contact",
                mapTitle: "Souk Ahras • Map",
                mapDesc: "Show headquarters on Google Maps",
                mapBadge: "Map",
                mapSecTitle: "Headquarters & Field Location",
                mapSecSubtitle: "Souk Ahras • Algeria",
                btnNavigate: "Directions • Navigate To",
                btnOpenMap: "Open Map",
                badgeViewGps: "View on Google Maps",
                fixedQrLive: "Official Direct Link",
                fixedQrZoom: "Enlarge Code",
                fixedQrTitle: "Scan with Phone Camera",
                fixedQrDesc: "Open your phone camera to explore all Douroob links and platforms 📱",
                fixedQrVisit: "Visit Link",
                fixedQrCopy: "Copy Link",
                fixedQrBadge: "Official Verified Link • Douroob",
                qrTitle: "Scan to Share Links",
                qrDesc: "Scan code with your phone or download as high-res PNG image",
                qrBtn: "Copy Direct Link",
                copiedToast: "Douroob links page copied successfully!",
                downloadHead: "Download QR Options (PNG)",
                btnDownSimple: "Simple QR",
                btnDownPoster: "Branded Card",
                modalDownSimple: "Download Simple QR (Center Logo)",
                modalDownPoster: "Download Branded Card (Poster PNG)",
                waTooltip: "Direct Chat on WhatsApp",
                toastGenerating: "Generating image...",
                toastDownloaded: "Image downloaded successfully! 📥",
                langBtnLabel: "عربي",
                devBy: 'Developed by: <a href="https://aracs.netlify.app" target="_blank" rel="noopener noreferrer" class="text-douroob-deep hover:text-douroob-gold font-bold transition">Aracs Technologies</a>',
                supervisor: 'Supervised by: <a href="https://neochip.oneapp.dev" target="_blank" rel="noopener noreferrer" class="text-douroob-deep hover:text-douroob-gold font-bold transition">NeoChip Club</a>'
            }
        };

        let currentLang = 'ar';

        function setLanguage(lang) {
            currentLang = lang;
            const html = document.documentElement;
            const dict = i18n[lang];

            if (lang === 'ar') {
                html.setAttribute('dir', 'rtl');
                html.setAttribute('lang', 'ar');
            } else {
                html.setAttribute('dir', 'ltr');
                html.setAttribute('lang', 'en');
            }

            // Directional Chevron Flipping
            document.querySelectorAll('.rtl-flip').forEach(el => {
                el.className = lang === 'ar' 
                    ? 'fa-solid fa-chevron-left text-xs text-slate-400 group-hover:text-douroob-gold group-hover:-translate-x-1 transition-transform rtl-flip' 
                    : 'fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-douroob-gold group-hover:translate-x-1 transition-transform rtl-flip';
            });

            // Update DOM Elements
            const badgeCountry = document.getElementById('txt-badge-country');
            const navQr = document.getElementById('nav-btn-qr');
            if (badgeCountry) badgeCountry.textContent = dict.badgeCountry;
            if (navQr) navQr.textContent = dict.navQr;

            document.getElementById('txt-ministry').textContent = dict.ministry;
            document.getElementById('txt-program').textContent = dict.program;
            document.getElementById('txt-title').textContent = dict.title;
            document.getElementById('txt-subtitle').textContent = dict.subtitle;
            document.getElementById('txt-bio').textContent = dict.bio;

            // DourooBot Spotlight texts
            const botTitle = document.getElementById('txt-bot-title');
            const botBadge = document.getElementById('txt-bot-badge');
            const botDesc = document.getElementById('txt-bot-desc');
            const botStatus = document.getElementById('txt-bot-status');
            const botCta = document.getElementById('txt-bot-cta');

            if (botTitle) botTitle.textContent = dict.botTitle;
            if (botBadge) botBadge.textContent = dict.botBadge;
            if (botDesc) botDesc.textContent = dict.botDesc;
            if (botStatus) botStatus.textContent = dict.botStatus;
            if (botCta) botCta.textContent = dict.botCta;

            // Section headers
            document.getElementById('sec-apps-title').textContent = dict.secApps;
            document.getElementById('sec-social-title').textContent = dict.secSocial;
            document.getElementById('sec-contact-title').textContent = dict.secContact;

            // Cards
            document.getElementById('badge-official').textContent = dict.officialBadge;
            document.getElementById('btn-web-title').textContent = dict.webTitle;
            document.getElementById('btn-web-desc').textContent = dict.webDesc;
            document.getElementById('btn-web-action').textContent = dict.webAction;

            document.getElementById('btn-join-title').textContent = dict.joinTitle;
            document.getElementById('btn-join-desc').textContent = dict.joinDesc;
            document.getElementById('badge-join').textContent = dict.joinBadge;

            document.getElementById('btn-ppt-title').textContent = dict.pptTitle;
            document.getElementById('btn-ppt-desc').textContent = dict.pptDesc;

            document.getElementById('btn-gantt-title').textContent = dict.ganttTitle;
            document.getElementById('btn-gantt-desc').textContent = dict.ganttDesc;

            const ichikawaTitle = document.getElementById('btn-ichikawa-title');
            if (ichikawaTitle) ichikawaTitle.textContent = dict.ichikawaTitle;
            const ichikawaDesc = document.getElementById('btn-ichikawa-desc');
            if (ichikawaDesc) ichikawaDesc.textContent = dict.ichikawaDesc;
            const kanbanTitle = document.getElementById('btn-kanban-title');
            if (kanbanTitle) kanbanTitle.textContent = dict.kanbanTitle;
            const kanbanDesc = document.getElementById('btn-kanban-desc');
            if (kanbanDesc) kanbanDesc.textContent = dict.kanbanDesc;

            document.getElementById('btn-sayl-title').textContent = dict.saylTitle;
            document.getElementById('btn-sayl-desc').textContent = dict.saylDesc;

            document.getElementById('btn-insta-title').textContent = dict.instaTitle;
            document.getElementById('btn-fb-title').textContent = dict.fbTitle;
            document.getElementById('btn-tiktok-title').textContent = dict.tiktokTitle;

            document.getElementById('btn-wa-title').textContent = dict.waTitle;
            document.getElementById('btn-phone-title').textContent = dict.phoneTitle;
            document.getElementById('btn-tg-title').textContent = dict.tgTitle;
            document.getElementById('btn-tg-desc').textContent = dict.tgDesc;
            document.getElementById('btn-mail-title').textContent = dict.mailTitle;

            document.getElementById('btn-map-title').textContent = dict.mapTitle;
            document.getElementById('btn-map-desc').textContent = dict.mapDesc;
            document.getElementById('badge-map').textContent = dict.mapBadge;

            // Bottom Map Section
            const mapSecTitle = document.getElementById('txt-map-sec-title');
            const mapSecSubtitle = document.getElementById('txt-map-sec-subtitle');
            const btnNavigate = document.getElementById('btn-navigate-text');
            const btnOpenMap = document.getElementById('btn-open-map-text');
            const badgeViewGps = document.getElementById('badge-view-gps');

            if (mapSecTitle) mapSecTitle.textContent = dict.mapSecTitle;
            if (mapSecSubtitle) mapSecSubtitle.textContent = dict.mapSecSubtitle;
            if (btnNavigate) btnNavigate.textContent = dict.btnNavigate;
            if (btnOpenMap) btnOpenMap.textContent = dict.btnOpenMap;
            if (badgeViewGps) badgeViewGps.textContent = dict.badgeViewGps;

            // Fixed Desktop Side Panel Texts
            const fixedLive = document.getElementById('txt-fixed-qr-live');
            const fixedZoom = document.getElementById('txt-fixed-qr-zoom');
            const fixedTitle = document.getElementById('txt-fixed-qr-title');
            const fixedDesc = document.getElementById('txt-fixed-qr-desc');
            const fixedVisit = document.getElementById('txt-fixed-qr-visit');
            const fixedCopy = document.getElementById('txt-fixed-qr-copy');
            const fixedBadge = document.getElementById('txt-fixed-qr-badge');

            if (fixedLive) fixedLive.textContent = dict.fixedQrLive;
            if (fixedZoom) fixedZoom.textContent = dict.fixedQrZoom;
            if (fixedTitle) fixedTitle.textContent = dict.fixedQrTitle;
            if (fixedDesc) fixedDesc.textContent = dict.fixedQrDesc;
            if (fixedVisit) fixedVisit.textContent = dict.fixedQrVisit;
            if (fixedCopy) fixedCopy.textContent = dict.fixedQrCopy;
            if (fixedBadge) fixedBadge.textContent = dict.fixedQrBadge;

            // Download Hub Texts
            const txtDownHead = document.getElementById('txt-download-head');
            const btnDownSimple = document.getElementById('txt-btn-down-simple');
            const btnDownPoster = document.getElementById('txt-btn-down-poster');
            const modalSimple = document.getElementById('modal-qr-btn-simple');
            const modalPoster = document.getElementById('modal-qr-btn-poster');
            const waTooltip = document.getElementById('txt-wa-tooltip');

            if (txtDownHead) txtDownHead.textContent = dict.downloadHead;
            if (btnDownSimple) btnDownSimple.textContent = dict.btnDownSimple;
            if (btnDownPoster) btnDownPoster.textContent = dict.btnDownPoster;
            if (modalSimple) modalSimple.textContent = dict.modalDownSimple;
            if (modalPoster) modalPoster.textContent = dict.modalDownPoster;
            if (waTooltip) waTooltip.textContent = dict.waTooltip;

            // Modal texts
            document.getElementById('modal-qr-title').textContent = dict.qrTitle;
            document.getElementById('modal-qr-desc').textContent = dict.qrDesc;
            document.getElementById('modal-qr-btn').textContent = dict.qrBtn;

            document.getElementById('txt-dev-by').innerHTML = dict.devBy;
            document.getElementById('txt-supervision').innerHTML = dict.supervisor;

            document.getElementById('lang-label').textContent = dict.langBtnLabel;
        }

        function toggleLanguage() {
            setLanguage(currentLang === 'ar' ? 'en' : 'ar');
        }

        // ========================================================
        // HIGH-RESOLUTION QR CODE CANVAS GENERATION & EXPORT
        // ========================================================
        
        // Helper: Generate clean QR canvas with high error correction (Level H)
        function generateRawQRCanvas(text, size) {
            const tempDiv = document.createElement('div');
            // QRCode.CorrectLevel.H provides 30% data redundancy, safe for center logos
            new QRCode(tempDiv, {
                text: text,
                width: size,
                height: size,
                colorDark: "#00365c",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
            return tempDiv.querySelector('canvas');
        }

        // Helper: Safe load logo with vector compass fallback
        function drawCenterLogo(ctx, cx, cy, radius, onDone) {
            const logo = new Image();
            logo.crossOrigin = "anonymous";
            
            const renderCircleBadge = () => {
                // Outer gold ring
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                ctx.fillStyle = "#ffffff";
                ctx.shadowColor = "rgba(11, 25, 62, 0.25)";
                ctx.shadowBlur = 12;
                ctx.fill();
                
                ctx.lineWidth = Math.max(3, radius * 0.1);
                ctx.strokeStyle = "#b2814a";
                ctx.stroke();
                ctx.restore();
            };

            const renderVectorFallback = () => {
                renderCircleBadge();
                ctx.save();
                // Compass icon
                ctx.fillStyle = "#00365c";
                ctx.font = `900 ${radius * 1.1}px 'Cairo', sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("د", cx, cy + 2);
                ctx.restore();
                if (onDone) onDone();
            };

            logo.onload = () => {
                renderCircleBadge();
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(logo, cx - radius + 4, cy - radius + 4, (radius - 4) * 2, (radius - 4) * 2);
                ctx.restore();
                if (onDone) onDone();
            };

            logo.onerror = renderVectorFallback;
            logo.src = LOGO_URL;
        }

        // Helper: Trigger PNG file download
        function triggerFileDownload(canvas, filename) {
            try {
                const dataUrl = canvas.toDataURL("image/png");
                const a = document.createElement('a');
                a.href = dataUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                showToast(i18n[currentLang].toastDownloaded);
            } catch (err) {
                // Fallback for strict iframe canvas taint
                canvas.toBlob(blob => {
                    if (!blob) return;
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    showToast(i18n[currentLang].toastDownloaded);
                }, 'image/png');
            }
        }

        // 1. Download Option A: Simple Scannable QR Code with Center Logo (1024x1024)
        function downloadSimpleQR() {
            showToast(i18n[currentLang].toastGenerating);
            const size = 1024;
            const padding = 70;
            const qrCanvasSize = size - padding * 2;

            const qrSrcCanvas = generateRawQRCanvas(OFFICIAL_LINKS_URL, qrCanvasSize);
            if (!qrSrcCanvas) return;

            const finalCanvas = document.createElement('canvas');
            finalCanvas.width = size;
            finalCanvas.height = size;
            const ctx = finalCanvas.getContext('2d');

            // Pure Crisp White Background
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, size, size);

            // Subtle Rounded Border Frame
            ctx.lineWidth = 14;
            ctx.strokeStyle = "#00365c";
            ctx.strokeRect(7, 7, size - 14, size - 14);

            // Inner Gold Accent Line
            ctx.lineWidth = 3;
            ctx.strokeStyle = "#b2814a";
            ctx.strokeRect(18, 18, size - 36, size - 36);

            // Draw QR code matrix
            ctx.drawImage(qrSrcCanvas, padding, padding, qrCanvasSize, qrCanvasSize);

            // Center Logo Placement (Radius ~ 110px)
            const cx = size / 2;
            const cy = size / 2;
            const logoRadius = Math.round(size * 0.11);

            drawCenterLogo(ctx, cx, cy, logoRadius, () => {
                triggerFileDownload(finalCanvas, 'Douroob-QR-Simple.png');
            });
        }

        // 2. Download Option B: Branded Poster Card PNG with Full Typography and Design (1080x1440)
        function downloadBrandedPoster() {
            showToast(i18n[currentLang].toastGenerating);
            const width = 1080;
            const height = 1440;

            const finalCanvas = document.createElement('canvas');
            finalCanvas.width = width;
            finalCanvas.height = height;
            const ctx = finalCanvas.getContext('2d');

            // Rich Brand Deep Gradient Background
            const bgGradient = ctx.createLinearGradient(0, 0, width, height);
            bgGradient.addColorStop(0, '#06132e');
            bgGradient.addColorStop(0.4, '#00365c');
            bgGradient.addColorStop(1, '#0b193e');
            ctx.fillStyle = bgGradient;
            ctx.fillRect(0, 0, width, height);

            // Ambient Glow Circles
            const glow1 = ctx.createRadialGradient(200, 200, 20, 200, 200, 450);
            glow1.addColorStop(0, 'rgba(178, 129, 74, 0.25)');
            glow1.addColorStop(1, 'transparent');
            ctx.fillStyle = glow1;
            ctx.fillRect(0, 0, width, height);

            const glow2 = ctx.createRadialGradient(880, 1100, 20, 880, 1100, 400);
            glow2.addColorStop(0, 'rgba(39, 92, 109, 0.3)');
            glow2.addColorStop(1, 'transparent');
            ctx.fillStyle = glow2;
            ctx.fillRect(0, 0, width, height);

            // Exterior Outer Border
            ctx.lineWidth = 4;
            ctx.strokeStyle = "rgba(178, 129, 74, 0.6)";
            ctx.strokeRect(30, 30, width - 60, height - 60);

            // Header Top Wilaya Badge
            ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
            ctx.beginPath();
            ctx.roundRect(width / 2 - 190, 65, 380, 44, 22);
            ctx.fill();
            ctx.strokeStyle = "rgba(178, 129, 74, 0.5)";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 20px 'Cairo', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(currentLang === 'ar' ? "سوق أهراس • 41 | الجزائر 🇩🇿" : "Souk Ahras • 41 | Algeria 🇩🇿", width / 2, 87);

            // Main Brand Title
            ctx.fillStyle = "#ffffff";
            ctx.font = "900 64px 'Cairo', sans-serif";
            ctx.fillText("دُروب - Douroob", width / 2, 170);

            // Gold Subtitle
            ctx.fillStyle = "#dcb17a";
            ctx.font = "bold 28px 'Cairo', sans-serif";
            ctx.fillText(currentLang === 'ar' ? "ملتقى الكفاءات والمواهب الجزائرية" : "The Hub for Algerian Talents & Competencies", width / 2, 225);

            // Institutional Endorsement
            ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
            ctx.font = "500 20px 'Cairo', sans-serif";
            ctx.fillText(currentLang === 'ar' ? "برعاية وزارة الشباب والرياضة • برنامج القيادات الشبانية (DZYL)" : "Under the Ministry of Youth & Sports • DZ Young Leaders Program", width / 2, 268);

            // Central White QR Container Card
            const cardX = 170;
            const cardY = 320;
            const cardW = 740;
            const cardH = 740;

            ctx.save();
            ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
            ctx.shadowBlur = 35;
            ctx.shadowOffsetY = 15;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.roundRect(cardX, cardY, cardW, cardH, 40);
            ctx.fill();
            ctx.restore();

            // Card Inner Double Border
            ctx.lineWidth = 6;
            ctx.strokeStyle = "#b2814a";
            ctx.stroke();

            // Render 590x590 QR inside White Card
            const qrSize = 590;
            const qrSrcCanvas = generateRawQRCanvas(OFFICIAL_LINKS_URL, qrSize);
            const qrOffsetX = cardX + (cardW - qrSize) / 2;
            const qrOffsetY = cardY + (cardH - qrSize) / 2;
            
            ctx.drawImage(qrSrcCanvas, qrOffsetX, qrOffsetY, qrSize, qrSize);

            // Central Logo on the QR code inside Card
            const cx = cardX + cardW / 2;
            const cy = cardY + cardH / 2;
            const logoRadius = 66;

            drawCenterLogo(ctx, cx, cy, logoRadius, () => {
                // Link Capsule Below QR Card
                const capY = 1115;
                ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
                ctx.beginPath();
                ctx.roundRect(width / 2 - 270, capY, 540, 64, 32);
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = "#b2814a";
                ctx.stroke();

                ctx.fillStyle = "#00365c";
                ctx.font = "900 24px 'Outfit', 'Cairo', sans-serif";
                ctx.fillText("🔗 aracs.github.io/Douroob", width / 2, capY + 34);

                // Call to Action
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 26px 'Cairo', sans-serif";
                ctx.fillText(currentLang === 'ar' ? "امسح بكاميرا هاتفك لتصفح جميع الروابط الرسمية 📱" : "Scan with your phone to explore all official links 📱", width / 2, 1235);

                // Separator Line
                ctx.lineWidth = 1;
                ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
                ctx.beginPath();
                ctx.moveTo(180, 1290);
                ctx.lineTo(width - 180, 1290);
                ctx.stroke();

                // Footer Developer & Supervision Credits
                ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
                ctx.font = "500 19px 'Cairo', sans-serif";
                ctx.fillText(currentLang === 'ar' ? "تطوير: Aracs Technologies   •   بإشراف: نادي NeoChip" : "Developed by: Aracs Technologies   •   Supervised by: NeoChip Club", width / 2, 1335);

                ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
                ctx.font = "400 15px 'Cairo', sans-serif";
                ctx.fillText("© 2026 دروب • Douroob Algeria. All rights reserved.", width / 2, 1375);

                triggerFileDownload(finalCanvas, 'Douroob-Links-Poster.png');
            });
        }

        // Copy URL Helper with Cross-Device Fallbacks
        function copyCurrentURL() {
            const urlToCopy = OFFICIAL_LINKS_URL;
            
            try {
                const tempInput = document.createElement('input');
                tempInput.value = urlToCopy;
                document.body.appendChild(tempInput);
                tempInput.select();
                tempInput.setSelectionRange(0, 99999);
                document.execCommand('copy');
                document.body.removeChild(tempInput);
                showToast(i18n[currentLang].copiedToast);
            } catch (err) {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(urlToCopy).then(() => {
                        showToast(i18n[currentLang].copiedToast);
                    }).catch(() => {
                        showToast(urlToCopy);
                    });
                } else {
                    showToast(i18n[currentLang].copiedToast);
                }
            }
        }

        // Show Non-Intrusive Toast Feedback
        let toastTimeout;
        function showToast(message) {
            const toast = document.getElementById('toast');
            const toastText = document.getElementById('toast-text');
            toastText.textContent = message;
            toast.classList.add('show');

            clearTimeout(toastTimeout);
            toastTimeout = setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }

        // Toggle QR Modal
        function toggleQRModal(show) {
            const modal = document.getElementById('qr-modal');
            const card = document.getElementById('qr-card');
            
            if (show) {
                modal.classList.remove('opacity-0', 'pointer-events-none');
                modal.classList.add('opacity-100', 'pointer-events-auto');
                card.classList.remove('scale-95');
                card.classList.add('scale-100');
            } else {
                modal.classList.remove('opacity-100', 'pointer-events-auto');
                modal.classList.add('opacity-0', 'pointer-events-none');
                card.classList.remove('scale-100');
                card.classList.add('scale-95');
            }
        }

        // Close Modal When Clicking Backdrop
        document.getElementById('qr-modal').addEventListener('click', function(e) {
            if (e.target === this) {
                toggleQRModal(false);
            }
        });

        // Logo Interaction
        function handleLogoClick() {
            showToast(currentLang === 'ar' ? "دُروب • ملتقى الشباب الجزائري 🇩🇿" : "Douroob • Algerian Youth Hub 🇩🇿");
        }

        window.addEventListener('DOMContentLoaded', () => {
            const encodedUrl = encodeURIComponent(OFFICIAL_LINKS_URL);
            const qrImg = document.getElementById('qr-image');
            const fixedSideQr = document.getElementById('fixed-side-qr');
            
            const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodedUrl}&color=00365c&bgcolor=ffffff&margin=4`;
            
            if (qrImg) qrImg.src = qrSrc;
            if (fixedSideQr) fixedSideQr.src = qrSrc;
        });
    
