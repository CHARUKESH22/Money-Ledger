import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customerId = Number(id);
  if (isNaN(customerId)) {
    return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
  }

  try {
    const customer = await prisma.customers.findUnique({
      where: { id: customerId }
    });

    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const givenTxns = await prisma.transactions.findMany({ 
      where: { customer_id: customerId, transaction_type: 'GIVEN' } 
    });
    const total_given = givenTxns.reduce((acc, t) => acc + t.amount, 0);
    
    const payments = await prisma.transactions.findMany({ 
      where: { customer_id: customerId, transaction_type: 'RECEIVED' } 
    });
    const total_received = payments.reduce((acc, p) => acc + p.amount, 0);
    const outstanding = total_given - total_received;

    return NextResponse.json({
      ...customer,
      total_given,
      total_received,
      outstanding,
      status: outstanding > 0 ? 'ACTIVE' : 'INACTIVE'
    });
  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customerId = Number(id);
  if (isNaN(customerId)) {
    return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { name, nickname, phone, address } = body;

    const updatedCustomer = await prisma.customers.update({
      where: { id: customerId },
      data: {
        ...(name && { name }),
        ...(nickname !== undefined && { nickname }),
        ...(phone && { phone }),
        ...(address !== undefined && { address }) // Allow clearing address
      }
    });

    return NextResponse.json(updatedCustomer);
  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customerId = Number(id);
  if (isNaN(customerId)) {
    return NextResponse.json({ error: 'Invalid customer ID' }, { status: 400 });
  }

  try {
    await prisma.$transaction([
      prisma.transactions.deleteMany({ where: { customer_id: customerId } }),
      prisma.customers.delete({ where: { id: customerId } })
    ]);
    return NextResponse.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
