// Ganzenbord blijft een zelfstandig spel in zijn eigen map; de kast opent het schermvullend.
export default {
  id: 'ganzenbord', naam: 'Ganzenbord', emoji: '🪿', kleur: '#7ae582', min: 1, max: 6,
  uitleg: 'Schud je telefoon en ren door de sprookjeswereld.', duur: '10–20 min',
  extern: {
    telefoon: '../ganzenbord/speel.html',
    borden: [{ id: '3d', naam: 'Start in 3D', url: '../ganzenbord/bord3d.html' }, { id: '2d', naam: 'Start in 2D', url: '../ganzenbord/bord.html', tv: true }],
  },
};
