import { usageFor } from '../../catalog/usage';
import { useState } from 'react';
import { SourcePanel } from '../../catalog/SourcePanel';
import { formFeatures } from '../../catalog/features';
import { BasicForms, ValidationForm, WizardForm } from './BasicForms';
import { DataForms } from './DataForms';
import { ButtonsExample, CardsExample, GridExample, InvoiceExample, LabelsExample, LocalRefreshExample, PanelsExample, ProgressExample, SortableExample, TimelineExample } from './DisplayForms';

export default function FormGallery({ id }: { id: string }) {
  const feature = formFeatures.find(feature => feature.id === id) ?? formFeatures.find(feature => feature.id === 'basic')!, [result, setResult] = useState('');
  let example;
  switch (feature.id) {
    case 'basic': example = <BasicForms onResult={setResult} />; break;
    case 'validate': example = <ValidationForm onResult={setResult} />; break;
    case 'wizard': example = <WizardForm onResult={setResult} />; break;
    case 'button': example = <ButtonsExample />; break;
    case 'grid': example = <GridExample />; break;
    case 'timeline': example = <TimelineExample />; break;
    case 'progress_bars': example = <ProgressExample />; break;
    case 'cards': example = <CardsExample />; break;
    case 'sortable': example = <SortableExample onResult={setResult} />; break;
    case 'invoice': example = <InvoiceExample />; break;
    case 'labels_tips': example = <LabelsExample />; break;
    case 'tabs_panels': example = <PanelsExample />; break;
    case 'localrefresh': example = <LocalRefreshExample />; break;
    default: example = <DataForms key={feature.id} feature={feature.id} onResult={setResult} />;
  }
  return <div className="catalog-example" key={feature.id}><div className="catalog-feature-heading"><h2>{feature.title}</h2></div>{example}{result && <details className="catalog-result" open><summary>最近一次演示提交结果</summary><pre>{result}</pre></details>}<SourcePanel key={feature.id} feature={feature} usage={usageFor(feature, 'forms')} /></div>;
}
