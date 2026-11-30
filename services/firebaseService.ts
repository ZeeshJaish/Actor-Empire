import { describeSessionSwitches, keepNoSwitches, keepSwitchDocument } from './remoteSwitches';
import { Capacitor } from '@capacitor/core';
import { FirebaseAnalytics } from '@capacitor-firebase/analytics';
import { FirebaseCrashlytics } from '@capacitor-firebase/crashlytics';
import { FirebaseMessaging } from '@capacitor-firebase/messaging';
import { FirebasePerformance } from '@capacitor-firebase/performance';
import { PushRegistration, type PushPermission, type PushRegistrationStatus } from './pushRegistration';
import { APP_DISPLAY_VERSION } from './appVersion';
import { Player } from '../types';
import { getAwardEligibilityDiagnostics } from './awardLogic';

let firebaseBootstrapped = false;
let firebaseAuthBootstrapped = false;
let firebasePushBootstrapPromise: Promise<FirebasePushStatus> | null = null;
let firebasePushListenerInstallPromise: Promise<void> | null = null;
let pushRegistration: PushRegistration | null = null;
let lastReportedPushTokenTail: string | null = null;
let firebaseAuthUserId: string | null = null;
export type FirebaseAuthStatus = {
  state: 'idle' | 'web_skipped' | 'starting' | 'ready' | 'signed_out' | 'failed';
  userId: string | null;
  isNative: boolean;
  error?: string;
};
export type FirebasePushPermissionState = PushPermission;
export type FirebasePushStatus = PushRegistrationStatus;
let firebaseAuthStatus: FirebaseAuthStatus = {
  state: Capacitor.isNativePlatform() ? 'idle' : 'web_skipped',
  userId: null,
  isNative: Capacitor.isNativePlatform(),
};
let firebasePushStatus: FirebasePushStatus = {
  state: Capacitor.isNativePlatform() ? 'not_requested' : 'web_skipped',
  tokenTail: null,
  isNative: Capacitor.isNativePlatform(),
};
const firebaseAuthStatusListeners = new Set<(status: FirebaseAuthStatus) => void>();
const firebasePushStatusListeners = new Set<(status: FirebasePushStatus) => void>();
const activeTraceStarts = new Map<string, Promise<boolean>>();
const stoppingTraceNames = new Set<string>();
const RESERVED_ANALYTICS_PREFIXES = ['firebase_', 'google_', 'ga_'];
const checkpointLastSentAt = new Map<string, number>();
const CHECKPOINT_EVENT_THROTTLE_MS = 5000;
const AUTH_BOOTSTRAP_TIMEOUT_MS = 12000;
const FIREBASE_AUTH_STORAGE_KEY = 'actorEmpire.firebaseAnonymousAuth.v1';
const FIREBASE_AUTH_REFRESH_SAFETY_MS = 5 * 60 * 1000;
const FIRESTORE_ISSUE_REPORT_COLLECTION = 'issueReports';
const TRACE_CONTEXT_LIMIT = 30;
const WEEK_PROCESSING_DEBUG_STORAGE_KEY = 'actorEmpire.weekProcessingDebug.v1';
const WEEK_PROCESSING_DEBUG_SLOT_PREFIX = `${WEEK_PROCESSING_DEBUG_STORAGE_KEY}.slot.`;
const FIREBASE_WEB_CONFIG = {
  authDomain: 'actor-empire-1ff1d.firebaseapp.com',
  projectId: 'actor-empire-1ff1d',
  storageBucket: 'actor-empire-1ff1d.firebasestorage.app',
  messagingSenderId: '14822737702',
};
const FIREBASE_PLATFORM_CONFIG = {
  android: {
    apiKey: 'AIzaSyCnalAoJJEfPe2ruWYtoyGRVMlp3WVokWg',
    appId: '1:14822737702:android:ff4aeae8ed55b15b10e3e7',
  },
  ios: {
    apiKey: 'AIzaSyDGRfhpsZ5rmawl7C86YJxWtWMY_u3AV48',
    appId: '1:14822737702:ios:f3e2f2eeef10d04a10e3e7',
  },
};

type StoredAnonymousAuth = {
  localId: string;
  idToken?: string;
  refreshToken?: string;
  createdAt: number;
  expiresAt?: number;
};

type TraceContext = {
  last_action?: string;
  last_screen?: string;
  last_event_id?: string;
  last_checkpoint?: string;
  last_report_id?: string;
  greenlight_step?: string;
  active_project_phase?: string;
  save_slot?: string;
  save_size?: number;
  save_key?: string;
  flow?: string;
  week_process_stage?: string;
  week_process_status?: string;
  week_process_run_id?: string;
  week_process_elapsed_ms?: number;
  week_process_error?: string;
  acquisition_studio_id?: string;
  acquisition_state?: string;
  acquisition_case_status?: string;
  acquisition_offer_type?: string;
  acquisition_funding_source?: string;
  acquisition_offer_m?: number;
  acquisition_diligence_complete?: boolean;
  acquisition_result?: string;
  acquisition_reason?: string;
  updated_at?: string;
};

type WeekProcessingDebugSnapshot = {
  run_id?: string;
  status?: string;
  stage?: string;
  age?: number;
  week?: number;
  screen?: string;
  save_slot?: string | number;
  started_at?: string;
  updated_at?: string;
  elapsed_ms?: number;
  save_size?: number;
  save_size_mb?: number;
  save_size_basis?: 'SOURCE_AT_WEEK_START' | 'EXPLICIT' | 'LAST_RECORDED' | 'UNKNOWN';
  pending_events?: number;
  commitments?: number;
  active_releases?: number;
  inbox_messages?: number;
  production_house_projects?: number;
  studio_scripts?: number;
  studio_concepts?: number;
  pending_return_deals?: number;
  studio_balance_m?: number;
  error?: string;
  slowest_stage?: string;
  slowest_stage_ms?: number;
  stage_timeline?: string;
  interrupted_stage?: string;
};

let traceContext: TraceContext = {};

const runSafely = async (label: string, task: () => Promise<void>) => {
  try {
    await task();
  } catch (error) {
    console.warn(`[Firebase] ${label} skipped`, error);
  }
};

const isNativeTelemetry = () => Capacitor.isNativePlatform();
export const getTelemetryPlatform = () => Capacitor.getPlatform();
export const getFirebaseAuthUserId = () => firebaseAuthUserId;
export const getFirebaseAuthStatus = () => ({ ...firebaseAuthStatus });
export const getFirebasePushStatus = () => ({ ...firebasePushStatus });

export const onFirebaseAuthStatusChanged = (listener: (status: FirebaseAuthStatus) => void) => {
  firebaseAuthStatusListeners.add(listener);
  listener(getFirebaseAuthStatus());
  return () => {
    firebaseAuthStatusListeners.delete(listener);
  };
};

export const onFirebasePushStatusChanged = (listener: (status: FirebasePushStatus) => void) => {
  firebasePushStatusListeners.add(listener);
  listener(getFirebasePushStatus());
  return () => {
    firebasePushStatusListeners.delete(listener);
  };
};

const setFirebaseAuthStatus = (status: Partial<FirebaseAuthStatus>) => {
  firebaseAuthStatus = {
    ...firebaseAuthStatus,
    ...status,
    userId: status.userId !== undefined ? status.userId : firebaseAuthUserId,
    isNative: Capacitor.isNativePlatform(),
  };
  firebaseAuthStatusListeners.forEach((listener) => listener(getFirebaseAuthStatus()));
};

const setFirebasePushStatus = (status: Partial<FirebasePushStatus>) => {
  firebasePushStatus = {
    ...firebasePushStatus,
    ...status,
    isNative: Capacitor.isNativePlatform(),
  };
  firebasePushStatusListeners.forEach((listener) => listener(getFirebasePushStatus()));
};

const attachFirebaseAuthUserId = async () => {
  if (!firebaseAuthUserId || !isNativeTelemetry()) return;
  await Promise.all([
    runSafely('analytics-auth-user-id', () => FirebaseAnalytics.setUserId({ userId: firebaseAuthUserId })),
    runSafely('crashlytics-auth-user-id', () => FirebaseCrashlytics.setUserId({ userId: firebaseAuthUserId })),
    runSafely('crashlytics-auth-key', () =>
      FirebaseCrashlytics.setCustomKey({
        key: 'firebase_auth_uid',
        value: firebaseAuthUserId || '',
        type: 'string',
      })
    ),
  ]);
};

const sanitizeName = (name: string, fallback: string) => {
  const cleaned = name
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
};

const sanitizeEventName = (name: string) => {
  const cleaned = sanitizeName(name, 'game_event');
  const normalized = cleaned.toLowerCase();
  if (RESERVED_ANALYTICS_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return `ae_${cleaned}`.slice(0, 40);
  }
  return cleaned;
};

const sanitizeValue = (value: unknown): string | number | boolean => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.slice(0, 90);
  if (value === null || value === undefined) return '';
  return String(value).slice(0, 90);
};

const sanitizeParams = (params: Record<string, unknown> = {}) => {
  return Object.fromEntries(
    Object.entries(params)
      .filter(([key]) => !!key)
      .slice(0, 25)
      .map(([key, value]) => [sanitizeName(key, 'param'), sanitizeValue(value)])
  );
};

