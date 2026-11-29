const fs = require('fs');
const path = require('path');

function resolveSymlinks(dir) {
  if (!fs.existsSync(dir)) return;
  
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    try {
      const stats = fs.lstatSync(fullPath);
      
      if (stats.isSymbolicLink()) {
        console.log('Resolving symlink:', fullPath);
        try {
          const target = fs.realpathSync(fullPath);
          fs.unlinkSync(fullPath);
          
          if (fs.existsSync(target)) {
            const targetStats = fs.statSync(target);
            if (targetStats.isDirectory()) {
              fs.cpSync(target, fullPath, { recursive: true });
            } else {
              fs.copyFileSync(target, fullPath);
            }
          }
        } catch (e) {
          console.error('Failed to resolve symlink:', fullPath, e.message);
          // If symlink target is missing, just remove broken symlink
          try { fs.unlinkSync(fullPath); } catch (_) {}
        }
      } else if (stats.isDirectory()) {
        resolveSymlinks(fullPath);
      }
    } catch (err) {
      console.error('Error checking file:', fullPath, err.message);
    }
  }
}

resolveSymlinks(path.join(__dirname, '.next', 'standalone'));

// Copy root .env if it exists
const envSrc = path.join(__dirname, '.env');
const envDest = path.join(__dirname, '.next', 'standalone', '.env');
if (fs.existsSync(envSrc)) {
  console.log('Copying .env to standalone...');
  try {
    if (fs.existsSync(envDest)) fs.unlinkSync(envDest);
    fs.copyFileSync(envSrc, envDest);
  } catch (e) {
    console.error('Failed to copy .env:', e.message);
  }
}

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

