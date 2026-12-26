// Schudden om te gooien. iPhones vragen eerst toestemming, en dat mag alleen na een tik.
export function maakSchud(bijSchud) {
  let pieken = [], laatst = 0, aan = false;
  const kijk = e => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    const nu = performance.now();
    if (Math.abs(Math.hypot(a.x, a.y, a.z) - 9.81) < 11) return;
    pieken = pieken.filter(t => nu - t < 1000);
    if (!pieken.length || nu - pieken[pieken.length - 1] > 90) pieken.push(nu);
    if (pieken.length >= 3 && nu - laatst > 1500) { laatst = nu; pieken = []; bijSchud(); }
  };
  const zetAan = () => { if (!aan) { aan = true; window.addEventListener('devicemotion', kijk); } };
  const D = typeof DeviceMotionEvent === 'undefined' ? null : DeviceMotionEvent;
  if (D && !D.requestPermission) zetAan();
  return {
    bijTik() { if (!aan && D?.requestPermission) D.requestPermission().then(r => r === 'granted' && zetAan()).catch(() => {}); },
    stop() { window.removeEventListener('devicemotion', kijk); },
  };
}
