import { useEffect, useRef } from 'react';
import { todayISO } from '../utils/clock';

export const useLoginTracker = (stats, setStats) => {
    const loginTrackedRef = useRef(false); // Track if we've already recorded today's login

    useEffect(() => {
        if (loginTrackedRef.current) return; // Skip if already tracked
        loginTrackedRef.current = true;

        const today = todayISO(); // YYYY-MM-DD format
        const currentDates = stats.loginDates || [];
        // Only set if today's date is not already recorded
        if (!currentDates.includes(today)) {
            setStats(prev => ({
                ...prev,
                loginDates: [...(prev.loginDates || []), today]
            }));
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Run once on mount, guarded by loginTrackedRef
};