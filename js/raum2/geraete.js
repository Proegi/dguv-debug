(() => {
const THREE = window.THREE;
// Prüfhalle: Gerätedaten und 3D-Modelle der Prüflinge.
//
// Teiltypen (userData.teil) entscheiden, was die Prüfspitze misst:
//   pe        blankes Metall, mit dem Schutzleiter verbunden (z. B. Erdungsschraube)
//   metall    berührbares leitfähiges Teil OHNE Schutzleiterverbindung
//   lack      lackiertes Metall (Lack isoliert die Prüfspitze)
//   kunststoff, glas, leitung   nicht leitfähig
//   steckerpe Schutzkontakt am eigenen Stecker
//   schalter  Netzschalter oder Taster (Klick schaltet)
//
// werte: tatsächliche Messwerte des Geräts (erfunden, aber plausibel).
//   rpe [Ohm], riso [MOhm] (Zahl oder je Teilname), iea/iabl [mA], ibs [mA je Teilname]
//   relais: Werte, solange das Startrelais offen ist (ohne Netzspannung)
// sicht: true = i.O. (Typenschild, Gehäuse, Leitung, Zugentlastung)
// loesung: richtig ausgefülltes Protokoll. folge = Messungen laut Ablaufdiagramm in dieser Reihenfolge,
//   eine Gruppe [a, b] heißt: genau eine davon (Messmethode frei wählbar). Andere Messungen gelten
//   als unnötig. Nach einem Mangel in der Sichtprüfung wird nicht gemessen. soll = Grenzwert und
//   zulässige Messwerte (mehrere, wenn es auf die Stelle der Prüfspitze ankommt)

const GERAETE = [
  {
    id: 'mh', modell: 'movinghead', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Moving Head Spot',
    anlass: 'neu',
    daten: { hersteller: 'Lumatec', typ: 'Vortex Spot 400', serien: 'VX4-221873', ident: 'BT-0417',
             spannung: '230', strom: '2,1', leistung: '480', frequenz: '50', ip: '20', leitung: '3' },
    info: [
      'Neu angeliefert, wurde noch nie geprüft.',
      'Typenschild: Schutzklasse I',
      'Netzeingang: powerCON mit Schutzkontakt',
      'An der Rückseite sitzt eine Erdungsschraube.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.17, riso: 185, iea: 0.41, iabl: 0.36, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.17] }, riso: { gw: 1, mw: [185] }, iabl: { gw: 3.5, mw: [0.36] }, iea: { gw: 3.5, mw: [0.41] } } },
  },
  {
    id: 'ls', modell: 'ladeschale', sk: 3, schalter: 'keiner', startrelais: false,
    name: 'Ladestation für Akku-Uplights',
    anlass: 'wiederholung',
    daten: { hersteller: 'Glowbox', typ: 'UpCharge 6', serien: 'UC6-30418', ident: 'BT-0233',
             spannung: '12 DC', strom: '3,0', leistung: '36', frequenz: '–', ip: '20', leitung: '1,5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Typenschild: römische III in einer Raute',
      'Versorgung: 12 V DC über ein externes Netzteil',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { bodenplatte: 12.5 }, iea: 0, iabl: 0, ibs: {} },
    defekt: false,
    loesung: { folge: ['riso'], soll: { riso: { gw: 0.25, mw: [12.5] } } },
  },
  {
    id: 'pa', modell: 'lautsprecher', sk: 2, schalter: 'kipp', startrelais: false,
    name: 'Aktivlautsprecher',
    anlass: 'wiederholung',
    daten: { hersteller: 'Soundforge', typ: 'PA 12A', serien: 'SF12-77120', ident: 'BT-0158',
             spannung: '230', strom: '1,3', leistung: '300', frequenz: '50', ip: '20', leitung: '5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Auf dem Typenschild sind zwei ineinander liegende Quadrate abgebildet.',
      'Netzeingang: zweipolige Buchse ohne Schutzkontakt',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { gitter: 1.4, rueckplatte: 1.4 }, iea: { gitter: 0.19, rueckplatte: 0.17 }, iabl: 0,
             ibs: { gitter: 0.11, rueckplatte: 0.09 } },
    defekt: true, grund: 'Isolationswiderstand zu klein (Schutzklasse II verlangt mehr als 2 MΩ)',
    loesung: { folge: ['riso', ['ibs', 'iea']], soll: { riso: { gw: 2, mw: [1.4] }, ibs: { gw: 0.5, mw: [0.11, 0.09] }, iea: { gw: 0.5, mw: [0.19, 0.17] } } },
  },
  {
    id: 'fl', modell: 'fluter', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'LED-Fluter mit Montagebügel',
    anlass: 'wiederholung',
    daten: { hersteller: 'Brightline', typ: 'FL 200 W', serien: 'BL200-55871', ident: 'BT-0512',
             spannung: '230', strom: '0,9', leistung: '200', frequenz: '50', ip: '65', leitung: '10' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Anschlussleitung dreiadrig mit Schutzkontaktstecker',
      'Gehäuse aus blankem Aluminium',
      'Der Montagebügel ist über Kunststoffbuchsen am Gehäuse befestigt.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.33, riso: 240, iea: 0.52, iabl: 0.47, ibs: { buegel: 0.06 } },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea'], 'ibs'], soll: { rpe: { gw: 0.4, mw: [0.33] }, riso: { gw: 1, mw: [240] }, iabl: { gw: 3.5, mw: [0.47] }, iea: { gw: 3.5, mw: [0.52] }, ibs: { gw: 0.5, mw: [0.06] } } },
  },
  {
    id: 'hz', modell: 'hazer', sk: 1, schalter: 'taster', startrelais: true,
    name: 'Hazer',
    anlass: 'wiederholung',
    daten: { hersteller: 'Mistral', typ: 'Haze 1500 DMX', serien: 'MH15-09234', ident: 'BT-0361',
             spannung: '230', strom: '6,5', leistung: '1500', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Netzeingang: Kaltgerätebuchse mit drei Kontakten',
      'Einschalten über einen Soft-Touch-Taster neben dem Display',
      'Gehäuse aus lackiertem Stahlblech',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.11, riso: 66, iea: 0.05, iabl: 4.6, ibs: {},
             relais: { riso: 66, iea: 0.05 } },
    defekt: true, grund: 'Schutzleiterstrom zu groß (Fehler hinter dem Startrelais, nur unter Netzspannung messbar)',
    loesung: { folge: ['rpe', 'iabl'], soll: { rpe: { gw: 0.3, mw: [0.11] }, iabl: { gw: 3.5, mw: [4.6] } } },
  },
  {
    id: 'par', modell: 'par', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'PAR-Scheinwerfer',
    anlass: 'wiederholung',
    daten: { hersteller: 'Stagecan', typ: 'PAR 64 Long', serien: 'SC64-11872', ident: 'BT-0089',
             spannung: '230', strom: '4,4', leistung: '1000', frequenz: '50', ip: '20', leitung: '1,5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Gehäuse aus lackiertem Blech, an der Rückseite eine Erdungsschraube',
      'Typenschild ohne Angabe zur Schutzklasse',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: false },
    werte: { rpe: 0.14, riso: 300, iea: 0.21, iabl: 0.18, ibs: {} },
    defekt: true, grund: 'Zugentlastung am Stecker herausgerutscht, Adern sichtbar',
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.14] }, riso: { gw: 1, mw: [300] }, iabl: { gw: 3.5, mw: [0.18] }, iea: { gw: 3.5, mw: [0.21] } } },
  },
  {
    id: 'led', modell: 'ledbar', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'LED-Lichtleiste (Bar)',
    anlass: 'neu',
    daten: { hersteller: 'Pixelwerk', typ: 'LB 8 RGBW', serien: 'PW8-40211', ident: 'BT-0624',
             spannung: '230', strom: '0,4', leistung: '90', frequenz: '50', ip: '20', leitung: '1,5' },
    info: [
      'Neu angeliefert, wurde noch nie geprüft.',
      'Netzeingang und Netzausgang: powerCON, der Eingang hat einen Schutzkontakt',
      'An der Rückseite sitzt eine Erdungsschraube.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.12, riso: 120, iea: 0.33, iabl: 0.29, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.12] }, riso: { gw: 1, mw: [120] }, iabl: { gw: 3.5, mw: [0.29] }, iea: { gw: 3.5, mw: [0.33] } } },
  },
  {
    id: 'dim', modell: 'dimmer', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Dimmerpack 4 Kanäle',
    anlass: 'wiederholung',
    daten: { hersteller: 'Lumatec', typ: 'DP 4x10', serien: 'DP4-18830', ident: 'BT-0276',
             spannung: '230', strom: '16', leistung: '3680', frequenz: '50', ip: '20', leitung: '5' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Stahlblechgehäuse, lackiert, mit Rackwinkeln',
      'Vier Schutzkontaktsteckdosen auf der Rückseite, daneben eine Erdungsschraube',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.62, riso: 22.5, iea: 0.8, iabl: 1.1, ibs: {} },
    defekt: true, grund: 'Schutzleiterwiderstand zu groß (0,62 Ω, erlaubt höchstens 0,3 Ω)',
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.62] }, riso: { gw: 1, mw: [22.5] }, iabl: { gw: 3.5, mw: [1.1] }, iea: { gw: 3.5, mw: [0.8] } } },
  },
  {
    id: 'mix', modell: 'mixer', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Mischpult 16 Kanäle',
    anlass: 'wiederholung',
    daten: { hersteller: 'Soundforge', typ: 'MX 16 USB', serien: 'MX16-90417', ident: 'BT-0193',
             spannung: '230', strom: '0,6', leistung: '120', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Netzeingang: Kaltgerätebuchse mit drei Kontakten',
      'Gehäuse aus lackiertem Stahlblech, Erdungsschraube an der Rückseite',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.09, riso: 95, iea: 0.22, iabl: 0.18, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.09] }, riso: { gw: 1, mw: [95] }, iabl: { gw: 3.5, mw: [0.18] }, iea: { gw: 3.5, mw: [0.22] } } },
  },
  {
    id: 'kt', modell: 'kabeltrommel', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'Kabeltrommel 25 m',
    anlass: 'wiederholung',
    daten: { hersteller: 'Kabelmax', typ: 'KT 25 H07RN-F', serien: 'KM25-30871', ident: 'BT-0402',
             spannung: '230', strom: '16', leistung: '3680', frequenz: '50', ip: '44', leitung: '25' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Trommel mit Metallgestell, Steckdoseneinheit aus Kunststoff',
      'Dreiadrige Gummileitung mit Schutzkontaktstecker',
    ],
    sicht: { typenschild: true, gehaeuse: false, leitung: true, zugentlastung: true },
    werte: { rpe: 0.41, riso: 260, iea: 0.12, iabl: 0.1, ibs: {} },
    defekt: true, grund: 'Gehäuse der Steckdoseneinheit gebrochen, Steckdosen liegen teilweise frei',
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.6, mw: [0.41] }, riso: { gw: 1, mw: [260] }, iabl: { gw: 3.5, mw: [0.1] }, iea: { gw: 3.5, mw: [0.12] } } },
  },
  {
    id: 'sv', modell: 'verteiler', sk: 1, schalter: 'keiner', startrelais: false,
    name: 'Stromverteiler im Alu-Gehäuse',
    anlass: 'neu',
    daten: { hersteller: 'Powerbox', typ: 'SV 6 Alu', serien: 'PB6-77201', ident: 'BT-0655',
             spannung: '230', strom: '16', leistung: '3680', frequenz: '50', ip: '44', leitung: '3' },
    info: [
      'Neu angeliefert, wurde noch nie geprüft.',
      'Gehäuse aus blankem Aluminium mit Erdungsschraube',
      'Sechs Schutzkontaktsteckdosen und eine rote CEE-Steckdose',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.07, riso: 210, iea: 0.45, iabl: 0.38, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.07] }, riso: { gw: 1, mw: [210] }, iabl: { gw: 3.5, mw: [0.38] }, iea: { gw: 3.5, mw: [0.45] } } },
  },
  {
    id: 'wk', modell: 'wasserkocher', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Wasserkocher (Catering)',
    anlass: 'wiederholung',
    daten: { hersteller: 'Hausgold', typ: 'WK 17 Inox', serien: 'HG17-55012', ident: 'BT-0310',
             spannung: '230', strom: '8,7', leistung: '2000', frequenz: '50', ip: '20', leitung: '1' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Gehäuse aus Kunststoff, Standfläche aus Edelstahl',
      'Anschlussleitung dreiadrig mit Schutzkontaktstecker',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.15, riso: 6.4, iea: 1.9, iabl: 1.6, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.15] }, riso: { gw: 1, mw: [6.4] }, iabl: { gw: 3.5, mw: [1.6] }, iea: { gw: 3.5, mw: [1.9] } } },
  },
  {
    id: 'bm', modell: 'bohrmaschine', sk: 2, schalter: 'kipp', startrelais: false,
    name: 'Schlagbohrmaschine',
    anlass: 'wiederholung',
    daten: { hersteller: 'Werkmeister', typ: 'SB 750 Q', serien: 'WM75-61330', ident: 'BT-0347',
             spannung: '230', strom: '3,3', leistung: '750', frequenz: '50', ip: '20', leitung: '4' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Auf dem Typenschild sind zwei ineinander liegende Quadrate abgebildet.',
      'Zweipoliger Flachstecker ohne Schutzkontakt',
      'Das Bohrfutter besteht aus Metall.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { bohrfutter: 38.5 }, iea: { bohrfutter: 0.12 }, iabl: 0, ibs: { bohrfutter: 0.09 } },
    defekt: false,
    loesung: { folge: ['riso', ['ibs', 'iea']], soll: { riso: { gw: 2, mw: [38.5] }, ibs: { gw: 0.5, mw: [0.09] }, iea: { gw: 0.5, mw: [0.12] } } },
  },
  {
    id: 'bs', modell: 'baustrahler', sk: 2, schalter: 'kipp', startrelais: false,
    name: 'LED-Baustrahler auf Stativ',
    anlass: 'neu',
    daten: { hersteller: 'Brightline', typ: 'BS 50 Pro', serien: 'BL50-20388', ident: 'BT-0701',
             spannung: '230', strom: '0,23', leistung: '50', frequenz: '50', ip: '65', leitung: '5' },
    info: [
      'Neu angeliefert, wurde noch nie geprüft.',
      'Gehäuse aus Kunststoff mit Schutzbügel aus Metall',
      'Zweipoliger Flachstecker ohne Schutzkontakt',
      'Typenschild: zwei ineinander liegende Quadrate',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { buegel: 15.2 }, iea: { buegel: 0.2 }, iabl: 0, ibs: { buegel: 0.15 } },
    defekt: false,
    loesung: { folge: ['riso', ['ibs', 'iea']], soll: { riso: { gw: 2, mw: [15.2] }, ibs: { gw: 0.5, mw: [0.15] }, iea: { gw: 0.5, mw: [0.2] } } },
  },
  {
    id: 'vt', modell: 'ventilator', sk: 2, schalter: 'kipp', startrelais: false,
    name: 'Standventilator (Backstage)',
    anlass: 'wiederholung',
    daten: { hersteller: 'Frischluft', typ: 'SV 40', serien: 'FL40-71290', ident: 'BT-0288',
             spannung: '230', strom: '0,25', leistung: '55', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Zweipoliger Flachstecker ohne Schutzkontakt',
      'Das Schutzgitter besteht aus Metall.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { riso: { gitter: 3.3 }, iea: { gitter: 0.62 }, iabl: 0, ibs: { gitter: 0.74 } },
    defekt: true, grund: 'Berührungsstrom am Schutzgitter zu groß (0,74 mA, erlaubt höchstens 0,5 mA)',
    loesung: { folge: ['riso', ['ibs', 'iea']], soll: { riso: { gw: 2, mw: [3.3] }, ibs: { gw: 0.5, mw: [0.74] }, iea: { gw: 0.5, mw: [0.62] } } },
  },
  {
    id: 'bea', modell: 'beamer', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Beamer 5000 Lumen',
    anlass: 'neu',
    daten: { hersteller: 'Visionex', typ: 'VX 5000 L', serien: 'VX50-10927', ident: 'BT-0689',
             spannung: '230', strom: '1,6', leistung: '350', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Neu angeliefert, wurde noch nie geprüft.',
      'Netzeingang: Kaltgerätebuchse mit drei Kontakten',
      'Gehäuse aus Kunststoff, an der Rückseite eine Erdungsschraube am Metallrahmen',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.1, riso: 52, iea: 0.55, iabl: 0.48, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.1] }, riso: { gw: 1, mw: [52] }, iabl: { gw: 3.5, mw: [0.48] }, iea: { gw: 3.5, mw: [0.55] } } },
  },
  {
    id: 'ws', modell: 'winkelschleifer', sk: 2, schalter: 'kipp', startrelais: false,
    name: 'Winkelschleifer',
    anlass: 'wiederholung',
    daten: { hersteller: 'Werkmeister', typ: 'WS 125 E', serien: 'WM12-90655', ident: 'BT-0119',
             spannung: '230', strom: '4,8', leistung: '1100', frequenz: '50', ip: '20', leitung: '4' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Zweipoliger Flachstecker ohne Schutzkontakt',
      'Schutzhaube aus Metall',
      'Die Anschlussleitung wurde schon einmal geklebt.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: false, zugentlastung: true },
    werte: { riso: { haube: 21 }, iea: { haube: 0.1 }, iabl: 0, ibs: { haube: 0.07 } },
    defekt: true, grund: 'Anschlussleitung beschädigt: Mantel eingeschnitten, Adern sichtbar',
    loesung: { folge: ['riso', ['ibs', 'iea']], soll: { riso: { gw: 2, mw: [21] }, ibs: { gw: 0.5, mw: [0.07] }, iea: { gw: 0.5, mw: [0.1] } } },
  },
  {
    id: 'hl', modell: 'heizluefter', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Heizlüfter 2 kW',
    anlass: 'wiederholung',
    daten: { hersteller: 'Hausgold', typ: 'HL 2000', serien: 'HG20-40377', ident: 'BT-0231',
             spannung: '230', strom: '8,7', leistung: '2000', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Gehäuse aus lackiertem Stahlblech, an der Rückseite eine Erdungsschraube',
      'Anschlussleitung dreiadrig mit Schutzkontaktstecker',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.13, riso: 0.12, iea: 3.9, iabl: 3.8, ibs: {} },
    defekt: true, grund: 'Isolationswiderstand zu klein (0,12 MΩ, verlangt wird mehr als 1 MΩ)',
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.13] }, riso: { gw: 1, mw: [0.12] }, iabl: { gw: 3.5, mw: [3.8] }, iea: { gw: 3.5, mw: [3.9] } } },
  },
  {
    id: 'lp', modell: 'lichtpult', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Lichtstellpult',
    anlass: 'wiederholung',
    daten: { hersteller: 'Lumatec', typ: 'Console 24', serien: 'LC24-33105', ident: 'BT-0074',
             spannung: '230', strom: '0,5', leistung: '90', frequenz: '50', ip: '20', leitung: '2' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Netzeingang: Kaltgerätebuchse mit drei Kontakten',
      'Gehäuse aus lackiertem Stahlblech, Erdungsschraube an der Rückseite',
    ],
    sicht: { typenschild: false, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.08, riso: 140, iea: 0.28, iabl: 0.23, ibs: {} },
    defekt: true, grund: 'Typenschild fehlt (nur Kleberreste), das Gerät lässt sich nicht eindeutig zuordnen',
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.08] }, riso: { gw: 1, mw: [140] }, iabl: { gw: 3.5, mw: [0.23] }, iea: { gw: 3.5, mw: [0.28] } } },
  },
  {
    id: 'mon', modell: 'monitor', sk: 1, schalter: 'kipp', startrelais: false,
    name: 'Aktiver Bühnenmonitor',
    anlass: 'wiederholung',
    daten: { hersteller: 'Soundforge', typ: 'WM 12A', serien: 'SF12-55318', ident: 'BT-0166',
             spannung: '230', strom: '0,9', leistung: '200', frequenz: '50', ip: '20', leitung: '3' },
    info: [
      'Prüfplakette ist abgelaufen.',
      'Schutzkontaktstecker an der dreiadrigen Anschlussleitung',
      'Das Frontgitter besteht aus Metall und ist mit dem Schutzleiter verbunden.',
    ],
    sicht: { typenschild: true, gehaeuse: true, leitung: true, zugentlastung: true },
    werte: { rpe: 0.16, riso: 88, iea: 0.47, iabl: 0.41, ibs: {} },
    defekt: false,
    loesung: { folge: ['rpe', 'riso', ['iabl', 'iea']], soll: { rpe: { gw: 0.3, mw: [0.16] }, riso: { gw: 1, mw: [88] }, iabl: { gw: 3.5, mw: [0.41] }, iea: { gw: 3.5, mw: [0.47] } } },
  },
];

