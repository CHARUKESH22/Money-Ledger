'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TamilInput } from '@/components/TamilInput';
import { FileText, ArrowLeft, Calendar, Search, RefreshCw, Check, AlertCircle, Clock, Pencil, X } from 'lucide-react';
import { transliterateEnglishToTamil } from '@/components/tamilPhonetics';
import Receipt from '@/components/Receipt';

export default function BillHistoryPage() {
    const router = useRouter();
    const today = new Date().toISOString().split('T')[0];

    const [transactions, setTransactions] = useState<any[]>([]);
    const [businessDetails, setBusinessDetails] = useState<any>({});
    const [loading, setLoading] = useState(true);

    // Filter states
    const [activeTab, setActiveTab] = useState<'ALL' | 'EDITED'>('ALL');
    const [isDateFilterActive, setIsDateFilterActive] = useState(false);
    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);
    const [searchQuery, setSearchQuery] = useState('');

    // Receipt state
    const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
    const [successMessage, setSuccessMessage] = useState('');

    // Listen to sidebar navigation clicks so clicking பில் வரலாறு in sidebar resets to default last 200 bills
    useEffect(() => {
        const handleSidebarNav = (e: any) => {
            if (e.detail === '/bills/history') {
                setActiveTab('ALL');
                setIsDateFilterActive(false);
                setSearchQuery('');
                setStartDate(today);
                setEndDate(today);
            }
        };
        window.addEventListener('sidebar-nav', handleSidebarNav);
        return () => window.removeEventListener('sidebar-nav', handleSidebarNav);
    }, [today]);

    useEffect(() => {
        loadData();
    }, [activeTab, isDateFilterActive, startDate, endDate]);

    const loadData = async () => {
        setLoading(true);
        try {
            let url = '/api/transactions?';
            const params = new URLSearchParams();

            if (activeTab === 'EDITED') {
                params.append('edited', 'true');
                if (isDateFilterActive && startDate && endDate) {
                    params.append('startDate', startDate);
                    params.append('endDate', endDate);
                } else {
                    params.append('limit', '200');
                }
            } else {
                // Default: load last 200 bills
                params.append('limit', '200');
            }

            const [txnsData, settingsData] = await Promise.all([
                fetch(`/api/transactions?${params.toString()}`).then(r => r.json()),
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

    const handleStartDateChange = (val: string) => {
        setStartDate(val);
        setEndDate(val);
        setIsDateFilterActive(true);
    };

    const handleEndDateChange = (val: string) => {
        setEndDate(val);
        setIsDateFilterActive(true);
    };

    const handleClearDateFilter = () => {
        setIsDateFilterActive(false);
    };

    const handleBackButtonClick = () => {
        if (activeTab === 'EDITED') {
            setActiveTab('ALL');
            setIsDateFilterActive(false);
            setSearchQuery('');
        } else {
            router.push('/bills');
        }
    };



    const filteredTransactions = transactions.filter((txn) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        const phoneticQ = transliterateEnglishToTamil(searchQuery).toLowerCase();
        return (
            txn.customer?.name?.toLowerCase().includes(q) ||
            txn.customer?.name?.toLowerCase().includes(phoneticQ) ||
            txn.customer?.nickname?.toLowerCase().includes(q) ||
            txn.customer?.nickname?.toLowerCase().includes(phoneticQ) ||
            txn.customer?.customer_code?.toLowerCase().includes(q) ||
            txn.receipt_number?.toLowerCase().includes(q) ||
            txn.notes?.toLowerCase().includes(q) ||
            txn.notes?.toLowerCase().includes(phoneticQ) ||
            txn.amount?.toString().includes(q)
        );
    });

    return (
        <div className="space-y-6 max-w-7xl mx-auto print:hidden">
            {/* Top Navigation Bar with Back Arrow and Toggle Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex items-center space-x-4">
                    <button
                        onClick={handleBackButtonClick}
                        className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition-all flex items-center justify-center shrink-0"
                        title={activeTab === 'EDITED' ? 'அனைத்து பில்களுக்கும் திரும்பு (Back to Last 200)' : 'பின்னே செல்'}
                    >
                        <ArrowLeft size={22} />
                    </button>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-800 flex items-center gap-2.5">
                            <Clock className="text-emerald-600" size={28} />
                            <span>
                                {activeTab === 'EDITED' ? 'திருத்தப்பட்ட பில் வரலாறு (Edited Bills)' : 'பில் வரலாறு (Bill History)'}
                            </span>
                        </h1>
                        <p className="text-sm text-slate-500 font-medium mt-0.5">
                            {activeTab === 'EDITED'
                                ? (isDateFilterActive
                                    ? `${startDate === endDate ? startDate : `${startDate} முதல் ${endDate}`} வரை திருத்தப்பட்ட பில்கள்`
                                    : 'திருத்தப்பட்ட பில்கள் காட்டப்படுகின்றன')
                                : 'சமீபத்திய கடைசி 200 பில்கள் காட்டப்படுகின்றன'}
                        </p>
                    </div>
                </div>

                {/* Filter Actions */}
                <div className="flex items-center gap-2.5">
                    {/* Dedicated Button to switch between All and Edited */}
                    {activeTab === 'ALL' ? (
                        <button
                            onClick={() => {
                                setActiveTab('EDITED');
                                setIsDateFilterActive(false);
                            }}
                            className="px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all shadow-sm bg-amber-50 text-amber-900 hover:bg-amber-100 border-2 border-amber-300"
                        >
                            <Pencil size={16} />
                            <span>திருத்தப்பட்ட பில்கள் (Edited Bills)</span>
                        </button>
                    ) : (
                        <button
                            onClick={() => {
                                setActiveTab('ALL');
                                setIsDateFilterActive(false);
                            }}
                            className="px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all shadow-sm bg-slate-900 text-white hover:bg-slate-800"
                        >
                            <ArrowLeft size={16} />
                            <span>அனைத்து பில்கள் (கடைசி 200)</span>
                        </button>
                    )}

                    <button
                        onClick={loadData}
                        className="p-2.5 text-slate-600 hover:text-emerald-700 bg-slate-100 hover:bg-emerald-50 rounded-xl transition-colors border border-slate-200"
                        title="புதுப்பி (Refresh)"
                    >
                        <RefreshCw size={18} />
                    </button>
                </div>
            </div>

            {/* Success alert */}
            {successMessage && (
                <div className="p-4 bg-emerald-50 border-2 border-emerald-200 text-emerald-700 rounded-xl text-base font-semibold flex items-center gap-2 shadow-sm">
                    <Check size={20} className="text-emerald-600" />
                    <span>{successMessage}</span>
                </div>
            )}

            {/* Date to Date Filter ONLY shown when in Edited Bills Tab */}
            {activeTab === 'EDITED' && (
                <div className="bg-amber-50/50 border-2 border-amber-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                        <div className="flex items-center gap-2 text-amber-950 font-black text-base">
                            <Calendar size={18} className="text-amber-700" />
                            <span>திருத்தப்பட்ட பில்களை தேதி வாரியாகப் பார்க்க (Date to Date Filter)</span>
                        </div>
                        {isDateFilterActive && (
                            <button
                                onClick={handleClearDateFilter}
                                className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-100/80 hover:bg-red-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 border border-red-300"
                            >
                                <X size={14} />
                                <span>தேதியை நீக்கு</span>
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {/* From Date */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-amber-900 mb-1.5">
                                முதல் தேதி (From Date)
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => handleStartDateChange(e.target.value)}
                                className="w-full p-3 bg-white border-2 border-amber-300 rounded-xl text-slate-900 font-bold text-base focus:ring-4 focus:ring-amber-400/20 focus:border-amber-500 outline-none transition-all"
                            />
                        </div>

                        {/* To Date */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-amber-900 mb-1.5">
                                வரை தேதி (To Date)
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => handleEndDateChange(e.target.value)}
                                className="w-full p-3 bg-white border-2 border-amber-300 rounded-xl text-slate-900 font-bold text-base focus:ring-4 focus:ring-amber-400/20 focus:border-amber-500 outline-none transition-all"
                            />
                        </div>

                        {/* Search query */}
                        <div>
                            <label className="block text-xs font-black uppercase tracking-wider text-amber-900 mb-1.5">
                                வாடிக்கையாளர் பெயர் தேட (Search)
                            </label>
                            <div className="relative">
                                <Search size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                                <TamilInput
                                    type="text"
                                    placeholder="பெயர் அல்லது குறியீடு..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-3 py-3 bg-white border-2 border-amber-300 rounded-xl text-base font-semibold text-slate-900 focus:ring-4 focus:ring-amber-400/20 focus:border-amber-500 outline-none transition-all"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Quick Search for ALL bills tab */}
            {activeTab === 'ALL' && (
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
                    <div className="relative">
                        <Search size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
                        <TamilInput
                            type="text"
                            placeholder="வாடிக்கையாளர் பெயர் / குறியீடு / பில் எண் தேடவும்..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-3 py-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-base font-semibold text-slate-900 focus:bg-white focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
                        />
                    </div>
                </div>
            )}

            {/* Table / List View */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                        <FileText size={18} className="text-slate-500" />
                        <span>
                            {activeTab === 'EDITED' ? 'திருத்தப்பட்ட பில்கள்: ' : 'பில்கள் எண்ணிக்கை: '}
                            {filteredTransactions.length}
                        </span>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-100 text-slate-700 text-xs font-black uppercase tracking-wider border-b border-slate-200">
                                <th className="p-4">தேதி & நேரம்</th>
                                <th className="p-4">வாடிக்கையாளர்</th>
                                <th className="p-4">வகை</th>
                                <th className="p-4">தொகை</th>
                                <th className="p-4">விவரம்</th>
                                <th className="p-4 text-right">செயல்கள்</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="p-16 text-center text-slate-500 font-bold text-lg">பில்களை ஏற்றுகிறது...</td>
                                </tr>
                            ) : filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="p-16 text-center text-slate-500 text-base font-semibold">
                                        {activeTab === 'EDITED' ? (
                                            <div className="space-y-3">
                                                <p>திருத்தப்பட்ட பில்கள் எதுவும் கண்டறியப்படவில்லை.</p>
                                                <button
                                                    onClick={() => {
                                                        setActiveTab('ALL');
                                                        setIsDateFilterActive(false);
                                                    }}
                                                    className="px-4 py-2 bg-emerald-600 text-white text-sm font-bold rounded-xl shadow-sm hover:bg-emerald-700 transition-colors inline-flex items-center gap-2"
                                                >
                                                    <ArrowLeft size={16} />
                                                    <span>அனைத்து பில்களுக்கும் திரும்பு (கடைசி 200)</span>
                                                </button>
                                            </div>
                                        ) : (
                                            'பரிவர்த்தனைகள் எதுவும் கண்டறியப்படவில்லை.'
                                        )}
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map((txn, index) => {
                                    const showDateHeader = index === 0 || txn.transaction_date !== filteredTransactions[index - 1].transaction_date;
                                    
                                    return (
                                        <React.Fragment key={txn.id}>
                                            {showDateHeader && (
                                                <tr className="bg-slate-100/70">
                                                    <td colSpan={6} className="px-4 py-2 text-xs font-black text-slate-700 uppercase tracking-wider border-y border-slate-200">
                                                        📅 {txn.transaction_date}
                                                    </td>
                                                </tr>
                                            )}
                                            <tr className={`hover:bg-slate-50 transition-colors ${txn.is_edited ? 'bg-amber-50/40' : ''}`}>
                                                <td className="p-4">
                                                    <div className="font-bold text-slate-900">{txn.transaction_date}</div>
                                                    <div className="text-xs text-slate-500 mb-1">{txn.transaction_time}</div>
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 inline-block px-1.5 py-0.5 rounded border border-slate-200">
                                                            {txn.receipt_number || txn.transaction_code}
                                                        </span>
                                                        {txn.is_edited && (
                                                            <span className="text-[10px] font-black text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                                <Pencil size={10} /> திருத்தப்பட்டது
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-4">
                                                    <div className="font-bold text-slate-900 text-base">{txn.customer?.name || 'Unknown'}</div>
                                                    <div className="text-xs text-slate-500 font-mono">{txn.customer?.customer_code || '---'}</div>
                                                    {txn.customer?.nickname && (
                                                        <div className="text-xs text-slate-400 font-normal">({txn.customer.nickname})</div>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider ${
                                                        txn.transaction_type === 'GIVEN' 
                                                        ? 'bg-orange-100 text-orange-700' 
                                                        : 'bg-emerald-100 text-emerald-700'
                                                    }`}>
                                                        {txn.transaction_type === 'GIVEN' ? 'பற்று (Give)' : 'வரவு (Receive)'}
                                                    </span>
                                                </td>
                                                <td className={`p-4 font-black font-mono text-xl ${
                                                    txn.transaction_type === 'GIVEN' ? 'text-orange-600' : 'text-emerald-600'
                                                }`}>
                                                    {txn.transaction_type === 'GIVEN' ? '-' : '+'}₹{(txn.amount || 0).toLocaleString()}
                                                </td>
                                                <td className="p-4 text-sm text-slate-600 max-w-xs truncate">
                                                    {txn.notes ? <span className="italic">"{txn.notes}"</span> : <span className="text-slate-300">—</span>}
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center justify-end">
                                                        <button 
                                                            onClick={() => setSelectedTransaction(txn)}
                                                            className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 hover:text-emerald-950 border-2 border-emerald-300 hover:border-emerald-400 rounded-xl font-black text-base shadow-sm inline-flex items-center gap-2 active:scale-95 transition-all"
                                                            title="ரசீதைப் பார்க்க"
                                                        >
                                                            <FileText size={22} className="text-emerald-700" />
                                                            <span>ரசீது</span>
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
