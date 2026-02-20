import { MongoClient, ServerApiVersion, Collection, Db } from 'mongodb';
import { config } from './config';

const client = new MongoClient(config.mongoUri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: false, // required for $vectorSearch (not in strict API v1)
        deprecationErrors: true,
    }
});

let db: Db;
let formationsCollection: Collection;
let segmentsCollection: Collection;

export async function connectToDatabase() {
    try {
        await client.connect();
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");

        db = client.db(config.dbName);
        formationsCollection = db.collection(config.collectionName);
        segmentsCollection = db.collection(config.segmentsCollection);

        return { db, formationsCollection, segmentsCollection };
    } catch (error) {
        console.error("MongoDB connection error:", error);
        process.exit(1);
    }
}

export function getCollection() {
    if (!formationsCollection) throw new Error("Database not initialized");
    return formationsCollection;
}

export function getSegmentsCollection() {
    if (!segmentsCollection) throw new Error("Database not initialized");
    return segmentsCollection;
}
