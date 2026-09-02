export const fetchDashboard = (period: string = 'all', startDate?: string, endDate?: string) => {
    let url = `/api/reports/dashboard?period=${period}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;
    return fetch(url).then(res => res.json());
};

export const fetchCustomers = () => fetch('/api/customers').then(res => res.json());
export const fetchCustomerDetails = (id: string | number) => fetch(`/api/customers/${id}`).then(res => res.json());
export const fetchCustomerLedger = (id: string | number) => fetch(`/api/customers/${id}/ledger`).then(res => res.json());
export const createCustomer = (data: any) => fetch('/api/customers', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
}).then(res => res.json());

export const fetchAllLoans = () => fetch('/api/loans').then(res => res.json());
export const fetchLoansByCustomer = (customerId: string | number) => fetch(`/api/loans?customerId=${customerId}`).then(res => res.json());
export const createLoan = (data: any) => fetch('/api/loans', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
}).then(res => {
    if (!res.ok) throw new Error('Failed to create loan');
    return res.json();
});

export const recordPayment = (data: any) => fetch('/api/payments', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
}).then(async res => {
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Payment failed');
    }
    return res.json();
});
