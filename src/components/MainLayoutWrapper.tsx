'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

export default function MainLayoutWrapper({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isDashboard = pathname === '/' || pathname === '/dashboard';

    return (
        <main className={`flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 relative ${isDashboard ? 'p-0' : 'p-6'}`}>
            {children}
        </main>
    );
}
