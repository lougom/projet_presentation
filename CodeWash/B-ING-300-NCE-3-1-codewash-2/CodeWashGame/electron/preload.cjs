// Bridge between the game page and the desktop app. contextIsolation stays on: the page only gets
// the functions listed here, never Node or Electron itself.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("codewashDesktop", {
  // Bug report (TD-23): a JPEG capture of the game window, as a data URL (see src/utils/screenCapture.js).
  captureScreen: () => ipcRenderer.invoke("bug-report:capture-screen"),
});
