import { useState } from 'react';
import { playClick } from '../utils/soundManager';

export const usePanels = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isCosmeticsOpen, setIsCosmeticsOpen] = useState(false);
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [isBugReportOpen, setIsBugReportOpen] = useState(false);

    // The three drawers of the top bar: opening one closes the two others.
    const openSettings = () => {
        setIsMenuOpen(false);
        setIsCosmeticsOpen(false);
        setIsSettingsOpen(true);
        playClick();
    };
    const openCosmetics = () => {
        setIsMenuOpen(false);
        setIsSettingsOpen(false);
        setIsCosmeticsOpen(true);
        playClick();
    };
    const openMenu = () => {
        setIsSettingsOpen(false);
        setIsCosmeticsOpen(false);
        setIsMenuOpen(true);
        playClick();
    };

    return {
        openSettings, openCosmetics, openMenu,
        isMenuOpen, setIsMenuOpen,
        isSettingsOpen, setIsSettingsOpen,
        isCosmeticsOpen, setIsCosmeticsOpen,
        isResetOpen, setIsResetOpen,
        isBugReportOpen, setIsBugReportOpen
    };
};