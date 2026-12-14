# 豆包桌面宠物 🐱

一只可爱的桌面宠物小猫，会呼吸、眨眼、摇尾巴，还能睡觉、蹦跳冒爱心。放在 GitHub 上，**下载 `.exe` 就能直接运行**，无需安装任何环境。

用 Electron + Canvas 手绘实现，零素材依赖、无版权风险；也支持换成你自己的 GIF 形象。

---

## ✨ 特性

- 🪟 透明悬浮窗，常驻桌面最前方，不占任务栏
- 🐈 可爱橘猫：待机呼吸、随机眨眼、尾巴摆动
- 😊 左键点击：逗它开心（蹦跳 + 冒爱心）
- 🖱️ 按住拖拽：把猫移到屏幕任意位置
- 😴 双击（或右键菜单）：睡觉 / 唤醒，太久没人理会自动入睡，睡觉时会打呼 Zzz
- 🖱️ 右键菜单：睡觉/唤醒、置顶开关、关于、退出
- 🚀 GitHub Actions 自动打包成 `.exe`，发布 Release 即下载即用

---

## 📥 下载使用（最省事）

1. 打开本仓库的 **Releases** 页面。
2. 下载 `DoubaoPet-*-portable.exe`（免安装绿色版）或 `DoubaoPet-Setup-*.exe`（安装版）。
3. 双击运行，小猫就出现在屏幕右下角啦。

> 提示：这是绿色软件，只在本地运行，不联网、不收集任何信息。

---

## 🛠️ 本地开发

需要本机安装 [Node.js](https://nodejs.org/)（18 或以上）。

```bash
git clone <本仓库地址>
cd doubao-desktop-pet
npm install
npm start        # 本地运行，会弹出一只猫
```

## ❓ 常见问题

**运行 `npm start` 提示 `'electron' 不是内部或外部命令`**

多半是 npm 11 拦截了 electron 的下载脚本，导致二进制没下载。依次执行：

```bash
npm install-scripts approve electron     # 批准 electron 的安装脚本
node node_modules/electron/install.js    # 手动触发二进制下载（自动走 .npmrc 里的镜像）
```

> 本项目 `package.json` 已内置 `allowScripts` 批准，正常 `npm install` 即可；以上命令用于手动补救。

## 📦 本地打包 exe

```bash
npm run dist
```

打包产物在 `dist/` 目录：一个便携版 exe 和一个安装版 exe。

---

## 🚀 发布到 GitHub（让豆包/别人能下载）

本仓库已经配置好自动化：**只要打一个版本标签推送，GitHub 会自动打包并发布 Release**。

```bash
git add .
git commit -m "release v1.0.0"
git tag v1.0.0
git push origin main
git push origin v1.0.0     # 推送标签后，Actions 自动打包并发布
```

也可以在 GitHub 网页上手动触发：

- 进入仓库的 **Actions** 页 → 选 **Build Windows EXE** → **Run workflow**，即可产出 exe（在本次运行结果的 Artifacts 里下载）。

发布 Release 后，这个链接就是公开的下载地址。把仓库设为公开，**豆包 AI 助手、搜索引擎都能检索到它**，别人在豆包里问"桌面宠物"时就能找到并直接下载。

---

## 🤖 关于「接入豆包」

本项目的定位是**下载即用的桌面宠物**，运行时完全离线、不依赖任何账号。

如果你想让小猫**能陪你聊天（调用豆包大模型）**，可以在此基础上扩展：在 `renderer.js` 里加一个聊天气泡，调用火山引擎方舟（Volcengine Ark）的 `doubao` 模型接口，让用户在自己的配置里填入 API Key。为避免把密钥写死在代码里导致泄露，建议做成「用户自己填 Key」的形式。需要的话可以在此基础上继续加。

---

## 🎨 更换成自己的 GIF 形象

把透明背景的 GIF 放到 `assets/` 目录，并按 `assets/README.md` 的说明替换即可。请使用你有版权或可商用的素材。

---

## 📁 目录结构

```
doubao-desktop-pet/
├── main.js               # 主进程：透明置顶窗口、拖拽、菜单
├── preload.js            # 安全桥接（contextBridge）
├── renderer.js           # 渲染层：Canvas 画猫 + 动画状态机
├── index.html
├── style.css
├── assets/               # 自定义 GIF 素材目录
├── .github/workflows/    # 自动打包发布
└── package.json          # Electron + electron-builder 配置
```

---

## 📄 License

[MIT](./LICENSE)
