import {useState , useEffect} from 'react'
import { systemStorage } from '../utils/storage'
import { loadCosmetics, saveCosmetics } from '../utils/persistence'

// Cosmetics state (the storage is injected, defaults to the browser's)
export const useCosmetics = (currentProfile, { storage = systemStorage } = {}) =>{
    const [selectedBorder, setSelectedBorder] = useState(() => loadCosmetics(storage, currentProfile).border);
    const [borderColor, setBorderColor] = useState(() => loadCosmetics(storage, currentProfile).color);

    // Save cosmetics preferences
    useEffect(() => {
        saveCosmetics(storage, currentProfile, { border: selectedBorder, color: borderColor });
    }, [storage, selectedBorder, borderColor, currentProfile]);

    return{ selectedBorder, setSelectedBorder , borderColor , setBorderColor }
}
