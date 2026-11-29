export const pureConsonants: Record<string, string> = {
    'k': 'க்', 'K': 'க்', 'c': 'ச்', 's': 'ச்', 't': 'ட்', 'd': 'ட்', 'w': 'ந்',
    'p': 'ப்', 'b': 'ப்', 'm': 'ம்', 'y': 'ய்', 'r': 'ர்', 'l': 'ல்',
    'v': 'வ்', 'z': 'ழ்', 'L': 'ள்', 'R': 'ற்', 'n': 'ன்', 'N': 'ண்',
    'Z': 'ஷ்', 'S': 'ஸ்', 'j': 'ஜ்', 'h': 'ஹ்', 'x': 'க்ஷ்', 'C': 'ஸ்ரீ',
    'q': 'ஃ',
    // Aliases based on lowercase counterparts where it makes sense, though the user only explicitly mentioned a few caps
    'g': 'க்', 'T': 'ட்', 'D': 'ட்', 'P': 'ப்', 'B': 'ப்', 'M': 'ம்', 'Y': 'ய்', 'V': 'வ்', 'W': 'ந்'
};

export const indVowels: Record<string, string> = {
    'a': 'அ', 'A': 'ஆ', 'i': 'இ', 'I': 'ஈ', 'u': 'உ', 'U': 'ஊ',
    'e': 'எ', 'E': 'ஏ', 'o': 'ஒ', 'O': 'ஓ'
};

export const vowelModifiers: Record<string, string> = {
    'a': '', 'A': 'ா', 'i': 'ி', 'I': 'ீ', 'u': 'ு', 'U': 'ூ',
    'e': 'ெ', 'E': 'ே', 'o': 'ொ', 'O': 'ோ'
};

export const applyPhoneticRule = (charBefore: string, key: string): { replaceLen: number, insertText: string } | null => {
    // 1. Multi-letter English consonant combinations
    // Pure consonants in Tamil (like ன், ட்) are 2 characters long in JS (base char + puLLi ்). 
    // We must replace both characters, so replaceLen is 2.
    if (key === 'g' && charBefore.endsWith('ன்')) return { replaceLen: 2, insertText: 'ங்' }; // ng
    if (key === 'j' && charBefore.endsWith('ன்')) return { replaceLen: 2, insertText: 'ஞ்' }; // nj
    if (key === 'h' && charBefore.endsWith('ட்')) return { replaceLen: 2, insertText: 'த்' }; // th
    if ((key === '-' || key === 'w') && charBefore.endsWith('ன்')) return { replaceLen: 2, insertText: 'ந்' }; // n- or nw
    if (key === 'r' && charBefore.endsWith('ச்')) return { replaceLen: 2, insertText: 'ஸ்ரீ' }; // sr

    // 2. Vowel combinations extending existing independent vowels
    if ((key === 'a' || key === 'A') && charBefore.endsWith('அ')) return { replaceLen: 1, insertText: 'ஆ' };
    if ((key === 'i' || key === 'I') && charBefore.endsWith('இ')) return { replaceLen: 1, insertText: 'ஈ' };
    if ((key === 'u' || key === 'U') && charBefore.endsWith('உ')) return { replaceLen: 1, insertText: 'ஊ' };
    if ((key === 'e' || key === 'E') && charBefore.endsWith('எ')) return { replaceLen: 1, insertText: 'ஏ' };
    if ((key === 'o' || key === 'O') && charBefore.endsWith('ஒ')) return { replaceLen: 1, insertText: 'ஓ' };
    
    // ai and au combinations on 'அ'
    if (key === 'i' && charBefore.endsWith('அ')) return { replaceLen: 1, insertText: 'ஐ' };
    if (key === 'u' && charBefore.endsWith('அ')) return { replaceLen: 1, insertText: 'ஔ' };

    // 3. Vowel modifiers extending existing modifiers or base consonants with inherent 'a'
    // Matches Tamil consonants that don't have a puLLi (so they have inherent 'a')
    const hasInherentA = charBefore.match(/([க-ஹ]|க்ஷ|ஸ்ரீ)$/) && !charBefore.endsWith('்');
    
    if (hasInherentA) {
        if (key === 'a' || key === 'A') return { replaceLen: 0, insertText: 'ா' }; // ka + a -> kaa
        if (key === 'i') return { replaceLen: 0, insertText: 'ை' }; // ka + i -> kai
        if (key === 'u') return { replaceLen: 0, insertText: 'ௌ' }; // ka + u -> kau
    }

    if ((key === 'i' || key === 'I') && charBefore.endsWith('ி')) return { replaceLen: 1, insertText: 'ீ' }; // ki + i -> kii
    if ((key === 'u' || key === 'U') && charBefore.endsWith('ு')) return { replaceLen: 1, insertText: 'ூ' }; // ku + u -> kuu
    if ((key === 'e' || key === 'E') && charBefore.endsWith('ெ')) return { replaceLen: 1, insertText: 'ே' }; // ke + e -> kee
    if ((key === 'o' || key === 'O') && charBefore.endsWith('ொ')) return { replaceLen: 1, insertText: 'ோ' }; // ko + o -> koo

    // 4. English Vowel on Pure Consonant (ends with puLLi '்')
    if (vowelModifiers[key] !== undefined && charBefore.endsWith('்')) {
        return { replaceLen: 1, insertText: vowelModifiers[key] };
    }

    // 5. Default Consonants
    if (pureConsonants[key]) {
        return { replaceLen: 0, insertText: pureConsonants[key] };
    }

    // 6. Default Vowels
    if (indVowels[key]) {
        return { replaceLen: 0, insertText: indVowels[key] };
    }

    return null;
};

/**
 * Transliterates an English string to Tamil using the phonetic rules.
 * This is useful for search fields where phonetic typing is used directly.
 */
export const transliterateEnglishToTamil = (text: string): string => {
    if (!text) return text;
    
    let result = '';
    
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        
        let contextBefore = result;
        
        const rule = applyPhoneticRule(contextBefore, char);
        if (rule) {
            result = result.substring(0, result.length - rule.replaceLen) + rule.insertText;
        } else {
            result += char;
        }
    }
    
    return result;
};
