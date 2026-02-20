import express, { Request, Response } from 'express';
import { z } from 'zod';
import { getEmbedding, formationToString } from './voyage';
import { getCollection, getSegmentsCollection } from './db';

const router = express.Router();

// GET /api/formations/diagnose - Check DB, embeddings, and vector search
router.get('/diagnose', async (_req: Request, res: Response) => {
    const result: Record<string, unknown> = { ok: true, checks: {} };
    try {
        const collection = getCollection();
        const count = await collection.countDocuments();
        (result.checks as Record<string, unknown>).db = { connected: true, documentCount: count };

        // Test embedding (Voyage)
        try {
            const testEmbed = await getEmbedding("Dance formation: Dancer 1 at 0,0");
            (result.checks as Record<string, unknown>).embeddings = {
                working: true,
                dimensions: testEmbed?.length ?? 0
            };
        } catch (e: any) {
            (result.checks as Record<string, unknown>).embeddings = {
                working: false,
                error: e?.message ?? String(e)
            };
            result.ok = false;
        }

        // Test vector search (only if we have docs and embeddings worked)
        const checks = result.checks as Record<string, unknown>;
        if (count > 0 && (checks.embeddings as any)?.working) {
            try {
                const testEmbed = await getEmbedding("Dance formation: Dancer 1 at 10,10");
                const pipeline = [
                    { $vectorSearch: { index: "formation_index", path: "embedding", queryVector: testEmbed, numCandidates: 5, limit: 1 } },
                    { $project: { _id: 1, name: 1 } }
                ];
                const vecResults = await collection.aggregate(pipeline).toArray();
                (result.checks as Record<string, unknown>).vectorSearch = {
                    working: true,
                    retrievedCount: vecResults?.length ?? 0
                };
            } catch (e: any) {
                (result.checks as Record<string, unknown>).vectorSearch = {
                    working: false,
                    error: e?.message ?? String(e)
                };
                result.ok = false;
            }
        } else {
            (result.checks as Record<string, unknown>).vectorSearch = {
                working: null,
                reason: count === 0 ? "No documents in collection" : "Embeddings check failed"
            };
        }

        res.json(result);
    } catch (error: any) {
        console.error("Diagnose error", error);
        res.status(500).json({
            ok: false,
            error: error?.message ?? "Database not initialized or connection failed",
            checks: result.checks
        });
    }
});

// Schema for a single dancer's coordinates
const DancerSchema = z.object({
    id: z.union([z.string(), z.number()]),
    x: z.number(),
    y: z.number(),
    metadata: z.any().optional(),
});

// Schema for formation input
const FormationSchema = z.object({
    name: z.string().optional(),
    coords: z.array(DancerSchema),
    tags: z.array(z.string()).optional(),
    source: z.string().optional(),
});

// POST /api/formations/embed - Debug endpoint to see embedding
router.post('/embed', async (req: Request, res: Response) => {
    try {
        const output = FormationSchema.parse(req.body);
        const text = formationToString(output.coords);
        const embedding = await getEmbedding(text);
        res.json({ text, embedding });
    } catch (error: any) {
        res.status(400).json({ error: error.message });
    }
});

// Sample formations for seeding (16 dancers each, expanded & centered)
const SAMPLE_FORMATIONS = [
    { name: "Line", coords: Array.from({ length: 16 }, (_, i) => ({ id: i + 1, x: 4 + (i / 15) * 24, y: 15 })) },
    { name: "Circle", coords: Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * 2 * Math.PI - Math.PI / 2;
        return { id: i + 1, x: 16 + 10 * Math.cos(a), y: 15 + 10 * Math.sin(a) };
    })},
    { name: "V shape", coords: [
        { id: 1, x: 16, y: 5 }, { id: 2, x: 13, y: 9 }, { id: 3, x: 19, y: 9 },
        { id: 4, x: 10, y: 13 }, { id: 5, x: 16, y: 13 }, { id: 6, x: 22, y: 13 },
        { id: 7, x: 7, y: 17 }, { id: 8, x: 12, y: 17 }, { id: 9, x: 20, y: 17 }, { id: 10, x: 25, y: 17 },
        { id: 11, x: 5, y: 21 }, { id: 12, x: 10, y: 21 }, { id: 13, x: 16, y: 21 }, { id: 14, x: 22, y: 21 }, { id: 15, x: 27, y: 21 }, { id: 16, x: 16, y: 25 },
    ]},
    { name: "Diamond", coords: [
        { id: 1, x: 16, y: 5 }, { id: 2, x: 13, y: 9 }, { id: 3, x: 19, y: 9 },
        { id: 4, x: 10, y: 13 }, { id: 5, x: 16, y: 13 }, { id: 6, x: 22, y: 13 },
        { id: 7, x: 7, y: 17 }, { id: 8, x: 12, y: 17 }, { id: 9, x: 20, y: 17 }, { id: 10, x: 25, y: 17 },
        { id: 11, x: 10, y: 21 }, { id: 12, x: 16, y: 21 }, { id: 13, x: 22, y: 21 },
        { id: 14, x: 13, y: 25 }, { id: 15, x: 19, y: 25 }, { id: 16, x: 16, y: 29 },
    ]},
];

