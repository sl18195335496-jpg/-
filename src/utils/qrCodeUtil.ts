import QRCode from 'qrcode';

/**
 * 获取当前项目真实可访问链接；若处于无 origin 的异常环境则返回 null
 */
export function getShareableProjectUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const origin = window.location.origin;
  if (!origin || origin === 'null' || !/^https?:\/\//i.test(origin)) {
    return null;
  }
  return origin;
}

/**
 * 生成真实可扫描二维码 DataURL（基于当前实际项目地址）
 */
export async function generateRealQrDataUrl(targetUrl?: string | null): Promise<string | null> {
  const url = targetUrl ?? getShareableProjectUrl();
  if (!url) return null;
  try {
    return await QRCode.toDataURL(url, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#141210',
        light: '#F6EFE2',
      },
    });
  } catch {
    return null;
  }
}

/**
 * 在 Canvas 上绘制真实二维码图片（无可用 URL 时绘制明确标注的占位框，绝不使用随机伪二维码）
 */
export async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
