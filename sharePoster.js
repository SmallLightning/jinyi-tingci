// 《锦衣听辞》电影级水墨鎏金战报海报生成器（1080×1440 高清 PNG · 先预览再保存）
// 设计语言：参考《燕云十六声》《黑神话》级高级国风宣发海报——
// 放弃廉价矢量简笔画与堆砌圆角方框，用「全出血高清原画 + 水墨羽化留白 + 竖排书法题款 + 无框极简排版 + 唯一朱红印章」做出真正高级可发朋友圈的质感。

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function dedupeTags(tags = []) {
  const counts = new Map();
  for (const raw of tags) {
    const clean = String(raw).replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').trim();
    if (!clean) continue;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([name, n]) => (n > 1 ? `${name} ×${n}` : name));
}

function drawVerticalCalligraphy(ctx, text, x, startY, fontSize, step, color, shadow = true) {
  ctx.save();
  ctx.font = `bold ${fontSize}px "Songti SC", "STSong", "FangSong", "SimSun", serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  if (shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 18;
  }
  Array.from(text).forEach((ch, idx) => {
    ctx.fillText(ch, x, startY + idx * step);
  });
  ctx.restore();
}

function drawSmallSeal(ctx, x, y, size, line1, line2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#a82219';
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = 'rgba(255, 232, 200, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-size / 2 + 3, -size / 2 + 3, size - 6, size - 6);
  ctx.font = `bold ${Math.round(size * 0.34)}px "Songti SC", "STSong", serif`;
  ctx.fillStyle = '#f8e9d2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 0, -size * 0.17);
  ctx.fillText(line2, 0, size * 0.19);
  ctx.restore();
}

export async function renderSharePosterDataUrl({
  mode = 'endless',
  title = '无尽无双 · 殿内斩将录',
  subtitle = '万历年间 · 北镇抚司密档',
  sealText = '锦衣\n无双',
  rankBadge = '无双',
  stats = [],
  tags = [],
  quote = '一刀断风霜，飞鱼镇皇陵。',
  bgUrl = './assets/menu_hero_bg.png',
} = {}) {
  const W = 1080;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. 深墨曜黑底（克制、沉稳、高级感基调）
  ctx.fillStyle = '#0e0a09';
  ctx.fillRect(0, 0, W, H);

  // 2. 全出血高清明代主视觉原画占 66% 画面，底部自然水墨晕染过渡
  const bgImg = await loadImage(bgUrl);
  if (bgImg) {
    ctx.save();
    const heroH = 980;
    const scale = Math.max(W / bgImg.width, heroH / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (W - dw) / 2, 0, dw, dh);

    // 电影级暗角与水墨渐变融合（保证人物/建筑主体清晰突出，四角与底部沉入墨色）
    const topShade = ctx.createLinearGradient(0, 0, 0, 320);
    topShade.addColorStop(0, 'rgba(12, 8, 7, 0.72)');
    topShade.addColorStop(1, 'rgba(12, 8, 7, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, W, 320);

    const sideShade = ctx.createLinearGradient(0, 0, W * 0.42, 0);
    sideShade.addColorStop(0, 'rgba(12, 8, 7, 0.78)');
    sideShade.addColorStop(1, 'rgba(12, 8, 7, 0)');
    ctx.fillStyle = sideShade;
    ctx.fillRect(0, 0, W * 0.42, heroH);

    const bottomFade = ctx.createLinearGradient(0, 560, 0, heroH);
    bottomFade.addColorStop(0, 'rgba(14, 10, 9, 0)');
    bottomFade.addColorStop(0.58, 'rgba(14, 10, 9, 0.78)');
    bottomFade.addColorStop(1, '#0e0a09');
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, 560, W, heroH - 560);
    ctx.restore();
  }

  // 3. 极细单线香槟金内框（高定画册感，不花哨）
  ctx.strokeStyle = 'rgba(218, 184, 122, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, W - 88, H - 88);

  // 4. 极少而精致的暖金微尘（克制点缀，绝不杂乱）
  for (let i = 0; i < 34; i++) {
    const px = ((i * 257 + 113) % (W - 120)) + 60;
    const py = ((i * 191 + 79) % 860) + 60;
    const r = 1 + (i % 3) * 0.9;
    ctx.fillStyle = `rgba(246, 218, 156, ${0.18 + (i % 4) * 0.1})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. 左上非对称「竖排书法主标题 + 极简朱红小印」（如明代名画题款）
  drawVerticalCalligraphy(ctx, '锦衣听辞', 124, 152, 74, 86, '#f4e4c4', true);
  const sealParts = String(sealText).split('\n');
  drawSmallSeal(ctx, 124, 476, 46, sealParts[0] || '锦衣', sealParts[1] || '无双');

  // 竖排副题（紧贴主标题右侧，疏朗有呼吸感）
  ctx.save();
  ctx.strokeStyle = 'rgba(218, 184, 122, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(186, 104);
  ctx.lineTo(186, 412);
  ctx.stroke();
  ctx.restore();
  drawVerticalCalligraphy(ctx, subtitle.replace(/\s+/g, ''), 214, 134, 22, 30, 'rgba(232, 206, 162, 0.78)', true);

  // 6. 右下视觉焦点：水墨笔触衬底 + 巨幅烫金称号大字（无廉价圆框！）
  ctx.save();
  const rankY = 825;
  // 柔和暗红晕染笔触
  const brush = ctx.createRadialGradient(W - 210, rankY - 12, 16, W - 210, rankY - 12, 175);
  brush.addColorStop(0, 'rgba(168, 34, 25, 0.52)');
  brush.addColorStop(0.55, 'rgba(120, 22, 16, 0.16)');
  brush.addColorStop(1, 'rgba(14, 10, 9, 0)');
  ctx.fillStyle = brush;
  ctx.beginPath();
  ctx.arc(W - 210, rankY - 12, 175, 0, Math.PI * 2);
  ctx.fill();

  // 称号上方小字
  ctx.font = '20px "Songti SC", "STSong", serif';
  ctx.fillStyle = 'rgba(218, 184, 122, 0.75)';
  ctx.textAlign = 'right';
  ctx.fillText(mode === 'endless' ? '御 赐 战 阶' : '御 批 评 级', W - 92, rankY - 92);

  // 巨幅金属渐变书法称号
  const rankGrad = ctx.createLinearGradient(W - 340, rankY - 70, W - 80, rankY + 30);
  rankGrad.addColorStop(0, '#fff4d2');
  rankGrad.addColorStop(0.5, '#e5bc70');
  rankGrad.addColorStop(1, '#c48d3f');
  ctx.font = 'bold 124px "Songti SC", "STSong", "SimSun", serif';
  ctx.fillStyle = rankGrad;
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 24;
  ctx.fillText(rankBadge, W - 86, rankY + 18);
  ctx.restore();

  // 左侧战报大标题（与右侧战阶形成黄金视觉平衡）
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 42px "Songti SC", "STSong", serif';
  ctx.fillStyle = '#f5ead6';
  ctx.fillText(title.split('·')[0].trim(), 88, 796);
  ctx.font = '24px "Songti SC", "STSong", serif';
  ctx.fillStyle = '#cfa76a';
  ctx.fillText(title.includes('·') ? title.split('·').slice(1).join('·').trim() : '北镇抚司实录', 88, 838);
  ctx.restore();

  // 7. 荣耀战绩主视觉荣耀带（大号烫金立体数字 + 暖金背光 + 强对比标签，成就感拉满！）
  const stripY = 894;
  const stripH = 196;
  // 柔和暗金绛红荣耀底座
  const pedGrad = ctx.createLinearGradient(72, stripY, W - 72, stripY + stripH);
  pedGrad.addColorStop(0, 'rgba(64, 24, 16, 0.72)');
  pedGrad.addColorStop(0.5, 'rgba(92, 32, 20, 0.84)');
  pedGrad.addColorStop(1, 'rgba(54, 20, 14, 0.72)');
  ctx.fillStyle = pedGrad;
  ctx.fillRect(72, stripY, W - 144, stripH);

  // 上下双层鎏金辉线
  const lineG = ctx.createLinearGradient(72, 0, W - 72, 0);
  lineG.addColorStop(0, 'rgba(248, 216, 150, 0.15)');
  lineG.addColorStop(0.5, '#ffe8a8');
  lineG.addColorStop(1, 'rgba(248, 216, 150, 0.15)');
  ctx.fillStyle = lineG;
  ctx.fillRect(72, stripY, W - 144, 3);
  ctx.fillRect(72, stripY + stripH - 3, W - 144, 3);

  const shownStats = stats.slice(0, 4);
  const colW = (W - 144) / Math.max(1, shownStats.length);
  const statPalettes = ['#ffe8a3', '#a6f4d8', '#ff9685', '#ffd27d'];
  shownStats.forEach((st, idx) => {
    const cx = 72 + colW * idx + colW / 2;
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(248, 216, 150, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(72 + colW * idx, stripY + 32);
      ctx.lineTo(72 + colW * idx, stripY + stripH - 32);
      ctx.stroke();
    }

    // 数字背后暖金高光背光
    const numGlow = ctx.createRadialGradient(cx, stripY + 86, 6, cx, stripY + 86, 86);
    numGlow.addColorStop(0, idx === 2 ? 'rgba(255, 110, 90, 0.28)' : 'rgba(255, 224, 140, 0.26)');
    numGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = numGlow;
    ctx.beginPath();
    ctx.arc(cx, stripY + 86, 86, 0, Math.PI * 2);
    ctx.fill();

    // 将数字与单位拆开排版：数字超大 72px 立体烫金，单位精致衬托
    const rawVal = String(st.value);
    const m = rawVal.match(/^(.*?)(\d+(?:\.\d+)?)(.*)$/);
    ctx.textAlign = 'center';
    if (m) {
      const [, pre, num, suf] = m;
      const accent = st.accent || statPalettes[idx % statPalettes.length];
      ctx.font = 'bold 74px "Songti SC", "STSong", "SimSun", serif';
      const numW = ctx.measureText(num).width;
      ctx.font = 'bold 26px "Songti SC", "STSong", serif';
      const preW = pre ? ctx.measureText(pre).width + 4 : 0;
      const sufW = suf ? ctx.measureText(suf).width + 4 : 0;
      const totalW = preW + numW + sufW;
      let cursor = cx - totalW / 2;

      if (pre) {
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(244, 224, 188, 0.82)';
        ctx.fillText(pre, cursor, stripY + 102);
        cursor += preW;
      }
      ctx.save();
      ctx.textAlign = 'left';
      ctx.font = 'bold 74px "Songti SC", "STSong", "SimSun", serif';
      ctx.fillStyle = accent;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 16;
      ctx.fillText(num, cursor, stripY + 106);
      ctx.restore();
      cursor += numW + 4;

      if (suf) {
        ctx.textAlign = 'left';
        ctx.font = 'bold 26px "Songti SC", "STSong", serif';
        ctx.fillStyle = 'rgba(244, 224, 188, 0.85)';
        ctx.fillText(suf, cursor, stripY + 102);
      }
    } else {
      ctx.save();
      ctx.font = 'bold 48px "Songti SC", "STSong", "SimSun", serif';
      ctx.fillStyle = st.accent || statPalettes[idx % statPalettes.length];
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 14;
      ctx.fillText(rawVal, cx, stripY + 100);
      ctx.restore();
    }

    // 底部高辨识度金色标签
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Songti SC", "STSong", serif';
    ctx.fillStyle = '#e8cfa0';
    ctx.fillText(st.label, cx, stripY + 154);
  });

  // 8. 极简武学/勋章行文（去重合并，用金点「·」串联，高级感倍增）
  const cleanTags = dedupeTags(tags).slice(0, 6);
  if (cleanTags.length > 0) {
    ctx.textAlign = 'center';
    ctx.font = '18px "Songti SC", "STSong", serif';
    ctx.fillStyle = 'rgba(207, 167, 106, 0.68)';
    ctx.fillText(mode === 'endless' ? '所 修 武 学' : '御 赐 勋 章', W / 2, 1142);

    ctx.font = 'bold 25px "Songti SC", "STSong", serif';
    ctx.fillStyle = '#ead9bc';
    const line1 = cleanTags.slice(0, 3).join('   ·   ');
    const line2 = cleanTags.slice(3, 6).join('   ·   ');
    ctx.fillText(line1, W / 2, 1188);
    if (line2) {
      ctx.fillText(line2, W / 2, 1228);
    }
  }

  // 9. 底部极简落款（左诗句 + 右日期与小朱印，干净大气）
  const footY = 1318;
  ctx.strokeStyle = 'rgba(218, 184, 122, 0.22)';
  ctx.beginPath();
  ctx.moveTo(88, footY - 36);
  ctx.lineTo(W - 88, footY - 36);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'italic 26px "Songti SC", "STSong", serif';
  ctx.fillStyle = '#e5d4b7';
  ctx.fillText(`「${quote}」`, 88, footY + 12);

  const dateStr = new Date().toLocaleDateString('zh-CN');
  ctx.textAlign = 'right';
  ctx.font = '18px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(207, 167, 106, 0.62)';
  ctx.fillText(`锦衣听辞 · ${dateStr}`, W - 146, footY + 10);
  drawSmallSeal(ctx, W - 108, footY + 4, 34, '北镇', '抚司');

  return canvas.toDataURL('image/png');
}

