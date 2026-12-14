// Procedural fish art: fifteen silhouettes, each drawn from its own outline so
// species read apart at a glance — seahorse curl, hammerhead bar, manta wings,
// angler lantern, oarfish ribbon. Bodies ride a five-node spine chain: a sine
// offset that grows toward the tail, so fish bend in a true S as they cruise
// and dash instead of sliding as rigid cutouts. A rim light traces the back,
// fins are translucent, and deep species carry a double bioluminescent halo.
function spineOffset(phase, L, t) {
  return Math.sin(phase * 2.4 - t * 2.3) * L * 0.055 * Math.pow(Math.max(0, t), 1.25);
}
function spineX(L, t) { return L * (0.5 - 0.92 * t); }
function halfHeight(H, t) {
  return H * 0.66 * Math.pow(Math.sin(Math.PI * (0.04 + 0.9 * t)), 0.9);
}
function bodyPath(ctx, L, H, phase) {
  const steps = 14;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = spineX(L, t), y = spineOffset(phase, L, t) - halfHeight(H, t);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    ctx.lineTo(spineX(L, t), spineOffset(phase, L, t) + halfHeight(H, t));
  }
  ctx.closePath();
}
// A warm edge of light along the back, as if the lantern catches the spine.
function rimLight(ctx, L, H, phase, color = 'rgba(255,244,214,0.55)') {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, L * 0.024);
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = 0.06 + (i / steps) * 0.72;
    const x = spineX(L, t), y = spineOffset(phase, L, t) - halfHeight(H, t) * 0.92;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}
