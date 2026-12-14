# 自定义宠物形象

把你自己喜欢的卡通动物动图（GIF）或图片放到这个目录，就可以更换桌面宠物的形象。

## 使用方法

1. 把你准备好的 GIF（例如 `cat.gif`）放进本目录。
2. 打开 `index.html`，把 `<canvas>` 那一行替换为：

```html
<img id="pet" src="assets/cat.gif" alt="宠物" />
```

3. 同步修改 `style.css` 中 `#pet` 的宽高，让图片显示完整。
4. 重新打包（`npm run dist`）即可。

> 提示：GIF 推荐使用透明背景、尺寸约 200×200 的素材，效果最佳。
> 请使用你拥有版权或可商用的素材（例如 CC0 授权、自绘，或 kenney.nl / opengameart.org 上的免费素材）。
