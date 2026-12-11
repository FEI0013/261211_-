# Third-party sources and notices

## RuoYi reference snapshots

Copyright (c) 2018 RuoYi. MIT License. Upstream: https://github.com/yangzongzhuan/RuoYi, commit `d6708994364bfbb472c96380d6129e24303b3228`.

The HTML and Java comparison sources under `references/ruoyi` retain the upstream license at `references/ruoyi/LICENSE`. `SOURCE_MANIFEST.json` identifies each source and its local checksum. They are displayed as text and are not executed. React behavior is implemented separately with the libraries below. No RuoYi branding or theme is used as the application design.

## Runtime libraries

| Library | Use | Package license |
| --- | --- | --- |
| React / React DOM 18.3.1 | React rendering | MIT |
| @glideapps/glide-data-grid 6.0.3 | Canvas data grid, selection, drag-fill | MIT |
| ExcelJS 4.4.0 | XLSX import/export | MIT |
| Apache ECharts 6.1.0 | Lazy-loaded report chart engine | Apache-2.0 |
| ZRender 6.1.0 | ECharts rendering | BSD-3-Clause |
| @tiptap/react, pm, starter-kit and extensions 3.35.0 | Rich text editing | MIT |
| DOMPurify 3.5.0 | HTML sanitization | MPL-2.0 OR Apache-2.0 |
| lucide-react | Icons | ISC |
| lodash | Glide dependency | MIT |
| marked | Existing grid dependency | MIT |
| react-responsive-carousel | Existing grid dependency | MIT |

License declarations and copied license/notice files for the prior production baseline are archived under `licenses/` and `licenses/dependencies.json`. The official X6 examples' additional direct packages are listed with their license files in `licenses/x6-official-examples/`; the complete installed dependency graph is pinned by `pnpm-lock.yaml` and each package retains its upstream license. Individual files retain their original copyright and terms; dual-license expressions are preserved.

The project uses Vite, TypeScript, tsx and Playwright as development/build/test tools. Their packages retain their own upstream license files in the installed dependencies.

## Map data

The local China GeoJSON is pinned to Apache ECharts 4.9.0, map/json/china.json, under Apache-2.0. Its source URL and SHA-256 are in src/assets/maps/SOURCE.json; the upstream license is preserved in licenses/echarts-map@4.9.0/LICENSE. It is fixed demonstration data, including 34 province-level features, and is not fetched or updated at runtime. The old chart runtime is not bundled.

ECharts LICENSE, NOTICE and its bundled d3 notice/license, plus ZRender LICENSE, are copied under licenses/. Run node scripts/archive-report-licenses.mjs after installing the pinned report packages to regenerate their inventory and the local map checksum.

## Local icon assets

Font Awesome 4.7.0 by Dave Gandy (https://fontawesome.com/v4/license/): unmodified WOFF2 font under SIL OFL 1.1, CSS character metadata under MIT. Notices, font license and CSS license are in licenses/font-awesome@4.7.0. Brand icons retain their owners' rights.

Glyphicons Halflings (https://glyphicons.com/) are the unchanged font bundled with Bootstrap 3.4.1, whose MIT package license and Glyphicons notice are preserved in licenses/bootstrap-glyphicons@3.4.1. The official Bootstrap documentation makes its bundled glyphs available free of cost and requests a link back where possible: https://getbootstrap.com/docs/3.4/components/#glyphicons .

The source CSS is archived only as generation input in references/icon-libraries and is never executed. No Bootstrap JS or global styles enter the runtime. src/assets/icons/SOURCE.json records pinned npm tarballs, integrity values and local font/CSS hashes. The source archive includes the font binaries and derived whitelist; production does not call a font CDN.

- AntV X6 3.1.7 — MIT，Copyright (c) 2021-2025 Alipay.inc；许可证：`licenses/antv-x6-MIT.txt`；https://github.com/antvis/X6 。

## AntV X6 official examples

Official website examples, examples application source and sample data are copied from `antvis/X6` tag `v3.1.7`, commit `172e9df9c42591c685434b5fa78dbfb37db901ac`, under MIT. Their original source files and license are retained in `src/vendor/antv-x6-v3.1.7/`; file SHA-256 values are in `SOURCE.json`. Additional example dependencies include ELK.js 0.8.2, licensed EPL-2.0; see `licenses/x6-official-examples/`. Some official examples reference remote images or fonts and therefore require network access for those assets.
