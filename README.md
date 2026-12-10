# GS App Frame (GAF)

一款轻量级、类 Material Design 的纯静态前端组件库（零构建、零外部依赖）。

详情请见 https://zzcm.fun/GAF 。

## 目录结构

| 目录 | 说明 |
|---|---|
| `gaf/` | GAF V3.12 核心组件库（`gaf.css`、`gaf.js`、`fonts/`） |
| `cui/` | ChatUI 衍生组件层（`cui.css`、`cui.js`，依赖 `gaf/`） |
| `V3/` | GAF V3 演示页（`Demo.html`） |
| `CUI-V3/` | ChatUI 演示页（`index.html`，版本 `3.12-1.00_release`） |

## 使用方式

### 仅使用 GAF 核心

```html
<link rel="stylesheet" href="gaf/gaf.css">
<script src="gaf/gaf.js"></script>
<script>
    GAF.init({
        pinnedNav: true,        // 可选：宽屏下固定展开侧边栏（默认 false）
        stickyTopbar: '#topul'  // 可选：滚动时为顶栏自动上色（默认 false）
    });
</script>
```

### 使用 ChatUI（基于 GAF）

```html
<link rel="stylesheet" href="gaf/gaf.css">
<link rel="stylesheet" href="cui/cui.css">
<script src="gaf/gaf.js"></script>
<script src="cui/cui.js"></script>
<script>
    CUI.init({
        wideMode: true          // 可选：启用 >=680px 双栏大屏模式（默认 false，须显式声明）
    });
</script>
```

## 弹窗（由 JS 创建，页面无需任何 alert 标记）

```js
// 最简：只给一段文字
GAF.alert('出错了');

// 完整：标题 / 纯文本 / 按钮 / 关闭回调
GAF.alert({
    title: '关于',
    text: '纯文本内容',
    buttons: [{ text: '关闭' }],
    onClose: function () { /* 关闭后执行 */ }
});

// 富文本用 html（仅接受可信内容）
GAF.alert({ title: '关于', html: '由 <a href="#">初墨</a> 开发' });

// 返回控制器，可主动关闭
var dialog = GAF.alert({ title: '提示', text: '...' });
dialog.close();
```

- 遮罩层 `#alertground` 与弹窗 DOM 都在首次调用时由 JS 创建，关闭后自动移除。
- 支持点击遮罩关闭、按 `Esc` 关闭；侧边栏展开时关闭弹窗会保留侧栏遮罩。
- 旧版「在 HTML 里写 `<div class="gafalert">` + `alertOpen(id)`」的用法仍兼容。

## 顶栏标题的垂直微调

标题字体（Google Sans）在行盒内的位置比 Material 图标低约 1.5px，CUI 用自定义属性补偿：

```css
html { --cui-topbar-title-shift: -1.5px; }   /* 默认值，可覆盖 */
```

想在自己的字体栈上校准，可在控制台临时改：

```js
document.documentElement.style.setProperty('--cui-topbar-title-shift', '-3px');
CUI.measureTopBar();   // 打印真实计算值、字体是否加载、各元素盒子
```

注意 `a` 上有 `transition: all 0.3s linear`，改完要等约 0.3s 才会看到位移。

## 许可证

WTFPL v2 — 见 [LICENSE](LICENSE)。