const getCompactTraceParams = () => sanitizeParams({
  trace_action: traceContext.last_action,
  trace_screen: traceContext.last_screen,
  trace_checkpoint: traceContext.last_checkpoint,
  trace_event_id: traceContext.last_event_id,
  trace_report_id: traceContext.last_report_id,
  trace_greenlight_step: traceContext.greenlight_step,
  trace_project_phase: traceContext.active_project_phase,
  trace_save_slot: traceContext.save_slot,
  trace_week_stage: traceContext.week_process_stage,
  trace_week_status: traceContext.week_process_status,
  trace_week_ms: traceContext.week_process_elapsed_ms,
});

export const getTelemetryTraceContext = () => ({ ...traceContext });

export const getFirestoreTraceFields = () => Object.fromEntries(
  Object.entries(getTelemetryTraceContext())
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .slice(0, TRACE_CONTEXT_LIMIT)
    .map(([key, value]) => [`trace_${sanitizeName(key, 'field')}`, value])
);

const getCrashKeyType = (value: unknown): 'string' | 'long' | 'double' | 'boolean' => {
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return Number.isInteger(value) ? 'long' : 'double';
  return 'string';
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return String(error || 'Unknown error');
};

const getPushPermissionReceive = (permission: unknown): FirebasePushPermissionState => {
  const receive = (permission as { receive?: FirebasePushPermissionState })?.receive;
  if (receive === 'prompt' || receive === 'prompt-with-rationale' || receive === 'granted' || receive === 'denied') {
    return receive;
  }
  throw new Error('Firebase Messaging returned an invalid permission state.');
};

const withTimeout = async <T,>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

