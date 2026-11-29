import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limitParam = url.searchParams.get('limit');
    const dateParam = url.searchParams.get('date');
    const startDateParam = url.searchParams.get('startDate') || url.searchParams.get('from');
    const endDateParam = url.searchParams.get('endDate') || url.searchParams.get('to');
    const typeParam = url.searchParams.get('type');
    const editedParam = url.searchParams.get('edited');

    const limit = limitParam ? parseInt(limitParam, 10) : (startDateParam || endDateParam ? 2000 : 200);

    const where: any = {};
    if (startDateParam && endDateParam) {
      if (startDateParam === endDateParam) {
        where.transaction_date = startDateParam;
      } else {
        const [minDate, maxDate] = startDateParam <= endDateParam 
          ? [startDateParam, endDateParam] 
          : [endDateParam, startDateParam];
        where.transaction_date = {
          gte: minDate,
          lte: maxDate,
        };
      }
    } else if (startDateParam) {
      where.transaction_date = { gte: startDateParam };
    } else if (endDateParam) {
      where.transaction_date = { lte: endDateParam };
    } else if (dateParam) {
      where.transaction_date = dateParam;
    }

    if (typeParam && typeParam !== 'ALL') {
      where.transaction_type = typeParam;
    }

    // Filter by edited transactions if requested
    if (editedParam === 'true') {
      const editLogs = await prisma.audit_logs.findMany({
        where: {
          entity_type: 'transaction',
          action: 'EDIT_TRANSACTION'
        },
        select: { entity_id: true }
      });
      const editedIds = Array.from(new Set(editLogs.map(l => l.entity_id)));
      
      where.id = { in: editedIds };
    }

    const transactions = await prisma.transactions.findMany({
      where,
      take: limit,
      orderBy: [
        { transaction_date: 'desc' },
        { transaction_time: 'desc' },
        { id: 'desc' }
      ],
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            nickname: true,
            customer_code: true,
            phone: true,
            address: true
          }
        }
      }
    });

    // Also attach an is_edited boolean so frontend can easily badge them
    const allEditLogs = await prisma.audit_logs.findMany({
      where: {
        entity_type: 'transaction',
        action: 'EDIT_TRANSACTION',
        entity_id: { in: transactions.map(t => t.id) }
      },
      select: { entity_id: true }
    });
    const editedSet = new Set(allEditLogs.map(l => l.entity_id));

    const result = transactions.map(t => ({
      ...t,
      is_edited: editedSet.has(t.id)
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
