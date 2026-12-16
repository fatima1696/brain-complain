import { easeOutBack, clamp } from './math.js';

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawSyncedCaptions(ctx, captionsData, time) {
  if (!captionsData || !Array.isArray(captionsData.phrases)) return;

  const phrases = captionsData.phrases;
  let activePhrase = null;
  for (let i = 0; i < phrases.length; i++) {
    const p = phrases[i];
    const nextP = phrases[i + 1];
    const endBound = nextP && (nextP.start - p.end < 0.65)
      ? Math.max(p.end, nextP.start - 0.06)
      : p.end + 0.18;
    if (time >= p.start - 0.04 && time <= endBound) {
      activePhrase = p;
      break;
    }
  }
  if (!activePhrase || !activePhrase.words || activePhrase.words.length === 0) return;

  ctx.save();
  const centerX = 540;
  const centerY = 235;
  const fontSize = 54;
  ctx.font = `900 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'middle';

  const gap = 18;
  const widths = activePhrase.words.map((w) => ctx.measureText(w.word).width);
  const rawTotal = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  const scale = rawTotal > 880 ? 880 / rawTotal : 1;

  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);

  const padX = 32;
  const padY = 22;
  const boxW = rawTotal + padX * 2;
  const boxH = fontSize + padY * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(15, 18, 24, 0.86)';
  drawRoundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 185, 66, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  let cursorX = -rawTotal / 2;
  activePhrase.words.forEach((w, idx) => {
    const ww = widths[idx];
    const isActive = time >= w.start - 0.03 && time <= w.end + 0.06;
    const isPast = time > w.end + 0.06;
    const wx = cursorX + ww / 2;

    if (isActive) {
      const pop = easeOutBack(clamp((time - (w.start - 0.03)) / 0.11, 0, 1));
      ctx.save();
      ctx.translate(wx, 0);
      ctx.scale(1 + 0.07 * pop, 1 + 0.07 * pop);
      ctx.shadowColor = 'rgba(244, 185, 66, 0.55)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#f4b942';
      drawRoundRect(ctx, -ww / 2 - 12, -fontSize / 2 - 7, ww + 24, fontSize + 14, 13);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f1218';
      ctx.textAlign = 'center';
      ctx.fillText(w.word, 0, 2);
      ctx.restore();
    } else {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0c0f14';
      ctx.strokeText(w.word, wx, 2);
      ctx.fillStyle = isPast ? '#f4f1ea' : 'rgba(244, 241, 234, 0.78)';
      ctx.fillText(w.word, wx, 2);
      ctx.restore();
    }
    cursorX += ww + gap;
  });

  ctx.restore();
}
