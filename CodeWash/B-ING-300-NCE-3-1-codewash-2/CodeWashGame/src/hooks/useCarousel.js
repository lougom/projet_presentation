import { useState } from 'react';
import { SKILL_DATA } from '../constants/gameData';
import { playActionCardLeft, playActionCardRight } from '../utils/soundManager';

export const useCarousel = (battlingSkillId) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);

    const getVisibleItems = () => {
        const items = [];
        // 7 items: 5 visibles (offsets -2 à +2) + 2 cachés (±3) pour l'animation
        for (let i = -3; i <= 3; i++) {
            let idx = selectedIndex + i;
            let dataIndex = idx % SKILL_DATA.length;
            if (dataIndex < 0) dataIndex += SKILL_DATA.length;
            items.push({ ...SKILL_DATA[dataIndex], offset: i, key: idx });
        }
        return items;
    };
    
    // Drag handlers for carousel navigation
    const handleDragStart = (clientX) => {
        if (battlingSkillId) return;
        setIsDragging(true);
        setDragStartX(clientX);
    };

    const handleDragMove = (clientX) => {
        if (!isDragging || battlingSkillId) return;
        const diff = dragStartX - clientX;
        if (Math.abs(diff) >= 100) {
            if (diff > 0) {
                setSelectedIndex(p => p + 1);
                playActionCardRight();
            } else {
                setSelectedIndex(p => p - 1);
                playActionCardLeft();
            }
            setIsDragging(false);
        }
    };

    const handleDragEnd = () => {
        setIsDragging(false);
    };

    const handleCardClick = (offset) => {
        if (battlingSkillId || offset === 0) return;
        setSelectedIndex(p => p + offset);
        if (offset > 0) {
            playActionCardRight();
        } else {
            playActionCardLeft();
        }
    };

    // The arrows on each side of the carousel (as before the split, they are not locked during a fight).
    const showPrevious = () => {
        setSelectedIndex(p => p - 1);
        playActionCardLeft();
    };

    const showNext = () => {
        setSelectedIndex(p => p + 1);
        playActionCardRight();
    };

    return { isDragging, getVisibleItems, handleDragStart, handleDragMove, handleDragEnd, handleCardClick, showPrevious, showNext };
};