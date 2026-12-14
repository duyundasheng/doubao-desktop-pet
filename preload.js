const { contextBridge, ipcRenderer } = require('electron');

// 只暴露渲染进程需要的安全接口
contextBridge.exposeInMainWorld('petAPI', {
  // 拖拽窗口：传入鼠标的屏幕坐标
  dragStart: (x, y) => ipcRenderer.send('drag-start', { x, y }),
  dragMove: (x, y) => ipcRenderer.send('drag-move', { x, y }),
  dragEnd: () => ipcRenderer.send('drag-end'),

  // 弹出右键菜单
  showMenu: () => ipcRenderer.send('show-menu'),

  // 主进程菜单里的「睡觉 / 唤醒」
  onToggleSleep: (callback) => {
    ipcRenderer.on('toggle-sleep', () => callback());
  }
});
