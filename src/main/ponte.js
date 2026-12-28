const { contextBridge, ipcRenderer } = require('electron'); const ouve = c => f => ipcRenderer.on(c, (_, d) => f(d));
contextBridge.exposeInMainWorld('onion', { acao: (n, d) => ipcRenderer.invoke('acao', n, d), visao: ouve('visao'), controle: ouve('controle'), pagina: ouve('pagina'), diz: ouve('diz'), aviso: ouve('aviso'), limpa: ouve('limpa'), acabou: () => ipcRenderer.send('aviso-acabou') });
