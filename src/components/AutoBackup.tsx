'use client';

import { useEffect } from 'react';

export default function AutoBackup() {
    useEffect(() => {
        // Check if we've already backed up today
        const today = new Date().toISOString().split('T')[0];
        const lastBackup = localStorage.getItem('last_auto_backup_date');
        
        if (lastBackup !== today) {
            // Trigger auto backup
            fetch('/api/database/backup', { method: 'POST' })
                .then(res => res.json())
                .then(data => {
                    if (data.message) {
                        // Backup successful or no backup directory configured
                        localStorage.setItem('last_auto_backup_date', today);
                        if (data.path) {
                            console.log('Daily auto-backup saved to:', data.path);
                        }
                    }
                })
                .catch(err => {
                    console.error('Failed to run daily auto-backup:', err);
                });
        }
    }, []);

    return null;
}
