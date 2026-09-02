'use client';

import React, { useEffect, useState } from 'react';
import { fetchDashboard } from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, TrendingDown, Activity, DollarSign, Filter } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear } from 'date-fns';

type DateRangeType = 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'THIS_YEAR' | 'ALL_TIME' | 'CUSTOM';

export default function ReportsPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [dateRangeType, setDateRangeType] = useState<DateRangeType>('ALL_TIME');
    const [startDate, setStartDate] = useState<Date>(new Date(2000, 0, 1));
    const [endDate, setEndDate] = useState<Date>(new Date(2100, 11, 31));

    useEffect(() => {
        loadData();
    }, [dateRangeType, startDate, endDate]);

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
                setStartDate(startOfMonth(subMonths(now, 2)));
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

    const loadData = () => {
        setLoading(true);
        const strStart = format(startDate, 'yyyy-MM-dd');
        const strEnd = format(endDate, 'yyyy-MM-dd');
        
        let apiPeriod = 'all';
        if (dateRangeType === 'THIS_MONTH') apiPeriod = 'monthly';
        else if (dateRangeType === 'THIS_YEAR') apiPeriod = 'yearly';
        else if (dateRangeType !== 'ALL_TIME') apiPeriod = 'custom';

        fetchDashboard(apiPeriod, strStart, strEnd)
            .then(res => {
                setData(res);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    };

    if (loading) return <div className="p-8 text-center text-slate-500">அறிக்கைகளை ஏற்றுகிறது...</div>;
    if (!data || data.error) return <div className="p-8 text-center text-red-500">அறிக்கைகளை ஏற்ற முடியவில்லை.</div>;

    const { stats, monthlyData } = data;

    // Formatting for tooltip
    const formatCurrency = (value: any) => `₹${Number(value).toLocaleString()}`;

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h1 className="text-2xl font-bold text-slate-800">அறிக்கைகள் & பகுப்பாய்வு</h1>
            </div>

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
                            value={format(startDate, 'yyyy-MM-dd')}
                            onChange={(e) => setStartDate(new Date(e.target.value))}
                        />
                        <span className="text-slate-400">to</span>
                        <input 
                            type="date" 
                            className="p-2 border border-slate-200 rounded-lg outline-none text-sm focus:border-emerald-500"
                            value={format(endDate, 'yyyy-MM-dd')}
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

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                        <Activity size={24} />
                    </div>
                    <div>
                        <div className="text-slate-500 text-sm font-bold">மொத்த நிலுவை</div>
                        <div className="text-2xl font-bold text-slate-800">₹{stats.totalOutstanding.toLocaleString()}</div>
                    </div>
                </div>
                
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
                    <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center">
                        <TrendingUp size={24} />
                    </div>
                    <div>
                        <div className="text-slate-500 text-sm font-bold">மொத்தம் கொடுத்தது</div>
                        <div className="text-2xl font-bold text-slate-800">₹{stats.totalGiven.toLocaleString()}</div>
                    </div>
                </div>
                
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
                        <TrendingDown size={24} />
                    </div>
                    <div>
                        <div className="text-slate-500 text-sm font-bold">மொத்தம் பெற்றது</div>
                        <div className="text-2xl font-bold text-slate-800">₹{stats.totalReceived.toLocaleString()}</div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
                    <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center">
                        <DollarSign size={24} />
                    </div>
                    <div>
                        <div className="text-slate-500 text-sm font-bold">நிகர லாப வரம்பு</div>
                        <div className="text-2xl font-bold text-slate-800">
                            {stats.totalGiven > 0 ? (((stats.totalReceived - stats.totalGiven) / stats.totalGiven) * 100).toFixed(1) : 0}%
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Given vs Received - Bar Chart */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">மாதாந்திர பணப்பாய்வு</h2>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} tickFormatter={(val) => `₹${val/1000}k`} />
                                <Tooltip 
                                    formatter={formatCurrency}
                                    cursor={{fill: '#f1f5f9'}}
                                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                />
                                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
                                <Bar dataKey="given" name="கொடுத்தது (கடன்)" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={40} />
                                <Bar dataKey="received" name="பெற்றது (கட்டணம்)" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Outstanding Trend - Line Chart */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">பணப்பாய்வு போக்குகள்</h2>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} tickFormatter={(val) => `₹${val/1000}k`} />
                                <Tooltip 
                                    formatter={formatCurrency}
                                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                />
                                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
                                <Line type="monotone" dataKey="given" name="கொடுத்த போக்கு" stroke="#f97316" strokeWidth={3} dot={{r: 4, fill: '#f97316', strokeWidth: 0}} activeDot={{r: 6}} />
                                <Line type="monotone" dataKey="received" name="பெற்ற போக்கு" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981', strokeWidth: 0}} activeDot={{r: 6}} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
            

        </div>
    );
}
