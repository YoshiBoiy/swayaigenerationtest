import dotenv from 'dotenv';
import path from 'path';

// Load env: try server/.env then project root .env
const serverEnv = path.join(__dirname, '../.env');
const rootEnv = path.join(__dirname, '../../.env');
dotenv.config({ path: serverEnv });
dotenv.config({ path: rootEnv }); // root .env overrides if present

export const config = {
    port: process.env.PORT || 3001,
    mongoUri: process.env.MONGODB_URI || "",
    dbName: process.env.DB_NAME || "sway_db",
    collectionName: process.env.COLLECTION_NAME || "formations",
    segmentsCollection: process.env.SEGMENTS_COLLECTION || "segments",
    voyageApiKey: process.env.VOYAGE_API_KEY || "",
};

// Simple validation
if (!config.mongoUri) console.warn("Missing MONGODB_URI");
if (!config.voyageApiKey) console.warn("Missing VOYAGE_API_KEY");
