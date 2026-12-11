# 若依官方参考源码

来源：[yangzongzhuan/RuoYi](https://github.com/yangzongzhuan/RuoYi)，固定提交 `d6708994364bfbb472c96380d6129e24303b3228`，MIT，Copyright (c) 2018 RuoYi。完整许可证保留在本目录 `LICENSE`。

包含表单 21 个 HTML、表格 32 个 HTML、弹窗 9 个 HTML（含辅助窗口）、操作 5 个 HTML（含辅助窗口）、报表 4 个 HTML、图标 2 个 HTML，以及对应的 6 个 Java 示例控制器，共 79 个源码文件。`SOURCE_MANIFEST.json` 逐文件列出固定版本来源 URL 和本地 SHA-256。

这些文件用于源码对照、功能映射和页面中的源码查看，不作为 React 运行时代码。当前工程没有复制或运行完整若依 Java 后端，也没有带入若依 Bootstrap/jQuery/layer 插件与主题。React 组件的实现、接口与可运行示例分别在 `src/components`、`src/adapters`、`src/examples`。

具体迁移范围与差异见 `docs/FEATURE_PARITY.md`。操作、报表、图标均已实现 React 示例。图标字体的独立来源和许可见 src/assets/icons/SOURCE.json。地图来自 Apache ECharts 固定版本，来源和许可在 src/assets/maps/SOURCE.json，未混入若依参考文件清单。