const readStoredAnonymousAuth = (): StoredAnonymousAuth | null => {
  try {
    const raw = globalThis.localStorage?.getItem(FIREBASE_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAnonymousAuth>;
    if (!parsed.localId || typeof parsed.localId !== 'string') return null;
    return {
      localId: parsed.localId,
      idToken: typeof parsed.idToken === 'string' ? parsed.idToken : undefined,
      refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : undefined,
      createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
};

const writeStoredAnonymousAuth = (auth: StoredAnonymousAuth) => {
  try {
    globalThis.localStorage?.setItem(FIREBASE_AUTH_STORAGE_KEY, JSON.stringify(auth));
  } catch (error) {
    console.warn('[Firebase Auth] Could not persist anonymous UID', error);
  }
};

const createAnonymousAuthViaRest = async (): Promise<StoredAnonymousAuth> => {
  const platformConfig = Capacitor.getPlatform() === 'ios'
    ? FIREBASE_PLATFORM_CONFIG.ios
    : FIREBASE_PLATFORM_CONFIG.android;
  const response = await withTimeout(
    fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${platformConfig.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true }),
    }),
    AUTH_BOOTSTRAP_TIMEOUT_MS,
    'Firebase anonymous auth REST'
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Firebase anonymous auth REST failed: ${message}`);
  }
  if (!payload?.localId || typeof payload.localId !== 'string') {
    throw new Error('Firebase anonymous auth REST returned no localId');
  }

  return {
    localId: payload.localId,
    idToken: typeof payload.idToken === 'string' ? payload.idToken : undefined,
    refreshToken: typeof payload.refreshToken === 'string' ? payload.refreshToken : undefined,
    createdAt: Date.now(),
    expiresAt: Date.now() + (Number(payload.expiresIn || 3600) * 1000),
  };
};

const refreshAnonymousAuthViaRest = async (storedAuth: StoredAnonymousAuth): Promise<StoredAnonymousAuth> => {
  if (!storedAuth.refreshToken) return storedAuth;
  const platformConfig = Capacitor.getPlatform() === 'ios'
    ? FIREBASE_PLATFORM_CONFIG.ios
    : FIREBASE_PLATFORM_CONFIG.android;
  const response = await withTimeout(
    fetch(`https://securetoken.googleapis.com/v1/token?key=${platformConfig.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: storedAuth.refreshToken,
      }).toString(),
    }),
    AUTH_BOOTSTRAP_TIMEOUT_MS,
    'Firebase anonymous auth refresh'
  );

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Firebase anonymous auth refresh failed: ${message}`);
  }

  const refreshedAuth = {
    localId: typeof payload.user_id === 'string' ? payload.user_id : storedAuth.localId,
    idToken: typeof payload.id_token === 'string' ? payload.id_token : storedAuth.idToken,
    refreshToken: typeof payload.refresh_token === 'string' ? payload.refresh_token : storedAuth.refreshToken,
    createdAt: storedAuth.createdAt,
    expiresAt: Date.now() + (Number(payload.expires_in || 3600) * 1000),
  };
  writeStoredAnonymousAuth(refreshedAuth);
  firebaseAuthUserId = refreshedAuth.localId;
  setFirebaseAuthStatus({ state: 'ready', userId: firebaseAuthUserId, error: undefined });
  return refreshedAuth;
};

const getFreshAnonymousAuth = async (): Promise<StoredAnonymousAuth | null> => {
  if (!Capacitor.isNativePlatform()) return null;
  if (!firebaseAuthBootstrapped) {
    await bootstrapFirebaseAuth();
  }
  const storedAuth = readStoredAnonymousAuth();
  if (!storedAuth?.localId) return null;
  firebaseAuthUserId = storedAuth.localId;
  const shouldRefresh = !storedAuth.idToken
    || !storedAuth.expiresAt
    || storedAuth.expiresAt - Date.now() < FIREBASE_AUTH_REFRESH_SAFETY_MS;
  if (!shouldRefresh) return storedAuth;
  return refreshAnonymousAuthViaRest(storedAuth);
};

export const getFirebaseAuthForServerCall = async (): Promise<{ uid: string; idToken: string } | null> => {
  const auth = await getFreshAnonymousAuth();
  if (!auth?.localId || !auth?.idToken) return null;
  return { uid: auth.localId, idToken: auth.idToken };
};

const getPlayerSnapshot = (player?: Player | null) => ({
  age: player?.age,
  week: player?.currentWeek,
  money_m: typeof player?.money === 'number' ? Math.round(player.money / 1000000) : undefined,
  fame: player?.stats?.fame,
  reputation: player?.stats?.reputation,
  health: player?.stats?.health,
  pending_events: player?.pendingEvents?.length || 0,
  commitments: player?.commitments?.length || 0,
  active_releases: player?.activeReleases?.length || 0,
  inbox_messages: player?.inbox?.length || 0,
});

const getProductionHouseSnapshot = (player?: Player | null) => {
  const businesses = Array.isArray((player as any)?.businesses) ? (player as any).businesses : [];
  const studio = businesses.find((business: any) => business?.type === 'PRODUCTION_HOUSE');
  const commitments = Array.isArray((player as any)?.commitments) ? (player as any).commitments : [];
  const scripts = Array.isArray(studio?.studioState?.scripts) ? studio.studioState.scripts : [];
  const concepts = Array.isArray(studio?.studioState?.concepts) ? studio.studioState.concepts : [];
  const pendingReturnDeals = scripts.reduce((count: number, script: any) => {
    const returningTalent = Array.isArray(script?.returningTalent) ? script.returningTalent : [];
    return count + returningTalent.filter((deal: any) => deal && deal.accepted !== true).length;
  }, 0);

  return {
    has_production_house: Boolean(studio),
    production_house_projects: studio
      ? commitments.filter((commitment: any) => commitment?.projectDetails?.studioId === studio.id).length
      : 0,
    studio_scripts: scripts.length,
    studio_concepts: concepts.length,
    pending_return_deals: pendingReturnDeals,
    studio_balance_m: typeof studio?.balance === 'number' ? Math.round(studio.balance / 1000000) : 0,
  };
};

const getRecentLogSnapshot = (player?: Player | null) => {
  const logs = Array.isArray(player?.logs) ? player!.logs : [];
  return logs
    .slice(0, 5)
    .map((log) => `Y${log.year}W${log.week}:${log.message}`)
    .join(' | ')
    .slice(0, 500);
};

const estimateSaveSize = (player?: Player | null) => {
  if (!player) return 0;
  try {
    return JSON.stringify(player).length;
  } catch {
    return 0;
  }
};

const getReportSaveSlot = (player?: Player | null) => {
  const directSlot = player?.flags?.lastLoadedSlot;
  if (directSlot !== undefined && directSlot !== null && directSlot !== '') return directSlot;
  if (traceContext.save_slot !== undefined && traceContext.save_slot !== null && traceContext.save_slot !== '') {
    return traceContext.save_slot;
  }
  const match = String(traceContext.save_key || '').match(/actorEmpireSave_(\d+)/);
  return match?.[1] ? Number(match[1]) : '';
};

const normalizeDebugSaveSlot = (saveSlot?: string | number | null) => {
  if (saveSlot === undefined || saveSlot === null || saveSlot === '') return '';
  const match = String(saveSlot).match(/(?:actorEmpireSave_)?(\d+)/);
  return match?.[1] || String(saveSlot).slice(0, 32);
};

const getWeekProcessingDebugStorageKey = (saveSlot?: string | number | null) => {
  const normalizedSlot = normalizeDebugSaveSlot(saveSlot);
  return normalizedSlot ? `${WEEK_PROCESSING_DEBUG_SLOT_PREFIX}${normalizedSlot}` : WEEK_PROCESSING_DEBUG_STORAGE_KEY;
};

/* Perf plan (2026-11-08): the running week's debug note lives in memory. It reaches the phone's
   storage at about a dozen checkpoints a week, at once on any failure, and when the app is hidden,
   instead of at every one of the week's 86 stages (about 95 KB a week). A week stopped by the phone
   still leaves its last checkpoint for the next start to report. */
let liveWeekDebugSnapshot: WeekProcessingDebugSnapshot | null = null;
let liveWeekDebugSnapshotDirty = false;
const WEEK_DEBUG_LOOP_CHECKPOINTS = new Set([
  'loop_world_industry_start',
  'loop_markets_start',
  'loop_commitments_releases_start',
  'loop_end_week_start',
  'loop_owned_streaming_start',
  'loop_weekly_events_start',
  'loop_studio_funding_start',
]);
// App stages that sit within a millisecond of a written neighbour.
const WEEK_DEBUG_QUIET_STAGES = new Set([
  'game_loop_start',
  'post_week_sync_start',
  'post_week_sync_done',
]);
export const isWeekLoopCheckpointStage = (loopStage: string) => WEEK_DEBUG_LOOP_CHECKPOINTS.has(`loop_${loopStage}`);
const isWeekDebugCheckpoint = (stage: string, context: Record<string, unknown>) => {
  if (context.error || stage.includes('fail') || String(context.status || '') === 'failed') return true;
  if (stage.startsWith('loop_')) return WEEK_DEBUG_LOOP_CHECKPOINTS.has(stage);
  return !WEEK_DEBUG_QUIET_STAGES.has(stage);
};

const readWeekProcessingDebugSnapshot = (saveSlot?: string | number | null): WeekProcessingDebugSnapshot | null => {
  if (typeof window === 'undefined') return null;
  const requestedLiveSlot = normalizeDebugSaveSlot(saveSlot);
  if (
    liveWeekDebugSnapshot
    && (!requestedLiveSlot || normalizeDebugSaveSlot(liveWeekDebugSnapshot.save_slot) === requestedLiveSlot)
  ) {
    return liveWeekDebugSnapshot;
  }
  try {
    const normalizedSlot = normalizeDebugSaveSlot(saveSlot);
    const raw = window.localStorage.getItem(getWeekProcessingDebugStorageKey(normalizedSlot));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const snapshot = parsed as WeekProcessingDebugSnapshot;
    if (normalizedSlot && normalizeDebugSaveSlot(snapshot.save_slot) !== normalizedSlot) return null;
    return snapshot;
  } catch {
    return null;
  }
};

const writeWeekProcessingDebugSnapshot = (snapshot: WeekProcessingDebugSnapshot) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getWeekProcessingDebugStorageKey(snapshot.save_slot), JSON.stringify(snapshot));
    if (liveWeekDebugSnapshot === snapshot) liveWeekDebugSnapshotDirty = false;
  } catch {
    // Diagnostics must never block the save or week-processing path.
  }
};

const flushLiveWeekDebugSnapshot = () => {
  if (liveWeekDebugSnapshot && liveWeekDebugSnapshotDirty) writeWeekProcessingDebugSnapshot(liveWeekDebugSnapshot);
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // A phone may close a hidden app without warning, so the latest stage is written first.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushLiveWeekDebugSnapshot();
  });
  window.addEventListener('pagehide', flushLiveWeekDebugSnapshot);
}

const getWeekProcessingDebugFields = (player?: Player | null) => {
  const reportSlot = getReportSaveSlot(player);
  const snapshot = readWeekProcessingDebugSnapshot(reportSlot);
  if (!snapshot) return {};
  const updatedAtMs = snapshot.updated_at ? Date.parse(snapshot.updated_at) : NaN;
  const staleMinutes = Number.isFinite(updatedAtMs)
    ? Math.max(0, Math.round((Date.now() - updatedAtMs) / 60000))
    : undefined;

  return Object.fromEntries(
    Object.entries({
      week_debug_run_id: snapshot.run_id,
      week_debug_status: snapshot.status,
      week_debug_stage: snapshot.stage,
      week_debug_age: snapshot.age,
      week_debug_week: snapshot.week,
      week_debug_screen: snapshot.screen,
      week_debug_save_slot: snapshot.save_slot,
      week_debug_started_at: snapshot.started_at,
      week_debug_updated_at: snapshot.updated_at,
      week_debug_elapsed_ms: snapshot.elapsed_ms,
      week_debug_save_size: snapshot.save_size,
      week_debug_save_mb: snapshot.save_size_mb,
      week_debug_save_size_basis: snapshot.save_size_basis,
      week_debug_pending_events: snapshot.pending_events,
      week_debug_commitments: snapshot.commitments,
      week_debug_active_releases: snapshot.active_releases,
      week_debug_inbox_messages: snapshot.inbox_messages,
      week_debug_production_projects: snapshot.production_house_projects,
      week_debug_studio_scripts: snapshot.studio_scripts,
      week_debug_studio_concepts: snapshot.studio_concepts,
      week_debug_pending_return_deals: snapshot.pending_return_deals,
      week_debug_studio_balance_m: snapshot.studio_balance_m,
      week_debug_error: snapshot.error,
      week_debug_slowest_stage: snapshot.slowest_stage,
      week_debug_slowest_stage_ms: snapshot.slowest_stage_ms,
      week_debug_stage_timeline: snapshot.stage_timeline,
      week_debug_interrupted_stage: snapshot.interrupted_stage,
      week_debug_stale_minutes: staleMinutes,
    }).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
};

const shouldSendCheckpointEvent = (checkpoint: string) => {
  const now = Date.now();
  const previous = checkpointLastSentAt.get(checkpoint) || 0;
  if (now - previous < CHECKPOINT_EVENT_THROTTLE_MS) return false;
  checkpointLastSentAt.set(checkpoint, now);
  return true;
};

const getPushRegistration = () => {
  if (!pushRegistration) {
    pushRegistration = new PushRegistration({
      platform: Capacitor.getPlatform() === 'ios' ? 'ios' : 'android',
      isSupported: async () => (await FirebaseMessaging.isSupported()).isSupported,
      checkPermissions: async () => getPushPermissionReceive(await FirebaseMessaging.checkPermissions()),
      requestPermissions: async () => getPushPermissionReceive(await FirebaseMessaging.requestPermissions()),
      getToken: async () => (await FirebaseMessaging.getToken()).token,
      onStatus: (status) => {
        setFirebasePushStatus(status);
        if (status.receive) setCrashKey('push_permission', status.receive);
        setCrashKey('push_enabled', status.state === 'ready');
        if (status.state === 'ready' && status.tokenTail && status.tokenTail !== lastReportedPushTokenTail) {
          lastReportedPushTokenTail = status.tokenTail;
          addBreadcrumb('push_registration_ready');
          trackGameEvent('push_registration_ready', { platform: getTelemetryPlatform() });
        }
      },
      onFailure: (error, step) => {
        recordNonFatal(error, 'push_registration_failed', { platform: getTelemetryPlatform(), step });
        trackGameEvent('push_registration_failed', { platform: getTelemetryPlatform(), step });
      },
    });
  }
  return pushRegistration;
};

const installPushMessagingListeners = async () => {
  if (!isNativeTelemetry()) return;
  if (firebasePushListenerInstallPromise) return firebasePushListenerInstallPromise;
  firebasePushListenerInstallPromise = (async () => {
    const criticalListeners: Array<{ remove: () => Promise<void> }> = [];
    try {
      criticalListeners.push(await FirebaseMessaging.addListener('tokenReceived', (event) => {
        getPushRegistration().tokenReceived(event.token);
        addBreadcrumb('push_token_received', { has_token: Boolean(event.token) });
        trackGameEvent('push_token_received', { has_token: Boolean(event.token) });
      }));

      if (Capacitor.getPlatform() === 'ios') {
        criticalListeners.push(await FirebaseMessaging.addListener('apnsTokenReceived', () => {
          addBreadcrumb('push_apns_token_received');
          void getPushRegistration().apnsTokenReceived();
        }));
      }

      await Promise.all([
        runSafely('push-received-listener', async () => {
          await FirebaseMessaging.addListener('notificationReceived', (event) => {
            addBreadcrumb('push_notification_received', { has_data: Boolean(event.notification.data) });
            trackGameEvent('push_notification_received', { has_title: Boolean(event.notification.title), has_data: Boolean(event.notification.data) });
          });
        }),
        runSafely('push-action-listener', async () => {
          await FirebaseMessaging.addListener('notificationActionPerformed', (event) => {
            addBreadcrumb('push_notification_opened', { action_id: event.actionId || 'tap' });
            trackGameEvent('push_notification_opened', { action_id: event.actionId || 'tap', has_data: Boolean(event.notification.data) });
          });
        }),
      ]);

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void getPushRegistration().bootstrap();
      });
    } catch (error) {
      await Promise.all(criticalListeners.map(listener => listener.remove().catch(() => undefined)));
      throw error;
    }
  })().catch((error) => {
    firebasePushListenerInstallPromise = null;
    throw error;
  });
  return firebasePushListenerInstallPromise;
};

export const bootstrapPushMessaging = async () => {
  if (!Capacitor.isNativePlatform()) {
    setFirebasePushStatus({ state: 'web_skipped', tokenTail: null, error: undefined });
    return getFirebasePushStatus();
  }
  if (!firebasePushBootstrapPromise) {
    firebasePushBootstrapPromise = (async () => {
      try {
        await installPushMessagingListeners();
        return await getPushRegistration().bootstrap();
      } catch (error) {
        setFirebasePushStatus({ state: 'failed', tokenTail: null, error: getErrorMessage(error) });
        recordNonFatal(error, 'push_bootstrap_failed', { platform: getTelemetryPlatform() });
        firebasePushBootstrapPromise = null;
        return getFirebasePushStatus();
      }
    })();
  }
  return firebasePushBootstrapPromise;
};

export const enableManualPushNotifications = async (source = 'settings_support') => {
  if (!Capacitor.isNativePlatform()) {
    setFirebasePushStatus({ state: 'web_skipped', tokenTail: null, error: undefined });
    return getFirebasePushStatus();
  }

  markTraceAction('push_permission_requested', { flow: 'manual_push' });
  addBreadcrumb('push_permission_requested', { platform: getTelemetryPlatform() });
  trackGameEvent('push_permission_requested', { source });
  try {
    await installPushMessagingListeners();
    const status = await getPushRegistration().enable();
    if (status.state === 'ready') {
      addBreadcrumb('push_manual_enabled');
      trackGameEvent('push_manual_enabled', { source });
    } else if (status.state === 'denied') {
      trackGameEvent('push_permission_denied', { source });
    } else if (status.state === 'checking') {
      trackGameEvent('push_registration_pending', { source });
    }
    return status;
  } catch (error) {
    setFirebasePushStatus({ state: 'failed', tokenTail: null, error: getErrorMessage(error) });
    recordNonFatal(error, 'push_manual_enable_failed', { platform: getTelemetryPlatform() });
    return getFirebasePushStatus();
  }
};

export const bootstrapFirebase = async () => {
  if (!Capacitor.isNativePlatform()) {
    setFirebaseAuthStatus({ state: 'web_skipped', userId: null });
    setFirebasePushStatus({ state: 'web_skipped', tokenTail: null });
    return;
  }
  if (firebaseBootstrapped) return;
  firebaseBootstrapped = true;

  await Promise.all([
    runSafely('analytics', () => FirebaseAnalytics.setEnabled({ enabled: true })),
    runSafely('crashlytics', async () => {
      await FirebaseCrashlytics.setEnabled({ enabled: true });
      await FirebaseCrashlytics.log({ message: 'Actor Empire Firebase bootstrapped' });
    }),
    runSafely('performance', () => FirebasePerformance.setEnabled({ enabled: true })),
    bootstrapFirebaseAuth(),
    bootstrapPushMessaging(),
  ]);
  // AE-016: reports this phone could not deliver earlier go again now that sign-in has run
  void resendQueuedIssueReports();
};

/* AE-020: one phone failed anonymous sign-in at every start (918 times in 28 days), each time with a network call and
   three telemetry writes. A failed sign-in now waits before the next try, kept across restarts: 10 minutes, then an
   hour, then a day. Play never needs this sign-in; it carries issue reports. A stored sign-in is never delayed. */
const AUTH_FAILURE_STORAGE_KEY = 'actorEmpire.anonymousAuthFailure.v1';
const AUTH_RETRY_DELAYS_MS = [10 * 60_000, 60 * 60_000, 24 * 60 * 60_000];
type AuthFailureRecord = { failedAt: number; failures: number };

const readAuthFailure = (): AuthFailureRecord | null => {
  try {
    const parsed = JSON.parse(globalThis.localStorage?.getItem(AUTH_FAILURE_STORAGE_KEY) || 'null');
    if (!parsed || typeof parsed.failedAt !== 'number' || typeof parsed.failures !== 'number') return null;
    return { failedAt: parsed.failedAt, failures: parsed.failures };
  } catch {
    return null;
  }
};

const writeAuthFailure = (record: AuthFailureRecord | null) => {
  try {
    if (record) globalThis.localStorage?.setItem(AUTH_FAILURE_STORAGE_KEY, JSON.stringify(record));
    else globalThis.localStorage?.removeItem(AUTH_FAILURE_STORAGE_KEY);
  } catch {
    // The wait is a courtesy to the service; sign-in still works without it.
  }
};

export const getAnonymousAuthRetryWaitMs = (record: AuthFailureRecord | null = readAuthFailure(), now = Date.now()) => {
  if (!record) return 0;
  const step = Math.min(AUTH_RETRY_DELAYS_MS.length - 1, Math.max(0, record.failures - 1));
  return Math.max(0, record.failedAt + AUTH_RETRY_DELAYS_MS[step] - now);
};

export const bootstrapFirebaseAuth = async () => {
  if (!Capacitor.isNativePlatform()) {
    setFirebaseAuthStatus({ state: 'web_skipped', userId: null });
    return;
  }
  if (firebaseAuthBootstrapped) return;
  firebaseAuthBootstrapped = true;
  const retryWaitMs = readStoredAnonymousAuth()?.localId ? 0 : getAnonymousAuthRetryWaitMs();
  if (retryWaitMs > 0) {
    setFirebaseAuthStatus({ state: 'failed', userId: null, error: `Sign-in paused for ${Math.ceil(retryWaitMs / 60_000)} min after a failure` });
    return;
  }

  console.info('[Firebase Auth] Anonymous auth bootstrap starting', {
    platform: getTelemetryPlatform(),
    appVersion: APP_DISPLAY_VERSION,
  });
  setFirebaseAuthStatus({ state: 'starting', userId: null, error: undefined });
  await runSafely('anonymous-auth-started-log', () => FirebaseCrashlytics.log({ message: 'Firebase anonymous auth starting' }));
  await runSafely('anonymous-auth-started-event', () =>
    FirebaseAnalytics.logEvent({
      name: 'auth_anonymous_started',
      params: sanitizeParams({
        app_version: APP_DISPLAY_VERSION,
        platform: getTelemetryPlatform(),
      }),
    })
  );

  try {
    const storedAuth = readStoredAnonymousAuth();
    console.info('[Firebase Auth] Anonymous auth storage checked', {
      hasStoredUser: Boolean(storedAuth?.localId),
      projectId: FIREBASE_WEB_CONFIG.projectId,
      authDomain: FIREBASE_WEB_CONFIG.authDomain,
      appId: Capacitor.getPlatform() === 'ios' ? FIREBASE_PLATFORM_CONFIG.ios.appId : FIREBASE_PLATFORM_CONFIG.android.appId,
    });
    const anonymousAuth = storedAuth || await createAnonymousAuthViaRest();
    writeStoredAnonymousAuth(anonymousAuth);
    firebaseAuthUserId = anonymousAuth.localId;
    console.info('[Firebase Auth] Anonymous auth ready', {
      uidTail: firebaseAuthUserId.slice(-8),
      source: storedAuth ? 'local_storage' : 'rest',
    });
    setFirebaseAuthStatus({ state: 'ready', userId: firebaseAuthUserId, error: undefined });
    writeAuthFailure(null);
    await attachFirebaseAuthUserId();
    await runSafely('anonymous-auth-ready-log', () => FirebaseCrashlytics.log({ message: 'Firebase anonymous auth ready' }));
    await runSafely('anonymous-auth-success-event', () =>
      FirebaseAnalytics.logEvent({
        name: 'auth_anonymous_success',
        params: sanitizeParams({
          app_version: APP_DISPLAY_VERSION,
          platform: getTelemetryPlatform(),
          has_uid: Boolean(firebaseAuthUserId),
        }),
      })
    );
    await runSafely('anonymous-auth-ready-event', () =>
      FirebaseAnalytics.logEvent({
        name: 'anonymous_auth_ready',
        params: sanitizeParams({
          app_version: APP_DISPLAY_VERSION,
          platform: getTelemetryPlatform(),
        }),
      })
    );

  } catch (error) {
    const message = getErrorMessage(error);
    console.warn('[Firebase Auth] Anonymous auth failed', {
      message,
      platform: getTelemetryPlatform(),
    });
    setFirebaseAuthStatus({ state: 'failed', userId: null, error: message });
    const failures = (readAuthFailure()?.failures || 0) + 1;
    writeAuthFailure({ failedAt: Date.now(), failures });
    await runSafely('anonymous-auth-failed-log', () => FirebaseCrashlytics.log({ message: `Firebase anonymous auth failed: ${message}` }));
    await runSafely('anonymous-auth-failed-key', () =>
      FirebaseCrashlytics.setCustomKey({
        key: 'firebase_auth_error',
        value: message,
        type: 'string',
      })
    );
    await runSafely('anonymous-auth-failed-event', () =>
      FirebaseAnalytics.logEvent({
        name: 'auth_anonymous_failed',
        params: sanitizeParams({
          app_version: APP_DISPLAY_VERSION,
          platform: getTelemetryPlatform(),
          error: message,
          failures,
        }),
      })
    );
  }
};

/* Week Ahead (2026-11-12): analytics events sent from inside the worker's week (game_loop_completed,
   marketing_reality) are collected there and sent by the main thread only for the week the player takes. */
let gameEventSink: ((name: string, params: Record<string, unknown>) => void) | null = null;
export const setGameEventSink = (sink: typeof gameEventSink): void => { gameEventSink = sink; };

export const trackGameEvent = (name: string, params: Record<string, unknown> = {}) => {
  if (gameEventSink) { gameEventSink(name, params); return; }
  if (!isNativeTelemetry()) return;
  void runSafely(`analytics:${name}`, () =>
    FirebaseAnalytics.logEvent({
      name: sanitizeEventName(name),
      params: sanitizeParams({
        app_version: APP_DISPLAY_VERSION,
        platform: getTelemetryPlatform(),
        ...getCompactTraceParams(),
        ...params,
      }),
    })
  );
};

export const trackGameEventConfirmed = async (
  name: string,
  params: Record<string, unknown> = {},
): Promise<boolean> => {
  if (!isNativeTelemetry()) return false;
  try {
    await FirebaseAnalytics.logEvent({
      name: sanitizeEventName(name),
      params: sanitizeParams({
        app_version: APP_DISPLAY_VERSION,
        platform: getTelemetryPlatform(),
        ...getCompactTraceParams(),
        ...params,
      }),
    });
    return true;
  } catch (error) {
    console.warn(`[Firebase] analytics:${name} skipped`, error);
    return false;
  }
};

export const setCurrentGameScreen = (screenName: string) => {
  const safeScreen = screenName.slice(0, 90);
  markTraceAction('screen_opened', { last_screen: safeScreen });
  if (!isNativeTelemetry()) return;
  void runSafely(`screen:${safeScreen}`, () =>
    FirebaseAnalytics.setCurrentScreen({
      screenName: safeScreen,
      screenClassOverride: safeScreen,
    })
  );
};

export const addBreadcrumb = (message: string, params: Record<string, unknown> = {}) => {
  if (!isNativeTelemetry()) return;
  const suffix = Object.keys(params).length ? ` ${JSON.stringify(sanitizeParams(params))}` : '';
  void runSafely(`breadcrumb:${message}`, () =>
    FirebaseCrashlytics.log({ message: `${message}${suffix}`.slice(0, 1000) })
  );
};

/* Perf plan (2026-11-08): a crash key crosses the native bridge only when its value changes.
   A week used to send about 1,000 keys, almost all of them unchanged. A failed send is retried
   the next time the key is set. */
const lastSentCrashKeys = new Map<string, string>();
let lastSentCrashUserId = '';
export const setCrashKey = (key: string, value: unknown) => {
  if (!isNativeTelemetry()) return;
  const safeKey = sanitizeName(key, 'key');
  const safeValue = sanitizeValue(value);
  const type = getCrashKeyType(safeValue);
  const signature = `${type}:${String(safeValue)}`;
  if (lastSentCrashKeys.get(safeKey) === signature) return;
  lastSentCrashKeys.set(safeKey, signature);
  void runSafely(`crash-key:${key}`, async () => {
    try {
      await FirebaseCrashlytics.setCustomKey({
        key: safeKey,
        value: safeValue,
        type,
      });
    } catch (error) {
      if (lastSentCrashKeys.get(safeKey) === signature) lastSentCrashKeys.delete(safeKey);
      throw error;
    }
  });
};

export const markTraceAction = (
  action: string,
  context: Record<string, unknown> = {},
  options: { publishNative?: boolean } = {},
) => {
  const updates: TraceContext = {
    last_action: sanitizeName(action, 'action'),
    updated_at: new Date().toISOString(),
  };

  Object.entries(context).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    const safeKey = sanitizeName(key, 'field') as keyof TraceContext;
    if (safeKey in updates || [
      'last_screen',
      'last_event_id',
      'last_checkpoint',
      'last_report_id',
      'greenlight_step',
      'active_project_phase',
      'save_slot',
      'save_size',
      'save_key',
      'flow',
      'week_process_stage',
      'week_process_status',
      'week_process_run_id',
      'week_process_elapsed_ms',
      'week_process_error',
      'acquisition_studio_id',
      'acquisition_state',
      'acquisition_case_status',
      'acquisition_offer_type',
      'acquisition_funding_source',
      'acquisition_offer_m',
      'acquisition_diligence_complete',
      'acquisition_result',
      'acquisition_reason',
    ].includes(safeKey)) {
      (updates as Record<string, unknown>)[safeKey] = sanitizeValue(value);
    }
  });

  traceContext = {
    ...traceContext,
    ...updates,
  };

  if (!isNativeTelemetry() || options.publishNative === false) return;
  Object.entries(getCompactTraceParams()).forEach(([key, value]) => setCrashKey(key, value));
};

export const setCrashContext = (player?: Player | null, context: Record<string, unknown> = {}) => {
  if (!isNativeTelemetry()) return;
  const values: Record<string, unknown> = {
    app_version: APP_DISPLAY_VERSION,
    platform: Capacitor.getPlatform(),
    player_age: player?.age,
    player_week: player?.currentWeek,
    player_money: player?.money,
    player_fame: player?.stats?.fame,
    // Phase 1 (2026-11-17), plan item 8: the switches on in this session (this key replaced player_health).
    switches: describeSessionSwitches(),
    pending_events: player?.pendingEvents?.length || 0,
    commitments: player?.commitments?.length || 0,
    ...getCompactTraceParams(),
    ...context,
  };

  Object.entries(values).forEach(([key, value]) => setCrashKey(key, value));
  const userId = firebaseAuthUserId || player?.id;
  // Perf plan (2026-11-08): the same user id is sent once, not at every checkpoint.
  if (userId && String(userId) !== lastSentCrashUserId) {
    const sentUserId = String(userId);
    lastSentCrashUserId = sentUserId;
    const sendAgainNextTime = (error: unknown): never => {
      if (lastSentCrashUserId === sentUserId) lastSentCrashUserId = '';
      throw error;
    };
    void runSafely('analytics-user-id', () => FirebaseAnalytics.setUserId({ userId: sentUserId }).catch(sendAgainNextTime));
    void runSafely('crashlytics-user-id', () => FirebaseCrashlytics.setUserId({ userId: sentUserId }).catch(sendAgainNextTime));
  }
};

export const markWeekProcessingStage = (
  stage: string,
  player?: Player | null,
  context: Record<string, unknown> = {}
) => {
  const safeStage = sanitizeName(stage, 'stage');
  const nowIso = new Date().toISOString();
  const requestedSaveSlot = context.save_slot !== undefined
    ? context.save_slot as string | number
    : getReportSaveSlot(player);
  const previous = readWeekProcessingDebugSnapshot(requestedSaveSlot);
  const runId = String(context.run_id || previous?.run_id || `week_${Date.now().toString(36)}`).slice(0, 90);
  const isNewRun = previous?.run_id !== runId || safeStage === 'start';
  const startedAt = isNewRun ? nowIso : previous?.started_at || nowIso;
  const startedAtMs = Date.parse(startedAt);
  const elapsedMs = typeof context.elapsed_ms === 'number'
    ? Math.max(0, Math.round(context.elapsed_ms))
    : Number.isFinite(startedAtMs)
      ? Math.max(0, Date.now() - startedAtMs)
      : undefined;
  // Optional diagnostics must not encode a complete retained career on every
  // click. Explicit detailed traces can sample once at start; persistence still
  // independently verifies the complete prepared/stored player in every mode.
  const sampleSourceSize = safeStage === 'start' && context.measure_save_size === true;
  const shouldMeasureSaveSize = typeof context.save_size === 'number'
    || sampleSourceSize;
  const saveSize = typeof context.save_size === 'number'
    ? context.save_size
    : shouldMeasureSaveSize
      ? estimateSaveSize(player)
      : previous?.save_size || 0;
  const saveSizeBasis: WeekProcessingDebugSnapshot['save_size_basis'] = typeof context.save_size === 'number'
    ? 'EXPLICIT' : sampleSourceSize ? 'SOURCE_AT_WEEK_START'
      : isNewRun ? (previous?.save_size ? 'LAST_RECORDED' : 'UNKNOWN')
        : previous?.save_size_basis || (previous?.save_size ? 'LAST_RECORDED' : 'UNKNOWN');
  const writesCheckpoint = isWeekDebugCheckpoint(safeStage, context);
  const reusePreviousCounts = !writesCheckpoint && !isNewRun && Boolean(previous);
  const playerSnapshot = reusePreviousCounts && previous
    ? {
        age: previous.age,
        week: previous.week,
        pending_events: previous.pending_events,
        commitments: previous.commitments,
        active_releases: previous.active_releases,
        inbox_messages: previous.inbox_messages,
      }
    : getPlayerSnapshot(player);
  const productionSnapshot = reusePreviousCounts && previous
    ? {
        production_house_projects: previous.production_house_projects,
        studio_scripts: previous.studio_scripts,
        studio_concepts: previous.studio_concepts,
        pending_return_deals: previous.pending_return_deals,
        studio_balance_m: previous.studio_balance_m,
      }
    : getProductionHouseSnapshot(player);
  const status = String(context.status || (safeStage.includes('fail') ? 'failed' : safeStage === 'success' ? 'success' : 'running'));
  const error = context.error ? getErrorMessage(context.error) : undefined;
  const screen = context.screen !== undefined ? String(context.screen).slice(0, 90) : previous?.screen;
  const saveSlot = requestedSaveSlot || previous?.save_slot;
  const numericContext = (key: string, fallback?: number) => (
    typeof context[key] === 'number' && Number.isFinite(context[key] as number)
      ? context[key] as number
      : fallback
  );

  const previousUpdatedAtMs = previous?.updated_at ? Date.parse(previous.updated_at) : NaN;
  const stageDurationMs = !isNewRun && Number.isFinite(previousUpdatedAtMs)
    ? Math.max(0, Date.now() - previousUpdatedAtMs)
    : 0;
  const previousTimeline = isNewRun ? [] : String(previous?.stage_timeline || '')
    .split('|')
    .filter(Boolean)
    .slice(-19);
  const stageTimeline = [...previousTimeline, `${safeStage}:${stageDurationMs}`].join('|').slice(-900);
  const previousSlowestMs = isNewRun ? 0 : Number(previous?.slowest_stage_ms || 0);
  const stageIsSlowest = stageDurationMs >= previousSlowestMs;
  const slowestStageMs = stageIsSlowest ? stageDurationMs : previousSlowestMs;
  const slowestStage = stageIsSlowest ? safeStage : previous?.slowest_stage;
  const snapshot: WeekProcessingDebugSnapshot = {
    run_id: runId,
    status,
    stage: safeStage,
    age: numericContext('age', playerSnapshot.age as number | undefined),
    week: numericContext('week', playerSnapshot.week as number | undefined),
    screen,
    save_slot: saveSlot,
    started_at: startedAt,
    updated_at: nowIso,
    elapsed_ms: elapsedMs,
    save_size: saveSize,
    save_size_mb: saveSize ? Math.round((saveSize / 1000000) * 10) / 10 : 0,
    save_size_basis: saveSizeBasis,
    pending_events: numericContext('pending_events', playerSnapshot.pending_events as number | undefined),
    commitments: numericContext('commitments', playerSnapshot.commitments as number | undefined),
    active_releases: numericContext('active_releases', playerSnapshot.active_releases as number | undefined),
    inbox_messages: numericContext('inbox_messages', playerSnapshot.inbox_messages as number | undefined),
    production_house_projects: numericContext('production_house_projects', productionSnapshot.production_house_projects),
    studio_scripts: numericContext('studio_scripts', productionSnapshot.studio_scripts),
    studio_concepts: numericContext('studio_concepts', productionSnapshot.studio_concepts),
    pending_return_deals: numericContext('pending_return_deals', productionSnapshot.pending_return_deals),
    studio_balance_m: numericContext('studio_balance_m', productionSnapshot.studio_balance_m),
    error,
    slowest_stage: slowestStage,
    slowest_stage_ms: slowestStageMs,
    stage_timeline: stageTimeline,
    interrupted_stage: previous?.interrupted_stage,
  };

  liveWeekDebugSnapshot = snapshot;
  liveWeekDebugSnapshotDirty = true;
  if (writesCheckpoint) writeWeekProcessingDebugSnapshot(snapshot);
  markTraceAction(`week_${safeStage}`, {
    flow: 'process_week',
    save_slot: saveSlot,
    save_size: saveSize,
    week_process_stage: safeStage,
    week_process_status: status,
    week_process_run_id: runId,
    week_process_elapsed_ms: elapsedMs,
    week_process_error: error,
  }, { publishNative: writesCheckpoint });
  // Keep detailed timing locally for the support report. Native bridge calls are
  // intentionally limited to lifecycle boundaries so tracing never causes a stutter.
  const shouldPublishNativeCheckpoint = [
    'start',
    'game_loop_done',
    'persist_prepare_done',
    'indexeddb_write_done',
    'success',
    'failed',
  ].includes(safeStage);
  if (shouldPublishNativeCheckpoint) {
    setCrashContext(player, {
      flow: 'process_week',
      week_stage: safeStage,
      week_status: status,
      week_run_id: runId,
      week_elapsed_ms: elapsedMs,
      week_save_size: saveSize,
      week_save_size_basis: saveSizeBasis,
      week_error: error,
      week_slowest_stage: slowestStage,
      week_slowest_stage_ms: slowestStageMs,
      save_slot: saveSlot,
      screen,
    });
    addBreadcrumb(`week_processing:${safeStage}`, {
      run_id: runId,
      status,
      elapsed_ms: elapsedMs,
      save_size: saveSize,
      slowest_stage: slowestStage,
      slowest_stage_ms: slowestStageMs,
      save_slot: saveSlot,
      screen,
      error,
    });


  }
};

export const recoverInterruptedWeekProcessingTrace = (
  player?: Player | null,
  context: { saveSlot?: string | number; screen?: string } = {},
) => {
  const saveSlot = context.saveSlot ?? getReportSaveSlot(player);
  const previous = readWeekProcessingDebugSnapshot(saveSlot);
  if (!previous || !['started', 'running'].includes(String(previous.status))) return null;

  const nowIso = new Date().toISOString();
  const interruptedStage = previous.stage || 'unknown';
  const snapshot: WeekProcessingDebugSnapshot = {
    ...previous,
    status: 'interrupted',
    stage: 'interrupted_on_resume',
    interrupted_stage: interruptedStage,
    updated_at: nowIso,
    screen: context.screen || previous.screen,
    save_slot: saveSlot || previous.save_slot,
    stage_timeline: `${String(previous.stage_timeline || '').slice(-760)}|interrupted_on_resume:0`.replace(/^\|/, ''),
  };
  if (!liveWeekDebugSnapshot || normalizeDebugSaveSlot(liveWeekDebugSnapshot.save_slot) === normalizeDebugSaveSlot(snapshot.save_slot)) {
    liveWeekDebugSnapshot = snapshot;
  }
  writeWeekProcessingDebugSnapshot(snapshot);
  markTraceAction('week_interrupted_on_resume', {
    flow: 'process_week',
    save_slot: snapshot.save_slot,
    week_process_stage: interruptedStage,
    week_process_status: 'interrupted',
    week_process_run_id: snapshot.run_id,
    week_process_elapsed_ms: snapshot.elapsed_ms,
  });
  addBreadcrumb('week_processing:interrupted_on_resume', {
    run_id: snapshot.run_id,
    interrupted_stage: interruptedStage,
    save_slot: snapshot.save_slot,
  });
  return snapshot;
};

/* Week Ahead (2026-11-12): inside the background worker there is no native bridge. The worker collects these
   reports and the main thread sends them on when the week is used. Unset on the main thread. */
let nonFatalSink: ((error: unknown, label: string, context: Record<string, unknown>) => void) | null = null;
export const setNonFatalSink = (sink: typeof nonFatalSink): void => { nonFatalSink = sink; };

/** A stable small number per non-fatal label (the iOS error code, the Android frame's line). */
const nonFatalLabelCode = (label: string): number => {
  let hash = 5381;
  for (let index = 0; index < label.length; index++) hash = ((hash * 33) ^ label.charCodeAt(index)) >>> 0;
  return 1000 + (hash % 900000);
};
export const recordNonFatal = (
  error: unknown,
  label: string,
  context: Record<string, unknown> = {}
) => {
  if (nonFatalSink) { nonFatalSink(error, label, context); return; }
  if (!isNativeTelemetry()) return;
  const message = getErrorMessage(error);
  /* 24 Nov 2026: a storage error carries the device's own error and how many opens were tried (indexedDbResilience) */
  const storageDetail = error && typeof error === 'object' && typeof (error as { deviceError?: unknown }).deviceError === 'string'
    ? { device_error: (error as { deviceError: string }).deviceError, storage_attempts: Number((error as { attempts?: unknown }).attempts) || 1 }
    : {};
  const safeContext = sanitizeParams({ ...getCompactTraceParams(), ...storageDetail, ...context });
  const keysAndValues = Object.entries(safeContext).map(([key, value]) => ({
    key,
    value,
    type: getCrashKeyType(value),
  }));
  addBreadcrumb(`nonfatal:${label}`, { message, ...safeContext });
  Object.entries(safeContext).forEach(([key, value]) => setCrashKey(key, value));
  /* Phase 1 (2026-11-17): one Crashlytics issue per label. Every non-fatal used to share one domain (iOS) or one
     plain JavaScriptException (Android), so all of them merged into a single issue. iOS now gets a domain and code
     per label; Android a one-frame stack per label (the plugin ignores domain and code there). */
  const labelName = sanitizeName(label, 'nonfatal');
  const labelCode = nonFatalLabelCode(labelName);
  void runSafely(`nonfatal:${label}`, () =>
    FirebaseCrashlytics.recordException(Capacitor.getPlatform() === 'android'
      ? { message: `${label}: ${message}`.slice(0, 900), stacktrace: [{ functionName: labelName, fileName: 'ActorEmpire.nonfatal', lineNumber: labelCode }], keysAndValues }
      : { message: `${label}: ${message}`.slice(0, 900), domain: `ActorEmpire.${labelName}`, code: labelCode, keysAndValues })
  );
};

export const markGameCheckpoint = (
  checkpoint: string,
  player?: Player | null,
  context: Record<string, unknown> = {}
) => {
  if (!isNativeTelemetry()) return;
  const safeCheckpoint = sanitizeName(checkpoint, 'checkpoint');
  const snapshot = sanitizeParams({
    checkpoint: safeCheckpoint,
    ...getPlayerSnapshot(player),
    ...context,
  });

  markTraceAction(`checkpoint_${safeCheckpoint}`, {
    last_checkpoint: safeCheckpoint,
    last_event_id: snapshot.event_id || snapshot.issue_id || snapshot.source || safeCheckpoint,
    last_screen: snapshot.screen,
    save_slot: snapshot.save_slot,
    greenlight_step: snapshot.step,
    active_project_phase: snapshot.project_phase || snapshot.active_project_phase,
    acquisition_studio_id: snapshot.acquisition_studio_id,
    acquisition_state: snapshot.acquisition_state,
    acquisition_case_status: snapshot.acquisition_case_status,
    acquisition_offer_type: snapshot.acquisition_offer_type,
    acquisition_funding_source: snapshot.acquisition_funding_source,
    acquisition_offer_m: snapshot.acquisition_offer_m,
    acquisition_diligence_complete: snapshot.acquisition_diligence_complete,
    acquisition_result: snapshot.acquisition_result,
    acquisition_reason: snapshot.acquisition_reason,
  });
  addBreadcrumb(`checkpoint:${safeCheckpoint}`, snapshot);
  setCrashKey('last_checkpoint', safeCheckpoint);
  Object.entries(snapshot).forEach(([key, value]) => setCrashKey(`last_${key}`, value));

  if (shouldSendCheckpointEvent(safeCheckpoint)) {
    trackGameEvent('game_checkpoint', snapshot);
  }
};

export const recordFlowFailure = (
  error: unknown,
  flow: string,
  player?: Player | null,
  context: Record<string, unknown> = {}
) => {
  if (!isNativeTelemetry()) return;
  const safeFlow = sanitizeName(flow, 'flow');
  markGameCheckpoint(`${safeFlow}_failed`, player, context);
  recordNonFatal(error, `${safeFlow}_failed`, {
    flow: safeFlow,
    ...getPlayerSnapshot(player),
    ...context,
  });
  trackGameEvent('game_flow_failed', {
    flow: safeFlow,
    ...getPlayerSnapshot(player),
    ...context,
  });
};

const createIssueId = () => {
  const randomSuffix = Math.random().toString(36).slice(2, 7);
  return `ae_${Date.now().toString(36)}_${randomSuffix}`;
};

/* AE-016: a report that could not reach Firestore stayed only in this cache and was never sent again. Each cached
   report now carries its delivery: 'queued' until Firestore has it, 'sent' after. Queued reports go again at the next
   start-up (after sign-in), oldest first, stopping at the first failure; a report gets a few tries within two weeks.
   The issue ID is the document ID, so a report that did arrive answers 409 on a resend and counts as sent. */
const LOCAL_ISSUE_REPORTS_KEY = 'actorEmpireIssueReports';
const ISSUE_REPORT_MAX_ATTEMPTS = 6;
const ISSUE_REPORT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
export type IssueReportDelivery = 'queued' | 'sent';
type LocalIssueReport = Record<string, unknown> & {
  issue_id?: string;
  created_at?: string;
  delivery?: IssueReportDelivery;
  delivery_attempts?: number;
  delivery_error?: string;
};
const issueReportDeliveryListeners = new Set<(issueId: string, delivery: IssueReportDelivery) => void>();

const readLocalIssueReports = (): LocalIssueReport[] => {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_ISSUE_REPORTS_KEY) || '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is LocalIssueReport => Boolean(item) && typeof item === 'object')
      : [];
  } catch {
    return [];
  }
};

const writeLocalIssueReports = (reports: LocalIssueReport[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_ISSUE_REPORTS_KEY, JSON.stringify(reports.slice(0, 10)));
  } catch (error) {
    console.warn('[Firebase] local issue report cache skipped', error);
  }
};

const persistLocalIssueReport = (report: Record<string, unknown>) => {
  writeLocalIssueReports([{ ...report, delivery: 'queued', delivery_attempts: 0 }, ...readLocalIssueReports()]);
};

const updateLocalIssueReport = (issueId: string, patch: Partial<LocalIssueReport>) => {
  const reports = readLocalIssueReports();
  const index = reports.findIndex(report => report.issue_id === issueId);
  if (index < 0) return;
  reports[index] = { ...reports[index], ...patch };
  writeLocalIssueReports(reports);
  const delivery = patch.delivery;
  if (delivery) issueReportDeliveryListeners.forEach(listener => listener(issueId, delivery));
};

export const getIssueReportDelivery = (issueId: string): IssueReportDelivery | null =>
  readLocalIssueReports().find(report => report.issue_id === issueId)?.delivery ?? null;

export const onIssueReportDeliveryChanged = (listener: (issueId: string, delivery: IssueReportDelivery) => void) => {
  issueReportDeliveryListeners.add(listener);
  return () => { issueReportDeliveryListeners.delete(listener); };
};

const withoutDeliveryFields = (report: LocalIssueReport): Record<string, unknown> => {
  const copy: Record<string, unknown> = { ...report };
  delete copy.delivery;
  delete copy.delivery_attempts;
  delete copy.delivery_error;
  return copy;
};

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields: Record<string, FirestoreValue> } };

const toFirestoreValue = (value: unknown): FirestoreValue => {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { integerValue: '0' };
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.slice(0, 20).map(toFirestoreValue),
      },
    };
  }
  if (typeof value === 'object') {
    const fields = Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => Boolean(key))
        .slice(0, 80)
        .map(([key, nestedValue]) => [sanitizeName(key, 'field'), toFirestoreValue(nestedValue)])
    );
    return { mapValue: { fields } };
  }
  return { stringValue: String(value).slice(0, 1500) };
};

const toFirestoreFields = (report: Record<string, unknown>) => Object.fromEntries(
  Object.entries(report)
    .filter(([key]) => Boolean(key))
    .map(([key, value]) => [sanitizeName(key, 'field'), toFirestoreValue(value)])
);

/** Phase 1 (2026-11-17), plan item 8: reads config/switches for the NEXT launch (services/remoteSwitches.ts).
 *  A missing document resets the device to the defaults; a refused read (no read rule yet) keeps what it had. */
export const fetchRemoteSwitchesForNextLaunch = async () => {
  if (!Capacitor.isNativePlatform()) return;
  const auth = await getFreshAnonymousAuth();
  if (!auth?.idToken) return;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${FIREBASE_WEB_CONFIG.projectId}/databases/(default)/documents/config/switches`;
  const response = await withTimeout(
    fetch(endpoint, { headers: { Authorization: `Bearer ${auth.idToken}` } }),
    AUTH_BOOTSTRAP_TIMEOUT_MS,
    'Firestore switches read'
  );
  if (response.status === 404) { keepNoSwitches(); return; }
  if (!response.ok) return;
  keepSwitchDocument(await response.json());
};

