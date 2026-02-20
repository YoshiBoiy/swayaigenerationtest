# SWAY - Dance Formation Generator

Web application for generating dance formation progressions using vector search (MongoDB Atlas) and RAG.

## Project Structure

- `src/`: Angular Frontend
- `server/`: Express + Node.js Backend

## Prerequisites

- Node.js (v18+)
- MongoDB Atlas Account with Vector Search enabled
- Voyage AI API Key

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   cd server && npm install && cd ..
   ```

2. **Environment Configuration**
   The project requires the following environment variables. The server reads from `../.env` relative to `server/src` (so root `.env`).

   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority"
   DB_NAME="sway_db"
   COLLECTION_NAME="formations"
   VOYAGE_API_KEY="your-voyage-api-key"
   ```

3. **MongoDB Atlas Vector Search Index**
   You must create a vector search index on the `formations` collection.
   
   - Go to Atlas -> Search -> Vector Search Indexes -> Create Index.
   - Select your database (`sway_db`) and collection (`formations`).
   - JSON Editor Configuration:
   ```json
   {
     "fields": [
       {
         "type": "vector",
         "path": "embedding",
         "numDimensions": 1536,
         "similarity": "cosine"
       }
     ]
   }
   ```
   *Note: `voyage-large-2` produces 1536-dimensional embeddings. Ensure the index name is `formation_index` (see `server/src/routes.ts`).*

## Running the App

Run both frontend and backend concurrently:

```bash
npm run dev
```

- Frontend: `http://localhost:4200`
- Backend: `http://localhost:3000`

## Features

- **Ingest**: (API Only currently) `POST /api/formations/ingest` to add formations.
- **Seed**: `POST /api/formations/seed` — insert 6 sample formations (4 dancers each) so "Top 5 similar" and RAG return results.
- **Sync from Segments**: `POST /api/formations/sync-from-segments` — build the formations collection from your existing `segments` collection. Requires `SEGMENTS_COLLECTION` in `.env` (default: `segments`). Optional: `?limit=10` to test, `?skipExisting=false` to re-embed all.
- **Generate**: Input a formation JSON, and the system retrieves similar formations and proposes a next step.
- **Diagnose**: `GET /api/formations/diagnose` — check DB connection, document count, embedding API, and vector search.

## Get results in the UI

1. **Seed the database** (once, with backend running):
   ```bash
   curl -X POST http://localhost:3001/api/formations/seed
   ```
   This inserts 6 formations: Line, V shape, Diamond, Circle, Tight cluster, Line variant (all 4 dancers).

2. **Use 4-dancer inputs** in the app so similar formations match (same dancer count). Try these in the formation input:

   | Try this (description) | Coords to get similar results |
   |------------------------|-------------------------------|
   | Horizontal line       | `(20,50) (40,50) (60,50) (80,50)` — matches **Line** / **Line variant** |
   | V shape               | `(30,30) (45,55) (55,55) (70,30)` — matches **V shape** |
   | Diamond               | `(50,25) (75,50) (50,75) (25,50)` — matches **Diamond** |
   | Loose circle          | `(50,22) (78,50) (50,78) (22,50)` — matches **Circle** |
   | Cluster               | `(48,48) (52,48) (48,52) (52,52)` — matches **Tight cluster** |

   Enter 4 points in the UI roughly as above, then click **Generate Next**. You should see "Top 5 Most Similar Formations" and generated progressions.

## Sample Payload (ingest)

```json
[
  { "id": "1", "x": 20, "y": 50 },
  { "id": "2", "x": 40, "y": 50 },
  { "id": "3", "x": 60, "y": 60 },
  { "id": "4", "x": 80, "y": 50 }
]
```
