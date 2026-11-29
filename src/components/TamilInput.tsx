'use client';

import React, { forwardRef, useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Sanscript from '@indic-transliteration/sanscript';
import { Globe, Delete, ArrowLeft, ArrowRight, CornerDownLeft, Keyboard } from 'lucide-react';

interface TamilInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    disableTransliteration?: boolean;
}

const vowels = ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ'];
const modifiers = ['்', 'ா', 'ி', 'ீ', 'ு', 'ூ', 'ெ', 'ே', 'ை', 'ொ', 'ோ', 'ௌ'];
const consonantsRow1 = ['க', 'ங', 'ச', 'ஞ', 'ட', 'ண'];
const consonantsRow2 = ['த', 'ந', 'ப', 'ம', 'ய', 'ர'];
const consonantsRow3 = ['ல', 'வ', 'ழ', 'ள', 'ற', 'ன'];
const consonantsRow4 = ['ஷ', 'ஸ', 'ஜ', 'ஹ', 'க்ஷ'];

const TAMIL_MODE_KEY = 'tamil_mode_enabled';
const getInitialTamilMode = () => {
    if (typeof window !== 'undefined') {
        return window.localStorage.getItem(TAMIL_MODE_KEY) === 'true';
    }
    return false;
};

import { applyPhoneticRule, indVowels, pureConsonants, vowelModifiers } from './tamilPhonetics';