const submitIssueReportToFirestore = async (report: Record<string, unknown>) => {
  if (!Capacitor.isNativePlatform()) return;
  const auth = await getFreshAnonymousAuth();
  if (!auth?.idToken) {
    throw new Error('Firestore issue report skipped: anonymous auth token unavailable');
  }

  const issueId = String(report.issue_id || '').trim();
  if (!issueId) throw new Error('Firestore issue report skipped: issue ID unavailable');

  const endpoint = `https://firestore.googleapis.com/v1/projects/${FIREBASE_WEB_CONFIG.projectId}/databases/(default)/documents/${FIRESTORE_ISSUE_REPORT_COLLECTION}?documentId=${encodeURIComponent(issueId)}`;
  const response = await withTimeout(
    fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${auth.idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: toFirestoreFields(report) }),
    }),
    AUTH_BOOTSTRAP_TIMEOUT_MS,
    'Firestore issue report write'
  );

  if (!response.ok) {
    // the issue ID is the document ID: 409 means this report already arrived (a resend after a lost answer)
    if (response.status === 409) return;
    const payload = await response.json().catch(() => ({}));
    const message = payload?.error?.message || `HTTP ${response.status}`;
    throw new Error(`Firestore issue report write failed: ${message}`);
  }
};

let issueReportResendRunning = false;

