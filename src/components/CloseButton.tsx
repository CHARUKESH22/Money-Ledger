'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { X } from 'lucide-react';

export default function CloseButton() {
    const pathname = usePathname();
    const router = useRouter();

    // Do not show the close button if we are on the dashboard or root
    if (pathname === '/' || pathname === '/dashboard') {
        return null;
    }

    return (
        <button
            onClick={() => router.push('/dashboard')}
            className="fixed top-6 right-6 z-50 p-2 bg-slate-900/80 hover:bg-red-600 text-white rounded-full shadow-lg backdrop-blur-sm transition-all duration-200 group border border-slate-700 hover:border-red-500"
            title="முகப்புக்கு திரும்பு (Return to Dashboard)"
        >
            <X size={24} className="group-hover:scale-110 transition-transform" />
        </button>
    );
}