// Throttle for Voyage free tier (3 RPM without payment method)
const delayMs = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const EMBEDDING_DELAY_MS = 21000; // ~3 requests/min

// POST /api/formations/seed - Insert sample formations so similar-formations and RAG return results
router.post('/seed', async (req: Request, res: Response) => {
    try {
        const collection = getCollection();
        let inserted = 0;
        for (let i = 0; i < SAMPLE_FORMATIONS.length; i++) {
            if (i > 0) await delayMs(EMBEDDING_DELAY_MS);
            const formation = SAMPLE_FORMATIONS[i];
            const text = formationToString(formation.coords);
            const embedding = await getEmbedding(text);
            await collection.insertOne({
                ...formation,
                embedding,
                createdAt: new Date(),
            });
            inserted++;
        }
        res.json({ success: true, inserted, message: `Inserted ${inserted} sample formations (16 dancers each). Use Sample Line/Circle/V/Diamond for similar results.` });
    } catch (error: any) {
        console.error("Seed error", error);
        res.status(500).json({ error: error.message });
    }
});

// Normalize segment formation (array of {x,y,...}) to coords format [{id,x,y}]
function segmentFormationToCoords(positions: { x?: number; y?: number }[]): { id: number; x: number; y: number }[] {
    if (!positions || !positions.length) return [];
    return positions.map((p, i) => ({
        id: i,
        x: typeof p.x === 'number' ? p.x : 0,
        y: typeof p.y === 'number' ? p.y : 0,
    }));
}

