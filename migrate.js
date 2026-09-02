const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$executeRawUnsafe(`PRAGMA foreign_keys=off;`);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS new_transactions;`);
    
    // Create new transactions table without loan_id
    await prisma.$executeRawUnsafe(`
      CREATE TABLE new_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_code TEXT NOT NULL UNIQUE,
        customer_id INTEGER NOT NULL,
        transaction_type TEXT NOT NULL,
        amount REAL NOT NULL,
        payment_method TEXT NOT NULL,
        transaction_date TEXT NOT NULL,
        transaction_time TEXT NOT NULL,
        receipt_number TEXT,
        previous_balance REAL NOT NULL,
        remaining_balance REAL NOT NULL,
        description TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
      );
    `);

    // Copy data
    await prisma.$executeRawUnsafe(`
      INSERT INTO new_transactions (
        id, transaction_code, customer_id, transaction_type, amount, payment_method,
        transaction_date, transaction_time, receipt_number, previous_balance, remaining_balance,
        description, notes, created_at, updated_at
      )
      SELECT 
        id, transaction_code, customer_id, transaction_type, amount, payment_method,
        transaction_date, transaction_time, receipt_number, previous_balance, remaining_balance,
        description, notes, created_at, updated_at
      FROM transactions;
    `);

    // Drop old tables
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS payment_schedules;`);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS transactions;`);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS loans;`);

    // Rename new table
    await prisma.$executeRawUnsafe(`ALTER TABLE new_transactions RENAME TO transactions;`);
    
    // Recreate indexes
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX transactions_transaction_code_key ON transactions(transaction_code);`);

    await prisma.$executeRawUnsafe(`PRAGMA foreign_keys=on;`);
    
    console.log("Database migrated successfully via raw SQL.");
  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}
main();
