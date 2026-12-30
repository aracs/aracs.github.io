export const SITE_URL = 'https://aracs.github.io/NewYear/';
export const SITE_ORIGIN = 'https://aracs.github.io';
export const SITE_BASE_PATH = '/NewYear';

export const SUPABASE_URL = 'https://ioxopuwfsaccimpfwhsu.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Ad8x4Ap0zZ-n1_JMP7ZPKg_Qr8khk_W';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlveG9wdXdmc2FjY2ltcGZ3aHN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2OTAyOTIsImV4cCI6MjExMDI2NjI5Mn0.P42r-rohQuy-gcjDktgdd_Z0lH6SDEtLIxgIfU_2Knw';
export const SUPABASE_API_KEY = SUPABASE_PUBLISHABLE_KEY || SUPABASE_ANON_KEY;
export const STORAGE_BUCKET = 'aracs-evidence';
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export const ALGORITHM_VERSION = 'ARACS-FAIRDRAW-SHA256-RS-V1';
export const COMPETITION_CODE = 'ARACS-NYC-2027';
export const COMPETITION_TIMEZONE = 'Africa/Algiers';
export const PARTICIPATION_PREFIX = 'ARACS-2027';

export const DEFAULT_DRAND_CONFIG = {
  network: 'quicknet',
  relayUrl: 'https://api.drand.sh',
  chainHash: '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971',
  publicKey:
    '83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a',
  schemeId: 'bls-unchained-g1-rfc9380',
  periodSeconds: 3,
  genesisTime: 1692803367,
};

export const OFFICIAL_CONTACT = {
  appName: 'ARACS FairDraw',
  campaignName: 'New Year Challenge 2027',
  companyName: 'Aracs Tech',
  partnerName: 'NeoChip Club',
  partnership: 'Aracs Tech X NeoChip Club',
  websiteDisplay: 'www.aracs.tech',
  websiteUrl: 'https://www.aracs.tech',
  partnerUrl: 'https://neochipclub.oneapp.dev',
  instagramHandle: '@aracstech',
  instagramUrl: 'https://www.instagram.com/aracstech/',
  phoneDisplay: '0550 0440 08',
  whatsappUrl: 'https://wa.me/213550044008',
  email: 'aracstechnologies@gmail.com',
  mailtoUrl: 'mailto:aracstechnologies@gmail.com',
  metaTitle: 'ARACS FairDraw | New Year Challenge 2027',
  metaDescriptionEn:
    'A transparent digital competition platform that gives innovative ideas an equal chance to become reality. Developed by @aracstech',
  metaDescriptionAr:
    'منصة رقمية لإدارة المسابقات بشفافية ومنح الأفكار المبتكرة فرصًا متساوية للتجسيد. Developed by @aracstech',
};

export const ASSETS = {
  logo: 'assets/images/logo.png',
  ogImage: `${SITE_URL}assets/images/og-image.png`,
  manifest: 'assets/manifest.webmanifest',
  i18n: (locale) => `assets/i18n/${locale}.json`,
};

export const PARTICIPANT_TYPES = ['STUDENT', 'ENTREPRENEUR', 'DEVELOPER', 'DESIGNER', 'RESEARCHER', 'INNOVATOR', 'OTHER'];
export const ENTRY_TYPES = ['INDIVIDUAL', 'TEAM'];
export const SOCIAL_PLATFORMS = ['INSTAGRAM', 'FACEBOOK', 'LINKEDIN', 'TIKTOK', 'X'];
export const PROJECT_CATEGORIES = ['WEBSITE', 'WEB_APP', 'MOBILE_APP', 'AI', 'IOT', 'SAAS', 'ECOMMERCE', 'DIGITAL_PLATFORM', 'OTHER'];
export const PROJECT_STAGES = ['IDEA', 'RESEARCH', 'DESIGN', 'EARLY_PROTOTYPE'];
export const EVIDENCE_TYPES = [
  'COMMENT_SCREENSHOT',
  'STORY_SCREENSHOT',
  'FOLLOW_SCREENSHOT',
  'LIKE_SCREENSHOT',
  'ADDITIONAL_EVIDENCE',
  'PROJECT_DOCUMENT',
  'PROJECT_SKETCH',
];
export const REJECTION_REASON_CODES = [
  'MISSING_FOLLOW',
  'MISSING_LIKE',
  'INSUFFICIENT_TAGS',
  'MISSING_STORY_SHARE',
  'MISSING_MENTION',
  'INVALID_EVIDENCE',
  'DUPLICATE_ENTRY',
  'NON_DIGITAL_IDEA',
  'UNCLEAR_PROBLEM',
  'OUT_OF_SCOPE',
  'UNAUTHORIZED_IDEA',
  'LATE_SUBMISSION',
  'INCOMPLETE_APPLICATION',
  'OTHER',
];

