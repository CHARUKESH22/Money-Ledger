const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');

const prisma = new PrismaClient();

async function main() {
  console.log("Starting seeding...");

  // Generate 50 customers
  const customersToCreate = [];
  for (let i = 0; i < 50; i++) {
    customersToCreate.push({
      customer_code: `CUST-${Date.now()}-${i}-${faker.string.alphanumeric(4).toUpperCase()}`,
      name: faker.person.fullName(),
      nickname: faker.person.firstName(),
      phone: faker.phone.number(),
      alternative_phone: faker.phone.number(),
      email: faker.internet.email(),
      address: faker.location.streetAddress(),
      notes: faker.lorem.sentence(),
      created_at: faker.date.past({ years: 2 }),
    });
  }

  console.log("Inserting customers...");
  let createdCustomers = [];
  for (const c of customersToCreate) {
    const cust = await prisma.customers.create({ data: c });
    createdCustomers.push(cust);
  }
  
  console.log(`Created ${createdCustomers.length} customers.`);

  // Generate 2 years of data, daily 30 entries
  const startDate = new Date();
  startDate.setFullYear(startDate.getFullYear() - 2);
  const endDate = new Date();

  // loop by days
  let currentDate = new Date(startDate);
  
  const paymentMethods = ["cash", "bank_transfer", "upi", "check"];
  const transactionTypes = ["loan", "repayment", "interest"];

  console.log("Generating transactions...");
  let allTransactions = [];
  let txnCounter = 0;
  
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    
    // 30 entries per day
    for (let i = 0; i < 30; i++) {
      txnCounter++;
      const customer = faker.helpers.arrayElement(createdCustomers);
      const type = faker.helpers.arrayElement(transactionTypes);
      const amount = faker.number.int({ min: 100, max: 10000 });
      const method = faker.helpers.arrayElement(paymentMethods);
      
      const hours = faker.number.int({ min: 0, max: 23 }).toString().padStart(2, '0');
      const minutes = faker.number.int({ min: 0, max: 59 }).toString().padStart(2, '0');
      const timeStr = `${hours}:${minutes}`;

      allTransactions.push({
        transaction_code: `TXN-${Date.now()}-${txnCounter}-${faker.string.alphanumeric(4).toUpperCase()}`,
        customer_id: customer.id,
        transaction_type: type,
        amount: amount,
        payment_method: method,
        transaction_date: dateStr,
        transaction_time: timeStr,
        previous_balance: 0, 
        remaining_balance: 0, 
        description: faker.lorem.words(3),
        notes: "",
        created_at: new Date(`${dateStr}T${timeStr}:00Z`),
      });
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
  }

  console.log(`Prepared ${allTransactions.length} transactions. Inserting in chunks...`);
  
  const CHUNK_SIZE = 500;
  for (let i = 0; i < allTransactions.length; i += CHUNK_SIZE) {
    const chunk = allTransactions.slice(i, i + CHUNK_SIZE);
    await prisma.transactions.createMany({
      data: chunk
    });
    console.log(`Inserted ${i + chunk.length} / ${allTransactions.length} transactions...`);
  }
  
  console.log("Seeding complete!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
