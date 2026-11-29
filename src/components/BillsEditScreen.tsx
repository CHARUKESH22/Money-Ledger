'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ArrowLeft, Pencil, Trash2, Check, AlertCircle, RefreshCw, FileText, Search, ArrowUpRight, ArrowDownRight, X } from 'lucide-react';
import { transliterateEnglishToTamil } from './tamilPhonetics';
import { TamilInput } from '@/components/TamilInput';

interface BillsEditScreenProps {
    type: 'GIVEN' | 'RECEIVED';
    onBack: () => void;
    onUpdated?: () => void;
}

export default function BillsEditScreen({
    type,
    onBack,
    onUpdated
}: BillsEditScreenProps) {
    const isGiven = type === 'GIVEN';
    const today = new Date().toISOString().split('T')[0];
    
    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);
    const [searchFilter, setSearchFilter] = useState('');
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Refs for keyboard navigation
    const startDateRef = useRef<HTMLInputElement>(null);
    const endDateRef = useRef<HTMLInputElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // State for editing a specific transaction
    const [editingTxn, setEditingTxn] = useState<any>(null);
    const [editDate, setEditDate] = useState('');
    const [editAmount, setEditAmount] = useState('');
    const [editNotes, setEditNotes] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // Auto-focus first date box on mount
    useEffect(() => {
        setTimeout(() => {
            startDateRef.current?.focus();
        }, 100);
    }, []);

    // Fetch transactions when date range or type changes
    useEffect(() => {
        fetchDateRangeBills(startDate, endDate);
    }, [startDate, endDate, type]);

    const fetchDateRangeBills = async (from: string, to: string) => {
        setLoading(true);
        setErrorMessage('');
        try {
            const url = `/api/transactions?startDate=${from}&endDate=${to}&type=${type}`;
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

    // When first date changes, update second date to same date automatically
    const handleStartDateChange = (val: string) => {
        setStartDate(val);
        setEndDate(val);
    };

    const handleStartDateKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            endDateRef.current?.focus();
        }
    };

    const handleEndDateKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            searchInputRef.current?.focus();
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
            await fetchDateRangeBills(startDate, endDate);
            if (onUpdated) {
                onUpdated();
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
            await fetchDateRangeBills(startDate, endDate);
            if (onUpdated) {
                onUpdated();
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

    return (
        <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-300">
            {/* Top Bar with Separate Colored Back Button & Tamil Title */}
            <div className="flex items-center gap-4 bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200">
                <button
                    onClick={onBack}
                    className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition-all flex items-center justify-center shrink-0"
                    title="திரும்பு (Back)"
                >
                    <ArrowLeft size={24} />
                </button>

                <div className="flex-1">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-800 flex items-center gap-2.5">
                        {isGiven ? (
                            <>
                                <ArrowUpRight className="text-orange-500" size={30} />
                                <span>பற்று பில் திருத்தம்</span>
                            </>
                        ) : (
                            <>
                                <ArrowDownRight className="text-emerald-600" size={30} />
                                <span>வரவு பில் திருத்தம்</span>
                            </>
                        )}
                    </h1>
                </div>

                <button
                    onClick={() => fetchDateRangeBills(startDate, endDate)}
                    className="text-sm font-bold text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors border border-slate-200"
                >
                    <RefreshCw size={15} />
                    <span className="hidden sm:inline">புதுப்பி</span>
                </button>
            </div>

            {/* Alerts */}
            {errorMessage && (
                <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl text-base font-semibold flex items-center gap-3 shadow-sm">
                    <AlertCircle size={22} className="text-red-500 shrink-0" />
                    <span>{errorMessage}</span>
                </div>
            )}
            {successMessage && (
                <div className="p-4 bg-emerald-50 border-2 border-emerald-200 text-emerald-700 rounded-2xl text-base font-semibold flex items-center gap-3 shadow-sm">
                    <Check size={22} className="text-emerald-500 shrink-0" />
                    <span>{successMessage}</span>
                </div>
            )}

            {/* Date Range Inputs & Customer Search Box */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* From Date */}
                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
                            <Calendar size={15} className="text-slate-400" />
                            <span>முதல் தேதி (From Date)</span>
                        </label>
                        <input
                            ref={startDateRef}
                            type="date"
                            value={startDate}
                            onChange={(e) => handleStartDateChange(e.target.value)}
                            onKeyDown={handleStartDateKeyDown}
                            className="w-full p-3.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-slate-900 font-bold text-base focus:bg-white focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                        />
                    </div>

                    {/* To Date */}
                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
                            <Calendar size={15} className="text-slate-400" />
                            <span>வரை தேதி (To Date)</span>
                        </label>
                        <input
                            ref={endDateRef}
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            onKeyDown={handleEndDateKeyDown}
                            className="w-full p-3.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-slate-900 font-bold text-base focus:bg-white focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                        />
                    </div>

                    {/* Customer Search */}
                    <div>
                        <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
                            <Search size={15} className="text-slate-400" />
                            <span>வாடிக்கையாளர் பெயர் (Search)</span>
                        </label>
                        <TamilInput
                            ref={searchInputRef}
                            type="text"
                            placeholder="பெயர் அல்லது குறியீடு..."
                            value={searchFilter}
                            onChange={(e) => setSearchFilter(e.target.value)}
                            className="w-full p-3.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:bg-white focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                        />
                    </div>
                </div>
            </div>

            {/* Bills List */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                        <FileText size={20} className="text-slate-500" />
                        <span>
                            {startDate === endDate ? startDate : `${startDate} முதல் ${endDate}`} பில்கள் ({filteredTransactions.length})
                        </span>
                    </h2>
                </div>

                {loading ? (
                    <div className="py-14 text-center text-slate-500 font-bold text-base">பில்களை ஏற்றுகிறது...</div>
                ) : filteredTransactions.length === 0 ? (
                    <div className="py-14 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-500 text-base font-medium">
                        பில்கள் எதுவும் கண்டறியப்படவில்லை.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredTransactions.map((txn) => (
                            <div
                                key={txn.id}
                                className={`p-5 rounded-2xl border-2 transition-all ${
                                    editingTxn?.id === txn.id
                                        ? 'border-emerald-500 bg-emerald-50/60 shadow-md ring-4 ring-emerald-100'
                                        : 'border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 hover:shadow-sm'
                                }`}
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    {/* Customer Name & Details */}
                                    <div>
                                        <div className="font-black text-slate-900 text-xl sm:text-2xl flex items-center flex-wrap gap-2">
                                            <span>{txn.customer?.name || 'Unknown'}</span>
                                            {txn.customer?.nickname && (
                                                <span className="text-sm font-semibold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-lg">
                                                    {txn.customer.nickname}
                                                </span>
                                            )}
                                            <span className="text-xs font-mono font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-md">
                                                {txn.customer?.customer_code}
                                            </span>
                                        </div>
                                        <div className="flex items-center flex-wrap gap-3 text-xs sm:text-sm text-slate-500 mt-2 font-medium">
                                            <span>தேதி: <strong className="text-slate-700">{txn.transaction_date}</strong></span>
                                            {txn.transaction_time && <span>நேரம்: <strong className="text-slate-700">{txn.transaction_time}</strong></span>}
                                            {txn.receipt_number && <span>பில் எண்: <strong className="font-mono text-slate-700">{txn.receipt_number}</strong></span>}
                                            {txn.notes && <span className="italic text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md">"{txn.notes}"</span>}
                                        </div>
                                    </div>

                                    {/* Amount & Actions */}
                                    <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-200">
                                        <div className="text-right">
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
                                                className="px-4 py-2.5 text-emerald-900 hover:text-emerald-950 bg-emerald-100 hover:bg-emerald-200 rounded-xl transition-all font-black text-sm flex items-center gap-1.5 border border-emerald-300 shadow-sm"
                                                title="இந்த பில்லை திருத்து"
                                            >
                                                <Pencil size={16} className="text-emerald-700" />
                                                <span>திருத்து</span>
                                            </button>
                                            
                                            {/* Visible Red Background Delete Button */}
                                            <button
                                                onClick={() => handleDeleteTxn(txn.id)}
                                                className="p-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-md transition-all flex items-center justify-center"
                                                title="பில்லை நீக்கு (Delete)"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Inline Edit Form */}
                                {editingTxn?.id === txn.id && (
                                    <form
                                        onSubmit={handleSaveEditTxn}
                                        className="mt-5 pt-5 border-t-2 border-emerald-200 space-y-4 animate-in slide-in-from-top-3 duration-200 bg-white p-5 rounded-2xl shadow-inner border border-emerald-100"
                                    >
                                        <div className="text-sm font-black text-emerald-900 uppercase tracking-wider flex items-center gap-2">
                                            <Pencil size={16} className="text-emerald-600" />
                                            <span>பில் விவரங்களைத் திருத்தவும் ({txn.customer?.name})</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                                    தேதி (Date)
                                                </label>
                                                <input
                                                    type="date"
                                                    required
                                                    value={editDate}
                                                    onChange={(e) => setEditDate(e.target.value)}
                                                    className="w-full p-3 border-2 border-slate-300 rounded-xl text-base font-bold outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50 focus:bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                                    தொகை (₹ Amount)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    required
                                                    value={editAmount}
                                                    onChange={(e) => setEditAmount(e.target.value)}
                                                    className="w-full p-3 border-2 border-slate-300 rounded-xl text-base font-bold outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50 focus:bg-white"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                விவரம் (Notes)
                                            </label>
                                            <TamilInput
                                                type="text"
                                                value={editNotes}
                                                onChange={(e) => setEditNotes(e.target.value)}
                                                placeholder="விவரத்தை மாற்றலாம்..."
                                                className="w-full p-3 border-2 border-slate-300 rounded-xl text-base font-semibold outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50 focus:bg-white"
                                            />
                                        </div>
                                        <div className="flex justify-end gap-3 pt-2">
                                            {/* Red Cancel Button */}
                                            <button
                                                type="button"
                                                onClick={() => setEditingTxn(null)}
                                                className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
                                            >
                                                <X size={16} />
                                                <span>ரத்து செய் (Cancel)</span>
                                            </button>
                                            
                                            {/* Green Save Button */}
                                            <button
                                                type="submit"
                                                disabled={isSaving}
                                                className="px-6 py-2.5 text-sm font-black text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center gap-1.5"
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
    );
}
