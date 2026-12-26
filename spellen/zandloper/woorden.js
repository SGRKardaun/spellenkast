// Woorden voor Zandloper. Vrij aan te vullen: plaatjes als "emoji woord", de rest gescheiden door komma's.
const lijst = t => t.split(/[,\n]/).map(x => x.trim()).filter(Boolean);

const PLAATJES = lijst(`
🐶 hond, 🐱 poes, 🐭 muis, 🐰 konijn, 🦊 vos, 🐻 beer, 🐼 panda, 🐯 tijger, 🦁 leeuw, 🐮 koe, 🐷 varken, 🐸 kikker, 🐵 aap, 🐔 kip, 🐧 pinguïn,
🦉 uil, 🦆 eend, 🐴 paard, 🐝 bij, 🐞 lieveheersbeestje, 🦋 vlinder, 🐌 slak, 🐢 schildpad, 🐍 slang, 🐙 octopus, 🦀 krab, 🐬 dolfijn, 🐳 walvis, 🦈 haai, 🐊 krokodil,
🐘 olifant, 🦒 giraf, 🐑 schaap, 🦔 egel, 🕷️ spin, 🦖 dinosaurus, 🐟 vis, 🦜 papegaai, 🍎 appel, 🍌 banaan, 🍓 aardbei, 🍉 watermeloen, 🍇 druiven, 🍍 ananas, 🍐 peer,
🥕 wortel, 🌽 maïs, 🥔 aardappel, 🍅 tomaat, 🥦 broccoli, 🍞 brood, 🧀 kaas, 🥚 ei, 🥞 pannenkoeken, 🍟 patat, 🍕 pizza, 🍦 ijsje, 🎂 taart, 🍪 koekje, 🍭 lolly,
🍫 chocolade, 🍿 popcorn, 🥛 melk, 🍝 spaghetti, 🍔 hamburger, 🍩 donut, 🚗 auto, 🚌 bus, 🚒 brandweerauto, 🚓 politieauto, 🚑 ambulance, 🚜 tractor, 🚲 fiets, 🚂 trein, ✈️ vliegtuig,
🚁 helikopter, 🚀 raket, ⛵ zeilboot, 🏠 huis, 🏰 kasteel, ⛺ tent, 🌞 zon, 🌙 maan, ⭐ ster, 🌈 regenboog, ⛄ sneeuwpop, 🌧️ regen, ⚡ bliksem, 🔥 vuur, 🌳 boom,
🌻 zonnebloem, 🌵 cactus, 🍄 paddenstoel, ⚽ voetbal, 🎈 ballon, 🎁 cadeau, 🧸 teddybeer, 🪁 vlieger, 🥁 trommel, 🎸 gitaar, 🎹 piano, 📚 boeken, ✏️ potlood, ✂️ schaar, 🔑 sleutel,
🕰️ klok, 🛏️ bed, 🪑 stoel, 🛁 bad, 🚽 wc, 🪥 tandenborstel, 🧼 zeep, ☂️ paraplu, 👓 bril, 👑 kroon, 🎩 hoed, 🧦 sokken, 👟 schoenen, 👕 T-shirt, 👖 broek,
👗 jurk, 🧤 handschoenen, 🧣 sjaal, 👃 neus, 👂 oor, 👀 ogen, 🦷 tand, 🖐️ hand, 🦶 voet, 👶 baby, 👸 prinses, 🧙 tovenaar, 🧜 zeemeermin, 🧚 fee, 👻 spook,
🤖 robot, 🤡 clown, 🧑‍🚒 brandweerman, 👮 politieagent, 🧑‍⚕️ dokter, 🧑‍🍳 kok, 🎅 Kerstman, 🎄 kerstboom, 🥄 lepel, 📱 telefoon, 📺 televisie, 💡 lamp, 🧹 bezem, 🪜 ladder, 🔨 hamer
`).map(x => { const i = x.indexOf(' '); return { e: x.slice(0, i), w: x.slice(i + 1) }; });

