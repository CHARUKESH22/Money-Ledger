import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const setting = await prisma.settings.findUnique({
      where: { key: 'app_password' }
    });
    
    return NextResponse.json({ 
      isSetup: !!setting?.value 
    });
  } catch (error) {
    console.error('Error checking auth status:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
