import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sources = [
  { pack:'fa', name:'font-awesome', version:'4.7.0', css:'css/font-awesome.css', font:'fonts/fontawesome-webfont.woff2', prefix:'fa', output:'fontawesome.woff2' },
  { pack:'glyphicon', name:'bootstrap', version:'3.4.1', css:'dist/css/bootstrap.css', font:'dist/fonts/glyphicons-halflings-regular.woff2', prefix:'glyphicon', output:'glyphicons.woff2' },
];
const keywords = { user:'用户 人员 账号', users:'用户 团队 群组', home:'首页 主页', search:'搜索 查询', check:'勾选 选择 确认', ok:'确认 成功 勾选', times:'关闭 取消 删除', remove:'关闭 移除 删除', plus:'新增 添加 加号', minus:'减少 删除 减号', save:'保存 磁盘', 'floppy-disk':'保存 磁盘', trash:'删除 回收站', 'trash-o':'删除 回收站', edit:'编辑 修改', pencil:'编辑 修改', download:'下载 导出', upload:'上传 导入', file:'文件 文档', folder:'文件夹 目录', heart:'喜欢 收藏 爱心', star:'星星 收藏', cog:'设置 配置 齿轮', lock:'锁 权限 安全', unlock:'解锁 权限', calendar:'日历 日期', clock:'时间 时钟', 'clock-o':'时间 时钟', time:'时间 时钟', bell:'通知 消息 铃铛', envelope:'邮件 信封 消息', image:'图片 照片', picture:'图片 照片', 'picture-o':'图片 照片', 'bar-chart':'图表 统计 柱状图', stats:'图表 统计', table:'表格 表单', print:'打印', refresh:'刷新 加载 同步', spinner:'加载 等待 旋转', 'arrow-left':'左 返回 箭头', 'arrow-right':'右 前进 箭头', 'arrow-up':'上 箭头', 'arrow-down':'下 箭头', bars:'菜单 列表', 'menu-hamburger':'菜单 列表', link:'链接', briefcase:'工作 业务 公文包', globe:'全球 地球 语言', wrench:'工具 操作', flag:'标记 旗帜', info:'信息 详情', 'info-circle':'信息 详情', 'info-sign':'信息 详情', question:'问题 帮助', warning:'警告 提醒', 'exclamation-triangle':'警告 提醒', 'exclamation-sign':'警告 提醒', filter:'筛选 过滤', 'shopping-cart':'购物车 采购', 'credit-card':'支付 银行卡', 'sign-in':'登录', 'sign-out':'退出 登出', eye:'查看 预览 眼睛', 'eye-open':'查看 预览 眼睛', 'eye-close':'隐藏 眼睛' };
const faHtml = fs.readFileSync('references/ruoyi/templates/icon/fontawesome.html','utf8'), categories = new Map();
for (const section of faHtml.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/g)) {
  const title = section[1].match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1].replace(/<[^>]*>/g,'').trim().replace(/图标$/,'') ?? '其他';
  for (const icon of section[1].matchAll(/\bfa-([a-z0-9-]+)\b/g)) { if (!categories.has(icon[1])) categories.set(icon[1],new Set()); categories.get(icon[1]).add(title); }
}
const catalog = [], provenance = [];
for (const source of sources) {
  const destination = 'references/icon-libraries/'+source.name+'-'+source.version, runtime = '.demo-runtime/icon-sources/'+source.name+'-'+source.version;
  fs.mkdirSync(destination,{recursive:true}); fs.mkdirSync('src/assets/icons',{recursive:true});
  const cssFile = destination+'/source.css', fontFile = 'src/assets/icons/'+source.output, metaFile = destination+'/package-source.json';
  if (fs.existsSync(runtime+'/'+source.css)) { fs.copyFileSync(runtime+'/'+source.css,cssFile); fs.copyFileSync(runtime+'/'+source.font,fontFile); fs.copyFileSync(runtime+'/package-source.json',metaFile); }
  if (!fs.existsSync(cssFile) || !fs.existsSync(fontFile)) throw new Error('缺少固定字体来源，请按 docs/ICONS.md 恢复资产');
  const css = fs.readFileSync(cssFile,'utf8'), groups = [];
  for (const match of css.matchAll(/([^{}]+)\{\s*content:\s*["']\\([a-fA-F0-9]+)["'];?\s*\}/g)) {
    const names = [...match[1].matchAll(new RegExp('\\.'+source.prefix+'-([a-z0-9-]+):before','g'))].map(item=>item[1]);
    if (names.length) groups.push({ names, hex:match[2].toLowerCase() });
  }
  for (const group of groups) {
    const name = source.pack==='fa' ? group.names.at(-1) : group.names[0], aliases = group.names.filter(item=>item!==name);
    const groupsForIcon = source.pack==='fa' ? [...new Set(group.names.flatMap(item=>[...(categories.get(item)??[])]))] : [/(?:arrow|chevron|triangle|menu-|hand-)/.test(name)?'方向':/(?:file|folder|floppy|copy|paste|book|paper)/.test(name)?'文件':/(?:play|pause|stop|volume|sound|video|music|film)/.test(name)?'媒体':/(?:user|heart|star|thumb)/.test(name)?'用户':'通用'];
    const terms = [...new Set(group.names.flatMap(item=>[keywords[item]??'', ...item.split('-').map(part=>keywords[part]??'')]).filter(Boolean))].join(' ');
    catalog.push([source.pack,name,group.hex,aliases,groupsForIcon.length?groupsForIcon:['其他'],terms]);
  }
  provenance.push({ ...JSON.parse(fs.readFileSync(metaFile,'utf8')), pack:source.pack, files:[cssFile,fontFile].map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')})), icons:groups.length, names:groups.reduce((sum,group)=>sum+group.names.length,0) });
}
catalog.sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
fs.mkdirSync('src/components/icons',{recursive:true}); fs.writeFileSync('src/components/icons/catalog.json',JSON.stringify(catalog)+'\n');
fs.writeFileSync('src/assets/icons/SOURCE.json',JSON.stringify({ generatedBy:'scripts/generate-icons.mjs', packages:provenance },null,2)+'\n');
console.log(provenance.map(source=>source.pack+': '+source.icons+' 个图形 / '+source.names+' 个名称').join('；'));
