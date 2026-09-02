'use client';

import React, { useEffect, useState } from 'react';
import { TamilInput } from '@/components/TamilInput';
import { TamilTextarea } from '@/components/TamilTextarea';
import { FileText, ArrowLeft, Trash2, Pencil } from 'lucide-react';
import Link from 'next/link';
import Receipt from '@/components/Receipt';

export default function BillHistoryPage() {
    const [transactions, setTransactions] = useState<any[]>([]);
    const [businessDetails, setBusinessDetails] = useState<any>({});
    const [loading, setLoading] = useState(true);
    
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
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [txnsData, settingsData] = await Promise.all([
                fetch('/api/transactions').then(r => r.json()),
                fetch('/api/settings').then(r => r.json()).catch(() => ({}))
            ]);
            setTransactions(Array.isArray(txnsData) ? txnsData : []);
            setBusinessDetails(settingsData);
            setLoading(false);
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    };

    const handleDeleteTransaction = async (txnId: number) => {
        if (!window.confirm('Are you sure you want to delete this transaction? This will recalculate all running balances for this customer.')) return;
        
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

        // Validation for new balance
        const currentOutstanding = editingTransaction.customer?.outstanding || 0;
        const oldAmount = editingTransaction.amount;
        const newAmount = Number(editAmount);
        
        let projectedBalance = currentOutstanding;
        if (editingTransaction.transaction_type === 'RECEIVED') {
            projectedBalance = currentOutstanding + oldAmount - newAmount;
        } else if (editingTransaction.transaction_type === 'GIVEN') {
            projectedBalance = currentOutstanding - oldAmount + newAmount;
        }

        if (projectedBalance < 0) {
            if (editingTransaction.transaction_type === 'RECEIVED') {
                const maxReceive = currentOutstanding + oldAmount;
                alert(`இந்த வரவுத் தொகையை மாற்ற முடியாது. அதிகபட்ச வரவு ₹${maxReceive.toLocaleString()} மட்டுமே சாத்தியம்.`);
            } else {
                const minGive = oldAmount - currentOutstanding;
                alert(`இந்த பற்றுத் தொகையை ₹${minGive.toLocaleString()}-க்கு குறைவாக மாற்ற முடியாது.`);
            }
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

    if (loading) return <div className="p-8 text-center text-slate-500">Loading history...</div>;

    return (
        <div className="space-y-6 max-w-6xl mx-auto print:hidden">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href="/bills" className="p-2 bg-white rounded-full shadow-sm hover:bg-slate-50 border border-slate-100 transition-colors">
                        <ArrowLeft size={20} className="text-slate-600" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">பில் வரலாறு</h1>
                        <p className="text-slate-500 mt-1">அனைத்து சமீபத்திய பரிவர்த்தனைகளையும் காட்டுகிறது.</p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider">
                                <th className="p-4 font-bold">தேதி & நேரம்</th>
                                <th className="p-4 font-bold">வாடிக்கையாளர்</th>
                                <th className="p-4 font-bold">வகை</th>
                                <th className="p-4 font-bold">தொகை</th>
                                <th className="p-4 font-bold text-right">ரசீது / செயல்கள்</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-slate-500">பரிவர்த்தனைகள் எதுவும் இதுவரை பதிவு செய்யப்படவில்லை.</td>
                                </tr>
                            ) : (
                                transactions.map((txn, index) => {
                                    const showDateHeader = index === 0 || txn.transaction_date !== transactions[index - 1].transaction_date;
                                    
                                    return (
                                        <React.Fragment key={txn.id}>
                                            {showDateHeader && (
                                                <tr className="bg-slate-100">
                                                    <td colSpan={5} className="px-4 py-2 text-xs font-bold text-slate-600 uppercase tracking-wider border-y border-slate-200">
                                                        {txn.transaction_date}
                                                    </td>
                                                </tr>
                                            )}
                                            <tr className="hover:bg-slate-50/50 transition-colors">
                                                <td className="p-4">
                                                    <div className="font-bold text-slate-800">{txn.transaction_date}</div>
                                                    <div className="text-xs text-slate-500 mb-1">{txn.transaction_time}</div>
                                                    <div className="text-xs font-mono font-bold text-slate-400 bg-slate-100 inline-block px-1.5 py-0.5 rounded border border-slate-200">{txn.receipt_number || txn.transaction_code}</div>
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-bold text-slate-800">{txn.customer?.name || 'Unknown'}</div>
                                                    <div className="text-xs text-slate-500">{txn.customer?.customer_code || '---'}</div>
                                                </td>
                                                <td className="p-4">
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                                                        txn.transaction_type === 'GIVEN' 
                                                        ? 'bg-orange-100 text-orange-600' 
                                                        : 'bg-emerald-100 text-emerald-600'
                                                    }`}>
                                                        {txn.transaction_type === 'GIVEN' ? 'பற்று' : 'வரவு'}
                                                    </span>
                                                </td>
                                                <td className={`p-4 font-bold text-lg tracking-tight ${
                                                    txn.transaction_type === 'GIVEN' ? 'text-orange-600' : 'text-emerald-600'
                                                }`}>
                                                    {txn.transaction_type === 'GIVEN' ? '-' : '+'}₹{(txn.amount || 0).toLocaleString()}
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center justify-end space-x-3">
                                                        <button 
                                                            onClick={() => openEditModal(txn)}
                                                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                            title="Edit Transaction"
                                                        >
                                                            <Pencil size={20} />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteTransaction(txn.id)}
                                                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Delete Transaction"
                                                        >
                                                            <Trash2 size={20} />
                                                        </button>
                                                        <div className="w-px h-8 bg-slate-200 mx-1"></div>
                                                        <button 
                                                            onClick={() => setSelectedTransaction(txn)}
                                                            className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 inline-flex items-center rounded-lg transition-colors"
                                                            title="View Receipt"
                                                        >
                                                            <FileText size={24} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Edit Modal */}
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
                                <button type="submit" className="flex-1 p-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">மாற்றங்களைச் சேமி</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Receipt Modal */}
            {selectedTransaction && selectedTransaction.customer && (
                <Receipt 
                    transaction={selectedTransaction} 
                    customer={selectedTransaction.customer} 
                    businessDetails={businessDetails} 
                    onClose={() => setSelectedTransaction(null)} 
                />
            )}
        </div>
    );
}
