const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log("Starting balance recalculation...");

  // First, fix the transaction types from previous seed
  await prisma.transactions.updateMany({
    where: { transaction_type: 'loan' },
    data: { transaction_type: 'GIVEN' }
  });
  
  await prisma.transactions.updateMany({
    where: { transaction_type: 'interest' },
    data: { transaction_type: 'GIVEN' }
  });

  await prisma.transactions.updateMany({
    where: { transaction_type: 'repayment' },
    data: { transaction_type: 'RECEIVED' }
  });

  const customers = await prisma.customers.findMany();
  console.log(`Found ${customers.length} customers.`);

  // Let's ensure some have a clear non-zero balance by keeping balance running properly.
  // Actually, we'll calculate running balance for everyone.
  
  for (const customer of customers) {
    const txns = await prisma.transactions.findMany({
      where: { customer_id: customer.id },
      orderBy: [
        { transaction_date: 'asc' },
        { transaction_time: 'asc' },
        { id: 'asc' }
      ]
    });

    let running_balance = 0;
    
    // We will update each transaction for the customer sequentially
    // To make it faster, we can collect all updates and run in a transaction,
    // but sequential update in SQLite is also fine since it's local.
    
    for (const txn of txns) {
      const prev_bal = running_balance;
      
      if (txn.transaction_type === 'GIVEN') {
        running_balance += txn.amount;
      } else if (txn.transaction_type === 'RECEIVED') {
        running_balance -= txn.amount;
      }

      // Don't let it go crazy negative if we don't want to?
      // For dummy data, if balance < 0, maybe we can flip the type to 'GIVEN' 
      // just to guarantee they owe money?
      // Let's do that randomly if balance goes below 0.
      let new_type = txn.transaction_type;
      if (running_balance < 0) {
        new_type = 'GIVEN';
        running_balance = prev_bal + txn.amount; // recalculate
      }

      await prisma.transactions.update({
        where: { id: txn.id },
        data: {
          transaction_type: new_type,
          previous_balance: prev_bal,
          remaining_balance: running_balance
        }
      });
    }
    
    console.log(`Customer ${customer.id} final balance: ${running_balance}`);
  }

  console.log("Balance recalculation complete.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
