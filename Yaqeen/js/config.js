/* Configuration, state, i18n translations and country data */

/* --- State & Config --- */
const API_URL = "https://nrbfewztwiocubqbhhwd.supabase.co/functions/v1/analyze";
const API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5yYmZld3p0d2lvY3VicWJoaHdkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM2NzEyNDksImV4cCI6MjA4OTI0NzI0OX0.whwqbZKEWXHesGwOwEW1df0mzlUR4aYh3G0SJb8dF5U";

let loadingInterval;
let attachments = { top: null, bottom: null };
let recTimers = { top: null, bottom: null };
let recSeconds = { top: 0, bottom: 0 };

/* --- Local Auth State --- */
let currentUser = null;
let isLoginMode = true;
let showingArchive = false;
let isSidebarCollapsed = false;
let currentRenameId = null;
let currentLang = 'en';
let dangerActionCallback = null;
let currentProfilePhoto = ""; // NEW: Track currently uploaded/loaded photo in modal

/* --- Trending State --- */
let currentTrendingScope = 'global';
const mockTrendingData = {
    global: [
        { id: "g1", source: "Reuters", time: "2 hours ago", claim: "Scientists discover new material that operates at room temperature superconductivity.", verdict: "debunked", upvotes: "14.2k", downvotes: "342", comments: 120 },
        { id: "g2", source: "TechCrunch", time: "5 hours ago", claim: "New AI model passes the bar exam with a score in the 90th percentile.", verdict: "verified", upvotes: "8.1k", downvotes: "120", comments: 45 },
        { id: "g3", source: "Social Media", time: "12 hours ago", claim: "Video shows UFO hovering over the Eiffel Tower during the Olympics.", verdict: "debunked", upvotes: "3.4k", downvotes: "8.9k", comments: 500 }
    ],
    local: [
        { id: "l1", source: "APS", time: "1 hour ago", claim: "New major desalination plant inaugurated in Oran to solve water crisis.", verdict: "verified", upvotes: "1.2k", downvotes: "15", comments: 88 },
        { id: "l2", source: "Local News", time: "3 hours ago", claim: "Heavy snow covers the Sahara desert dunes near Ouargla.", verdict: "verified", upvotes: "5.5k", downvotes: "40", comments: 210 },
        { id: "l3", source: "Social Media", time: "8 hours ago", claim: "Algerian national football team disqualified from upcoming tournament due to late paperwork.", verdict: "debunked", upvotes: "200", downvotes: "12.4k", comments: 850 }
    ]
};

/* --- DOM Elements --- */
const els = {
    mainContent: document.getElementById('main-content'),
    inputSection: document.getElementById('input-section'),
    promptInput: document.getElementById('prompt-input'),
    analyzeBtn: document.getElementById('analyze-btn'),
    btnText: document.getElementById('btn-text'),
    btnIcon: document.getElementById('btn-icon'),
    loadingArea: document.getElementById('loading-area'),
    loadingText: document.getElementById('loading-text'),
    resultsPanel: document.getElementById('results-panel'),
    errorBanner: document.getElementById('error-banner'),
    
    // Result Elements
    verdictBanner: document.getElementById('verdict-banner'),
    verdictTitle: document.getElementById('verdict-title'),
    trustScoreVal: document.getElementById('trust-score-val'),
    trustBar: document.getElementById('trust-bar'),
    confidenceVal: document.getElementById('confidence-val'),
    confidenceBar: document.getElementById('confidence-bar'),
    referencesVal: document.getElementById('references-val'),
    analysisDetails: document.getElementById('analysis-details'),
    sourcesList: document.getElementById('sources-list'),
    sourcesCount: document.getElementById('sources-count'),
    
    // Layout & Navigation
    sidebar: document.getElementById('sidebar'),
    historyList: document.getElementById('history-list'),
    authBtnText: document.getElementById('auth-btn-text'),
    navGreeting: document.getElementById('nav-greeting'),
    
    // Auth Modal
    authModal: document.getElementById('auth-modal'),
    modalTitle: document.getElementById('modal-title'),
    authUsername: document.getElementById('auth-username'),
    authPassword: document.getElementById('auth-password'),
    authSubmitBtn: document.getElementById('auth-submit-btn'),
    authToggleText: document.getElementById('auth-toggle-text'),
    formError: document.getElementById('form-error'),

    // Profile Modal
    profileModal: document.getElementById('profile-modal'),
    profileFullname: document.getElementById('profile-fullname'),
    profileUsername: document.getElementById('profile-username'),
    profileEmail: document.getElementById('profile-email'),
    profilePhoneCode: document.getElementById('profile-phone-code'),
    profilePhone: document.getElementById('profile-phone'),
    profileCurrentPassword: document.getElementById('profile-current-password'),
    profileNewPassword: document.getElementById('profile-new-password'),
    
    // New Setting Modals
    preferencesModal: document.getElementById('preferences-modal'),
    dataModal: document.getElementById('data-modal'),

    // Rename Modal
    renameModal: document.getElementById('rename-modal'),
    renameInput: document.getElementById('rename-input'),
    
    // Danger Modal
    dangerModal: document.getElementById('danger-modal'),
    dangerModalTitle: document.getElementById('danger-modal-title'),
    dangerModalDesc: document.getElementById('danger-modal-desc'),
    dangerModalConfirm: document.getElementById('danger-modal-confirm'),
    dangerModalOptions: document.getElementById('danger-modal-options'),
    dangerDownloadCheck: document.getElementById('danger-download-check')
};

