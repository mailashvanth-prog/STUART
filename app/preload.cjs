const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('kitchen',{full:()=>ipcRenderer.send('full'),ring:t=>ipcRenderer.send('ring',t)})
