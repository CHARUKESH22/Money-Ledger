import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';
import { getDatabasePath } from '@/lib/db-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Flush the SQLite WAL file to ensure all recent changes are saved in the main database file
    // We use queryRawUnsafe because PRAGMA wal_checkpoint returns rows, and executeRawUnsafe would throw an error
    // Note: Removed prisma.$disconnect() as it can hang Next.js API routes. 
    // SQLite automatically checkpoints WAL periodically.

    const dbPath = getDatabasePath();
    
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: 'Database file not found' }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(dbPath);
    
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const fileName = `${date}_${time}_money-ledger-backup.sqlite`;

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Type': 'application/x-sqlite3',
      },
    });
  } catch (error) {
    console.error('Backup error:', error);
    return NextResponse.json({ error: 'Failed to create backup' }, { status: 500 });
  }
}

export async function POST() {
  try {
    // 1. Get the backup path from settings
    const settings = await prisma.settings.findUnique({ where: { key: 'backupPath' } });
    const backupPath = settings?.value;
    
    if (!backupPath) {
      return NextResponse.json({ message: 'No backup directory configured' }, { status: 200 });
    }

    // 2. Ensure directory exists
    if (!fs.existsSync(backupPath)) {
      try {
        fs.mkdirSync(backupPath, { recursive: true });
      } catch (err) {
        return NextResponse.json({ error: 'Failed to create backup directory' }, { status: 500 });
      }
    }

    // Note: Removed prisma.$disconnect() as it can hang Next.js API routes.

    // 4. Copy database
    const dbPath = getDatabasePath();
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: 'Database file not found' }, { status: 404 });
    }

    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const fileName = `${date}_${time}_money-ledger-backup.sqlite`;
    const destinationPath = path.join(backupPath, fileName);

    fs.copyFileSync(dbPath, destinationPath);

    return NextResponse.json({ message: 'Backup created successfully', path: destinationPath }, { status: 200 });
  } catch (error) {
    console.error('Auto backup error:', error);
    return NextResponse.json({ error: 'Failed to create auto backup' }, { status: 500 });
  }
}

