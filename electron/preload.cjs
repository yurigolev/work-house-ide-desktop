// Preload: безопасно прокидывает в renderer минимальный API.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('agentic', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
});
