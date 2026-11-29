import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all'; // 'monthly', 'yearly', 'all', 'custom'
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const currentYear = `${now.getFullYear()}`;

    let dateFilter = {};
    if (period === 'monthly') {
        dateFilter = { startsWith: currentMonth };
    } else if (period === 'yearly') {
        dateFilter = { startsWith: currentYear };
    } else if (period === 'custom' && startDate && endDate) {
        dateFilter = { gte: startDate, lte: endDate };
    }

    const totalCustomers = await prisma.customers.count();
    
    // Fetch business name
    const setting = await prisma.settings.findUnique({ where: { key: 'businessName' } });
    const businessName = setting?.value || 'FINLEDGER';
    
    // Filter stats based on period
    const givenWhere = period === 'all' ? { transaction_type: 'GIVEN' } : { transaction_type: 'GIVEN', transaction_date: dateFilter };
    const givenTxns = await prisma.transactions.findMany({ where: givenWhere });
    const totalGiven = givenTxns.reduce((acc: number, t: any) => acc + t.amount, 0);

    const receivedWhere = period === 'all' ? { transaction_type: 'RECEIVED' } : { transaction_type: 'RECEIVED', transaction_date: dateFilter };
    const payments = await prisma.transactions.findMany({ where: receivedWhere });
    const totalReceived = payments.reduce((acc: number, t: any) => acc + t.amount, 0);

    // Today's stats
    const todayStr = new Date().toISOString().split('T')[0];
    const todayGivenTxns = await prisma.transactions.findMany({ where: { transaction_type: 'GIVEN', transaction_date: todayStr } });
    const todayGiven = todayGivenTxns.reduce((acc: number, t: any) => acc + t.amount, 0);
    const todayReceivedTxns = await prisma.transactions.findMany({ where: { transaction_type: 'RECEIVED', transaction_date: todayStr } });
    const todayReceived = todayReceivedTxns.reduce((acc: number, t: any) => acc + t.amount, 0);


    // To figure out active/settled loans count, we don't have them anymore. We will just report active vs inactive customers instead.
    const allCustomers = await prisma.customers.findMany();
    let activeCustomers = 0;
    
    // We can skip exact active counting here to save queries or we can just fetch all txns and group by customer.
    // For simplicity, let's just return 0 for loans since we removed them.
    const activeLoans = 0;
    const settledLoans = 0;
    
    // In SQLite, date grouping with Prisma can be tricky, so we'll fetch and process in memory for 12 months.
    // For a real huge dataset, raw query is better.
    const allTxnsWhere = period === 'all' ? {} : { transaction_date: dateFilter };
    const allTxns = await prisma.transactions.findMany({
      where: allTxnsWhere,
      orderBy: { transaction_date: 'asc' }
    });

    const monthlyMap = new Map();
    allTxns.forEach(t => {
      // transaction_date is "YYYY-MM-DD"
      const month = t.transaction_date.slice(0, 7); // "YYYY-MM"
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, { month, given: 0, received: 0 });
      }
      const entry = monthlyMap.get(month);
      if (t.transaction_type === 'GIVEN') {
        entry.given += t.amount;
      } else {
        entry.received += t.amount;
      }
    });

    // Last 12 months logic or just all months limited to 12
    const monthlyData = Array.from(monthlyMap.values()).slice(-12);

    const recentTransactions = await prisma.transactions.findMany({
      take: 10,
      orderBy: { id: 'desc' },
      include: {
        customer: { select: { name: true } }
      }
    });

    const formattedRecentTxns = recentTransactions.map(t => ({
      ...t,
      customer_name: t.customer?.name
    }));

    return NextResponse.json({
      stats: {
        totalCustomers,
        totalGiven,
        totalReceived,
        totalOutstanding: totalGiven - totalReceived,
        todayGiven,
        todayReceived,
        activeLoans,
        settledLoans,
        overdueLoans: 0 // Mocked for now, need due_date logic
      },
      businessName,
      recentTransactions: formattedRecentTxns,
      monthlyData
    });
  } catch (error) {
    console.error('Error fetching dashboard:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
