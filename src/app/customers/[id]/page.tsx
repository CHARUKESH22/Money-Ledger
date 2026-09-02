'use client';

import React, { useEffect, useState } from 'react';
import { TamilInput } from '@/components/TamilInput';
import { TamilTextarea } from '@/components/TamilTextarea';
import { fetchCustomerDetails, fetchCustomerLedger, recordPayment } from '@/lib/api';
import { useParams, useRouter } from 'next/navigation';
import { User, Phone, MapPin, Wallet, ArrowLeft, ArrowUpRight, ArrowDownRight, Clock, FileText, Trash2, Pencil } from 'lucide-react';
import Link from 'next/link';
import Receipt from '@/components/Receipt';

export default function CustomerProfilePage() {
    const { id } = useParams();
    const router = useRouter();
    const [customer, setCustomer] = useState<any>(null);
    const [ledger, setLedger] = useState<any[]>([]);
    const [businessDetails, setBusinessDetails] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    
    // Receipt state
    const [selectedTransaction, setSelectedTransaction] = useState<any>(null);

    // Edit/Delete state
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<any>(null);
    const [editAmount, setEditAmount] = useState('');
    const [editDate, setEditDate] = useState('');
    const [editNotes, setEditNotes] = useState('');

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [customerData, ledgerData, settingsData] = await Promise.all([
                fetchCustomerDetails(id as string),
                fetchCustomerLedger(id as string),
                fetch('/api/settings').then(r => r.json()).catch(() => ({}))
            ]);
            setCustomer(customerData);
            setLedger(Array.isArray(ledgerData) ? ledgerData : []);
            setBusinessDetails(settingsData);
            setLoading(false);
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    };

    const handleIssueLoan = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/loans', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_id: id,
                    amount: Number(amount),
                    date: new Date().toISOString().split('T')[0],
                    method: 'CASH',
                    notes: notes || 'Money given'
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to record transaction');
            
            setIsLoanModalOpen(false);
            setAmount('');
            setNotes('');
            loadData();
            
            // Show receipt for the new transaction
            if (data.data?.transaction) {
                setSelectedTransaction(data.data.transaction);
            }
        } catch (err: any) {
            alert(err.message || 'Failed to give money');
        }
    };

    const handleRecordPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_id: id,
                    amount: Number(amount),
                    date: new Date().toISOString().split('T')[0],
                    method: 'CASH',
                    notes: notes || 'Money received'
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to record transaction');
            
            setIsPaymentModalOpen(false);
            setAmount('');
            setNotes('');
            loadData();
            
            // Show receipt for the new transaction
            if (data.data?.transaction) {
                setSelectedTransaction(data.data.transaction);
            }
        } catch (err: any) {
            alert(err.message || 'Failed to record payment');
        }
    };

    const handleDeleteTransaction = async (txnId: number) => {
        if (!window.confirm('Are you sure you want to delete this transaction? This will recalculate all running balances.')) return;
        
        try {
            const res = await fetch(`/api/transactions/${txnId}`, { method: 'DELETE' });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to delete');
            }
            loadData();
        } catch (err: any) {
            alert(err.message || 'Failed to delete transaction');
        }
    };

    const handleDeleteCustomer = async () => {
        if (!window.confirm('இந்த வாடிக்கையாளரை நீக்க விரும்புகிறீர்களா? அனைத்து பரிவர்த்தனைகளும் (பற்று/வரவு) நிரந்தரமாக நீக்கப்படும்! (This will delete the customer and all their transactions permanently.)')) return;
        
        try {
            const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to delete customer');
            }
            router.push('/customers');
        } catch (err: any) {
            alert(err.message || 'Failed to delete customer');
        }
    };

    const openEditModal = (txn: any) => {
        setEditingTransaction(txn);
        setEditAmount(txn.amount.toString());
        setEditDate(txn.transaction_date);
        setEditNotes(txn.notes || '');
        setIsEditModalOpen(true);
    };

    const handleEditTransaction = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingTransaction) return;

        const diff = Number(editAmount) - editingTransaction.amount;
        let projectedBalance = customer.outstanding;
        
        if (editingTransaction.transaction_type === 'GIVEN') {
            projectedBalance = projectedBalance + diff;
        } else if (editingTransaction.transaction_type === 'RECEIVED') {
            projectedBalance = projectedBalance - diff;
        }

        if (projectedBalance < 0) {
            const maxAllowed = editingTransaction.transaction_type === 'RECEIVED' 
                ? customer.outstanding + editingTransaction.amount 
                : editingTransaction.amount - customer.outstanding;
            alert(`பிழை: நிலுவைத்தொகையை விட அதிகமாக வரவு வைக்க முடியாது. அதிகபட்ச அனுமதிக்கப்பட்ட தொகை: ₹${maxAllowed.toLocaleString()}`);
            return;
        }

        try {
            const res = await fetch(`/api/transactions/${editingTransaction.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: Number(editAmount),
                    date: editDate,
                    notes: editNotes
                })
            });
            
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to update');
            }
            
            setIsEditModalOpen(false);
            setEditingTransaction(null);
            loadData();
        } catch (err: any) {
            alert(err.message || 'Failed to update transaction');
        }
    };

    if (loading) return <div className="p-8 text-center print:hidden">ஏற்றுகிறது...</div>;
    if (!customer || customer.error) return <div className="p-8 text-center text-red-500 print:hidden">{customer?.error || 'வாடிக்கையாளர் காணப்படவில்லை.'}</div>;

    return (
        <div className="space-y-6 max-w-6xl mx-auto print:hidden">
            <div className="flex items-center space-x-4">
                <Link href="/customers" className="p-2 bg-white rounded-full shadow-sm hover:bg-slate-50 border border-slate-100">
                    <ArrowLeft size={20} className="text-slate-600" />
                </Link>
                <h1 className="text-2xl font-bold text-slate-800">வாடிக்கையாளர் சுயவிவரம்</h1>
                <div className="flex-1"></div>
                <button 
                    onClick={handleDeleteCustomer}
                    className="p-2 bg-white rounded-full shadow-sm hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-100 transition-colors"
                    title="வாடிக்கையாளரை நீக்கு"
                >
                    <Trash2 size={20} />
                </button>
            </div>

            {/* Profile Header */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                        <User size={32} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">{customer.name}</h2>
                        <div className="text-sm text-slate-500">{customer.customer_code}</div>
                        <div className="flex items-center space-x-4 mt-2 text-sm text-slate-600">
                            <span className="flex items-center"><Phone size={14} className="mr-1" /> {customer.phone}</span>
                            {customer.address && <span className="flex items-center"><MapPin size={14} className="mr-1" /> {customer.address}</span>}
                        </div>
                    </div>
                </div>
                
                <div className="flex space-x-3 w-full md:w-auto">
                    <button 
                        onClick={() => setIsPaymentModalOpen(true)}
                        disabled={customer.outstanding <= 0}
                        className={`flex-1 md:flex-none px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 transition-colors ${
                            customer.outstanding > 0 
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' 
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                    >
                        <ArrowDownRight size={18} />
                        <span>பணம் பெறு</span>
                    </button>
                    <button 
                        onClick={() => setIsLoanModalOpen(true)}
                        className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 transition-colors shadow-sm"
                    >
                        <ArrowUpRight size={18} />
                        <span>பணம் கொடு</span>
                    </button>
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                    <div className="text-slate-500 text-sm font-bold mb-1">மொத்த நிலுவை</div>
                    <div className={`text-2xl font-bold ${(customer.outstanding || 0) > 0 ? 'text-orange-600' : 'text-slate-800'}`}>
                        ₹{(customer.outstanding || 0).toLocaleString()}
                    </div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                    <div className="text-slate-500 text-sm font-bold mb-1">மொத்தம் கொடுத்தது</div>
                    <div className="text-2xl font-bold text-slate-800">₹{(customer.total_given || 0).toLocaleString()}</div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                    <div className="text-slate-500 text-sm font-bold mb-1">மொத்தம் பெற்றது</div>
                    <div className="text-2xl font-bold text-slate-800">₹{(customer.total_received || 0).toLocaleString()}</div>
                </div>
            </div>

            {/* Ledger */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider">
                                <th className="p-4 font-bold">தேதி & நேரம்</th>
                                <th className="p-4 font-bold">வகை</th>
                                <th className="p-4 font-bold">தொகை</th>
                                <th className="p-4 font-bold">தற்போதைய இருப்பு</th>
                                <th className="p-4 font-bold text-right">ரசீது / செயல்கள்</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {ledger.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-slate-500">பரிவர்த்தனைகள் எதுவும் இதுவரை பதிவு செய்யப்படவில்லை.</td>
                                </tr>
                            ) : (
                                [...ledger].reverse().map(txn => (
                                    <tr key={txn.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="p-4">
                                            <div className="font-bold text-slate-800">{txn.transaction_date}</div>
                                            <div className="text-xs text-slate-500 mb-1">{txn.transaction_time}</div>
                                            <div className="text-xs font-mono font-bold text-slate-400 bg-slate-100 inline-block px-1.5 py-0.5 rounded border border-slate-200">{txn.receipt_number || txn.transaction_code}</div>
                                        </td>
                                        <td className="p-4">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                                                txn.transaction_type === 'GIVEN' 
                                                ? 'bg-orange-100 text-orange-600' 
                                                : 'bg-emerald-100 text-emerald-600'
                                            }`}>
                                                {txn.transaction_type === 'GIVEN' ? 'பணம் வழங்கப்பட்டது' : 'பணம் பெறப்பட்டது'}
                                            </span>
                                        </td>
                                        <td className={`p-4 font-bold text-lg tracking-tight ${
                                            txn.transaction_type === 'GIVEN' ? 'text-orange-600' : 'text-emerald-600'
                                        }`}>
                                            {txn.transaction_type === 'GIVEN' ? '-' : '+'}₹{(txn.amount || 0).toLocaleString()}
                                        </td>
                                        <td className="p-4 font-bold text-lg tracking-tight text-slate-800">
                                            ₹{(txn.customer_running_balance ?? txn.remaining_balance ?? 0).toLocaleString()}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center justify-end space-x-3">
                                                <button 
                                                    onClick={() => openEditModal(txn)}
                                                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="பரிவர்த்தனையை திருத்து"
                                                >
                                                    <Pencil size={20} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteTransaction(txn.id)}
                                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="பரிவர்த்தனையை நீக்கு"
                                                >
                                                    <Trash2 size={20} />
                                                </button>
                                                <div className="w-px h-8 bg-slate-200 mx-1"></div>
                                                <button 
                                                    onClick={() => setSelectedTransaction(txn)}
                                                    className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 inline-flex items-center rounded-lg transition-colors"
                                                    title="ரசீதை காண்க"
                                                >
                                                    <FileText size={24} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modals */}
            {isLoanModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
                        <h3 className="text-lg font-bold mb-4">பணம் கொடு</h3>
                        <form onSubmit={handleIssueLoan}>
                            <input 
                                type="number" 
                                placeholder="தொகை (₹)" 
                                required
                                className="w-full p-2 border rounded mb-3"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                            />
                            <TamilTextarea placeholder="விவரம் (விரும்பினால்)" 
                                className="w-full p-2 border rounded mb-4 text-sm"
                                rows={2}
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                            />
                            <div className="flex space-x-2">
                                <button type="button" className="flex-1 p-2 border rounded" onClick={() => setIsLoanModalOpen(false)}>ரத்து செய்</button>
                                <button type="submit" className="flex-1 p-2 bg-emerald-600 text-white rounded">பதிவு செய்</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isPaymentModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
                        <h3 className="text-lg font-bold mb-4">பணம் பெறு</h3>
                        <form onSubmit={handleRecordPayment}>
                            <input 
                                type="number" 
                                placeholder="தொகை (₹)" 
                                required
                                className="w-full p-2 border rounded mb-3"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                            />
                            <TamilTextarea placeholder="விவரம் (விரும்பினால்)" 
                                className="w-full p-2 border rounded mb-4 text-sm"
                                rows={2}
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                            />
                            <div className="flex space-x-2">
                                <button type="button" className="flex-1 p-2 border rounded" onClick={() => setIsPaymentModalOpen(false)}>ரத்து செய்</button>
                                <button type="submit" className="flex-1 p-2 bg-emerald-600 text-white rounded">பதிவு செய்</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isEditModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
                        <h3 className="text-lg font-bold mb-4 text-slate-800">பரிவர்த்தனையை திருத்து</h3>
                        <form onSubmit={handleEditTransaction}>
                            <div className="mb-3">
                                <label className="block text-sm font-bold text-slate-700 mb-1">தேதி</label>
                                <input 
                                    type="date" 
                                    required
                                    className="w-full p-2 border border-slate-200 rounded focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                                    value={editDate}
                                    onChange={e => setEditDate(e.target.value)}
                                />
                            </div>
                            <div className="mb-3">
                                <label className="block text-sm font-bold text-slate-700 mb-1">தொகை (₹)</label>
                                <input 
                                    type="number" 
                                    required
                                    min="1"
                                    className="w-full p-2 border border-slate-200 rounded focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                                    value={editAmount}
                                    onChange={e => setEditAmount(e.target.value)}
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-bold text-slate-700 mb-1">விவரம்</label>
                                <TamilTextarea className="w-full p-2 border border-slate-200 rounded text-sm focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                                    rows={2}
                                    value={editNotes}
                                    onChange={e => setEditNotes(e.target.value)}
                                />
                            </div>
                            <div className="flex space-x-2 pt-2">
                                <button type="button" className="flex-1 p-2 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 transition-colors" onClick={() => setIsEditModalOpen(false)}>ரத்து செய்</button>
                                <button type="submit" className="flex-1 p-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">மாற்றங்களை சேமி</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            
            
            {/* Receipt Modal is intentionally outside the print:hidden wrapper because it handles its own print styles */}
            {selectedTransaction && (
                <Receipt 
                    transaction={selectedTransaction} 
                    customer={customer} 
                    businessDetails={businessDetails} 
                    ledgerHistory={ledger}
                    onClose={() => setSelectedTransaction(null)} 
                />
            )}
        </div>
    );
}
