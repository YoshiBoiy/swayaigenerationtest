import axios from 'axios';
import { config } from './config';

const VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";

export async function getEmbedding(text: string): Promise<number[]> {
    try {
        const response = await axios.post(
            VOYAGE_API_URL,
            {
                input: [text], // Voyage expects a list of strings
                model: "voyage-large-2", // Default model, or use what's consistent
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${config.voyageApiKey}`,
                },
            }
        );

        // Response format: { data: [{ embedding: [...] }] }
        if (response.data && response.data.data && response.data.data.length > 0) {
            return response.data.data[0].embedding;
        } else {
            throw new Error("No embedding found in response");
        }

    } catch (error: any) {
        console.error("Voyage AI Error:", error.response?.data || error.message);
        throw new Error("Failed to generate embedding");
    }
}

// Convert formation coordinates to a string representation for embedding
// Simple strategy: "Formation with dancers at (x1,y1), (x2,y2)..."
export function formationToString(coords: { id: string | number, x: number, y: number }[]): string {
    // Sort by ID to ensure deterministic ordering if IDs are consistent
    // Or just serialize as is.
    const description = coords.map(c => `Dancer ${c.id} at ${c.x},${c.y}`).join("; ");
    return `Dance formation: ${description}`;
}
