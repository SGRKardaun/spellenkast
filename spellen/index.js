// Alle spellen in de kast. Nieuw spel? Maak een map met spel.js en zet hem hier in de lijst.
import zandloper from './zandloper/spel.js';
import weetwiel from './weetwiel/spel.js';
import pionnenjacht from './pionnenjacht/spel.js';
import imposter from './imposter/spel.js';
import ganzenbord from './ganzenbord/spel.js';
export const SPELLEN = [zandloper, weetwiel, pionnenjacht, imposter, ganzenbord];
export const spelVan = id => SPELLEN.find(s => s.id === id);
