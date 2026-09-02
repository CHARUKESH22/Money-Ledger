import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getDatabasePath } from '@/lib/db-utils';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { base64Data, filename, directory, type } = body;

    if (!directory) {
      return NextResponse.json({ error: 'No directory provided' }, { status: 400 });
    }

    if (!filename) {
        return NextResponse.json({ error: 'No filename provided' }, { status: 400 });
    }

    // Ensure the directory exists
    if (!fs.existsSync(directory)) {
      fs.mkdirSync(directory, { recursive: true });
    }

    const fullPath = path.join(directory, filename);

    // If base64Data is provided (for Images/PDFs)
    if (base64Data) {
      // Extract the actual base64 string, ignoring the Data URI prefix if present
      const base64Content = base64Data.split(';base64,').pop();
      if (!base64Content) {
          return NextResponse.json({ error: 'Invalid base64 data' }, { status: 400 });
      }
      
      const buffer = Buffer.from(base64Content, 'base64');
      fs.writeFileSync(fullPath, buffer);
      
      return NextResponse.json({ success: true, path: fullPath });
    }
    
    // For backups, the base64Data is empty, we just copy the database file
    if (type === 'backup') {
        const dbPath = getDatabasePath();
        if (fs.existsSync(dbPath)) {
            fs.copyFileSync(dbPath, fullPath);
            return NextResponse.json({ success: true, path: fullPath });
        } else {
            return NextResponse.json({ error: 'Source database file not found' }, { status: 404 });
        }
    }

    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });

  } catch (error: any) {
    console.error('Export file error:', error);
    return NextResponse.json({ error: 'Failed to write file', details: error?.message }, { status: 500 });
  }
}