const MAKKELIJK = lijst(`
zwembad, speeltuin, glijbaan, schommel, trampoline, verstoppertje, tikkertje, juf, schoolbord, rugzak, broodtrommel, pindakaas, hagelslag, appelmoes, tomatensoep,
stroopwafel, pepernoten, oliebol, frikandel, limonade, slagroom, knakworst, kaneel, magnetron, koelkast, wasmachine, stofzuiger, vuilnisbak, brievenbus, deurbel,
trap, zolder, kelder, schoorsteen, tuinslang, grasmaaier, gieter, vogelhuisje, regenlaarzen, zonnebril, zwembroek, pyjama, pantoffels, knuffel, kussen,
slaapzak, zaklamp, kampvuur, marshmallow, caravan, strand, zandkasteel, schelp, golven, vuurtoren, piraat, schatkist, ridder, draak, heks,
eenhoorn, reus, kabouter, Assepoester, Roodkapje, Sneeuwwitje, Pinokkio, Doornroosje, Hans en Grietje, Sinterklaas, zwemdiploma, kerstbal, paashaas, vuurwerk, carnaval, verjaardag,
slinger, confetti, goochelaar, circus, achtbaan, reuzenrad, draaimolen, suikerspin, dierentuin, kinderboerderij, bibliotheek, ziekenhuis, tandarts, kapper, bakker,
postbode, boer, piloot, kapitein, juwelier, astronaut, ruimteschip, planeet, vulkaan, aardbeving, woestijn, jungle, waterval, berg, eiland,
Noordpool, iglo, ijsbeer, kangoeroe, zebra, nijlpaard, neushoorn, kameel, flamingo, stinkdier, eekhoorn, hamster, cavia, goudvis, kwal,
mug, wesp, regenworm, rups, vleermuis, spinnenweb, mierenhoop, vogelnest, skelet, bloedneus, pleister, gips, hoesten, niezen,
kietelen, snurken, slaapwandelen, dromen, fluisteren, springtouw, hoelahoep, skateboard, step, stokpaard, schaatsen, sneeuwbal, slee, skiën, voetballer,
doelpunt, scheidsrechter, basketbal, tennisbal, zwemles, judo, ballet, gymzaal, stopwatch, medaille, wereldkampioen, puzzel, dobbelsteen, kwartet, domino,
stripboek, kleurpotlood, verfkwast, plakband, gum, liniaal, rekenmachine, computer, toetsenbord, koptelefoon, afstandsbediening, batterij, foto, selfie, tekenfilm,
bioscoop, popster, microfoon, trompet, fluit, viool, blokfluit, zebrapad, stoplicht, rotonde, tunnel, brug, snelweg, benzinepomp, file,
fietsbel, lekke band, zijwieltjes, metro, vrachtwagen, graafmachine, hijskraan, parkeergarage, roltrap, lift, supermarkt, boodschappenkar, kassa, spaarpot, zakgeld,
pinpas, geheim, grapje, droom, nachtmerrie, schaduw, spiegel, kaars, open haard, deken, paspoort, koffer, vakantie, hotel, ansichtkaart,
landkaart, kompas, verrekijker, vergrootglas, detective, dief, gevangenis, handboeien, superheld, laserzwaard, tijdmachine, onzichtbaar, zeepbel, elastiek
`);

