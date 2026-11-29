'use client';

import React, { useEffect, useState, useRef } from 'react';
import { X, Printer, Download, Image as ImageIcon } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { toPng, toBlob } from 'html-to-image';

interface ReceiptProps {
  transaction: any;
  customer: any;
  businessDetails: any;
  ledgerHistory?: any[];
  onClose?: () => void;
  previewMode?: boolean;
}

// Helper to convert numbers to words (simplified for rupees)
function numberToWords(num: number): string {
  const a = ['','One ','Two ','Three ','Four ', 'Five ','Six ','Seven ','Eight ','Nine ','Ten ','Eleven ','Twelve ','Thirteen ','Fourteen ','Fifteen ','Sixteen ','Seventeen ','Eighteen ','Nineteen '];
  const b = ['', '', 'Twenty','Thirty','Forty','Fifty', 'Sixty','Seventy','Eighty','Ninety'];

  let numStr = num.toString();
  if (numStr.length > 9) return 'overflow';
  let n: any = ('000000000' + numStr).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return ''; 
  let str = '';
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'Rupees Only' : 'Rupees Only';
  return str || 'Zero Rupees';
}

export default function Receipt({ transaction, customer, businessDetails, ledgerHistory, onClose, previewMode = false }: ReceiptProps) {
  const [ledger, setLedger] = useState<any[]>(ledgerHistory || []);
  const [loadingLedger, setLoadingLedger] = useState(!ledgerHistory && !previewMode);
  const [isExporting, setIsExporting] = useState(false);
  const [showToast, setShowToast] = useState(false);
  
  const componentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ledgerHistory && !previewMode && customer?.id) {
      fetch(`/api/customers/${customer.id}/ledger`)
        .then(res => res.json())
        .then(data => {
          setLedger(Array.isArray(data) ? data : []);
          setLoadingLedger(false);
        })
        .catch(err => {
          console.error(err);
          setLoadingLedger(false);
        });
    }
  }, [customer?.id, ledgerHistory, previewMode]);

  useEffect(() => {
    let lastEnterTime = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input (in case we add inputs later)
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Escape') {
        e.preventDefault();
        if (onClose) onClose();
      }
      if (e.key === 'Enter') {
        const now = Date.now();
        if (now - lastEnterTime < 400) { // 400ms window for double press
          e.preventDefault();
          if (onClose) onClose();
        }
        lastEnterTime = now;
      }
    };
    
    if (!previewMode) {
      window.addEventListener('keydown', handleKeyDown);
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, previewMode]);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Receipt_${transaction?.receipt_number || transaction?.transaction_code}`,
  });

  const handleDownloadAndCopyImage = async () => {
    if (componentRef.current) {
      setIsExporting(true);
      await new Promise(resolve => setTimeout(resolve, 100)); // wait for DOM to update
      try {
        // Download
        const url = await toPng(componentRef.current, { pixelRatio: 2, backgroundColor: '#ffffff' });
        
        const filename = `Receipt_${transaction?.receipt_number || transaction?.transaction_code || Date.now()}.png`;

        if (businessDetails?.billsPath && businessDetails.billsPath.trim() !== '') {
          // Silent save to directory
          const res = await fetch('/api/export-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'bills',
              directory: businessDetails.billsPath.trim(),
              filename: filename,
              base64Data: url
            })
          });

          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to save to directory');
          }
        } else {
          // Standard browser download
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
        }

        // Show toast
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
        
        // Copy to clipboard
        const blob = await toBlob(componentRef.current, { pixelRatio: 2, backgroundColor: '#ffffff' });
        if (blob) {
          try {
            const item = new ClipboardItem({ 'image/png': blob });
            await navigator.clipboard.write([item]);
          } catch (err) {
            console.error('Failed to copy image to clipboard:', err);
          }
        }
      } catch (err: any) {
        console.error('Error generating image:', err);
      } finally {
        setIsExporting(false);
      }
    }
  };

  if (!transaction || !customer) return null;

  const isGiven = transaction.transaction_type === 'GIVEN';
  const amountLabel = isGiven ? 'இப்போது வழங்கப்பட்ட பணம்' : 'இப்போது பெறப்பட்ட பணம்';
  const remaining = transaction.remaining_balance || 0;
  const status = remaining <= 0 ? 'SETTLED' : 'PENDING';

  // Extract Business Details with Fallbacks
  const bizName = businessDetails?.businessName || 'BUSINESS NAME';
  const bizNameColor = businessDetails?.bizNameColor || '#065f46';
  const bizNameSize = businessDetails?.bizNameSize || 'text-2xl';
  const tagline = businessDetails?.tagline;
  const description = businessDetails?.businessDescription;
  const bizDescColor = businessDetails?.bizDescColor || '#334155';
  const bizDescSize = businessDetails?.bizDescSize || 'text-sm';
  const contactSize = businessDetails?.contactSize || 'text-base';
  
  // Address Formatting
  const fullAddress = businessDetails?.address || '';

  const fText = businessDetails?.footerText || 'Thank You';

  // Contact Persons
  const contact1 = businessDetails?.contactPerson1;
  const phone1 = businessDetails?.phone1 || businessDetails?.phone;
  const contact2 = businessDetails?.contactPerson2;
  const phone2 = businessDetails?.phone2;

  // The wrapper logic: If it's a modal (not previewMode), wrap in a fixed overlay.
  // Otherwise, just render the bill div directly (for live preview).
  const billContent = (
    <div ref={componentRef} className={`bg-white text-black font-sans text-sm w-full max-w-[14.8cm] mx-auto p-2 print:p-0 ${previewMode ? 'border shadow-md' : ''} print:shadow-none print:border-0 print:m-0 print:max-w-none print:w-full`} id="printable-receipt">
      {/* Outer Border Box */}
      <div className="border-2 border-slate-800 relative">
        
        {/* Header Section */}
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
          
          {/* Address full width centered under photos */}
          {fullAddress && (
            <div className="px-4 pb-3 text-xs text-slate-600 font-medium whitespace-nowrap overflow-hidden text-ellipsis">
              {fullAddress}
            </div>
          )}
        </div>

        {/* Contacts Row */}
        <div className={`flex justify-between p-2 border-b border-slate-800 ${contactSize} font-bold`}>
          <div className="text-left w-1/2 overflow-hidden pr-2">
            {contact1 && <div className="truncate">{contact1}</div>}
            {phone1 && <div className="truncate">{phone1}</div>}
          </div>
          <div className="text-right w-1/2 overflow-hidden pl-2">
            {contact2 && <div className="truncate">{contact2}</div>}
            {phone2 && <div className="truncate">{phone2}</div>}
          </div>
        </div>

        {/* Bill No and Date */}
        <div className="flex justify-between p-2 border-b border-slate-800 font-bold text-sm">
          <div>பில் எண் : <span className="text-red-600">{transaction.receipt_number || transaction.transaction_code}</span></div>
          <div>தேதி : {transaction.transaction_date}</div>
        </div>

        {/* Customer Details */}
        <div className="p-3 border-b border-slate-800 bg-slate-50 flex justify-between items-center">
          <div className="font-bold text-xl text-red-600">
            <span className="text-slate-700 text-base mr-2 font-bold">பெயர்:</span> 
            {customer.name}
          </div>
          {customer.phone && (
            <div className="font-bold text-lg text-slate-700">
              <span className="text-slate-500 text-sm mr-1 font-bold">தொலைபேசி:</span> 
              {customer.phone}
            </div>
          )}
        </div>

        {/* Bottom Balance Summary */}
        <div className="flex flex-col items-end mt-2">
          <div className="w-full sm:w-[90%] md:w-[85%] lg:w-[80%] border-l border-b border-t border-slate-800 ml-auto bg-white">
            <div className="flex justify-between items-center p-2 sm:p-3 border-b border-slate-400 gap-2">
              <span className="font-semibold text-slate-700 text-sm sm:text-base leading-tight">முந்தைய நிலுவை</span>
              <span className="font-mono font-semibold text-base sm:text-lg text-right shrink-0">{(transaction.previous_balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between items-center p-2 sm:p-3 border-b border-slate-800 gap-2">
              <span className="font-semibold text-slate-700 text-sm sm:text-base leading-tight">{amountLabel}</span>
              <span className="font-mono font-semibold text-base sm:text-lg text-right shrink-0">{(transaction.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between items-center p-3 sm:p-4 bg-slate-50 gap-2">
              <span className="font-extrabold text-red-600 text-base sm:text-lg leading-tight">தற்போதைய நிலுவை</span>
              <span className="font-bold text-red-600 font-mono text-lg sm:text-xl text-right shrink-0">{(transaction.remaining_balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Meta Info & Signatures */}
        <div className="border-t border-slate-800 p-4">
          <div className="flex justify-between items-start mb-2">
            <div className="w-2/3 space-y-2">
              <div className="text-xs"><span className="font-bold">பரிவர்த்தனை:</span> {isGiven ? 'பணம் வழங்கப்பட்டது' : 'பணம் பெறப்பட்டது'}</div>
              {transaction.description && (
                <div className="text-xs"><span className="font-bold">விளக்கம்:</span> {transaction.description}</div>
              )}
              <div className="text-xs mt-2">
                <span className="font-bold">நிலை:</span> 
                <span className={`ml-1 font-bold ${status === 'SETTLED' ? 'text-emerald-600' : 'text-orange-600'}`}>
                  {status === 'SETTLED' ? '✓ முழுமையாக தீர்க்கப்பட்டது' : 'நிலுவையில் உள்ளது'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        {fText && (
          <div className="border-t border-slate-800 p-2 text-center text-xs font-semibold text-slate-600 bg-slate-50">
            {fText}
          </div>
        )}
      </div>
    </div>
  );

  // If in preview mode, just return the bill directly without modal wrapping
  if (previewMode) {
    return billContent;
  }

  // Otherwise, wrap in modal with print buttons
  return (
    <div 
      className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[100] p-4 print:p-0 print:bg-white print:static print:inset-auto"
      onClick={onClose}
    >
      
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-4 right-4 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-lg font-medium animate-in fade-in slide-in-from-top-4 z-[110] flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          வெற்றிகரமாக பதிவிறக்கப்பட்டது!
        </div>
      )}

      <div 
        className={`bg-white rounded-xl shadow-2xl w-full max-w-3xl flex flex-col ${isExporting ? 'h-auto overflow-visible' : 'max-h-[95vh] overflow-hidden'} print:max-w-none print:shadow-none print:h-auto print:block print:overflow-visible`}
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Controls - Hidden when printing */}
        <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-slate-50 print:hidden shrink-0">
          <div className="font-bold text-slate-700 flex items-center space-x-2">
            <Printer size={18} className="text-slate-500" />
            <span>ரசீதை அச்சிடு</span>
          </div>
          <div className="flex space-x-3">
            <button onClick={handleDownloadAndCopyImage} disabled={isExporting} className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg flex items-center font-medium text-sm transition-colors shadow-sm disabled:opacity-50" title="படத்தை பதிவிறக்கி நகலெடு">
              <Download size={16} className="mr-2" /> {isExporting ? 'Processing...' : 'பதிவிறக்கி நகலெடு'}
            </button>
            <button onClick={() => handlePrint()} className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg flex items-center font-medium text-sm transition-colors shadow-sm" title="பில்லை அச்சிடு">
              <Printer size={16} className="mr-2" /> பில்லை அச்சிடு
            </button>
            <button onClick={onClose} className="p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-700 rounded-lg transition-colors" title="மூடு">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable container for the modal */}
        <div className={`${isExporting ? 'overflow-visible' : 'overflow-y-auto'} p-6 bg-slate-100 print:p-0 print:bg-white flex-1 print:overflow-visible`}>
          <style>{`
            @media print {
              @page { size: A5 portrait; margin: 10mm; }
            }
          `}</style>
          <div className="max-w-[14.8cm] mx-auto bg-white shadow-sm print:shadow-none print:max-w-none">
            {billContent}
          </div>
        </div>
        
      </div>
    </div>
  );
}
