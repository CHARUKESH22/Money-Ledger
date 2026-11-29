'use client';

import React, { useEffect, useState } from 'react';
import { TamilInput } from '@/components/TamilInput';
import { TamilTextarea } from '@/components/TamilTextarea';
import { fetchCustomers, createCustomer } from '@/lib/api';
import { Search, Plus, Phone, FileText, Download, Image as ImageIcon } from 'lucide-react';
import { transliterateEnglishToTamil } from '@/components/tamilPhonetics';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import { format } from 'date-fns';

export default function CustomersPage() {
    const [customers, setCustomers] = useState<any[]>([]);
    const [search, setSearch] = useState('');
    const [businessDetails, setBusinessDetails] = useState<any>(null);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [showToast, setShowToast] = useState(false);
    const [formData, setFormData] = useState({ name: '', nickname: '', phone: '', email: '', address: '' });
    const [showEmail, setShowEmail] = useState(false);
    const [showAddress, setShowAddress] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const router = useRouter();
    const tableRef = React.useRef<HTMLDivElement>(null);

    const nameRef = React.useRef<HTMLInputElement>(null);
    const nicknameRef = React.useRef<HTMLInputElement>(null);
    const phoneRef = React.useRef<HTMLInputElement>(null);
    const emailRef = React.useRef<HTMLInputElement>(null);
    const addressRef = React.useRef<HTMLTextAreaElement>(null);
    const submitBtnRef = React.useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isAddModalOpen) {
            setTimeout(() => nameRef.current?.focus(), 100);
        }
    }, [isAddModalOpen]);

    const handleKeyDown = (e: React.KeyboardEvent, nextRef: React.RefObject<any>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            nextRef.current?.focus();
        }
    };

    useEffect(() => {
        loadData();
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

    const handleAddCustomer = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            await createCustomer(formData);
            setIsAddModalOpen(false);
            setFormData({ name: '', nickname: '', phone: '', email: '', address: '' });
            setShowEmail(false);
            setShowAddress(false);
            loadData();
        } catch (err: any) {
            setError(err.message || 'Failed to add customer');
        }
    };

    const filteredCustomers = customers.filter(c => {
        const q = search.toLowerCase();
        const phoneticQ = transliterateEnglishToTamil(search).toLowerCase();
        return c.name.toLowerCase().includes(q) || 
               c.name.toLowerCase().includes(phoneticQ) ||
               (c.nickname && c.nickname.toLowerCase().includes(q)) ||
               (c.nickname && c.nickname.toLowerCase().includes(phoneticQ)) ||
               c.customer_code.toLowerCase().includes(q) ||
               c.phone.includes(search);
    }).sort((a, b) => (b.outstanding || 0) - (a.outstanding || 0));

    const handleExportPDF = async () => {
        if (!tableRef.current) return;
        setIsExporting(true);
        await new Promise(resolve => setTimeout(resolve, 100)); // wait for DOM to update
        try {
            const imgData = await toPng(tableRef.current, { pixelRatio: 2, backgroundColor: '#ffffff' });
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const canvasWidth = tableRef.current.offsetWidth;
            const canvasHeight = tableRef.current.offsetHeight;
            const pdfHeight = (canvasHeight * pdfWidth) / canvasWidth;
            pdf.addImage(imgData, 'PNG', 0, 10, pdfWidth, pdfHeight);
            
            const filename = `Customers_List_${format(new Date(), 'ddMMMyyyy')}.pdf`;
            
            if (businessDetails?.customersPath && businessDetails.customersPath.trim() !== '') {
                const pdfDataUri = pdf.output('datauristring');
                const res = await fetch('/api/export-file', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'customers',
                        directory: businessDetails.customersPath.trim(),
                        filename: filename,
                        base64Data: pdfDataUri
                    })
                });
                if (!res.ok) throw new Error('Failed to save to directory');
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

    const handleExportImage = async () => {
        if (!tableRef.current) return;
        setIsExporting(true);
        await new Promise(resolve => setTimeout(resolve, 100)); // wait for DOM to update
        try {
            const url = await toPng(tableRef.current, { pixelRatio: 2, backgroundColor: '#ffffff' });
            const filename = `Customers_List_${format(new Date(), 'ddMMMyyyy')}.png`;
            
            if (businessDetails?.customersPath && businessDetails.customersPath.trim() !== '') {
                const res = await fetch('/api/export-file', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'customers',
                        directory: businessDetails.customersPath.trim(),
                        filename: filename,
                        base64Data: url
                    })
                });
                if (!res.ok) throw new Error('Failed to save to directory');
            } else {
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                a.click();
            }

            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);

        } catch (err: any) {
            console.error('Error generating image:', err);
            alert('Failed to save image. Check directory path.');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="space-y-6 relative">
            {/* Toast Notification */}
            {showToast && (
                <div className="fixed top-4 right-4 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-lg font-medium animate-in fade-in slide-in-from-top-4 z-[110] flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                    வெற்றிகரமாக பதிவிறக்கப்பட்டது!
                </div>
            )}

            <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-slate-800">வாடிக்கையாளர்கள்</h1>
                    <span className="bg-emerald-100 text-emerald-800 text-sm font-semibold px-2.5 py-0.5 rounded-full">
                        {filteredCustomers.length}
                    </span>
                </div>
                <div className="flex space-x-3">
                    <button 
                        onClick={handleExportPDF}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium flex items-center space-x-2 transition-colors border border-slate-200 shadow-sm"
                        title="PDF ஆக பதிவிறக்கு"
                    >
                        <FileText size={18} />
                        <span className="hidden sm:inline">PDF</span>
                    </button>
                    <button 
                        onClick={handleExportImage}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium flex items-center space-x-2 transition-colors border border-slate-200 shadow-sm"
                        title="படமாக பதிவிறக்கு"
                    >
                        <ImageIcon size={18} />
                        <span className="hidden sm:inline">Image</span>
                    </button>
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium flex items-center space-x-2 transition-colors shadow-sm"
                    >
                        <Plus size={18} />
                        <span>புதிய வாடிக்கையாளர்</span>
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <div className="relative w-full max-w-md">
                        <TamilInput type="text" 
                            placeholder="பெயர், எண் அல்லது தொலைபேசி மூலம் தேடவும்..." 
                            className="w-full pl-10 pr-4 py-2 rounded-lg border-2 border-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 outline-none font-medium"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <Search className="absolute left-3 top-2.5 text-slate-500" size={18} />
                    </div>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-slate-500">வாடிக்கையாளர்களை ஏற்றுகிறது...</div>
                ) : (
                    <div className={isExporting ? "overflow-visible w-max min-w-full" : "overflow-x-auto"} ref={tableRef}>
                        <table className="w-full text-left border-collapse bg-white">
                            <thead>
                                <tr className="bg-slate-50 text-slate-500 text-sm uppercase tracking-wider">
                                    <th className="p-4 font-bold">எண் / பெயர்</th>
                                    <th className="p-4 font-bold text-right">நிலுவை</th>
                                    <th className="p-4 font-bold text-center">நிலை</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {filteredCustomers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-8 text-center text-slate-500">வாடிக்கையாளர்கள் காணப்படவில்லை.</td>
                                    </tr>
                                ) : (
                                    filteredCustomers.map(customer => (
                                        <tr 
                                            key={customer.id} 
                                            className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                                            onClick={() => router.push(`/customers/${customer.id}`)}
                                        >
                                            <td className="p-4">
                                                <div className="font-semibold text-slate-800">
                                                    {customer.name} {customer.nickname && <span className="text-slate-500 font-normal">({customer.nickname})</span>}
                                                </div>
                                                <div className="text-xs text-slate-500">{customer.customer_code}</div>
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className={`font-semibold ${customer.outstanding > 0 ? 'text-orange-600' : 'text-slate-600'}`}>
                                                    ₹{customer.outstanding.toLocaleString()}
                                                </div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                    customer.status === 'ACTIVE' 
                                                    ? 'bg-amber-100 text-amber-800' 
                                                    : 'bg-slate-100 text-slate-800'
                                                }`}>
                                                    {customer.status === 'ACTIVE' ? 'செயலில்' : 'செயலற்ற'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Customer Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="p-6 border-b border-slate-100">
                            <h3 className="text-xl font-bold text-slate-800">புதிய வாடிக்கையாளரைச் சேர்</h3>
                            <p className="text-sm text-slate-500 mt-1">புதிய வாடிக்கையாளரின் விவரங்களை கீழே உள்ளிடவும்.</p>
                        </div>
                        
                        <form onSubmit={handleAddCustomer} className="p-6 space-y-4">
                            {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
                            
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">முழு பெயர் *</label>
                                <TamilInput type="text" 
                                    ref={nameRef}
                                    onKeyDown={(e) => handleKeyDown(e, nicknameRef)}
                                    required 
                                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">புனைப்பெயர் (ஆங்கிலம்) - விருப்பப்பட்டால்</label>
                                <input type="text" 
                                    ref={nicknameRef}
                                    onKeyDown={(e) => handleKeyDown(e, phoneRef)}
                                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                    value={formData.nickname}
                                    placeholder="e.g. Ramesh"
                                    onChange={(e) => setFormData({...formData, nickname: e.target.value})}
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">தொலைபேசி எண்</label>
                                <input 
                                    type="tel" 
                                    ref={phoneRef}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            if (showEmail && emailRef.current) emailRef.current.focus();
                                            else if (showAddress && addressRef.current) addressRef.current.focus();
                                            else if (submitBtnRef.current) submitBtnRef.current.focus();
                                        }
                                    }}
                                    className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                />
                            </div>
                            
                            {showEmail && (
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">மின்னஞ்சல்</label>
                                    <input 
                                        type="email" 
                                        ref={emailRef}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                if (showAddress && addressRef.current) addressRef.current.focus();
                                                else if (submitBtnRef.current) submitBtnRef.current.focus();
                                            }
                                        }}
                                        className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                                        value={formData.email}
                                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    />
                                </div>
                            )}

                            {showAddress && (
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">முகவரி</label>
                                    <TamilTextarea className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none h-20"
                                        ref={addressRef}
                                        onKeyDown={(e) => handleKeyDown(e, submitBtnRef)}
                                        value={formData.address}
                                        onChange={(e) => setFormData({...formData, address: e.target.value})}
                                    />
                                </div>
                            )}

                            <div className="flex space-x-4 pt-1">
                                {!showEmail && (
                                    <button 
                                        type="button" 
                                        onClick={() => setShowEmail(true)} 
                                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                                    >
                                        + மின்னஞ்சல்
                                    </button>
                                )}
                                {!showAddress && (
                                    <button 
                                        type="button" 
                                        onClick={() => setShowAddress(true)} 
                                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                                    >
                                        + முகவரி
                                    </button>
                                )}
                            </div>
                            
                            <div className="pt-4 flex space-x-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                                >
                                    ரத்து செய்
                                </button>
                                <button 
                                    type="submit" 
                                    ref={submitBtnRef}
                                    className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors"
                                >
                                    வாடிக்கையாளரைச் சேமி
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