/* --- Internationalization (i18n) Dictionary --- */
const i18n = {
    en: {
        input_placeholder: "Enter claim, paste a link, or drop a file...",
        hero_title: "Navigate the Noise.",
        hero_sub: "Paste a news article, headline, link, or claim. We'll check it.",
        analyze_btn: "Analyze Claim",
        slogan: "Navigate the Noise",
        powered_by: "Powered by live web search + AI reasoning",
        log_title: "Intelligence Log",
        archived_logs: "Archived Logs",
        search_log: "Search logs...",
        export_card: "Export Verdict Card",
        agents_investigating: "agents investigating",
        hot: "HOT",
        manage_profile: "Manage Profile",
        app_settings: "Preferences & Data",
        agent_menu: "Agent Menu",
        logout_sys: "Logout Systems",
        logout_title: "Confirm Logout",
        logout_desc: "Are you sure you want to log out of the agent system?",
        logout_confirm: "Log Out",
        settings_btn: "System Settings",
        check_another: "Check Another Claim",
        analyze_new: "Analyze New Claim",
        back_top: "Back to Top",
        sys_data: "System & Data",
        pref_sec: "Preferences",
        data_sec: "Data Management",
        danger_sec: "Danger Zone",
        lang_label: "UI Language",
        toggle_theme: "Toggle Light/Dark Theme",
        export_json: "Export Databank (JSON)",
        export_csv: "Export Databank (CSV)",
        clear_log: "Clear Log",
        delete_agent: "Delete Agent",
        profile_settings: "Profile Settings",
        save_changes: "Save Changes",
        curr_pass: "Current Passcode",
        new_pass: "New Passcode",
        phone_label: "Phone Number",
        signin_btn: "Sign In",
        score_trust: "Trust Score",
        score_confidence: "Confidence",
        score_ref: "References",
        title_reasoning: "AI Reasoning",
        title_sources: "Sources Checked",
        error_banner: "Analysis failed. Please try again.",
        msg_scanning: "Scanning global databanks...",
        msg_cross: "Cross-referencing primary sources...",
        msg_cred: "Analyzing linguistic credibility...",
        msg_bias: "Detecting potential bias patterns...",
        msg_verdict: "Preparing final verdict...",
        secure_conn: "Secure Analysis",
        stop_rec: "Stop",
        voice_note: "Voice_Note",
        msg_sec_link: "Scanning link for malicious payloads...",
        msg_sec_safe: "Link secured. Parsing destination content...",
        msg_media_img: "Running visual analysis and OCR...",
        msg_media_audio: "Transcribing media to text...",
        msg_media_pdf: "Parsing document structure...",
        msg_media_extract: "Extracting file metadata...",
        auth_required_media: "Agent authentication required for media uploads.",
        auth_required_audio: "Agent authentication required for voice notes.",
        download_before_del: "Download as PDF before deleting",
        del_record_title: "Delete Record?",
        del_record_desc: "This action cannot be undone. This intelligence record will be permanently wiped.",
        del_record_confirm: "Delete",
        tab_analysis: "Analysis Engine",
        tab_trending: "Trending Radar",
        trend_header: "Trending Intel",
        trend_locked_title: "Agent Access Required",
        trend_locked_desc: "You must be logged in to a valid Agent profile to access the global intelligence radar.",
        filter_global: "Global",
        filter_local: "Algeria",
        lbl_verified: "VERIFIED",
        lbl_debunked: "DEBUNKED",
        lbl_uncertain: "UNCERTAIN",
        lbl_corroborate: "Corroborate",
        lbl_dispute: "Dispute",
        lbl_comment: "Intel Log",
        lbl_share: "Share",
        ph_comment: "Add your intelligence...",
        lbl_reply: "Reply",
        toast_copied: "Link copied to clipboard:"
    },
    ar: {
        input_placeholder: "أدخل ادعاء، رابط، أو أرفق ملفاً...",
        hero_title: "تجاوز الضجيج.",
        hero_sub: "ضع مقالاً إخبارياً، عنواناً، رابطاً، أو ادعاءً. سنتحقق منه.",
        analyze_btn: "تحليل الادعاء",
        slogan: "تجاوز الضجيج",
        powered_by: "يعمل بالبحث المباشر + الذكاء الاصطناعي",
        log_title: "سجل الاستخبارات",
        archived_logs: "السجلات المؤرشفة",
        search_log: "البحث في السجلات...",
        export_card: "تصدير بطاقة الحكم",
        agents_investigating: "عملاء يحققون حالياً",
        hot: "ساخن",
        manage_profile: "إدارة الحساب",
        app_settings: "التفضيلات والبيانات",
        agent_menu: "قائمة العميل",
        logout_sys: "تسجيل الخروج",
        logout_title: "تأكيد الخروج",
        logout_desc: "هل أنت متأكد أنك تريد تسجيل الخروج من نظام العملاء؟",
        logout_confirm: "تسجيل الخروج",
        settings_btn: "إعدادات النظام",
        check_another: "تحقق من ادعاء آخر",
        analyze_new: "تحليل ادعاء جديد",
        back_top: "العودة للأعلى",
        sys_data: "النظام والبيانات",
        pref_sec: "التفضيلات",
        data_sec: "إدارة البيانات",
        danger_sec: "منطقة الخطر",
        lang_label: "لغة الواجهة (UI Language)",
        toggle_theme: "تبديل المظهر (فاتح/داكن)",
        export_json: "تصدير البيانات (JSON)",
        export_csv: "تصدير البيانات (CSV)",
        clear_log: "مسح السجل بالكامل",
        delete_agent: "حذف الحساب",
        profile_settings: "إعدادات الحساب",
        save_changes: "حفظ التغييرات",
        curr_pass: "رمز المرور الحالي",
        new_pass: "رمز المرور الجديد",
        phone_label: "رقم الهاتف",
        signin_btn: "تسجيل الدخول",
        score_trust: "مستوى الموثوقية",
        score_confidence: "نسبة الثقة",
        score_ref: "المصادر المرجعية",
        title_reasoning: "تحليل الذكاء الاصطناعي",
        title_sources: "المصادر التي تم فحصها",
        error_banner: "فشل التحليل. يرجى المحاولة مرة أخرى.",
        msg_scanning: "جارٍ مسح قواعد البيانات العالمية...",
        msg_cross: "مراجعة المصادر الأساسية...",
        msg_cred: "تحليل المصداقية اللغوية...",
        msg_bias: "اكتشاف أنماط التحيز المحتملة...",
        msg_verdict: "إعداد الحكم النهائي...",
        secure_conn: "تحليل آمن",
        stop_rec: "إيقاف",
        voice_note: "ملاحظة_صوتية",
        msg_sec_link: "فحص الرابط بحثاً عن برمجيات خبيثة...",
        msg_sec_safe: "الرابط آمن. استخراج المحتوى...",
        msg_media_img: "تشغيل التحليل البصري واستخراج النص...",
        msg_media_audio: "تحويل الصوت إلى نص...",
        msg_media_pdf: "تحليل بنية المستند...",
        msg_media_extract: "استخراج البيانات الوصفية للملف...",
        auth_required_media: "مصادقة العميل مطلوبة لتحميل الوسائط.",
        auth_required_audio: "مصادقة العميل مطلوبة للملاحظات الصوتية.",
        download_before_del: "تنزيل كملف PDF قبل الحذف",
        del_record_title: "حذف السجل؟",
        del_record_desc: "لا يمكن التراجع عن هذا الإجراء. سيتم مسح سجل الاستخبارات هذا نهائيًا.",
        del_record_confirm: "حذف",
        tab_analysis: "محرك التحليل",
        tab_trending: "رادار التريند",
        trend_header: "أخبار رائجة",
        trend_locked_title: "تصريح العميل مطلوب",
        trend_locked_desc: "يجب عليك تسجيل الدخول لملف تعريف عميل صالح للوصول إلى رادار الاستخبارات العالمي.",
        filter_global: "عالمي",
        filter_local: "الجزائر",
        lbl_verified: "تم التحقق",
        lbl_debunked: "تم الدحض",
        lbl_uncertain: "غير مؤكد",
        lbl_corroborate: "تأكيد",
        lbl_dispute: "دحض",
        lbl_comment: "سجل الآراء",
        lbl_share: "مشاركة",
        ph_comment: "أضف معلوماتك...",
        lbl_reply: "رد",
        toast_copied: "تم نسخ الرابط:"
    },
    fr: {
        input_placeholder: "Entrez une affirmation, un lien, ou joignez un fichier...",
        hero_title: "Naviguez dans le Bruit.",
        hero_sub: "Collez un article, un titre, un lien ou une affirmation.",
        analyze_btn: "Analyser l'affirmation",
        slogan: "Naviguez dans le Bruit",
        powered_by: "Propulsé par la recherche Web + l'IA",
        log_title: "Journal d'Intelligence",
        archived_logs: "Journaux Archivés",
        search_log: "Rechercher dans le journal...",
        export_card: "Exporter la carte de verdict",
        agents_investigating: "agents enquêtent",
        hot: "CHAUD",
        manage_profile: "Gérer le profil",
        app_settings: "Préférences et Données",
        agent_menu: "Menu de l'agent",
        logout_sys: "Se déconnecter",
        logout_title: "Confirmer la déconnexion",
        logout_desc: "Êtes-vous sûr de vouloir vous déconnecter du système agent ?",
        logout_confirm: "Déconnexion",
        settings_btn: "Paramètres du Système",
        check_another: "Vérifier une autre affirmation",
        analyze_new: "Analyser la nouvelle affirmation",
        back_top: "Retour en haut",
        sys_data: "Système et Données",
        pref_sec: "Préférences",
        data_sec: "Gestion des Données",
        danger_sec: "Zone de Danger",
        lang_label: "Langue de l'interface",
        toggle_theme: "Basculer le thème (Clair/Sombre)",
        export_json: "Exporter (JSON)",
        export_csv: "Exporter (CSV)",
        clear_log: "Effacer le journal",
        delete_agent: "Supprimer l'agent",
        profile_settings: "Paramètres du profil",
        save_changes: "Enregistrer",
        curr_pass: "Code actuel",
        new_pass: "Nouveau code",
        phone_label: "Numéro de téléphone",
        signin_btn: "Se connecter",
        score_trust: "Score de confiance",
        score_confidence: "Certitude",
        score_ref: "Références",
        title_reasoning: "Raisonnement de l'IA",
        title_sources: "Sources vérifiées",
        error_banner: "L'analyse a échoué. Veuillez réessayer.",
        msg_scanning: "Analyse des banques de données...",
        msg_cross: "Vérification des sources primaires...",
        msg_cred: "Analyse de la crédibilité linguistique...",
        msg_bias: "Détection des biais potentiels...",
        msg_verdict: "Préparation du verdict final...",
        secure_conn: "Analyse Sécurisée",
        stop_rec: "Arrêter",
        voice_note: "Note_Vocale",
        msg_sec_link: "Recherche de charges malveillantes sur le lien...",
        msg_sec_safe: "Lien sécurisé. Extraction du contenu...",
        msg_media_img: "Analyse visuelle et OCR en cours...",
        msg_media_audio: "Transcription de l'audio en texte...",
        msg_media_pdf: "Analyse de la structure du document...",
        msg_media_extract: "Extraction des métadonnées du fichier...",
        auth_required_media: "Authentification requise pour les médias.",
        auth_required_audio: "Authentification requise pour les notes vocales.",
        download_before_del: "Télécharger en PDF avant suppression",
        del_record_title: "Supprimer le document ?",
        del_record_desc: "Cette action est irréversible. Ce document d'intelligence sera définitivement effacé.",
        del_record_confirm: "Supprimer",
        tab_analysis: "Moteur d'Analyse",
        tab_trending: "Radar des Tendances",
        trend_header: "Tendances Intel",
        trend_locked_title: "Accès Agent Requis",
        trend_locked_desc: "Vous devez être connecté à un profil Agent valide pour accéder au radar d'intelligence global.",
        filter_global: "Mondial",
        filter_local: "Algérie",
        lbl_verified: "VÉRIFIÉ",
        lbl_debunked: "DÉMENTI",
        lbl_uncertain: "INCERTAIN",
        lbl_corroborate: "Corroborer",
        lbl_dispute: "Contester",
        lbl_comment: "Journal d'Intel",
        lbl_share: "Partager",
        ph_comment: "Ajoutez vos informations...",
        lbl_reply: "Répondre",
        toast_copied: "Lien copié :"
    }
};

