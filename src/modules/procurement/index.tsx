import { BusinessTable } from '../../components';
import { browserStorage } from '../../adapters';
import { createDemoApi } from './api';
import { childConfig, columns, sampleTsv } from './schema';
// The business module owns its data adapter and schema; the component owns interactions.
const api = createDemoApi(browserStorage, columns);
export default function ProcurementModule({ active = true }: { active?: boolean }) {
  return <BusinessTable title="物料采购表" stateKey="table-lab-view:v1" columns={columns} childConfig={childConfig} loadRows={api.loadRows} saveChanges={api.saveChanges} sampleTsv={sampleTsv} active={active} />;
}
