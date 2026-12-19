import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';
import type { DataOriginType, FailedImportRow, FourDataTableName } from '../types/workbench';
import {
  autoMatchHeaders,
  DATA_TYPES,
  FOUR_TABLE_SCHEMAS,
  getDuplicateFingerprint,
  validateAndTransformRow,
} from '../utils/fourTableSchemas';

interface ImportWizardModalProps {
  table: FourDataTableName;
  open: boolean;
  onClose: () => void;
}

type StepPhase = 'upload' | 'map' | 'result';

export const ImportWizardModal: React.FC<ImportWizardModalProps> = ({
  table,
  open,
  onClose,
}) => {
  const { db, importFourData } = useWorkbench();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const schema = FOUR_TABLE_SCHEMAS[table];

  const [step, setStep] = useState<StepPhase>('upload');
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [defaultDataType, setDefaultDataType] = useState<DataOriginType>('真实公开数据');
  const [parseError, setParseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [importResult, setImportResult] = useState<{
    insertedCount: number;
    failedRows: FailedImportRow[];
  } | null>(null);

  const resetWizard = () => {
    setStep('upload');
    setFileName('');
    setHeaders([]);
    setRawRows([]);
    setMapping({});
    setParseError(null);
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetWizard();
    onClose();
  };

  const buildMappedRows = useMemo(() => {
    return rawRows.map((raw, idx) => {
      const mapped: Record<string, unknown> = {};
      schema.fields.forEach((field) => {
        const col = mapping[field.key];
        if (col && raw[col] !== undefined && String(raw[col]).trim() !== '') {
          mapped[field.key] = raw[col];
        } else if (field.key === 'data_type' && !col) {
          mapped[field.key] = defaultDataType;
        } else {
          mapped[field.key] = '';
        }
      });
      return {
        rowNumber: idx + 2,
        mapped,
        raw,
      };
    });
  }, [rawRows, schema.fields, mapping, defaultDataType]);

  // Live pre-validation summary on step 2 before hitting submit
  const previewValidation = useMemo(() => {
    if (!db || rawRows.length === 0) {
      return { validCount: 0, invalidCount: 0, duplicateCount: 0, sampleErrors: [] as string[] };
    }
    const existingList = (db[table] ?? []) as unknown as Array<Record<string, unknown>>;
    const existingFingerprints = new Set(
      existingList.map((r) => getDuplicateFingerprint(table, r))
    );
    const batchFingerprints = new Set<string>();

    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;
    const sampleErrors: string[] = [];

    buildMappedRows.forEach((item, idx) => {
      const res = validateAndTransformRow(
        table,
        item.mapped,
        existingFingerprints,
        batchFingerprints,
        existingList.length + validCount + 1
      );
      if (res.ok) {
        batchFingerprints.add(res.fingerprint);
        validCount += 1;
      } else {
        invalidCount += 1;
        if (res.reason.includes('重复')) duplicateCount += 1;
        if (sampleErrors.length < 4) {
          sampleErrors.push(`第 ${item.rowNumber || idx + 2} 行：${res.reason}`);
        }
      }
    });

    return { validCount, invalidCount, duplicateCount, sampleErrors };
  }, [db, table, rawRows.length, buildMappedRows]);

  const unmappedRequiredFields = useMemo(() => {
    return schema.fields.filter((f) => {
      if (!f.required) return false;
      if (f.key === 'data_type') return false; // has fallback selector
      return !mapping[f.key];
    });
  }, [schema.fields, mapping]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);

    try {
      const ext = file.name.toLowerCase();
      let workbook: XLSX.WorkBook;
      if (ext.endsWith('.csv')) {
        const text = await file.text();
        workbook = XLSX.read(text.replace(/^\uFEFF/, ''), { type: 'string', raw: true });
      } else {
        const buf = await file.arrayBuffer();
        workbook = XLSX.read(buf, { type: 'array' });
      }

      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        setParseError('未在文件中读取到有效工作表');
        return;
      }

      const sheet = workbook.Sheets[firstSheet];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      if (matrix.length < 2) {
        setParseError('文件至少需包含表头行与 1 行数据');
        return;
      }

      const parsedHeaders = (matrix[0] || [])
        .map((h) => String(h ?? '').trim())
        .filter((h) => h.length > 0);

      if (parsedHeaders.length === 0) {
        setParseError('未能识别到有效表头列名');
        return;
      }

      const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      const nonEmptyRows = jsonRows.filter((row) =>
        Object.values(row).some((v) => String(v ?? '').trim() !== '')
      );

      if (nonEmptyRows.length === 0) {
        setParseError('数据区为空，请检查文件内容');
        return;
      }

      setFileName(file.name);
      setHeaders(parsedHeaders);
      setRawRows(nonEmptyRows);
      setMapping(autoMatchHeaders(table, parsedHeaders));
      setStep('map');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : '文件解析失败，请确认格式为 CSV 或 Excel');
    }
  };

  const handleDownloadTemplate = () => {
    const templateHeaders = schema.fields.map((f) => f.key);
    const sampleRow = schema.fields.map((f) => {
      if (f.key === 'id') return '';
      if (f.key === 'created_at') return '2026-12-17';
      if (f.kind === 'date') return '2026-12-17';
      if (f.key === 'rating' || f.key === 'satisfaction') return '4';
      if (f.kind === 'number') return '120';
      if (f.key === 'data_type') return '真实公开数据';
      if (f.options && f.options.length > 0) return f.options[0];
      return f.placeholder?.replace(/^如：/, '') || `示例${f.label}`;
    });

    const csvLines = [
      templateHeaders.join(','),
      sampleRow.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','),
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${table}_标准导入模板.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    setSubmitting(true);
    const res = await importFourData(table, buildMappedRows);
    setSubmitting(false);
    if (res) {
      setImportResult({
        insertedCount: res.insertedCount,
        failedRows: res.failedRows,
      });
      setStep('result');
    }
  };

  const handleDownloadFailedCsv = () => {
    if (!importResult || importResult.failedRows.length === 0) return;
    const allKeys = Array.from(
      new Set([
        ...headers,
        ...importResult.failedRows.flatMap((r) => Object.keys(r.rawRow || {})),
      ])
    );
    const csvHeaders = ['原始行号', ...allKeys, '失败原因'];
    const lines = [
      csvHeaders.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
      ...importResult.failedRows.map((row) => {
        const vals = [
          String(row.rowNumber),
          ...allKeys.map((k) => String(row.rawRow?.[k] ?? '')),
          row.reason,
        ];
        return vals.map((v) => `"${v.replace(/"/g, '""')}"`).join(',');
      }),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${table}_导入失败记录.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl karst-panel-glow overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1A334D] flex items-center justify-between bg-[#071525]">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-teal-300" />
            <div>
              <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                独立数据导入向导 · {schema.name}（{table}）
              </h3>
              <p className="text-[12px] text-[#7D95AE] mt-0.5">
                四类数据库独立校验字段、日期数字格式与重复指纹，严禁混表导入
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/5"
            aria-label="关闭导入向导"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-5 py-2.5 border-b border-[#162C44] bg-[#050F1D] flex items-center gap-4 text-[12px]">
          {[
            { id: 'upload', label: '1. 上传 Excel / CSV' },
            { id: 'map', label: '2. 表头识别与字段匹配' },
            { id: 'result', label: '3. 校验结果与失败导出' },
          ].map((s) => {
            const active = step === s.id;
            return (
              <span
                key={s.id}
                className={`px-2.5 py-1 rounded ${
                  active
                    ? 'bg-teal-500/20 text-teal-200 border border-teal-400/40 font-medium'
                    : 'text-[#6C849D]'
                }`}
              >
                {s.label}
              </span>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === 'upload' && (
            <div className="space-y-4">
              <div className="p-6 rounded-xl border border-dashed border-teal-400/35 bg-[#061323] text-center space-y-3">
                <Upload className="w-8 h-8 text-teal-300 mx-auto" />
                <div>
                  <p className="text-[14px] font-medium text-[#E2E8F0]">
                    选择要导入「{schema.name}」的 Excel (.xlsx/.xls) 或 CSV 文件
                  </p>
                  <p className="text-[12px] text-[#7D95AE] mt-1">
                    上传后自动识别表头并预览前 5 行，支持手动调整字段映射与自动去重
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <label className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#04101A] font-semibold text-[13px] cursor-pointer transition-colors">
                    选择本地文件
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-3.5 py-2 rounded-lg bg-[#0B1D31] hover:bg-[#122A44] border border-[#244464] text-[#CBE2F7] text-[13px] flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-300" />
                    下载 {table} 标准CSV模板
                  </button>
                </div>
              </div>

              {parseError && (
                <div className="px-4 py-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-rose-200 text-[13px] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              <div className="p-4 rounded-lg karst-subpanel space-y-2">
                <div className="text-[12px] font-semibold text-[#CBE2F7]">
                  当前目标表必填字段要求（{schema.name}）：
                </div>
                <div className="flex flex-wrap gap-2 text-[12px]">
                  {schema.fields.map((f) => (
                    <span
                      key={f.key}
                      className={`px-2 py-0.5 rounded border ${
                        f.required
                          ? 'bg-[#0B2235] border-teal-500/35 text-teal-200'
                          : 'bg-[#071322] border-[#1A334D] text-[#7890AA]'
                      }`}
                    >
                      {f.label} ({f.key}){f.required ? ' *' : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 'map' && (
            <div className="space-y-5">
              {/* File Summary + Live Pre-check */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg karst-subpanel">
                  <div className="text-[11px] text-[#7890AA]">当前文件</div>
                  <div className="text-[13px] font-medium text-white truncate mt-0.5" title={fileName}>
                    {fileName}
                  </div>
                  <div className="text-[11px] text-teal-300 font-mono-tabular mt-0.5">
                    共识别 {rawRows.length} 行 · {headers.length} 列
                  </div>
                </div>
                <div className="p-3 rounded-lg karst-subpanel">
                  <div className="text-[11px] text-[#7890AA]">预计校验通过</div>
                  <div className="text-[18px] font-semibold text-teal-300 font-mono-tabular mt-0.5">
                    {previewValidation.validCount} 条
                  </div>
                </div>
                <div className="p-3 rounded-lg karst-subpanel">
                  <div className="text-[11px] text-[#7890AA]">预计失败/拦截</div>
                  <div className="text-[18px] font-semibold text-amber-300 font-mono-tabular mt-0.5">
                    {previewValidation.invalidCount} 条
                  </div>
                  <div className="text-[11px] text-[#7D95AE]">
                    含重复检测 {previewValidation.duplicateCount} 条
                  </div>
                </div>
                <div className="p-3 rounded-lg karst-subpanel">
                  <label className="block text-[11px] text-[#7890AA] mb-1">
                    缺失 data_type 时的默认口径
                  </label>
                  <select
                    value={defaultDataType}
                    onChange={(e) => setDefaultDataType(e.target.value as DataOriginType)}
                    className="w-full px-2.5 py-1.5 rounded bg-[#071525] border border-[#244464] text-[12px] text-white"
                  >
                    {DATA_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Field Mapping Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-[13px] font-semibold text-[#F1F5F9]">
                    字段手动匹配（已根据中英文别名自动预匹配）
                  </h4>
                  {unmappedRequiredFields.length > 0 && (
                    <span className="text-[12px] text-amber-300">
                      尚有 {unmappedRequiredFields.length} 个必填字段未映射
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {schema.fields.map((field) => (
                    <div
                      key={field.key}
                      className="p-2.5 rounded-lg karst-subpanel flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#E2E8F0]">
                          {field.label}
                          {field.required && <span className="text-rose-400 ml-1">*</span>}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-[#6C849D]">
                          {field.key}
                        </span>
                      </div>
                      <select
                        value={mapping[field.key] || ''}
                        onChange={(e) =>
                          setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full px-2 py-1.5 rounded bg-[#050E1B] border border-[#213F5E] text-[12px] text-[#DCEAF7]"
                      >
                        <option value="">
                          {field.autoGenerated
                            ? '-- 留空自动生成 --'
                            : field.key === 'data_type'
                            ? `-- 使用默认(${defaultDataType}) --`
                            : '-- 不映射 / 留空 --'}
                        </option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pre-check Sample Errors */}
              {previewValidation.sampleErrors.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-950/35 border border-amber-500/35 space-y-1 text-[12px]">
                  <div className="font-medium text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    预校验异常示例（执行导入后可下载完整失败记录 CSV）：
                  </div>
                  {previewValidation.sampleErrors.map((msg, i) => (
                    <div key={i} className="text-amber-100/90">
                      • {msg}
                    </div>
                  ))}
                </div>
              )}

              {/* Data Preview (first 5 rows) */}
              <div className="space-y-2">
                <h4 className="text-[13px] font-semibold text-[#F1F5F9]">
                  上传原始数据预览（前 {Math.min(5, rawRows.length)} 行）
                </h4>
                <div className="overflow-x-auto rounded-lg border border-[#1B3450]">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-[#081728] text-[#8FA8C2]">
                      <tr>
                        <th className="px-3 py-2 font-medium whitespace-nowrap">行号</th>
                        {headers.map((h) => (
                          <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#132840]">
                      {rawRows.slice(0, 5).map((row, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.02]">
                          <td className="px-3 py-2 text-[#6D859F] font-mono-tabular">
                            {idx + 2}
                          </td>
                          {headers.map((h) => (
                            <td
                              key={h}
                              className="px-3 py-2 text-[#D6E4F0] max-w-[200px] truncate"
                              title={String(row[h] ?? '')}
                            >
                              {String(row[h] ?? '') || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {step === 'result' && importResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-teal-950/35 border border-teal-400/40 flex items-center gap-3">
                  <CheckCircle2 className="w-7 h-7 text-teal-300 shrink-0" />
                  <div>
                    <div className="text-[12px] text-teal-200/80">导入成功并同步至统一数据层</div>
                    <div className="text-[22px] font-semibold text-teal-200 font-mono-tabular">
                      {importResult.insertedCount} 条
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/35 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-7 h-7 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-[12px] text-amber-200/80">校验失败 / 重复拦截数量</div>
                      <div className="text-[22px] font-semibold text-amber-200 font-mono-tabular">
                        {importResult.failedRows.length} 条
                      </div>
                    </div>
                  </div>
                  {importResult.failedRows.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadFailedCsv}
                      className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[12px] font-medium flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      下载失败记录 CSV
                    </button>
                  )}
                </div>
              </div>

              {importResult.failedRows.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[13px] font-semibold text-[#F1F5F9]">失败记录明细</h4>
                  <div className="max-h-64 overflow-y-auto rounded-lg border border-[#1B3450]">
                    <table className="w-full text-left text-[12px]">
                      <thead className="bg-[#081728] text-[#8FA8C2] sticky top-0">
                        <tr>
                          <th className="px-3 py-2 font-medium w-20">行号</th>
                          <th className="px-3 py-2 font-medium">失败原因</th>
                          <th className="px-3 py-2 font-medium">原始片段</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#132840]">
                        {importResult.failedRows.map((fr, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 font-mono-tabular text-amber-300">
                              第 {fr.rowNumber} 行
                            </td>
                            <td className="px-3 py-2 text-rose-200">{fr.reason}</td>
                            <td className="px-3 py-2 text-[#8FA5BE] max-w-xs truncate">
                              {Object.values(fr.rawRow || {})
                                .filter((v) => String(v).trim() !== '')
                                .slice(0, 3)
                                .join(' | ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#1A334D] bg-[#061221] flex items-center justify-between gap-3">
          {step === 'upload' && (
            <>
              <span className="text-[12px] text-[#7D95AE]">
                支持 UTF-8 CSV 及 .xlsx / .xls 多列表格
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-1.5 rounded-lg bg-[#0D1E32] hover:bg-[#152D48] text-[#CBD5E1] text-[13px]"
              >
                取消
              </button>
            </>
          )}

          {step === 'map' && (
            <>
              <button
                type="button"
                onClick={resetWizard}
                className="px-4 py-1.5 rounded-lg bg-[#0D1E32] hover:bg-[#152D48] text-[#CBD5E1] text-[13px]"
              >
                重新选文件
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-1.5 rounded-lg bg-[#0D1E32] hover:bg-[#152D48] text-[#CBD5E1] text-[13px]"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={submitting || rawRows.length === 0}
                  onClick={handleConfirmImport}
                  className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-[#04101A] font-semibold text-[13px]"
                >
                  {submitting ? '正在校验入库...' : `确认导入（预计成功 ${previewValidation.validCount} 条）`}
                </button>
              </div>
            </>
          )}

          {step === 'result' && (
            <>
              <button
                type="button"
                onClick={resetWizard}
                className="px-4 py-1.5 rounded-lg bg-[#0D1E32] hover:bg-[#152D48] text-[#CBD5E1] text-[13px]"
              >
                继续导入更多文件
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#04101A] font-semibold text-[13px]"
              >
                完成并刷新数据表
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