/** AE-016: sends again the reports this phone could not deliver, oldest first; stops at the first failure (still offline). */
export const resendQueuedIssueReports = async () => {
  if (!Capacitor.isNativePlatform() || issueReportResendRunning) return;
  issueReportResendRunning = true;
  try {
    const now = Date.now();
    const queued = readLocalIssueReports()
      .filter(report => report.delivery === 'queued'
        && typeof report.issue_id === 'string'
        && (Number(report.delivery_attempts) || 0) < ISSUE_REPORT_MAX_ATTEMPTS
        && now - (Date.parse(String(report.created_at || '')) || 0) < ISSUE_REPORT_MAX_AGE_MS)
      .reverse();
    for (const report of queued) {
      const issueId = report.issue_id as string;
      try {
        await submitIssueReportToFirestore(withoutDeliveryFields(report));
        updateLocalIssueReport(issueId, { delivery: 'sent', delivery_error: '' });
        trackGameEvent('issue_report_firestore_saved', { issue_id: issueId, category: String(report.category || ''), resent: true });
      } catch (error) {
        updateLocalIssueReport(issueId, {
          delivery_attempts: (Number(report.delivery_attempts) || 0) + 1,
          delivery_error: getErrorMessage(error).slice(0, 200),
        });
        break;
      }
    }
  } finally {
    issueReportResendRunning = false;
  }
};

