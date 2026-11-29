import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const { password } = await request.json();

    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const setting = await prisma.settings.findUnique({
      where: { key: 'app_password' }
    });

    if (!setting) {
      return NextResponse.json({ error: 'Password not set up yet' }, { status: 400 });
    }

    const hash = crypto.createHash('sha256').update(password.toLowerCase().trim()).digest('hex');

    if (hash === setting.value) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
    }
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