// Reihenfolge der Anlieferung: gemischt, neue und alte Geräte, gute und defekte
const REIHE = ['mh','pa','led','kt','ls','dim','bm','hz','mix','wk','fl','ws','bea','vt','sv','par','bs','hl','mon','lp'];
GERAETE.sort((a, b) => REIHE.indexOf(a.id) - REIHE.indexOf(b.id));

// ---------- Bauhelfer ----------
function mat(farbe, extra = {}) { return new THREE.MeshLambertMaterial({ color: farbe, ...extra }); }
function teil(mesh, teilTyp, name) { mesh.userData.teil = teilTyp; mesh.userData.name = name; return mesh; }
function box(g, w, h, d, farbe, x, y, z, teilTyp, name) {
  const m = teil(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(farbe)), teilTyp, name);
  m.position.set(x, y, z); g.add(m); return m;
}
// Zylinder, Achse 'x', 'y' oder 'z'
function zyl(g, r, l, farbe, x, y, z, achse, teilTyp, name, segmente = 20) {
  const m = teil(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, segmente), mat(farbe)), teilTyp, name);
  if (achse === 'x') m.rotation.z = Math.PI / 2;
  if (achse === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z); g.add(m); return m;
}
// Leitung als Folge von Zylindern durch die Punkte
function leitung(g, punkte, farbe = 0x111111, r = 0.018, name = 'Anschlussleitung') {
  for (let i = 0; i < punkte.length - 1; i++) {
    const a = new THREE.Vector3(...punkte[i]), b = new THREE.Vector3(...punkte[i + 1]);
    const l = a.distanceTo(b);
    const m = teil(new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), mat(farbe)), 'leitung', name);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.add(m);
  }
}
function schraube(g, x, y, z, achse = 'z', name = 'Erdungsschraube') {
  const s = zyl(g, 0.022, 0.03, 0xd8d8d8, x, y, z, achse, 'pe', name, 12);
  // Schlitz und Erdungszeichen-Plakette
  const schlitz = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.006), mat(0x555555));
  schlitz.position.set(0, 0.016, 0); s.add(schlitz);
  return s;
}
function erdungszeichen() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#f2c200'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#000'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(32, 8); x.lineTo(32, 32);
  x.moveTo(12, 32); x.lineTo(52, 32); x.moveTo(19, 43); x.lineTo(45, 43); x.moveTo(26, 54); x.lineTo(38, 54); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function plakette(g, tex, w, h, x, y, z, rotY = 0, name = 'Kennzeichnung') {
  const m = teil(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })), 'kunststoff', name);
  m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m;
}
function textTextur(zeilen, { w = 256, h = 128, bg = '#e8e8e8', fg = '#111', schrift = 20 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = fg; x.font = `${schrift}px Arial`; x.textBaseline = 'top';
  zeilen.forEach((z, i) => {
    if (typeof z === 'function') z(x); else x.fillText(z, 8, 8 + i * (schrift + 4));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Stecker, liegt entlang +x, Kabel kommt von -x. ende = Position der Steckerrückseite
function stecker(g, art, ende, drehY = 0, { zugentlastungDefekt = false } = {}) {
  const s = new THREE.Group(); s.position.set(...ende); s.rotation.y = drehY; g.add(s);
  g.userData.stecker = { gruppe: s, art };
  s.userData.steckerGruppe = true;
  if (art === 'schuko') {
    if (zugentlastungDefekt) {
      // Mantel endet vor dem Stecker, Einzeladern liegen frei
      const farben = [[0x7a4a1e, 'Ader braun (L)'], [0x2a5bd7, 'Ader blau (N)'], [0x3c9a2c, 'Ader grün-gelb (PE)']];
      farben.forEach(([f, n], i) => {
        const a = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), mat(f)), 'leitung', n);
        a.rotation.z = Math.PI / 2; a.position.set(0.045, 0, (i - 1) * 0.012); s.add(a);
        if (i === 2) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.004, 0.004), mat(0xf2d200)); st.position.set(0.045, 0.006, 0.012); s.add(st); }
      });
      const k = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.07, 20), mat(0x151515)), 'kunststoff', 'Steckerkörper (Zugentlastung herausgerutscht)');
      k.rotation.z = -Math.PI / 2; k.position.set(0.125, 0, 0); s.add(k);
    } else {
      const knick = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.07, 14), mat(0x151515)), 'kunststoff', 'Knickschutz und Zugentlastung');
      knick.rotation.z = -Math.PI / 2; knick.position.set(0.035, 0, 0); s.add(knick);
      const k = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.07, 20), mat(0x151515)), 'kunststoff', 'Steckerkörper');
      k.rotation.z = -Math.PI / 2; k.position.set(0.105, 0, 0); s.add(k);
    }
    const front = zugentlastungDefekt ? 0.16 : 0.14;
    const kopf = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 24), mat(0x1c1c1c)), 'kunststoff', 'Steckerkörper');
    kopf.rotation.z = Math.PI / 2; kopf.position.set(front + 0.015, 0, 0); s.add(kopf);
    for (const dz of [-0.025, 0.025]) {
      const p = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 10), mat(0xc9c9c9)), 'kunststoff', 'Steckerstift');
      p.rotation.z = Math.PI / 2; p.position.set(front + 0.05, 0, dz); s.add(p);
    }
    for (const dy of [-0.06, 0.06]) {
      const c = teil(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.02), mat(0xd0d0d0)), 'steckerpe', 'Schutzkontakt am Stecker');
      c.position.set(front + 0.02, dy, 0); s.add(c);
    }
  } else if (art === 'euro') {
    const knick = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.05, 12), mat(0x151515)), 'kunststoff', 'Knickschutz');
    knick.rotation.z = -Math.PI / 2; knick.position.set(0.025, 0, 0); s.add(knick);
    const k = teil(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.05), mat(0x151515)), 'kunststoff', 'Eurostecker (flach, ohne Schutzkontakt)');
    k.position.set(0.085, 0, 0); s.add(k);
    for (const dz of [-0.01, 0.01]) {
      const p = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.045, 8), mat(0xc9c9c9)), 'kunststoff', 'Steckerstift');
      p.rotation.z = Math.PI / 2; p.position.set(0.14, 0, dz); s.add(p);
    }
  } else if (art === 'dc') {
    const k = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 14), mat(0x151515)), 'kunststoff', 'Hohlstecker 12 V DC');
    k.rotation.z = Math.PI / 2; k.position.set(0.03, 0, 0); s.add(k);
    const h = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 12), mat(0xc9c9c9)), 'kunststoff', 'Hohlstecker 12 V DC');
    h.rotation.z = Math.PI / 2; h.position.set(0.075, 0, 0); s.add(h);
  }
  return s;
}