export type PlayerIssueReportPayload = {
  category: string;
  details?: string;
  currentPage?: string;
  currentScreen?: string;
  extra?: Record<string, unknown>;
};

export const submitPlayerIssueReport = (
  player: Player,
  payload: PlayerIssueReportPayload
) => {
  const issueId = createIssueId();
  const category = sanitizeName(payload.category || 'OTHER', 'issue');
  const details = String(payload.details || '').trim().slice(0, 500);
  /* Crash fix (19 Nov 2026), FIX-PLAN item 1.10: the career's JSON size is measured once (it builds a string as
     big as the save, 60-170 MB for the players most likely to report) and the same number goes in both places. */
  const saveSize = estimateSaveSize(player);
  markTraceAction('player_issue_report_submit', {
    last_report_id: issueId,
    last_screen: payload.currentScreen || payload.currentPage || 'unknown',
    save_slot: getReportSaveSlot(player),
    save_size: saveSize,
  });
  const runtimeContext = {
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 180) : 'unknown',
    viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown',
    is_native: Capacitor.isNativePlatform(),
  };
  const context = {
    issue_id: issueId,
    category,
    screen: payload.currentScreen || payload.currentPage || 'unknown',
    platform: getTelemetryPlatform(),
    app_version: APP_DISPLAY_VERSION,
    detail_preview: details || 'no_details',
    detail_length: details.length,
    save_slot: getReportSaveSlot(player),
    save_size: saveSize,
    ...getPlayerSnapshot(player),
    ...getProductionHouseSnapshot(player),
    recent_logs: getRecentLogSnapshot(player),
    ...getFirestoreTraceFields(),
    ...getWeekProcessingDebugFields(player),
    ...(category === 'AWARDS' ? getAwardEligibilityDiagnostics(player) : {}),
    ...runtimeContext,
    ...(payload.extra || {}),
  };
  const firestoreReport = {
    ...context,
    details,
    status: 'new',
    source: 'in_app_support',
    firebase_uid: firebaseAuthUserId || '',
    created_at: new Date().toISOString(),
  };

  persistLocalIssueReport(firestoreReport);

  setCrashContext(player, {
    last_manual_issue_id: issueId,
    last_manual_issue_category: category,
    last_manual_issue_screen: context.screen,
    last_manual_issue_platform: context.platform,
  });
  addBreadcrumb('player_issue_reported', context);
  trackGameEvent('player_issue_reported', context);
  recordNonFatal(
    new Error(`${category}: ${details || 'Player submitted a report without details.'}`),
    'player_issue_reported',
    context
  );
  void submitIssueReportToFirestore(firestoreReport)
    .then(() => {
      addBreadcrumb('issue_report_firestore_saved', { issue_id: issueId, category });
      trackGameEvent('issue_report_firestore_saved', { issue_id: issueId, category });
      setCrashKey('last_issue_report_firestore_status', 'saved');
      updateLocalIssueReport(issueId, { delivery: 'sent' });
    })
    .catch((error) => {
      const message = getErrorMessage(error);
      console.warn('[Firebase] Firestore issue report skipped', message);
      addBreadcrumb('issue_report_firestore_failed', { issue_id: issueId, error: message });
      trackGameEvent('issue_report_firestore_failed', {
        issue_id: issueId,
        category,
        error: message,
      });
      setCrashKey('last_issue_report_firestore_status', 'failed');
      setCrashKey('last_issue_report_firestore_error', message);
      // stays queued: resendQueuedIssueReports sends it at the next start-up
      updateLocalIssueReport(issueId, { delivery_attempts: 1, delivery_error: message.slice(0, 200) });
    });

  return issueId;
};

