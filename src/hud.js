import { easeOutBack, clamp, posMod } from './math.js';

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

function drawECGStrip(ctx, time, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 18, 24, 0.78)';
  drawRoundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 93, 86, 0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const midY = y + h * 0.58;
  ctx.beginPath();
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const px = x + 22 + u * (w - 44);
    const ph = posMod(u * 2.6 - time * 1.15, 1);
    let dy = 0;
    if (ph > 0.18 && ph < 0.28) dy = -12 * Math.sin(((ph - 0.18) / 0.1) * Math.PI);
    else if (ph >= 0.36 && ph < 0.40) dy = 14;
    else if (ph >= 0.40 && ph < 0.45) dy = -56 * Math.sin(((ph - 0.40) / 0.05) * Math.PI);
    else if (ph >= 0.45 && ph < 0.50) dy = 22 * Math.sin(((ph - 0.45) / 0.05) * Math.PI);
    else if (ph > 0.62 && ph < 0.78) dy = -16 * Math.sin(((ph - 0.62) / 0.16) * Math.PI);
    if (i === 0) ctx.moveTo(px, midY + dy);
    else ctx.lineTo(px, midY + dy);
  }
  ctx.strokeStyle = '#e85d56';
  ctx.lineWidth = 4;
  ctx.shadowColor = 'rgba(232, 93, 86, 0.7)';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();
}

export function drawEditorialHUD(ctx, state, lang, time) {
  const { shot, index, u, norm } = state;
  const copy = (shot.hud && (shot.hud[lang] || shot.hud.en)) || { tag: '', title: '', stat: '' };
  const isCalm = index >= 6;
  const accent = isCalm ? '#f4b942' : '#e85d56';

  ctx.clearRect(0, 0, 1080, 1920);

  // Subtle editorial vignette
  const vig = ctx.createRadialGradient(540, 960, 420, 540, 960, 1180);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,8,12,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1080, 1920);

  // Top progress hair-line
  ctx.fillStyle = 'rgba(244, 241, 234, 0.14)';
  ctx.fillRect(72, 96, 936, 6);
  ctx.fillStyle = accent;
  ctx.fillRect(72, 96, 936 * clamp(norm, 0, 1), 6);

  // Shot-specific ECG telemetry strip on Shot 3 (60 studies)
  if (shot.diorama === 'telemetry_heart') {
    drawECGStrip(ctx, time, 110, 1340, 860, 140);
  }

  // Lower-third editorial card (above platform UI safe zone)
  const pop = easeOutBack(clamp(u / 0.12, 0, 1));
  const cardY = 1525 + (1 - pop) * 32;
  ctx.save();
  ctx.globalAlpha = clamp(u / 0.08, 0, 1);
  ctx.fillStyle = 'rgba(15, 18, 24, 0.84)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 28;
  drawRoundRect(ctx, 76, cardY, 928, 210, 24);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = isCalm ? 'rgba(244, 185, 66, 0.42)' : 'rgba(232, 93, 86, 0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Accent vertical bar
  ctx.fillStyle = accent;
  drawRoundRect(ctx, 104, cardY + 34, 8, 142, 4);
  ctx.fill();

  // Eyebrow / Tag
  ctx.fillStyle = accent;
  ctx.font = '700 26px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(copy.tag, 136, cardY + 62);

  // Main Title
  ctx.fillStyle = '#f4f1ea';
  ctx.font = '800 44px Inter, -apple-system, sans-serif';
  ctx.fillText(copy.title, 136, cardY + 122);

  // Stat line
  ctx.fillStyle = 'rgba(244, 241, 234, 0.72)';
  ctx.font = '600 26px Inter, -apple-system, sans-serif';
  ctx.fillText(copy.stat, 136, cardY + 168);
  ctx.restore();
}
