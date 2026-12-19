import React, { useEffect, useState } from 'react';
import { AlertCircle, Save, X } from 'lucide-react';
import { useWorkbench } from '../context/WorkbenchContext';
import type { FourDataTableName } from '../types/workbench';
import { FOUR_TABLE_SCHEMAS } from '../utils/fourTableSchemas';

interface RecordFormModalProps {
  table: FourDataTableName;
  open: boolean;
  initialRecord: Record<string, unknown> | null;
  onClose: () => void;
}

export const RecordFormModal: React.FC<RecordFormModalProps> = ({
  table,
  open,
  initialRecord,
  onClose,
}) => {
  const { createFourRecord, updateFourRecord } = useWorkbench();
  const schema = FOUR_TABLE_SCHEMAS[table];
  const isEditing = Boolean(initialRecord);

  const [formState, setFormState] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    const next: Record<string, string> = {};
    schema.fields.forEach((f) => {
      if (initialRecord && initialRecord[f.key] !== undefined && initialRecord[f.key] !== null) {
        next[f.key] = String(initialRecord[f.key]);
      } else if (f.key === 'created_at') {
        next[f.key] = '2026-12-17';
      } else if (f.kind === 'date') {
        next[f.key] = '2026-12-17';
      } else if (f.kind === 'number') {
        next[f.key] = f.key === 'rating' || f.key === 'satisfaction' ? '4' : '0';
      } else if (f.options && f.options.length > 0) {
        next[f.key] = f.options[0];
      } else {
        next[f.key] = '';
      }
    });
    setFormState(next);
  }, [open, initialRecord, schema.fields]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Client-side pre-check
    for (const f of schema.fields) {
      const val = (formState[f.key] ?? '').trim();
      if (f.required && !val) {
        setFormError(`请填写必填字段：${f.label}`);
        return;
      }
      if (f.kind === 'number' && val !== '') {
        const num = Number(val);
        if (Number.isNaN(num)) {
          setFormError(`字段「${f.label}」必须为有效数字`);
          return;
        }
        if (f.min !== undefined && num < f.min) {
          setFormError(`字段「${f.label}」不能小于 ${f.min}`);
          return;
        }
        if (f.max !== undefined && num > f.max) {
          setFormError(`字段「${f.label}」不能大于 ${f.max}`);
          return;
        }
      }
    }

    setSaving(true);
    const payload: Record<string, unknown> = {};
    schema.fields.forEach((f) => {
      const val = (formState[f.key] ?? '').trim();
      if (f.kind === 'number') {
        payload[f.key] = val === '' ? 0 : Number(val);
      } else {
        payload[f.key] = val;
      }
    });

    const result = isEditing
      ? await updateFourRecord(table, String(initialRecord!.id), payload)
      : await createFourRecord(table, payload);

    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || '保存失败，请检查字段格式或重复记录');
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl karst-panel-glow overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1A334D] flex items-center justify-between bg-[#071525]">
          <div>
            <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
              {isEditing ? `编辑记录 · ${String(initialRecord?.id)}` : `新增记录 · ${schema.name}`}
            </h3>
            <p className="text-[12px] text-[#7D95AE] mt-0.5">
              提交后将自动校验日期、数值范围、重复性并同步至统一数据管理层
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/5"
            aria-label="关闭弹窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-950/60 border border-rose-500/45 text-rose-200 text-[13px] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {schema.fields.map((field) => {
              const value = formState[field.key] ?? '';
              const isTextarea = field.kind === 'textarea';
              const isIdLocked = isEditing && field.key === 'id';

              const selectOptions =
                field.options && value && !field.options.includes(value)
                  ? [value, ...field.options]
                  : field.options || [];

              return (
                <div
                  key={field.key}
                  className={isTextarea ? 'md:col-span-2 space-y-1.5' : 'space-y-1.5'}
                >
                  <label className="flex items-center justify-between text-[12px] font-medium text-[#CBD5E1]">
                    <span>
                      {field.label}
                      {field.required && <span className="text-rose-400 ml-1">*</span>}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-[#677F98]">
                      {field.key}
                    </span>
                  </label>

                  {field.kind === 'select' ? (
                    <select
                      value={value}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#223F5E] text-[13px] text-[#F1F5F9] focus:outline-none focus:border-teal-400"
                    >
                      {selectOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : isTextarea ? (
                    <textarea
                      rows={3}
                      value={value}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#050E1B] border border-[#223F5E] text-[13px] text-[#F1F5F9] focus:outline-none focus:border-teal-400"
                    />
                  ) : (
                    <input
                      type={
                        field.kind === 'number'
                          ? 'number'
                          : field.kind === 'date'
                          ? 'date'
                          : 'text'
                      }
                      min={field.min}
                      max={field.max}
                      step={field.key === 'rating' || field.key === 'satisfaction' ? '0.1' : '1'}
                      readOnly={isIdLocked}
                      value={value}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className={`w-full px-3 py-2 rounded-lg border text-[13px] focus:outline-none focus:border-teal-400 ${
                        isIdLocked
                          ? 'bg-[#081322] border-[#1A334D] text-[#7890AA] cursor-not-allowed'
                          : 'bg-[#050E1B] border-[#223F5E] text-[#F1F5F9]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#1A334D] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#0D1E32] hover:bg-[#152D48] text-[#CBD5E1] text-[13px]"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-[#04101A] font-semibold text-[13px] flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? '正在保存...' : isEditing ? '保存修改' : '确认新增'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