/* 21 Nov 2026 (React #185 on 1.0.30: Crashlytics showed only React's own throw site, so the component could not be told):
   a JS error's own stack goes along, compacted to `name@file:line:col` per frame with no host, so each minified frame can
   be mapped back with the build's source map. Works for Chrome/WebView ("at f (url:l:c)") and WebKit ("f@url:l:c"). */
export const compactJsStack = (stack: unknown, maxFrames = 12): string => {
  if (typeof stack !== 'string' || !stack) return '';
  return stack.split('\n')
    .map(line => line.trim())
    .filter(line => /:\d+:\d+\)?$/.test(line))
    .slice(0, maxFrames)
    .map(line => line
      .replace(/^at\s+/, '')
      .replace(/\(?(?:[a-z][a-z0-9+.-]*):\/\/[^\s)]*\/([^/\s)]+:\d+:\d+)\)?/gi, '@$1')
      .replace(/\s+@/, '@')
      .replace(/@@/, '@'))
    .join(' < ')
    .slice(0, 900);
};

/* The component stack React gave for an error it could not hand to a boundary (index.tsx onUncaughtError); the window
   'error' report of the same error carries it, so React's error still makes one report, as before. */
const reactComponentStacks = new WeakMap<object, string>();
export const noteReactComponentStack = (error: unknown, componentStack: unknown): void => {
  if (!error || typeof error !== 'object') return;
  const compact = compactJsStack(componentStack, 16);
  if (compact) reactComponentStacks.set(error, compact);
};

