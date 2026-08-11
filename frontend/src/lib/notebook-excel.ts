import * as XLSX from 'xlsx';

/** 导入上限：避免大表拖垮编辑器 */
export const NOTEBOOK_EXCEL_MAX_ROWS = 200;
export const NOTEBOOK_EXCEL_MAX_COLS = 40;
export const NOTEBOOK_EXCEL_MAX_BYTES = 5 * 1024 * 1024;

export const NOTEBOOK_EXCEL_ACCEPT =
  '.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel';

export interface ExcelSheetPreview {
  name: string;
  rowCount: number;
  colCount: number;
  /** sheet 原始二维数据（可能超过导入上限） */
  matrix: string[][];
}

export interface ExcelParseResult {
  sheets: ExcelSheetPreview[];
}

export interface ExcelImportLimits {
  truncatedRows: boolean;
  truncatedCols: boolean;
  importedRows: number;
  importedCols: number;
}

export type TiptapTableNode = {
  type: 'table';
  content: Array<{
    type: 'tableRow';
    content: Array<{
      type: 'tableHeader' | 'tableCell';
      content: Array<{
        type: 'paragraph';
        content?: Array<{ type: 'text'; text: string }>;
      }>;
    }>;
  }>;
};

export function isExcelFile(file: File): boolean {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    return true;
  }
  return (
    file.type ===
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    file.type === 'application/vnd.ms-excel'
  );
}

export async function parseExcelFile(file: File): Promise<ExcelParseResult> {
  if (file.size > NOTEBOOK_EXCEL_MAX_BYTES) {
    throw new Error(
      `文件过大，请控制在 ${Math.round(NOTEBOOK_EXCEL_MAX_BYTES / 1024 / 1024)}MB 以内`,
    );
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  if (workbook.SheetNames.length === 0) {
    throw new Error('Excel 中没有工作表');
  }

  const sheets: ExcelSheetPreview[] = workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const matrix = sheetToMatrix(sheet);
    return {
      name,
      rowCount: matrix.length,
      colCount: matrix.reduce((max, row) => Math.max(max, row.length), 0),
      matrix,
    };
  }).filter((item) => item.rowCount > 0 && item.colCount > 0);

  if (sheets.length === 0) {
    throw new Error('工作表为空，没有可导入的数据');
  }

  return { sheets };
}

export function matrixToTiptapTable(
  matrix: string[][],
  options?: { headerRow?: boolean },
): { table: TiptapTableNode; limits: ExcelImportLimits } {
  const headerRow = options?.headerRow ?? true;
  const importedRows = Math.min(matrix.length, NOTEBOOK_EXCEL_MAX_ROWS);
  const maxColInSlice = matrix
    .slice(0, importedRows)
    .reduce((max, row) => Math.max(max, row.length), 0);
  const importedCols = Math.min(maxColInSlice, NOTEBOOK_EXCEL_MAX_COLS);

  const truncatedRows = matrix.length > importedRows;
  const truncatedCols = maxColInSlice > importedCols;

  if (importedRows === 0 || importedCols === 0) {
    throw new Error('没有可导入的单元格');
  }

  const rows: TiptapTableNode['content'] = [];
  for (let r = 0; r < importedRows; r += 1) {
    const source = matrix[r] ?? [];
    const cells: TiptapTableNode['content'][number]['content'] = [];
    for (let c = 0; c < importedCols; c += 1) {
      const text = (source[c] ?? '').trimEnd();
      const cellType = headerRow && r === 0 ? 'tableHeader' : 'tableCell';
      cells.push({
        type: cellType,
        content: [
          text
            ? {
                type: 'paragraph',
                content: [{ type: 'text', text }],
              }
            : { type: 'paragraph' },
        ],
      });
    }
    rows.push({ type: 'tableRow', content: cells });
  }

  return {
    table: { type: 'table', content: rows },
    limits: {
      truncatedRows,
      truncatedCols,
      importedRows,
      importedCols,
    },
  };
}

function sheetToMatrix(sheet: XLSX.WorkSheet): string[][] {
  const raw = XLSX.utils.sheet_to_json<Array<string | number | boolean | Date | null>>(
    sheet,
    {
      header: 1,
      defval: '',
      blankrows: false,
      raw: false,
    },
  );

  return raw.map((row) =>
    row.map((cell) => {
      if (cell === null || cell === undefined) {
        return '';
      }
      if (cell instanceof Date) {
        return cell.toISOString().slice(0, 10);
      }
      return String(cell);
    }),
  );
}