function getDynamicLoadingMessages(prompt, attachment) {
    let msgs = [];
    const isUrl = /(https?:\/\/[^\s]+)/g.test(prompt);
    
    if (isUrl) {
        msgs.push(i18n[currentLang].msg_sec_link);
        msgs.push(i18n[currentLang].msg_sec_safe);
    }
    
    if (attachment) {
        const type = attachment.type || '';
        const name = attachment.name || '';
        
        if (type.startsWith('image/')) {
            msgs.push(i18n[currentLang].msg_media_img);
        } else if (type.startsWith('video/') || type.startsWith('audio/') || name.endsWith('.wav')) {
            msgs.push(i18n[currentLang].msg_media_audio);
        } else if (type === 'application/pdf' || name.endsWith('.pdf')) {
            msgs.push(i18n[currentLang].msg_media_pdf);
        } else {
            msgs.push(i18n[currentLang].msg_media_extract);
        }
    }
    
    msgs.push(
        i18n[currentLang].msg_scanning,
        i18n[currentLang].msg_cross,
        i18n[currentLang].msg_cred,
        i18n[currentLang].msg_bias,
        i18n[currentLang].msg_verdict
    );
    
    return msgs;
}

/* --- Countries Data for Phone Prefixes --- */
const countryData = [
    { id: "DZ", code: "+213", name: "Algeria" },
    { id: "AF", code: "+93", name: "Afghanistan" },
    { id: "AL", code: "+355", name: "Albania" },
    { id: "AS", code: "+1", name: "American Samoa" },
    { id: "AD", code: "+376", name: "Andorra" },
    { id: "AO", code: "+244", name: "Angola" },
    { id: "AI", code: "+1", name: "Anguilla" },
    { id: "AG", code: "+1", name: "Antigua and Barbuda" },
    { id: "AR", code: "+54", name: "Argentina" },
    { id: "AM", code: "+374", name: "Armenia" },
    { id: "AW", code: "+297", name: "Aruba" },
    { id: "AU", code: "+61", name: "Australia" },
    { id: "AT", code: "+43", name: "Austria" },
    { id: "AZ", code: "+994", name: "Azerbaijan" },
    { id: "BS", code: "+1", name: "Bahamas" },
    { id: "BH", code: "+973", name: "Bahrain" },
    { id: "BD", code: "+880", name: "Bangladesh" },
    { id: "BB", code: "+1", name: "Barbados" },
    { id: "BY", code: "+375", name: "Belarus" },
    { id: "BE", code: "+32", name: "Belgium" },
    { id: "BZ", code: "+501", name: "Belize" },
    { id: "BJ", code: "+229", name: "Benin" },
    { id: "BM", code: "+1", name: "Bermuda" },
    { id: "BT", code: "+975", name: "Bhutan" },
    { id: "BO", code: "+591", name: "Bolivia" },
    { id: "BA", code: "+387", name: "Bosnia and Herzegovina" },
    { id: "BW", code: "+267", name: "Botswana" },
    { id: "BR", code: "+55", name: "Brazil" },
    { id: "BN", code: "+673", name: "Brunei" },
    { id: "BG", code: "+359", name: "Bulgaria" },
    { id: "BF", code: "+226", name: "Burkina Faso" },
    { id: "BI", code: "+257", name: "Burundi" },
    { id: "CV", code: "+238", name: "Cabo Verde" },
    { id: "KH", code: "+855", name: "Cambodia" },
    { id: "CM", code: "+237", name: "Cameroon" },
    { id: "CA", code: "+1", name: "Canada" },
    { id: "KY", code: "+1", name: "Cayman Islands" },
    { id: "CF", code: "+236", name: "Central African Republic" },
    { id: "TD", code: "+235", name: "Chad" },
    { id: "CL", code: "+56", name: "Chile" },
    { id: "CN", code: "+86", name: "China" },
    { id: "CO", code: "+57", name: "Colombia" },
    { id: "KM", code: "+269", name: "Comoros" },
    { id: "CG", code: "+242", name: "Congo" },
    { id: "CD", code: "+243", name: "Congo (DRC)" },
    { id: "CR", code: "+506", name: "Costa Rica" },
    { id: "HR", code: "+385", name: "Croatia" },
    { id: "CU", code: "+53", name: "Cuba" },
    { id: "CY", code: "+357", name: "Cyprus" },
    { id: "CZ", code: "+420", name: "Czechia" },
    { id: "DK", code: "+45", name: "Denmark" },
    { id: "DJ", code: "+253", name: "Djibouti" },
    { id: "DM", code: "+1", name: "Dominica" },
    { id: "DO", code: "+1", name: "Dominican Republic" },
    { id: "EC", code: "+593", name: "Ecuador" },
    { id: "EG", code: "+20", name: "Egypt" },
    { id: "SV", code: "+503", name: "El Salvador" },
    { id: "GQ", code: "+240", name: "Equatorial Guinea" },
    { id: "ER", code: "+291", name: "Eritrea" },
    { id: "EE", code: "+372", name: "Estonia" },
    { id: "SZ", code: "+268", name: "Eswatini" },
    { id: "ET", code: "+251", name: "Ethiopia" },
    { id: "FJ", code: "+679", name: "Fiji" },
    { id: "FI", code: "+358", name: "Finland" },
    { id: "FR", code: "+33", name: "France" },
    { id: "GA", code: "+241", name: "Gabon" },
    { id: "GM", code: "+220", name: "Gambia" },
    { id: "GE", code: "+995", name: "Georgia" },
    { id: "DE", code: "+49", name: "Germany" },
    { id: "GH", code: "+233", name: "Ghana" },
    { id: "GR", code: "+30", name: "Greece" },
    { id: "GD", code: "+1", name: "Grenada" },
    { id: "GT", code: "+502", name: "Guatemala" },
    { id: "GN", code: "+224", name: "Guinea" },
    { id: "GW", code: "+245", name: "Guinea-Bissau" },
    { id: "GY", code: "+592", name: "Guyana" },
    { id: "HT", code: "+509", name: "Haiti" },
    { id: "HN", code: "+504", name: "Honduras" },
    { id: "HK", code: "+852", name: "Hong Kong" },
    { id: "HU", code: "+36", name: "Hungary" },
    { id: "IS", code: "+354", name: "Iceland" },
    { id: "IN", code: "+91", name: "India" },
    { id: "ID", code: "+62", name: "Indonesia" },
    { id: "IR", code: "+98", name: "Iran" },
    { id: "IQ", code: "+964", name: "Iraq" },
    { id: "IE", code: "+353", name: "Ireland" },
    { id: "IT", code: "+39", name: "Italy" },
    { id: "JM", code: "+1", name: "Jamaica" },
    { id: "JP", code: "+81", name: "Japan" },
    { id: "JO", code: "+962", name: "Jordan" },
    { id: "KZ", code: "+7", name: "Kazakhstan" },
    { id: "KE", code: "+254", name: "Kenya" },
    { id: "KI", code: "+686", name: "Kiribati" },
    { id: "KP", code: "+850", name: "North Korea" },
    { id: "KR", code: "+82", name: "South Korea" },
    { id: "KW", code: "+965", name: "Kuwait" },
    { id: "KG", code: "+996", name: "Kyrgyzstan" },
    { id: "LA", code: "+856", name: "Laos" },
    { id: "LV", code: "+371", name: "Latvia" },
    { id: "LB", code: "+961", name: "Lebanon" },
    { id: "LS", code: "+266", name: "Lesotho" },
    { id: "LR", code: "+231", name: "Liberia" },
    { id: "LY", code: "+218", name: "Libya" },
    { id: "LI", code: "+423", name: "Liechtenstein" },
    { id: "LT", code: "+370", name: "Lithuania" },
    { id: "LU", code: "+352", name: "Luxembourg" },
    { id: "MO", code: "+853", name: "Macau" },
    { id: "MG", code: "+261", name: "Madagascar" },
    { id: "MW", code: "+265", name: "Malawi" },
    { id: "MY", code: "+60", name: "Malaysia" },
    { id: "MV", code: "+960", name: "Maldives" },
    { id: "ML", code: "+223", name: "Mali" },
    { id: "MT", code: "+356", name: "Malta" },
    { id: "MH", code: "+692", name: "Marshall Islands" },
    { id: "MR", code: "+212", name: "Morocco" },
    { id: "MU", code: "+230", name: "Mauritius" },
    { id: "MX", code: "+52", name: "Mexico" },
    { id: "FM", code: "+691", name: "Micronesia" },
    { id: "MD", code: "+373", name: "Moldova" },
    { id: "MC", code: "+377", name: "Monaco" },
    { id: "MN", code: "+976", name: "Mongolia" },
    { id: "ME", code: "+382", name: "Montenegro" },
    { id: "MZ", code: "+258", name: "Mozambique" },
    { id: "MM", code: "+95", name: "Myanmar" },
    { id: "NA", code: "+264", name: "Namibia" },
    { id: "NR", code: "+674", name: "Nauru" },
    { id: "NP", code: "+977", name: "Nepal" },
    { id: "NL", code: "+31", name: "Netherlands" },
    { id: "NZ", code: "+64", name: "New Zealand" },
    { id: "NI", code: "+505", name: "Nicaragua" },
    { id: "NE", code: "+227", name: "Niger" },
    { id: "NG", code: "+234", name: "Nigeria" },
    { id: "MK", code: "+389", name: "North Macedonia" },
    { id: "NO", code: "+47", name: "Norway" },
    { id: "OM", code: "+968", name: "Oman" },
    { id: "PK", code: "+92", name: "Pakistan" },
    { id: "PW", code: "+680", name: "Palau" },
    { id: "PS", code: "+970", name: "Palestine" },
    { id: "PA", code: "+507", name: "Panama" },
    { id: "PG", code: "+675", name: "Papua New Guinea" },
    { id: "PY", code: "+595", name: "Paraguay" },
    { id: "PE", code: "+51", name: "Peru" },
    { id: "PH", code: "+63", name: "Philippines" },
    { id: "PL", code: "+48", name: "Poland" },
    { id: "PT", code: "+351", name: "Portugal" },
    { id: "PR", code: "+1", name: "Puerto Rico" },
    { id: "QA", code: "+974", name: "Qatar" },
    { id: "RO", code: "+40", name: "Romania" },
    { id: "RU", code: "+7", name: "Russia" },
    { id: "RW", code: "+250", name: "Rwanda" },
    { id: "WS", code: "+685", name: "Samoa" },
    { id: "SM", code: "+378", name: "San Marino" },
    { id: "ST", code: "+239", name: "Sao Tome and Principe" },
    { id: "SA", code: "+966", name: "Saudi Arabia" },
    { id: "SN", code: "+221", name: "Senegal" },
    { id: "RS", code: "+381", name: "Serbia" },
    { id: "SC", code: "+248", name: "Seychelles" },
    { id: "SL", code: "+232", name: "Sierra Leone" },
    { id: "SG", code: "+65", name: "Singapore" },
    { id: "SK", code: "+421", name: "Slovakia" },
    { id: "SI", code: "+386", name: "Slovenia" },
    { id: "SB", code: "+677", name: "Solomon Islands" },
    { id: "SO", code: "+252", name: "Somalia" },
    { id: "ZA", code: "+27", name: "South Africa" },
    { id: "SS", code: "+211", name: "South Sudan" },
    { id: "ES", code: "+34", name: "Spain" },
    { id: "LK", code: "+94", name: "Sri Lanka" },
    { id: "SD", code: "+249", name: "Sudan" },
    { id: "SR", code: "+597", name: "Suriname" },
    { id: "SE", code: "+46", name: "Sweden" },
    { id: "CH", code: "+41", name: "Switzerland" },
    { id: "SY", code: "+963", name: "Syria" },
    { id: "TW", code: "+886", name: "Taiwan" },
    { id: "TJ", code: "+992", name: "Tajikistan" },
    { id: "TZ", code: "+255", name: "Tanzania" },
    { id: "TH", code: "+66", name: "Thailand" },
    { id: "TL", code: "+670", name: "Timor-Leste" },
    { id: "TG", code: "+228", name: "Togo" },
    { id: "TO", code: "+676", name: "Tonga" },
    { id: "TT", code: "+1", name: "Trinidad and Tobago" },
    { id: "TN", code: "+216", name: "Tunisia" },
    { id: "TR", code: "+90", name: "Turkey" },
    { id: "TM", code: "+993", name: "Turkmenistan" },
    { id: "TV", code: "+688", name: "Tuvalu" },
    { id: "UG", code: "+256", name: "Uganda" },
    { id: "UA", code: "+380", name: "Ukraine" },
    { id: "AE", code: "+971", name: "United Arab Emirates" },
    { id: "GB", code: "+44", name: "United Kingdom" },
    { id: "US", code: "+1", name: "United States" },
    { id: "UY", code: "+598", name: "Uruguay" },
    { id: "UZ", code: "+998", name: "Uzbekistan" },
    { id: "VU", code: "+678", name: "Vanuatu" },
    { id: "VE", code: "+58", name: "Venezuela" },
    { id: "VN", code: "+84", name: "Vietnam" },
    { id: "YE", code: "+967", name: "Yemen" },
    { id: "ZM", code: "+260", name: "Zambia" },
    { id: "ZW", code: "+263", name: "Zimbabwe" }
];

// Magically converts ISO country codes into Unicode Emoji flags
function getFlagEmoji(countryCode) {
    const codePoints = countryCode.toUpperCase().split('').map(char =>  127397 + char.charCodeAt());
    return String.fromCodePoint(...codePoints);
}

function populatePhonePrefixes() {
    const select = els.profilePhoneCode;
    if (!select) return;
    select.innerHTML = '';
    
    const sortedCountries = [...countryData].sort((a, b) => {
        if (a.id === 'DZ') return -1;
        if (b.id === 'DZ') return 1;
        const numA = parseInt(a.code.replace('+', ''), 10);
        const numB = parseInt(b.code.replace('+', ''), 10);
        if (numA === numB) return a.name.localeCompare(b.name);
        return numA - numB;
    });

    sortedCountries.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.code;
        opt.innerText = `${getFlagEmoji(c.id)} ${c.code} (${c.id})`;
        opt.title = c.name; 
        if (c.id === 'DZ') opt.selected = true;
        select.appendChild(opt);
    });
}
