'use client';

import React, { useEffect, useState } from 'react';
import { fetchDashboard } from '@/lib/api';
import { Users, TrendingUp, TrendingDown, Wallet, Clock, CheckCircle, Eye, EyeOff } from 'lucide-react';

export default function DashboardPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [showTotals, setShowTotals] = useState(false);
    const [currentTime, setCurrentTime] = useState<Date | null>(null);

    useEffect(() => {
        fetchDashboard()
            .then(res => {
                setData(res);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
            
        setCurrentTime(new Date());
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    if (loading) return <div className="flex justify-center items-center h-full">ஏற்றுகிறது...</div>;
    if (!data) return <div className="text-red-500">தரவை ஏற்ற முடியவில்லை.</div>;

    const { stats, recentTransactions, monthlyData } = data;

    const statCards = [
        { title: 'மொத்த வாடிக்கையாளர்கள்', value: stats.totalCustomers, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
        { title: 'இன்று கொடுத்தது', value: `₹${stats.todayGiven.toLocaleString()}`, icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-100' },
        { title: 'இன்று பெற்றது', value: `₹${stats.todayReceived.toLocaleString()}`, icon: TrendingDown, color: 'text-emerald-600', bg: 'bg-emerald-100' },
        { title: 'மொத்த நிலுவை', value: `₹${stats.totalOutstanding.toLocaleString()}`, icon: Wallet, color: 'text-indigo-600', bg: 'bg-indigo-100' }
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((stat, i) => {
                    const Icon = stat.icon;
                    return (
                        <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-slate-500 text-sm font-bold">{stat.title}</span>
                                <div className={`p-2 rounded-lg ${stat.bg}`}>
                                    <Icon size={16} className={stat.color} />
                                </div>
                            </div>
                            <div className="text-xl font-bold text-slate-800">{stat.value}</div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 flex flex-col gap-6">
                    {/* Shop Name Block */}
                    <div className="bg-slate-900 rounded-xl p-8 flex-1 flex items-center justify-center shadow-sm relative overflow-hidden border border-slate-800 min-h-[160px]">
                        <div className="absolute -top-12 -right-6 text-slate-800/40 transform -rotate-12">
                           <Wallet size={160} />
                        </div>
                        <div className="absolute -bottom-8 -left-6 text-slate-800/40 transform rotate-12">
                           <Users size={120} />
                        </div>
                        <h2 className="text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-widest text-emerald-400 z-10 text-center drop-shadow-md">
                            {data.businessName || 'FINLEDGER'}
                        </h2>
                        {currentTime && (
                            <div className="absolute bottom-3 right-4 z-10 flex flex-col items-end text-slate-300 font-bold bg-slate-900/50 p-2 rounded-lg backdrop-blur-sm">
                                <span className="text-sm tracking-wider">{currentTime.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                <span className="text-xs text-emerald-400/80">{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                        )}
                    </div>

                    {/* Totals Block */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex-shrink-0">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-semibold text-slate-800">மொத்த விவரங்கள்</h3>
                            <button onClick={() => setShowTotals(!showTotals)} className="text-slate-500 hover:text-slate-700 transition-colors p-2 bg-slate-100 rounded-lg">
                                {showTotals ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                        
                        {showTotals ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-orange-50 p-6 rounded-xl border border-orange-100 flex flex-col items-center justify-center">
                                    <span className="text-orange-600 font-bold mb-2 flex items-center gap-2"><TrendingUp size={20} /> மொத்தம் கொடுத்தது</span>
                                    <span className="text-3xl font-extrabold text-orange-700">₹{stats.totalGiven.toLocaleString()}</span>
                                </div>
                                <div className="bg-emerald-50 p-6 rounded-xl border border-emerald-100 flex flex-col items-center justify-center">
                                    <span className="text-emerald-600 font-bold mb-2 flex items-center gap-2"><TrendingDown size={20} /> மொத்தம் பெற்றது</span>
                                    <span className="text-3xl font-extrabold text-emerald-700">₹{stats.totalReceived.toLocaleString()}</span>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center text-slate-400 py-6">
                                <EyeOff size={32} className="mb-2 opacity-30" />
                                <p className="text-sm font-medium">மொத்த தொகையை பார்க்க ஐகானை கிளிக் செய்யவும்</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">சமீபத்திய பரிவர்த்தனைகள்</h3>
                    <div className="space-y-4 h-80 overflow-y-auto pr-2">
                        {recentTransactions.length === 0 ? (
                            <p className="text-slate-500 text-sm">பரிவர்த்தனைகள் இல்லை.</p>
                        ) : (
                            recentTransactions.map((txn: any) => (
                                <div key={txn.id} className="flex justify-between items-center p-3 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                                    <div className="flex items-center space-x-3">
                                        <div className={`w-2 h-2 rounded-full ${txn.transaction_type === 'GIVEN' ? 'bg-orange-500' : 'bg-emerald-500'}`}></div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-800">{txn.customer_name}</p>
                                            <p className="text-xs font-bold text-slate-500">{txn.transaction_type === 'GIVEN' ? 'கொடுத்தது' : 'பெற்றது'} • {txn.transaction_date}</p>
                                        </div>
                                    </div>
                                    <div className={`font-semibold ${txn.transaction_type === 'GIVEN' ? 'text-orange-600' : 'text-emerald-600'}`}>
                                        {txn.transaction_type === 'GIVEN' ? '-' : '+'}₹{txn.amount.toLocaleString()}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
