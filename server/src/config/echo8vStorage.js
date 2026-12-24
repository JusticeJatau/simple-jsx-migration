import "dotenv/config";
import { createMongoClient } from "@echo8v/notifications/mongodb";

export const echo8vStorage = await createMongoClient({
    uri: process.env.MONGODB_URI,
    dbName: process.env.MONGODB_DB_NAME || "tradish",
    collectionName: "echo8v_webhook_events",
    initializeSchema: true,
});