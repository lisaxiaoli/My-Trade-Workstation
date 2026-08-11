import { useEffect, useState, type ReactElement } from 'react';
import { Modal, Radio, Typography } from 'antd';
import type { ExcelSheetPreview } from '@/lib/notebook-excel';
import {
  NOTEBOOK_EXCEL_MAX_COLS,
  NOTEBOOK_EXCEL_MAX_ROWS,
} from '@/lib/notebook-excel';

interface NotebookExcelImportModalProps {
  open: boolean;
  fileName: string;
  sheets: ExcelSheetPreview[];
  confirmLoading?: boolean;
  onCancel: () => void;
  onConfirm: (sheetName: string) => void;
}

export function NotebookExcelImportModal({
  open,
  fileName,
  sheets,
  confirmLoading = false,
  onCancel,
  onConfirm,
}: NotebookExcelImportModalProps): ReactElement {
  const [sheetName, setSheetName] = useState('');

  useEffect(() => {
    if (open && sheets.length > 0) {
      setSheetName(sheets[0].name);
    }
  }, [open, sheets]);

  return (
    <Modal
      title="导入 Excel 为表格"
      open={open}
      onCancel={onCancel}
      onOk={() => {
        if (sheetName) {
          onConfirm(sheetName);
        }
      }}
      okText="导入"
      cancelText="取消"
      confirmLoading={confirmLoading}
      destroyOnClose
    >
      <Typography.Paragraph type="secondary" className="!mb-3 text-sm">
        将「{fileName}」转为笔记内可编辑表格（公式不计算，请在 WPS 中改完再导入）。
        最多导入 {NOTEBOOK_EXCEL_MAX_ROWS} 行 × {NOTEBOOK_EXCEL_MAX_COLS} 列。
      </Typography.Paragraph>
      <Typography.Text className="mb-2 block text-sm font-medium">选择工作表</Typography.Text>
      <Radio.Group
        className="flex w-full flex-col gap-2"
        value={sheetName}
        onChange={(event) => setSheetName(event.target.value)}
      >
        {sheets.map((sheet) => (
          <Radio key={sheet.name} value={sheet.name} className="!mr-0">
            <span className="inline-flex flex-col">
              <span>{sheet.name}</span>
              <span className="text-xs text-slate-400">
                {sheet.rowCount} 行 · {sheet.colCount} 列
                {(sheet.rowCount > NOTEBOOK_EXCEL_MAX_ROWS ||
                  sheet.colCount > NOTEBOOK_EXCEL_MAX_COLS) &&
                  '（将截断）'}
              </span>
            </span>
          </Radio>
        ))}
      </Radio.Group>
    </Modal>
  );
}
