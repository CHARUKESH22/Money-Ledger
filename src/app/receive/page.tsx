'use client';

import React, { useEffect, useState, useRef } from 'react';
import { TamilInput } from '@/components/TamilInput';
import { User, IndianRupee, ArrowDownRight, ChevronDown, Search, Pencil } from 'lucide-react';
import { transliterateEnglishToTamil } from '@/components/tamilPhonetics';
import { fetchCustomers } from '@/lib/api';
import Receipt from '@/components/Receipt';
import BillsEditScreen from '@/components/BillsEditScreen';

export default function ReceiveMoneyPage() {
    const [customers, setCustomers] = useState<any[]>([]);
    const [businessDetails, setBusinessDetails] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const [selectedCustomerId, setSelectedCustomerId] = useState('');
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
    const [isEditMode, setIsEditMode] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const amountInputRef = useRef<HTMLInputElement>(null);
    const dateInputRef = useRef<HTMLInputElement>(null);
    const notesInputRef = useRef<HTMLInputElement>(null);
    const submitBtnRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        loadData();
    }, []);

    // Listen to sidebar navigation clicks so clicking வரவு resets edit mode
    useEffect(() => {
        const handleSidebarNav = (e: any) => {
            if (e.detail === '/receive') {
                setIsEditMode(false);
            }
        };
        window.addEventListener('sidebar-nav', handleSidebarNav);
        return () => window.removeEventListener('sidebar-nav', handleSidebarNav);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const loadData = () => {
        setLoading(true);
        Promise.all([
            fetchCustomers(),
            fetch('/api/settings').then(r => r.json()).catch(() => ({}))
        ]).then(([customersData, settingsData]) => {
            setCustomers(Array.isArray(customersData) ? customersData : []);
            setBusinessDetails(settingsData);
            setLoading(false);
        }).catch(err => {
            console.error(err);
            setLoading(false);
        });
    };

    const selectedCustomer = customers.find(c => c.id.toString() === selectedCustomerId);

    const filteredCustomers = customers.filter(c => {
        const isSelectedName = selectedCustomer && searchQuery === `${selectedCustomer.name} (${selectedCustomer.customer_code})`;
        if (isSelectedName || searchQuery.trim() === '') return true;
        const q = searchQuery.toLowerCase();
        const phoneticQ = transliterateEnglishToTamil(searchQuery).toLowerCase();
        return c.name.toLowerCase().includes(q) || 
               c.name.toLowerCase().includes(phoneticQ) ||
               (c.nickname && c.nickname.toLowerCase().includes(q)) ||
               (c.nickname && c.nickname.toLowerCase().includes(phoneticQ)) ||
               (c.customer_code && c.customer_code.toLowerCase().includes(q));
    });

    const handleSelectCustomer = (c: any) => {
        if (c) {
            setSelectedCustomerId(c.id.toString());
            const displayName = c.nickname ? `${c.name} (${c.nickname})` : c.name;
            setSearchQuery(`${displayName} - ${c.customer_code}`);
            setTimeout(() => {
                dateInputRef.current?.focus();
            }, 0);
        } else {
            setSelectedCustomerId('');
            setSearchQuery('');
        }
        setDropdownOpen(false);
        setHighlightedIndex(-1);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
        if (selectedCustomerId) setSelectedCustomerId('');
        setDropdownOpen(true);
        setHighlightedIndex(0);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!dropdownOpen) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') {
                setDropdownOpen(true);
            }
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightedIndex(prev => Math.min(prev + 1, filteredCustomers.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightedIndex(prev => Math.max(prev - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (highlightedIndex >= 0 && highlightedIndex < filteredCustomers.length) {
                handleSelectCustomer(filteredCustomers[highlightedIndex]);
            } else if (filteredCustomers.length === 1) {
                handleSelectCustomer(filteredCustomers[0]);
            }
        } else if (e.key === 'Escape') {
            setDropdownOpen(false);
        }
    };

    const handleDateKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            amountInputRef.current?.focus();
        }
    };

    const handleAmountKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            notesInputRef.current?.focus();
        }
    };

    const handleNotesKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitBtnRef.current?.focus();
        }
    };

    const handleCloseReceipt = () => {
        setSelectedTransaction(null);
        setSelectedCustomerId('');
        setSearchQuery('');
        setAmount('');
        setNotes('');
        setDate(new Date().toISOString().split('T')[0]);
        setTimeout(() => {
            searchInputRef.current?.focus();
        }, 100);
    };

    const handleSubmit = async () => {
        if (!selectedCustomerId || !amount || Number(amount) <= 0) {
            alert('வாடிக்கையாளரைத் தேர்ந்தெடுத்து சரியான தொகையை உள்ளிடவும்.');
            return;
        }

        if (selectedCustomer && Number(amount) > selectedCustomer.outstanding) {
            alert(`நிலுவைத் தொகையை விட அதிகமாகப் பெற முடியாது (₹${selectedCustomer.outstanding.toLocaleString()})`);
            return;
        }

        setIsSubmitting(true);
        const endpoint = '/api/payments';
        const descriptionFallback = 'பெற்ற பணம்';

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_id: selectedCustomerId,
                    amount: Number(amount),
                    date: date,
                    method: 'CASH',
                    notes: notes || descriptionFallback
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to record transaction');
            
            // Reload data to reflect new balances
            await fetchCustomers().then(data => {
                setCustomers(Array.isArray(data) ? data : []);
            });

            // Show receipt
            const transactionRecord = data.data?.transaction || data.data;
            if (transactionRecord) {
                setSelectedTransaction(transactionRecord);
            }
        } catch (err: any) {
            alert(err.message || 'Transaction failed');
        } finally {
            setIsSubmitting(false);
        }
    };

    // If Edit Mode is active, show the full page BillsEditScreen
    if (isEditMode) {
        return (
            <BillsEditScreen
                type="RECEIVED"
                onBack={() => setIsEditMode(false)}
                onUpdated={loadData}
            />
        );
    }

    return (
        <div className="space-y-6 max-w-4xl mx-auto print:hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <ArrowDownRight className="text-emerald-600" />
                        பணம் பெற (வரவு)
                    </h1>
                    <p className="text-slate-500 mt-1">வாடிக்கையாளரிடமிருந்து பணம் பெற (வரவு பதிவு).</p>
                </div>
                <button
                    onClick={() => setIsEditMode(true)}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-white border-2 border-emerald-200 text-emerald-800 hover:bg-emerald-50 hover:border-emerald-400 font-black rounded-xl shadow-sm hover:shadow transition-all text-sm"
                >
                    <Pencil size={18} className="text-emerald-600" />
                    <span>பில் திருத்தம் (Edit Bills)</span>
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-8">
                {/* Customer Selection */}
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center">
                        <User size={16} className="mr-2 text-slate-400" />
                        வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும்
                    </label>
                    {loading ? (
                        <div className="text-slate-500 text-sm py-2">வாடிக்கையாளர்களை ஏற்றுகிறது...</div>
                    ) : (
                        <div className="relative" ref={dropdownRef}>
                            <div className="relative w-full">
                                <Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
                                <TamilInput type="text"
                                    ref={searchInputRef}
                                    autoFocus
                                    className="w-full pl-10 pr-10 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-slate-50 transition-all font-medium text-slate-800"
                                    placeholder="வாடிக்கையாளரைத் தேடித் தேர்ந்தெடுக்கவும்..."
                                    value={searchQuery}
                                    onChange={handleInputChange}
                                    onFocus={(e) => {
                                        setDropdownOpen(true);
                                        e.target.select();
                                    }}
                                    onClick={(e) => {
                                        setDropdownOpen(true);
                                        (e.target as HTMLInputElement).select();
                                    }}
                                    onKeyDown={handleKeyDown}
                                />
                                <div 
                                    className="absolute right-3 top-3.5 cursor-pointer text-slate-400 hover:text-slate-600 p-1"
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                >
                                    <ChevronDown size={18} className={`transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                                </div>
                            </div>

                            {dropdownOpen && (
                                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto">
                                    <div className="p-1">
                                        {filteredCustomers.length === 0 ? (
                                            <div className="px-3 py-4 text-sm text-center text-slate-500">வாடிக்கையாளர்கள் காணப்படவில்லை</div>
                                        ) : (
                                            filteredCustomers.map((c, index) => (
                                                <div 
                                                    key={c.id}
                                                    className={`px-3 py-2 text-sm rounded-md cursor-pointer ${
                                                        selectedCustomerId === c.id.toString() || highlightedIndex === index
                                                        ? 'bg-emerald-50 text-emerald-700 font-medium' 
                                                        : 'text-slate-700 hover:bg-slate-50'
                                                    }`}
                                                    onClick={() => handleSelectCustomer(c)}
                                                    onMouseEnter={() => setHighlightedIndex(index)}
                                                >
                                                    <div className="flex justify-between items-center">
                                                        <div className="font-semibold text-slate-800">
                                                            {c.name} {c.nickname && <span className="text-slate-500 font-normal">({c.nickname})</span>}
                                                            <span className="text-slate-400 text-xs ml-1">({c.customer_code})</span>
                                                        </div>
                                                        <span className="font-mono text-xs text-slate-500">இருப்பு: ₹{c.outstanding.toLocaleString()}</span>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Transaction Form */}
                <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
                    
                    {/* Live Balance Card */}
                    <div className="bg-slate-50 rounded-lg p-4 flex items-center justify-between border border-slate-200">
                        <div>
                            <div className="text-sm font-bold text-slate-500 uppercase tracking-wider">தற்போதைய நிலுவை</div>
                            <div className={`text-2xl font-bold mt-1 ${!selectedCustomer ? 'text-slate-400' : selectedCustomer.outstanding > 0 ? 'text-orange-600' : 'text-emerald-600'}`}>
                                {selectedCustomer ? `₹${selectedCustomer.outstanding.toLocaleString()}` : '—'}
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-sm font-bold text-slate-500 uppercase tracking-wider">நிலை</div>
                            <div className={`text-lg font-bold mt-1 ${!selectedCustomer ? 'text-slate-400' : selectedCustomer.outstanding > 0 ? 'text-orange-600' : 'text-emerald-600'}`}>
                                {!selectedCustomer ? '—' : selectedCustomer.outstanding > 0 ? 'நிலுவையில் உள்ளது' : 'முடிந்தது'}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center">
                                தேதி (Date)
                            </label>
                            <input
                                ref={dateInputRef}
                                type="date"
                                className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-lg disabled:bg-slate-100 disabled:text-slate-400"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                onKeyDown={handleDateKeyDown}
                                disabled={!selectedCustomerId}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center">
                                <IndianRupee size={16} className="mr-2 text-slate-400" />
                                தொகை
                            </label>
                            <input
                                ref={amountInputRef}
                                type="number"
                                min="1"
                                placeholder="தொகையை உள்ளிடவும் (₹)"
                                className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-lg disabled:bg-slate-100 disabled:text-slate-400"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                onKeyDown={handleAmountKeyDown}
                                disabled={!selectedCustomerId}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center">
                                விவரம் (விரும்பினால்)
                            </label>
                            <TamilInput type="text"
                                ref={notesInputRef}
                                placeholder="உதாரணம்: திரும்பச் செலுத்துதல்"
                                className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-lg disabled:bg-slate-100 disabled:text-slate-400"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                onKeyDown={handleNotesKeyDown}
                                disabled={!selectedCustomerId}
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                        <button
                            ref={submitBtnRef}
                            onClick={handleSubmit}
                            disabled={isSubmitting || !selectedCustomerId || !amount || Number(amount) <= 0 || (selectedCustomer && selectedCustomer.outstanding <= 0)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-xl font-bold flex justify-center items-center space-x-2 shadow-sm transition-colors disabled:opacity-50 disabled:bg-slate-300 disabled:hover:bg-slate-300 text-lg"
                        >
                            <ArrowDownRight size={24} />
                            <span>பணம் பெற (வரவு) சேமிக்க</span>
                        </button>
                    </div>
                    {selectedCustomer && selectedCustomer.outstanding <= 0 && (
                        <p className="text-sm text-center text-slate-500 mt-2">
                            * நிலுவை பூஜ்ஜியமாக இருக்கும்போது பணம் பெற முடியாது.
                        </p>
                    )}
                </div>
            </div>

            {/* Receipt Modal */}
            {selectedTransaction && selectedCustomer && (
                <Receipt 
                    transaction={selectedTransaction} 
                    customer={selectedCustomer} 
                    businessDetails={businessDetails} 
                    onClose={handleCloseReceipt} 
                />
            )}
        </div>
    );
}
