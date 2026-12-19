import React, { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Plus, Search, Sparkles, Trash2, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { SourceLabel } from '../components/SourceLabel';
import { useWorkbench } from '../context/WorkbenchContext';
import type { DataOriginType, EvidenceRecord, ScenicZone } from '../types/workbench';

const ORIGINS: DataOriginType[] = ['真实公开数据', '问卷数据', '公开报告数据', '模拟数据'];
const CATEGORIES: EvidenceRecord['category'][] = [
  '排队拥堵',
  '路面湿滑',
  '灯光导览',
  '交通配套',
  '景观体验',
];
const ZONES: ScenicZone[] = [
  '地下河泛舟段',
  '龙宫大厅',
  '溶洞主步道',
  '碧水莲宫',
  '哪吒出世景点',
  '洞口游客中心',
  '景区全区',
];

export const KnowledgePage: React.FC = () => {
  const {
    filteredEvidence,
    importEvidence,
    deleteEvidence,
    runAiDiagnosis,
    aiLoading,
    setActiveTab,
    notify,
  } = useWorkbench();

  const [search, setSearch] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<'全部' | '负面' | '中性' | '正面'>('全部');
  const [defaultOrigin, setDefaultOrigin] = useState<DataOriginType>('真实公开数据');
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[]>([]);
  const [previewName, setPreviewName] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual form
  const [mChannel, setMChannel] = useState('小红书');
  const [mZone, setMZone] = useState<ScenicZone>('地下河泛舟段');
  const [mCategory, setMCategory] = useState<EvidenceRecord['category']>('排队拥堵');
  const [mSentiment, setMSentiment] = useState<EvidenceRecord['sentiment']>('负面');
  const [mOrigin, setMOrigin] = useState<DataOriginType>('真实公开数据');
  const [mSummary, setMSummary] = useState('');

  const fileRef = useRef<HTMLInputElement | null>(null);

  const visibleRows = useMemo(() => {
    return filteredEvidence.filter((r) => {
      if (sentimentFilter !== '全部' && r.sentiment !== sentimentFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.id.toLowerCase().includes(q) ||
          r.channel.toLowerCase().includes(q) ||
          r.zone.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filteredEvidence, sentimentFilter, search]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      if (rows.length === 0) {
        notify('文件中没有可解析的数据行');
        return;
      }
      setPreviewRows(rows);
      setPreviewName(file.name);
      notify(`已读取 ${file.name}（${rows.length} 条），请确认导入`);
    } catch {
      notify('文件解析失败，请确认格式为 .xlsx / .xls / .csv');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (previewRows.length === 0) return;
    const count = await importEvidence(previewRows, defaultOrigin);
    if (count > 0) {
      setPreviewRows([]);
      setPreviewName('');
    }
  };

  const handleDownloadTemplate = () => {
    const csv =
      'date,channel,zone,category,summary,sentiment,dataOrigin\n2026-12-17,携程OTA,地下河泛舟段,排队拥堵,周末午后码头排队35分钟建议增加分段提示牌,负面,真实公开数据';
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meishan_evidence_8fields_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mSummary.trim()) return;
    await importEvidence(
      [
        {
          date: '2026-12-17',
          channel: mChannel,
          zone: mZone,
          category: mCategory,
          summary: mSummary.trim(),
          sentiment: mSentiment,
          dataOrigin: mOrigin,
        },
      ],
      mOrigin
    );
    setMSummary('');
    setShowAddForm(false);
  };

  const handleAiDistill = async () => {
    const draft = await runAiDiagnosis(
      `基于当前筛选的 ${visibleRows.length} 条知识层证据，识别突出痛点并提炼可派发的流程层整改任务`
    );
    if (draft) {
      setActiveTab('flow');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="karst-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[12px] text-teal-300 font-medium">
            01 知识层 · 严格 8 字段游客反馈证据表
          </div>
          <h2 className="text-[19px] font-semibold text-[#EDF2F7] mt-1">
            证据库（资料 · 来源 · 区域 · 分类 · 情绪）
          </h2>
          <p className="text-[13px] text-[#8FA5BE] mt-1">
            拒绝“只存不用的收藏夹”：每条导入的评论/问卷都带区域标签与数据口径，可直接被流程层任务引用或由 AI 归因提炼。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E2036] hover:bg-[#152D4A] border border-[#223C59] text-[12px] text-[#EDF2F7]"
          >
            <Download className="w-3.5 h-3.5 text-teal-300" />
            <span>8字段CSV模板</span>
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E2036] hover:bg-[#152D4A] border border-[#223C59] text-[12px] text-[#EDF2F7]"
          >
            <Plus className="w-3.5 h-3.5 text-sky-300" />
            <span>手工录入</span>
          </button>
          <button
            onClick={handleAiDistill}
            disabled={aiLoading || visibleRows.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-400 hover:from-teal-400 hover:to-cyan-300 disabled:opacity-50 text-slate-950 font-semibold text-[12px]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'AI 提炼中...' : 'AI 提炼为流程任务'}</span>
          </button>
        </div>
      </div>

      {/* Excel/CSV Import & Filter Strip */}
      <div className="karst-panel rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#647B94] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索证据ID、渠道、区域或摘要..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7] placeholder:text-[#647B94]"
              />
            </div>

            <div className="flex items-center gap-1 bg-[#040A13] border border-[#1B334D] rounded-lg p-0.5">
              {(['全部', '负面', '中性', '正面'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSentimentFilter(s)}
                  className={`px-2.5 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
                    sentimentFilter === s
                      ? 'bg-[#123047] text-teal-300'
                      : 'text-[#7B92AA] hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Excel / CSV Upload */}
          <div className="flex flex-wrap items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-teal-400" />
            <select
              value={defaultOrigin}
              onChange={(e) => setDefaultOrigin(e.target.value as DataOriginType)}
              className="px-2.5 py-1.5 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {ORIGINS.map((o) => (
                <option key={o} value={o}>
                  导入默认口径：{o}
                </option>
              ))}
            </select>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10273F] hover:bg-[#173657] border border-[#24486D] text-[12px] text-teal-300"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>导入 Excel / CSV</span>
            </button>
          </div>
        </div>

        {previewRows.length > 0 && (
          <div className="karst-subpanel rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 border-teal-500/40">
            <div className="text-[12px] text-[#EDF2F7]">
              已解析 <strong>{previewName}</strong>（共 {previewRows.length} 条），默认标为：
              <SourceLabel source={defaultOrigin} className="ml-1" />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setPreviewRows([]);
                  setPreviewName('');
                }}
                className="px-3 py-1.5 rounded bg-[#0E2036] text-[12px] text-[#94A8BF]"
              >
                取消
              </button>
              <button
                onClick={handleConfirmImport}
                className="px-3.5 py-1.5 rounded bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-[12px]"
              >
                确认写入知识层
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Entry Form */}
      {showAddForm && (
        <form
          onSubmit={handleManualSubmit}
          className="karst-panel rounded-xl p-5 space-y-3 border-teal-500/40"
        >
          <div className="text-[14px] font-semibold text-[#EDF2F7]">录入新证据至 01 知识层</div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={mChannel}
              onChange={(e) => setMChannel(e.target.value)}
              placeholder="渠道（小红书/携程等）"
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            />
            <select
              value={mZone}
              onChange={(e) => setMZone(e.target.value as ScenicZone)}
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
            <select
              value={mCategory}
              onChange={(e) => setMCategory(e.target.value as EvidenceRecord['category'])}
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={mSentiment}
              onChange={(e) => setMSentiment(e.target.value as EvidenceRecord['sentiment'])}
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              <option value="负面">情绪：负面</option>
              <option value="中性">情绪：中性</option>
              <option value="正面">情绪：正面</option>
            </select>
            <select
              value={mOrigin}
              onChange={(e) => setMOrigin(e.target.value as DataOriginType)}
              className="px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
            >
              {ORIGINS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={mSummary}
            onChange={(e) => setMSummary(e.target.value)}
            placeholder="填写游客反馈原话或调研摘要..."
            className="w-full px-3 py-2 rounded-lg bg-[#040A13] border border-[#1B334D] text-[12px] text-[#EDF2F7]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-1.5 rounded-lg bg-[#0E2036] text-[12px] text-[#94A8BF]"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-semibold text-[12px]"
            >
              保存至证据表
            </button>
          </div>
        </form>
      )}

      {/* Strict 8-Field Table */}
      <div className="karst-panel rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-[#182D45] flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[#EDF2F7] text-[14px]">
            游客反馈证据表（共 {visibleRows.length} 条）
          </span>
          <span className="text-[#7890AA]">
            字段清单：①证据ID ②日期 ③渠道 ④区域 ⑤分类 ⑥原话摘要 ⑦情绪 ⑧数据口径
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#050C17] border-b border-[#182D45] text-[#7890AA]">
                <th className="py-2.5 px-4 font-medium whitespace-nowrap">证据ID</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">日期</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">来源渠道</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">涉及区域</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">问题分类</th>
                <th className="py-2.5 px-4 font-medium">原话摘要</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">情绪</th>
                <th className="py-2.5 px-3 font-medium whitespace-nowrap">数据口径</th>
                <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#13253B]">
              {visibleRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#0D1E33] transition-colors">
                  <td className="py-3 px-4 font-mono-tabular text-teal-300 whitespace-nowrap">
                    {row.id}
                  </td>
                  <td className="py-3 px-3 font-mono-tabular text-[#8FA5BE] whitespace-nowrap">
                    {row.date}
                  </td>
                  <td className="py-3 px-3 text-[#CBD5E1] whitespace-nowrap">{row.channel}</td>
                  <td className="py-3 px-3 text-[#CBD5E1] whitespace-nowrap">{row.zone}</td>
                  <td className="py-3 px-3 text-sky-300 whitespace-nowrap">{row.category}</td>
                  <td className="py-3 px-4 text-[#EDF2F7] max-w-md">{row.summary}</td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={
                        row.sentiment === '负面'
                          ? 'text-amber-400 font-medium'
                          : row.sentiment === '正面'
                          ? 'text-teal-300 font-medium'
                          : 'text-[#8FA5BE]'
                      }
                    >
                      {row.sentiment}
                    </span>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <SourceLabel source={row.dataOrigin} />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => deleteEvidence(row.id)}
                      className="inline-flex items-center gap-1 text-[#6F86A0] hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>删除</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
