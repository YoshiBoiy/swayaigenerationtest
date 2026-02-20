"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const zod_1 = require("zod");
const voyage_1 = require("./voyage");
const db_1 = require("./db");
const router = express_1.default.Router();
// GET /api/formations/diagnose - Check DB, embeddings, and vector search
router.get('/diagnose', async (_req, res) => {
    const result = { ok: true, checks: {} };
    try {
        const collection = (0, db_1.getCollection)();
        const count = await collection.countDocuments();
        result.checks.db = { connected: true, documentCount: count };
        // Test embedding (Voyage)
        try {
            const testEmbed = await (0, voyage_1.getEmbedding)("Dance formation: Dancer 1 at 0,0");
            result.checks.embeddings = {
                working: true,
                dimensions: testEmbed?.length ?? 0
            };
        }
        catch (e) {
            result.checks.embeddings = {
                working: false,
                error: e?.message ?? String(e)
            };
            result.ok = false;
        }
        // Test vector search (only if we have docs and embeddings worked)
        const checks = result.checks;
        if (count > 0 && checks.embeddings?.working) {
            try {
                const testEmbed = await (0, voyage_1.getEmbedding)("Dance formation: Dancer 1 at 10,10");
                const pipeline = [
                    { $vectorSearch: { index: "formation_index", path: "embedding", queryVector: testEmbed, numCandidates: 5, limit: 1 } },
                    { $project: { _id: 1, name: 1 } }
                ];
                const vecResults = await collection.aggregate(pipeline).toArray();
                result.checks.vectorSearch = {
                    working: true,
                    retrievedCount: vecResults?.length ?? 0
                };
            }
            catch (e) {
                result.checks.vectorSearch = {
                    working: false,
                    error: e?.message ?? String(e)
                };
                result.ok = false;
            }
        }
        else {
            result.checks.vectorSearch = {
                working: null,
                reason: count === 0 ? "No documents in collection" : "Embeddings check failed"
            };
        }
        res.json(result);
    }
    catch (error) {
        console.error("Diagnose error", error);
        res.status(500).json({
            ok: false,
            error: error?.message ?? "Database not initialized or connection failed",
            checks: result.checks
        });
    }
});
// Schema for a single dancer's coordinates
const DancerSchema = zod_1.z.object({
    id: zod_1.z.union([zod_1.z.string(), zod_1.z.number()]),
    x: zod_1.z.number(),
    y: zod_1.z.number(),
    metadata: zod_1.z.any().optional(),
});
// Schema for formation input
const FormationSchema = zod_1.z.object({
    name: zod_1.z.string().optional(),
    coords: zod_1.z.array(DancerSchema),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    source: zod_1.z.string().optional(),
});
// POST /api/formations/embed - Debug endpoint to see embedding
router.post('/embed', async (req, res) => {
    try {
        const output = FormationSchema.parse(req.body);
        const text = (0, voyage_1.formationToString)(output.coords);
        const embedding = await (0, voyage_1.getEmbedding)(text);
        res.json({ text, embedding });
    }
    catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// POST /api/formations/ingest
router.post('/ingest', async (req, res) => {
    try {
        // Check rudimentary API key for ingest if needed, or open for MVP
        // if (req.headers['x-api-key'] !== process.env.ADMIN_KEY) ...
        const input = FormationSchema.parse(req.body);
        const text = (0, voyage_1.formationToString)(input.coords);
        const embedding = await (0, voyage_1.getEmbedding)(text);
        const doc = {
            ...input,
            embedding,
            createdAt: new Date(),
        };
        const collection = (0, db_1.getCollection)();
        const result = await collection.insertOne(doc);
        res.json({ success: true, id: result.insertedId });
    }
    catch (error) {
        console.error("Ingest error", error);
        res.status(500).json({ error: error.message });
    }
});
// POST /api/formations/search
router.post('/search', async (req, res) => {
    try {
        const input = FormationSchema.parse(req.body);
        const text = (0, voyage_1.formationToString)(input.coords);
        const embedding = await (0, voyage_1.getEmbedding)(text);
        const collection = (0, db_1.getCollection)();
        // Atlas Vector Search Aggregation
        const pipeline = [
            {
                $vectorSearch: {
                    index: "formation_index", // Must match Atlas index name
                    path: "embedding",
                    queryVector: embedding,
                    numCandidates: 100,
                    limit: 5
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    coords: 1,
                    tags: 1,
                    score: { $meta: "vectorSearchScore" }
                }
            }
        ];
        const results = await collection.aggregate(pipeline).toArray();
        res.json({ results });
    }
    catch (error) {
        console.error("Search error", error);
        res.status(500).json({ error: error.message });
    }
});
// POST /api/formations/generate
// RAG: Retrieval Augmented Generation
router.post('/generate', async (req, res) => {
    try {
        const input = FormationSchema.parse(req.body);
        const text = (0, voyage_1.formationToString)(input.coords);
        let embedding;
        try {
            embedding = await (0, voyage_1.getEmbedding)(text);
        }
        catch (e) {
            console.error("Generate: embedding failed", e);
            return res.status(503).json({ error: "Embedding service failed. Check VOYAGE_API_KEY and network." });
        }
        const collection = (0, db_1.getCollection)();
        // 1. Retrieve similar formations (RAG context). Fallback to [] if vector search fails.
        let contextFormations = [];
        const pipeline = [
            {
                $vectorSearch: {
                    index: "formation_index",
                    path: "embedding",
                    queryVector: embedding,
                    numCandidates: 50,
                    limit: 3
                }
            },
            {
                $project: { _id: 0, coords: 1, name: 1 }
            }
        ];
        try {
            contextFormations = await collection.aggregate(pipeline).toArray();
        }
        catch (e) {
            console.warn("Generate: vector search failed, continuing without context", e?.message ?? e);
            // Continue: we still return deterministic generated formations below
        }
        // 2. Generate "Next" Formation
        // MVP Strategy: Take the input, apply a transformation based on the "average" movement of retrieved formations 
        // OR simpler: Just offset the input slightly as a placeholder "move" if no real logic yet.
        // For a dance app, a simple "expansion" or "rotation" is a good baseline.
        // Let's implement a simple "Explode" effect: move everyone away from center by 10%
        // And a "Rotate" effect.
        // Calculate center
        const cx = input.coords.reduce((sum, c) => sum + c.x, 0) / input.coords.length;
        const cy = input.coords.reduce((sum, c) => sum + c.y, 0) / input.coords.length;
        const nextCoords = input.coords.map(c => {
            // Expand from center
            const dx = c.x - cx;
            const dy = c.y - cy;
            return {
                ...c,
                x: cx + dx * 1.2, // 20% expansion
                y: cy + dy * 1.2
            };
        });
        // Provide a second option: Random jitter (Organic sway)
        const organicCoords = input.coords.map(c => ({
            ...c,
            x: c.x + (Math.random() - 0.5) * 50,
            y: c.y + (Math.random() - 0.5) * 50
        }));
        res.json({
            context: contextFormations,
            generated: [
                { name: "Expanded", coords: nextCoords, type: "deterministic" },
                { name: "Organic Sway", coords: organicCoords, type: "stochastic" }
            ]
        });
    }
    catch (error) {
        console.error("Generate error", error);
        res.status(500).json({ error: error.message });
    }
});
exports.default = router;
