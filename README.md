# GS App Frame (GAF)

一款轻量级、类 Material Design 的纯静态前端组件库（零构建、零外部依赖）。

详情请见 https://zzcm.fun/GAF 。
开发文档位于 https://style.zzcm.fun/ 。

## 目录结构

| 目录 | 说明 |
|---|---|
| `gaf/` | GAF V3.16 核心组件库（`gaf.css`、`gaf.js`、`fonts/`） |
| `cui/` | ChatUI 衍生组件层（`cui.css`、`cui.js`，依赖 `gaf/`） |
| `V3/` | GAF V3 演示页（`Demo.html`） |
| `CUI-V3/` | ChatUI 演示页（`index.html`，版本 `3.16-1.01_release`） |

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

#### 侧边栏（`#mySidenav` / `.sidenav`）、顶栏（`#topul` / `ul.top`）与底栏（`ul.bottom`）

GAF 核心内置侧边栏、固定顶栏与底栏样式，除保留原生 HTML 写法兼容外，均支持通过 JS 声明（顶栏侧边栏按钮为可选声明项，未声明时仅显示标题）；底栏还可在任意屏幕模式下隐藏或恢复指定图标选项：

```js
GAF.sideNav({
    id: 'mySidenav', // 可选
    image: 'Demo.png', // 可选：字符串或 { src, alt, width, rounded }
    title: 'Demo',
    items: [
        { id: 'home-side', icon: 'home', text: 'Home', active: true },
        { id: 'about-side', icon: 'info', text: 'About', onClick: showAbout }
    ]
});
GAF.setSideActiveItem('#home-side'); // 切换侧边栏激活项高亮

GAF.topBar({
    id: 'topul', // 可选
    title: 'Demo',
    actions: [
        { type: 'menu' }, // 可选：声明侧边栏按钮，可与其它顶栏按钮一同配置
        { id: 'about-btn', icon: 'more_vert', liClassName: 'top-more', onClick: showAbout }
    ]
});

GAF.bottomBar([
    { id: 'message-icon', icon: 'question_answer', onClick: message },
    { id: 'people-icon', icon: 'account_circle', onClick: people },
    { id: 'settings-icon', icon: 'settings', onClick: settings }
]);

GAF.setBottomActiveItem('#people-icon');        // 切换底栏激活的绿色药丸背景（未声明时默认激活首项）
GAF.hideBottomItem('#message-icon');            // 隐藏指定底栏图标（支持元素、id/选择器、索引或数组）
GAF.showBottomItem('#message-icon');            // 恢复显示
GAF.setBottomItemHidden('li.bottom > a:first-child', true); // 按条件切换显隐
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

- 任何 `.gafalert` 弹窗出现时（无论通过 `GAF.alert()`、`alertOpen()` 还是直接显隐 DOM）都会自动在其下方新建一层独立的 `.gaf-backdrop` 遮罩，关闭时自动移除。
- 支持点击遮罩关闭、按 `Esc` 逐层关闭；侧边栏展开时打开/关闭弹窗各用独立遮罩，互不干扰。
- 旧版「在 HTML 里写 `<div class="gafalert">` + `alertOpen(id)`」的用法仍兼容（同样会自动创建独立遮罩）。

### 遮罩层（由 JS 声明，不限制数量）

```js
// 创建并立即显示一个独立遮罩
var mask1 = GAF.backdrop({
    onClick: function () { /* 点击时回调 */ }
});

// 预声明（先隐藏）并自定义层级/背景，可同时存在任意多个
var mask2 = GAF.backdrop({
    open: false,
    zIndex: 114520,
    background: 'rgba(0, 0, 0, 0.45)',
    closeOnEsc: true
});
mask2.open();
mask2.close();

