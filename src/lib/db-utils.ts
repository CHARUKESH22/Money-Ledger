import path from 'path';

export function getDatabasePath(): string {
    const dbUrl = process.env.DATABASE_URL;
    
    if (dbUrl && dbUrl.startsWith('file:')) {
        let p = dbUrl.replace('file:', '');
        
        // If it's an absolute path (common in Windows production via Electron)
        if (path.isAbsolute(p)) {
            return p;
        }
        
        // Otherwise, resolve relative to current working directory
        return path.resolve(process.cwd(), 'prisma', p.replace('./', ''));
    }
    
    // Fallback for development
    return path.join(process.cwd(), 'prisma', 'database.sqlite');
}
