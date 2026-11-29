'use client';

import React, { useEffect, useState, useRef } from 'react';
import { TamilInput } from '@/components/TamilInput';
import { TamilTextarea } from '@/components/TamilTextarea';
import { fetchCustomers, fetchCustomerLedger } from '@/lib/api';
import { Search, User, Filter, BookOpen, ChevronDown, FileText } from 'lucide-react';
import { transliterateEnglishToTamil } from '@/components/tamilPhonetics';
import { format, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear, parseISO, endOfDay } from 'date-fns';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';

type DateRangeType = 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'THIS_YEAR' | 'ALL_TIME' | 'CUSTOM';

export default function LedgerPage() {
    const [customers, setCustomers] = useState<any[]>([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
    const [ledger, setLedger] = useState<any[]>([]);
    
    // UI states
    const [loadingCustomers, setLoadingCustomers] = useState(true);
    const [loadingLedger, setLoadingLedger] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const printRef = useRef<HTMLDivElement>(null);
    const [isExporting, setIsExporting] = useState(false);

    // Filter states
    const [dateRangeType, setDateRangeType] = useState<DateRangeType>('LAST_3_MONTHS');
    const [startDate, setStartDate] = useState<Date>(startOfMonth(subMonths(new Date(), 2)));
    const [endDate, setEndDate] = useState<Date>(endOfDay(new Date()));

    const [businessDetails, setBusinessDetails] = useState<any>(null);
    const [showToast, setShowToast] = useState(false);

    useEffect(() => {
        loadData();
        
        // Close dropdown when clicking outside
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (selectedCustomerId) {
            loadLedger(selectedCustomerId);
        } else {
            setLedger([]);
        }
    }, [selectedCustomerId]);

    const loadData = () => {
        setLoadingCustomers(true);
        Promise.all([
            fetchCustomers(),
            fetch('/api/settings').then(r => r.json()).catch(() => ({}))
        ]).then(([customersData, settingsData]) => {
            setCustomers(Array.isArray(customersData) ? customersData : []);
            setBusinessDetails(settingsData);
            setLoadingCustomers(false);
        }).catch(err => {
            console.error(err);
            setLoadingCustomers(false);
        });
    };

    const loadLedger = (customerId: string) => {
        setLoadingLedger(true);
        fetchCustomerLedger(customerId)
            .then(data => {
                setLedger(Array.isArray(data) ? data : []);
                setLoadingLedger(false);
            })
            .catch(err => {
                console.error(err);
                setLoadingLedger(false);
            });
    };

    const handleDateFilterChange = (type: DateRangeType) => {
        setDateRangeType(type);
        const now = new Date();
        switch(type) {
            case 'THIS_MONTH':
                setStartDate(startOfMonth(now));
                setEndDate(endOfMonth(now));
                break;
            case 'LAST_MONTH':
                const lastMonth = subMonths(now, 1);
                setStartDate(startOfMonth(lastMonth));
                setEndDate(endOfMonth(lastMonth));
                break;
            case 'LAST_3_MONTHS':
                setStartDate(startOfMonth(subMonths(now, 2))); // current + 2 previous = 3 months
                setEndDate(endOfMonth(now));
                break;
            case 'THIS_YEAR':
                setStartDate(startOfYear(now));
                setEndDate(endOfYear(now));
                break;
            case 'ALL_TIME':
                setStartDate(new Date(2000, 0, 1));
                setEndDate(new Date(2100, 11, 31));
                break;
            case 'CUSTOM':
                // keep current dates
                break;
        }
    };

    const formatFilterLabel = (type: DateRangeType) => {
        const labels: Record<DateRangeType, string> = {
            'THIS_MONTH': 'இந்த மாதம்',
            'LAST_MONTH': 'கடந்த மாதம்',
            'LAST_3_MONTHS': 'கடந்த 3 மாதங்கள்',
            'THIS_YEAR': 'இந்த ஆண்டு',
            'ALL_TIME': 'அனைத்து நேரமும்',
            'CUSTOM': 'விருப்பமான'
        };
        return labels[type];
    };

    const selectedCustomer = customers.find(c => c.id.toString() === selectedCustomerId);

    const filteredCustomers = customers.filter(c => {
        const q = searchQuery.toLowerCase();
        const phoneticQ = transliterateEnglishToTamil(searchQuery).toLowerCase();
        return c.name.toLowerCase().includes(q) || 
               c.name.toLowerCase().includes(phoneticQ) ||
               (c.nickname && c.nickname.toLowerCase().includes(q)) ||
               (c.nickname && c.nickname.toLowerCase().includes(phoneticQ)) ||
               (c.customer_code && c.customer_code.toLowerCase().includes(q));
    });

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!dropdownOpen) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightedIndex(prev => Math.min(prev + 1, filteredCustomers.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightedIndex(prev => Math.max(prev - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (highlightedIndex >= 0 && highlightedIndex < filteredCustomers.length) {
                const c = filteredCustomers[highlightedIndex];
                setSelectedCustomerId(c.id.toString());
                setDropdownOpen(false);
                setSearchQuery('');
                setHighlightedIndex(-1);
            }
        }
    };

    const handleExportPDF = async () => {
        if (!printRef.current) return;
        setIsExporting(true);
        await new Promise(resolve => setTimeout(resolve, 100)); // wait for DOM to update
        try {
            const imgData = await toPng(printRef.current, { pixelRatio: 2, backgroundColor: '#ffffff' });
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const canvasWidth = printRef.current.offsetWidth;
            const canvasHeight = printRef.current.offsetHeight;
            const pdfHeight = (canvasHeight * pdfWidth) / canvasWidth;
            pdf.addImage(imgData, 'PNG', 0, 10, pdfWidth, pdfHeight);
            
            const filename = `Ledger_${selectedCustomer?.name || 'Customer'}_${format(startDate, 'dd-MM-yyyy')}.pdf`;
            
            if (businessDetails?.ledgerPath && businessDetails.ledgerPath.trim() !== '') {
                // Silent save
                const pdfDataUri = pdf.output('datauristring');
                const res = await fetch('/api/export-file', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'ledger',
                        directory: businessDetails.ledgerPath.trim(),
                        filename: filename,
                        base64Data: pdfDataUri
                    })
                });
                if (!res.ok) throw new Error('Failed to save PDF to directory');
            } else {
                pdf.save(filename);
            }

            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);

        } catch (err: any) {
            console.error('Error generating PDF:', err);
            alert('Failed to save PDF. Check directory path.');
        } finally {
            setIsExporting(false);
        }
    };

    const strStartDate = format(startDate, 'yyyy-MM-dd');
    const strEndDate = format(endDate, 'yyyy-MM-dd');

    const preTransactions = ledger.filter(t => t.transaction_date < strStartDate);
    const openingBalance = preTransactions.length > 0 ? preTransactions[preTransactions.length - 1].customer_running_balance : 0;

    const filteredLedger = ledger.filter(t => t.transaction_date >= strStartDate && t.transaction_date <= strEndDate);

    const billsTotal = filteredLedger.reduce((sum, t) => t.transaction_type === 'GIVEN' ? sum + t.amount : sum, 0);
    const collectionsTotal = filteredLedger.reduce((sum, t) => t.transaction_type === 'RECEIVED' ? sum + t.amount : sum, 0);

    const billsCount = filteredLedger.filter(t => t.transaction_type === 'GIVEN').length;
    const collectionsCount = filteredLedger.filter(t => t.transaction_type === 'RECEIVED').length;

    // Closing balance is the running balance of the last transaction in the period, or opening balance if no transactions
    const closingBalance = filteredLedger.length > 0 
        ? filteredLedger[filteredLedger.length - 1].customer_running_balance 
        : openingBalance;

    // Business Details for Header
    const bizName = businessDetails?.businessName || 'MY BUSINESS';
    const bizNameColor = businessDetails?.bizNameColor || '#000000';
    const bizNameSize = businessDetails?.bizNameSize || 'text-2xl';
    const tagline = businessDetails?.tagline;
    const description = businessDetails?.businessDescription;
    const bizDescColor = businessDetails?.bizDescColor || '#334155';
    const bizDescSize = businessDetails?.bizDescSize || 'text-sm';
    const contactSize = businessDetails?.contactSize || 'text-base';
    const fullAddress = businessDetails?.address || '';
    const contact1 = businessDetails?.contactPerson1;
    const phone1 = businessDetails?.phone1 || businessDetails?.phone;
    const contact2 = businessDetails?.contactPerson2;
    const phone2 = businessDetails?.phone2;

    return (
        <div className="space-y-6 max-w-6xl mx-auto pb-12 relative">
            {/* Toast Notification */}
            {showToast && (
                <div className="fixed top-4 right-4 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-lg font-medium animate-in fade-in slide-in-from-top-4 z-[110] flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                    Downloaded successfully!
                </div>
            )}

            <div>
                <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
                    <BookOpen className="text-emerald-600" />
                    வாடிக்கையாளர் லேட்ஜர்
                </h1>
                <p className="text-slate-500 text-sm mt-1">வாடிக்கையாளர் லேட்ஜர் அறிக்கை — பற்று, வரவு, நடப்பு இருப்பு</p>
            </div>

            {/* Customer Dropdown */}
            <div className="relative" ref={dropdownRef}>
                <div 
                    className="w-full border border-emerald-200 rounded-xl p-4 bg-white flex justify-between items-center cursor-pointer shadow-sm hover:border-emerald-400 transition-colors"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                    <div className="flex items-center text-slate-800 font-medium text-lg">
                        <User className="text-emerald-500 mr-3" />
                        {selectedCustomer ? selectedCustomer.name : <span className="text-slate-400">வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும்...</span>}
                    </div>
                    <div className="flex items-center gap-3">
                        {selectedCustomer && (
                            <span className="text-sm font-bold text-red-500">
                                நிலுவை ₹{selectedCustomer.outstanding.toLocaleString('en-IN', {minimumFractionDigits: 2})}
                            </span>
                        )}
                        <ChevronDown className={`text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                    </div>
                </div>

                {dropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-20 overflow-hidden">
                        <div className="p-3 border-b border-slate-100 bg-slate-50">
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-2.5 text-slate-400" />
                                <TamilInput type="text"
                                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm transition-all bg-white"
                                    placeholder="பெயர் அல்லது குறியீடு மூலம் தேடவும்..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setHighlightedIndex(0);
                                    }}
                                    onKeyDown={handleKeyDown}
                                    autoFocus
                                />
                            </div>
                        </div>
                        <div className="max-h-72 overflow-y-auto">
                            {filteredCustomers.length === 0 ? (
                                <div className="p-6 text-center text-slate-500 text-sm">வாடிக்கையாளர்கள் காணப்படவில்லை</div>
                            ) : (
                                <ul className="divide-y divide-slate-100">
                                    {filteredCustomers.map((c, index) => (
                                        <li 
                                            key={c.id} 
                                            className={`p-4 cursor-pointer transition-colors ${
                                                selectedCustomerId === c.id.toString() || highlightedIndex === index
                                                ? 'bg-emerald-50 border-l-4 border-l-emerald-500' 
                                                : 'border-l-4 border-l-transparent hover:bg-slate-50'
                                            }`}
                                            onMouseEnter={() => setHighlightedIndex(index)}
                                            onClick={() => {
                                                setSelectedCustomerId(c.id.toString());
                                                setDropdownOpen(false);
                                                setSearchQuery('');
                                            }}
                                        >
                                            <div className="flex justify-between items-center">
                                                <div className="flex flex-col">
                                                    <div className={`font-semibold ${selectedCustomerId === c.id.toString() ? 'text-emerald-800' : 'text-slate-800'}`}>
                                                        {c.name} {c.nickname && <span className="text-slate-500 font-normal">({c.nickname})</span>}
                                                    </div>
                                                    <div className="text-xs text-slate-400 mt-0.5">{c.customer_code}</div>
                                                </div>
                                                <div className={`text-sm font-mono font-medium ${c.outstanding > 0 ? 'text-red-500' : 'text-slate-500'}`}>
                                                    ₹{c.outstanding.toLocaleString('en-IN', {minimumFractionDigits: 2})}
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {selectedCustomerId && (
                <>
                    {/* Date Range Filters */}
                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                        <div className="flex items-center text-emerald-600 font-semibold text-sm mb-4 gap-2">
                            <Filter size={16} /> தேதி வரம்பு
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {(['THIS_MONTH', 'LAST_MONTH', 'LAST_3_MONTHS', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'] as DateRangeType[]).map(type => (
                                <button
                                    key={type}
                                    onClick={() => handleDateFilterChange(type)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all border-2 ${
                                        dateRangeType === type 
                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md' 
                                        : 'bg-white text-slate-800 border-slate-400 hover:bg-slate-50 hover:border-slate-500'
                                    }`}
                                >
                                    {formatFilterLabel(type)}
                                </button>
                            ))}
                        </div>
                        {dateRangeType === 'CUSTOM' && (
                            <div className="mt-4 flex items-center gap-3">
                                <input 
                                    type="date" 
                                    className="p-2 border border-slate-200 rounded-lg outline-none text-sm focus:border-emerald-500"
                                    value={strStartDate}
                                    onChange={(e) => setStartDate(new Date(e.target.value))}
                                />
                                <span className="text-slate-400">to</span>
                                <input 
                                    type="date" 
                                    className="p-2 border border-slate-200 rounded-lg outline-none text-sm focus:border-emerald-500"
                                    value={strEndDate}
                                    onChange={(e) => setEndDate(new Date(e.target.value))}
                                />
                            </div>
                        )}
                        <div className="mt-5 inline-block text-lg text-slate-900 font-extrabold border-2 border-emerald-500 bg-emerald-50 px-4 py-2 rounded-lg shadow-sm">
                            {dateRangeType !== 'ALL_TIME' 
                                ? `${format(startDate, 'dd/MM/yyyy')} — ${format(endDate, 'dd/MM/yyyy')}` 
                                : 'அனைத்து நேரமும்'}
                        </div>
                    </div>

                    <div ref={printRef} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-sm print:shadow-none print:border-none print:p-0 print:m-0">
                        {/* Header Section for Print/Export */}
                        <div className={`${isExporting ? 'block' : 'hidden print:block'} border-2 border-slate-800 text-black font-sans mb-6`}>
                            <div className="text-center border-b border-slate-800">
                                {tagline && <div className="text-xs font-bold text-slate-700 pt-2 text-center">{tagline}</div>}
                                <div className="flex justify-between items-center px-4 pb-2 pt-1">
                                    <div className="w-1/5 flex justify-start items-center">
                                        {businessDetails?.leftLogo && (
                                            <img src={businessDetails.leftLogo} alt="Logo Left" className="max-h-24 max-w-full object-contain" />
                                        )}
                                    </div>
                                    
                                    <div className="w-3/5 flex flex-col items-center justify-center px-2 min-w-0 overflow-hidden">
                                        <h1 className={`${bizNameSize} font-extrabold uppercase tracking-wide leading-tight text-center`} style={{ color: bizNameColor }}>
                                            {bizName}
                                        </h1>
                                        {description && <div className={`${bizDescSize} font-semibold mt-1 whitespace-pre-wrap w-full text-center leading-tight`} style={{ color: bizDescColor }}>{description}</div>}
                                    </div>

                                    <div className="w-1/5 flex justify-end items-center">
                                        {businessDetails?.rightLogo && (
                                            <img src={businessDetails.rightLogo} alt="Logo Right" className="max-h-24 max-w-full object-contain" />
                                        )}
                                    </div>
                                </div>
                                
                                {fullAddress && (
                                    <div className="px-4 pb-3 text-xs text-slate-600 font-medium whitespace-nowrap overflow-hidden text-ellipsis">
                                        {fullAddress}
                                    </div>
                                )}
                            </div>

                            {/* Contacts Row */}
                            <div className={`flex justify-between items-center p-2 border-b border-slate-800 ${contactSize} font-bold`}>
                                <div className="text-left w-1/3 overflow-hidden pr-2">
                                    {contact1 && <div className="truncate">{contact1}</div>}
                                    {phone1 && <div className="truncate">{phone1}</div>}
                                </div>
                                <div className="text-center w-1/3 font-extrabold uppercase tracking-widest text-slate-800">
                                    Shop Ledger
                                </div>
                                <div className="text-right w-1/3 overflow-hidden pl-2">
                                    {contact2 && <div className="truncate">{contact2}</div>}
                                    {phone2 && <div className="truncate">{phone2}</div>}
                                </div>
                            </div>
                        </div>

                        {/* Summary Cards - Hidden on Print */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
                        {/* Opening Balance */}
                        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
                            <div className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2">ஆரம்ப இருப்பு</div>
                            <div className={`text-xl font-bold ${openingBalance > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                                ₹{Math.abs(openingBalance).toLocaleString('en-IN', {minimumFractionDigits: 2})} {openingBalance > 0 ? 'Dr' : ''}
                            </div>
                        </div>
                        {/* Bills */}
                        <div className="bg-green-50 rounded-xl border border-green-100 p-5 shadow-sm flex flex-col justify-between">
                            <div className="text-xs text-green-600 font-bold uppercase tracking-wider mb-2">பற்று (GIVEN)</div>
                            <div className="text-xl font-bold text-green-700">
                                ₹{billsTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}
                            </div>
                            <div className="text-xs text-green-600/70 mt-1">{billsCount} பற்று</div>
                        </div>
                        {/* Collections */}
                        <div className="bg-blue-50 rounded-xl border border-blue-100 p-5 shadow-sm flex flex-col justify-between">
                            <div className="text-xs text-blue-600 font-bold uppercase tracking-wider mb-2">வரவு (RECEIVED)</div>
                            <div className="text-xl font-bold text-blue-700">
                                ₹{collectionsTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}
                            </div>
                            <div className="text-xs text-blue-600/70 mt-1">{collectionsCount} வரவு</div>
                        </div>
                        {/* Closing Balance */}
                        <div className="bg-red-50 rounded-xl border border-red-100 p-5 shadow-sm flex flex-col justify-between">
                            <div className="text-xs text-red-500 font-bold uppercase tracking-wider mb-2">முடிவு இருப்பு</div>
                            <div className={`text-xl font-bold text-red-600`}>
                                ₹{Math.abs(closingBalance).toLocaleString('en-IN', {minimumFractionDigits: 2})} {closingBalance > 0 ? 'Dr' : ''}
                            </div>
                        </div>
                    </div>

                    {/* Ledger Table */}
                    <div className="bg-white rounded-xl overflow-hidden print:rounded-none">
                        {/* UI Header - Hidden on Print */}
                        <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-white print:hidden">
                                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                                    {selectedCustomer.name} <span className="text-slate-400 font-normal text-sm">— {formatFilterLabel(dateRangeType)}</span>
                                </h3>
                                <div className="flex gap-3 print:hidden">
                                    <button onClick={handleExportPDF} className="bg-emerald-600 text-white text-sm font-bold px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm flex items-center">
                                        <FileText size={16} className="mr-2" /> PDF பதிவிறக்கவும்
                                    </button>
                                </div>
                            </div>

                        {/* Print Only Headers */}
                        <div className="hidden print:flex justify-between p-2 border-b border-slate-800 font-bold text-sm">
                            <div>கடை / Shop: {selectedCustomer.name}</div>
                            <div>காலம் / Period: {dateRangeType !== 'ALL_TIME' ? `${format(startDate, 'dd/MM/yyyy')} — ${format(endDate, 'dd/MM/yyyy')}` : 'அனைத்து நேரமும்'}</div>
                        </div>
                        <div className="hidden print:flex justify-between p-2 border-b border-slate-800 font-bold text-sm">
                            <div>ஆரம்ப இருப்பு</div>
                            <div className={`text-right ${openingBalance > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                                ₹{Math.abs(openingBalance).toLocaleString('en-IN', {minimumFractionDigits: 2})} {openingBalance > 0 ? '(பற்று)' : ''}
                            </div>
                        </div>

                        <div className={isExporting ? "overflow-visible w-max min-w-full" : "overflow-auto max-h-[75vh]"}>
                            <table className="w-full text-base relative">
                                <thead className="sticky top-0 z-10">
                                    <tr className="border-b-2 border-slate-300 text-slate-800 text-left bg-slate-100 shadow-sm print:border-slate-800 print:text-black print:shadow-none">
                                        <th className="py-4 px-5 font-extrabold print:py-2">தேதி (Date)</th>
                                        <th className="py-4 px-5 font-extrabold print:py-2">எண் (Ref)</th>
                                        <th className="py-4 px-5 font-extrabold print:py-2">விவரம் (Details)</th>
                                        <th className="py-4 px-5 font-extrabold text-green-700 text-right print:py-2 print:text-black">பற்று</th>
                                        <th className="py-4 px-5 font-extrabold text-blue-700 text-right print:py-2 print:text-black">வரவு</th>
                                        <th className="py-4 px-5 font-extrabold text-right print:py-2">இருப்பு (பாக்கி)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 bg-white">
                                    {/* Opening Balance Row */}
                                    {dateRangeType !== 'ALL_TIME' && (
                                        <tr className="bg-slate-50/50">
                                            <td className="py-4 px-5 text-blue-800 font-bold whitespace-nowrap">{format(startDate, 'dd/MM/yyyy')}</td>
                                            <td className="py-4 px-5 text-slate-300">—</td>
                                            <td className="py-4 px-5 text-blue-600 font-semibold">ஆரம்ப இருப்பு</td>
                                            <td className="py-4 px-5 text-slate-300 text-right">—</td>
                                            <td className="py-4 px-5 text-slate-300 text-right">—</td>
                                            <td className={`py-4 px-5 font-bold text-right whitespace-nowrap ${openingBalance > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                                                ₹{Math.abs(openingBalance).toLocaleString('en-IN', {minimumFractionDigits: 2})} {openingBalance > 0 ? 'Dr' : ''}
                                            </td>
                                        </tr>
                                    )}
                                    
                                    {/* Transactions */}
                                    {loadingLedger ? (
                                        <tr><td colSpan={6} className="py-12 text-center text-slate-400">கணக்குத் தரவை ஏற்றுகிறது...</td></tr>
                                    ) : filteredLedger.length === 0 ? (
                                        <tr><td colSpan={6} className="py-12 text-center text-slate-400 font-medium">இந்த காலகட்டத்தில் பரிவர்த்தனைகள் இல்லை</td></tr>
                                    ) : (
                                        filteredLedger.map(txn => {
                                            const tDate = parseISO(txn.transaction_date);
                                            return (
                                                <tr key={txn.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                                                    <td className="py-4 px-5 text-slate-900 font-bold whitespace-nowrap">{format(tDate, 'dd/MM/yyyy')}</td>
                                                    <td className="py-4 px-5 text-slate-800 font-mono font-bold text-sm">{txn.receipt_number || '—'}</td>
                                                    <td className="py-4 px-5 text-slate-700 font-medium">{txn.notes || (txn.transaction_type === 'GIVEN' ? 'கொடுத்த பணம்' : 'பெற்ற பணம்')}</td>
                                                    <td className="py-4 px-5 text-green-600 font-semibold text-right whitespace-nowrap">
                                                        {txn.transaction_type === 'GIVEN' ? `₹${txn.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}` : '—'}
                                                    </td>
                                                    <td className="py-4 px-5 text-blue-600 font-semibold text-right whitespace-nowrap">
                                                        {txn.transaction_type === 'RECEIVED' ? `₹${txn.amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}` : '—'}
                                                    </td>
                                                    <td className={`py-4 px-5 font-bold text-right whitespace-nowrap ${txn.customer_running_balance > 0 ? 'text-red-600' : 'text-slate-800'}`}>
                                                        ₹{Math.abs(txn.customer_running_balance).toLocaleString('en-IN', {minimumFractionDigits: 2})} {txn.customer_running_balance > 0 ? 'Dr' : ''}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    </div>
                </>
            )}
        </div>
    );
}
