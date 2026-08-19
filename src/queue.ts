import { Queue, Worker } from 'bullmq';
import nodemailer from 'nodemailer';
import { PrismaClient } from '@prisma/client';
import { redisConnection } from './redis';


const prisma = new PrismaClient();

// 1. Define the Queue
export const emailQueue = new Queue('email-scheduler-queue', { 
    connection: redisConnection 
});

// 2. Configure Fake SMTP (Ethereal)
const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
        user: "woodrow86@ethereal.email",
        pass: "qu7XnVGKtGTcTPRwxb"
    }
});

// 3. Define the Worker (Processes 5 emails concurrently)
export const emailWorker = new Worker('email-scheduler-queue', async (job) => {
    const { emailJobId, toEmail, subject, body } = job.data;

    try {
        const info = await transporter.sendMail({
            from: '"Outbox Scheduler" <test@ethereal.email>',
            to: toEmail,
            subject: subject,
            text: body
        });

        console.log(`Email sent! Preview URL: ${nodemailer.getTestMessageUrl(info)}`);

        // Update Database to SENT
        await prisma.emailJob.update({
            where: { id: emailJobId },
            data: { status: 'SENT', sentAt: new Date() }
        });

    } catch (error) {
        console.error(`Failed to send email to ${toEmail}`, error);
        await prisma.emailJob.update({
            where: { id: emailJobId },
            data: { status: 'FAILED' }
        });
    }
}, { 
    connection: redisConnection,
    concurrency: 5 
});