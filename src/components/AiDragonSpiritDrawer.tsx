import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Compass, HelpCircle, Loader2, Mountain, Send, ShieldAlert, X } from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import { searchLocalKnowledgeBase } from '../data/knowledgeBase';
import { CHAPTER_LAYERED_HINTS } from '../data/realScenicAndHidden';
import type { AudienceMode, ChapterId, DragonSpiritMessage, SpiritTopicTab } from '../types/game';

interface AiDragonSpiritDrawerProps {
  open: boolean;
  audienceMode: AudienceMode;
  activeChapterId: ChapterId | null;
  initialPrompt?: string | null;
  onChangeAudience: (mode: AudienceMode) => void;
  onClose: () => void;
  onClearInitialPrompt: () => void;
}

const TOPIC_PROMPTS: Record<Exclude<SpiritTopicTab, 'hint'>, string[]> = {
  meishan: [
    '古梅山是什么地域概念？',
    '宋代开梅山发生在哪一年？',
    '九龙峰与梅山龙宫有什么传说？',
    '张五郎为什么是倒立的？',
    '梅山傩戏和新化山歌是什么？',
  ],
  cave: [
    '钟乳石和石笋是怎么形成的？',
    '什么是喀斯特地貌？',
    '地下河与峡谷云天有什么特点？',
    '哪吒出世是真实神话遗迹吗？',
    '溶洞里有哪些安全注意事项？',
  ],
};

