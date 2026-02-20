"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEmbedding = getEmbedding;
exports.formationToString = formationToString;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("./config");
const VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";
async function getEmbedding(text) {
    try {
        const response = await axios_1.default.post(VOYAGE_API_URL, {
            input: [text], // Voyage expects a list of strings
            model: "voyage-large-2", // Default model, or use what's consistent
        }, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${config_1.config.voyageApiKey}`,
            },
        });
        // Response format: { data: [{ embedding: [...] }] }
        if (response.data && response.data.data && response.data.data.length > 0) {
            return response.data.data[0].embedding;
        }
        else {
            throw new Error("No embedding found in response");
        }
    }
    catch (error) {
        console.error("Voyage AI Error:", error.response?.data || error.message);
        throw new Error("Failed to generate embedding");
    }
}
// Convert formation coordinates to a string representation for embedding
// Simple strategy: "Formation with dancers at (x1,y1), (x2,y2)..."
function formationToString(coords) {
    // Sort by ID to ensure deterministic ordering if IDs are consistent
    // Or just serialize as is.
    const description = coords.map(c => `Dancer ${c.id} at ${c.x},${c.y}`).join("; ");
    return `Dance formation: ${description}`;
}
