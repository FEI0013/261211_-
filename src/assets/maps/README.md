# 示例地图

china.json 固定采用 Apache ECharts 4.9.0 的 map/json/china.json（34 个省级要素，含台湾、香港、澳门），使用原始压缩 GeoJSON 格式，按需交给 ECharts 解码。不执行旧版 ECharts 插件。

上游：https://github.com/apache/echarts/blob/4.9.0/map/json/china.json 。Apache-2.0 许可证保留在 licenses/echarts-map@4.9.0/LICENSE，来源与本地 SHA-256 见 SOURCE.json。这是固定版本的示例数据，不会在线更新。

地图不写死在公共组件内。业务通过 ReportChart 的 maps 配置传入命名 GeoJSON，option.series[].map 使用相同名称；名称应包含业务/版本以避免全局注册冲突。商业业务需要的新地理数据由模块适配器提供并保留来源与授权。
