[在线体验](https://ytkz.tech/hdr)

# HDRify - HDR 图像处理工具

一个基于 WebGL 的高动态范围 (HDR) 图像处理工具，可以将普通图片转换为具有 HDR 效果的图像。

## 功能特性

- 🎨 **实时 HDR 处理** - 使用 WebGL 着色器实现高性能图像处理
- 🎛️ **多参数调节** - 支持曝光度、伽马值、饱和度、对比度调节
- 📱 **响应式设计** - 适配各种屏幕尺寸
- 🖱️ **拖拽上传** - 支持拖拽文件上传
- ⌨️ **快捷键支持** - 提供便捷的键盘操作
- 💾 **一键下载** - 处理完成后可直接下载结果

## 技术栈

- **前端**: HTML5, CSS3, JavaScript (ES6+)
- **图形处理**: WebGL, GLSL 着色器
- **色调映射**: ACES Tone Mapping, Reinhard Tone Mapping
- **图像格式**: 支持 JPG, PNG, WebP

## 使用方法

### 1. 打开应用
直接在浏览器中打开 `index.html` 文件

### 2. 上传图片
- 点击上传区域选择图片
- 或直接拖拽图片到上传区域
- 支持 JPG, PNG, WebP 格式

### 3. 调节参数
- **曝光度** (-3 到 3): 控制图像整体亮度
- **伽马值** (0.1 到 3): 调节中间调对比度
- **饱和度** (0 到 2): 控制颜色饱和度
- **对比度** (0 到 2): 调节明暗对比

### 4. 下载结果
点击"下载 HDR 图片"按钮保存处理后的图像

## 快捷键

- `Ctrl + O`: 打开图片
- `Ctrl + S`: 保存图片
- `Ctrl + R`: 重置所有参数

## 技术原理

### HDR 处理流程

1. **图像加载**: 将图片加载到 WebGL 纹理
2. **曝光调节**: 使用 `color.rgb *= pow(2.0, exposure)` 调节曝光
3. **对比度处理**: 通过 `(color.rgb - 0.5) * contrast + 0.5` 调节对比度
4. **饱和度调节**: RGB 转 HSV，调节饱和度后转回 RGB
5. **色调映射**: 使用 ACES 色调映射算法压缩动态范围
6. **伽马校正**: 应用伽马曲线 `pow(color.rgb, vec3(1.0 / gamma))`

### ACES 色调映射

```glsl
vec3 acesToneMapping(vec3 color) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
}
```

## 浏览器兼容性

- Chrome 56+
- Firefox 51+
- Safari 10+
- Edge 79+

需要浏览器支持 WebGL 1.0

## 项目结构

```
hdr-img/
├── index.html          # 主页面
├── app.js             # 应用程序逻辑
├── hdr-processor.js   # WebGL HDR 处理核心
└── README.md          # 项目说明
```

## 开发说明

### 本地运行

由于浏览器的安全策略，建议使用本地服务器运行：

```bash
# 使用 Python
python -m http.server 8000

# 使用 Node.js
npx serve .

# 使用 PHP
php -S localhost:8000
```

然后访问 `http://localhost:8000`

### 自定义开发

1. **修改着色器**: 编辑 `hdr-processor.js` 中的 `fragmentShaderSource`
2. **添加滤镜**: 在着色器中添加新的图像处理算法
3. **UI 定制**: 修改 `index.html` 和 CSS 样式

## 性能优化

- 使用 WebGL 进行 GPU 加速处理
- 实时参数调节，无需重新上传
- 优化的着色器代码，减少计算开销
- 支持大尺寸图像处理

## 许可证

MIT License - 可自由使用、修改和分发

## 贡献

欢迎提交 Issue 和 Pull Request！

## 致谢

本项目参考了以下开源项目：
- [szimek/webgl-hdr](https://github.com/szimek/webgl-hdr)
- [mpetroff/webhdr](https://github.com/mpetroff/webhdr)
- [enkimute/hdrpng.js](https://enkimute.github.io/hdrpng.js/)

---

**享受 HDR 图像处理的乐趣！** 🎨✨