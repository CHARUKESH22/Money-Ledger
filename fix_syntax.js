const fs = require('fs');

const files = [
    'src/app/bills/page.tsx', 
    'src/app/settings/page.tsx', 
    'src/app/bills/history/page.tsx', 
    'src/app/customers/[id]/page.tsx', 
    'src/app/customers/page.tsx', 
    'src/app/ledger/page.tsx'
];

files.forEach(f => {
    let content = fs.readFileSync(f, 'utf8');
    content = content.replace(/= \/>/g, '=>');
    content = content.replace(/" \/ \/>/g, '" />');
    content = content.replace(/" \/>\s*\/>/g, '" />');
    fs.writeFileSync(f, content);
    console.log('Fixed ' + f);
});
