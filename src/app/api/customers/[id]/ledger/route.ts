import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customerId = Number(id);
  if (isNaN(customerId)) {
    return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
  }

  try {
    const ledger = await prisma.transactions.findMany({
      where: { customer_id: customerId },
      orderBy: [
        { transaction_date: 'asc' },
        { transaction_time: 'asc' },
        { id: 'asc' }
      ]
    });

    let runningBalance = 0;
    const mappedLedger = ledger.map(t => {
      const prevBal = runningBalance;
      if (t.transaction_type === 'GIVEN') {
        runningBalance += t.amount;
      } else if (t.transaction_type === 'RECEIVED') {
        runningBalance -= t.amount;
      }
      
      return {
        ...t,
        previous_balance: prevBal,
        remaining_balance: runningBalance,
        customer_running_balance: runningBalance
      };
    });

    return NextResponse.json(mappedLedger);
  } catch (error) {
    console.error('Error fetching ledger:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
