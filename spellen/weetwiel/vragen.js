// Vragen voor Weetwiel, vrij aan te vullen. Per regel:  vraag | goede antwoord | fout | fout | fout
const lijst = t => t.trim().split('\n').map(r => { const [v, goed, ...fout] = r.split('|').map(x => x.trim()); return { v, goed, fout }; });

export const VRAGEN = {
  wereld: {
    kind: lijst(`
In welk land staat de Eiffeltoren? | Frankrijk | Spanje | Italië
Wat is de hoofdstad van Nederland? | Amsterdam | Maastricht | Utrecht
Welke kleuren heeft de Nederlandse vlag? | Rood, wit en blauw | Rood, geel en zwart | Groen, wit en rood
Uit welk land komt pizza? | Italië | Zweden | China
Waar wonen pinguïns in het wild? | Zuidpool | Noordpool | Nederland
Welke taal spreken ze in Duitsland? | Duits | Frans | Engels
In welk land staan de beroemdste piramides? | Egypte | België | Canada
Hoe noem je heel veel zand waar het bijna nooit regent? | Woestijn | Oerwoud | Weiland
Wat is er rond een eiland? | Water | Bergen | Bossen
Welk land ligt naast Limburg? | België | Spanje | Engeland
Hoe heet een berg waar lava uit kan komen? | Vulkaan | Gletsjer | Duin
Waar kijk je op om de weg te vinden? | Een landkaart | Een thermometer | Een weegschaal`),
    groot: lijst(`
Wat is de hoofdstad van Australië? | Canberra | Sydney | Melbourne | Perth
Wat is de langste rivier van Europa? | Wolga | Donau | Rijn | Loire
Wat is de hoofdstad van Canada? | Ottawa | Toronto | Vancouver | Montreal
In welk land ligt Machu Picchu? | Peru | Mexico | Chili | Bolivia
Hoeveel provincies heeft Nederland? | 12 | 10 | 11 | 13
Wat is het kleinste land ter wereld? | Vaticaanstad | Monaco | San Marino | Liechtenstein
Welke zee ligt tussen Europa en Afrika? | Middellandse Zee | Oostzee | Rode Zee | Zwarte Zee
Wat is de hoofdstad van Portugal? | Lissabon | Porto | Faro | Madrid
Welk land heeft de vorm van een laars? | Italië | Griekenland | Kroatië | Portugal
In welk werelddeel ligt de Sahara? | Afrika | Azië | Australië | Zuid-Amerika
Wat is de hoofdstad van Turkije? | Ankara | Istanbul | Izmir | Antalya
Welke rivier stroomt door Maastricht? | Maas | Waal | Rijn | Roer
Wat is de grootste oceaan? | Stille Oceaan | Atlantische Oceaan | Indische Oceaan | Noordelijke IJszee
In welk land ligt de stad Kaapstad? | Zuid-Afrika | Namibië | Kenia | Nigeria`),
  },
  dieren: {
    kind: lijst(`
Welk dier zegt 'boe'? | Koe | Schaap | Kip
Hoeveel poten heeft een spin? | 8 | 6 | 4
Welk dier heeft een heel lange nek? | Giraf | Nijlpaard | Zebra
Wat maakt een bij? | Honing | Melk | Kaas
Waar verandert een rups in? | Vlinder | Slak | Vogel
Welk dier draagt zijn huisje mee? | Slak | Egel | Mol
Hoe heet het jong van een hond? | Puppy | Kalf | Kuiken
Welk dier heeft zwarte en witte strepen? | Zebra | Leeuw | Olifant
Wat eet een panda het liefst? | Bamboe | Vis | Kaas
Welk dier heeft een buidel voor zijn jong? | Kangoeroe | Konijn | Paard
Wat groeit er uit een eikel? | Een eikenboom | Een tulp | Een wortel
Welk dier slaapt overdag ondersteboven? | Vleermuis | Eend | Geit`),
    groot: lijst(`
Wat is het grootste dier ter wereld? | Blauwe vinvis | Olifant | Orka | Walvishaai
Wat is het snelste landdier? | Jachtluipaard | Leeuw | Struisvogel | Antilope
Hoeveel harten heeft een octopus? | 3 | 1 | 2 | 8
Welk zoogdier kan echt vliegen? | Vleermuis | Vliegende eekhoorn | Vliegende vis | Struisvogel
Hoe heet een vrouwtjespaard? | Merrie | Ooi | Zeug | Teef
Hoe heet een mannetjesvarken? | Beer | Ram | Bok | Reu
Welke boom verliest in de herfst zijn naalden? | Lariks | Grove den | Fijnspar | Taxus
Hoeveel poten heeft een insect? | 6 | 8 | 4 | 10
Waar komt de kangoeroe vandaan? | Australië | Zuid-Afrika | Brazilië | India
Welk gas nemen planten op uit de lucht om te groeien? | Koolstofdioxide | Helium | Waterstof | Methaan
Welk zoogdier legt eieren? | Vogelbekdier | Vleermuis | Dolfijn | Egel
Hoe heet het jong van een varken? | Big | Lam | Veulen | Welp
Tot welke groep behoort een salamander? | Amfibieën | Reptielen | Vissen | Insecten
Wat eet een koala vooral? | Eucalyptusblad | Bamboe | Gras | Insecten`),
  },
  vroeger: {
    kind: lijst(`
Welke dieren leefden heel lang geleden en zijn uitgestorven? | Dinosauriërs | Koeien | Honden
Waar woonde een ridder vaak? | In een kasteel | In een flat | In een iglo
Wat gebruikten mensen vroeger als licht in huis? | Kaarsen | Zaklampen | Ledlampen
Waarmee reisden mensen voordat er auto's waren? | Paard en wagen | Helikopter | Metro
Waarmee schreven mensen lang geleden? | Een veer met inkt | Een balpen | Een tablet
Wat droeg een ridder in een gevecht? | Een harnas | Een pyjama | Een badjas
Waar maalde men vroeger graan? | In een molen | In een vuurtoren | In een zwembad
Hoe heetten de koningen van het oude Egypte? | Farao's | Keizers | Sultans
Hoe voeren piraten over zee? | Met een zeilschip | Met een onderzeeër | Met een waterscooter
Wie schilderde De zonnebloemen? | Vincent van Gogh | Sinterklaas | Dick Bruna
Waar bewaarden piraten in verhalen hun goud? | In een schatkist | In een koelkast | In een rugzak
Hoe noem je mensen die in grotten leefden? | Holbewoners | Astronauten | Matrozen`),
    groot: lijst(`
In welk jaar begon de Tweede Wereldoorlog? | 1939 | 1914 | 1940 | 1945
In welk jaar viel de Berlijnse Muur? | 1989 | 1979 | 1991 | 1985
Wie was de eerste mens op de maan? | Neil Armstrong | Buzz Aldrin | Joeri Gagarin | John Glenn
In welk jaar zonk de Titanic? | 1912 | 1905 | 1918 | 1923
Wie schilderde De Nachtwacht? | Rembrandt | Vermeer | Frans Hals | Jan Steen
In welk jaar was de Watersnoodramp in Zeeland? | 1953 | 1945 | 1948 | 1961
Welk verdrag werd in 1992 in Limburg getekend? | Verdrag van Maastricht | Verdrag van Schengen | Verdrag van Rome | Verdrag van Lissabon
Tegen welk land vocht Nederland in de Tachtigjarige Oorlog? | Spanje | Frankrijk | Engeland | Duitsland
Wie werd in 1804 keizer van Frankrijk? | Napoleon | Lodewijk XIV | Karel de Grote | Robespierre
Uit welk land kwam de componist Mozart? | Oostenrijk | Italië | Polen | Frankrijk
Welk volk bouwde het Colosseum? | Romeinen | Grieken | Vikingen | Perzen
Wie was koningin van Nederland vóór Beatrix? | Juliana | Wilhelmina | Emma | Máxima
In welk jaar werd de euro als contant geld ingevoerd? | 2002 | 1999 | 2000 | 2005
In welke stad hield Anne Frank zich schuil? | Amsterdam | Rotterdam | Den Haag | Haarlem`),
  },
  wetenschap: {
    kind: lijst(`
Wat krijg je als je water heel koud maakt? | IJs | Stoom | Zand
Hoeveel vingers heb je aan twee handen? | 10 | 8 | 12
Waarmee ruik je? | Je neus | Je oren | Je knie
Wat geeft de aarde licht en warmte? | De zon | De maan | Een ster op tv
Op welke planeet wonen wij? | Aarde | Mars | Jupiter
Welke kleur krijg je van blauw en geel? | Groen | Paars | Oranje
Hoeveel minuten zitten er in een uur? | 60 | 30 | 100
Waarmee meet je hoe warm het is? | Thermometer | Liniaal | Weegschaal
Wat klopt er in je borst? | Je hart | Je maag | Je lever
Wat trekt een magneet aan? | IJzer | Hout | Papier
Hoeveel dagen heeft een week? | 7 | 5 | 10
Welke kleur krijg je van rood en wit? | Roze | Groen | Bruin`),
    groot: lijst(`
Wat is het scheikundige symbool voor goud? | Au | Go | Ag | Gd
Welke planeet is de grootste van ons zonnestelsel? | Jupiter | Saturnus | Neptunus | Aarde
Hoeveel botten heeft een volwassen mens ongeveer? | 206 | 106 | 306 | 406
Welke planeet staat het dichtst bij de zon? | Mercurius | Venus | Mars | Aarde
Welk gas komt het meest voor in onze lucht? | Stikstof | Zuurstof | Koolstofdioxide | Argon
Wie bedacht de relativiteitstheorie? | Albert Einstein | Isaac Newton | Marie Curie | Galileo Galilei
Wat is de formule van water? | H2O | CO2 | O2 | NaCl
Welk orgaan maakt insuline? | Alvleesklier | Lever | Nier | Milt
Hoeveel bits zitten er in een byte? | 8 | 4 | 16 | 10
Wat is de wortel uit 144? | 12 | 14 | 11 | 16
Hoeveel graden zijn de hoeken van een driehoek samen? | 180 | 90 | 270 | 360
Welke vitamine maakt je huid aan door zonlicht? | Vitamine D | Vitamine C | Vitamine A | Vitamine K
Waarin meet je elektrische spanning? | Volt | Watt | Ampère | Ohm
Wat is het grootste orgaan aan de buitenkant van je lichaam? | De huid | Het haar | De nagels | De ogen`),
  },
  vermaak: {
    kind: lijst(`
Welk sprookjesmeisje verloor een glazen muiltje? | Assepoester | Roodkapje | Sneeuwwitje
Hoeveel dwergen wonen er bij Sneeuwwitje? | 7 | 5 | 10
Wie gaat er op bezoek bij haar zieke oma in het bos? | Roodkapje | Rapunzel | Doornroosje
Wat groeit er bij Pinokkio als hij liegt? | Zijn neus | Zijn voeten | Zijn oren
Wat voor dier is Nijntje? | Konijn | Beer | Poes
Wat voor dier is Nemo? | Een vis | Een hond | Een vogel
Welke kleur heeft het pakje van Roodkapje? | Rood | Blauw | Geel
Waar is het huisje van de heks in Hans en Grietje van gemaakt? | Snoep en koek | Steen | Glas
Wie heeft heel lang haar en woont in een toren? | Rapunzel | Assepoester | Belle
Welk instrument heeft zwarte en witte toetsen? | Piano | Trommel | Gitaar
Hoe heet de sneeuwpop uit Frozen? | Olaf | Sven | Kristoff
Wat voor dier is Dumbo? | Olifant | Leeuw | Muis`),
    groot: lijst(`
Wie schreef de boeken over Harry Potter? | J.K. Rowling | Roald Dahl | J.R.R. Tolkien | Stephen King
Welke groep zong 'Dancing Queen'? | ABBA | Queen | Bee Gees | Boney M.
Wie was de zanger van Queen? | Freddie Mercury | David Bowie | Mick Jagger | Elton John
Wie regisseerde de film Titanic? | James Cameron | Steven Spielberg | George Lucas | Ridley Scott
Wie schreef Jip en Janneke? | Annie M.G. Schmidt | Thea Beckman | Paul van Loon | Jan Terlouw
Uit welke stad kwamen The Beatles? | Liverpool | Londen | Manchester | Birmingham
Wie won in 2019 voor Nederland het Songfestival? | Duncan Laurence | Anouk | Waylon | Ilse DeLange
Hoeveel snaren heeft een gewone gitaar? | 6 | 4 | 5 | 8
Hoe heet de tovenaar in In de ban van de ring? | Gandalf | Perkamentus | Merlijn | Sauron
Wie schreef Romeo en Julia? | Shakespeare | Charles Dickens | Molière | Goethe
Bij welke studio werd Donald Duck bedacht? | Walt Disney | Warner Bros. | Marten Toonder | Hergé
Uit welke stad komt violist André Rieu? | Maastricht | Heerlen | Roermond | Sittard
Hoe heet het hondje van Kuifje? | Bobbie | Idéfix | Pluto | Rataplan
Welke spion heeft nummer 007? | James Bond | Jason Bourne | Ethan Hunt | Austin Powers`),
  },
  sport: {
    kind: lijst(`
Met hoeveel spelers begint een voetbalteam op het grote veld? | 11 | 5 | 20
Waarmee sla je een tennisbal? | Een racket | Een hamer | Een lepel
Welke kleur kaart krijg je als je van het voetbalveld moet? | Rood | Groen | Blauw
Wat heb je aan je voeten op het ijs? | Schaatsen | Zwemvliezen | Slippers
Hoeveel ogen heeft een dobbelsteen op de hoogste kant? | 6 | 8 | 10
Van welk eten is patat gemaakt? | Aardappel | Banaan | Rijst
Waar maak je pannenkoeken van? | Meel, melk en ei | Zand en water | Kaas en vis
Welke medaille krijg je als je eerste wordt? | Goud | Zilver | Brons
Wat zet je op als je gaat fietsen, om je hoofd te beschermen? | Een helm | Een muts | Een kroon
Van welk fruit maak je appelmoes? | Appels | Peren | Druiven
In welke sport gooi je de bal door een hoge ring met een net? | Basketbal | Zwemmen | Judo
Waar maken ze kaas van? | Melk | Brood | Sinaasappels`),
    groot: lijst(`
Hoe lang is een marathon ongeveer? | 42 kilometer | 40 kilometer | 45 kilometer | 50 kilometer
Welke kleur trui draagt de leider van de Tour de France? | Geel | Groen | Wit | Roze
Om de hoeveel jaar zijn de Olympische Zomerspelen? | 4 | 2 | 3 | 5
Hoeveel ringen heeft het olympische logo? | 5 | 4 | 6 | 7
Uit welk land komt sushi? | Japan | China | Thailand | Vietnam
Wat is het hoofdingrediënt van guacamole? | Avocado | Komkommer | Doperwt | Spinazie
Welk vlees zat er van oudsher in Limburgs zuurvlees? | Paard | Kip | Lam | Kalkoen
Hoeveel punten is een driepunter waard bij basketbal? | 3 | 2 | 1 | 4
Hoeveel holes heeft een volledige golfbaan? | 18 | 9 | 12 | 21
Met welk schaakstuk mag je over andere stukken springen? | Paard | Loper | Toren | Dame
Van welke noot maak je marsepein? | Amandel | Hazelnoot | Walnoot | Cashewnoot
In welk jaar werd Nederland Europees kampioen voetbal bij de mannen? | 1988 | 1974 | 1978 | 2010
Welke kaas hoort van oudsher in tiramisu? | Mascarpone | Mozzarella | Feta | Gorgonzola
Hoeveel spelers heeft een volleybalteam in het veld? | 6 | 5 | 7 | 11`),
  },
};