export const TamilInput = forwardRef<HTMLInputElement, TamilInputProps>(({ 
    disableTransliteration,
    className = '',
    value,
    onChange,
    onKeyDown,
    ...rest 
}, ref) => {
    const internalRef = useRef<HTMLInputElement>(null);
    const inputRef = (ref as React.MutableRefObject<HTMLInputElement>) || internalRef;
    
    const [isGlobalTamilMode, setIsGlobalTamilMode] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [activeConsonant, setActiveConsonant] = useState<string | null>(null);
    const [pendingState, setPendingState] = useState<{pos: number, len: number} | null>(null);
    const [isPhoneticMode, setIsPhoneticMode] = useState(false);

    const [currentEnglishWord, setCurrentEnglishWord] = useState('');
    const [wordStartPos, setWordStartPos] = useState(-1);
    const [wordEndPos, setWordEndPos] = useState(-1);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);

    const [keyboardPos, setKeyboardPos] = useState<{top: number, left: number} | null>(null);

    // Initialize global state on mount
    useEffect(() => {
        setIsGlobalTamilMode(getInitialTamilMode());
        
        const handleStorage = (e: StorageEvent) => {
            if (e.key === TAMIL_MODE_KEY) setIsGlobalTamilMode(e.newValue === 'true');
        };
        const handleCustom = () => {
            setIsGlobalTamilMode(getInitialTamilMode());
            setActiveConsonant(null);
            setCurrentEnglishWord('');
            setSuggestions([]);
        };
        
        window.addEventListener('storage', handleStorage);
        window.addEventListener('tamil_mode_toggled', handleCustom);
        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener('tamil_mode_toggled', handleCustom);
        };
    }, []);

    const isNumberInput = rest.type === 'number' || rest.type === 'tel';
    const isKeyboardVisible = isGlobalTamilMode && isFocused && !isNumberInput;

    // Update position of floating keyboard
    const updatePosition = useCallback(() => {
        if (isFocused && inputRef.current) {
            const rect = inputRef.current.getBoundingClientRect();
            let topPos = rect.bottom + 8;
            if (topPos + 340 > window.innerHeight) {
                topPos = rect.top - 340 - 8;
                if (topPos < 10) topPos = window.innerHeight - 340 - 10;
            }
            setKeyboardPos({
                top: topPos,
                left: rect.left
            });
        }
    }, [isFocused, inputRef]);

    useEffect(() => {
        if (isKeyboardVisible) {
            updatePosition();
            window.addEventListener('resize', updatePosition);
            window.addEventListener('scroll', updatePosition, true);
            return () => {
                window.removeEventListener('resize', updatePosition);
                window.removeEventListener('scroll', updatePosition, true);
            };
        }
    }, [isKeyboardVisible, updatePosition]);

    // Fetch Suggestions
    useEffect(() => {
        if (!currentEnglishWord || !isKeyboardVisible || isPhoneticMode) {
            setSuggestions([]);
            return;
        }
        
        const fetchSuggestions = async () => {
            try {
                const res = await fetch(`https://inputtools.google.com/request?text=${currentEnglishWord}&itc=ta-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`);
                const data = await res.json();
                if (data[0] === 'SUCCESS' && data[1] && data[1][0] && data[1][0][1]) {
                    setSuggestions(data[1][0][1]);
                    setActiveSuggestionIndex(0);
                }
            } catch (err) {
                console.error("Failed to fetch suggestions", err);
                // Fallback to sanscript if offline
                setSuggestions([Sanscript.t(currentEnglishWord, 'itrans', 'tamil')]);
                setActiveSuggestionIndex(0);
            }
        };

        const timeoutId = setTimeout(fetchSuggestions, 150);
        return () => clearTimeout(timeoutId);
    }, [currentEnglishWord, isKeyboardVisible]);

    // Context-aware Cursor
    const updateCursorContext = useCallback(() => {
        if (!inputRef.current) return;
        const cursor = inputRef.current.selectionStart || 0;
        const text = inputRef.current.value || '';
        
        // Find English word for suggestions
        if (isKeyboardVisible) {
            const textBeforeCursor = text.substring(0, cursor);
            const textAfterCursor = text.substring(cursor);
            
            const matchBefore = textBeforeCursor.match(/([a-zA-Z]+)$/);
            const matchAfter = textAfterCursor.match(/^([a-zA-Z]+)/);
            
            if (matchBefore || matchAfter) {
                const wordBefore = matchBefore ? matchBefore[1] : '';
                const wordAfter = matchAfter ? matchAfter[1] : '';
                setCurrentEnglishWord(wordBefore + wordAfter);
                setWordStartPos(cursor - wordBefore.length);
                setWordEndPos(cursor + wordAfter.length);
            } else {
                setCurrentEnglishWord('');
                setSuggestions([]);
                setWordStartPos(-1);
                setWordEndPos(-1);
            }
        }
        
        // Find Tamil base consonant for layout
        if (isKeyboardVisible) {
            const textBefore = text.substring(0, cursor);
            if (textBefore.endsWith(' ') || textBefore.endsWith('\n')) {
                setActiveConsonant(null);
                setPendingState(null);
            } else {
                const match = textBefore.match(/(க்ஷ|[க-ஹ])([ா-ௌ்])?$/);
                if (match) {
                    setActiveConsonant(match[1]);
                    setPendingState({ pos: cursor, len: match[0].length });
                } else {
                    // If cursor moved away or erased to english, reset
                    setActiveConsonant(null);
                    setPendingState(null);
                }
            }
        }
    }, [isKeyboardVisible, inputRef]);

    useEffect(() => {
        updateCursorContext();
    }, [value, updateCursorContext]);

    const insertSuggestion = (suggestion: string) => {
        const input = inputRef.current;
        if (!input) return;
        const text = input.value || '';
        
        const newText = text.substring(0, wordStartPos) + suggestion + text.substring(wordEndPos);
        
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
        nativeInputValueSetter?.call(input, newText);
        
        const newCursor = wordStartPos + suggestion.length;
        input.setSelectionRange(newCursor, newCursor);
        
        input.dispatchEvent(new Event('input', { bubbles: true }));
        
        setTimeout(() => {
            input.setSelectionRange(newCursor, newCursor);
            setCurrentEnglishWord('');
            setSuggestions([]);
            updateCursorContext();
        }, 0);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {

        if (e.key === '@') {
            e.preventDefault();
            setIsPhoneticMode(prev => !prev);
            return;
        }

        // Always enable phonetic mode if isPhoneticMode is explicitly turned on.
        // OR fallback if user is typing and no suggestions yet? Let's leave it as explicit toggle for now, 
        // since the user can use the search bar phonetic fallback.
        if (isPhoneticMode && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
            const input = inputRef.current;
            if (input) {
                const cursor = input.selectionStart || 0;
                const text = input.value || '';
                const charBefore = cursor > 0 ? text.substring(0, cursor) : '';
                
                const rule = applyPhoneticRule(charBefore, e.key);
                if (rule) {
                    e.preventDefault();
                    insertText(rule.insertText, rule.replaceLen);
                    return;
                }
            }
        }

        if (suggestions.length > 0 && isKeyboardVisible) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveSuggestionIndex(prev => (prev + 1) % suggestions.length);
                return;
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveSuggestionIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
                return;
            } else if (e.key === 'Enter') {
                e.preventDefault();
                insertSuggestion(suggestions[activeSuggestionIndex]);
                // No space after enter, keep cursor near word
                return;
            } else if (e.key === ' ') {
                e.preventDefault();
                insertSuggestion(suggestions[activeSuggestionIndex]);
                // Add space after spacebar selection
                setTimeout(() => insertText(' ', 0), 10);
                return;
            }
        }
        
        // Remove the forced blur/preventDefault on Enter so standard form submission or 
        // "move to next input" functionality works when no suggestions are active!
        
        if (onKeyDown) onKeyDown(e);
    };

    const insertText = (textToInsert: string, replaceLen = 0) => {
        const input = inputRef.current;
        if (!input) return;

        const cursor = input.selectionStart || 0;
        const text = input.value || '';
        
        const start = cursor - replaceLen;
        const newText = text.substring(0, start) + textToInsert + text.substring(cursor);
        
        // Update input
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
        nativeInputValueSetter?.call(input, newText);
        
        // Synchronously update cursor so onChange reads the correct context
        const newCursor = start + textToInsert.length;
        input.setSelectionRange(newCursor, newCursor);
        
        const event = new Event('input', { bubbles: true });
        input.dispatchEvent(event);

        // Update cursor asynchronously to ensure React doesn't override it
        input.focus();
        setTimeout(() => {
            input.setSelectionRange(newCursor, newCursor);
        }, 0);
        
        return newCursor;
    };

    const handleConsonantClick = (c: string) => {
        // Just insert the consonant
        const newCursor = insertText(c, 0);
        setActiveConsonant(c);
        if (newCursor !== undefined) {
            setPendingState({ pos: newCursor, len: c.length });
        }
    };

    const handleLeftKeyClick = (baseOrMod: string, isModifier: boolean) => {
        const input = inputRef.current;
        if (!input) return;
        const currentCursor = input.selectionStart || 0;

        if (isModifier && activeConsonant && pendingState && currentCursor === pendingState.pos) {
            // We just inserted a consonant, now replace it with combined form
            const combined = activeConsonant + baseOrMod;
            const newCursor = insertText(combined, pendingState.len);
            if (newCursor !== undefined) {
                setPendingState({ pos: newCursor, len: combined.length });
            }
        } else {
            // Normal insert (Vowel or if cursor moved away)
            const insertChar = isModifier ? (activeConsonant ? activeConsonant + baseOrMod : baseOrMod) : baseOrMod;
            const newCursor = insertText(insertChar, 0);
            if (newCursor !== undefined) {
                setPendingState({ pos: newCursor, len: insertChar.length });
            }
        }
    };

    const handleActionClick = (action: string) => {
        const input = inputRef.current;
        if (!input) return;
        const cursor = input.selectionStart || 0;

        if (action === 'backspace') {
            if (cursor > 0) {
                const text = input.value || '';
                const newText = text.substring(0, cursor - 1) + text.substring(cursor);
                const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
                nativeInputValueSetter?.call(input, newText);
                input.setSelectionRange(cursor - 1, cursor - 1);
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.focus();
                setTimeout(() => input.setSelectionRange(cursor - 1, cursor - 1), 0);
                setPendingState(null);
            }
        } else if (action === 'left') {
            input.focus();
            setTimeout(() => input.setSelectionRange(Math.max(0, cursor - 1), Math.max(0, cursor - 1)), 0);
            setPendingState(null);
        } else if (action === 'right') {
            input.focus();
            setTimeout(() => input.setSelectionRange(cursor + 1, cursor + 1), 0);
            setPendingState(null);
        } else if (action === 'enter') {
            insertText('\n', 0);
            setPendingState(null);
        } else if (action === 'space') {
            insertText(' ', 0);
            setPendingState(null);
        }
    };

    return (
        <div className={`relative ${className}`}>
            <div className="relative">
                <input 
                    ref={inputRef}
                    value={value}
                    onChange={(e) => {
                        if (onChange) onChange(e);
                        updateCursorContext();
                    }}
                    onFocus={(e) => {
                        setIsFocused(true);
                        updateCursorContext();
                        if (rest.onFocus) rest.onFocus(e);
                    }}
                    onBlur={(e) => {
                        setIsFocused(false);
                        if (rest.onBlur) rest.onBlur(e);
                    }}
                    onKeyUp={updateCursorContext}
                    onClick={(e) => {
                        if (!isFocused) setIsFocused(true);
                        updateCursorContext();
                        if (rest.onClick) rest.onClick(e);
                    }}
                    onKeyDown={handleKeyDown}
                    className="w-full bg-transparent outline-none" 
                    {...rest} 
                />
            </div>

            {isKeyboardVisible && keyboardPos && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed z-[9999] bg-[#1e2329] p-2 rounded-xl shadow-2xl border border-slate-700 animate-in fade-in zoom-in-95 duration-200 flex flex-col gap-2"
                    style={{
                        top: keyboardPos.top + 'px',
                        left: Math.max(10, Math.min(keyboardPos.left, window.innerWidth - 600)) + 'px',
                        width: Math.min(600, window.innerWidth - 20) + 'px'
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                >
                    {/* Suggestions Horizontal Strip (Fixed space inside layout) */}
                    <div 
                        className="w-full bg-[#1e2329] overflow-x-auto overflow-y-hidden flex gap-2 py-1.5 items-center custom-horizontal-scrollbar"
                        onWheel={(e) => {
                            if (e.currentTarget) {
                                e.currentTarget.scrollLeft += e.deltaY;
                            }
                        }}
                    >
                        {suggestions.length > 0 ? (
                            suggestions.map((sug, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={(e) => { e.preventDefault(); insertSuggestion(sug); }}
                                    className={`px-4 py-1.5 whitespace-nowrap text-sm font-medium transition-colors rounded-lg flex-shrink-0 ${
                                        idx === activeSuggestionIndex 
                                        ? 'bg-emerald-600 text-white' 
                                        : 'bg-[#2d333b] hover:bg-[#3d444d] text-slate-200'
                                    }`}
                                >
                                    {sug}
                                </button>
                            ))
                        ) : (
                            <div className={`text-xs px-2 flex-1 text-center italic ${isPhoneticMode ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                                {isPhoneticMode ? 'Phonetic Mode: ON (Direct Mapping)' : 'English-to-Tamil Transliteration'}
                            </div>
                        )}
                    </div>
                    
                    <div className="flex gap-2">
                        {/* Left Side (Vowels / Modifiers) */}
                        <div className="flex-[3] grid grid-cols-3 gap-1.5">
                            {[0,1,2,3].map(rowIndex => (
                                <React.Fragment key={`lrow-${rowIndex}`}>
                                    {[0,1,2].map(colIndex => {
                                        const i = rowIndex * 3 + colIndex;
                                        const isMod = activeConsonant !== null;
                                        const char = isMod ? modifiers[i] : vowels[i];
                                        const displayChar = isMod ? activeConsonant + char : char;
                                        
                                        return (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={(e) => { e.preventDefault(); handleLeftKeyClick(char, isMod); }}
                                                className="bg-[#2d333b] hover:bg-[#3d444d] text-slate-200 text-lg py-3 rounded-lg shadow-sm transition-colors active:scale-95 flex items-center justify-center"
                                            >
                                                {displayChar}
                                            </button>
                                        );
                                    })}
                                </React.Fragment>
                            ))}
                        </div>

                        {/* Right Side (Consonants) */}
                        <div className="flex-[6] grid grid-cols-6 gap-1.5">
                            {consonantsRow1.map(c => (
                                <button key={c} type="button" onClick={(e) => { e.preventDefault(); handleConsonantClick(c); }}
                                    className={`text-lg py-3 rounded-lg shadow-sm transition-colors active:scale-95 flex items-center justify-center ${activeConsonant === c ? 'bg-emerald-600 text-white' : 'bg-[#2d333b] hover:bg-[#3d444d] text-slate-200'}`}>
                                    {c}
                                </button>
                            ))}
                            {consonantsRow2.map(c => (
                                <button key={c} type="button" onClick={(e) => { e.preventDefault(); handleConsonantClick(c); }}
                                    className={`text-lg py-3 rounded-lg shadow-sm transition-colors active:scale-95 flex items-center justify-center ${activeConsonant === c ? 'bg-emerald-600 text-white' : 'bg-[#2d333b] hover:bg-[#3d444d] text-slate-200'}`}>
                                    {c}
                                </button>
                            ))}
                            {consonantsRow3.map(c => (
                                <button key={c} type="button" onClick={(e) => { e.preventDefault(); handleConsonantClick(c); }}
                                    className={`text-lg py-3 rounded-lg shadow-sm transition-colors active:scale-95 flex items-center justify-center ${activeConsonant === c ? 'bg-emerald-600 text-white' : 'bg-[#2d333b] hover:bg-[#3d444d] text-slate-200'}`}>
                                    {c}
                                </button>
                            ))}
                            {consonantsRow4.map(c => (
                                <button key={c} type="button" onClick={(e) => { e.preventDefault(); handleConsonantClick(c); }}
                                    className={`text-lg py-3 rounded-lg shadow-sm transition-colors active:scale-95 flex items-center justify-center ${activeConsonant === c ? 'bg-emerald-600 text-white' : 'bg-[#2d333b] hover:bg-[#3d444d] text-slate-200'}`}>
                                    {c}
                                </button>
                            ))}
                            <button type="button" onClick={(e) => { e.preventDefault(); handleActionClick('backspace'); }}
                                className="bg-[#4d5663] hover:bg-[#5a6473] text-slate-200 flex items-center justify-center rounded-lg shadow-sm active:scale-95">
                                <Delete size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Bottom Action Row */}
                    <div className="flex gap-1.5 mt-1.5 h-12">
                        <button type="button" onClick={(e) => e.preventDefault()} className="flex-1 bg-[#1e2329] hover:bg-[#2d333b] text-slate-400 rounded-lg text-sm border border-slate-700 active:scale-95 flex items-center justify-center">?123</button>
                        <button type="button" onClick={(e) => e.preventDefault()} className="flex-1 bg-[#1e2329] hover:bg-[#2d333b] text-slate-400 rounded-lg text-sm border border-slate-700 flex justify-center items-center active:scale-95"><Globe size={18} /></button>
                        <button type="button" onClick={(e) => { e.preventDefault(); setActiveConsonant(null); }} className={`flex-[2] rounded-lg text-sm border active:scale-95 flex items-center justify-center ${activeConsonant === null ? 'bg-emerald-900/50 text-emerald-400 border-emerald-800' : 'bg-[#1e2329] hover:bg-[#2d333b] text-slate-300 border-slate-700'}`}>தமிழ்</button>
                        <button type="button" onClick={(e) => { e.preventDefault(); handleActionClick('space'); }} className="flex-[3] bg-[#4d5663] hover:bg-[#5a6473] text-slate-300 rounded-lg active:scale-95 flex items-center justify-center"></button>
                        <div className="flex flex-1 gap-1">
                            <button type="button" onClick={(e) => { e.preventDefault(); handleActionClick('left'); }} className="flex-1 bg-[#1e2329] hover:bg-[#2d333b] text-slate-300 rounded-lg flex justify-center items-center border border-slate-700 active:scale-95"><ArrowLeft size={16}/></button>
                            <button type="button" onClick={(e) => { e.preventDefault(); handleActionClick('right'); }} className="flex-1 bg-[#1e2329] hover:bg-[#2d333b] text-slate-300 rounded-lg flex justify-center items-center border border-slate-700 active:scale-95"><ArrowRight size={16}/></button>
                        </div>
                        <button type="button" onClick={(e) => { e.preventDefault(); handleActionClick('enter'); }} className="flex-[1.5] bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-lg flex justify-center items-center active:scale-95 shadow-md"><CornerDownLeft size={18} /></button>
                        <button type="button" onClick={(e) => { e.preventDefault(); setIsFocused(false); }} className="flex-1 bg-red-900/30 hover:bg-red-900/50 text-red-400 rounded-lg text-xs font-bold border border-red-900/50 active:scale-95 flex items-center justify-center">X</button>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
});
TamilInput.displayName = 'TamilInput';
