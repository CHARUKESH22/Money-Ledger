const fs = require('fs');
const path = require('path');

const files = [
    'src/app/settings/page.tsx',
    'src/app/bills/page.tsx',
    'src/app/bills/history/page.tsx',
    'src/app/customers/page.tsx',
    'src/app/customers/[id]/page.tsx',
    'src/app/ledger/page.tsx'
];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    
    // Add imports if they don't exist
    if (!content.includes('TamilInput')) {
        const importStatement = "import { TamilInput } from '@/components/TamilInput';\nimport { TamilTextarea } from '@/components/TamilTextarea';\n";
        // insert after first import
        content = content.replace(/(import .*;\n)/, `$1${importStatement}`);
    }

    // Regex to match <input type="text" ... /> or <input ... type="text" ... />
    // Also matching <input type="number" ... /> ? Actually we can just match any <input that doesn't have type="file" or type="color" or type="checkbox"
    
    // Let's specifically target text inputs that should have transliteration.
    // In our app, inputs are mostly <input type="text" or <input type="number".
    // For type="number", maybe we want to disable transliteration? Yes, disable it.
    // But react-transliterate might throw errors if type="number" is passed to renderComponent when value is string? 
    // Actually `react-transliterate` works best for text. So let's only replace `<input type="text"` and `<textarea` and `<input ` (if no type is specified, defaults to text).
    
    let modified = false;

    const inputRegex = /<input\s+([^>]*type="text"[^>]*)>/g;
    content = content.replace(inputRegex, (match, p1) => {
        modified = true;
        // Check if it's a path input
        if (p1.includes('name="billsPath"') || p1.includes('name="ledgerPath"') || p1.includes('name="customersPath"') || p1.includes('name="backupPath"')) {
            return `<TamilInput ${p1} disableTransliteration={true} />`;
        }
        return `<TamilInput ${p1} />`;
    });

    const inputRegex2 = /<input\s+([^>]*placeholder="[^"]*"[^>]*)>/g;
    content = content.replace(inputRegex2, (match, p1) => {
        if (!match.includes('type="') || match.includes('type="text"')) {
            modified = true;
            return `<TamilInput ${p1} />`;
        }
        return match;
    });
    
    const inputWithoutType = /<input\s+(?![^>]*type=)([^>]*)>/g;
    content = content.replace(inputWithoutType, (match, p1) => {
        modified = true;
        return `<TamilInput ${p1} />`;
    });

    const textareaRegex = /<textarea\s+([^>]*)>/g;
    content = content.replace(textareaRegex, (match, p1) => {
        modified = true;
        return `<TamilTextarea ${p1} />`;
    });

    if (modified) {
        // Also fix self closing tags if they lost their closing '/'
        content = content.replace(/<TamilInput\s+([^>]*[^\/])>/g, '<TamilInput $1 />');
        content = content.replace(/<TamilTextarea\s+([^>]*[^\/])>/g, '<TamilTextarea $1 />');
        
        fs.writeFileSync(file, content);
        console.log(`Updated ${file}`);
    }
});
