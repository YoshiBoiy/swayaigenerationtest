"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const config_1 = require("./config");
const db_1 = require("./db");
const routes_1 = __importDefault(require("./routes"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
    credentials: true
}));
app.use(express_1.default.json());
// Routes
app.use('/api/formations', routes_1.default);
app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
});
async function main() {
    await (0, db_1.connectToDatabase)();
    app.listen(config_1.config.port, () => {
        console.log(`Server running on http://localhost:${config_1.config.port}`);
        console.log(`Environment: ${process.env.NODE_ENV}`);
    });
}
main().catch(console.error);
