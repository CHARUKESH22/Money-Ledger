'use client';

import React, { useState, useEffect, useRef } from 'react';
import { TamilInput } from '@/components/TamilInput';
import { TamilTextarea } from '@/components/TamilTextarea';
import { Save, Check, FileText, Upload, Trash2, Download, Database, AlertTriangle, Building2, Palette } from 'lucide-react';
import Receipt from '@/components/Receipt';

export default function SettingsPage() {
    const [saved, setSaved] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<'business' | 'design' | 'data'>('business');
    const [isRestoring, setIsRestoring] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [restoreStats, setRestoreStats] = useState<any>(null);
    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [showEmail, setShowEmail] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const [businessDetails, setBusinessDetails] = useState({
        businessName: '',
        tagline: '',
        businessDescription: '',
        ownerName: '',
        address: '',
        city: '',
        district: '',
        state: '',
        pincode: '',
        phone: '',
        email: '',
        gstNumber: '',
        contactPerson1: '',
        phone1: '',
        contactPerson2: '',
        phone2: '',
        billTitle: '',
        startingBillNumber: '',
        footerText: '',
        leftLogo: '',
        rightLogo: '',
        bizNameColor: '#065f46', // default emerald-800
        bizNameSize: 'text-2xl',
        bizDescColor: '#334155', // default slate-700
        bizDescSize: 'text-sm',
        contactSize: 'text-sm',
        billsPath: '',
        ledgerPath: '',
        customersPath: '',
        backupPath: '',
        shopImage: ''
    });

    useEffect(() => {
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                setBusinessDetails({
                    businessName: data.businessName || '',
                    tagline: data.tagline || '',
                    businessDescription: data.businessDescription || '',
                    ownerName: data.ownerName || '',
                    address: data.address || '',
                    city: data.city || '',
                    district: data.district || '',
                    state: data.state || '',
                    pincode: data.pincode || '',
                    phone: data.phone || '',
                    email: data.email || '',
                    gstNumber: data.gstNumber || '',
                    contactPerson1: data.contactPerson1 || '',
                    phone1: data.phone1 || '',
                    contactPerson2: data.contactPerson2 || '',
                    phone2: data.phone2 || '',
                    billTitle: data.billTitle || '',
                    startingBillNumber: data.startingBillNumber || '',
                    footerText: data.footerText || '',
                    leftLogo: data.leftLogo || '',
                    rightLogo: data.rightLogo || '',
                    bizNameColor: data.bizNameColor || '#065f46',
                    bizNameSize: data.bizNameSize || 'text-2xl',
                    bizDescColor: data.bizDescColor || '#334155',
                    bizDescSize: data.bizDescSize || 'text-sm',
                    contactSize: data.contactSize || 'text-sm',
                    billsPath: data.billsPath || '',
                    ledgerPath: data.ledgerPath || '',
                    customersPath: data.customersPath || '',
                    backupPath: data.backupPath || '',
                    shopImage: data.shopImage || ''
                });
                setShowEmail(!!data.email);
                setIsLoading(false);
            })
            .catch(err => {
                console.error(err);
                setIsLoading(false);
            });
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setBusinessDetails(prev => ({ ...prev, [name]: value }));
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setBusinessDetails(prev => ({ ...prev, [fieldName]: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const removeImage = (fieldName: string) => {
        setBusinessDetails(prev => ({ ...prev, [fieldName]: '' }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const res = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(businessDetails)
            });
            if (res.ok) {
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
            }
        } catch (error) {
            console.error('Error saving settings', error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsAnalyzing(true);
        const formData = new FormData();
        formData.append('database', file);

        try {
            const res = await fetch('/api/database/analyze-backup', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            
            if (res.ok) {
                setRestoreStats(data);
                setPendingFile(file);
            } else {
                alert(`Error analyzing database: ${data.error}`);
            }
        } catch (error) {
            console.error('Analysis failed:', error);
            alert('A critical error occurred while analyzing the database backup.');
        } finally {
            setIsAnalyzing(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleConfirmRestore = async () => {
        if (!pendingFile) return;
        
        setIsRestoring(true);
        const formData = new FormData();
        formData.append('database', pendingFile);

        try {
            const res = await fetch('/api/database/restore', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            
            if (res.ok) {
                alert('Database restored successfully! The application will now reload to apply changes.');
                window.location.reload();
            } else {
                alert(`Error restoring database: ${data.error}`);
            }
        } catch (error) {
            console.error('Restore failed:', error);
            alert('A critical error occurred while restoring the database.');
        } finally {
            setIsRestoring(false);
            setRestoreStats(null);
            setPendingFile(null);
        }
    };

    const handleBackupDownload = async (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (businessDetails.backupPath && businessDetails.backupPath.trim() !== '') {
            e.preventDefault();
            const date = new Date().toISOString().split('T')[0];
            const filename = `money-ledger-backup-${date}.sqlite`;
            
            try {
                const res = await fetch('/api/export-file', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'backup',
                        directory: businessDetails.backupPath.trim(),
                        filename: filename
                    })
                });
                
                if (res.ok) {
                    setToastMessage('காப்புப்பிரதி வெற்றிகரமாக சேமிக்கப்பட்டது! (Backup Completed Successfully)');
                    setTimeout(() => setToastMessage(''), 3000);
                } else {
                    const errorData = await res.json();
                    alert(`Failed to save backup: ${errorData.error}`);
                }
            } catch (error) {
                console.error(error);
                alert('Error saving backup. Check directory permissions.');
            }
        } else {
            // For native browser downloads, we just show a message that it has started
            setToastMessage('காப்புப்பிரதி பதிவிறக்கம் தொடங்கப்பட்டது! (Backup Download Started)');
            setTimeout(() => setToastMessage(''), 3000);
        }
    };

    const dummyTransaction = {
        id: 999,
        transaction_code: 'REC-2026-1001',
        receipt_number: businessDetails.startingBillNumber || '1001',
        transaction_date: new Date().toLocaleDateString('en-GB'),
        transaction_type: 'GIVEN',
        amount: 1000,
        previous_balance: 3000,
        remaining_balance: 4000,
        description: 'Additional money given'
    };
    const dummyCustomer = {
        id: 1,
        name: 'Ravi Kumar',
        customer_code: 'CUS-0012',
        phone: '9876543210'
    };
    const dummyLedger = [
        { id: 998, transaction_date: '20/08/2026', transaction_type: 'GIVEN', amount: 3000, customer_running_balance: 3000 },
        { ...dummyTransaction, customer_running_balance: 4000 }
    ];

    return (
        <>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-7xl mx-auto relative">

            
            <div className="flex flex-col w-full pb-6">
                <div className="shrink-0">
                    <h1 className="text-2xl font-bold text-slate-800">அமைப்புகள்</h1>
                    <p className="text-slate-500 mb-6">உங்கள் பில் வடிவமைப்பு மற்றும் உள்ளமைவை நிர்வகிக்கவும்.</p>
                </div>
                
                {isLoading ? (
                    <div className="text-slate-500 bg-white rounded-xl p-6 shadow-sm border border-slate-100 shrink-0">அமைப்புகளை ஏற்றுகிறது...</div>
                ) : (
                    <form onSubmit={handleSave} className="flex-1 flex flex-col relative w-full">
                        <div className="flex space-x-1 bg-slate-200/50 p-1 rounded-lg mb-6 shrink-0">
                            <button type="button" onClick={() => setActiveTab('business')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-md transition-all ${activeTab === 'business' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                                <Building2 size={16} /> வணிக விவரங்கள்
                            </button>
                            <button type="button" onClick={() => setActiveTab('data')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-md transition-all ${activeTab === 'data' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                                <Database size={16} /> தரவு மற்றும் காப்பு
                            </button>
                        </div>
                        
                        <div className="space-y-6 flex-1 w-full">
                            {/* TAB 1: Business Details */}
                            <div className={activeTab === 'business' ? 'space-y-6' : 'hidden'}>
                                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4">
                                            <h2 className="text-base font-bold text-slate-800 border-b pb-2">வணிக விவரங்கள் (தலைப்பு)</h2>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-1">வணிகத்தின் பெயர்</label>
                                                <div className="flex space-x-2">
                                                    <TamilInput type="text" name="businessName" value={businessDetails.businessName} onChange={handleChange} className="flex-1 p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                    <input type="color" name="bizNameColor" value={businessDetails.bizNameColor} onChange={handleChange} className="p-1 h-10 w-10 border border-slate-200 rounded-lg cursor-pointer" title="Business Name Color" />
                                                    <select name="bizNameSize" value={businessDetails.bizNameSize} onChange={handleChange} className="p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none cursor-pointer">
                                                        <option value="text-xl">Small</option>
                                                        <option value="text-2xl">Normal</option>
                                                        <option value="text-3xl">Large</option>
                                                        <option value="text-4xl">X-Large</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-1">விளம்பர வாசகம்</label>
                                                <TamilInput type="text" name="tagline" value={businessDetails.tagline} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-1">வணிகத்தின் விளக்கம்</label>
                                                <TamilTextarea name="businessDescription" value={businessDetails.businessDescription} onChange={handleChange} rows={2} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none resize-y" placeholder="Enter description (press Enter for new line)" />
                                            </div>
                                            
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-1">முகவரி</label>
                                                    <TamilInput type="text" name="address" value={businessDetails.address} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {showEmail && (
                                                        <div>
                                                            <label className="block text-sm font-bold text-slate-700 mb-1">மின்னஞ்சல்</label>
                                                            <TamilInput type="text" name="email" value={businessDetails.email} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex space-x-4 pt-2">
                                                    {!showEmail && (
                                                        <button type="button" onClick={() => setShowEmail(true)} className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                                                            + மின்னஞ்சல் (Email)
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4">
                                            <div className="flex justify-between items-center border-b pb-2">
                                                <h2 className="text-base font-bold text-slate-800">தொடர்பு நபர்கள்</h2>
                                                <div className="flex items-center space-x-2">
                                                    <label className="text-xs font-bold text-slate-700">அளவு:</label>
                                                    <select name="contactSize" value={businessDetails.contactSize} onChange={handleChange} className="p-1 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none cursor-pointer">
                                                        <option value="text-xs">X-Small</option>
                                                        <option value="text-sm">Small</option>
                                                        <option value="text-base">Normal</option>
                                                        <option value="text-lg">Large</option>
                                                        <option value="text-xl">X-Large</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-1">தொடர்பு நபர் 1</label>
                                                    <TamilInput type="text" name="contactPerson1" value={businessDetails.contactPerson1} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-1">தொலைபேசி 1</label>
                                                    <TamilInput type="text" name="phone1" value={businessDetails.phone1} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-1">தொடர்பு நபர் 2</label>
                                                    <TamilInput type="text" name="contactPerson2" value={businessDetails.contactPerson2} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-1">தொலைபேசி 2</label>
                                                    <TamilInput type="text" name="phone2" value={businessDetails.phone2} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4">
                                            <h2 className="text-base font-bold text-slate-800 border-b pb-2">கூடுதல் விவரங்கள்</h2>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-1">அடிக்குறிப்பு உரை</label>
                                                <TamilInput type="text" name="footerText" value={businessDetails.footerText} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none" placeholder="e.g. Thank you for your business!" />
                                            </div>
                                        </div>

                                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4">
                                            <h2 className="text-base font-bold text-slate-800 border-b pb-2">படங்கள் / லோகோக்கள்</h2>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="md:col-span-2">
                                                    <label className="block text-sm font-bold text-slate-700 mb-2">கடை படம் (Shop Image)</label>
                                                    {businessDetails.shopImage ? (
                                                        <div className="relative border rounded-lg p-2 flex justify-center bg-slate-50">
                                                            <img src={businessDetails.shopImage} alt="Shop Image" className="max-h-40 object-contain" />
                                                            <button type="button" onClick={() => removeImage('shopImage')} className="absolute top-2 right-2 p-1.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 shadow-sm">
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <label className="border-2 border-dashed border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors text-slate-500">
                                                            <Upload size={24} className="mb-2" />
                                                            <span className="text-sm font-bold">கடை படத்தை பதிவேற்று (Upload Shop Image)</span>
                                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'shopImage')} className="hidden" />
                                                        </label>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-2">இடது லோகோ</label>
                                                    {businessDetails.leftLogo ? (
                                                        <div className="relative border rounded-lg p-2 flex justify-center bg-slate-50">
                                                            <img src={businessDetails.leftLogo} alt="Left Logo" className="max-h-20 object-contain" />
                                                            <button type="button" onClick={() => removeImage('leftLogo')} className="absolute top-1 right-1 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200">
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <label className="border-2 border-dashed border-slate-200 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors text-slate-500">
                                                            <Upload size={20} className="mb-2" />
                                                            <span className="text-xs font-bold">இடது லோகோவை பதிவேற்று</span>
                                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'leftLogo')} className="hidden" />
                                                        </label>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 mb-2">வலது படம்</label>
                                                    {businessDetails.rightLogo ? (
                                                        <div className="relative border rounded-lg p-2 flex justify-center bg-slate-50">
                                                            <img src={businessDetails.rightLogo} alt="Right Logo" className="max-h-20 object-contain" />
                                                            <button type="button" onClick={() => removeImage('rightLogo')} className="absolute top-1 right-1 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200">
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <label className="border-2 border-dashed border-slate-200 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors text-slate-500">
                                                            <Upload size={20} className="mb-2" />
                                                            <span className="text-xs font-bold">வலது படத்தை பதிவேற்று</span>
                                                            <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'rightLogo')} className="hidden" />
                                                        </label>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                            </div>

                            {/* TAB 3: Data & Backup */}
                            <div className={activeTab === 'data' ? 'space-y-6' : 'hidden'}>
                                {/* Database Management Section (Moved inside form visually, but buttons don't submit) */}
                                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4 mb-6">
                                    <div className="flex items-center text-red-600 mb-2">
                                        <Database size={20} className="mr-2" />
                                        <h2 className="text-base font-bold">தரவுத்தள மேலாண்மை</h2>
                                    </div>
                                    <p className="text-sm text-slate-600">
                                        உங்கள் தரவை தொடர்ந்து காப்புப் பிரதி எடுக்கவும். தரவுத்தளத்தை மீட்டெடுப்பது உங்கள் தற்போதைய தரவை முழுமையாக மேலெழுதும்.
                                    </p>
                                    <div className="flex flex-wrap gap-4 pt-2">
                                        <a 
                                            href="/api/database/backup" 
                                            onClick={handleBackupDownload}
                                            download 
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center transition-colors shadow-sm text-sm"
                                        >
                                            <Download size={16} className="mr-2" />
                                            காப்புப்பிரதியை பதிவிறக்கு
                                        </a>
                                        
                                        <button 
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()} 
                                            disabled={isRestoring}
                                            className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-4 py-2 rounded-lg font-medium flex items-center transition-colors shadow-sm text-sm disabled:opacity-50"
                                        >
                                            <AlertTriangle size={16} className="mr-2" />
                                            {isAnalyzing ? 'ஆய்வு செய்கிறது...' : 'காப்புப்பிரதியை மீட்டெடு'}
                                        </button>
                                        <input 
                                            type="file" 
                                            accept=".sqlite,.db" 
                                            ref={fileInputRef} 
                                            onChange={handleFileSelect} 
                                            className="hidden" 
                                        />
                                    </div>
                                </div>

                                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 space-y-4">
                                    <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-2">ஏற்றுமதி கோப்புறைகள் (விரும்பினால்)</h2>
                                    <p className="text-sm text-slate-500">உலாவியின் தூண்டுதல் இல்லாமல் தானாகவே அமைதியாக சேமிக்க உள்ளூர் பாதைகளை அமைக்கவும். நிலையான உலாவி பதிவிறக்கங்களைப் பயன்படுத்த காலியாக விடவும்.</p>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-1">பில்கள் கோப்புறை பாதை</label>
                                            <TamilInput type="text" name="billsPath" value={businessDetails.billsPath || ''} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none font-mono text-sm" placeholder="e.g. D:\Money Ledger\Bills" disableTransliteration={true} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-1">கணக்கு கோப்புறை பாதை</label>
                                            <TamilInput type="text" name="ledgerPath" value={businessDetails.ledgerPath || ''} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none font-mono text-sm" placeholder="e.g. D:\Money Ledger\Ledgers" disableTransliteration={true} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-1">வாடிக்கையாளர்கள் கோப்புறை பாதை</label>
                                            <TamilInput type="text" name="customersPath" value={businessDetails.customersPath || ''} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none font-mono text-sm" placeholder="e.g. D:\Money Ledger\Customers" disableTransliteration={true} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-1">காப்புப்பிரதி கோப்புறை பாதை</label>
                                            <TamilInput type="text" name="backupPath" value={businessDetails.backupPath || ''} onChange={handleChange} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-emerald-500 outline-none font-mono text-sm" placeholder="e.g. D:\Money Ledger\Backups" disableTransliteration={true} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                                {/* Global Save Button */}
                                <div className="pt-4 flex justify-end sticky bottom-0 bg-slate-50/95 backdrop-blur pb-4 mt-6 border-t border-slate-200 z-10 w-full shrink-0">
                                    <button type="submit" disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-bold flex items-center space-x-2 transition-colors shadow-sm">
                                        {saved ? <Check size={20} /> : <Save size={20} />}
                                        <span>{isSaving ? 'சேமிக்கிறது...' : saved ? 'வெற்றிகரமாக சேமிக்கப்பட்டது' : 'அமைப்புகளை சேமி'}</span>
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    {/* Right: Live Preview */}
                    <div className="bg-slate-100 rounded-xl p-4 xl:p-6 border border-slate-200 flex flex-col hidden xl:flex h-max w-full">
                        <h2 className="text-lg font-bold text-slate-700 mb-4 flex items-center shrink-0">
                            <FileText size={18} className="mr-2" /> நேரடி பில் முன்னோட்டம்
                        </h2>
                        <div className="flex flex-center justify-center w-full pb-4">
                            <div className="bg-white shadow-sm h-max w-[14.8cm] transform scale-[0.85] 2xl:scale-95 origin-top mx-auto">
                                <Receipt 
                                    transaction={dummyTransaction} 
                                    customer={dummyCustomer} 
                                    businessDetails={businessDetails} 
                                    ledgerHistory={dummyLedger}
                                    previewMode={true}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* Restore Confirmation Modal */}
                {restoreStats && pendingFile && (
                    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-[120] p-4 backdrop-blur-sm">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                            <div className="p-6">
                                <div className="flex items-center space-x-4 mb-6">
                                    <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 shrink-0">
                                        <AlertTriangle size={24} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-slate-800">Restore Database?</h2>
                                        <p className="text-sm text-slate-500">{restoreStats.fileName} • {restoreStats.fileSize}</p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 rounded-xl p-5 mb-6 border border-slate-100">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-slate-400 font-bold uppercase tracking-wider text-xs border-b border-slate-200">
                                                <th className="text-left pb-3">Data</th>
                                                <th className="text-right pb-3">Current</th>
                                                <th className="text-right pb-3">After Restore</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {[
                                                { label: 'Customers', current: restoreStats.current.customers, restore: restoreStats.restore.customers },
                                                { label: 'Loans Given', current: restoreStats.current.given, restore: restoreStats.restore.given },
                                                { label: 'Payments', current: restoreStats.current.received, restore: restoreStats.restore.received }
                                            ].map((row, i) => {
                                                const diff = row.restore - row.current;
                                                const isPositive = diff > 0;
                                                const isNegative = diff < 0;
                                                return (
                                                    <tr key={i}>
                                                        <td className="py-3 text-slate-600 font-medium">{row.label}</td>
                                                        <td className="py-3 text-right text-slate-800 font-bold">{row.current}</td>
                                                        <td className="py-3 text-right flex items-center justify-end space-x-2">
                                                            <span className="text-slate-300">→</span>
                                                            <span className={`font-bold ${isPositive ? 'text-emerald-600' : isNegative ? 'text-red-500' : 'text-slate-800'}`}>
                                                                {row.restore}
                                                            </span>
                                                            {diff !== 0 ? (
                                                                <span className={`text-xs font-bold w-10 text-right ${isPositive ? 'text-emerald-500' : 'text-red-400'}`}>
                                                                    ({isPositive ? '+' : ''}{diff})
                                                                </span>
                                                            ) : (
                                                                <span className="text-xs font-bold w-10 text-right text-slate-300">(--)</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                    {(restoreStats.restore.earliestDate || restoreStats.restore.latestDate) && (
                                        <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-400 font-medium">
                                            Transactions from <span className="text-slate-500">{restoreStats.restore.earliestDate || 'N/A'}</span> to <span className="text-slate-500">{restoreStats.restore.latestDate || 'N/A'}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-start space-x-3 mb-6">
                                    <AlertTriangle size={18} className="text-orange-600 mt-0.5 shrink-0" />
                                    <p className="text-sm text-orange-800">
                                        All current data will be <strong className="font-bold">permanently replaced</strong>. 
                                        A backup of the current state is saved automatically so you can undo this.
                                    </p>
                                </div>

                                <div className="flex items-center space-x-3">
                                    <button 
                                        onClick={() => { setRestoreStats(null); setPendingFile(null); }}
                                        disabled={isRestoring}
                                        className="flex-1 py-3 px-4 border border-slate-200 rounded-lg text-slate-600 font-bold hover:bg-slate-50 transition-colors disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleConfirmRestore}
                                        disabled={isRestoring}
                                        className="flex-[1.5] py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold flex items-center justify-center space-x-2 transition-colors disabled:opacity-50 shadow-sm"
                                    >
                                        <Upload size={18} />
                                        <span>{isRestoring ? 'Restoring...' : 'Replace & Restore'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

            {toastMessage && (
                <div className="fixed bottom-6 right-6 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-xl font-medium animate-in fade-in slide-in-from-bottom-5 z-50 flex items-center space-x-2">
                    <Check size={20} className="mr-2" />
                    <span>{toastMessage}</span>
                </div>
            )}
        </>
    );
}