GAF.closeAllBackdrops(); // 关闭所有已打开的 JS 遮罩
```

## 代码框组件（`.gaf-code`）

内置等宽横向可滚动代码块样式，可独立使用或配合 `.gaf-chatinfo` 容器使用，并支持两种工作模式：

1. **自动语法高亮与防注入转义（`gaf-code-classic="false"`）**：
   仅当元素声明 `gaf-code-classic="false"` 时启用，自动识别 HTML / CSS / JavaScript（亦可用 `data-lang="html|css|js|plain"` 显式指定），并通过纯 `Text` 节点安全构建着色片段，避免 HTML 注入与符号转义漏洞：

```html
<pre class="gaf-code" gaf-code-classic="false">
// 初始化 GAF
GAF.init({ pinnedNav: true, stickyTopbar: '#topul' });
</pre>
```

亦可通过 JS 声明或动态更新（亦支持在 `GAF.init({ codeBlocks: [...] })` 中声明，以及 `target` / `replace`、`lines`、`wrap`、`ripple`、`classic`、`tokens` 等配置）：

```js
var blk = GAF.codeBlock({
    container: '#docs', // 省略则挂载到 body；支持在 <head> 中延迟挂载
    wrap: true,         // 可选：外层包一层 .gaf-chatinfo 容器
    ripple: true,       // 可选：点击水波纹反馈
    lang: 'html',       // 可选：html | css | js | plain（默认自动识别）
    lines: [
        '<!-- GAF 核心 -->',
        '<script src="https://zzcm.fun/gaf.min.js"></script>'
    ]
});
blk.setCode('GAF.init({ pinnedNav: true });', 'js');
GAF.highlightCode(); // 或手动触发扫描所有 [gaf-code-classic="false"]
```

2. **经典兼容模式（默认，未声明 `gaf-code-classic="false"`）**：
   完全沿用 `<= 3.13` 版本的手动 `<span>` 着色（`.trip` / `.nickname` / `.text` 或 `.gaf-code-*`），不会改动现有内容：

```html
<pre class="gaf-code"><span class="trip">// 初始化 GAF</span>
<span class="nickname">GAF.init</span>(<span class="text">{ pinnedNav: true, stickyTopbar: '#topul' }</span>);</pre>
```

## 输入框组件（`GAF.input` / `GAF.gafInput`）

除沿用原生 `.gaf-field` + `.gafinput` + `input.gaf` HTML 标记外，支持通过 JS 声明创建并控制浮动标签输入框（支持 `GAF.init({ inputs: [...] })` 与 `<head>` 延迟挂载）：

```js
var field = GAF.gafInput({
    container: '#form',
    id: 'demo-input',
    label: 'Textarea',
    placeholder: 'Type something...',
    onEnter: function (value) { /* 按下回车时触发 */ }
});
field.getValue();
field.setValue('Hello');
```

## 顶栏标题与图标对齐

标题与图标**不依赖单一已固定的像素偏移**对齐，由浏览器根据字体度量自行计算：

```css
a.top > span {
    display: block;
    line-height: 1;
    text-box: trim-both cap alphabetic;   /* 把行盒裁到大写高度～基线 */
}
```

裁切后行盒恰好为大写字形带，`align-items: center` 居中后，图标字形带亦会居中，
两者共用同一条轴线。对不支持 `text-box` 的引擎（如 Firefox）有 `em` 相对量的回退：

```css
@supports not (text-box: trim-both cap alphabetic) {
    a.top > span { position: relative; top: -0.065em; }
}
```

标题文本必须包在 `<span>` 里（`<a class="top"><span>标题</span></a>`）。

若更换其他字体栈后仍需微调，可使用自定义属性覆盖，但请注意它作用于 `span`：

```css
html { --cui-topbar-title-shift: -2px; }          /* 仅 CUI 演示页生效 */
```

```js
CUI.setTitleShift(-2);   // 运行时设置，传 null 清除
CUI.measureTopBar();     // 打印计算值、字体是否加载、各元素盒子
```

## 许可证

WTFPL v2 — 见 [LICENSE](LICENSE)。
