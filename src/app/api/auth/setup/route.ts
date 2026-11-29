import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const { password, q1, a1, q2, a2 } = await request.json();

    if (!password || !q1 || !a1 || !q2 || !a2) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    // Hash values
    const hash = (text: string) => crypto.createHash('sha256').update(text.toLowerCase().trim()).digest('hex');
    
    const settingsToSave = [
      { key: 'app_password', value: hash(password) },
      { key: 'security_q1', value: q1.trim() },
      { key: 'security_a1', value: hash(a1) },
      { key: 'security_q2', value: q2.trim() },
      { key: 'security_a2', value: hash(a2) },
    ];

    await prisma.$transaction(async (tx) => {
      for (const item of settingsToSave) {
        await tx.settings.upsert({
          where: { key: item.key },
          update: { value: item.value },
          create: { key: item.key, value: item.value }
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json({ error: 'Failed to save setup' }, { status: 500 });
  }
}
