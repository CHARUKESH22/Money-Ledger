import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const txnId = Number(id);
  if (isNaN(txnId)) return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });

  try {
    await prisma.$transaction(async (tx) => {
      const targetTxn = await tx.transactions.findUnique({ where: { id: txnId } });
      if (!targetTxn) throw new Error('Transaction not found');
      
      const customerId = targetTxn.customer_id;
      
      // Delete the transaction
      await tx.transactions.delete({ where: { id: txnId } });

      // Create audit log
      await tx.audit_logs.create({
        data: {
          entity_type: 'transaction',
          entity_id: txnId,
          action: 'DELETE_TRANSACTION',
          old_value: JSON.stringify(targetTxn),
          reason: 'Transaction deleted'
        }
      });
      
      // Recalculate balances for all remaining transactions
      const allRemainingTxns = await tx.transactions.findMany({
        where: { customer_id: customerId },
        orderBy: [
          { transaction_date: 'asc' },
          { transaction_time: 'asc' },
          { id: 'asc' }
        ]
      });
      
      let runningBalance = 0;
      for (const t of allRemainingTxns) {
        const prevBal = runningBalance;
        if (t.transaction_type === 'GIVEN') {
          runningBalance += t.amount;
        } else if (t.transaction_type === 'RECEIVED') {
          runningBalance -= t.amount;
        }
        
        if (t.previous_balance !== prevBal || t.remaining_balance !== runningBalance) {
          await tx.transactions.update({
            where: { id: t.id },
            data: {
              previous_balance: prevBal,
              remaining_balance: runningBalance
            }
          });
        }
      }
    });

    return NextResponse.json({ message: 'Transaction deleted successfully' });
  } catch (err: any) {
    console.error('Error deleting transaction:', err);
    return NextResponse.json({ error: err.message || 'Failed to delete transaction' }, { status: 500 });
  }
}

const patchSchema = z.object({
  amount: z.number().positive(),
  date: z.string(),
  notes: z.string().optional().nullable()
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const txnId = Number(id);
  if (isNaN(txnId)) return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 });
  
  try {
    const body = await request.json();
    const parsedData = patchSchema.parse({
      ...body,
      amount: Number(body.amount)
    });
    
    await prisma.$transaction(async (tx) => {
      const targetTxn = await tx.transactions.findUnique({ where: { id: txnId } });
      if (!targetTxn) throw new Error('Transaction not found');
      
      await tx.transactions.update({
        where: { id: txnId },
        data: {
          amount: parsedData.amount,
          transaction_date: parsedData.date,
          notes: parsedData.notes,
          description: parsedData.notes || (targetTxn.transaction_type === 'GIVEN' ? 'Money given' : 'Money received'),
          updated_at: new Date()
        }
      });

      // Record in audit logs
      await tx.audit_logs.create({
        data: {
          entity_type: 'transaction',
          entity_id: txnId,
          action: 'EDIT_TRANSACTION',
          old_value: JSON.stringify({
            amount: targetTxn.amount,
            date: targetTxn.transaction_date,
            notes: targetTxn.notes
          }),
          new_value: JSON.stringify({
            amount: parsedData.amount,
            date: parsedData.date,
            notes: parsedData.notes
          }),
          reason: 'Transaction edited'
        }
      });
      
      // Recalculate balances
      const allRemainingTxns = await tx.transactions.findMany({
        where: { customer_id: targetTxn.customer_id },
        orderBy: [
          { transaction_date: 'asc' },
          { transaction_time: 'asc' },
          { id: 'asc' }
        ]
      });
      
      let runningBalance = 0;
      for (const t of allRemainingTxns) {
        const prevBal = runningBalance;
        if (t.transaction_type === 'GIVEN') {
          runningBalance += t.amount;
        } else if (t.transaction_type === 'RECEIVED') {
          runningBalance -= t.amount;
        }
        
        if (t.previous_balance !== prevBal || t.remaining_balance !== runningBalance) {
          await tx.transactions.update({
            where: { id: t.id },
            data: { previous_balance: prevBal, remaining_balance: runningBalance }
          });
        }
      }
    });
    return NextResponse.json({ message: 'Transaction updated successfully' });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues }, { status: 400 });
    }
    console.error('Error updating transaction:', err);
    return NextResponse.json({ error: err.message || 'Failed to update transaction' }, { status: 500 });
  }
}
