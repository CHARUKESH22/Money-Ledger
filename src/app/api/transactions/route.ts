import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limitParam = url.searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : 200;

    const transactions = await prisma.transactions.findMany({
      take: limit,
      orderBy: [
        { transaction_date: 'desc' },
        { transaction_time: 'desc' },
        { id: 'desc' }
      ],
      include: {
        customer: {
          select: {
            name: true,
            customer_code: true,
            phone: true,
            address: true
          }
        }
      }
    });

    return NextResponse.json(transactions);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