export const ALGERIAN_WILAYAS = [
  ['01', 'أدرار', 'Adrar'], ['02', 'الشلف', 'Chlef'], ['03', 'الأغواط', 'Laghouat'],
  ['04', 'أم البواقي', 'Oum El Bouaghi'], ['05', 'باتنة', 'Batna'], ['06', 'بجاية', 'Béjaïa'],
  ['07', 'بسكرة', 'Biskra'], ['08', 'بشار', 'Béchar'], ['09', 'البليدة', 'Blida'],
  ['10', 'البويرة', 'Bouira'], ['11', 'تمنراست', 'Tamanrasset'], ['12', 'تبسة', 'Tébessa'],
  ['13', 'تلمسان', 'Tlemcen'], ['14', 'تيارت', 'Tiaret'], ['15', 'تيزي وزو', 'Tizi Ouzou'],
  ['16', 'الجزائر', 'Algiers'], ['17', 'الجلفة', 'Djelfa'], ['18', 'جيجل', 'Jijel'],
  ['19', 'سطيف', 'Sétif'], ['20', 'سعيدة', 'Saïda'], ['21', 'سكيكدة', 'Skikda'],
  ['22', 'سيدي بلعباس', 'Sidi Bel Abbès'], ['23', 'عنابة', 'Annaba'], ['24', 'قالمة', 'Guelma'],
  ['25', 'قسنطينة', 'Constantine'], ['26', 'المدية', 'Médéa'], ['27', 'مستغانم', 'Mostaganem'],
  ['28', 'المسيلة', "M'Sila"], ['29', 'معسكر', 'Mascara'], ['30', 'ورقلة', 'Ouargla'],
  ['31', 'وهران', 'Oran'], ['32', 'البيض', 'El Bayadh'], ['33', 'إليزي', 'Illizi'],
  ['34', 'برج بوعريريج', 'Bordj Bou Arréridj'], ['35', 'بومرداس', 'Boumerdès'],
  ['36', 'الطارف', 'El Tarf'], ['37', 'تندوف', 'Tindouf'], ['38', 'تيسمسيلت', 'Tissemsilt'],
  ['39', 'الوادي', 'El Oued'], ['40', 'خنشلة', 'Khenchela'], ['41', 'سوق أهراس', 'Souk Ahras'],
  ['42', 'تيبازة', 'Tipaza'], ['43', 'ميلة', 'Mila'], ['44', 'عين الدفلى', 'Aïn Defla'],
  ['45', 'النعامة', 'Naâma'], ['46', 'عين تموشنت', 'Aïn Témouchent'], ['47', 'غرداية', 'Ghardaïa'],
  ['48', 'غليزان', 'Relizane'], ['49', 'تيميمون', 'Timimoun'], ['50', 'برج باجي مختار', 'Bordj Badji Mokhtar'],
  ['51', 'أولاد جلال', 'Ouled Djellal'], ['52', 'بني عباس', 'Béni Abbès'], ['53', 'عين صالح', 'In Salah'],
  ['54', 'عين قزام', 'In Guezzam'], ['55', 'توقرت', 'Touggourt'], ['56', 'جانت', 'Djanet'],
  ['57', 'المغير', "El M'Ghair"], ['58', 'المنيعة', 'El Meniaa'],
];
