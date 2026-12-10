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

## 许可证

WTFPL v2 — 见 [LICENSE](LICENSE)。