export const installGlobalTelemetryHandlers = () => {
  if (typeof window === 'undefined' || !isNativeTelemetry()) return;
  const globalWindow = window as typeof window & { __actorEmpireTelemetryInstalled?: boolean };
  if (globalWindow.__actorEmpireTelemetryInstalled) return;
  globalWindow.__actorEmpireTelemetryInstalled = true;

  window.addEventListener('error', (event) => {
    recordNonFatal(event.error || event.message, 'global_js_error', {
      source: event.filename || 'unknown',
      line: event.lineno || 0,
      column: event.colno || 0,
      js_stack: compactJsStack((event.error as { stack?: unknown } | null)?.stack),
      ...(event.error && typeof event.error === 'object' && reactComponentStacks.has(event.error)
        ? { component_stack: reactComponentStacks.get(event.error) }
        : {}),
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    recordNonFatal(event.reason || 'Unhandled promise rejection', 'global_unhandled_rejection', {
      promise: 'unhandled',
      js_stack: compactJsStack((event.reason as { stack?: unknown } | null)?.stack),
    });
  });
};

/* Phase 1 (2026-11-17): Firebase Performance keeps at most 5 attributes per trace; stop-time attributes use what is left. */
const traceStartAttributeCounts = new Map<string, number>();
export const startPerformanceTrace = (traceName: string, attributes: Record<string, unknown> = {}) => {
  if (!isNativeTelemetry()) return;
  const safeTraceName = sanitizeName(traceName, 'game_trace');
  if (activeTraceStarts.has(safeTraceName) || stoppingTraceNames.has(safeTraceName)) {
    console.warn(`[Firebase] trace-start:${safeTraceName} skipped`, { errorMessage: 'trace already active' });
    return;
  }

  const startAttributes = Object.entries(sanitizeParams(attributes)).slice(0, 5);
  traceStartAttributeCounts.set(safeTraceName, startAttributes.length);
  const startPromise = (async () => {
    try {
      await FirebasePerformance.startTrace({ traceName: safeTraceName });
      await Promise.all(
        startAttributes.map(([attribute, value]) =>
          FirebasePerformance.putAttribute({
            traceName: safeTraceName,
            attribute: sanitizeName(attribute, 'attribute'),
            value: String(value).slice(0, 40),
          })
        )
      );
      return true;
    } catch (error) {
      console.warn(`[Firebase] trace-start:${safeTraceName} skipped`, error);
      activeTraceStarts.delete(safeTraceName);
      stoppingTraceNames.delete(safeTraceName);
      return false;
    }
  })();

  activeTraceStarts.set(safeTraceName, startPromise);
};

export const stopPerformanceTrace = (
  traceName: string,
  metrics: Record<string, number> = {},
  /** Phase 1 (2026-11-17): attributes only known at the end (path, forced_ad), set through putAttribute before the stop. */
  attributes: Record<string, unknown> = {},
) => {
  if (!isNativeTelemetry()) return;
  const safeTraceName = sanitizeName(traceName, 'game_trace');
  const startPromise = activeTraceStarts.get(safeTraceName);
  if (stoppingTraceNames.has(safeTraceName)) {
    console.warn(`[Firebase] trace-stop:${safeTraceName} skipped`, { errorMessage: 'trace stop already pending' });
    return;
  }
  if (!startPromise) {
    console.warn(`[Firebase] trace-stop:${safeTraceName} skipped`, { errorMessage: 'trace was not active' });
    return;
  }

  stoppingTraceNames.add(safeTraceName);
  void runSafely(`trace-stop:${safeTraceName}`, async () => {
    const didStart = await startPromise;
    try {
      if (!didStart) return;
      const room = Math.max(0, 5 - (traceStartAttributeCounts.get(safeTraceName) ?? 0));
      await Promise.all(
        Object.entries(sanitizeParams(attributes)).slice(0, room).map(([attribute, value]) =>
          FirebasePerformance.putAttribute({
            traceName: safeTraceName,
            attribute: sanitizeName(attribute, 'attribute'),
            value: String(value).slice(0, 40),
          })
        )
      );
      await Promise.all(
        Object.entries(metrics)
          .filter(([, value]) => Number.isFinite(value))
          .slice(0, 10)
          .map(([metricName, num]) =>
            FirebasePerformance.putMetric({
              traceName: safeTraceName,
              metricName: sanitizeName(metricName, 'metric'),
              num,
            })
          )
      );
      await FirebasePerformance.stopTrace({ traceName: safeTraceName });
    } finally {
      activeTraceStarts.delete(safeTraceName);
      stoppingTraceNames.delete(safeTraceName);
      traceStartAttributeCounts.delete(safeTraceName);
    }
  });
};
/** Phase 1 (2026-11-17): whether a trace is running (started and not yet stopping). */
export const isPerformanceTraceActive = (traceName: string): boolean => {
  const safeTraceName = sanitizeName(traceName, 'game_trace');
  return activeTraceStarts.has(safeTraceName) && !stoppingTraceNames.has(safeTraceName);
};
