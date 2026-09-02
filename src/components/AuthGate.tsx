'use client';

import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, KeyRound, AlertCircle, ArrowLeft } from 'lucide-react';

export default function AuthGate({ children }: { children: React.ReactNode }) {
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [mode, setMode] = useState<'login' | 'setup' | 'recover'>('login');
    const [error, setError] = useState('');

    // Setup state
    const [setupData, setSetupData] = useState({ password: '', confirm: '', q1: '', a1: '', q2: '', a2: '' });
    
    // Login state
    const [loginPassword, setLoginPassword] = useState('');

    // Recover state
    const [recoverQuestions, setRecoverQuestions] = useState({ q1: '', q2: '' });
    const [recoverData, setRecoverData] = useState({ a1: '', a2: '', newPassword: '', confirm: '' });

    useEffect(() => {
        const unlocked = sessionStorage.getItem('isUnlocked') === 'true';
        if (unlocked) {
            setIsUnlocked(true);
            setIsLoading(false);
        } else {
            checkStatus();
        }
    }, []);

    const checkStatus = async () => {
        try {
            const res = await fetch('/api/auth/status');
            const data = await res.json();
            if (!data.isSetup) {
                setMode('setup');
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSetup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (setupData.password !== setupData.confirm) return setError('Passwords do not match');
        if (setupData.password.length < 4) return setError('Password must be at least 4 characters');
        if (!setupData.q1 || !setupData.a1 || !setupData.q2 || !setupData.a2) return setError('Please fill all security fields');

        try {
            const res = await fetch('/api/auth/setup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(setupData)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            
            sessionStorage.setItem('isUnlocked', 'true');
            setIsUnlocked(true);
        } catch (err: any) {
            setError(err.message || 'Failed to setup');
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: loginPassword })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            
            sessionStorage.setItem('isUnlocked', 'true');
            setIsUnlocked(true);
        } catch (err: any) {
            setError(err.message || 'Login failed');
        }
    };

    const startRecovery = async () => {
        setError('');
        try {
            const res = await fetch('/api/auth/recover');
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setRecoverQuestions({ q1: data.q1, q2: data.q2 });
            setMode('recover');
        } catch (err: any) {
            setError(err.message || 'Failed to start recovery');
        }
    };

    const handleRecover = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (recoverData.newPassword !== recoverData.confirm) return setError('Passwords do not match');
        if (recoverData.newPassword.length < 4) return setError('Password must be at least 4 characters');

        try {
            const res = await fetch('/api/auth/recover', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(recoverData)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            
            sessionStorage.setItem('isUnlocked', 'true');
            setIsUnlocked(true);
        } catch (err: any) {
            setError(err.message || 'Recovery failed');
        }
    };

    if (isLoading) return <div className="h-screen w-full bg-slate-100"></div>;
    
    if (isUnlocked) return <>{children}</>;

    return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-100 p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200">
                <div className="bg-slate-900 p-6 text-center text-white relative">
                    {mode === 'recover' && (
                        <button onClick={() => setMode('login')} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
                            <ArrowLeft size={20} />
                        </button>
                    )}
                    <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-slate-700 shadow-inner">
                        {mode === 'setup' ? <ShieldCheck size={32} className="text-emerald-400" /> : <Lock size={32} className="text-blue-400" />}
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        {mode === 'setup' && 'Secure Your Application'}
                        {mode === 'login' && 'Application Locked'}
                        {mode === 'recover' && 'Recover Password'}
                    </h1>
                    <p className="text-slate-400 mt-2 text-sm">
                        {mode === 'setup' && 'Set a password and security questions to protect your data.'}
                        {mode === 'login' && 'Enter your password to access Money Ledger.'}
                        {mode === 'recover' && 'Answer your security questions to reset.'}
                    </p>
                </div>

                <div className="p-6">
                    {error && (
                        <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-600 rounded-lg text-sm flex gap-2 items-start">
                            <AlertCircle size={16} className="mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {mode === 'login' && (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Password</label>
                                <input 
                                    type="password" 
                                    autoFocus
                                    className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-mono"
                                    value={loginPassword}
                                    onChange={e => setLoginPassword(e.target.value)}
                                />
                            </div>
                            <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2">
                                <KeyRound size={18} /> Unlock
                            </button>
                            <div className="pt-2 text-center">
                                <button type="button" onClick={startRecovery} className="text-sm text-slate-500 hover:text-blue-600 transition-colors">Forgot Password?</button>
                            </div>
                        </form>
                    )}

                    {mode === 'setup' && (
                        <form onSubmit={handleSetup} className="space-y-5 max-h-[60vh] overflow-y-auto pr-2 custom-horizontal-scrollbar">
                            <div className="space-y-3">
                                <h3 className="font-bold text-slate-800 border-b pb-1">1. Master Password</h3>
                                <div>
                                    <input type="password" placeholder="Create Password" required
                                        className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                        value={setupData.password} onChange={e => setSetupData({...setupData, password: e.target.value})} />
                                </div>
                                <div>
                                    <input type="password" placeholder="Confirm Password" required
                                        className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                        value={setupData.confirm} onChange={e => setSetupData({...setupData, confirm: e.target.value})} />
                                </div>
                            </div>
                            
                            <div className="space-y-3">
                                <h3 className="font-bold text-slate-800 border-b pb-1 mt-4">2. Security Questions (Tricky Questions)</h3>
                                <p className="text-xs text-slate-500 mb-2">Create two tricky questions that only you know the answer to.</p>
                                
                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                                    <input type="text" placeholder="Question 1 (e.g. My favorite teacher?)" required
                                        className="w-full p-2 text-sm border border-slate-200 rounded focus:ring-1 focus:ring-emerald-500 outline-none"
                                        value={setupData.q1} onChange={e => setSetupData({...setupData, q1: e.target.value})} />
                                    <input type="text" placeholder="Answer 1" required
                                        className="w-full p-2 text-sm border border-slate-200 rounded focus:ring-1 focus:ring-emerald-500 outline-none"
                                        value={setupData.a1} onChange={e => setSetupData({...setupData, a1: e.target.value})} />
                                </div>
                                
                                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                                    <input type="text" placeholder="Question 2 (e.g. My childhood pet?)" required
                                        className="w-full p-2 text-sm border border-slate-200 rounded focus:ring-1 focus:ring-emerald-500 outline-none"
                                        value={setupData.q2} onChange={e => setSetupData({...setupData, q2: e.target.value})} />
                                    <input type="text" placeholder="Answer 2" required
                                        className="w-full p-2 text-sm border border-slate-200 rounded focus:ring-1 focus:ring-emerald-500 outline-none"
                                        value={setupData.a2} onChange={e => setSetupData({...setupData, a2: e.target.value})} />
                                </div>
                            </div>

                            <button type="submit" className="w-full py-3 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 transition-colors shadow-sm flex items-center justify-center gap-2 mt-4">
                                <ShieldCheck size={18} /> Secure App
                            </button>
                        </form>
                    )}

                    {mode === 'recover' && (
                        <form onSubmit={handleRecover} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-horizontal-scrollbar">
                            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">{recoverQuestions.q1}</label>
                                    <input type="text" required placeholder="Answer"
                                        className="w-full p-2.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none"
                                        value={recoverData.a1} onChange={e => setRecoverData({...recoverData, a1: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">{recoverQuestions.q2}</label>
                                    <input type="text" required placeholder="Answer"
                                        className="w-full p-2.5 text-sm border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none"
                                        value={recoverData.a2} onChange={e => setRecoverData({...recoverData, a2: e.target.value})} />
                                </div>
                            </div>

                            <div className="space-y-3 mt-4">
                                <h3 className="font-bold text-slate-800 border-b pb-1">Reset Password</h3>
                                <div>
                                    <input type="password" placeholder="New Password" required
                                        className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={recoverData.newPassword} onChange={e => setRecoverData({...recoverData, newPassword: e.target.value})} />
                                </div>
                                <div>
                                    <input type="password" placeholder="Confirm New Password" required
                                        className="w-full p-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={recoverData.confirm} onChange={e => setRecoverData({...recoverData, confirm: e.target.value})} />
                                </div>
                            </div>

                            <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2 mt-4">
                                Reset & Unlock
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
