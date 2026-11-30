import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, message } from 'antd';
import type { FobCharge, FobContainerType, FobLocalCostSearchResult } from '@/types/api';
import { fobCalculatorApi } from '@/services/fob-calculator';
import {
  CONTAINER_PRESETS,
  calculateFob,
  createDefaultDraft,
  createEmptySku,
  createLocalId,
  isBlankSku,
  type FobCalcResult,
  type FobDraft,
  type FobSkuInput,
} from '@/lib/fob-calc';
import { clearFobDraft, loadFobDraft, saveFobDraft } from '@/lib/fob-draft';
import { importFobSkus } from '@/lib/fob-excel';

export type FobRoutePatch = Partial<
  Pick<
    FobDraft,
    | 'country'
    | 'province'
    | 'city'
    | 'address'
    | 'port'
    | 'exchangeRate'
    | 'containerCapacityCbm'
    | 'containerPayloadKg'
    | 'cartonGrossLimitKg'
    | 'shipmentCount'
  >
>;

export function useFobCalculator(): {
  draft: FobDraft;
  result: FobCalcResult;
  searching: boolean;
  canSearch: boolean;
  patchRoute: (patch: FobRoutePatch) => void;
  setContainerType: (type: FobContainerType) => void;
  restoreContainerPreset: () => void;
  updateSku: (id: string, patch: Partial<FobSkuInput>) => void;
  addSku: () => void;
  removeSku: (id: string) => void;
  importSkus: (file: File) => Promise<void>;
  searchCharges: () => void;
  updateCharge: (id: string, patch: Partial<FobCharge>) => void;
  addCharge: () => void;
  removeCharge: (id: string) => void;
  reset: () => void;
} {
  const [draft, setDraft] = useState<FobDraft>(() => loadFobDraft());
  const [searching, setSearching] = useState(false);
  const result = useMemo(() => calculateFob(draft), [draft]);

  useEffect(() => {
    saveFobDraft(draft);
  }, [draft]);

  const patchRoute = useCallback((patch: FobRoutePatch): void => {
    setDraft((prev) => ({
      ...prev,
      ...patch,
      capacityCustom: patch.containerCapacityCbm !== undefined ? true : prev.capacityCustom,
      payloadCustom: patch.containerPayloadKg !== undefined ? true : prev.payloadCustom,
    }));
  }, []);

  const setContainerType = useCallback((type: FobContainerType): void => {
    setDraft((prev) => {
      const preset = CONTAINER_PRESETS[type];
      return {
        ...prev,
        containerType: type,
        containerCapacityCbm: prev.capacityCustom ? prev.containerCapacityCbm : preset.capacityCbm,
        containerPayloadKg: prev.payloadCustom ? prev.containerPayloadKg : preset.payloadKg,
      };
    });
  }, []);

  const restoreContainerPreset = useCallback((): void => {
    setDraft((prev) => {
      const preset = CONTAINER_PRESETS[prev.containerType];
      return {
        ...prev,
        containerCapacityCbm: preset.capacityCbm,
        containerPayloadKg: preset.payloadKg,
        capacityCustom: false,
        payloadCustom: false,
      };
    });
  }, []);

  const updateSku = useCallback((id: string, patch: Partial<FobSkuInput>): void => {
    setDraft((prev) => ({
      ...prev,
      skus: prev.skus.map((sku) => (sku.id === id ? { ...sku, ...patch } : sku)),
    }));
  }, []);

  const addSku = useCallback((): void => {
    setDraft((prev) => ({ ...prev, skus: [...prev.skus, createEmptySku()] }));
  }, []);

  const removeSku = useCallback((id: string): void => {
    setDraft((prev) => ({ ...prev, skus: prev.skus.filter((sku) => sku.id !== id) }));
  }, []);

  const importSkus = useCallback(async (file: File): Promise<void> => {
    const rows = await importFobSkus(file);
    setDraft((prev) => ({
      ...prev,
      skus: [...prev.skus.filter((sku) => !isBlankSku(sku)), ...rows],
    }));
    message.success(`已导入 ${rows.length} 条 SKU`);
  }, []);

  const applySearch = useCallback((data: FobLocalCostSearchResult): void => {
    setDraft((prev) => ({
      ...prev,
      charges: data.charges,
      lastSearch: {
        searchedAt: data.searchedAt,
        locationLabel: data.locationLabel,
        summary: data.summary,
        gaps: data.gaps,
        citations: data.citations,
      },
    }));
    if (data.charges.length === 0) {
      message.warning(data.summary || '没有检索到可核对的费用，请手动填写');
      return;
    }
    message.success(`已填入 ${data.charges.length} 条估算费用，请核对来源后再用于报价`);
  }, []);

  const runSearch = useCallback(async (): Promise<void> => {
    setSearching(true);
    try {
      const data = await fobCalculatorApi.searchLocalCosts({
        country: draft.country.trim() || '中国',
        province: draft.province.trim(),
        city: draft.city.trim(),
        address: draft.address.trim(),
        port: draft.port.trim(),
        containerType: draft.containerType,
      });
      applySearch(data);
    } catch (error: unknown) {
      message.error(error instanceof Error ? error.message : '搜索失败');
    } finally {
      setSearching(false);
    }
  }, [applySearch, draft]);

  const searchCharges = useCallback((): void => {
    if (!draft.city.trim() || !draft.port.trim()) {
      message.warning('请先填写工厂城市和起运港');
      return;
    }
    if (draft.charges.length === 0) {
      void runSearch();
      return;
    }
    Modal.confirm({
      title: '用本次搜索结果替换现有费用？',
      content: '当前费用表会被覆盖，已经改过的金额也会被替换。',
      okText: '替换',
      cancelText: '取消',
      onOk: () => runSearch(),
    });
  }, [draft.charges.length, draft.city, draft.port, runSearch]);

  const updateCharge = useCallback((id: string, patch: Partial<FobCharge>): void => {
    setDraft((prev) => ({
      ...prev,
      charges: prev.charges.map((charge) => (charge.id === id ? { ...charge, ...patch } : charge)),
    }));
  }, []);

  const addCharge = useCallback((): void => {
    const charge: FobCharge = {
      id: createLocalId(),
      code: 'other',
      name: '',
      amount: null,
      currency: 'CNY',
      basis: 'per_container',
      confidence: 'confirmed',
      origin: 'manual',
      included: true,
      sourceTitle: '',
      sourceUrl: '',
      sourceDate: '',
      note: '',
    };
    setDraft((prev) => ({ ...prev, charges: [...prev.charges, charge] }));
  }, []);

  const removeCharge = useCallback((id: string): void => {
    setDraft((prev) => ({ ...prev, charges: prev.charges.filter((charge) => charge.id !== id) }));
  }, []);

  const reset = useCallback((): void => {
    Modal.confirm({
      title: '清空当前报价？',
      content: '工厂、SKU 和费用都会清掉，保存在这台浏览器里的草稿也会删除。',
      okText: '清空',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => {
        clearFobDraft();
        setDraft(createDefaultDraft());
      },
    });
  }, []);

  return {
    draft,
    result,
    searching,
    canSearch: draft.city.trim().length > 0 && draft.port.trim().length > 0,
    patchRoute,
    setContainerType,
    restoreContainerPreset,
    updateSku,
    addSku,
    removeSku,
    importSkus,
    searchCharges,
    updateCharge,
    addCharge,
    removeCharge,
    reset,
  };
}
