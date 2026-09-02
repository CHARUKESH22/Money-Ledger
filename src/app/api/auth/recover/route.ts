import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const q1 = await prisma.settings.findUnique({ where: { key: 'security_q1' } });
    const q2 = await prisma.settings.findUnique({ where: { key: 'security_q2' } });

    if (!q1?.value || !q2?.value) {
      return NextResponse.json({ error: 'Security questions not set up' }, { status: 400 });
    }

    return NextResponse.json({
      q1: q1.value,
      q2: q2.value
    });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { a1, a2, newPassword } = await request.json();

    if (!a1 || !a2 || !newPassword) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const savedA1 = await prisma.settings.findUnique({ where: { key: 'security_a1' } });
    const savedA2 = await prisma.settings.findUnique({ where: { key: 'security_a2' } });

    const hash = (text: string) => crypto.createHash('sha256').update(text.toLowerCase().trim()).digest('hex');

    if (hash(a1) !== savedA1?.value || hash(a2) !== savedA2?.value) {
      return NextResponse.json({ error: 'Incorrect answers' }, { status: 401 });
    }

    // Answers are correct, reset password
    await prisma.settings.update({
      where: { key: 'app_password' },
      data: { value: hash(newPassword) }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Recover error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
