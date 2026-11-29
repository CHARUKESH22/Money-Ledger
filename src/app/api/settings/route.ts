import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const settingsSchema = z.object({
  businessName: z.string().optional(),
  tagline: z.string().optional(),
  businessDescription: z.string().optional(),
  ownerName: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  gstNumber: z.string().optional(),
  contactPerson1: z.string().optional(),
  phone1: z.string().optional(),
  contactPerson2: z.string().optional(),
  phone2: z.string().optional(),
  billTitle: z.string().optional(),
  startingBillNumber: z.string().optional(),
  footerText: z.string().optional(),
  leftLogo: z.string().optional(),
  rightLogo: z.string().optional(),
  bizNameColor: z.string().optional(),
  bizNameSize: z.string().optional(),
  bizDescColor: z.string().optional(),
  bizDescSize: z.string().optional(),
  contactSize: z.string().optional(),
  billsPath: z.string().optional(),
  ledgerPath: z.string().optional(),
  customersPath: z.string().optional(),
  backupPath: z.string().optional(),
  shopImage: z.string().optional(),
});

export async function GET() {
  try {
    const settings = await prisma.settings.findMany();
    const settingsMap: Record<string, string> = {};
    
    settings.forEach(s => {
      settingsMap[s.key] = s.value;
    });
    
    return NextResponse.json(settingsMap);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsedData = settingsSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      for (const [key, value] of Object.entries(parsedData)) {
        if (value !== undefined && value !== null) {
          await tx.settings.upsert({
            where: { key },
            update: { value: value as string },
            create: { key, value: value as string }
          });
        }
      }
      return true;
    });

    return NextResponse.json({ message: 'Settings saved successfully' }, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: (error as any).errors }, { status: 400 });
    }
    console.error('Error saving settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
