/**
 * OAK Serinity SPA — Public client configuration
 * Browser-safe public credentials only.
 */

export const APP_URL = 'https://fdlbyjighjjnbpxhsrnf.supabase.co';
export const API_KEY = 'sb_publishable_8LmW3DXM1F7kTyGYMPrwTA_XhjnNm-O';

export const TABLE_NAME = 'guest_feedback';
export const STORAGE_BUCKET = 'souvenir-photos';

export const MAX_PHOTOS = 3;
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB source file limit
export const PHOTO_MAX_DIM = 1400;                // resize longest edge (px)
export const PHOTO_QUALITY = 0.78;                // JPEG compression quality
export const LOCAL_STORAGE_KEY = 'oak_serinity_spa_test_avis_v1';

export const RITUAL_MEDIA = {
  massage: {
    url: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=640&q=80',
    fallback: 'https://placehold.co/640x400/EAE4DA/2D2722?text=Oak+Massage',
  },
  hammam: {
    url: 'https://images.unsplash.com/photo-1631889993959-41b4e9c6e3c5?auto=format&fit=crop&w=640&q=80',
    fallback: 'https://placehold.co/640x400/EAE4DA/2D2722?text=Hammam',
  },
  facial: {
    url: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=640&q=80',
    fallback: 'https://placehold.co/640x400/E7ECE6/2D2722?text=Botanical+Facial',
  },
  thermal: {
    url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=640&q=80',
    fallback: 'https://placehold.co/640x400/EAE4DA/2D2722?text=Thermal+Pool',
  },
  couples: {
    url: 'https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?auto=format&fit=crop&w=640&q=80',
    fallback: 'https://placehold.co/640x400/F3EAE2/2D2722?text=Sanctuary+Suite',
  },
  lounge: {
    url: 'https://images.unsplash.com/photo-1601823984263-b87b59798b70?auto=format&fit=crop&w=640&q=80',
    fallback: 'https://placehold.co/640x400/E7ECE6/2D2722?text=Tea+Lounge',
  },
};

export const TEST_SOUVENIR_SCENES = [
  {
    id: 'tea-canvas',
    type: 'canvas',
    captionEn: 'Quiet tea after the ritual',
    captionFr: 'Tisane au salon calme',
    meta: 'oak-sanctuary-tea.jpg · Test Print',
  },
  {
    id: 'stone-suite',
    type: 'url',
    url: 'https://images.unsplash.com/photo-1631889993959-41b4e9c6e3c5?auto=format&fit=crop&w=900&q=85',
    fallback: 'https://placeplace.co/800x600/EAE4DA/2D2722?text=Thermal+Stone+Suite',
    captionEn: 'Warm limestone & steam',
    captionFr: 'Pierre chaude & vapeur',
    meta: 'oak-thermal-suite.jpg · Curated Test Photo',
  },
  {
    id: 'massage-glow',
    type: 'url',
    url: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=900&q=85',
    fallback: 'https://placehold.co/800x600/F3EAE2/2D2722?text=Evening+Massage+Glow',
    captionEn: 'Candlelight & eucalyptus oil',
    captionFr: 'Lueur de bougie & eucalyptus',
    meta: 'oak-candlelight-ritual.jpg · Curated Test Photo',
  },
];
