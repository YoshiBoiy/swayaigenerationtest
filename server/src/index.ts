import express from 'express';
import cors from 'cors';
import { config } from './config';
import { connectToDatabase } from './db';
import routes from './routes';

const app = express();

app.use(cors({
    origin: ['http://localhost:4200', 'http://127.0.0.1:4200'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
    credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/formations', routes);

app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
});

async function main() {
    await connectToDatabase();

    app.listen(config.port, () => {
        console.log(`Server running on http://localhost:${config.port}`);
        console.log(`Environment: ${process.env.NODE_ENV}`);
    });
}

main().catch(console.error);
