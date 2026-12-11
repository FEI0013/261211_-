import {forwardRef,type HTMLAttributes,type ReactNode} from 'react';
import {Search,Table2} from 'lucide-react';
import './record-layout.css';

/** Public DOM surface for records with rich links and original business actions. */
export function RecordPanel({children,className='',...props}:HTMLAttributes<HTMLDivElement>){return <div {...props} className={'table-card ui-record-panel '+className} data-component-engine="RecordPanel">{children}</div>;}
export const RecordToolbar=forwardRef<HTMLDivElement,{title:string;navigation?:ReactNode;query?:ReactNode;commands:ReactNode;selected?:number}>(function RecordToolbar({title,navigation,query,commands,selected},ref){return <div ref={ref} className="compact-toolbar ui-record-toolbar" data-component-engine="RecordToolbar"><div className="ui-record-navigation">{navigation||<div className="table-title"><span className="table-icon"><Table2 size={17}/></span><h2 title={title}>{title.replace(/列表$/,'')}</h2></div>}</div>{query&&<div className="grid-search ui-record-query"><Search size={15}/>{query}</div>}{!!selected&&<span className="compact-selected" role="status">已选 {selected}</span>}<div className="ui-record-commands">{commands}</div></div>;});
export function ControlledField({label,htmlFor,children,className=''}:{label:ReactNode;htmlFor?:string;children:ReactNode;className?:string}){return <div className={'ui-field '+className} data-component-engine="FormField"><label htmlFor={htmlFor}>{label}</label>{children}</div>;}
/** Columns belong to the grid, not to individual controlled fields. */
export function FormGrid({className='',...props}:HTMLAttributes<HTMLDivElement>){return <div {...props} className={'ui-controlled-form-grid '+className} data-component-engine="FormGrid"/>;}
export function FormFields({className='',...props}:HTMLAttributes<HTMLDivElement>){return <div {...props} className={'ui-form-fields '+className} data-component-engine="FormFields"/>;}
export function FormBody({className='',...props}:HTMLAttributes<HTMLDivElement>){return <div {...props} className={'ui-form ui-form-body '+className} data-component-engine="FormBody"/>;}
export function DialogActions({className='',...props}:HTMLAttributes<HTMLDivElement>){return <div {...props} className={'ui-form-actions '+className}/>;}
