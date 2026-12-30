// The stage: always landscape on a phone, always the part of the screen that is really visible (browser bars excluded).
// Portrait viewport while playing -> the stage is turned 90 degrees, so it also works with rotation lock on and inside Instagram.
const s = document.getElementById('stage'), touch = matchMedia('(pointer:coarse)').matches, vv = window.visualViewport, full = document.getElementById('full'), de = document.documentElement;
export const VP = window.VP = { w: innerWidth, h: innerHeight, rot: false, play: false, cw: 0, touch,
  x: e => VP.rot ? e.clientY - VP.oy : e.clientX - VP.ox, y: e => VP.rot ? VP.cw - (e.clientX - VP.ox) : e.clientY - VP.oy, ox: 0, oy: 0, on: [] };
export function fit() {
  const pinch = vv && vv.scale > 1.01, W = Math.round(pinch || !vv ? innerWidth : vv.width), H = Math.round(pinch || !vv ? innerHeight : vv.height); VP.ox = vv && !pinch ? vv.offsetLeft : 0; VP.oy = vv && !pinch ? vv.offsetTop : 0;
  VP.rot = touch && VP.play && H > W; VP.cw = W; VP.w = VP.rot ? H : W; VP.h = VP.rot ? W : H;
  s.style.width = VP.w + 'px'; s.style.height = VP.h + 'px'; s.style.transform = VP.rot ? `translate(${VP.ox + W}px,${VP.oy}px) rotate(90deg)` : `translate(${VP.ox}px,${VP.oy}px)`; s.classList.toggle('rot', VP.rot); s.classList.toggle('low', VP.h < 520 && VP.w > VP.h);
  if (full) full.hidden = !(touch && VP.play && can && !isFull()); for (const f of VP.on) f();
}
const can = !!(de.requestFullscreen || de.webkitRequestFullscreen) && (document.fullscreenEnabled || document.webkitFullscreenEnabled), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// must run inside a tap; every refusal is fine, the turned stage covers it
export async function goFull() { if (!touch) return; try { if (can && !isFull()) await (de.requestFullscreen ? de.requestFullscreen({ navigationUI: 'hide' }) : de.webkitRequestFullscreen()); } catch {} try { await screen.orientation.lock('landscape'); } catch {} fit(); }
if (full) full.onclick = goFull;
for (const [t, n] of [[window, 'resize'], [window, 'orientationchange'], [document, 'fullscreenchange'], [document, 'webkitfullscreenchange'], ...(vv ? [[vv, 'resize'], [vv, 'scroll']] : [])]) t.addEventListener(n, () => { fit(); if (n === 'orientationchange') setTimeout(fit, 350); });
const ios = /iPhone|iPod/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches; if (ios && !app) document.getElementById('ios').hidden = false;
fit();
