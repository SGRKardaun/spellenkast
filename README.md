# Spellenkast 🕹️

De tv is het speelbord, de telefoons doen mee. Iedereen scant één keer; daarna volgt de telefoon vanzelf het gekozen spel.

- `index.html`: het grote scherm. `telefoon.html`: de spelers (via de QR-code).
- Gezinscode en profielen zijn dezelfde als bij Ganzenbord (`js/config.js` wijst naar hetzelfde Supabase-project).
- Ganzenbord zelf blijft in zijn eigen map. De kast verwacht het op `../ganzenbord/`.

## Testen

    npm install          (eenmalig)
    npm run bouw         (na elke wijziging)
    npm test
    npm start            -> http://localhost:7900/spellenkast/?lokaal

Met `?lokaal` draait alles in één browser, zonder de echte database. Zet deze map naast `Ganzenbord`.

## Online

1. Voer `supabase/spellenkast.sql` één keer uit. Dat voegt een tabel en twee functies toe voor scores per spel. Zonder deze stap werkt alles, maar blijven de scores van nieuwe spellen op het scherm zelf staan; ze worden later alsnog verstuurd.
2. Dubbelklik op `online-zetten.bat`. Die bouwt, uploadt naar GitHub en zet GitHub Pages aan. Het moet hetzelfde account zijn als `ganzenbord`, dan delen ze één adres en werkt het samen.

## Nieuw spel toevoegen

1. Maak `spellen/<naam>/spel.js` met naam, emoji, uitleg, `min`, `max`, `maakTv` en `maakTelefoon` (kijk naar `spellen/zandloper`).
2. Zet het in `spellen/index.js` en importeer de css in `css/tv.css` en `css/telefoon.css`.

`maakTv(ctx)` geeft `render()`, `voorTelefoon()`, `bericht(soort, data, spelerId)`, `spelersGewijzigd()` en `stop()` terug.
`maakTelefoon(ctx)` geeft `staat(nieuw)`, `render()` en `stop()` terug. `ctx.klaar({ id, spelers })` bewaart de uitslag.

Woorden van Zandloper aanvullen: `spellen/zandloper/woorden.js`. Thema's van Teken iets: `spellen/tekeniets/themas.js`.