// ---------- Modelle ----------
// Jedes Modell steht auf y = 0, ist etwa 1 m groß und schaut nach +z.
// leuchten: Liste von Materialien, die beim Betrieb aufleuchten (emissive)
const MODELLE = {
  movinghead(g, gd) {
    const leuchten = [];
    box(g, 0.62, 0.24, 0.46, 0x1b1b1b, 0, 0.12, 0, 'kunststoff', 'Sockelgehäuse (Kunststoff)');
    const disp = box(g, 0.14, 0.08, 0.01, 0x10243d, 0.12, 0.14, 0.232, 'kunststoff', 'Display');
    leuchten.push([disp.material, 0x3d8fe0]);
    for (let i = 0; i < 4; i++) box(g, 0.035, 0.03, 0.01, 0x444444, -0.2 + i * 0.05, 0.12, 0.232, 'kunststoff', 'Menütaste');
    zyl(g, 0.17, 0.05, 0x262626, 0, 0.265, 0, 'y', 'kunststoff', 'Drehteller');
    box(g, 0.64, 0.06, 0.18, 0x222222, 0, 0.32, 0, 'kunststoff', 'Bügel (Kunststoffverkleidung)');
    for (const sx of [-0.3, 0.3]) box(g, 0.06, 0.52, 0.18, 0x222222, sx, 0.56, 0, 'kunststoff', 'Bügel (Kunststoffverkleidung)');
    const kopf = new THREE.Group(); kopf.position.set(0, 0.62, 0); kopf.rotation.x = -0.5; g.add(kopf);
    zyl(kopf, 0.21, 0.52, 0x161616, 0, 0, 0, 'z', 'kunststoff', 'Kopfgehäuse (Kunststoff)', 28);
    zyl(kopf, 0.215, 0.05, 0x2c2c2c, 0, 0, 0.25, 'z', 'kunststoff', 'Frontring', 28);
    const linse = zyl(kopf, 0.17, 0.02, 0x9fbfe0, 0, 0, 0.27, 'z', 'glas', 'Frontlinse', 28);
    leuchten.push([linse.material, 0xfff4c8]);
    for (let i = 0; i < 5; i++) box(kopf, 0.3, 0.012, 0.02, 0x050505, 0, -0.08 + i * 0.04, -0.262, 'kunststoff', 'Lüftungsschlitze');
    for (const sx of [-0.27, 0.27]) zyl(kopf, 0.06, 0.03, 0x333333, sx, 0, 0, 'x', 'kunststoff', 'Neigeachse');
    // Rückseite
    zyl(g, 0.038, 0.03, 0x1f5fbf, 0.16, 0.11, -0.24, 'z', 'kunststoff', 'Netzeingang powerCON (mit Schutzkontakt)');
    box(g, 0.05, 0.065, 0.02, 0xb02020, 0.02, 0.175, -0.235, 'schalter', 'Netzschalter (Kippschalter)');
    schraube(g, -0.2, 0.12, -0.245);
    plakette(g, erdungszeichen(), 0.045, 0.045, -0.2, 0.19, -0.231, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['Vortex Spot 400', '230 V~ 50 Hz 480 W', (x) => { x.font = 'bold 30px Arial'; x.fillText('Schutzklasse I', 8, 60); }], { w: 256, h: 110 }),
      0.18, 0.08, -0.03, 0.06, -0.231, Math.PI, 'Typenschild');
    leitung(g, [[0.16, 0.11, -0.26], [0.2, 0.04, -0.4], [0.45, 0.025, -0.55], [0.7, 0.025, -0.45]]);
    stecker(g, 'schuko', [0.7, 0.07, -0.45], -0.4);
    return leuchten;
  },

  ladeschale(g) {
    const leuchten = [];
    box(g, 0.84, 0.03, 0.36, 0x8a8f95, 0, 0.015, 0, 'metall', 'Bodenplatte (Metall)').userData.teilname = 'bodenplatte';
    box(g, 0.8, 0.12, 0.32, 0x3a3a3a, 0, 0.09, 0, 'kunststoff', 'Gehäuse (Kunststoff)');
    for (let i = 0; i < 3; i++) {
      const x = -0.25 + i * 0.25;
      box(g, 0.16, 0.01, 0.16, 0x0c0c0c, x, 0.151, 0, 'kunststoff', 'Ladeschacht');
      if (i < 2) {
        zyl(g, 0.07, 0.22, 0x222222, x, 0.26, 0, 'y', 'kunststoff', 'Akku-Uplight (wird nicht mitgeprüft)', 20);
        const l = zyl(g, 0.055, 0.01, 0xaaaaaa, x, 0.375, 0, 'y', 'glas', 'Akku-Uplight Linse', 20);
        leuchten.push([l.material, 0xff7ad9]);
      }
      const led = box(g, 0.02, 0.012, 0.005, 0x1a3a1a, x, 0.1, 0.162, 'kunststoff', 'Lade-LED');
      leuchten.push([led.material, 0x30ff60]);
    }
    zyl(g, 0.012, 0.03, 0xaaaaaa, 0.3, 0.09, -0.17, 'z', 'kunststoff', 'Buchse 12 V DC');
    plakette(g, textTextur(['UpCharge 6', '12 V DC  3 A', (x) => {
      x.lineWidth = 4; x.strokeStyle = '#000';
      x.beginPath(); x.moveTo(200, 30); x.lineTo(235, 65); x.lineTo(200, 100); x.lineTo(165, 65); x.closePath(); x.stroke();
      x.font = 'bold 26px serif'; x.fillText('III', 186, 52);
    }], { w: 256, h: 110 }), 0.2, 0.086, -0.05, 0.09, -0.161, Math.PI, 'Typenschild');
    leitung(g, [[0.3, 0.09, -0.19], [0.35, 0.03, -0.35], [0.6, 0.02, -0.4]], 0x111111, 0.01);
    stecker(g, 'dc', [0.6, 0.03, -0.4], 0.2);
    return leuchten;
  },

  lautsprecher(g) {
    const leuchten = [];
    // Trapezgehäuse angedeutet
    box(g, 0.52, 0.82, 0.44, 0x1d1d1d, 0, 0.41, 0, 'kunststoff', 'Gehäuse (Kunststoff)');
    box(g, 0.56, 0.04, 0.48, 0x151515, 0, 0.02, 0, 'kunststoff', 'Gehäusefuß');
    const gitterTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'); x.fillStyle = '#4a4d50'; x.fillRect(0, 0, 128, 128);
      x.fillStyle = '#1a1a1a';
      for (let i = 4; i < 128; i += 8) for (let j = 4; j < 128; j += 8) { x.beginPath(); x.arc(i, j, 2.2, 0, 7); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 5); return t;
    })();
    const gitter = teil(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.74, 0.012), new THREE.MeshLambertMaterial({ map: gitterTex })), 'metall', 'Frontgitter (Metall)');
    gitter.position.set(0, 0.43, 0.226); gitter.userData.teilname = 'gitter'; g.add(gitter);
    box(g, 0.12, 0.03, 0.005, 0xdddddd, 0, 0.74, 0.234, 'kunststoff', 'Logo');
    const led = box(g, 0.02, 0.02, 0.005, 0x203020, 0.18, 0.12, 0.234, 'kunststoff', 'Betriebsanzeige');
    leuchten.push([led.material, 0x40ff60]);
    box(g, 0.22, 0.05, 0.06, 0x2a2a2a, 0, 0.84, 0, 'kunststoff', 'Tragegriff');
    // Rückseite mit Verstärkermodul
    const rp = box(g, 0.42, 0.4, 0.012, 0x9a9ea3, 0, 0.32, -0.226, 'metall', 'Rückplatte Verstärkermodul (Metall)');
    rp.userData.teilname = 'rueckplatte';
    for (const [x, y] of [[-0.12, 0.44], [0, 0.44], [0.12, 0.44]]) zyl(g, 0.025, 0.02, 0x111111, x, y, -0.236, 'z', 'kunststoff', 'Pegelregler');
    box(g, 0.05, 0.035, 0.02, 0x222222, -0.12, 0.22, -0.236, 'kunststoff', 'Netzeingang (zweipolig, ohne Schutzkontakt)');
    box(g, 0.045, 0.065, 0.02, 0xb02020, 0.12, 0.3, -0.236, 'schalter', 'Netzschalter (Kippschalter)');
    plakette(g, textTextur(['PA 12A  230 V~  300 W', (x) => {
      x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(170, 40, 60, 60); x.strokeRect(184, 54, 32, 32);
    }], { w: 256, h: 110 }), 0.16, 0.07, 0.12, 0.2, -0.233, Math.PI, 'Typenschild');
    leitung(g, [[-0.12, 0.2, -0.25], [-0.15, 0.03, -0.35], [0.2, 0.02, -0.55], [0.5, 0.02, -0.5]], 0x111111, 0.012);
    stecker(g, 'euro', [0.5, 0.03, -0.5], -0.2);
    return leuchten;
  },

  fluter(g) {
    const leuchten = [];
    const kopf = new THREE.Group(); kopf.position.set(0, 0.42, 0); kopf.rotation.x = -0.25; g.add(kopf);
    box(kopf, 0.6, 0.46, 0.1, 0xb9bdc2, 0, 0, 0, 'pe', 'Gehäuse (Aluminium, blank)');
    for (let i = 0; i < 9; i++) box(kopf, 0.012, 0.42, 0.06, 0xa6aaaf, -0.26 + i * 0.065, 0, -0.08, 'pe', 'Kühlrippen (Aluminium)');
    const led = box(kopf, 0.5, 0.36, 0.01, 0x333333, 0, 0, 0.051, 'kunststoff', 'LED-Modul');
    leuchten.push([led.material, 0xfff2b0]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++)
      box(kopf, 0.05, 0.05, 0.006, 0xe8d77a, -0.2 + i * 0.1, -0.13 + j * 0.087, 0.058, 'kunststoff', 'LED');
    const glas = teil(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.01), new THREE.MeshLambertMaterial({ color: 0xdfefff, transparent: true, opacity: 0.35 })), 'glas', 'Frontscheibe (Glas)');
    glas.position.set(0, 0, 0.066); kopf.add(glas);
    zyl(kopf, 0.03, 0.04, 0x222222, 0.2, -0.25, -0.02, 'y', 'kunststoff', 'Kabelverschraubung');
    for (const sx of [-0.33, 0.33]) zyl(kopf, 0.045, 0.05, 0x151515, sx, 0, 0, 'x', 'kunststoff', 'Isolierbuchse mit Klemmknauf');
    // Montagebügel (nicht mit dem Schutzleiter verbunden)
    const bmat = 0x4e5359;
    for (const sx of [-0.37, 0.37]) { const b = box(g, 0.03, 0.44, 0.06, bmat, sx, 0.22, 0, 'metall', 'Montagebügel (Metall)'); b.userData.teilname = 'buegel'; }
    const bb = box(g, 0.77, 0.03, 0.12, bmat, 0, 0.015, 0, 'metall', 'Montagebügel (Metall)'); bb.userData.teilname = 'buegel';
    plakette(g, textTextur(['FL 200 W', '230 V~ 50 Hz', 'IP 65'], { w: 200, h: 90 }), 0.14, 0.063, 0, 0.42, -0.115, Math.PI, 'Typenschild');
    leitung(g, [[0.2, 0.17, -0.02], [0.25, 0.03, 0.1], [0.55, 0.02, 0.3], [0.75, 0.02, 0.15]]);
    stecker(g, 'schuko', [0.75, 0.07, 0.15], 0.3);
    return leuchten;
  },

  hazer(g) {
    const leuchten = [];
    box(g, 0.72, 0.34, 0.42, 0x232323, 0, 0.19, 0, 'lack', 'Gehäuse (Stahlblech, lackiert)');
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.16, 0.16]) zyl(g, 0.03, 0.02, 0x111111, sx, 0.01, sz, 'y', 'kunststoff', 'Gummifuß');
    box(g, 0.4, 0.04, 0.05, 0x2d2d2d, 0, 0.385, 0, 'lack', 'Tragegriff (lackiert)');
    zyl(g, 0.045, 0.06, 0x777777, -0.2, 0.25, 0.235, 'z', 'kunststoff', 'Nebeldüse');
    const disp = box(g, 0.12, 0.06, 0.01, 0x10243d, 0.12, 0.26, 0.211, 'kunststoff', 'Display');
    leuchten.push([disp.material, 0x5ab0ff]);
    const taster = zyl(g, 0.025, 0.015, 0x3a3a3a, 0.26, 0.26, 0.215, 'z', 'schalter', 'Ein-Taster (Soft-Touch)');
    leuchten.push([taster.material, 0x40ff60]);
    box(g, 0.1, 0.03, 0.01, 0x333333, 0.12, 0.2, 0.211, 'kunststoff', 'Menütasten');
    // Fluidtank seitlich
    const tank = teil(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.26), new THREE.MeshLambertMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.8 })), 'kunststoff', 'Fluidtank');
    tank.position.set(0.45, 0.14, 0); g.add(tank);
    box(g, 0.17, 0.12, 0.25, 0x9fd3e8, 0.45, 0.08, 0, 'kunststoff', 'Fluid');
    // Rückseite
    box(g, 0.06, 0.045, 0.02, 0x111111, -0.2, 0.16, -0.22, 'kunststoff', 'Kaltgerätebuchse (drei Kontakte)');
    schraube(g, 0.15, 0.16, -0.225);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.15, 0.23, -0.211, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['Haze 1500 DMX', '230 V~ 50 Hz', '1500 W'], { w: 220, h: 90 }), 0.15, 0.06, -0.02, 0.27, -0.211, Math.PI, 'Typenschild');
    for (const sx of [-0.05, 0.02]) box(g, 0.045, 0.02, 0.02, 0x111111, sx, 0.08, -0.22, 'kunststoff', 'DMX-Buchse');
    leitung(g, [[-0.2, 0.16, -0.24], [-0.25, 0.03, -0.38], [0.15, 0.02, -0.55], [0.45, 0.02, -0.5]]);
    stecker(g, 'schuko', [0.45, 0.07, -0.5], -0.1);
    return leuchten;
  },

  par(g) {
    const leuchten = [];
    const kanne = new THREE.Group(); kanne.position.set(0, 0.36, 0); kanne.rotation.x = -0.35; g.add(kanne);
    zyl(kanne, 0.18, 0.5, 0x141414, 0, 0, 0, 'z', 'lack', 'Gehäuse (Blech, lackiert)', 28);
    zyl(kanne, 0.2, 0.04, 0x1c1c1c, 0, 0, 0.25, 'z', 'lack', 'Farbfilterrahmen-Halter', 28);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(kanne, 0.03, 0.03, 0.03, 0x1c1c1c, Math.cos(a) * 0.185, Math.sin(a) * 0.185, 0.285, 'lack', 'Filterrahmen-Klammer'); }
    const lampe = zyl(kanne, 0.165, 0.01, 0xbcc7d4, 0, 0, 0.275, 'z', 'glas', 'Leuchtmittel (PAR 64)', 28);
    leuchten.push([lampe.material, 0xffe2a0]);
    zyl(kanne, 0.17, 0.03, 0x1e1e1e, 0, 0, -0.26, 'z', 'lack', 'Rückdeckel (lackiert)', 28);
    schraube(kanne, 0.09, 0.05, -0.28);
    plakette(kanne, erdungszeichen(), 0.04, 0.04, 0.09, -0.02, -0.276, Math.PI, 'Erdungszeichen');
    plakette(kanne, textTextur(['PAR 64 Long', '230 V~ 1000 W'], { w: 200, h: 70 }), 0.12, 0.042, -0.07, 0.03, -0.276, Math.PI, 'Typenschild');
    zyl(kanne, 0.025, 0.04, 0x222222, -0.05, -0.08, -0.285, 'z', 'kunststoff', 'Kabelverschraubung');
    // Bügel
    for (const sx of [-0.215, 0.215]) box(g, 0.025, 0.4, 0.05, 0x1a1a1a, sx, 0.2, 0, 'lack', 'Bügel (lackiert)');
    box(g, 0.455, 0.025, 0.08, 0x1a1a1a, 0, 0.012, 0, 'lack', 'Bügel (lackiert)');
    for (const sx of [-0.235, 0.235]) zyl(g, 0.035, 0.035, 0x111111, sx, 0.36, 0, 'x', 'kunststoff', 'Klemmknauf');
    leitung(g, [[-0.05, 0.36 - 0.06, -0.28], [-0.05, 0.04, -0.42], [0.25, 0.02, -0.55], [0.5, 0.02, -0.45]]);
    stecker(g, 'schuko', [0.5, 0.07, -0.45], -0.25, { zugentlastungDefekt: true });
    return leuchten;
  },
  // ---------- Modelle der Erweiterung ----------
  ledbar(g) {
    const leuchten = [];
    box(g, 1.1, 0.1, 0.12, 0x1a1a1a, 0, 0.1, 0, 'lack', 'Profil (Aluminium, lackiert)');
    const led = box(g, 1.04, 0.05, 0.01, 0x333333, 0, 0.1, 0.065, 'kunststoff', 'LED-Reihe'); leuchten.push([led.material, 0xff5ad0]);
    for (let i = 0; i < 8; i++) box(g, 0.07, 0.04, 0.006, 0xdddddd, -0.45 + i * 0.13, 0.1, 0.07, 'kunststoff', 'LED');
    for (const sx of [-0.45, 0.45]) box(g, 0.05, 0.1, 0.16, 0x2a2a2a, sx, 0.05, 0, 'lack', 'Standfuß (lackiert)');
    zyl(g, 0.03, 0.03, 0x1f5fbf, 0.35, 0.1, -0.075, 'z', 'kunststoff', 'Netzeingang powerCON (blau, mit Schutzkontakt)');
    zyl(g, 0.03, 0.03, 0xb0b0b0, 0.2, 0.1, -0.075, 'z', 'kunststoff', 'Netzausgang powerCON (grau)');
    schraube(g, -0.35, 0.1, -0.08);
    plakette(g, erdungszeichen(), 0.04, 0.04, -0.35, 0.145, -0.061, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['LB 8 RGBW', '230 V~ 50 Hz', '90 W'], { w: 200, h: 90 }), 0.15, 0.065, -0.1, 0.1, -0.061, Math.PI, 'Typenschild');
    leitung(g, [[0.35, 0.1, -0.1], [0.4, 0.03, -0.3], [0.7, 0.02, -0.45]]);
    stecker(g, 'schuko', [0.7, 0.07, -0.45], -0.3);
    return leuchten;
  },

  dimmer(g) {
    const leuchten = [];
    box(g, 0.9, 0.22, 0.36, 0x2b2b2b, 0, 0.14, 0, 'lack', 'Gehäuse (Stahlblech, lackiert)');
    for (const sx of [-0.43, 0.43]) box(g, 0.05, 0.22, 0.02, 0x8a8f95, sx, 0.14, 0.19, 'lack', 'Rackwinkel (lackiert)');
    for (let i = 0; i < 4; i++) {
      const x = -0.27 + i * 0.18;
      zyl(g, 0.024, 0.02, 0x111111, x, 0.15, 0.185, 'z', 'kunststoff', 'Kanalregler');
      const l = box(g, 0.02, 0.012, 0.005, 0x3a2a10, x, 0.21, 0.185, 'kunststoff', 'Kanal-LED'); leuchten.push([l.material, 0xffc040]);
      box(g, 0.09, 0.09, 0.02, 0x111111, x, 0.12, -0.19, 'kunststoff', 'Schutzkontaktsteckdose (Ausgang)');
    }
    box(g, 0.045, 0.065, 0.02, 0xb02020, 0.37, 0.19, -0.19, 'schalter', 'Netzschalter (Kippschalter)');
    schraube(g, 0.33, 0.08, -0.195);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.33, 0.115, -0.181, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['DP 4x10', '230 V~ 16 A', '3680 W'], { w: 200, h: 90 }), 0.15, 0.065, -0.38, 0.19, -0.181, Math.PI, 'Typenschild');
    leitung(g, [[0.2, 0.05, -0.2], [0.25, 0.03, -0.35], [0.5, 0.02, -0.55], [0.75, 0.02, -0.45]]);
    stecker(g, 'schuko', [0.75, 0.07, -0.45], -0.35);
    return leuchten;
  },

  mixer(g) {
    const leuchten = [];
    box(g, 0.74, 0.1, 0.5, 0x2d2f33, 0, 0.06, 0, 'lack', 'Gehäuse (Stahlblech, lackiert)');
    const top = box(g, 0.74, 0.05, 0.36, 0x3a3d42, 0, 0.14, 0.04, 'lack', 'Bedienfeld (lackiert)'); top.rotation.x = -0.25;
    for (let i = 0; i < 8; i++) {
      const x = -0.3 + i * 0.085;
      zyl(g, 0.014, 0.02, 0xdddddd, x, 0.185, 0.0, 'y', 'kunststoff', 'Drehregler');
      box(g, 0.02, 0.018, 0.05, 0xe05050, x, 0.17, 0.1, 'kunststoff', 'Kanalfader');
      const l = box(g, 0.012, 0.006, 0.012, 0x203020, x, 0.178, -0.06, 'kunststoff', 'Pegel-LED'); leuchten.push([l.material, 0x40ff60]);
    }
    box(g, 0.06, 0.045, 0.02, 0x111111, -0.25, 0.08, -0.255, 'kunststoff', 'Kaltgerätebuchse (drei Kontakte)');
    box(g, 0.045, 0.06, 0.02, 0xb02020, -0.12, 0.08, -0.255, 'schalter', 'Netzschalter (Kippschalter)');
    for (let i = 0; i < 4; i++) zyl(g, 0.016, 0.02, 0x222222, 0.02 + i * 0.05, 0.075, -0.255, 'z', 'kunststoff', 'XLR-Buchse');
    schraube(g, 0.3, 0.08, -0.26);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.3, 0.115, -0.251, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['MX 16 USB', '230 V~ 50 Hz', '120 W'], { w: 200, h: 90 }), 0.14, 0.063, 0.2, 0.05, -0.251, Math.PI, 'Typenschild');
    leitung(g, [[-0.25, 0.08, -0.27], [-0.3, 0.03, -0.4], [0.1, 0.02, -0.55], [0.4, 0.02, -0.5]]);
    stecker(g, 'schuko', [0.4, 0.07, -0.5], -0.15);
    return leuchten;
  },

  kabeltrommel(g) {
    // Metallgestell (blank, mit Schutzleiter), Trommel, Steckdoseneinheit mit Bruch
    box(g, 0.74, 0.03, 0.06, 0xb9bdc2, 0, 0.015, 0.2, 'pe', 'Gestell (Metall, blank)');
    box(g, 0.74, 0.03, 0.06, 0xb9bdc2, 0, 0.015, -0.2, 'pe', 'Gestell (Metall, blank)');
    for (const sx of [-0.36, 0.36]) for (const sz of [-0.2, 0.2]) box(g, 0.03, 0.62, 0.03, 0xb9bdc2, sx, 0.31, sz, 'pe', 'Gestell (Metall, blank)');
    box(g, 0.76, 0.03, 0.03, 0xb9bdc2, 0, 0.64, 0, 'pe', 'Tragegriff (Metall, blank)');
    for (const sz of [-0.15, 0.15]) zyl(g, 0.3, 0.03, 0x3a3a3a, 0, 0.33, sz, 'x', 'kunststoff', 'Trommelscheibe');
    zyl(g, 0.17, 0.28, 0x222222, 0, 0.33, 0, 'x', 'kunststoff', 'Kabelwicklung');
    // Steckdoseneinheit an der Seite
    box(g, 0.2, 0.3, 0.14, 0xe0861a, 0.44, 0.33, 0, 'kunststoff', 'Steckdoseneinheit (Kunststoff)');
    for (const dy of [-0.08, 0.08]) zyl(g, 0.045, 0.02, 0x111111, 0.55, 0.33 + dy, 0, 'x', 'kunststoff', 'Schutzkontaktsteckdose');
    // Bruchstelle: schräger Riss und abgesplittertes Stück
    const riss = box(g, 0.012, 0.34, 0.015, 0x050505, 0.5, 0.33, 0.071, 'kunststoff', 'Gehäuse gebrochen (Riss)'); riss.rotation.z = 0.5;
    const splitter = box(g, 0.08, 0.1, 0.06, 0xe0861a, 0.5, 0.05, 0.2, 'kunststoff', 'Abgebrochenes Gehäusestück'); splitter.rotation.set(0.3, 0.6, 0.4);
    schraube(g, -0.37, 0.5, 0.215, 'z', 'Erdungsschraube am Gestell');
    plakette(g, textTextur(['KT 25 H07RN-F', '230 V~ 16 A', 'IP 44'], { w: 200, h: 90 }), 0.14, 0.063, 0.2, 0.55, 0.215, 0, 'Typenschild');
    leitung(g, [[-0.3, 0.1, -0.2], [-0.4, 0.03, -0.4], [0.0, 0.02, -0.6], [0.5, 0.02, -0.5]], 0x1a1a1a, 0.02);
    stecker(g, 'schuko', [0.5, 0.07, -0.5], -0.1);
    return [];
  },

  verteiler(g) {
    const leuchten = [];
    box(g, 0.7, 0.3, 0.36, 0xb9bdc2, 0, 0.18, 0, 'pe', 'Gehäuse (Aluminium, blank)');
    for (const sx of [-0.35, 0.35]) box(g, 0.04, 0.34, 0.4, 0x8a8f95, sx, 0.18, 0, 'pe', 'Seitenschutz (Aluminium)');
    box(g, 0.5, 0.025, 0.04, 0x8a8f95, 0, 0.35, 0, 'pe', 'Tragegriff (Aluminium)');
    for (let i = 0; i < 6; i++) box(g, 0.075, 0.075, 0.02, 0x111111, -0.26 + i * 0.1, 0.22, 0.19, 'kunststoff', 'Schutzkontaktsteckdose (Klappdeckel)');
    zyl(g, 0.045, 0.03, 0xc81e1e, 0.2, 0.1, 0.19, 'z', 'kunststoff', 'CEE-Steckdose (rot, 16 A)');
    const led = box(g, 0.02, 0.02, 0.01, 0x203020, -0.26, 0.1, 0.19, 'kunststoff', 'Betriebsanzeige'); leuchten.push([led.material, 0x40ff60]);
    schraube(g, -0.25, 0.22, -0.185);
    plakette(g, erdungszeichen(), 0.04, 0.04, -0.25, 0.27, -0.181, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['SV 6 Alu', '230 V~ 16 A', 'IP 44'], { w: 200, h: 90 }), 0.15, 0.067, 0.1, 0.2, -0.181, Math.PI, 'Typenschild');
    zyl(g, 0.03, 0.04, 0x222222, 0.0, 0.1, -0.2, 'z', 'kunststoff', 'Kabelverschraubung');
    leitung(g, [[0.0, 0.1, -0.22], [0.05, 0.03, -0.4], [0.35, 0.02, -0.55], [0.6, 0.02, -0.45]]);
    stecker(g, 'schuko', [0.6, 0.07, -0.45], -0.3);
    return leuchten;
  },

  wasserkocher(g) {
    const leuchten = [];
    zyl(g, 0.17, 0.04, 0xb9bdc2, 0, 0.02, 0, 'y', 'pe', 'Standfläche (Edelstahl, mit Schutzleiter)', 28);
    zyl(g, 0.15, 0.4, 0xf0f0f0, 0, 0.24, 0, 'y', 'kunststoff', 'Gehäuse (Kunststoff)', 28);
    zyl(g, 0.155, 0.04, 0xd0d4d8, 0, 0.44, 0, 'y', 'kunststoff', 'Deckel (Kunststoff)', 28);
    box(g, 0.05, 0.3, 0.06, 0x222222, 0.2, 0.28, 0, 'kunststoff', 'Griff (Kunststoff)');
    box(g, 0.1, 0.04, 0.06, 0x222222, 0.15, 0.44, 0, 'kunststoff', 'Griffkappe');
    const sch = box(g, 0.035, 0.05, 0.03, 0xb02020, 0.2, 0.4, 0.04, 'schalter', 'Netzschalter (Kippschalter)');
    const led = box(g, 0.02, 0.012, 0.01, 0x1a3a1a, 0.2, 0.34, 0.04, 'kunststoff', 'Betriebsanzeige'); leuchten.push([led.material, 0x4aa8ff]);
    plakette(g, textTextur(['WK 17 Inox', '230 V~ 2000 W', '50 Hz'], { w: 200, h: 90 }), 0.14, 0.063, 0, 0.04, -0.176, Math.PI, 'Typenschild');
    schraube(g, -0.12, 0.04, -0.175);
    leitung(g, [[0.0, 0.03, -0.18], [0.1, 0.02, -0.4], [0.4, 0.02, -0.5], [0.65, 0.02, -0.4]], 0x1a1a1a, 0.014);
    stecker(g, 'schuko', [0.65, 0.07, -0.4], -0.3);
    return leuchten;
  },

  bohrmaschine(g) {
    const leuchten = [];
    box(g, 0.14, 0.16, 0.34, 0x1f7a3a, 0, 0.4, -0.02, 'kunststoff', 'Gehäuse (Kunststoff)');
    box(g, 0.1, 0.2, 0.12, 0x1a1a1a, 0, 0.18, -0.12, 'kunststoff', 'Griff (Kunststoff)');
    box(g, 0.09, 0.06, 0.1, 0x1a1a1a, 0, 0.3, -0.12, 'kunststoff', 'Griff (Kunststoff)');
    box(g, 0.11, 0.06, 0.04, 0x1a1a1a, 0, 0.06, -0.12, 'kunststoff', 'Griffende');
    box(g, 0.06, 0.07, 0.03, 0xb02020, 0, 0.32, -0.04, 'schalter', 'Schalter (Drücker mit Feststeller)');
    zyl(g, 0.05, 0.1, 0x303030, 0, 0.4, 0.2, 'z', 'kunststoff', 'Getriebehals (Kunststoff)');
    const fu = zyl(g, 0.04, 0.09, 0x9aa0a6, 0, 0.4, 0.3, 'z', 'metall', 'Bohrfutter (Metall)'); fu.userData.teilname = 'bohrfutter';
    const b = zyl(g, 0.007, 0.18, 0xb0b0b0, 0, 0.4, 0.43, 'z', 'metall', 'Bohrer (Metall)'); b.userData.teilname = 'bohrfutter';
    box(g, 0.025, 0.1, 0.025, 0x1a1a1a, 0.08, 0.4, 0.15, 'kunststoff', 'Zusatzgriff');
    plakette(g, textTextur(['SB 750 Q', '230 V~ 750 W', (x) => { x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(150, 30, 50, 50); x.strokeRect(162, 42, 26, 26); }], { w: 220, h: 90 }), 0.14, 0.057, 0.071, 0.4, -0.05, Math.PI / 2, 'Typenschild');
    leitung(g, [[0, 0.06, -0.17], [-0.05, 0.03, -0.3], [0.15, 0.02, -0.5], [0.4, 0.02, -0.45]], 0x1a1a1a, 0.012);
    stecker(g, 'euro', [0.4, 0.03, -0.45], -0.2);
    return leuchten;
  },

  baustrahler(g) {
    const leuchten = [];
    // Dreibein aus Kunststoff
    zyl(g, 0.025, 0.8, 0x2a2a2a, 0, 0.6, 0, 'y', 'kunststoff', 'Stativrohr (Kunststoff)');
    for (const [a, r] of [[0, 0.3], [2.1, 0.3], [4.2, 0.3]]) {
      const bein = box(g, 0.03, 0.8, 0.03, 0x2a2a2a, Math.sin(a) * r * 0.5, 0.4, Math.cos(a) * r * 0.5, 'kunststoff', 'Stativbein (Kunststoff)');
      bein.rotation.set(Math.cos(a) * 0.38, 0, -Math.sin(a) * 0.38);
    }
    const kopf = new THREE.Group(); kopf.position.set(0, 1.05, 0); kopf.rotation.x = -0.2; g.add(kopf);
    box(kopf, 0.46, 0.36, 0.08, 0xf2c200, 0, 0, 0, 'kunststoff', 'Gehäuse (Kunststoff)');
    const led = box(kopf, 0.4, 0.3, 0.01, 0xf0f0f0, 0, 0, 0.045, 'glas', 'Frontscheibe (Glas)'); leuchten.push([led.material, 0xfff2b0]);
    const bg = box(kopf, 0.03, 0.4, 0.03, 0x4e5359, -0.25, 0, 0.06, 'metall', 'Schutzbügel (Metall)'); bg.userData.teilname = 'buegel';
    const bg2 = box(kopf, 0.03, 0.4, 0.03, 0x4e5359, 0.25, 0, 0.06, 'metall', 'Schutzbügel (Metall)'); bg2.userData.teilname = 'buegel';
    const bg3 = box(kopf, 0.5, 0.03, 0.03, 0x4e5359, 0, 0.2, 0.06, 'metall', 'Schutzbügel (Metall)'); bg3.userData.teilname = 'buegel';
    box(kopf, 0.05, 0.05, 0.05, 0xb02020, 0.18, -0.2, -0.02, 'schalter', 'Netzschalter (Kippschalter)');
    plakette(kopf, textTextur(['BS 50 Pro', '230 V~ 50 W', (x) => { x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(150, 30, 50, 50); x.strokeRect(162, 42, 26, 26); }], { w: 220, h: 90 }), 0.14, 0.057, -0.1, 0, -0.042, Math.PI, 'Typenschild');
    leitung(g, [[0.05, 0.9, -0.1], [0.12, 0.5, -0.2], [0.2, 0.03, -0.3], [0.5, 0.02, -0.5], [0.75, 0.02, -0.4]], 0x1a1a1a, 0.012);
    stecker(g, 'euro', [0.75, 0.03, -0.4], -0.2);
    return leuchten;
  },

  ventilator(g) {
    zyl(g, 0.22, 0.04, 0x2a2a2a, 0, 0.02, 0, 'y', 'kunststoff', 'Standfuß (Kunststoff)', 28);
    zyl(g, 0.025, 0.65, 0x2a2a2a, 0, 0.36, 0, 'y', 'kunststoff', 'Standrohr (Kunststoff)');
    box(g, 0.05, 0.04, 0.03, 0xb02020, 0.12, 0.06, 0.1, 'schalter', 'Drehschalter (Kippschalter)');
    const kopf = new THREE.Group(); kopf.position.set(0, 0.8, 0); g.add(kopf);
    zyl(kopf, 0.09, 0.16, 0x3a3a3a, 0, 0, -0.1, 'z', 'kunststoff', 'Motorgehäuse (Kunststoff)');
    for (let i = 0; i < 3; i++) { const bl = box(kopf, 0.05, 0.2, 0.008, 0x8fb7d8, 0, 0, 0, 'kunststoff', 'Rotorblatt'); bl.rotation.z = i * 2.09; bl.position.set(-Math.sin(i * 2.09) * 0.11, Math.cos(i * 2.09) * 0.11, 0.02); }
    const gi = zyl(kopf, 0.27, 0.05, 0x9aa0a6, 0, 0, 0.02, 'z', 'metall', 'Schutzgitter (Metall)', 24); gi.userData.teilname = 'gitter'; gi.material.wireframe = true;
    zyl(kopf, 0.27, 0.03, 0x9aa0a6, 0, 0, -0.07, 'z', 'metall', 'Schutzgitter (Metall)', 24).userData.teilname = 'gitter';
    plakette(g, textTextur(['SV 40', '230 V~ 55 W', (x) => { x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(150, 30, 50, 50); x.strokeRect(162, 42, 26, 26); }], { w: 220, h: 90 }), 0.12, 0.049, 0, 0.06, -0.222, Math.PI, 'Typenschild');
    leitung(g, [[0.0, 0.04, -0.2], [0.1, 0.02, -0.4], [0.35, 0.02, -0.5], [0.6, 0.02, -0.4]], 0x1a1a1a, 0.012);
    stecker(g, 'euro', [0.6, 0.03, -0.4], -0.25);
    return [];
  },

  beamer(g) {
    const leuchten = [];
    box(g, 0.52, 0.16, 0.4, 0xe9e9e9, 0, 0.12, 0, 'lack', 'Gehäuse (lackiert)');
    box(g, 0.5, 0.03, 0.38, 0xd8d8d8, 0, 0.215, 0, 'lack', 'Deckel (lackiert)');
    for (const sx of [-0.2, 0.2]) for (const sz of [-0.15, 0.15]) zyl(g, 0.025, 0.04, 0x222222, sx, 0.02, sz, 'y', 'kunststoff', 'Standfuß');
    zyl(g, 0.075, 0.06, 0x222222, -0.1, 0.13, 0.22, 'z', 'kunststoff', 'Objektivfassung');
    const lin = zyl(g, 0.06, 0.02, 0x7fa8d8, -0.1, 0.13, 0.25, 'z', 'glas', 'Objektiv (Glas)'); leuchten.push([lin.material, 0xbfd8ff]);
    for (let i = 0; i < 5; i++) box(g, 0.14, 0.01, 0.005, 0x222222, 0.14, 0.09 + i * 0.02, 0.202, 'lack', 'Lüftungsschlitz');
    const led = box(g, 0.02, 0.012, 0.005, 0x203020, 0.2, 0.2, 0.202, 'kunststoff', 'Betriebsanzeige'); leuchten.push([led.material, 0x40ff60]);
    box(g, 0.06, 0.045, 0.02, 0x111111, -0.15, 0.1, -0.205, 'kunststoff', 'Kaltgerätebuchse (drei Kontakte)');
    box(g, 0.045, 0.06, 0.02, 0xb02020, -0.04, 0.1, -0.205, 'schalter', 'Netzschalter (Kippschalter)');
    schraube(g, 0.2, 0.1, -0.21);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.2, 0.15, -0.201, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['VX 5000 L', '230 V~ 350 W', '50 Hz'], { w: 200, h: 90 }), 0.14, 0.063, 0.08, 0.1, -0.201, Math.PI, 'Typenschild');
    leitung(g, [[-0.15, 0.1, -0.22], [-0.2, 0.03, -0.4], [0.15, 0.02, -0.55], [0.45, 0.02, -0.5]]);
    stecker(g, 'schuko', [0.45, 0.07, -0.5], -0.15);
    return leuchten;
  },

  winkelschleifer(g) {
    const leuchten = [];
    zyl(g, 0.045, 0.34, 0x2f6fb5, 0, 0.12, -0.05, 'z', 'kunststoff', 'Motorgehäuse (Kunststoff)');
    box(g, 0.1, 0.1, 0.1, 0x1a1a1a, 0, 0.12, 0.17, 'kunststoff', 'Getriebekopf (Kunststoff)');
    const ha = zyl(g, 0.16, 0.012, 0x9aa0a6, 0, 0.07, 0.2, 'y', 'metall', 'Schutzhaube (Metall)', 24); ha.userData.teilname = 'haube';
    zyl(g, 0.14, 0.006, 0xc8c8c8, 0, 0.06, 0.2, 'y', 'kunststoff', 'Trennscheibe', 24);
    box(g, 0.2, 0.025, 0.025, 0x1a1a1a, 0.1, 0.12, 0.15, 'kunststoff', 'Zusatzgriff');
    box(g, 0.05, 0.03, 0.06, 0xb02020, 0, 0.17, -0.1, 'schalter', 'Schiebeschalter');
    for (const sz of [-0.15, 0.05]) box(g, 0.05, 0.03, 0.04, 0x1a1a1a, 0, 0.015, sz, 'kunststoff', 'Auflage');
    plakette(g, textTextur(['WS 125 E', '230 V~ 1100 W', (x) => { x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(150, 30, 50, 50); x.strokeRect(162, 42, 26, 26); }], { w: 220, h: 90 }), 0.12, 0.049, 0.047, 0.12, -0.05, Math.PI / 2, 'Typenschild');
    // Leitung mit eingeschnittenem Mantel
    leitung(g, [[0, 0.12, -0.23], [-0.05, 0.03, -0.35], [0.1, 0.02, -0.5]], 0x1a1a1a, 0.012);
    leitung(g, [[0.1, 0.02, -0.5], [0.3, 0.02, -0.5], [0.5, 0.02, -0.42]], 0x1a1a1a, 0.012);
    for (const [f, dz] of [[0x7a4a1e, -0.012], [0x2a5bd7, 0.0]]) {
      const a = teil(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 8), mat(f)), 'leitung', 'Anschlussleitung (Mantel eingeschnitten, Adern sichtbar)');
      a.rotation.z = Math.PI / 2; a.position.set(0.2, 0.03, -0.5 + dz); g.add(a);
    }
    stecker(g, 'euro', [0.5, 0.03, -0.42], -0.3);
    return leuchten;
  },

  heizluefter(g) {
    const leuchten = [];
    box(g, 0.4, 0.52, 0.22, 0xe8e2d0, 0, 0.3, 0, 'lack', 'Gehäuse (Stahlblech, lackiert)');
    for (const sx of [-0.15, 0.15]) box(g, 0.05, 0.04, 0.26, 0x333333, sx, 0.02, 0, 'kunststoff', 'Standfuß');
    for (let i = 0; i < 7; i++) box(g, 0.3, 0.015, 0.01, 0x3a3a3a, 0, 0.18 + i * 0.045, 0.116, 'lack', 'Luftaustritt (Gitter)');
    const glut = box(g, 0.28, 0.01, 0.01, 0x552200, 0, 0.5, 0.116, 'kunststoff', 'Heizregister'); leuchten.push([glut.material, 0xff5a10]);
    box(g, 0.2, 0.025, 0.04, 0x555555, 0, 0.58, 0, 'lack', 'Tragegriff (lackiert)');
    zyl(g, 0.025, 0.03, 0x222222, -0.1, 0.56, 0.1, 'z', 'kunststoff', 'Thermostatknopf');
    box(g, 0.05, 0.035, 0.02, 0xb02020, 0.1, 0.56, 0.11, 'schalter', 'Netzschalter (Kippschalter)');
    schraube(g, 0.12, 0.2, -0.115);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.12, 0.25, -0.111, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['HL 2000', '230 V~ 2000 W', '50 Hz'], { w: 200, h: 90 }), 0.14, 0.063, -0.08, 0.35, -0.111, Math.PI, 'Typenschild');
    zyl(g, 0.02, 0.04, 0x222222, -0.1, 0.1, -0.12, 'z', 'kunststoff', 'Kabeleinführung');
    leitung(g, [[-0.1, 0.1, -0.14], [-0.15, 0.03, -0.3], [0.15, 0.02, -0.5], [0.45, 0.02, -0.4]]);
    stecker(g, 'schuko', [0.45, 0.07, -0.4], -0.2);
    return leuchten;
  },

  lichtpult(g) {
    const leuchten = [];
    box(g, 0.9, 0.1, 0.5, 0x1c1c1c, 0, 0.06, 0, 'lack', 'Gehäuse (Stahlblech, lackiert)');
    const top = box(g, 0.9, 0.05, 0.4, 0x2a2a2a, 0, 0.15, 0.03, 'lack', 'Bedienfeld (lackiert)'); top.rotation.x = -0.22;
    for (let i = 0; i < 12; i++) box(g, 0.022, 0.015, 0.06, i % 3 === 0 ? 0xe05050 : 0xdddddd, -0.37 + i * 0.067, 0.17, 0.12, 'kunststoff', 'Fader');
    for (let i = 0; i < 4; i++) zyl(g, 0.025, 0.02, 0x555555, -0.3 + i * 0.1, 0.19, -0.04, 'y', 'kunststoff', 'Encoder');
    const disp = box(g, 0.2, 0.01, 0.1, 0x10243d, 0.28, 0.2, -0.02, 'kunststoff', 'Display'); disp.rotation.x = -0.22; leuchten.push([disp.material, 0x5ab0ff]);
    box(g, 0.06, 0.045, 0.02, 0x111111, -0.3, 0.08, -0.255, 'kunststoff', 'Kaltgerätebuchse (drei Kontakte)');
    box(g, 0.045, 0.06, 0.02, 0xb02020, -0.2, 0.08, -0.255, 'schalter', 'Netzschalter (Kippschalter)');
    for (let i = 0; i < 2; i++) box(g, 0.045, 0.02, 0.02, 0x111111, 0.0 + i * 0.07, 0.08, -0.255, 'kunststoff', 'DMX-Buchse');
    schraube(g, 0.3, 0.08, -0.26);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.3, 0.115, -0.251, Math.PI, 'Erdungszeichen');
    // Typenschild fehlt: nur Kleberreste
    plakette(g, textTextur([(x) => {
      x.fillStyle = '#2a2a2a'; x.fillRect(0, 0, 200, 90);
      x.fillStyle = '#3d3d3d'; x.fillRect(10, 10, 180, 70);
      x.strokeStyle = '#555'; x.lineWidth = 2; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(20 + i * 28, 14); x.lineTo(30 + i * 28, 76); x.stroke(); }
    }], { w: 200, h: 90 }), 0.14, 0.063, 0.2, 0.05, -0.251, Math.PI, 'Typenschild fehlt (nur Kleberreste)');
    leitung(g, [[-0.3, 0.08, -0.27], [-0.35, 0.03, -0.4], [0.05, 0.02, -0.55], [0.35, 0.02, -0.5]]);
    stecker(g, 'schuko', [0.35, 0.07, -0.5], -0.15);
    return leuchten;
  },

  monitor(g) {
    const leuchten = [];
    box(g, 0.6, 0.12, 0.46, 0x1d1d1d, 0, 0.06, 0, 'kunststoff', 'Gehäuse (Holz, schwarz beschichtet)');
    const schraeg = box(g, 0.6, 0.4, 0.04, 0x1d1d1d, 0, 0.26, -0.05, 'kunststoff', 'Gehäuse (Holz, schwarz beschichtet)'); schraeg.rotation.x = 0.55;
    for (const sx of [-0.3, 0.3]) { const s = box(g, 0.04, 0.3, 0.46, 0x1d1d1d, sx, 0.22, 0, 'kunststoff', 'Seitenwand'); s.scale.set(1, 1, 1); }
    const gi = box(g, 0.5, 0.34, 0.015, 0x6d737a, 0, 0.27, 0.085, 'pe', 'Frontgitter (Metall, mit Schutzleiter)'); gi.rotation.x = -0.55 + 0.0;
    gi.position.set(0, 0.25, 0.1);
    for (const sx of [-0.15, 0.15]) box(g, 0.1, 0.1, 0.06, 0x222222, sx, 0.08, 0.2, 'kunststoff', 'Tragegriff-Mulde');
    const led = box(g, 0.02, 0.02, 0.005, 0x203020, 0.22, 0.08, 0.232, 'kunststoff', 'Betriebsanzeige'); leuchten.push([led.material, 0x40ff60]);
    // Rückseite
    box(g, 0.34, 0.26, 0.012, 0x9a9ea3, 0, 0.2, -0.235, 'lack', 'Rückplatte Verstärkermodul (lackiert)');
    box(g, 0.06, 0.045, 0.02, 0x111111, -0.1, 0.12, -0.245, 'kunststoff', 'Kaltgerätebuchse (drei Kontakte)');
    box(g, 0.045, 0.06, 0.02, 0xb02020, 0.08, 0.12, -0.245, 'schalter', 'Netzschalter (Kippschalter)');
    schraube(g, 0.12, 0.26, -0.25);
    plakette(g, erdungszeichen(), 0.04, 0.04, 0.12, 0.3, -0.241, Math.PI, 'Erdungszeichen');
    plakette(g, textTextur(['WM 12A  230 V~', '200 W  50 Hz'], { w: 200, h: 70 }), 0.14, 0.049, -0.06, 0.26, -0.241, Math.PI, 'Typenschild');
    leitung(g, [[-0.1, 0.12, -0.26], [-0.15, 0.03, -0.4], [0.2, 0.02, -0.55], [0.5, 0.02, -0.5]]);
    stecker(g, 'schuko', [0.5, 0.07, -0.5], -0.2);
    return leuchten;
  },
};

