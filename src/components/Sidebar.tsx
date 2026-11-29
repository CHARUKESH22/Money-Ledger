'use client'

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Users, BookOpen, Receipt, Settings, Clock, Keyboard, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const Sidebar = ({ initialBusinessName = 'FINLEDGER' }: { initialBusinessName?: string }) => {
    const pathname = usePathname();
    const router = useRouter();
    const [businessName, setBusinessName] = useState(initialBusinessName);
    const [isTamilMode, setIsTamilMode] = useState(false);

    React.useEffect(() => {
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data && data.businessName) {
                    setBusinessName(data.businessName);
                }
            })
            .catch(err => console.error(err));

        const getInitialTamilMode = () => window.localStorage.getItem('tamil_mode_enabled') === 'true';
        setIsTamilMode(getInitialTamilMode());

        const handleStorage = (e: StorageEvent) => {
            if (e.key === 'tamil_mode_enabled') setIsTamilMode(e.newValue === 'true');
        };
        const handleCustom = () => setIsTamilMode(getInitialTamilMode());
        
        window.addEventListener('storage', handleStorage);
        window.addEventListener('tamil_mode_toggled', handleCustom);
        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener('tamil_mode_toggled', handleCustom);
        };
    }, []);

    const toggleTamilMode = () => {
        const newVal = !isTamilMode;
        window.localStorage.setItem('tamil_mode_enabled', newVal.toString());
        window.dispatchEvent(new Event('tamil_mode_toggled'));
        setIsTamilMode(newVal);
    };

    const handleNavClick = (href: string) => {
        window.dispatchEvent(new CustomEvent('sidebar-nav', { detail: href }));
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                const currentMode = window.localStorage.getItem('tamil_mode_enabled') === 'true';
                window.localStorage.setItem('tamil_mode_enabled', (!currentMode).toString());
                window.dispatchEvent(new Event('tamil_mode_toggled'));
            } else if (e.key === 'F8') {
                e.preventDefault();
                handleNavClick('/give');
                router.push('/give');
            } else if (e.key === 'F9') {
                e.preventDefault();
                handleNavClick('/receive');
                router.push('/receive');
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [router]);

    const navigation = [
        { name: 'வாடிக்கையாளர்கள்', href: '/customers', icon: Users },
        { name: 'பற்று', href: '/give', icon: ArrowUpRight, shortcut: 'F8' },
        { name: 'வரவு', href: '/receive', icon: ArrowDownRight, shortcut: 'F9' },
        { name: 'பில் வரலாறு', href: '/bills/history', icon: Clock },
        { name: 'லேட்ஜர்', href: '/ledger', icon: BookOpen },
        { name: 'அறிக்கைகள்', href: '/reports', icon: Receipt },
    ];

    return (
        <div className="w-full bg-slate-900 text-white flex flex-col md:flex-row items-center justify-between px-6 py-3 shadow-md shrink-0 border-b border-slate-800">
            <div className="flex flex-col items-center md:items-start mb-3 md:mb-0 w-full md:w-auto">
                <h1 className="text-2xl font-bold tracking-wider text-emerald-400 uppercase truncate" title={businessName}>
                    {businessName}
                </h1>
                <p className="text-[11px] text-slate-400 tracking-widest uppercase mt-0.5">பணக் கடன் அமைப்பு</p>
            </div>
            <nav className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-hide">
                {navigation.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href || 
                                     (item.href !== '/' && item.href !== '/give' && item.href !== '/receive' && pathname.startsWith(item.href));
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            onClick={() => handleNavClick(item.href)}
                            className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                                isActive 
                                ? 'bg-emerald-600 text-white' 
                                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <Icon size={18} />
                            <div className="flex items-center">
                                <span className="font-bold text-sm">{item.name}</span>
                                {item.shortcut && (
                                    <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded border font-mono ${isActive ? 'bg-emerald-700 border-emerald-500 text-emerald-100' : 'bg-slate-700/50 border-slate-600/50 text-slate-400'}`}>
                                        {item.shortcut}
                                    </span>
                                )}
                            </div>
                        </Link>
                    )
                })}
            </nav>
            <div className="flex items-center space-x-2 ml-0 md:ml-4 mt-2 md:mt-0 pb-1 md:pb-0">
                <button
                    onClick={toggleTamilMode}
                    className={`flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg border transition-colors ${
                        isTamilMode 
                        ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-600/30' 
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                    title={`Keyboard: ${isTamilMode ? 'Tamil (CTRL+D)' : 'English (CTRL+D)'}`}
                >
                    <Keyboard size={16} />
                    <span className="text-xs font-bold w-4 text-center">
                        {isTamilMode ? 'த' : 'A'}
                    </span>
                </button>

                <Link
                    href="/settings"
                    className={`flex items-center justify-center p-2 rounded-lg transition-colors ${
                        pathname === '/settings' 
                        ? 'bg-emerald-600 text-white' 
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                    title="அமைப்புகள் (Settings)"
                >
                    <Settings size={20} />
                </Link>
            </div>
        </div>
    );
};

export default Sidebar;
