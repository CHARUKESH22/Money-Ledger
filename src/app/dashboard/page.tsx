'use client';

import React, { useEffect, useState } from 'react';
import { Camera, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
    const [shopImage, setShopImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('/api/settings')
            .then(res => res.json())
            .then(data => {
                if (data.shopImage) {
                    setShopImage(data.shopImage);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error('Error fetching settings:', err);
                setLoading(false);
            });
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[calc(100vh-80px)] w-full">
                <div className="animate-pulse flex flex-col items-center">
                    <ImageIcon size={48} className="text-slate-300 mb-4" />
                    <span className="text-slate-500 font-medium tracking-wider">ஏற்றுகிறது...</span>
                </div>
            </div>
        );
    }

    if (!shopImage) {
        return (
            <div className="flex flex-col justify-center items-center h-[calc(100vh-80px)] w-full">
                <div className="bg-white p-12 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center max-w-md text-center">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                        <Camera size={40} className="text-slate-300" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 mb-3">கடை படம் இல்லை</h2>
                    <p className="text-slate-500 mb-8 leading-relaxed">
                        முகப்பில் உங்கள் கடையின் படத்தை காட்ட, தயவுசெய்து அமைப்புகள் பக்கத்தில் படத்தை பதிவேற்றவும்.
                    </p>
                    <Link href="/settings" className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-full font-bold transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5">
                        அமைப்புகளுக்குச் செல் (Go to Settings)
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full overflow-hidden relative flex items-center justify-center bg-white">
            <img 
                src={shopImage} 
                alt="Shop / Dashboard" 
                className="w-full h-full object-cover"
            />
        </div>
    );
}