function tailFin(ctx, L, H, phase, color) {
  const baseY = spineOffset(phase, L, 1);
  const tipY = spineOffset(phase, L, 1.45);
  const grad = ctx.createLinearGradient(-L * 0.4, 0, -L * 0.68, 0);
  const isHex = color.startsWith('#');
  grad.addColorStop(0, isHex ? color + 'e6' : color);
  grad.addColorStop(1, isHex ? color + '59' : color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.4, baseY);
  ctx.quadraticCurveTo(-L * 0.64, -H * 0.78 + tipY, -L * 0.6, tipY);
  ctx.quadraticCurveTo(-L * 0.64, H * 0.78 + tipY, -L * 0.4, baseY);
  ctx.fill();
}
function eye(ctx, x, y, r, angry) {
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#10131f';
  ctx.beginPath(); ctx.arc(x + r * 0.3, y, r * 0.55, 0, 6.283); ctx.fill();
  if (angry) {
    ctx.strokeStyle = '#10131f'; ctx.lineWidth = r * 0.55; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - r * 1.3, y - r * 1.7); ctx.lineTo(x + r * 1.1, y - r * 0.8); ctx.stroke();
  }
}
function bellyShade(ctx, L, H, color, phase = 0) {
  ctx.fillStyle = color; ctx.globalAlpha *= 0.55;
  ctx.beginPath();
  ctx.ellipse(L * 0.08, H * 0.24 + spineOffset(phase, L, 0.45), L * 0.34, H * 0.3, 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha /= 0.55;
}

export function drawFish(ctx, sp, x, y, dir, scale, phase, opts = {}) {
  const L = sp.len * scale;
  const sway = Math.sin(phase * 2.4) * L * 0.045;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt * dir);
  if (sp.glow && opts.glow !== false) {
    // Abyss species get a second, wider halo in additive light so they read
    // as living lanterns against the black, not stickers on it.
    if (sp.zone === 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const outer = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 1.55);
      outer.addColorStop(0, sp.glow + '30'); outer.addColorStop(1, sp.glow + '00');
      ctx.fillStyle = outer;
      ctx.beginPath(); ctx.arc(0, 0, L * 1.55, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.95);
    g.addColorStop(0, sp.glow + '55'); g.addColorStop(1, sp.glow + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.95, 0, 6.283); ctx.fill();
  }
  if (opts.telegraph) {
    const pulse = 0.5 + 0.5 * Math.sin(phase * 22);
    const rg = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.72);
    rg.addColorStop(0, `rgba(255,50,50,${0.16 + pulse * 0.2})`);
    rg.addColorStop(1, 'rgba(255,50,50,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.72, 0, 6.283); ctx.fill();
  }
  const H = L * 0.42;
  const angry = !!opts.telegraph;
  switch (sp.shape) {
    case 'clown': case 'damsel': case 'parrot': {
      tailFin(ctx, L, H * 1.15, phase, sp.accent);
      bodyPath(ctx, L, H * 1.12, phase); ctx.fillStyle = sp.body; ctx.fill();
      bellyShade(ctx, L, H, sp.belly, phase);
      ctx.save(); bodyPath(ctx, L, H * 1.12, phase); ctx.clip();
      ctx.fillStyle = sp.accent;
      for (const bx of [0.22, -0.05, -0.3]) ctx.fillRect(L * bx - L * 0.055, -H, L * 0.11, H * 2);
      ctx.restore();
      if (sp.shape === 'parrot') {
        ctx.fillStyle = sp.accent;
        ctx.beginPath(); ctx.moveTo(L * 0.46, -H * 0.16); ctx.lineTo(L * 0.6, H * 0.05); ctx.lineTo(L * 0.44, H * 0.24); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = sp.accent;
      ctx.beginPath(); ctx.ellipse(L * 0.05, H * 0.28, L * 0.13, H * 0.2, -0.6, 0, 6.283); ctx.fill();
      rimLight(ctx, L, H * 1.12, phase);
      eye(ctx, L * 0.34, -H * 0.14, Math.max(3, L * 0.055), angry);
      break;
    }
    case 'seahorse': {
      ctx.strokeStyle = sp.body; ctx.lineCap = 'round';
      ctx.lineWidth = L * 0.2;
      ctx.beginPath();
      ctx.moveTo(L * 0.12, -L * 0.42);
      ctx.quadraticCurveTo(-L * 0.24, -L * 0.3, -L * 0.16, L * 0.02);
      ctx.quadraticCurveTo(-L * 0.08, L * 0.3, L * 0.14, L * 0.34);
      ctx.quadraticCurveTo(L * 0.3, L * 0.36, L * 0.24, L * 0.2);
      ctx.stroke();
      ctx.lineWidth = L * 0.13;
      ctx.beginPath(); ctx.moveTo(L * 0.12, -L * 0.42); ctx.lineTo(L * 0.44, -L * 0.36); ctx.stroke();
      ctx.fillStyle = sp.accent;
      for (let i = 0; i < 5; i++) {
        const t = i / 4, sx = L * (0.02 - t * 0.2), sy = L * (-0.42 + t * 0.62);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - L * 0.14, sy - L * 0.05); ctx.lineTo(sx - L * 0.02, sy + L * 0.09); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = sp.belly;
      ctx.beginPath(); ctx.ellipse(L * 0.02, L * 0.08, L * 0.13, L * 0.24, 0.25, 0, 6.283); ctx.fill();
      const flutter = Math.sin(phase * 14) * 0.5;
      ctx.fillStyle = sp.accent; ctx.globalAlpha *= 0.8;
      ctx.beginPath(); ctx.ellipse(-L * 0.24, -L * 0.08, L * 0.16, L * 0.07, -0.7 + flutter, 0, 6.283); ctx.fill();
      ctx.globalAlpha /= 0.8;
      eye(ctx, L * 0.18, -L * 0.42, Math.max(3, L * 0.06), angry);
      break;
    }
    case 'puffer': {
      const R = L * 0.42;
      ctx.strokeStyle = sp.accent; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283 + 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
        ctx.lineTo(Math.cos(a) * R * 1.22, Math.sin(a) * R * 1.22);
        ctx.stroke();
      }
      const g = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.2, 0, 0, R * 1.15);
      g.addColorStop(0, sp.belly); g.addColorStop(0.55, sp.body); g.addColorStop(1, sp.accent);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill();
      ctx.fillStyle = sp.accent;
      for (const [sx, sy] of [[-0.3, -0.35], [0.05, -0.55], [-0.55, 0.1], [0.3, 0.35], [-0.15, 0.5]]) {
        ctx.beginPath(); ctx.arc(sx * R, sy * R, R * 0.13, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.ellipse(-R * 1.05, sway * 0.6, R * 0.34, R * 0.2, sway * 0.02, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#e26a8d';
      ctx.beginPath(); ctx.ellipse(R * 0.92, R * 0.12, R * 0.14, R * 0.1, 0, 0, 6.283); ctx.fill();
      eye(ctx, R * 0.55, -R * 0.32, Math.max(3.5, L * 0.065), angry);
      break;
    }
    case 'mackerel': case 'sword': case 'hammer': {
      tailFin(ctx, L, H * (sp.shape === 'hammer' ? 1.5 : 1.05), phase, sp.accent);
      bodyPath(ctx, L, H * (sp.shape === 'hammer' ? 0.95 : 0.8), phase);
      ctx.fillStyle = sp.body; ctx.fill();
      bellyShade(ctx, L, H, sp.belly, phase);
      ctx.fillStyle = sp.accent;
      ctx.beginPath();
      ctx.moveTo(-L * 0.02, -H * 0.34); ctx.lineTo(L * 0.1, -H * 0.72); ctx.lineTo(L * 0.22, -H * 0.3);
      ctx.closePath(); ctx.fill();
      if (sp.shape === 'mackerel') {
        ctx.strokeStyle = sp.accent; ctx.lineWidth = Math.max(2.5, L * 0.035); ctx.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(L * (0.3 - i * 0.15), -H * 0.3);
          ctx.quadraticCurveTo(L * (0.24 - i * 0.15), 0, L * (0.3 - i * 0.15), H * 0.28);
          ctx.stroke();
        }
      }
      if (sp.shape === 'sword') {
        ctx.fillStyle = sp.belly;
        ctx.beginPath();
        ctx.moveTo(L * 0.44, -H * 0.1); ctx.lineTo(L * 0.98, -H * 0.02); ctx.lineTo(L * 0.44, H * 0.1);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = sp.accent;
        ctx.beginPath(); ctx.ellipse(L * 0.16, H * 0.3, L * 0.16, H * 0.14, -0.5, 0, 6.283); ctx.fill();
      }
      if (sp.shape === 'hammer') {
        ctx.fillStyle = sp.body;
        ctx.beginPath(); ctx.ellipse(L * 0.46, 0, L * 0.1, H * 0.78, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = sp.accent;
        ctx.beginPath(); ctx.ellipse(L * 0.1, H * 0.42, L * 0.2, H * 0.16, -0.45, 0, 6.283); ctx.fill();
        eye(ctx, L * 0.46, -H * 0.66, Math.max(3, L * 0.045), angry);
        eye(ctx, L * 0.46, H * 0.66, Math.max(3, L * 0.045), angry);
      } else {
        eye(ctx, L * 0.36, -H * 0.12, Math.max(3, L * 0.05), angry);
      }
      rimLight(ctx, L, H * (sp.shape === 'hammer' ? 0.95 : 0.8), phase);
      break;
    }
    case 'eel': case 'oarfish': case 'leviathan': {
      const thick = sp.shape === 'leviathan' ? H * 0.62 : sp.shape === 'oarfish' ? H * 0.3 : H * 0.34;
      const segs = 16;
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? sp.body : sp.belly;
        ctx.lineWidth = thick * (pass === 0 ? 1 : 0.45);
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const px = L * 0.5 - t * L;
          const py = Math.sin(phase * 2.6 - t * 5.2) * L * 0.09 * (0.3 + t) + (pass === 1 ? thick * 0.22 : 0);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Rim light riding the spine of the ribbon.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = sp.glow ? sp.glow + '99' : 'rgba(255,244,214,0.5)';
      ctx.lineWidth = Math.max(2, thick * 0.16);
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const px = L * 0.5 - t * L;
        const py = Math.sin(phase * 2.6 - t * 5.2) * L * 0.09 * (0.3 + t) - thick * 0.42;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      if (sp.shape !== 'eel') {
        ctx.fillStyle = sp.accent;
        for (let i = 0; i < 7; i++) {
          const t = i / 7;
          const px = L * 0.42 - t * L * 0.8;
          const py = Math.sin(phase * 2.6 - t * 5.2) * L * 0.09 * (0.3 + t);
          ctx.beginPath();
          ctx.moveTo(px, py - thick * 0.4);
          ctx.lineTo(px - L * 0.05, py - thick * (sp.shape === 'leviathan' ? 1.35 : 0.85));
          ctx.lineTo(px - L * 0.1, py - thick * 0.35);
          ctx.closePath(); ctx.fill();
        }
      }
      if (sp.shape === 'leviathan') {
        ctx.fillStyle = sp.accent;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(L * 0.4, s * thick * 0.5);
          ctx.quadraticCurveTo(L * 0.2, s * thick * 1.7, L * 0.02, s * thick * 1.9);
          ctx.quadraticCurveTo(L * 0.22, s * thick * 1.1, L * 0.34, s * thick * 0.75);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(L * (0.34 + i * 0.035), thick * 0.28);
          ctx.lineTo(L * (0.355 + i * 0.035), thick * 0.62);
          ctx.lineTo(L * (0.37 + i * 0.035), thick * 0.28);
          ctx.closePath(); ctx.fill();
        }
      }
      if (sp.glow) {
        ctx.fillStyle = sp.glow;
        for (let i = 0; i < 6; i++) {
          const t = 0.12 + i * 0.15;
          const px = L * 0.5 - t * L;
          const py = Math.sin(phase * 2.6 - t * 5.2) * L * 0.09 * (0.3 + t);
          ctx.beginPath(); ctx.arc(px, py, Math.max(2, L * 0.018), 0, 6.283); ctx.fill();
        }
      }
      eye(ctx, L * 0.42, -thick * 0.3, Math.max(3, L * (sp.shape === 'leviathan' ? 0.035 : 0.045)), angry);
      break;
    }
    case 'manta': {
      const flap = Math.sin(phase * 1.8) * H * 0.55;
      ctx.fillStyle = sp.body;
      ctx.beginPath();
      ctx.moveTo(L * 0.42, 0);
      ctx.quadraticCurveTo(L * 0.05, -H * 1.5 - flap, -L * 0.34, -H * 0.5 - flap * 0.6);
      ctx.quadraticCurveTo(-L * 0.2, 0, -L * 0.34, H * 0.5 + flap * 0.6);
      ctx.quadraticCurveTo(L * 0.05, H * 1.5 + flap, L * 0.42, 0);
      ctx.fill();
      ctx.fillStyle = sp.belly; ctx.globalAlpha *= 0.75;
      ctx.beginPath(); ctx.ellipse(L * 0.05, 0, L * 0.3, H * 0.42, 0, 0, 6.283); ctx.fill();
      ctx.globalAlpha /= 0.75;
      ctx.strokeStyle = sp.body; ctx.lineWidth = Math.max(2.5, L * 0.022); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-L * 0.3, 0);
      ctx.quadraticCurveTo(-L * 0.62, sway * 1.6, -L * 0.85, sway * 2.4);
      ctx.stroke();
      ctx.fillStyle = sp.accent;
      for (const [sx, sy] of [[0.1, -0.7], [-0.05, -1.0], [0.1, 0.7], [-0.05, 1.0], [0.22, 0]]) {
        ctx.beginPath(); ctx.arc(L * sx, H * sy + flap * Math.abs(sy) * 0.5, Math.max(2.5, L * 0.028), 0, 6.283); ctx.fill();
      }
      eye(ctx, L * 0.34, -H * 0.22, Math.max(3, L * 0.04), angry);
      break;
    }
    case 'angler': {
      tailFin(ctx, L, H * 1.2, phase, sp.belly);
      bodyPath(ctx, L, H * 1.35, phase); ctx.fillStyle = sp.body; ctx.fill();
      bellyShade(ctx, L, H * 1.2, sp.belly, phase);
      rimLight(ctx, L, H * 1.35, phase, 'rgba(255,207,94,0.5)');
      ctx.fillStyle = '#120c22';
      ctx.beginPath(); ctx.ellipse(L * 0.36, H * 0.28, L * 0.17, H * 0.34, 0.25, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) {
        const tx = L * (0.24 + i * 0.045);
        ctx.beginPath(); ctx.moveTo(tx, H * 0.02); ctx.lineTo(tx + L * 0.02, H * 0.3); ctx.lineTo(tx + L * 0.04, H * 0.02); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(tx, H * 0.56); ctx.lineTo(tx + L * 0.02, H * 0.32); ctx.lineTo(tx + L * 0.04, H * 0.56); ctx.closePath(); ctx.fill();
      }
      const bobX = L * 0.62 + Math.sin(phase * 2) * L * 0.03;
      const bobY = -H * 0.95 + Math.cos(phase * 2.3) * L * 0.03;
      ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(2.5, L * 0.03); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(L * 0.18, -H * 0.55);
      ctx.quadraticCurveTo(L * 0.5, -H * 1.25, bobX, bobY);
      ctx.stroke();
      const lg = ctx.createRadialGradient(bobX, bobY, 1, bobX, bobY, L * 0.3);
      lg.addColorStop(0, '#fff6d8'); lg.addColorStop(0.25, sp.glow + 'cc'); lg.addColorStop(1, sp.glow + '00');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(bobX, bobY, L * 0.3, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff2c4';
      ctx.beginPath(); ctx.arc(bobX, bobY, Math.max(4, L * 0.05), 0, 6.283); ctx.fill();
      ctx.fillStyle = sp.accent;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(L * (0.05 - i * 0.13), H * 0.42, Math.max(2, L * 0.022), 0, 6.283); ctx.fill();
      }
      eye(ctx, L * 0.3, -H * 0.3, Math.max(3.5, L * 0.055), angry);
      break;
    }
    case 'squid': {
      ctx.globalAlpha *= 0.92;
      const mantle = ctx.createLinearGradient(0, -H, 0, H);
      mantle.addColorStop(0, sp.body); mantle.addColorStop(1, sp.accent);
      ctx.fillStyle = mantle;
      ctx.beginPath();
      ctx.moveTo(L * 0.52, 0);
      ctx.quadraticCurveTo(L * 0.1, -H * 0.75, -L * 0.18, -H * 0.42);
      ctx.lineTo(-L * 0.18, H * 0.42);
      ctx.quadraticCurveTo(L * 0.1, H * 0.75, L * 0.52, 0);
      ctx.fill();
      ctx.fillStyle = sp.accent;
      ctx.beginPath(); ctx.ellipse(L * 0.34, -H * 0.52, L * 0.16, H * 0.24, -0.5, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.ellipse(L * 0.34, H * 0.52, L * 0.16, H * 0.24, 0.5, 0, 6.283); ctx.fill();
      ctx.strokeStyle = sp.body; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const off = (i - 2.5) * H * 0.16;
        ctx.lineWidth = Math.max(2.5, L * 0.035);
        ctx.beginPath();
        ctx.moveTo(-L * 0.18, off);
        ctx.quadraticCurveTo(-L * 0.42, off + Math.sin(phase * 3 + i) * H * 0.3, -L * 0.58, off * 1.7 + Math.sin(phase * 3.4 + i * 1.3) * H * 0.42);
        ctx.stroke();
        ctx.fillStyle = sp.glow;
        ctx.beginPath(); ctx.arc(-L * 0.58, off * 1.7 + Math.sin(phase * 3.4 + i * 1.3) * H * 0.42, Math.max(2, L * 0.02), 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha /= 0.92;
      eye(ctx, L * 0.02, -H * 0.18, Math.max(4, L * 0.07), angry);
      break;
    }
    case 'coelacanth': {
      tailFin(ctx, L, H * 1.35, phase, sp.accent);
      bodyPath(ctx, L, H * 1.05, phase); ctx.fillStyle = sp.body; ctx.fill();
      bellyShade(ctx, L, H, sp.belly, phase);
      ctx.fillStyle = sp.accent; ctx.globalAlpha *= 0.85;
      for (let i = 0; i < 9; i++) {
        const sx = L * (0.3 - i * 0.085), sy = Math.sin(i * 2.4) * H * 0.3;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(2.5, L * 0.032), 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha /= 0.85;
      ctx.fillStyle = sp.body;
      for (const [fx, fy, rot] of [[0.18, 0.42, 0.7], [-0.12, 0.46, 0.9], [0.05, -0.48, -0.8], [-0.28, -0.4, -0.6]]) {
        ctx.save(); ctx.translate(L * fx, H * fy); ctx.rotate(rot + Math.sin(phase * 2.2) * 0.16);
        ctx.beginPath(); ctx.ellipse(0, H * 0.22, L * 0.07, H * 0.3, 0, 0, 6.283); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = sp.accent; ctx.lineWidth = Math.max(2.5, L * 0.03);
      ctx.beginPath(); ctx.arc(L * 0.3, 0, H * 0.52, -1.1, 1.1); ctx.stroke();
      rimLight(ctx, L, H * 1.05, phase, 'rgba(159,232,255,0.55)');
      eye(ctx, L * 0.38, -H * 0.16, Math.max(3.5, L * 0.055), angry);
      break;
    }
    default: {
      tailFin(ctx, L, H, phase, sp.accent);
      bodyPath(ctx, L, H, phase); ctx.fillStyle = sp.body; ctx.fill();
      eye(ctx, L * 0.34, -H * 0.14, Math.max(3, L * 0.05), angry);
    }
  }
  if (opts.shiny) {
    ctx.fillStyle = 'rgba(255,240,170,0.95)';
    for (let i = 0; i < 5; i++) {
      const sx = Math.sin(phase * 3 + i * 2.5) * L * 0.36;
      const sy = Math.cos(phase * 2.6 + i * 1.9) * H * 0.5;
      const r = 3 + Math.sin(phase * 6 + i) * 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 2); ctx.lineTo(sx + r * 0.6, sy); ctx.lineTo(sx, sy + r * 2); ctx.lineTo(sx - r * 0.6, sy);
      ctx.closePath(); ctx.fill();
    }
  }
  if (opts.stunned) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = `bold ${Math.max(16, L * 0.16)}px sans-serif`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = phase * 3.2 + i * 2.09;
      ctx.fillText('★', Math.cos(a) * L * 0.3, -H * 0.95 + Math.sin(a) * L * 0.07);
    }
  }
  ctx.restore();
}

// A flat silhouette for undiscovered codex entries.
export function drawSilhouette(ctx, sp, x, y, scale, color = '#33436e') {
  ctx.save();
  ctx.globalAlpha = 0.95;
  const ghost = { ...sp, body: color, belly: color, accent: color, glow: null };
  drawFish(ctx, ghost, x, y, 1, scale, 1.2, { glow: false });
  ctx.restore();
}
