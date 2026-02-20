const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  send: (channel, data) => ipcRenderer.send(channel, data),
  receive: (channel, func) =>
    ipcRenderer.on(channel, (event, ...args) => func(...args)),
});

// Custom protocol listener
ipcRenderer.on("open-custom-url", (_, url) => {
  window.dispatchEvent(
    new CustomEvent("cobble-url", { detail: url })
  );
});
