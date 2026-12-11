import type { FormField, MenuItem } from '../../components';
export const iconFields: FormField[] = [
  {name:'title',label:'模块名称',required:true,span:12},
  {name:'icon',label:'菜单图标',kind:'icon',required:true,span:12},
  {name:'readonlyIcon',label:'只读图标',kind:'icon',readonly:true,span:6},
  {name:'disabledIcon',label:'禁用图标',kind:'icon',disabled:true,span:6},
];
export const demoMenus: MenuItem[] = [
  {id:'icon-home',label:'业务首页',path:'/icon-example/home',icon:'fa:home'},
  {id:'icon-records',label:'业务记录',path:'/icon-example/records',icon:'glyphicon:th-list'},
  {id:'icon-settings',label:'模块设置',path:'/icon-example/settings',icon:'fa:cog'},
];
