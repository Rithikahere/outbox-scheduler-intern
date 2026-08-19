import express from 'express';
import cors from 'cors';
import multer from 'multer';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { PrismaClient } from '@prisma/client';
import { emailQueue } from './queue';
import dotenv from 'dotenv';

dotenv.config();


const prisma = new PrismaClient();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

// 1. Google Auth Endpoint
app.post('/api/auth', async (req, res) => {
    const { googleId, email, name, avatar } = req.body;
    try {
        let user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            user = await prisma.user.create({
                data: { googleId: String(googleId), email, name, avatar }
            });
        }
        res.json({ message: "Login successful", user });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Authentication failed" });
    }
});

// 2. Schedule Emails Endpoint (The core assignment logic)
app.post('/api/schedule', upload.single('csv'), async (req, res) => {
    try {
        const { userId, subject, body, startTime, delaySeconds, hourlyLimit } = req.body;
        
        if (!req.file) return res.status(400).json({ error: "Please upload a CSV file." });

        const emails: string[] = [];
        const stream = Readable.from(req.file.buffer);
        
        stream.pipe(csvParser())
            .on('data', (row) => {
                if (row.email) emails.push(row.email);
            })
            .on('end', async () => {
                let baseTime = new Date(startTime).getTime();
                const delayMs = parseInt(delaySeconds) * 1000;
                const limit = parseInt(hourlyLimit);

                const campaign = await prisma.campaign.create({
                    data: { userId, subject, body }
                });

                for (let i = 0; i < emails.length; i++) {
                    const hoursToAdd = Math.floor(i / limit) * 3600000; 
                    const delayToAdd = (i % limit) * delayMs;
                    const scheduledTime = new Date(baseTime + hoursToAdd + delayToAdd);
                    
                    
                    const dbJob = await prisma.emailJob.create({
                        data: {
                            campaignId: campaign.id,
                            toEmail: emails[i],
                            scheduledFor: scheduledTime,
                            status: 'SCHEDULED'
                        }
                    });
                    
                    const waitTimeMs = scheduledTime.getTime() - Date.now();
                    await emailQueue.add('send-email', {
                        emailJobId: dbJob.id, 
                        toEmail: emails[i], 
                        subject, 
                        body
                    }, { delay: waitTimeMs > 0 ? waitTimeMs : 0 }); 
                }

                res.json({ message: `Successfully scheduled ${emails.length} emails!` });
            });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to schedule emails" });
    }
});

// 3. Get Dashboard Stats Endpoint
app.get('/api/emails/:userId', async (req, res) => {
    try {
        const campaigns = await prisma.campaign.findMany({
            where: { userId: req.params.userId },
            include: { emails: true },
            orderBy: { createdAt: 'desc' }
        });
        res.json(campaigns);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch emails" });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ Backend Server is running on http://localhost:${PORT}`);
});