export const AiDragonSpiritDrawer: React.FC<AiDragonSpiritDrawerProps> = ({
  open,
  audienceMode,
  activeChapterId,
  initialPrompt,
  onChangeAudience,
  onClose,
  onClearInitialPrompt,
}) => {
  const [topicTab, setTopicTab] = useState<SpiritTopicTab>('meishan');
  const [engine, setEngine] = useState<'local' | 'gemini'>('local');
  const [healthState, setHealthState] = useState<'checking' | 'live' | 'local-only'>('checking');
  const [hintLayer, setHintLayer] = useState<number>(1);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<DragonSpiritMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'local',
      audience: audienceMode,
      grounded: true,
      text:
        audienceMode === 'child'
          ? '嗨，小探险家！我是你的 AI 龙灵向导。想听故事选“讲讲梅山”，想看溶洞秘密选“带我探洞”，卡关了就点“帮我解谜”哦！'
          : '你好，寻龙调查员。我是 AI 龙灵（原创数字向导）。你可以切换上方三个向导入口：“讲讲梅山”“带我探洞”或“帮我解谜”。本地模式基于审核知识库模拟问答，无资料依据的问题绝不编造。',
      timestamp: '向导就绪',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const currentChapter: ChapterId = activeChapterId || 1;
  const currentChapterMeta = CHAPTERS.find((c) => c.id === currentChapter);
  const chapterHintPack = CHAPTER_LAYERED_HINTS[currentChapter];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    setHintLayer(1);
  }, [activeChapterId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setHealthState('checking');
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const configured = Boolean(data && data.aiConfigured);
        setHealthState(configured ? 'live' : 'local-only');
        if (!configured && engine === 'gemini') {
          setEngine('local');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHealthState('local-only');
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submitQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || loading) return;

    const userMsg: DragonSpiritMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode: engine,
      audience: audienceMode,
      text: q,
      timestamp: '刚刚',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    if (engine === 'local') {
      const { matched, grounded } = searchLocalKnowledgeBase(q);
      if (!grounded) {
        const reply: DragonSpiritMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          mode: 'local',
          audience: audienceMode,
          grounded: false,
          text:
            '当前已审核的梅山龙宫知识库中暂无这条资料，我不能为你编造答案。涉及票价、实时开放时间或优惠政策，请以梅山龙宫景区官方公告为准。你可以试试切换“讲讲梅山”或“带我探洞”。',
          timestamp: '审核知识库模拟问答',
        };
        setMessages((prev) => [...prev, reply]);
        return;
      }

      const combined = matched
        .map((entry) =>
          audienceMode === 'child' ? entry.childExplanation : entry.youthExplanation
        )
        .join('\n\n');

      const reply: DragonSpiritMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        mode: 'local',
        audience: audienceMode,
        grounded: true,
        text: combined,
        sources: matched.map((m) => ({
          title: m.title,
          source: m.source,
          factType: m.factType,
        })),
        timestamp: '审核知识库模拟问答',
      };
      setMessages((prev) => [...prev, reply]);
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/dragon-spirit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, audience: audienceMode }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || '服务端 AI 龙灵调用失败');
      }
      const reply: DragonSpiritMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        mode: 'gemini',
        audience: audienceMode,
        grounded: Boolean(data.grounded),
        text: data.answer,
        sources: data.sources || [],
        timestamp: 'Gemini 实时讲解',
      };
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '连接 AI 龙灵服务失败';
      const reply: DragonSpiritMessage = {
        id: `e-${Date.now()}`,
        role: 'assistant',
        mode: 'gemini',
        audience: audienceMode,
        grounded: false,
        text: msg,
        error: msg,
        timestamp: '服务提示',
      };
      setMessages((prev) => [...prev, reply]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt) {
      setTopicTab('meishan');
      submitQuestion(initialPrompt);
      onClearInitialPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/62 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="AI 龙灵数字向导"
    >
      <div className="w-full max-w-md h-full bg-[#09181F] border-l border-[#C8A15A]/28 text-[#F3EDE2] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/12 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#FBF6EA]">
              AI 龙灵数字向导
            </h2>
            <p className="text-[11px] text-[#D7CFC0]/72 mt-0.5">
              {healthState === 'checking'
                ? '正在检测服务端模型状态…'
                : healthState === 'live'
                ? '实时模型已就绪 · 支持知识库与实时问答切换'
                : '未配置实时密钥 · 当前使用本地审核知识库模拟问答'}
            </p>
            {activeChapterId && currentChapterMeta && (
              <p className="text-[11px] text-[#D6B067] mt-1">
                已自动识别当前章节：{currentChapterMeta.numberLabel} · {currentChapterMeta.title}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭 AI 龙灵"
            className="w-9 h-9 flex items-center justify-center hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Core Guide Entries */}
        <div className="grid grid-cols-3 border-b border-white/12 bg-[#071217]">
          {[
            { id: 'meishan' as SpiritTopicTab, label: '讲讲梅山', icon: <Compass className="w-3.5 h-3.5" /> },
            { id: 'cave' as SpiritTopicTab, label: '带我探洞', icon: <Mountain className="w-3.5 h-3.5" /> },
            { id: 'hint' as SpiritTopicTab, label: '帮我解谜', icon: <HelpCircle className="w-3.5 h-3.5" /> },
          ].map((t) => {
            const active = topicTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTopicTab(t.id)}
                className={`py-3 text-xs font-medium inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#C8A15A] text-[#E6C782] bg-white/[0.03]'
                    : 'border-transparent text-[#D7CFC0]/65 hover:text-[#F3EDE2]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Audience & Engine Toggles */}
        <div className="px-5 py-2.5 border-b border-white/10 bg-[#071319] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex border border-white/12">
            <button
              type="button"
              onClick={() => onChangeAudience('child')}
              className={`px-2.5 py-1 cursor-pointer transition-colors ${
                audienceMode === 'child'
                  ? 'bg-[#C8A15A] text-[#091A22] font-semibold'
                  : 'text-[#F3EDE2]/70'
              }`}
            >
              儿童讲解
            </button>
            <button
              type="button"
              onClick={() => onChangeAudience('youth')}
              className={`px-2.5 py-1 cursor-pointer transition-colors ${
                audienceMode === 'youth'
                  ? 'bg-[#C8A15A] text-[#091A22] font-semibold'
                  : 'text-[#F3EDE2]/70'
              }`}
            >
              青年讲解
            </button>
          </div>

          <div className="inline-flex border border-white/12">
            <button
              type="button"
              onClick={() => setEngine('local')}
              className={`px-2.5 py-1 cursor-pointer transition-colors ${
                engine === 'local'
                  ? 'bg-[#58A8A0] text-[#071A24] font-semibold'
                  : 'text-[#F3EDE2]/70'
              }`}
            >
              审核知识库
            </button>
            <button
              type="button"
              onClick={() => setEngine('gemini')}
              title={
                healthState === 'live'
                  ? '切换到服务端 Gemini 实时讲解'
                  : '未检测到服务端密钥，切换后点击发送将提示配置状态'
              }
              className={`px-2.5 py-1 cursor-pointer transition-colors ${
                engine === 'gemini'
                  ? 'bg-[#58A8A0] text-[#071A24] font-semibold'
                  : 'text-[#F3EDE2]/70'
              }`}
            >
              {healthState === 'live' ? 'Gemini实时' : 'Gemini(未配置)'}
            </button>
          </div>
        </div>

        {/* Layered Puzzle Hint View vs Chat Messages */}
        {topicTab === 'hint' ? (
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
            <div className="border-b border-white/12 pb-4">
              <p className="text-xs text-[#C8A15A] mb-1">当前定位章节</p>
              <h3 className="font-display text-xl font-bold text-[#FBF6EA]">
                {chapterHintPack.title}
              </h3>
              <p className="text-xs text-[#D7CFC0]/65 mt-1.5 leading-relaxed">
                为保留解谜乐趣，提示分为三层递进展开，建议先看第 1 层思考，再按需解锁更多线索。
              </p>
            </div>

            <div className="space-y-3">
              {chapterHintPack.layers.slice(0, hintLayer).map((layerText, i) => (
                <div
                  key={layerText}
                  className="border border-[#C8A15A]/30 bg-white/[0.04] p-4 text-sm leading-relaxed text-[#F3EDE2] animate-chapter"
                >
                  <p className="text-[11px] text-[#D6B067] mb-1 font-mono-tabular">
                    HINT · LAYER {i + 1}
                  </p>
                  {layerText}
                </div>
              ))}
            </div>

            {hintLayer < chapterHintPack.layers.length && (
              <button
                type="button"
                onClick={() => setHintLayer((l) => Math.min(3, l + 1))}
                className="w-full py-3 min-h-[44px] border border-[#C8A15A]/55 text-xs font-semibold text-[#E6C782] hover:bg-[#C8A15A] hover:text-[#09181F] transition-colors cursor-pointer"
              >
                展开第 {hintLayer + 1} 层提示
              </button>
            )}

            <button
              type="button"
              onClick={() => setTopicTab('meishan')}
              className="text-xs text-[#58A8A0] underline underline-offset-4 cursor-pointer"
            >
              返回自由问答模式
            </button>
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-[#C8A15A] text-[#091A22] font-medium'
                        : m.error
                        ? 'bg-[#4C1E1B]/80 border border-[#D96B5E]/40 text-[#FCE4DF]'
                        : 'bg-white/[0.05] border border-white/12 text-[#F3EDE2]'
                    }`}
                  >
                    {m.role === 'assistant' && m.grounded === false && !m.error && (
                      <div className="flex items-center gap-1.5 text-xs text-[#E4B86D] mb-1.5 font-medium">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>无审核资料依据 · 拒绝编造</span>
                      </div>
                    )}
                    {m.text}
                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-white/12 space-y-1">
                        {m.sources.map((s) => (
                          <p
                            key={s.title}
                            className="text-[11px] text-[#D7CFC0]/68 flex items-start gap-1.5"
                          >
                            <BookOpen className="w-3 h-3 shrink-0 mt-0.5 text-[#58A8A0]" />
                            <span>
                              [{s.factType}] {s.title} — {s.source}
                            </span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-[#D7CFC0]/45 mt-1 px-1">
                    {m.timestamp}
                  </span>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#D7CFC0]/70 px-1">
                  <Loader2 className="w-4 h-4 animate-spin text-[#58A8A0]" />
                  <span>AI 龙灵正在核对审核知识库…</span>
                </div>
              )}
            </div>

            {/* Topic quick prompts */}
            <div className="px-5 py-2.5 border-t border-white/10 flex gap-2 overflow-x-auto">
              {TOPIC_PROMPTS[topicTab].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => submitQuestion(s)}
                  className="px-3 py-1.5 border border-white/15 bg-white/[0.03] hover:border-[#C8A15A]/60 text-[11px] text-[#E9DFCE] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion(input);
              }}
              className="px-4 py-3 border-t border-white/12 bg-[#071319] flex items-center gap-2 pb-safe"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  topicTab === 'meishan' ? '询问古梅山历史或文化…' : '询问溶洞、钟乳石或暗河…'
                }
                className="flex-1 min-w-0 h-11 px-3.5 bg-white/[0.06] border border-white/15 text-sm text-[#F3EDE2] placeholder:text-[#D7CFC0]/45 focus:outline-none focus:border-[#C8A15A]"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="发送问题"
                className="h-11 px-4 bg-[#C8A15A] text-[#091A22] font-semibold text-xs hover:bg-[#D8B672] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>发送</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
