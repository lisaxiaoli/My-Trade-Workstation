import type { ReactElement } from 'react';
import { Button } from 'antd';
import { useFobCalculator } from '@/hooks/use-fob-calculator';
import { FobRouteForm } from '@/components/business/FobRouteForm';
import { FobSkuTable } from '@/components/business/FobSkuTable';
import { FobChargePanel } from '@/components/business/FobChargePanel';
import { FobResultPanel } from '@/components/business/FobResultPanel';

export function FobCalculatorPanel(): ReactElement {
  const fob = useFobCalculator();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={fob.reset}>清空草稿</Button>
      </div>
      <FobRouteForm
        draft={fob.draft}
        onPatch={fob.patchRoute}
        onContainerTypeChange={fob.setContainerType}
        onRestoreContainerPreset={fob.restoreContainerPreset}
      />
      <FobSkuTable
        skus={fob.draft.skus}
        onUpdate={fob.updateSku}
        onAdd={fob.addSku}
        onRemove={fob.removeSku}
        onImport={fob.importSkus}
      />
      <FobChargePanel
        draft={fob.draft}
        result={fob.result}
        searching={fob.searching}
        canSearch={fob.canSearch}
        onSearch={fob.searchCharges}
        onUpdate={fob.updateCharge}
        onAdd={fob.addCharge}
        onRemove={fob.removeCharge}
      />
      <FobResultPanel draft={fob.draft} result={fob.result} />
    </div>
  );
}
