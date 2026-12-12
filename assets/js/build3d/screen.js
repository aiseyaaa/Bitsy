/*
 * The picture on the monitor, drawn with the 2D canvas API and used as a
 * texture. setScreen(name, progress) paints the current state of the computer
 * (off, "no signal", a boot screen, the desktop, and the fault screens used by
 * the troubleshooting levels).
 *
 * The screen state is stored on the shared game state object that is passed in,
 * so the rest of the game can read it without this module knowing about the
 * scene or the panel.
 */
import * as THREE from 'three';

export function createScreen({ T, st }) {
  const scr = document.createElement('canvas');
  scr.width = 512; scr.height = 300;
  const sx = scr.getContext('2d');
  const screenTex = new THREE.CanvasTexture(scr);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screenTexGlb = new THREE.CanvasTexture(scr);       // same picture, for the realistic monitor
  screenTexGlb.colorSpace = THREE.SRGBColorSpace;
  const screenMatGlb = new THREE.MeshBasicMaterial({ map: screenTexGlb });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x223322, emissive: 0x000000 });
  const monLedMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000 });

  function rr(x, y, w, h, r) {
    sx.beginPath();
    sx.moveTo(x + r, y); sx.lineTo(x + w - r, y); sx.quadraticCurveTo(x + w, y, x + w, y + r);
    sx.lineTo(x + w, y + h - r); sx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sx.lineTo(x + r, y + h); sx.quadraticCurveTo(x, y + h, x, y + h - r);
    sx.lineTo(x, y + r); sx.quadraticCurveTo(x, y, x + r, y); sx.closePath();
  }
  // Bitsy as in the app icon: a teal robot with a dark visor, glowing eyes (one winking) and an orange antenna
  function drawBitsy(cx, cy, s) {
    sx.save();
    sx.lineCap = 'round';
    sx.strokeStyle = '#1f6f5c'; sx.lineWidth = 4 * s;                                       // antenna
    sx.beginPath(); sx.moveTo(cx, cy - 33 * s); sx.lineTo(cx, cy - 45 * s); sx.stroke();
    sx.fillStyle = '#ff8a3d'; sx.beginPath(); sx.arc(cx, cy - 49 * s, 6 * s, 0, 7); sx.fill();
    sx.fillStyle = '#f6a53b';                                                               // ear pins
    for (let i = 0; i < 3; i++) {
      rr(cx - 50 * s, cy - 10 * s + i * 9 * s, 8 * s, 4 * s, 2 * s); sx.fill();
      rr(cx + 42 * s, cy - 10 * s + i * 9 * s, 8 * s, 4 * s, 2 * s); sx.fill();
    }
    sx.fillStyle = '#1f7a66';                                                               // ears
    rr(cx - 44 * s, cy - 16 * s, 10 * s, 32 * s, 3 * s); sx.fill();
    rr(cx + 34 * s, cy - 16 * s, 10 * s, 32 * s, 3 * s); sx.fill();
    const g = sx.createLinearGradient(cx, cy - 34 * s, cx, cy + 34 * s);                    // head
    g.addColorStop(0, '#55dcc1'); g.addColorStop(1, '#1e9a82');
    sx.fillStyle = g; rr(cx - 37 * s, cy - 34 * s, 74 * s, 68 * s, 20 * s); sx.fill();
    sx.fillStyle = 'rgba(255,255,255,.28)'; rr(cx - 28 * s, cy - 31 * s, 40 * s, 5 * s, 2.5 * s); sx.fill();
    sx.fillStyle = '#16233a'; rr(cx - 28 * s, cy - 22 * s, 56 * s, 42 * s, 13 * s); sx.fill();   // visor
    sx.strokeStyle = '#0f5a4c'; sx.lineWidth = 2.5 * s; sx.stroke();
    sx.shadowColor = '#7ff7e4'; sx.shadowBlur = 8 * s;                                       // glowing face
    sx.fillStyle = '#8ffbe8'; sx.strokeStyle = '#8ffbe8';
    rr(cx - 16 * s, cy - 12 * s, 9 * s, 13 * s, 4.5 * s); sx.fill();
    sx.lineWidth = 3.5 * s;
    sx.beginPath(); sx.moveTo(cx + 4 * s, cy - 4 * s); sx.quadraticCurveTo(cx + 10 * s, cy - 13 * s, cx + 16 * s, cy - 5 * s); sx.stroke();
    sx.beginPath(); sx.moveTo(cx - 9 * s, cy + 8 * s); sx.quadraticCurveTo(cx, cy + 14 * s, cx + 9 * s, cy + 7 * s); sx.stroke();
    sx.restore();
  }
  function desktopBase() {
    const g = sx.createLinearGradient(0, 0, 512, 300);
    g.addColorStop(0, '#2bb5a0'); g.addColorStop(1, '#3a7bfd');
    sx.fillStyle = g; sx.fillRect(0, 0, 512, 300);
    sx.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 4; i++) { rr(18, 18 + i * 52, 38, 38, 8); sx.fill(); }
    sx.fillStyle = 'rgba(15,20,40,.75)'; sx.fillRect(0, 272, 512, 28);
    sx.fillStyle = '#ffc94a'; rr(8, 277, 18, 18, 4); sx.fill();
    sx.fillStyle = '#fff'; sx.font = 'bold 14px Arial'; sx.textAlign = 'right'; sx.fillText('10:30 AM', 500, 291);
  }
  function windowBox(x, y, w, h, title) {
    sx.fillStyle = 'rgba(0,0,0,.18)'; rr(x + 4, y + 6, w, h, 10); sx.fill();
    sx.fillStyle = '#fff'; rr(x, y, w, h, 10); sx.fill();
    sx.fillStyle = '#eef0f6'; rr(x, y, w, 30, 10); sx.fill(); sx.fillRect(x, y + 20, w, 10);
    sx.fillStyle = '#1d2340'; sx.font = 'bold 15px Arial'; sx.textAlign = 'left'; sx.fillText(title, x + 14, y + 20);
  }
  function setScreen(state, prog) {
    st.screen = state;
    sx.save();
    sx.textAlign = 'center';
    if (state === 'off') {
      sx.fillStyle = '#06080d'; sx.fillRect(0, 0, 512, 300);
      const g = sx.createLinearGradient(0, 0, 512, 300); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
      sx.fillStyle = g; sx.fillRect(0, 0, 512, 300);
    } else if (state === 'nosignal') {
      sx.fillStyle = '#000'; sx.fillRect(0, 0, 512, 300);
      sx.strokeStyle = '#fff'; sx.lineWidth = 3; rr(146, 110, 220, 80, 10); sx.stroke();
      sx.fillStyle = '#fff'; sx.font = 'bold 30px Arial'; sx.fillText(T('No signal'), 256, 152);
      sx.font = '16px Arial'; sx.fillText(T('Check the video cable'), 256, 176);
    } else if (state === 'black') {
      sx.fillStyle = '#000'; sx.fillRect(0, 0, 512, 300);
      sx.fillStyle = '#aaa'; sx.fillRect(16, 16, 14, 4);
    } else if (state === 'hot') {
      sx.fillStyle = '#12050a'; sx.fillRect(0, 0, 512, 300);
      sx.fillStyle = '#e5484d'; rr(56, 80, 400, 140, 14); sx.fill();
      sx.fillStyle = '#fff'; sx.font = 'bold 26px Arial'; sx.fillText(T('WARNING'), 256, 122);
      sx.font = 'bold 18px Arial'; sx.fillText(T('CPU temperature is too high!'), 256, 156);
      sx.font = '16px Arial'; sx.fillText(T('Shutting down to protect the processor...'), 256, 186);
    } else if (state === 'noboot') {
      sx.fillStyle = '#000'; sx.fillRect(0, 0, 512, 300);
      sx.fillStyle = '#d0d0d0'; sx.font = '18px Courier New, monospace'; sx.textAlign = 'left';
      sx.fillText(T('No bootable device found.'), 20, 40);
      sx.fillText(T('Operating system not found.'), 20, 66);
      sx.fillText(T('Insert boot disk and press any key_'), 20, 92);
    } else if (state === 'boot') {
      sx.fillStyle = '#0f1630'; sx.fillRect(0, 0, 512, 300);
      drawBitsy(256, 118, 1.1);
      sx.fillStyle = '#fff'; sx.font = 'bold 26px Arial'; sx.fillText('Bitsy OS', 256, 200);
      sx.fillStyle = 'rgba(255,255,255,.2)'; rr(156, 222, 200, 10, 5); sx.fill();
      sx.fillStyle = '#ffc94a'; rr(156, 222, Math.max(10, 200 * (prog || 0)), 10, 5); sx.fill();
    } else {
      desktopBase();
      if (state === 'video') {
        windowBox(110, 46, 300, 190, T('Video player'));
        sx.fillStyle = '#1d2340'; sx.fillRect(122, 84, 276, 140);
        sx.fillStyle = '#fff'; sx.beginPath(); sx.moveTo(245, 128); sx.lineTo(245, 180); sx.lineTo(285, 154); sx.closePath(); sx.fill();
        sx.fillStyle = '#ff7a45'; sx.fillRect(122, 214, 120, 6);
      } else if (state === 'typing') {
        windowBox(110, 46, 300, 190, T('Notes'));
        sx.fillStyle = '#6b7190'; sx.font = '17px Arial'; sx.textAlign = 'left'; sx.fillText(T('Type here:'), 128, 104);
        sx.fillStyle = '#1d2340'; sx.fillRect(128, 116, 3, 24);
      } else {
        windowBox(130, 70, 260, 140, T('Welcome'));
        drawBitsy(196, 150, 0.6);
        sx.fillStyle = '#1d2340'; sx.font = 'bold 18px Arial'; sx.textAlign = 'left';
        sx.fillText(T('It works!'), 236, 140);
        sx.font = '15px Arial'; sx.fillText(T('Your computer started.'), 236, 164);
      }
    }
    sx.restore();
    screenTex.needsUpdate = true;
    screenTexGlb.needsUpdate = true;
    monLedMat.emissive.setHex(state === 'off' && !st.pcOn ? 0x000000 : 0x2bb5a0);
  }

  return { setScreen, screenMat, screenMatGlb, ledMat, monLedMat };
}