// Baut das Modell eines Geräts. Rückgabe: { gruppe, setzeBetrieb(an) }
function baueModell(geraet) {
  const g = new THREE.Group();
  const leuchten = MODELLE[geraet.modell](g, geraet) || [];
  g.traverse(o => { if (o.isMesh && !o.userData.teilname) o.userData.teilname = o.userData.name; });
  function setzeBetrieb(an) {
    for (const [m, farbe] of leuchten) { m.emissive = new THREE.Color(an ? farbe : 0x000000); }
  }
  return { gruppe: g, setzeBetrieb };
}

// Prüfplakette (Klebestation, nur für Geräte, die bestehen). bereich: baustelle | werkstatt | buero
// (Spalte "Prüffrist" in DGUV Vorschrift 3, Tabelle 1 B). geprueft/auffaellig = Fehlerquote im Betriebsbereich;
// bei unter 2 Prozent darf die Frist verlängert werden, sonst gilt der Richtwert. Regeln in js/raum2/klebestation.js.
const PLAKETTEN = {
  mh: { bereich: 'werkstatt', ort: 'Mietlager und Veranstaltungsbetrieb in Hallen', geprueft: 240, auffaellig: 3 },
  ls: { bereich: 'buero', ort: 'Technikbüro des Veranstaltungshauses', geprueft: 120, auffaellig: 1 },
  fl: { bereich: 'baustelle', ort: 'Bühnenaufbau im Freien (Montagestelle)', geprueft: 150, auffaellig: 6 },
  led: { bereich: 'werkstatt', ort: 'Veranstaltungsbetrieb in Hallen und Sporthallen', geprueft: 300, auffaellig: 5 },
  mix: { bereich: 'buero', ort: 'Tonregie und Technikbüro eines Theaters', geprueft: 200, auffaellig: 6 },
  sv: { bereich: 'baustelle', ort: 'Bühnenaufbau auf einem Festivalgelände (Baustelle)', geprueft: 180, auffaellig: 2 },
  wk: { bereich: 'buero', ort: 'Cateringraum und Aufenthaltsraum', geprueft: 90, auffaellig: 1 },
  bm: { bereich: 'werkstatt', ort: 'Werkstatt für Bühnenbau', geprueft: 160, auffaellig: 8 },
  bs: { bereich: 'baustelle', ort: 'Montage und Aufbau im Freien (Baustelle)', geprueft: 100, auffaellig: 1 },
  bea: { bereich: 'buero', ort: 'Konferenzraum im Veranstaltungshaus', geprueft: 300, auffaellig: 4 },
  mon: { bereich: 'werkstatt', ort: 'Live-Clubs und Konzertbühnen', geprueft: 200, auffaellig: 10 },
};
for (const g of GERAETE) if (PLAKETTEN[g.id]) g.plakette = PLAKETTEN[g.id];

window.LF2.r2 = window.LF2.r2 || {};
Object.assign(window.LF2.r2, { GERAETE, baueModell });
})();
