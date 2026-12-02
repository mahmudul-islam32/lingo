/**
 * Opens local storage for this device and wires up the repositories.
 * Falls back to in-memory storage when IndexedDB can't be opened or written
 * (some private browsing modes); `storage.persistent` tells the UI to show the
 * "can't save" notice.
 */
import { createLocalAccountStore, type LocalAccountStore } from "./account";
import { DB_NAME, openDexieStore, type OpenDexieOptions } from "./db";
import { newUuid, systemClock } from "./ids";
import { MemoryLocalStore } from "./memory-store";
import { withQueueEvents } from "./queue-events";
import {
  createLocalProfileRepository,
  createLocalProgressRepository,
  type LocalProfileRepository,
  type LocalProgressRepository,
  type RepositoryDeps,
} from "./repositories";
import type { LocalStore, StorageKind } from "./store";
import { createSyncQueueStore, type SyncQueueStore } from "./sync-queue";
import { warnCorruptRecord, type CorruptRecordReporter } from "./validation";

export interface StorageInfo {
  kind: StorageKind;
  /** False when data is kept in memory only and will be lost when the tab closes. */
  persistent: boolean;
  /** Why IndexedDB wasn't used, for logs. `null` when it is in use. */
  fallbackReason: string | null;
}

export interface LocalSession {
  storage: StorageInfo;
  profile: LocalProfileRepository;
  progress: LocalProgressRepository;
  syncQueue: SyncQueueStore;
  /** The raw store, for the sync engine's own transactions (PLT-014, PLT-015). */
  store: LocalStore;
  /** Guest → account switch (PLT-013). */
  account: LocalAccountStore;
  close(): void;
}

export interface OpenLocalSessionOptions extends OpenDexieOptions {
  now?: () => Date;
  newId?: () => string;
  onCorruptRecord?: CorruptRecordReporter;
  /** Skip IndexedDB entirely (tests, or a future "don't store" setting). */
  forceMemory?: boolean;
}

function wire(
  rawStore: LocalStore,
  deps: RepositoryDeps,
  fallbackReason: string | null,
): LocalSession {
  const store = withQueueEvents(rawStore);
  return {
    storage: { kind: store.kind, persistent: store.persistent, fallbackReason },
    profile: createLocalProfileRepository(store, deps),
    progress: createLocalProgressRepository(store, deps),
    syncQueue: createSyncQueueStore(store, deps.report),
    store,
    account: createLocalAccountStore(store, deps),
    close: () => store.close(),
  };
}

function describe(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}

export async function openLocalSession(
  options: OpenLocalSessionOptions = {},
): Promise<LocalSession> {
  const deps: RepositoryDeps = {
    now: options.now ?? systemClock,
    newId: options.newId ?? newUuid,
    report: options.onCorruptRecord ?? warnCorruptRecord,
  };

  let fallbackReason = "IndexedDB disabled for this session";
  if (!options.forceMemory) {
    let store: LocalStore | null = null;
    try {
      store = await openDexieStore(options);
      const session = wire(store, deps, null);
      // Probe with the real first-launch write: some browsers open IndexedDB but refuse writes.
      await session.profile.bootstrap();
      return session;
    } catch (error) {
      store?.close();
      fallbackReason = describe(error);
    }
  }
  return wire(new MemoryLocalStore(), deps, fallbackReason);
}

let shared: Promise<LocalSession> | null = null;

/** The app-wide session (browser only). Opened once, on first use. */
export function getLocalSession(): Promise<LocalSession> {
  shared ??= openLocalSession();
  return shared;
}

/**
 * Log-out (PLT-017, ADR-020 §8 step 4): closes the shared session and deletes the whole
 * IndexedDB database of this device. Other tabs close their connection on the version
 * change (Dexie default). The next `getLocalSession()` creates a fresh guest.
 */
export async function deleteLocalData(
  options: { name?: string; indexedDB?: IDBFactory } = {},
): Promise<void> {
  const name = options.name ?? DB_NAME;
  const factory = options.indexedDB ?? (typeof indexedDB === "undefined" ? null : indexedDB);
  const open = shared;
  shared = null;
  if (open) {
    try {
      (await open).close();
    } catch {
      // Never opened: nothing to close.
    }
  }
  if (!factory) return;
  await new Promise<void>((resolve) => {
    const request = factory.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    // Another tab still holds it: it closes on `versionchange`; resolve on success.
    request.onblocked = () => undefined;
  });
}

/** Test helper: forget the shared session so the next call opens a new one. */
export function resetLocalSession(): void {
  void shared?.then((s) => s.close());
  shared = null;
}
