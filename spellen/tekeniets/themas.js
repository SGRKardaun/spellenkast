// Thema's voor Teken iets. Aanvullen mag: één thema per regel.
const lijst = t => t.trim().split('\n').map(x => x.trim()).filter(Boolean);
export const THEMAS = {
  gewoon: lijst(`
    Een dag op het strand
    Op de boerderij
    Je droomhuis
    Een verjaardagsfeest
    Onder water
    In de ruimte
    Het circus
    Een sneeuwpop in de winter
    Kamperen in het bos
    Je lievelingseten
    Een kasteel
    De dierentuin
    Een regenachtige dag
    Carnaval
    De kermis
    Een piratenschip
    Dinosaurussen
    Een boomhut
    Ons gezin
    Op vakantie
    Het mooiste huisdier
    Een vulkaan
    De leukste juf of meester
    Een luchtballon
    Een superheld
    Op de motor
    Sinterklaas op het dak
    Een spookhuis
    De zonsondergang
    Een raceauto
    Het zwembad
    Een bloementuin
    De trein
    Een onbewoond eiland
    Kerstmis
    In de keuken
    Een ijsje op een hete dag
    De brandweer
    Een draak
    De speeltuin
    Een sprookjesbos
    De markt
    Midden in de nacht
    Een voetbalwedstrijd
    De kapper`),
  gek: lijst(`
    Een koe op vakantie
    Een olifant op een skateboard
    Opa als popster
    Een vis die bang is voor water
    De uitvinding van de eeuw
    Een pinguïn in de woestijn
    Een frietje op de vlucht
    Het engste monster met de liefste ogen
    Een giraffe bij de kapper
    De koning op de wc
    Een kat die de baas is
    Een huis van snoep
    Een buitenaards wezen in de supermarkt
    Een haai bij de tandarts
    Wat er onder je bed woont
    Een slak die een race wint
    Een robot met heimwee
    Een vampier op het strand
    Een dansende groente
    De gekste hoed ter wereld
    Een dinosaurus op school
    Een kip met een geheim
    Een spook dat bang is in het donker
    Een draak met een verkoudheid
    Een banaan op een date
    Een eekhoorn met een rijbewijs
    De hond laat de baas uit
    Een wolk met een slecht humeur
    Een ridder op een step
    Een eenhoorn op de sportschool
    De maan heeft honger
    Een octopus achter de drums
    Een cactus die geknuffeld wil worden
    Een sneeuwpop in de sauna
    Een tosti met superkrachten
    De nieuwste sport op de Olympische Spelen
    Een aap als minister-president
    Een ijsbeer in een te kleine trui
    De sokken die altijd kwijtraken
    Een zeemeermin in de file
    Een bij met hoogtevrees
    Een tovenaar die alles fout doet
    Een varken in een luchtballon
    Een wc-rol op avontuur
    Jij over vijftig jaar`),
};
