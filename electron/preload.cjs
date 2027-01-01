const { contextBridge, ipcRenderer } = require('electron');
const ecouter = canal => f => { ipcRenderer.on(canal, (_e, v) => f(v)); };
contextBridge.exposeInMainWorld('bureauAnijos', {
  lire: nom => ipcRenderer.sendSync('lire', nom),
  ecrire: (nom, valeur) => ipcRenderer.sendSync('ecrire', nom, valeur),
  zoom: z => ipcRenderer.invoke('zoom', z),
  pleinEcran: oui => ipcRenderer.invoke('plein-ecran', oui),
  surPleinEcran: ecouter('plein-ecran'),
  infos: () => ipcRenderer.invoke('infos'),
  quitter: () => ipcRenderer.invoke('quitter'),
  maj: { etat: () => ipcRenderer.invoke('maj-etat'), chercher: () => ipcRenderer.invoke('maj-chercher'), telecharger: () => ipcRenderer.invoke('maj-telecharger'), installer: () => ipcRenderer.invoke('maj-installer'), surEtat: ecouter('maj') }
});
