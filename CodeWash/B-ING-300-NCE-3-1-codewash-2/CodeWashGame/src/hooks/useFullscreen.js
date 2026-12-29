// File: hooks/useFullscreen.js
import { useState, useEffect } from 'react';
import { playClick } from '../utils/soundManager';

// Hook principal pour gérer la fullscreen
export const useFullscreen = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Listener pour les changements de fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  return { isFullscreen };
}

// Fonction pour toggle la fullscreen (exportée)
export const toggleFullscreen = () => {
if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(err => {
    console.warn('Failed to enter fullscreen:', err);
    });
} else {
    document.exitFullscreen().catch(err => {
    console.warn('Failed to exit fullscreen:', err);
    });
}

// Optionnel : Play sound si nécessaire
  playClick(); 
};

