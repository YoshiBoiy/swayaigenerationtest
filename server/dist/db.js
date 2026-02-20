"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectToDatabase = connectToDatabase;
exports.getCollection = getCollection;
const mongodb_1 = require("mongodb");
const config_1 = require("./config");
const client = new mongodb_1.MongoClient(config_1.config.mongoUri, {
    serverApi: {
        version: mongodb_1.ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});
let db;
let formationsCollection;
async function connectToDatabase() {
    try {
        await client.connect();
        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
        db = client.db(config_1.config.dbName);
        formationsCollection = db.collection(config_1.config.collectionName);
        return { db, formationsCollection };
    }
    catch (error) {
        console.error("MongoDB connection error:", error);
        process.exit(1);
    }
}
function getCollection() {
    if (!formationsCollection) {
        throw new Error("Database not initialized");
    }
    return formationsCollection;
}
