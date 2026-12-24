import "dotenv/config";
import { createMongoStorage } from "@echo8v/notifications/mongodb";

export const echo8vStorage = await createMongoStorage({
    uri: process.env.MONGODB_URI,
    dbName: process.env.MONGODB_DB_NAME || "tradish",
    collectionName: "echo8v_webhook_events",
    initializeSchema: true,
});