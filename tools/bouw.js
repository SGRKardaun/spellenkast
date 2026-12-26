// Bouwt js/dist en css/dist, ook geschikt voor oudere tv-browsers.  node tools/bouw.js
const path = require('path'), esbuild = require('esbuild');
const opties = { absWorkingDir: path.resolve(__dirname, '..'), bundle: true, minify: true, target: ['chrome68', 'firefox78'], logLevel: 'warning', legalComments: 'none' };
Promise.all([
  esbuild.build({ ...opties, entryPoints: ['js/tv.js', 'js/telefoon.js'], outdir: 'js/dist', format: 'iife' }),
  esbuild.build({ ...opties, entryPoints: ['css/tv.css', 'css/telefoon.css'], outdir: 'css/dist' }),
]).then(() => console.log('  Gebouwd: js/dist en css/dist')).catch(e => { console.error(e.message); process.exit(1); });
