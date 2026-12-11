import { operationFeatures } from '../../catalog/features';
import { SourcePanel } from '../../catalog/SourcePanel';
import { usageFor } from '../../catalog/usage';
import { createOperationsApi } from './api';
import { TableOperations } from './TableOperations';
import { SaveOperations } from './SaveOperations';
const api = createOperationsApi(localStorage);
export default function OperationGallery({ id = 'table' }: { id?: string }) {
  const feature = operationFeatures.find(item => item.id === id) ?? operationFeatures[0];
  return <div className="catalog-example"><div className="catalog-feature-heading"><h2>{feature.title}</h2></div>{feature.id === 'table' ? <TableOperations api={api.users} /> : <SaveOperations api={api} />}<SourcePanel key={feature.id} feature={feature} usage={usageFor(feature, 'operations')} /></div>;
}
