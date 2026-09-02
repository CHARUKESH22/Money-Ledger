import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';
import { PrismaClient } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('database') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No database file provided.' }, { status: 400 });
    }

    if (!file.name.endsWith('.sqlite') && !file.name.endsWith('.db')) {
      return NextResponse.json({ error: 'Invalid file type. Must be a .sqlite or .db file.' }, { status: 400 });
    }

    // Read uploaded file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Write to a temporary file for analysis
    const tempFileName = `database-analyze-${Date.now()}.sqlite`;
    const tempPath = path.join(process.cwd(), 'prisma', tempFileName);
    fs.writeFileSync(tempPath, buffer);

    // Get current stats
    const [currentCustomers, currentGiven, currentReceived] = await Promise.all([
        prisma.customers.count(),
        prisma.transactions.count({ where: { transaction_type: 'GIVEN' } }),
        prisma.transactions.count({ where: { transaction_type: 'RECEIVED' } })
    ]);

    // Create a temporary Prisma client connected to the uploaded database
    const tempPrisma = new PrismaClient({
        datasources: {
            db: {
                url: `file:./${tempFileName}`,
            },
        },
    });

    let restoreStats = null;
    try {
        // Run queries on the uploaded DB
        const [restoreCustomers, restoreGiven, restoreReceived, firstTxn, lastTxn] = await Promise.all([
            tempPrisma.customers.count(),
            tempPrisma.transactions.count({ where: { transaction_type: 'GIVEN' } }),
            tempPrisma.transactions.count({ where: { transaction_type: 'RECEIVED' } }),
            tempPrisma.transactions.findFirst({ orderBy: { transaction_date: 'asc' } }),
            tempPrisma.transactions.findFirst({ orderBy: { transaction_date: 'desc' } })
        ]);

        restoreStats = {
            customers: restoreCustomers,
            given: restoreGiven,
            received: restoreReceived,
            earliestDate: firstTxn?.transaction_date || null,
            latestDate: lastTxn?.transaction_date || null
        };
    } catch (err: any) {
        console.error('Failed to read from uploaded DB:', err);
        return NextResponse.json({ error: 'Failed to read uploaded database. It may be corrupted or incompatible.' }, { status: 400 });
    } finally {
        // ALWAYS disconnect the temp client so we can delete the file
        await tempPrisma.$disconnect();
        
        // Wait slightly to ensure OS releases lock
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Clean up temp file and its WAL/SHM if they were created
        const filesToClean = [tempPath, tempPath + '-wal', tempPath + '-shm'];
        for (const f of filesToClean) {
            if (fs.existsSync(/*turbopackIgnore: true*/ f)) {
                try { fs.unlinkSync(f); } catch (e) {
                    try { fs.writeFileSync(f, Buffer.alloc(0)); } catch (e2) {}
                }
            }
        }
    }

    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);

    return NextResponse.json({ 
        success: true, 
        fileName: file.name,
        fileSize: `${fileSizeMB} MB`,
        current: {
            customers: currentCustomers,
            given: currentGiven,
            received: currentReceived
        },
        restore: restoreStats
    });

  } catch (error: any) {
    console.error('Analyze backup error:', error);
    return NextResponse.json({ error: 'Failed to analyze database', details: error?.message }, { status: 500 });
  }
}
