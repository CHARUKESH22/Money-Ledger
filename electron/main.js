const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { fork } = require('child_process');
const http = require('http');
const fs = require('fs');

const PORT = 3000;

let mainWindow = null;
let serverProcess = null;

function waitForServer(url, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    const check = () => {
      const request = http.get(url, (response) => {
        response.resume();
        if (response.statusCode === 200) {
          resolve();
        } else {
          if (Date.now() - start >= timeout) {
            reject(new Error('Next.js server returned ' + response.statusCode));
          } else {
            setTimeout(check, 500);
          }
        }
      });

      request.on('error', () => {
        if (Date.now() - start >= timeout) {
          reject(new Error('Next.js server failed to start.'));
        } else {
          setTimeout(check, 300);
        }
      });

      request.setTimeout(1000, () => {
        request.destroy();
      });
    };

    check();
  });
}

async function startProductionServer() {
  let serverPath = path.join(
    process.resourcesPath,
    'app.asar.unpacked',
    '.next',
    'standalone',
    'server.js'
  );

  if (!fs.existsSync(serverPath)) {
    serverPath = path.join(
      process.resourcesPath,
      'app',
      '.next',
      'standalone',
      'server.js'
    );
  }

  console.log('Next.js server path:', serverPath);

  if (!fs.existsSync(serverPath)) {
    throw new Error(
      `Next.js standalone server not found:\n${serverPath}`
    );
  }

  const userDataPath = app.getPath('userData');
  const dbDestPath = path.join(userDataPath, 'database.sqlite');
  
  if (!fs.existsSync(dbDestPath)) {
    console.log('Copying bundled database to user data directory...');
    let dbSrcPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'prisma', 'database.sqlite');
    if (!fs.existsSync(dbSrcPath)) {
      dbSrcPath = path.join(process.resourcesPath, 'app', 'prisma', 'database.sqlite');
    }
    if (fs.existsSync(dbSrcPath)) {
      fs.copyFileSync(dbSrcPath, dbDestPath);
    } else {
      console.warn('Bundled database not found at:', dbSrcPath);
    }
  }

  const logPath = path.join(userDataPath, 'nextjs-server.log');
  const logFd = fs.openSync(logPath, 'a');

  serverProcess = fork(serverPath, [], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(PORT),
      HOSTNAME: '127.0.0.1',
      DATABASE_URL: `file:${dbDestPath}`,
    },
    stdio: ['ignore', logFd, logFd, 'ipc'],
  });

  await waitForServer(`http://127.0.0.1:${PORT}/api/auth/status`);
}

async function startDevelopmentServer() {
  const next = require('next');

  const nextApp = next({
    dev: true,
    dir: path.join(__dirname, '..'),
  });

  const handle = nextApp.getRequestHandler();

  await nextApp.prepare();

  await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      handle(req, res);
    });

    server.once('error', reject);

    server.listen(PORT, '127.0.0.1', () => {
      console.log(
        `Next.js development server: http://127.0.0.1:${PORT}`
      );
      resolve();
    });
  });
}

async function createWindow() {
  try {
    mainWindow = new BrowserWindow({
      width: 1280,
      height: 800,
      minWidth: 1000,
      minHeight: 650,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: false,
        contextIsolation: true,
      },
      show: false,
    });

    mainWindow.maximize();

    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });

    if (app.isPackaged) {
      console.log('Starting packaged production application...');
      await startProductionServer();
    } else {
      console.log('Starting development application...');
      await startDevelopmentServer();
    }

    await mainWindow.loadURL(
      `http://127.0.0.1:${PORT}/dashboard`
    );

    if (!app.isPackaged) {
      mainWindow.webContents.openDevTools();
    }
  } catch (error) {
    console.error('Application startup error:', error);

    dialog.showErrorBox(
      'Money Ledger',
      error.message || String(error)
    );

    app.quit();
  }
}

app.whenReady().then(createWindow);

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    serverProcess.kill();
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});