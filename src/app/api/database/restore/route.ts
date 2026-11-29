import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';
import { getDatabasePath } from '@/lib/db-utils';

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

    const dbPath = getDatabasePath();
    const backupPath = `${dbPath}.bak.${Date.now()}`;

    // Disconnect Prisma to release the file lock
    await prisma.$disconnect();
    
    // If running in dev, try to disconnect the global instance too
    if (globalThis.prismaGlobal) {
        await globalThis.prismaGlobal.$disconnect();
    }

    // Wait slightly to ensure OS releases locks (especially on Windows)
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Backup the current database just in case
    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, backupPath);
    }

    // Read uploaded file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // Write to a temporary file first
    const tempPath = dbPath + '.temp';
    fs.writeFileSync(tempPath, buffer);

    // Try to replace the original file
    try {
        fs.writeFileSync(dbPath, buffer);
    } catch (e: any) {
        // Fallback for Windows if EBUSY: wait and retry
        console.warn('Initial write failed, retrying...', e.message);
        await new Promise(resolve => setTimeout(resolve, 1000));
        fs.writeFileSync(dbPath, buffer);
    }
    
    // Clean up WAL and SHM files to prevent corruption. If locked, truncate them to 0 bytes.
    const walPath = dbPath + '-wal';
    const shmPath = dbPath + '-shm';
    
    const clearFile = (filePath: string) => {
        if (!fs.existsSync(filePath)) return;
        try {
            fs.unlinkSync(filePath);
        } catch (e) {
            // If we can't delete it (Windows lock), truncate it so it's empty
            try {
                fs.writeFileSync(filePath, Buffer.alloc(0));
            } catch (err) {
                console.error(`Failed to truncate ${filePath}`, err);
            }
        }
    };

    clearFile(walPath);
    clearFile(shmPath);
    
    // Clean up temp file
    if (fs.existsSync(tempPath)) {
        try { fs.unlinkSync(tempPath); } catch (e) {}
    }

    return NextResponse.json({ success: true, message: 'Database restored successfully.' });
  } catch (error: any) {
    console.error('Restore error:', error);
    
    // Try to reconnect if it failed midway
    try {
        await prisma.$connect();
    } catch(e) {}
    
    return NextResponse.json({ error: 'Failed to restore database', details: error?.message }, { status: 500 });
  }
}
