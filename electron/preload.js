const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // We can add desktop-specific APIs here (like filesystem backup)
  isDesktop: true
});
