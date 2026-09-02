import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const customerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  nickname: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  alternative_phone: z.string().optional().nullable(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  try {
    const customers = await prisma.customers.findMany({
      orderBy: { created_at: 'desc' }
    });

    const enrichedCustomers = await Promise.all(customers.map(async (c) => {
      const givenTxns = await prisma.transactions.findMany({ 
        where: { customer_id: c.id, transaction_type: 'GIVEN' } 
      });
      const total_given = givenTxns.reduce((acc, t) => acc + t.amount, 0);
      
      const payments = await prisma.transactions.findMany({ 
        where: { customer_id: c.id, transaction_type: 'RECEIVED' } 
      });
      const total_received = payments.reduce((acc, p) => acc + p.amount, 0);
      const outstanding = total_given - total_received;

      return {
        ...c,
        total_given,
        total_received,
        outstanding,
        status: outstanding > 0 ? 'ACTIVE' : 'INACTIVE'
      };
    }));

    return NextResponse.json(enrichedCustomers);
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsedData = customerSchema.parse(body);

    const lastCustomer = await prisma.customers.findFirst({
      orderBy: { id: 'desc' }
    });
    const nextId = lastCustomer ? lastCustomer.id + 1 : 1;
    const customer_code = `CUS-${nextId.toString().padStart(5, '0')}`;

    const newCustomer = await prisma.customers.create({
      data: {
        customer_code,
        name: parsedData.name,
        nickname: parsedData.nickname || null,
        phone: parsedData.phone || '',
        alternative_phone: parsedData.alternative_phone || null,
        email: parsedData.email || null,
        address: parsedData.address || null,
        notes: parsedData.notes || null,
      }
    });

    return NextResponse.json({ id: newCustomer.id, customer_code, message: 'Customer created successfully' }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: (error as any).errors }, { status: 400 });
    }
    console.error('Error creating customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
