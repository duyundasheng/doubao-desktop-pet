const { app, BrowserWindow, ipcMain, Menu, dialog, screen } = require('electron');
const path = require('path');

const PET_WIDTH = 260;
const PET_HEIGHT = 220;

let win = null;
let isOnTop = true;

// 拖拽时的偏移量（鼠标屏幕坐标 - 窗口左上角坐标）
let dragOffset = null;

function createWindow() {
  win = new BrowserWindow({
    width: PET_WIDTH,
    height: PET_HEIGHT,
    useContentSize: true,
    frame: false,            // 无边框
    transparent: true,       // 透明背景，只显示宠物本体
    resizable: false,
    movable: true,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    hasShadow: false,        // 去掉窗口阴影，避免透明窗周围一圈黑影
    alwaysOnTop: true,       // 置顶，宠物始终悬浮在最前面
    skipTaskbar: true,       // 不在任务栏显示
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false // 后台时不节流，保证动画一直流畅
    }
  });

  win.loadFile('index.html');

  // 置顶层级：screen-saver 能保持在多数窗口之上
  win.setAlwaysOnTop(true, 'screen-saver');

  // 初始位置：屏幕右下角附近
  const { workArea } = screen.getPrimaryDisplay();
  const x = workArea.x + workArea.width - PET_WIDTH - 40;
  const y = workArea.y + workArea.height - PET_HEIGHT - 20;
  win.setPosition(Math.max(workArea.x, x), Math.max(workArea.y, y));

  // 防止被意外最小化
  win.on('minimize', () => win.restore());

  win.on('closed', () => {
    win = null;
  });
}

// ---------- 拖拽：让窗口跟随鼠标移动 ----------
ipcMain.on('drag-start', (_e, pos) => {
  if (!win) return;
  const [wx, wy] = win.getPosition();
  dragOffset = { dx: pos.x - wx, dy: pos.y - wy };
});

ipcMain.on('drag-move', (_e, pos) => {
  if (!win || !dragOffset) return;
  win.setPosition(Math.round(pos.x - dragOffset.dx), Math.round(pos.y - dragOffset.dy));
});

ipcMain.on('drag-end', () => {
  dragOffset = null;
});

// ---------- 右键菜单 ----------
function buildMenu() {
  return Menu.buildFromTemplate([
    {
      label: '睡觉 / 唤醒',
      click: () => {
        if (win) win.webContents.send('toggle-sleep');
      }
    },
    {
      label: isOnTop ? '取消置顶' : '置顶显示',
      click: () => {
        isOnTop = !isOnTop;
        if (win) win.setAlwaysOnTop(isOnTop, 'screen-saver');
      }
    },
    { type: 'separator' },
    {
      label: '关于豆包桌面宠物',
      click: () => {
        dialog.showMessageBox({
          type: 'info',
          title: '关于',
          message: '豆包桌面宠物 v1.0.0',
          detail: '一只可爱的桌面小猫。\n\n· 左键点击：逗它开心\n· 拖拽：移动位置\n· 双击：睡觉 / 唤醒\n· 右键：菜单\n\n可在 assets 目录放入自己的 GIF 素材来更换形象。'
        });
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => app.quit()
    }
  ]);
}

ipcMain.on('show-menu', () => {
  if (!win) return;
  buildMenu().popup({ window: win });
});

// ---------- 应用生命周期 ----------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  // 已经有一个实例在运行，直接退出，避免屏幕上出现两只猫
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      win.show();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
