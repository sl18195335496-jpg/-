import { CHAPTERS, PRE_TOUR_TASKS } from '../data/chapters';
import { HIDDEN_MISSIONS } from '../data/realScenicAndHidden';
import type { GameProgressState } from '../types/game';
import { getExplorerRank } from './storage';

/**
 * 绘制真实二维码或诚实占位框（绝不使用伪随机方块矩阵）
 */
function drawQrOrPlaceholder(
  ctx: CanvasRenderingContext2D,
  qrImage: HTMLImageElement | null | undefined,
  qx: number,
  qy: number,
  size: number,
  darkText = false
) {
  ctx.save();
  ctx.fillStyle = '#F6EFE2';
  ctx.fillRect(qx, qy, size, size);
  if (qrImage) {
    ctx.drawImage(qrImage, qx + 4, qy + 4, size - 8, size - 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = darkText ? 'rgba(30, 27, 24, 0.65)' : 'rgba(246, 239, 226, 0.68)';
    ctx.font = '400 13px "Noto Sans SC", sans-serif';
    ctx.fillText('扫码访问体验', qx + size / 2, qy + size + 18);
  } else {
    ctx.strokeStyle = 'rgba(20, 18, 16, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(qx + 6, qy + 6, size - 12, size - 12);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#554E46';
    ctx.font = '500 12px "Noto Sans SC", sans-serif';
    ctx.fillText('二维码', qx + size / 2, qy + size / 2 - 4);
    ctx.fillText('待配置链接', qx + size / 2, qy + size / 2 + 14);
    ctx.fillStyle = darkText ? 'rgba(30, 27, 24, 0.55)' : 'rgba(246, 239, 226, 0.5)';
    ctx.font = '400 12px "Noto Sans SC", sans-serif';
    ctx.fillText('待正式域名', qx + size / 2, qy + size + 18);
  }
  ctx.restore();
}

/**
 * 生成可真实下载的 PNG 个人探索档案 / 探秘护照分享海报
 */
export function renderPosterDataUrl(
  progress: GameProgressState,
  qrImage?: HTMLImageElement | null
): string {
  const width = 900;
  const height = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0B171D');
  bg.addColorStop(0.45, '#131614');
  bg.addColorStop(1, '#1F1811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.5, 220, 30, width * 0.5, 220, 420);
  glow.addColorStop(0, 'rgba(214, 176, 103, 0.22)');
  glow.addColorStop(1, 'rgba(214, 176, 103, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, 650);

  ctx.strokeStyle = 'rgba(214, 176, 103, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, width - 84, height - 84);
  ctx.strokeStyle = 'rgba(214, 176, 103, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(54, 54, width - 108, height - 108);

  ctx.fillStyle = '#D6B067';
  ctx.font = '500 22px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('湖南娄底新化 · 数字文旅探索档案', width / 2, 126);

  ctx.fillStyle = '#F6EFE2';
  ctx.font = '700 66px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('梅山龙宫 · 寻龙纪', width / 2, 220);

  ctx.fillStyle = 'rgba(246, 239, 226, 0.72)';
  ctx.font = '400 24px "Noto Serif SC", serif';
  ctx.fillText('一场跨越地质时间与梅山人文历史的数字探秘之旅', width / 2, 272);

  ctx.strokeStyle = 'rgba(214, 176, 103, 0.35)';
  ctx.beginPath();
  ctx.moveTo(160, 318);
  ctx.lineTo(width - 160, 318);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.fillRect(104, 362, width - 208, 220);
  ctx.strokeStyle = 'rgba(214, 176, 103, 0.25)';
  ctx.strokeRect(104, 362, width - 208, 220);

  const hiddenCount = progress.hiddenTasksFound.length;
  const rank = getExplorerRank(progress.collectedSeals.length, progress.score, hiddenCount);

  ctx.fillStyle = 'rgba(246, 239, 226, 0.6)';
  ctx.font = '400 20px "Noto Sans SC", sans-serif';
  ctx.fillText('寻龙调查员', width / 2, 412);

  ctx.fillStyle = '#F6EFE2';
  ctx.font = '700 44px "Noto Serif SC", serif';
  ctx.fillText(progress.explorerName || '寻龙调查员', width / 2, 472);

  ctx.fillStyle = '#D6B067';
  ctx.font = '500 24px "Noto Sans SC", sans-serif';
  ctx.fillText(`荣誉称号：${rank}`, width / 2, 528);

  const metricY = 668;
  const stats = [
    { label: '累计探索积分', value: `${progress.score}` },
    { label: '完成章节主印', value: `${progress.collectedSeals.length} / 5` },
    { label: '隐藏彩蛋印记', value: `${hiddenCount} / ${HIDDEN_MISSIONS.length}` },
  ];
  stats.forEach((s, idx) => {
    const cx = 210 + idx * 240;
    ctx.fillStyle = '#F6EFE2';
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.fillText(s.value, cx, metricY);
    ctx.fillStyle = 'rgba(246, 239, 226, 0.58)';
    ctx.font = '400 18px "Noto Sans SC", sans-serif';
    ctx.fillText(s.label, cx, metricY + 38);
  });

  ctx.fillStyle = 'rgba(214, 176, 103, 0.9)';
  ctx.font = '500 22px "Noto Serif SC", serif';
  ctx.fillText('五 枚 探 索 印 记 档 案', width / 2, 790);

  CHAPTERS.forEach((ch, idx) => {
    const earned = progress.collectedSeals.includes(ch.id);
    const sx = 156 + idx * 147;
    const sy = 875;

    ctx.save();
    ctx.fillStyle = earned ? ch.sealColorHex : 'rgba(255,255,255,0.04)';
    ctx.strokeStyle = earned ? '#F6EFE2' : 'rgba(214, 176, 103, 0.28)';
    ctx.lineWidth = earned ? 2.5 : 1.5;
    ctx.fillRect(sx - 44, sy - 44, 88, 88);
    ctx.strokeRect(sx - 44, sy - 44, 88, 88);

    ctx.fillStyle = earned ? '#FBF5EA' : 'rgba(246, 239, 226, 0.28)';
    ctx.font = '700 28px "Noto Serif SC", serif';
    ctx.fillText(ch.sealChars.slice(0, 1), sx, sy - 4);
    ctx.fillText(ch.sealChars.slice(1, 2), sx, sy + 28);
    ctx.restore();

    ctx.fillStyle = earned ? '#F6EFE2' : 'rgba(246, 239, 226, 0.42)';
    ctx.font = '400 17px "Noto Sans SC", sans-serif';
    ctx.fillText(ch.sealName, sx, sy + 72);
    ctx.fillStyle = earned ? '#D6B067' : 'rgba(246, 239, 226, 0.28)';
    ctx.font = '400 14px "Noto Sans SC", sans-serif';
    ctx.fillText(earned ? '已集齐' : '待解锁', sx, sy + 96);
  });

  // Compact row for the 3 hidden exploration seals
  HIDDEN_MISSIONS.forEach((hm, idx) => {
    const found = progress.hiddenTasksFound.includes(hm.id);
    const hx = 285 + idx * 165;
    const hy = 1010;
    ctx.save();
    ctx.fillStyle = found ? hm.color : 'rgba(255,255,255,0.04)';
    ctx.strokeStyle = found ? '#E8CFA0' : 'rgba(214, 176, 103, 0.25)';
    ctx.lineWidth = found ? 1.8 : 1;
    ctx.fillRect(hx - 21, hy - 21, 42, 42);
    ctx.strokeRect(hx - 21, hy - 21, 42, 42);
    ctx.fillStyle = found ? '#FBF5EA' : 'rgba(246, 239, 226, 0.28)';
    ctx.font = '600 14px "Noto Serif SC", serif';
    ctx.fillText(hm.sealChars, hx, hy + 5);
    ctx.restore();
    ctx.fillStyle = found ? '#E8CFA0' : 'rgba(246, 239, 226, 0.35)';
    ctx.font = '400 12px "Noto Sans SC", sans-serif';
    ctx.fillText(found ? '彩蛋已得' : '隐藏待寻', hx, hy + 36);
  });

  ctx.fillStyle = 'rgba(214, 176, 103, 0.12)';
  ctx.fillRect(104, 1064, width - 208, 56);
  ctx.fillStyle = '#F6EFE2';
  ctx.font = '500 20px "Noto Serif SC", serif';
  const scrollText =
    progress.collectedSeals.length >= 5
      ? '已集齐五枚主印记，成功解锁《龙宫秘卷》纪念档案！'
      : `尚余 ${5 - progress.collectedSeals.length} 枚主印记，继续探秘即可解锁《龙宫秘卷》。`;
  ctx.fillText(scrollText, width / 2, 1099);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(246, 239, 226, 0.78)';
  ctx.font = '500 20px "Noto Sans SC", sans-serif';
  ctx.fillText('安全提示：溶洞湿滑昏暗，请在安全休息区体验数字互动。', 104, 1170);
  ctx.fillStyle = 'rgba(246, 239, 226, 0.5)';
  ctx.font = '400 16px "Noto Sans SC", sans-serif';
  ctx.fillText('声明：《梅山寻龙图》、AI龙灵与印记剧情为原创虚构设定，非真实历史。', 104, 1204);
  ctx.fillText('权益说明：探索徽章及文创/门票券属概念展示，实际兑换须景区官方授权。', 104, 1232);

  const qx = width - 202;
  const qy = 1138;
  drawQrOrPlaceholder(ctx, qrImage, qx, qy, 98, false);

  return canvas.toDataURL('image/png');
}

export interface Chapter1CardInput {
  explorerName: string;
  completedAt: string;
  chapterScore: number;
  mountainSeal: boolean;
  historySeal: boolean;
  legendSeal: boolean;
}

/**
 * 生成第一章通关专属收藏卡 PNG（宣纸米白 × 墨黑 × 朱砂红 × 古铜金）
 */
export function renderChapter1CardDataUrl(data: Chapter1CardInput): string {
  const width = 900;
  const height = 1180;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm xuan paper gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#FBF6EC');
  bg.addColorStop(0.55, '#F4EBDC');
  bg.addColorStop(1, '#EBE0CC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Double archival frame
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, width - 84, height - 84);
  ctx.strokeStyle = 'rgba(179, 58, 46, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B33A2E';
  ctx.font = '500 22px "Noto Sans SC", sans-serif';
  ctx.fillText('梅山龙宫 · 寻龙纪 · 第一章通关收藏卡', width / 2, 134);

  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 60px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('古梅山探索档案', width / 2, 224);

  ctx.strokeStyle = 'rgba(30, 27, 24, 0.16)';
  ctx.beginPath();
  ctx.moveTo(150, 270);
  ctx.lineTo(width - 150, 270);
  ctx.stroke();

  // Explorer metadata panel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.fillRect(108, 316, width - 216, 178);
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.14)';
  ctx.strokeRect(108, 316, width - 216, 178);

  const infoItems = [
    { label: '寻龙调查员', value: data.explorerName || '寻龙调查员' },
    { label: '完成时间', value: data.completedAt },
    { label: '本章得分', value: `${data.chapterScore} 分` },
  ];
  infoItems.forEach((item, idx) => {
    const cx = 225 + idx * 225;
    ctx.fillStyle = 'rgba(30, 27, 24, 0.55)';
    ctx.font = '400 18px "Noto Sans SC", sans-serif';
    ctx.fillText(item.label, cx, 376);
    ctx.fillStyle = '#1E1B18';
    ctx.font = idx === 2 ? '700 32px "JetBrains Mono", monospace' : '600 24px "Noto Serif SC", serif';
    ctx.fillText(item.value, cx, 434);
  });

  // Three Chapter 1 Seals
  ctx.fillStyle = '#8D2D23';
  ctx.font = '500 22px "Noto Serif SC", serif';
  ctx.fillText('本 章 三 枚 探 索 印 记', width / 2, 578);

  const seals = [
    { chars: '山脉', name: '山脉印记', sub: '古梅山地域', color: '#2E6B5E', earned: data.mountainSeal },
    { chars: '历史', name: '历史印记', sub: '宋代开梅山', color: '#B33A2E', earned: data.historySeal },
    { chars: '传说', name: '传说印记', sub: '九龙峰叙事', color: '#2D6D7D', earned: data.legendSeal },
  ];
  seals.forEach((s, idx) => {
    const sx = 240 + idx * 210;
    const sy = 696;
    ctx.save();
    ctx.fillStyle = s.earned ? s.color : 'rgba(30, 27, 24, 0.05)';
    ctx.strokeStyle = s.earned ? '#FAF5EB' : 'rgba(30, 27, 24, 0.25)';
    ctx.lineWidth = 3;
    ctx.fillRect(sx - 56, sy - 56, 112, 112);
    ctx.strokeRect(sx - 56, sy - 56, 112, 112);
    ctx.strokeStyle = s.earned ? 'rgba(250, 245, 235, 0.5)' : 'rgba(30, 27, 24, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 46, sy - 46, 92, 92);

    ctx.fillStyle = s.earned ? '#FAF5EB' : 'rgba(30, 27, 24, 0.32)';
    ctx.font = '700 32px "Noto Serif SC", serif';
    ctx.fillText(s.chars.slice(0, 1), sx, sy - 6);
    ctx.fillText(s.chars.slice(1, 2), sx, sy + 32);
    ctx.restore();

    ctx.fillStyle = '#1E1B18';
    ctx.font = '600 22px "Noto Serif SC", serif';
    ctx.fillText(s.name, sx, sy + 94);
    ctx.fillStyle = 'rgba(30, 27, 24, 0.6)';
    ctx.font = '400 16px "Noto Sans SC", sans-serif';
    ctx.fillText(s.sub, sx, sy + 124);
  });

  // Closing quote
  ctx.strokeStyle = 'rgba(179, 58, 46, 0.28)';
  ctx.beginPath();
  ctx.moveTo(140, 898);
  ctx.lineTo(width - 140, 898);
  ctx.stroke();

  ctx.fillStyle = '#1E1B18';
  ctx.font = '600 26px "Noto Serif SC", serif';
  ctx.fillText('“山有来历，水有回声，', width / 2, 956);
  ctx.fillText('传说之外，还有等待发现的真实梅山。”', width / 2, 998);

  ctx.fillStyle = 'rgba(30, 27, 24, 0.5)';
  ctx.font = '400 16px "Noto Sans SC", sans-serif';
  ctx.fillText('注：《梅山寻龙图》与 AI 龙灵属原创虚构设定；九龙传说属地方传说，非信史。', width / 2, 1084);

  return canvas.toDataURL('image/png');
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * 生成真实可查看、保存与下载的「游前探索任务卡」PNG
 */
export function renderPreTourTaskCardDataUrl(
  progress: GameProgressState,
  qrImage?: HTMLImageElement | null
): string {
  const width = 900;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Paper archival backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#F9F3E7');
  bg.addColorStop(0.55, '#F0E6D4');
  bg.addColorStop(1, '#E7D9C1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(30, 27, 24, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, width - 80, height - 80);
  ctx.strokeStyle = 'rgba(46, 107, 94, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(54, 54, width - 108, height - 108);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2E6B5E';
  ctx.font = '600 20px "Noto Sans SC", sans-serif';
  ctx.fillText('梅山龙宫 · 寻龙纪 · 游前探索任务卡', width / 2, 122);

  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 52px "Noto Serif SC", "Songti SC", serif';
  ctx.fillText('实地探访安全清单', width / 2, 198);

  ctx.fillStyle = 'rgba(30, 27, 24, 0.68)';
  ctx.font = '400 20px "Noto Sans SC", sans-serif';
  const savedLabel = progress.preTourTaskCardSavedAt || '实时生成预览';
  ctx.fillText(
    `寻龙调查员：${progress.explorerName || '寻龙调查员'}   ·   生成日期：${savedLabel}`,
    width / 2,
    248
  );

  ctx.strokeStyle = 'rgba(30, 27, 24, 0.16)';
  ctx.beginPath();
  ctx.moveTo(96, 286);
  ctx.lineTo(width - 96, 286);
  ctx.stroke();

  // Safety highlight banner
  ctx.fillStyle = 'rgba(46, 107, 94, 0.11)';
  ctx.fillRect(96, 314, width - 192, 92);
  ctx.strokeStyle = 'rgba(46, 107, 94, 0.38)';
  ctx.strokeRect(96, 314, width - 192, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1B4B42';
  ctx.font = '700 20px "Noto Sans SC", sans-serif';
  ctx.fillText('游中安全原则：请勿在行走或乘船途中操作手机', 124, 352);
  ctx.fillStyle = '#2B4A45';
  ctx.font = '400 17px "Noto Sans SC", sans-serif';
  ctx.fillText('溶洞内湿滑、阶梯多且光照较弱，请在游客中心、洞口广场或安全休息区互动。', 124, 384);

  // Task checklist cards
  let y = 442;
  PRE_TOUR_TASKS.forEach((task, idx) => {
    const chEarned = progress.collectedSeals.includes(task.chapter);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.fillRect(96, y, width - 192, 138);
    ctx.strokeStyle = chEarned ? 'rgba(46, 107, 94, 0.45)' : 'rgba(30, 27, 24, 0.14)';
    ctx.strokeRect(96, y, width - 192, 138);

    // Square stamp checkbox
    ctx.fillStyle = chEarned ? '#2E6B5E' : 'transparent';
    ctx.strokeStyle = chEarned ? '#2E6B5E' : 'rgba(30, 27, 24, 0.32)';
    ctx.lineWidth = 2;
    ctx.fillRect(122, y + 26, 30, 30);
    ctx.strokeRect(122, y + 26, 30, 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = chEarned ? '#FAF5EB' : '#554E46';
    ctx.font = '700 16px "Noto Sans SC", sans-serif';
    ctx.fillText(chEarned ? '✓' : `${idx + 1}`, 137, y + 47);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#B33A2E';
    ctx.font = '600 17px "Noto Sans SC", sans-serif';
    ctx.fillText(`第 ${task.chapter} 章 · ${task.locationTip}`, 172, y + 46);

    ctx.fillStyle = '#1E1B18';
    ctx.font = '600 20px "Noto Serif SC", serif';
    const titleLines = wrapCanvasText(ctx, task.taskTitle, width - 300);
    titleLines.slice(0, 2).forEach((ln, li) => {
      ctx.fillText(ln, 172, y + 78 + li * 26);
    });

    ctx.fillStyle = 'rgba(30, 27, 24, 0.62)';
    ctx.font = '400 15px "Noto Sans SC", sans-serif';
    ctx.fillText(task.safetyNote, 172, y + 122);

    y += 156;
  });

  // Footer with real QR
  ctx.strokeStyle = 'rgba(30, 27, 24, 0.16)';
  ctx.beginPath();
  ctx.moveTo(96, 1086);
  ctx.lineTo(width - 96, 1086);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1E1B18';
  ctx.font = '600 22px "Noto Serif SC", serif';
  ctx.fillText('“先读历史与成因，再看真实溶洞奇观。”', 96, 1138);
  ctx.fillStyle = 'rgba(30, 27, 24, 0.62)';
  ctx.font = '400 16px "Noto Sans SC", sans-serif';
  ctx.fillText(`当前探索进度：主印记 ${progress.collectedSeals.length}/5 · 隐藏彩蛋 ${progress.hiddenTasksFound.length}/3 · 积分 ${progress.score}`, 96, 1172);
  ctx.fillStyle = 'rgba(30, 27, 24, 0.48)';
  ctx.font = '400 14px "Noto Sans SC", sans-serif';
  ctx.fillText('注：开放时间、游览动线与票务信息请以梅山龙宫景区官方公告为准。', 96, 1204);

  drawQrOrPlaceholder(ctx, qrImage, width - 196, 1104, 96, true);

  return canvas.toDataURL('image/png');
}
