/**
 * OAK Serinity SPA — Data layer
 *
 * Dynamically imports the connection SDK so the guest form keeps working
 * (in compressed local mode) even if the CDN or connection is unavailable.
 * Only public browser-safe credentials are used here.
 */
import {
  APP_URL,
  API_KEY,
  TABLE_NAME,
  STORAGE_BUCKET,
} from './config.js';

const clients = new Map();

export function isConfigured() {
  return Boolean(APP_URL && API_KEY);
}

export async function getClient({ persistent = false } = {}) {
  if (!isConfigured()) throw new Error('Connection is not configured');
  const key = persistent ? 'persistent' : 'ephemeral';
  if (!clients.has(key)) {
    clients.set(
      key,
      import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
        .then(({ createClient }) =>
          createClient(APP_URL, API_KEY, {
            auth: {
              persistSession: persistent,
              autoRefreshToken: persistent,
              detectSessionInUrl: false,
            },
            realtime: { params: { eventsPerSecond: 5 } },
          })
        )
        .catch((err) => {
          clients.delete(key);
          throw err;
        })
    );
  }
  return clients.get(key);
}

/** Sign in an authorized administrator with email + password */
export async function signIn(email, password) {
  const api = await getClient({ persistent: true });
  const { data, error } = await api.auth.signInWithPassword({
    email: String(email || '').trim(),
    password: String(password || ''),
  });
  if (error) throw error;
  return data.session;
}

export async function signOut() {
  const api = await getClient({ persistent: true });
  const { error } = await api.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const api = await getClient({ persistent: true });
  const { data } = await api.auth.getSession();
  return data.session || null;
}

/** Confirm the guestbook table is reachable with the signed-in session */
export async function checkConnection() {
  const api = await getClient({ persistent: true });
  const { error } = await api.from(TABLE_NAME).select('id', { count: 'exact', head: true });
  if (error) throw error;
  return true;
}

/** Upload one compressed JPEG and return its public URL */
export async function uploadCompressedPhoto(api, reference, photo) {
  const ext = 'jpg';
  const path = `feedback/${reference}/${photo.id}.${ext}`;
  const { error } = await api.storage
    .from(STORAGE_BUCKET)
    .upload(path, photo.blob, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });
  if (error) throw error;

  const { data } = api.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, storagePath: path };
}

/**
 * Persist a complete reflection + compressed photo files.
 * Photo upload failures are surfaced so we never silently lose souvenirs.
 */
export async function submitFeedback(entry, photos) {
  const api = await getClient();
  const reference = entry.id;

  const uploadedPhotos = [];
  const uploadedPaths = [];
  try {
    for (const photo of photos) {
      if (!photo.blob) {
        console.warn('Skipping photo without compressed binary:', photo.meta);
        continue;
      }
      const uploaded = await uploadCompressedPhoto(api, reference, photo);
      uploadedPaths.push(uploaded.storagePath);
      uploadedPhotos.push({
        id: photo.id,
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        caption: photo.caption || 'OAK Serinity',
        meta: photo.meta,
        bytes: photo.bytes,
        width: photo.width,
        height: photo.height,
      });
    }

    const row = {
      reference,
      submitted_at: entry.submittedAt,
      language: entry.language,
      guest_name: entry.guestName,
      visit_date: entry.visitDate,
      rituals: entry.rituals,
      overall_rating: entry.overallRating,
      overall_label: entry.overallLabel,
      return_intent: entry.returnIntent,
      service_ratings: entry.serviceRatings,
      average_detail_score: entry.averageDetailScore,
      note: entry.note,
      allow_showcase: entry.allowShowcase,
      souvenir_photos: uploadedPhotos,
    };

    // Guests have insert-only access; do not request a SELECT/returning clause.
    const { error } = await api.from(TABLE_NAME).insert(row);
    if (error) throw error;

    return {
      ...entry,
      source: 'cloud',
      souvenirPhotos: uploadedPhotos,
    };
  } catch (err) {
    // Don't leave orphaned files if the insert fails
    if (uploadedPaths.length) {
      const { error: cleanupError } = await api.storage
        .from(STORAGE_BUCKET)
        .remove(uploadedPaths);
      if (cleanupError) console.warn('Upload cleanup failed:', cleanupError);
    }
    throw err;
  }
}

/** Map a stored row into the shared entry shape used by the UI */
export function mapRowToEntry(row) {
  return {
    dbId: row.id,
    id: row.reference || String(row.id),
    submittedAt: row.submitted_at,
    language: row.language || 'en',
    guestName: row.guest_name || 'Anonymous Guest',
    visitDate: row.visit_date,
    rituals: Array.isArray(row.rituals) ? row.rituals : [],
    overallRating: row.overall_rating,
    overallLabel: row.overall_label || '',
    returnIntent: row.return_intent || null,
    serviceRatings: Array.isArray(row.service_ratings) ? row.service_ratings : [],
    averageDetailScore: row.average_detail_score,
    note: row.note || '',
    allowShowcase: Boolean(row.allow_showcase),
    souvenirPhotos: Array.isArray(row.souvenir_photos) ? row.souvenir_photos : [],
    source: 'cloud',
  };
}

/** Fetch all reflections, newest first (authorized session required) */
export async function fetchAllFeedback() {
  const api = await getClient({ persistent: true });
  const { data, error } = await api
    .from(TABLE_NAME)
    .select('*')
    .order('submitted_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data || []).map(mapRowToEntry);
}

/** Delete a reflection and all of its stored souvenir photos */
export async function deleteFeedback(entry) {
  const api = await getClient({ persistent: true });
  const paths = (entry.souvenirPhotos || [])
    .map((p) => p.storagePath)
    .filter(Boolean);

  if (paths.length) {
    const { error: storageError } = await api.storage
      .from(STORAGE_BUCKET)
      .remove(paths);
    if (storageError) console.warn('Storage cleanup warning:', storageError);
  }

  const key = entry.dbId ? 'id' : 'reference';
  const value = entry.dbId || entry.id;
  const { error } = await api.from(TABLE_NAME).delete().eq(key, value);
  if (error) throw error;
  return true;
}

/** Subscribe to live guestbook changes; returns an unsubscribe function */
export async function subscribeToFeedback(onChange) {
  const api = await getClient({ persistent: true });
  const channel = api
    .channel('oak-serinity-guestbook')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE_NAME },
      (payload) => onChange(payload)
    )
    .subscribe();

  return () => api.removeChannel(channel);
}
