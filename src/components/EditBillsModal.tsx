'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, X, Pencil, Trash2, Check, AlertCircle, RefreshCw, FileText, Search, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { transliterateEnglishToTamil } from './tamilPhonetics';
import { TamilInput } from '@/components/TamilInput';

interface EditBillsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onTransactionUpdated?: () => void;
    defaultType?: 'GIVEN' | 'RECEIVED' | 'ALL';
}

export default function EditBillsModal({
    isOpen,
    onClose,
    onTransactionUpdated,
    defaultType = 'ALL'
}: EditBillsModalProps) {
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [searchFilter, setSearchFilter] = useState('');
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    
    // State for editing a specific transaction
    const [editingTxn, setEditingTxn] = useState<any>(null);
    const [editDate, setEditDate] = useState('');
    const [editAmount, setEditAmount] = useState('');
    const [editNotes, setEditNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (isOpen) {
            setEditingTxn(null);
            setErrorMessage('');
            setSuccessMessage('');
            setSearchFilter('');
            fetchDateBills(selectedDate, defaultType);
        }
    }, [isOpen, defaultType]);

    useEffect(() => {
        if (isOpen) {
            fetchDateBills(selectedDate, defaultType);
        }
    }, [selectedDate]);

    const fetchDateBills = async (date: string, type: string) => {
        setLoading(true);
        setErrorMessage('');
        try {
            let url = `/api/transactions?date=${date}`;
            if (type !== 'ALL') {
                url += `&type=${type}`;
            }
            const res = await fetch(url);
            if (!res.ok) throw new Error('Failed to fetch transactions');
            const data = await res.json();
            setTransactions(Array.isArray(data) ? data : []);
        } catch (err: any) {
            console.error(err);
            setErrorMessage('பில்களை ஏற்றுவதில் பிழை ஏற்பட்டது');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenEditTxn = (txn: any) => {
        setEditingTxn(txn);
        setEditDate(txn.transaction_date);
        setEditAmount(txn.amount.toString());
        setEditNotes(txn.notes || '');
        setErrorMessage('');
        setSuccessMessage('');
    };

    const handleSaveEditTxn = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingTxn) return;

        const amountNum = Number(editAmount);
        if (isNaN(amountNum) || amountNum <= 0) {
            setErrorMessage('தயவுசெய்து சரியான தொகையை உள்ளிடவும்');
            return;
        }

        setIsSaving(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            const res = await fetch(`/api/transactions/${editingTxn.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: amountNum,
                    date: editDate,
                    notes: editNotes
                })
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to update transaction');
            }

            setSuccessMessage('பில் வெற்றிகரமாக மாற்றப்பட்டது!');
            setEditingTxn(null);
            
            // Refresh list
            await fetchDateBills(selectedDate, defaultType);
            if (onTransactionUpdated) {
                onTransactionUpdated();
            }
        } catch (err: any) {
            setErrorMessage(err.message || 'பில்லை மாற்ற முடியவில்லை');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteTxn = async (txnId: number) => {
        if (!window.confirm('இந்த பில்லை நிச்சயமாக நீக்க விரும்புகிறீர்களா? இது கணக்கு இருப்பை மீண்டும் கணக்கிடும்.')) {
            return;
        }

        setErrorMessage('');
        try {
            const res = await fetch(`/api/transactions/${txnId}`, { method: 'DELETE' });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to delete transaction');
            }

            setSuccessMessage('பில் வெற்றிகரமாக நீக்கப்பட்டது!');
            await fetchDateBills(selectedDate, defaultType);
            if (onTransactionUpdated) {
                onTransactionUpdated();
            }
        } catch (err: any) {
            setErrorMessage(err.message || 'பில்லை நீக்க முடியவில்லை');
        }
    };

    const filteredTransactions = transactions.filter((txn) => {
        if (!searchFilter.trim()) return true;
        const q = searchFilter.toLowerCase();
        const phoneticQ = transliterateEnglishToTamil(searchFilter).toLowerCase();
        
        return (
            txn.customer?.name?.toLowerCase().includes(q) ||
            txn.customer?.name?.toLowerCase().includes(phoneticQ) ||
            txn.customer?.nickname?.toLowerCase().includes(q) ||
            txn.customer?.nickname?.toLowerCase().includes(phoneticQ) ||
            txn.customer?.customer_code?.toLowerCase().includes(q) ||
            txn.notes?.toLowerCase().includes(q) ||
            txn.notes?.toLowerCase().includes(phoneticQ) ||
            txn.amount?.toString().includes(q)
        );
    });

    if (!isOpen) return null;

    // Determine titles & headers based on page type
    const isGiven = defaultType === 'GIVEN';
    const isReceived = defaultType === 'RECEIVED';

    return (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
                {/* Header */}
                <div className={`px-6 sm:px-8 py-5 text-white flex justify-between items-center ${
                    isGiven ? 'bg-slate-900 border-b-4 border-orange-500' : isReceived ? 'bg-slate-900 border-b-4 border-emerald-500' : 'bg-slate-900 border-b-4 border-blue-500'
                }`}>
                    <div className="flex items-center space-x-3">
                        {isGiven ? (
                            <div className="p-2.5 bg-orange-500/20 text-orange-400 rounded-xl">
                                <ArrowUpRight size={26} className="text-orange-400" />
                            </div>
                        ) : isReceived ? (
                            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
                                <ArrowDownRight size={26} className="text-emerald-400" />
                            </div>
                        ) : (
                            <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-xl">
                                <Pencil size={24} className="text-blue-400" />
                            </div>
                        )}
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                                {isGiven && 'பணம் கொடுத்த பில்களைத் திருத்த (Edit Given Bills)'}
                                {isReceived && 'பணம் பெற்ற பில்களைத் திருத்த (Edit Received Bills)'}
                                {!isGiven && !isReceived && 'பில்களைத் திருத்த (Edit Bills)'}
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-300 font-medium mt-0.5">
                                {isGiven && 'கொடுத்த பணம் (பற்று) பதிவுகளை மட்டும் தேதியில் பார்க்கவும் திருத்தவும்'}
                                {isReceived && 'பெற்ற பணம் (வரவு) பதிவுகளை மட்டும் தேதியில் பார்க்கவும் திருத்தவும்'}
                                {!isGiven && !isReceived && 'தேதியைத் தேர்ந்தெடுத்து பில்களைத் திருத்தவும்'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                        title="மூடு (Close)"
                    >
                        <X size={26} />
                    </button>
                </div>

                {/* Body Content */}
                <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-6">
                    {/* Alerts */}
                    {errorMessage && (
                        <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl text-base font-semibold flex items-center gap-3">
                            <AlertCircle size={22} className="text-red-500 shrink-0" />
                            <span>{errorMessage}</span>
                        </div>
                    )}
                    {successMessage && (
                        <div className="p-4 bg-emerald-50 border-2 border-emerald-200 text-emerald-700 rounded-xl text-base font-semibold flex items-center gap-3">
                            <Check size={22} className="text-emerald-500 shrink-0" />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {/* Step 1: Date Selector & Search Box */}
                    <div className="bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Date Picker */}
                            <div>
                                <label className="block text-sm font-black uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-2">
                                    <Calendar size={18} className="text-slate-500" />
                                    <span>1. தேதியைத் தேர்ந்தெடுக்கவும் (Select Date)</span>
                                </label>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="w-full p-3.5 bg-white border-2 border-slate-300 rounded-xl text-slate-900 font-bold text-lg focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                />
                            </div>

                            {/* Search in results */}
                            <div>
                                <label className="block text-sm font-black uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-2">
                                    <Search size={18} className="text-slate-500" />
                                    <span>2. வாடிக்கையாளரைத் தேட (Search Customer)</span>
                                </label>
                                <TamilInput
                                    type="text"
                                    placeholder="பெயர் அல்லது குறியீடு (Code) தட்டச்சு செய்யவும்..."
                                    value={searchFilter}
                                    onChange={(e) => setSearchFilter(e.target.value)}
                                    className="w-full p-3.5 bg-white border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Step 2: Bills list on that selected date */}
                    <div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                            <h3 className="text-base sm:text-lg font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                                <FileText size={22} className="text-slate-600" />
                                <span>{selectedDate} அன்று பதிவு செய்யப்பட்ட பில்கள் ({filteredTransactions.length})</span>
                            </h3>
                            <button
                                onClick={() => fetchDateBills(selectedDate, defaultType)}
                                className="text-sm font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors self-start sm:self-auto"
                            >
                                <RefreshCw size={15} /> புதுப்பி (Refresh)
                            </button>
                        </div>

                        {loading ? (
                            <div className="py-12 text-center text-slate-500 font-bold text-base">பில்களை ஏற்றுகிறது...</div>
                        ) : filteredTransactions.length === 0 ? (
                            <div className="py-12 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-500 text-base font-medium">
                                {selectedDate} அன்று {isGiven ? 'பணம் கொடுத்த (பற்று)' : isReceived ? 'பணம் பெற்ற (வரவு)' : ''} பில்கள் எதுவும் இல்லை.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {filteredTransactions.map((txn) => (
                                    <div
                                        key={txn.id}
                                        className={`p-5 rounded-2xl border-2 transition-all ${
                                            editingTxn?.id === txn.id
                                                ? 'border-emerald-500 bg-emerald-50/50 shadow-lg ring-4 ring-emerald-100'
                                                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                                        }`}
                                    >
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            {/* Customer Name & Info */}
                                            <div>
                                                <div className="font-black text-slate-900 text-lg sm:text-xl flex items-center flex-wrap gap-2">
                                                    <span>{txn.customer?.name || 'Unknown'}</span>
                                                    {txn.customer?.nickname && (
                                                        <span className="text-sm font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                                            {txn.customer.nickname}
                                                        </span>
                                                    )}
                                                    <span className="text-xs font-mono font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-md">
                                                        {txn.customer?.customer_code}
                                                    </span>
                                                </div>
                                                <div className="flex items-center flex-wrap gap-4 text-xs sm:text-sm text-slate-500 mt-2 font-medium">
                                                    {txn.transaction_time && <span>நேரம்: <strong>{txn.transaction_time}</strong></span>}
                                                    {txn.receipt_number && <span>பில் எண்: <strong className="font-mono">{txn.receipt_number}</strong></span>}
                                                    {txn.notes && <span className="italic text-slate-700 bg-slate-100 px-2 py-0.5 rounded">"{txn.notes}"</span>}
                                                </div>
                                            </div>

                                            {/* Amount & Actions */}
                                            <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                                                <div className="text-right">
                                                    <span
                                                        className={`inline-block text-xs font-black px-2.5 py-1 rounded-md uppercase tracking-wider mb-1 ${
                                                            txn.transaction_type === 'GIVEN'
                                                                ? 'bg-orange-100 text-orange-800'
                                                                : 'bg-emerald-100 text-emerald-800'
                                                        }`}
                                                    >
                                                        {txn.transaction_type === 'GIVEN' ? 'பற்று (Give)' : 'வரவு (Receive)'}
                                                    </span>
                                                    <div
                                                        className={`font-mono font-black text-2xl sm:text-3xl ${
                                                            txn.transaction_type === 'GIVEN' ? 'text-orange-600' : 'text-emerald-600'
                                                        }`}
                                                    >
                                                        ₹{txn.amount.toLocaleString()}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => handleOpenEditTxn(txn)}
                                                        className="px-4 py-2.5 text-emerald-800 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-all font-black text-sm flex items-center gap-2 border border-emerald-200 shadow-sm"
                                                        title="இந்த பில்லை திருத்து"
                                                    >
                                                        <Pencil size={18} className="text-emerald-600" />
                                                        <span>திருத்து</span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteTxn(txn.id)}
                                                        className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                                        title="பில்லை நீக்கு"
                                                    >
                                                        <Trash2 size={20} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Inline Edit Form when editingTxn matches */}
                                        {editingTxn?.id === txn.id && (
                                            <form
                                                onSubmit={handleSaveEditTxn}
                                                className="mt-5 pt-5 border-t-2 border-emerald-200 space-y-5 animate-in slide-in-from-top-2 duration-200 bg-white p-5 rounded-xl shadow-inner border border-emerald-100"
                                            >
                                                <div className="text-sm font-black text-emerald-900 uppercase tracking-wider flex items-center gap-2">
                                                    <Pencil size={16} className="text-emerald-600" />
                                                    <span>பில் விவரங்களைத் திருத்தவும் ({txn.customer?.name})</span>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-800 mb-1.5">
                                                            தேதி (Date)
                                                        </label>
                                                        <input
                                                            type="date"
                                                            required
                                                            value={editDate}
                                                            onChange={(e) => setEditDate(e.target.value)}
                                                            className="w-full p-3 border-2 border-slate-300 rounded-xl text-base font-bold outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-800 mb-1.5">
                                                            தொகை (₹ Amount)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            required
                                                            value={editAmount}
                                                            onChange={(e) => setEditAmount(e.target.value)}
                                                            className="w-full p-3 border-2 border-slate-300 rounded-xl text-base font-bold outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500"
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-800 mb-1.5">
                                                        விவரம் (Notes)
                                                    </label>
                                                    <TamilInput
                                                        type="text"
                                                        value={editNotes}
                                                        onChange={(e) => setEditNotes(e.target.value)}
                                                        placeholder="விவரத்தை மாற்றலாம்..."
                                                        className="w-full p-3 border-2 border-slate-300 rounded-xl text-base font-semibold outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500"
                                                    />
                                                </div>
                                                <div className="flex justify-end gap-3 pt-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingTxn(null)}
                                                        className="px-5 py-2.5 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                                                    >
                                                        ரத்து செய் (Cancel)
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        disabled={isSaving}
                                                        className="px-6 py-2.5 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center gap-2"
                                                    >
                                                        <Check size={18} />
                                                        <span>{isSaving ? 'சேமிக்கிறது...' : 'மாற்றங்களைச் சேமி (Save)'}</span>
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-8 py-3 text-base font-black text-slate-700 bg-white border-2 border-slate-300 hover:bg-slate-100 rounded-xl transition-colors shadow-sm"
                    >
                        மூடு (Close)
                    </button>
                </div>
            </div>
        </div>
    );
}
