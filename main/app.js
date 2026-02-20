const { app, BrowserWindow, ipcMain, Menu } = require("electron");
const path = require("path");
const { autoUpdater } = require("electron-updater");

const isDev = !app.isPackaged;

let win;

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(__dirname, "../build/icon.ico"),
    width: 1400,
    height: 900,
    frame: false,
    titleBarStyle: "hidden",
    backgroundColor: "#0a0a0a",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      webviewTag: true,
    },
  });

  Menu.setApplicationMenu(null);

  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadFile(
      path.join(__dirname, "../renderer/dist/index.html")
    );
  }

  win.webContents.on("did-fail-load", (event, code, desc, url) => {
    console.log("FAILED:", code, desc, url);
  });

  win.webContents.on("did-finish-load", () => {
    console.log("Renderer finished loading.");
  });
}

/* ===== Window Controls ===== */

ipcMain.on("window:minimize", (event) => {
  BrowserWindow.fromWebContents(event.sender).minimize();
});

ipcMain.on("window:maximize", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  win.isMaximized() ? win.unmaximize() : win.maximize();
});

ipcMain.on("window:close", (event) => {
  BrowserWindow.fromWebContents(event.sender).close();
});

/* ===== App Ready ===== */

app.commandLine.appendSwitch("disable-site-isolation-trials");
app.setAsDefaultProtocolClient("cobble");

app.whenReady().then(() => {
  createWindow();

  if (!isDev) {
    autoUpdater.checkForUpdatesAndNotify();
  }
});

app.on("open-url", (event, url) => {
  event.preventDefault();
  if (win) {
    win.webContents.send("open-custom-url", url);
  }
});
