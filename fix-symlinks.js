const fs = require('fs');
const path = require('path');

function resolveSymlinks(dir) {
  if (!fs.existsSync(dir)) return;
  
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stats = fs.lstatSync(fullPath);
    
    if (stats.isSymbolicLink()) {
      console.log('Resolving symlink:', fullPath);
      try {
        const target = fs.realpathSync(fullPath);
        fs.unlinkSync(fullPath);
        
        const targetStats = fs.statSync(target);
        if (targetStats.isDirectory()) {
          fs.cpSync(target, fullPath, { recursive: true });
        } else {
          fs.copyFileSync(target, fullPath);
        }
      } catch (e) {
        console.error('Failed to resolve symlink:', fullPath, e);
      }
    } else if (stats.isDirectory()) {
      resolveSymlinks(fullPath);
    }
  }
}

resolveSymlinks(path.join(__dirname, '.next', 'standalone'));

// Next.js standalone mode doesn't copy static assets automatically.
// We must copy them so the standalone server can serve them in Electron.
const staticSrc = path.join(__dirname, '.next', 'static');
const staticDest = path.join(__dirname, '.next', 'standalone', '.next', 'static');
if (fs.existsSync(staticSrc)) {
  console.log('Copying static assets to standalone...');
  fs.cpSync(staticSrc, staticDest, { recursive: true });
}

const publicSrc = path.join(__dirname, 'public');
const publicDest = path.join(__dirname, '.next', 'standalone', 'public');
if (fs.existsSync(publicSrc)) {
  console.log('Copying public assets to standalone...');
  fs.cpSync(publicSrc, publicDest, { recursive: true });
}