const MOEILIJK = lijst(`
Eiffeltoren, Vrijheidsbeeld, Chinese Muur, Vesuvius, Grand Canyon, Loch Ness, Mount Everest, Sahara, Amazone, Venetië, Barcelona, New York, Maastricht, Vaalserberg, Valkenburg,
Drielandenpunt, Sint-Pietersberg, Bokrijk, Texel, Waddenzee, Afsluitdijk, Euromast, Keukenhof, Kinderdijk, Rijksmuseum, Efteling, Schiphol, Giethoorn, IJsselmeer, Deltawerken, Ardennen,
Vincent van Gogh, Rembrandt, Anne Frank, Napoleon, Cleopatra, Albert Einstein, Leonardo da Vinci, Mozart, Beethoven, Shakespeare, Columbus, Julius Caesar, Johan Cruijff, Max Verstappen, André Rieu,
Michael Jackson, Elvis Presley, ABBA, The Beatles, Madonna, Freddie Mercury, Charlie Chaplin, James Bond, Sherlock Holmes, Harry Potter, Darth Vader, Indiana Jones, Frankenstein, Dracula, King Kong,
Titanic, Jurassic Park, Eurovisiesongfestival, Elfstedentocht, Tour de France, Olympische Spelen, Formule 1, Wimbledon, buitenspel, strafschop, estafette, parachutespringen, bungeejumpen, bobslee, schaakmat,
vlaai, zuurvlees, stamppot, haring, bitterbal, kroket, fondue, sushi, paella, tiramisu, guacamole, croissant, espresso, champagne, kaasschaaf,
Koningsdag, vastelaovend, Prinsjesdag, Bevrijdingsdag, Halloween, Valentijnsdag, oudejaarsconference, polonaise, Wilhelmus, troonrede, Tweede Kamer, minister-president, burgemeester, notaris, rechter,
advocaat, belastingaangifte, hypotheek, inflatie, bijsluiter, garantiebewijs, abonnement, spaarrekening, kringloopwinkel, veiling, sollicitatiegesprek, collega, vergadering, pensioen, thuiswerken,
videobellen, wachtwoord, zoekmachine, kunstmatige intelligentie, virtual reality, podcast, streamingdienst, influencer, drone, zonnepaneel, windmolen, warmtepomp, laadpaal, elektrische auto, 3D-printer,
zwaartekracht, zwart gat, melkweg, maansverduistering, vallende ster, noorderlicht, fotosynthese, DNA, bacterie, vaccin, röntgenfoto, bloeddruk, blindedarm, fysiotherapeut, hersenschudding,
hypnose, déjà vu, plankenkoorts, hoogtevrees, claustrofobie, jetlag, kater, ochtendhumeur, heimwee, jaloezie, geduld, toeval, ironie, sarcasme, gerucht,
spreekwoord, tongbreker, kruiswoordpuzzel, handtekening, encyclopedie, autobiografie, dagboek, krantenkop, cliffhanger, plottwist, ondertiteling, regisseur, stuntman, buikspreker, standbeeld,
zelfportret, graffiti, mozaïek, architect, kathedraal, piramide, mummie, gladiator, Romeinen, Vikingen, middeleeuwen, Gouden Eeuw, stoommachine, boekdrukkunst, Berlijnse Muur,
Trojaanse paard, Atlantis, Bermudadriehoek, Bigfoot, Verschrikkelijke Sneeuwman, buitenaards wezen, vliegende schotel, horoscoop, waarzegger, voodoopop, doolhof, escaperoom, casino, roulette, jackpot,
trapeze, jongleren, dirigent, orkest, doedelzak, accordeon, karaoke, breakdance, tango, linedance, kampioenschap, vluchtstrook, flitspaal, rijexamen,
alarmlicht, trekhaak, wegenwacht, vouwwagen, luchtbed, tentharing, muggenspray, handbagage, douane, vertraging, piratenschip, onderzeeër, vuurspuwer, brandtrap, sneltrein,
gordijnroede, inbussleutel, waterpas, behangplakker, cement, steiger, dakgoot, verstopte afvoer, stopcontact, zekeringkast, afwasborstel, vaatdoek, knoflookpers, deegroller, kurkentrekker,
schrikkeljaar, zomertijd, tijdzone, evenaar, eb en vloed, orkaan, lawine, drijfzand, gletsjer, stalactiet, koraalrif, kameleon, luiaard, stokstaartje, vogelbekdier
`);

export const WOORDEN = {
  plaatjes: PLAATJES,
  makkelijk: MAKKELIJK.map(w => ({ w })),
  moeilijk: MOEILIJK.map(w => ({ w })),
};