// POST /api/formations/sync-from-segments - Build formations collection from existing segments
router.post('/sync-from-segments', async (req: Request, res: Response) => {
    try {
        const segmentsCol = getSegmentsCollection();
        const formationsCol = getCollection();
        const limit = Math.min(parseInt(String(req.query.limit || "0"), 10) || 9999, 500);
        const skipExisting = req.query.skipExisting !== 'false';

        const cursor = segmentsCol.find({}).limit(limit);
        let processed = 0, inserted = 0, skipped = 0;
        const segmentIds = new Set<string>();

        for await (const seg of cursor) {
            const formations: unknown[] = seg.formations || [];
            const formationNames: string[] = seg.formationNames || [];
            const segName = seg.name || 'Unknown';
            const segId = seg._id?.toString?.() || '';

            for (let i = 0; i < formations.length; i++) {
                const posList = formations[i];
                if (!Array.isArray(posList) || posList.length === 0) continue;

                const coords = segmentFormationToCoords(posList);
                if (coords.length === 0) continue;

                const formName = (formationNames[i] != null && formationNames[i] !== '') ? String(formationNames[i]) : `${segName} #${i + 1}`;

                if (skipExisting) {
                    const exists = await formationsCol.findOne({ segmentId: seg._id, formationIndex: i });
                    if (exists) { skipped++; continue; }
                }

                if (inserted > 0) await delayMs(EMBEDDING_DELAY_MS);
                const text = formationToString(coords);
                const embedding = await getEmbedding(text);

                await formationsCol.insertOne({
                    segmentId: seg._id,
                    segmentName: segName,
                    formationIndex: i,
                    name: formName,
                    coords,
                    embedding,
                    createdAt: new Date(),
                });
                inserted++;
                segmentIds.add(segId);
            }
            processed++;
        }

        res.json({
            success: true,
            processedSegments: processed,
            insertedFormations: inserted,
            skippedExisting: skipped,
            segmentCount: segmentIds.size,
            message: `Synced ${inserted} formations from ${processed} segments. Create vector index on formations.embedding (1536 dims).`,
        });
    } catch (error: any) {
        console.error("Sync from segments error", error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/formations/ingest
router.post('/ingest', async (req: Request, res: Response) => {
    try {
        // Check rudimentary API key for ingest if needed, or open for MVP
        // if (req.headers['x-api-key'] !== process.env.ADMIN_KEY) ...

        const input = FormationSchema.parse(req.body);
        const text = formationToString(input.coords);
        const embedding = await getEmbedding(text);

        const doc = {
            ...input,
            embedding,
            createdAt: new Date(),
        };

        const collection = getCollection();
        const result = await collection.insertOne(doc);

        res.json({ success: true, id: result.insertedId });
    } catch (error: any) {
        console.error("Ingest error", error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/formations/search
router.post('/search', async (req: Request, res: Response) => {
    try {
        const input = FormationSchema.parse(req.body);
        const text = formationToString(input.coords);
        const embedding = await getEmbedding(text);

        const collection = getCollection();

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

    } catch (error: any) {
        console.error("Search error", error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/formations/generate
// RAG: Retrieval Augmented Generation
router.post('/generate', async (req: Request, res: Response) => {
    try {
        const input = FormationSchema.parse(req.body);
        const text = formationToString(input.coords);
        let embedding: number[];
        try {
            embedding = await getEmbedding(text);
        } catch (e: any) {
            console.error("Generate: embedding failed", e);
            return res.status(503).json({ error: "Embedding service failed. Check VOYAGE_API_KEY and network." });
        }

        const collection = getCollection();

        // 1. Retrieve similar formations (RAG context). Fallback to any 5 formations if vector search fails.
        let contextFormations: any[] = [];
        const vectorPipeline = [
            { $vectorSearch: { index: "formation_index", path: "embedding", queryVector: embedding, numCandidates: 100, limit: 5 } },
            { $project: { _id: 0, coords: 1, name: 1, score: { $meta: "vectorSearchScore" } } }
        ];
        try {
            contextFormations = await collection.aggregate(vectorPipeline).toArray();
        } catch (e: any) {
            console.warn("Generate: vector search failed, falling back to sample", e?.message ?? e);
        }
        if (contextFormations.length === 0) {
            const fallback = await collection.aggregate([
                { $match: { coords: { $exists: true } } },
                { $sample: { size: 5 } },
                { $project: { _id: 0, coords: 1, name: 1 } }
            ]).toArray();
            contextFormations = fallback.map((f: any) => ({ ...f, score: null }));
        }

        // 2. Generate "Next" formations using retrieved similar formations (real RAG)
        // We use the DB in two ways:
        // - Blend: move the input toward the average shape of similar formations.
        // - Suggest: offer the closest retrieved formation as a "next" candidate (same dancer count).
        // Note: For true "what comes next" you could store (currentForm, nextForm) pairs and retrieve by current, then use the stored next forms directly.
        const n = input.coords.length;
        const generated: { name: string; coords: typeof input.coords; type: string }[] = [];

        // Same-dancer-count retrievals: we can average and blend
        const sameSize = contextFormations.filter((f: any) => f.coords?.length === n);
        if (sameSize.length > 0) {
            // Average formation from similar (per-dancer index)
            const avgCoords = input.coords.map((_, i) => {
                let sx = 0, sy = 0;
                sameSize.forEach((f: any) => {
                    sx += f.coords[i].x;
                    sy += f.coords[i].y;
                });
                return {
                    id: input.coords[i].id,
                    x: sx / sameSize.length,
                    y: sy / sameSize.length
                };
            });
            // RAG blend: 50% input, 50% average of similar formations
            const ragBlendCoords = input.coords.map((c, i) => ({
                ...c,
                x: c.x * 0.5 + avgCoords[i].x * 0.5,
                y: c.y * 0.5 + avgCoords[i].y * 0.5
            }));
            generated.push({ name: "From similar (RAG blend)", coords: ragBlendCoords, type: "rag" });

            // Suggest the single closest formation as a possible "next" (from DB)
            const closest = sameSize[0];
            const closestName = closest.name ? `Suggested: ${closest.name}` : "Closest match (RAG)";
            generated.push({
                name: closestName,
                coords: closest.coords.map((c: any, i: number) => ({ ...c, id: input.coords[i]?.id ?? c.id })),
                type: "rag"
            });
        }

        // Fallback / extra options when we have no similar formations (or in addition to RAG)
        const cx = input.coords.reduce((sum, c) => sum + c.x, 0) / n;
        const cy = input.coords.reduce((sum, c) => sum + c.y, 0) / n;
        const expandedCoords = input.coords.map(c => {
            const dx = c.x - cx, dy = c.y - cy;
            return { ...c, x: cx + dx * 1.2, y: cy + dy * 1.2 };
        });
        const organicCoords = input.coords.map(c => ({
            ...c,
            x: c.x + (Math.random() - 0.5) * 50,
            y: c.y + (Math.random() - 0.5) * 50
        }));

        generated.push({ name: "Expanded", coords: expandedCoords, type: "deterministic" });
        generated.push({ name: "Organic Sway", coords: organicCoords, type: "stochastic" });

        res.json({
            context: contextFormations,
            generated
        });

    } catch (error: any) {
        console.error("Generate error", error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
