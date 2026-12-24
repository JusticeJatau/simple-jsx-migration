/**
 * Echo8V Notification Storage Adapter (MongoDB)
 *
 * Purpose:
 *   Creates and connects the durable storage adapter used by `@echo8v/notifications`
 *   to claim incoming events atomically, enforce idempotency, store failure history,
 *   and support recovery of incomplete notifications.
 *
 * Role in Echo8V integration:
 *   Reuses the package's existing `createStorageAdapter()` factory from
 *   `"@echo8v/notifications/storage-adapters"`. Do not create a custom storage
 *   engine unless you have special database requirements.
 *
 * Communicates with:
 *   - Imported by `services/echo8vNotificationService.js`.
 *
 * Customization required:
 *   - Set the database environment variable(s) listed in `.env.example`.
 *   - npm install mongodb
 *   - OPTIONAL: Customize `tableName` / `collectionName` or pass your app's
 *     existing pool/client directly using the provider-specific adapter class.
 *
 * Production note: Uses MongoDB via the existing MongoEcho8VStorageAdapter.
 * Credentials are loaded exclusively from process.env.MONGODB_URI.
 */

import { createStorageAdapter } from "@echo8v/notifications/storage-adapters";
// Requires optional peer dependency: npm install mongodb

/** @type {Promise<import("@echo8v/notifications/storage").Echo8VStorageAdapter> | null} */
let storagePromise = null;

/**
 * Initializes and connects a new Echo8V storage adapter instance.
 *
 * @returns {Promise<import("@echo8v/notifications/storage").Echo8VStorageAdapter>}
 */
export async function createEcho8VStorage() {
  const uri = process.env.MONGODB_URI || process.env.ECHO8V_MONGODB_URI;
  if (!uri) {
    throw new Error(
      "Missing MONGODB_URI (or ECHO8V_MONGODB_URI) environment variable for Echo8V MongoDB storage.",
    );
  }

  return createStorageAdapter({
    provider: "mongodb",
    uri,
    // Optional database name override when not embedded in MONGODB_URI.
    ...(process.env.ECHO8V_MONGODB_DB ? { dbName: process.env.ECHO8V_MONGODB_DB } : {}),
    // OPTIONAL: Customize collection name for webhook idempotency records.
    collectionName: "echo8v_webhook_events",
    // Automatically creates unique and recovery indexes on the collection.
    initializeSchema: true,
  });
}

/**
 * Returns a cached singleton Echo8V storage adapter promise so multiple
 * imports reuse the same underlying database connection/pool.
 *
 * OPTIONAL: Call `(await getEcho8VStorage()).close?.()` during graceful
 * process shutdown (`SIGTERM` / `SIGINT`).
 *
 * @returns {Promise<import("@echo8v/notifications/storage").Echo8VStorageAdapter>}
 */
export function getEcho8VStorage() {
  if (!storagePromise) {
    storagePromise = createEcho8VStorage().catch((err) => {
      storagePromise = null;
      throw err;
    });
  }
  return storagePromise;
}