// 先弹出全屏高清预览弹窗，让玩家先看清海报效果，再点击「保存高清海报到本地」下载
export async function openSharePosterPreview(options = {}) {
  const dataUrl = await renderSharePosterDataUrl(options);
  const filename = options.filename || 'jinyi-share-poster.png';

  let modal = document.getElementById('sharePosterPreviewModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'sharePosterPreviewModal';
    modal.style.cssText =
      'position:fixed;inset:0;z-index:320;background:rgba(10,5,4,0.88);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px;';
    modal.innerHTML = `
      <div style="background:linear-gradient(180deg,#24120e,#120907);border:1.5px solid rgba(235,194,118,0.65);border-radius:14px;padding:18px 22px;max-width:450px;width:100%;text-align:center;box-shadow:0 28px 72px rgba(0,0,0,0.88);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="font-family:var(--font-serif);font-size:16px;color:#f4e4c4;font-weight:700;letter-spacing:3px;">锦衣战报海报预览</span>
          <button id="btnSharePreviewCloseX" style="background:none;border:none;color:#cbb79f;font-size:24px;cursor:pointer;line-height:1;">×</button>
        </div>
        <div style="border-radius:8px;overflow:hidden;border:1px solid rgba(218,184,122,0.35);box-shadow:0 16px 40px rgba(0,0,0,0.75);margin-bottom:14px;background:#0e0a09;">
          <img id="sharePreviewImg" src="" alt="分享海报预览" style="width:100%;max-height:66vh;object-fit:contain;display:block;" />
        </div>
        <div style="display:flex;justify-content:center;gap:12px;">
          <button id="btnSharePreviewSave" class="btn btn-crimson btn-lg">💾 保存高清海报到本地</button>
          <button id="btnSharePreviewClose" class="btn btn-ghost">关闭</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const img = modal.querySelector('#sharePreviewImg');
  img.src = dataUrl;
  modal.style.display = 'flex';

  const close = () => { modal.style.display = 'none'; };
  modal.querySelector('#btnSharePreviewCloseX').onclick = close;
  modal.querySelector('#btnSharePreviewClose').onclick = close;
  modal.onclick = (e) => { if (e.target === modal) close(); };
  modal.querySelector('#btnSharePreviewSave').onclick = () => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  return dataUrl;
}

export const generateAndDownloadSharePoster = openSharePosterPreview;
