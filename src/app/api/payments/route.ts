import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const paymentSchema = z.object({
  customer_id: z.string().or(z.number()),
  amount: z.number().positive(),
  date: z.string(),
  method: z.string(),
  notes: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Parse numeric fields properly if sent as string
    const parsedData = paymentSchema.parse({
      ...body,
      customer_id: Number(body.customer_id),
      amount: Number(body.amount),
    });

    const { customer_id, amount, date, method, notes } = parsedData;

    // Execute atomic transaction for robust financial logic
    const result = await prisma.$transaction(async (tx) => {
      
      const txn_code = `TXN-${new Date().getTime().toString().slice(-6)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
      const txn_time = new Date().toLocaleTimeString('en-GB', { hour12: false });
      
      const allTxns = await tx.transactions.findMany({
        where: { customer_id: customer_id as number }
      });
      
      let previous_balance = 0;
      for (const t of allTxns) {
        if (t.transaction_type === 'GIVEN') previous_balance += t.amount;
        else if (t.transaction_type === 'RECEIVED') previous_balance -= t.amount;
      }
      
      const remaining_balance = previous_balance - amount;
      
      if (remaining_balance < 0) {
        throw new Error(`Customer balance is ₹${previous_balance.toLocaleString()}. You cannot record a payment of ₹${amount.toLocaleString()}.`);
      }
      
      const settingsRecords = await tx.settings.findMany({
        where: { key: { in: ['startingBillNumber', 'nextBillNumber', 'currentBillYear'] } }
      });
      const settingsMap: Record<string, string> = {};
      for (const s of settingsRecords) settingsMap[s.key] = s.value;

      const currentYear2Digit = new Date(date).getFullYear().toString().slice(-2); // Use transaction date for year
      let currentBillYear = settingsMap.currentBillYear || currentYear2Digit;
      
      // Clean startingBillNumber in case it was saved as REC-1001 previously
      let startingBase = (settingsMap.startingBillNumber || '1001').replace(/\D/g, '');
      if (!startingBase) startingBase = '1001';
      
      let nextBillNo = settingsMap.nextBillNumber || startingBase;

      if (currentBillYear !== currentYear2Digit) {
          // Year has changed! Reset counter
          nextBillNo = startingBase;
          currentBillYear = currentYear2Digit;
      }
      
      const receipt_number = `${nextBillNo}/${currentBillYear}`;
      
      // Increment counter
      if (!isNaN(Number(nextBillNo))) {
          const nextInt = Number(nextBillNo) + 1;
          await tx.settings.upsert({
            where: { key: 'nextBillNumber' },
            update: { value: nextInt.toString() },
            create: { key: 'nextBillNumber', value: nextInt.toString() }
          });
      }
      
      await tx.settings.upsert({
          where: { key: 'currentBillYear' },
          update: { value: currentBillYear },
          create: { key: 'currentBillYear', value: currentBillYear }
      });

      const transaction = await tx.transactions.create({
        data: {
          transaction_code: txn_code,
          customer_id: customer_id as number,
          transaction_type: 'RECEIVED',
          amount: amount,
          payment_method: method,
          transaction_date: date,
          transaction_time: txn_time,
          receipt_number: receipt_number,
          previous_balance: previous_balance,
          remaining_balance: remaining_balance,
          description: notes || 'Money received',
          notes: notes || null,
        }
      });

      return { transaction };
    });

    return NextResponse.json({ message: 'Payment recorded successfully', data: result }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: (error as any).errors }, { status: 400 });
    }
    
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    
    console.error('Error recording payment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
    return NextResponse.json([]);
}
