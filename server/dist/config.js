"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Load env vars from .env file
dotenv_1.default.config({ path: path_1.default.join(__dirname, '../.env') });
exports.config = {
    port: process.env.PORT || 3001,
    mongoUri: process.env.MONGODB_URI || "mongodb+srv://sway2.qw1oh8e.mongodb.net/yashmshelar_db_user:mM9T3NPN1C1wXtNP@videos.qsevmp6.mongodb.net/?retryWrites=true&w=majority",
    dbName: process.env.DB_NAME || "sway_db",
    collectionName: process.env.COLLECTION_NAME || "formations",
    voyageApiKey: process.env.VOYAGE_API_KEY || "pa-rW2e1_90xcvMI6aVXqvoDnv8-PDhIhYYZC4JH0vh9iM",
};
// Simple validation
if (!exports.config.mongoUri)
    console.warn("Missing MONGODB_URI");
if (!exports.config.voyageApiKey)
    console.warn("Missing VOYAGE_API_KEY");
