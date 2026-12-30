/**
 * Spanish translations for route texts generated from the English infographic
 * (docs/sources/road-to-dead-god.txt -> src/data/route.json).
 *
 * Proper game names (characters, bosses, items, floors, challenges) stay in English
 * because the game itself uses them; instructions, notes, tips and directional hints
 * (such as UP / DOWN) are translated into Spanish.
 */
import type { RouteStep, SideItem, SidePanel } from '../data/route.ts';
import type { Lang } from './i18n.ts';

const SECTIONS_ES: Record<string, { title: string; description: string }> = {
  'start-here': {
    title: 'EMPIEZA AQUÍ',
    description: "Cuenta cada victoria contra Mom's Heart. Juega los desafíos entre partidas a medida que se desbloqueen.",
  },
  'open-the-routes': {
    title: 'ABRE LAS RUTAS',
    description:
      'Alterna arriba (Cathedral) y abajo (Sheol) para desbloquear ambas fotos. Aprovecha salidas anticipadas y cuenta también esas victorias.',
  },
  'high-value': {
    title: 'DESBLOQUEOS CLAVE',
    description:
      'Si un personaje está bloqueado, sigue avanzando en la lista y vuelve luego. Aprovecha las partidas fuertes para sacar marcas extra.',
  },
  'build-out-the-pools': {
    title: 'MEJORA LOS POOLS',
    description:
      'Haz las Victory Laps tras una buena partida contra The Lamb. Recoge los ítems nuevos aunque luego los cambies por otros.',
  },
  'fill-in-the-marks': {
    title: 'COMPLETA LAS MARCAS',
    description:
      'Termina primero los personajes normales. Agrupa jefes en una misma partida siempre que tengas tiempo y llaves.',
  },
  'the-final-stretch': {
    title: 'LA RECTA FINAL',
    description:
      'Revisa todos los personajes, desafíos y coleccionables. Deja Ultra Hard para la última partida.',
  },
};

const STEP_ROUTES_ES: Record<string, string> = {
  "Mom's Heart → 3 total wins": "Mom's Heart → 3 victorias en total",
  'Any character → 3 devil deals in one run': 'Cualquier personaje → 3 pactos con el diablo en una partida',
  "Mom's Heart → 9 total wins": "Mom's Heart → 9 victorias en total",
  "Mom's Heart → 11 total wins": "Mom's Heart → 11 victorias en total",
  'Isaac → both angel key pieces': 'Isaac → ambas piezas de la llave de los ángeles',
  'Missing Poster → Sacrifice Room': 'Missing Poster → Sacrifice Room',
  'Stop Watch + Broken Watch → one run': 'Stop Watch + Broken Watch → en una misma partida',
  'The Lamb → 3 victory laps': 'The Lamb → 3 Victory Laps',
  "Pandora's Box → Dark Room": "Pandora's Box → Dark Room",
  "Mom's Shovel → Dark Room grave": "Mom's Shovel → tumba de Dark Room",
  'Final check → 635 / 637 secrets': 'Revisión final → 635 / 637 secretos',
};

const STEP_NOTES_ES: Record<string, string> = {
  '1,000 greed coins': '1.000 monedas en la máquina de Greed',
  '11 heart kills': "11 victorias contra Mom's Heart",
  '11 heart wins + 10 tinted rocks': "11 victorias contra Mom's Heart + 10 rocas marcadas (tinted rocks)",
  '3 heart wins': "3 victorias contra Mom's Heart",
  '9 heart wins': "9 victorias contra Mom's Heart",
  '??? and Blue Womb at 10': '??? y Blue Womb se desbloquean a las 10 victorias',
  'Bethany + Blood Bag + It Lives!': 'Bethany + Blood Bag + It Lives!',
  "Bethany + It Lives! + Urn of Souls + Maggy's Faith": "Bethany + It Lives! + Urn of Souls + Maggy's Faith",
  'Cain beats Isaac + 10 tinted rocks': 'Vencer a Isaac con Cain + 10 rocas marcadas (tinted rocks)',
  'Cracked Key in the hall': 'Usa Cracked Key en el pasillo de Home',
  'DOWN 1/5': 'ABAJO (trampilla → Sheol) 1/5',
  'DOWN 2/5': 'ABAJO (trampilla → Sheol) 2/5',
  'DOWN 3/5': 'ABAJO (trampilla → Sheol) 3/5',
  'DOWN 4/5': 'ABAJO (trampilla → Sheol) 4/5',
  'DOWN 5/5': 'ABAJO (trampilla → Sheol) 5/5',
  'It Lives! + Marbles': 'It Lives! + Marbles',
  'Mega Satan + The Negative': 'Mega Satan + The Negative',
  "Mega Satan can wait · PROGRESS: Kid's Drawing 2 of 4 bosses":
    "Mega Satan puede esperar · PROGRESO: Kid's Drawing (2 de 4 jefes)",
  'Negative · beat The Lamb first': 'Lleva The Negative · vence primero a The Lamb',
  'PROGRESS: Wicked Crown 2 of 4 bosses': 'PROGRESO: Wicked Crown (2 de 4 jefes)',
  'Polaroid + both keys': 'The Polaroid + ambas piezas de la llave',
  'Polaroid · go up after Hush': 'Lleva The Polaroid · sube a Cathedral después de Hush',
  'UP 1/5 · Isaac starts with the D6': 'ARRIBA (haz de luz → Cathedral) 1/5 · Isaac empieza con The D6',
  'UP 2/5': 'ARRIBA (haz de luz → Cathedral) 2/5',
  'UP 3/5': 'ARRIBA (haz de luz → Cathedral) 3/5',
  'UP 4/5 · no deaths through It Lives! on hard': 'ARRIBA (haz de luz → Cathedral) 4/5 · sin morir hasta It Lives! en Hard',
  'UP 5/5': 'ARRIBA (haz de luz → Cathedral) 5/5',
  'aim for 879 greed coins': 'apunta a 879 monedas en la máquina de Greed',
  'as soon as you become Guppy': 'en cuanto te transformes en Guppy',
  'beat #19 and Lokii; unlock Judas and It Lives!': 'completa el desafío #19 y vence a Lokii; desbloquea a Judas e It Lives!',
  'beat ??? as Eve + unlock It Lives!': 'vence a ??? con Eve + desbloquea It Lives!',
  'both key pieces in one run + It Lives!': 'ambas piezas de la llave en una partida + It Lives!',
  'both knife pieces': 'ambas piezas del cuchillo (Knife Pieces 1 y 2)',
  'defeat Mother': 'vence a Mother',
  'die on the spikes while holding it': 'muere en los pinchos mientras lo llevas equipado',
  'dig up the grave': 'cava la tumba con la pala',
  'donate after the win': 'dona monedas a la máquina tras ganar',
  'enter the Void': 'entra en The Void',
  'finish everything else first': 'termina todo lo demás antes',
  'keep going to The Lamb this run': 'sigue hasta The Lamb en esta misma partida',
  'needs 500 greed coins': 'requiere 500 monedas en la máquina de Greed',
  'only Ultra Hard and Dead God remain': 'solo deben faltar Ultra Hard y Dead God',
  "open Mom's chest for Red Key": 'abre el cofre de Mom en Home para conseguir Red Key',
  'skip Boss Rush for now': 'omite Boss Rush por ahora',
  'skip if already cleared': 'omite si ya lo completaste',
  'skip if already unlocked': 'omite si ya está desbloqueado',
  'start lap four for Rerun': 'inicia la cuarta vuelta para desbloquear Rerun',
  'third Hush win': 'tercera victoria contra Hush',
  'unlock Jacob & Esau': 'desbloquea a Jacob & Esau',
  'unlock Judas and It Lives!': 'desbloquea a Judas e It Lives!',
  'unlock Lazarus and It Lives!': 'desbloquea a Lazarus e It Lives!',
  'unlock Magdalene': 'desbloquea a Magdalene',
  'unlock Tainted Cain': 'desbloquea a Tainted Cain',
  'unlock Tainted Eden': 'desbloquea a Tainted Eden',
  'unlock Tainted Forgotten': 'desbloquea a Tainted Forgotten',
  'unlock Tainted Jacob': 'desbloquea a Tainted Jacob',
  'unlock The Polaroid': 'desbloquea The Polaroid',
  'unseeded hard run': 'partida en Hard sin semilla (unseeded)',
  'use the box there on a later run': "usa Pandora's Box allí en una partida posterior",
};

const BANNERS_ES: Record<string, string> = {
  'The beam leads to Cathedral. The trapdoor leads to Sheol.':
    'El haz de luz lleva arriba a Cathedral. La trampilla lleva abajo a Sheol.',
  'Take the Polaroid for the Chest or the Negative for the Dark Room.':
    'Toma The Polaroid para ir a The Chest o The Negative para ir a Dark Room.',
  'Three Hush wins open the alternate path to Mother.':
    'Tres victorias contra Hush abren el camino alternativo hacia Mother.',
  'After Mother, the ascent to Home is available.':
    'Tras vencer a Mother, queda disponible el ascenso hacia Home.',
  'Check all 12 red marks on The Lost, including Greedier.':
    'Comprueba las 12 marcas rojas (Hard) en The Lost, incluido Greedier.',
  'Every regular character needs all 12 hard marks.':
    'Todos los personajes normales necesitan las 12 marcas en Hard.',
  'All 34 characters need all 12 hard marks. Pick up Death Certificate too.':
    'Los 34 personajes necesitan las 12 marcas en Hard. Recoge también Death Certificate.',
  '637 / 637 secrets · Repentance': '637 / 637 secretos · Repentance',
};

const VERIFY_ES: Record<string, string> = {
  'all items collected + bestiary complete': 'todos los ítems recogidos + bestiario completo',
};

const PANEL_TITLES_ES: Record<string, string> = {
  'Unlock as you play': 'Desbloquea mientras juegas',
  'Daily challenges': 'Desafíos diarios (Daily Runs)',
  'Shop donation machine': 'Máquina de donaciones de la tienda',
  'Take the available exit': 'Toma la salida disponible (ARRIBA / ABAJO)',
  'Two timers': 'Dos contrarrelojes',
  'Both photos in hand': 'Con ambas fotos desbloqueadas',
  'Find The Lost': 'Desbloquear a The Lost',
  'Reach Mother': 'Cómo llegar a Mother',
  'Home + The Closet': 'Home + el armario (Tainted)',
  'Greed donation machine': 'Máquina de donaciones de Greed',
  'Greedier shortcuts': 'Atajos para Greedier',
  'Grab these early': 'Aprovecha para sacarlos pronto',
  "Kid's Drawing": "Kid's Drawing",
  'Become Guppy': 'Transfórmate en Guppy',
  'No damage': 'Sin recibir daño',
  'Keep counting heart kills': "Sigue sumando victorias a Mom's Heart",
  'Victory laps': 'Victory Laps',
  'The Forgotten': 'Desbloquear a The Forgotten',
  'One-run combinations': 'Combinaciones en una partida',
  'Along the way': 'Por el camino',
  'One-run setups': 'Situaciones en una partida',
  'More floors': 'Más pisos alternativos',
  'Breakable objects': 'Objetos destructibles',
  'Chapters + enemies': 'Capítulos y enemigos',
  'Deals + purchases': 'Pactos y compras',
  'Other counters': 'Otros contadores',
  'Completion rewards': 'Recompensas de completado',
  'Tainted rewards': 'Recompensas de personajes Tainted',
  'Last grinds': 'Últimos pendientes',
  'Finish the marks': 'Termina las marcas',
  'Last challenges': 'Últimos desafíos',
  'Before Ultra Hard': 'Antes de Ultra Hard',
  'Repentance+': 'Repentance+',
};

const PANEL_DESCRIPTIONS_ES: Record<string, string> = {
  'During the heart runs': "Durante las partidas contra Mom's Heart",
  'Donate spare coins from the first run onward': 'Dona las monedas que te sobren desde la primera partida',
  'Start with Azazel, rotate characters, donate after every win and switch to Greedier at 500':
    'Empieza con Azazel, rota personajes, dona tras cada victoria y cambia a Greedier al llegar a 500',
  'Take the opportunity whenever it appears': 'Aprovecha la oportunidad cuando salga',
  'Clear the entire chapter without a hit': 'Completa el capítulo entero sin recibir un solo golpe',
  'Accumulate during regular runs': 'Se acumulan durante partidas normales',
  'Look for these items together': 'Busca juntar estos ítems',
  'Check these off on regular runs': 'Ve tachándolos en partidas normales',
  'Use these opportunities when they appear': 'Aprovecha estas oportunidades cuando aparezcan',
  'Clear the required boss sets': 'Derrota a todos los jefes requeridos de cada piso',
  'Count these across runs': 'Se acumulan entre partidas',
  'Revisit floors for missing bosses': 'Vuelve a estos pisos para los jefes que falten',
  'Keep totals across characters': 'Se acumulan entre personajes',
  'Check the remaining secrets': 'Revisa los secretos restantes',
  'Finish these before the final check': 'Termínalos antes de la revisión final',
  'Achievements added in Repentance+ (the infographic predates them)':
    'Logros añadidos en Repentance+ (la infografía es anterior a ellos)',
};

const SIDE_LABELS_ES: Record<string, string> = {
  'The Marathon / Cracked Crown (you can skip days)': 'The Marathon / Cracked Crown (puedes saltar días)',
  'Cain holds Paperclip': 'Cain empieza con Paperclip',
  'Eve starts with Razor Blade (once unlocked)': 'Eve empieza con Razor Blade (una vez desbloqueado)',
  'Holy Mantle for The Lost': 'Holy Mantle para The Lost',
  'UP · Cathedral': 'ARRIBA · Cathedral',
  'DOWN · Sheol': 'ABAJO · Sheol',
  'COUNT EARLY WINS': 'CUENTA VICTORIAS ANTICIPADAS',
  'BEFORE 20:00': 'ANTES DE 20:00',
  'BEFORE 30:00': 'ANTES DE 30:00',
  'MISSED A TIMER?': '¿SE PASÓ EL TIEMPO?',
  CHEST: 'THE CHEST',
  'DARK ROOM': 'DARK ROOM',
  'MEGA SATAN': 'MEGA SATAN',
  'AFTER THE LAMB': 'DESPUÉS DE THE LAMB',
  'KEEP GOING': 'SIGUE ADELANTE',
  'DOWNPOUR II': 'DOWNPOUR II',
  'MINES II': 'MINES II',
  'MAUSOLEUM II': 'MAUSOLEUM II',
  'DEPTHS II': 'DEPTHS II',
  'FIRST CLIMB': 'PRIMER ASCENSO',
  'LATER CLIMBS': 'ASCENSOS POSTERIORES',
  'AFTER 500 COINS': 'TRAS 500 MONEDAS',
  '879 COINS': '879 MONEDAS',
  '1,000 COINS': '1.000 MONEDAS',
  'AS TAINTED LOST': 'CON TAINTED LOST',
  'STRONG RUN?': '¿PARTIDA FUERTE?',
  'NORMAL MARKS': 'MARCAS NORMALES',
  'FIRST MINUTE': 'PRIMER MINUTO',
  'FOUR BOSSES': 'CUATRO JEFES',
  'SOUL STONES': 'SOUL STONES',
  'REVERSED CARDS': 'CARTAS INVERTIDAS',
  'DEATH CERTIFICATE': 'DEATH CERTIFICATE',
  'GLASS CANNON': 'GLASS CANNON',
  'ULTRA HARD': 'ULTRA HARD',
  'STATS > ITEMS': 'STATS > ITEMS',
  'STATS > BESTIARY': 'STATS > BESTIARY',
  'DAILY RUNS': 'DAILY RUNS',
  'STATS > SECRETS': 'STATS > SECRETS',
};

const SIDE_AMOUNTS_ES: Record<string, string> = {
  '31 attempts': '31 intentos',
  '7 wins': '7 victorias',
  '5 wins in a row': '5 victorias seguidas',
  'Heart 16': 'Corazón 16',
  'Heart 21': 'Corazón 21',
  'Heart 30': 'Corazón 30',
};

const SIDE_DETAILS_ES: Record<string, string> = {
  '7 red heart containers': 'Tener 7 contenedores de corazón rojo',
  'Hold 55 coins': 'Tener 55 monedas a la vez',
  '2 floors without picking up hearts': 'Pasar 2 pisos sin recoger corazones',
  '2 floors without damage': 'Pasar 2 pisos sin recibir daño',
  '3 devil deals in one run': 'Hacer 3 pactos con el diablo en una partida',
  'Have 4 soul hearts': 'Tener 4 corazones de alma (Soul Hearts)',
  'Take the beam and beat Isaac five times for the Polaroid.':
    'Entra en el haz de luz (arriba) y vence a Isaac 5 veces para desbloquear The Polaroid.',
  'Take the trapdoor and beat Satan five times for the Negative.':
    'Baja por la trampilla (abajo) y vence a Satan 5 veces para desbloquear The Negative.',
  'The order on the left assumes you start at zero; take an early exit even if it breaks the pattern; skip any marks you already have.':
    'El orden de la lista asume que empiezas de cero; toma una salida anticipada aunque rompa el patrón y omite las marcas que ya tengas.',
  'Beat Mom and enter Boss Rush.': 'Vence a Mom y entra en Boss Rush.',
  'Beat It Lives! and enter the Blue Womb; take a Hush win whenever the run is strong enough.':
    'Vence a It Lives! y entra en Blue Womb; aprovecha para vencer a Hush siempre que la partida sea fuerte.',
  'Keep the marks you can get, split the rest across later runs.':
    'Saca las marcas que puedas y reparte el resto en partidas posteriores.',
  'Take the Polaroid after Mom, beat Isaac and open the chest, defeat ??? to unlock the Angels.':
    'Toma The Polaroid tras Mom, vence a Isaac, entra en el cofre y derrota a ??? para desbloquear los Ángeles.',
  'Take the Negative after Mom, beat Satan and enter the big chest, beat The Lamb before Mega Satan.':
    'Toma The Negative tras Mom, vence a Satan, entra en el cofre grande y derrota a The Lamb antes de Mega Satan.',
  'Bomb each angel statue and defeat the angel for a key piece; open the gold door after your route boss.':
    'Pon una bomba en cada estatua de ángel y derrota al ángel para obtener una pieza de la llave; abre la puerta dorada tras el jefe de tu ruta.',
  'Isaac unlocks Missing Poster by beating The Lamb; on any later run, take it into a Sacrifice Room and die on the spikes while holding it.':
    'Isaac desbloquea Missing Poster al vencer a The Lamb; en cualquier partida posterior, llévalo a una Sacrifice Room y muere en los pinchos con él equipado.',
  'Skip Lost runs until it drops.': 'Omite las partidas de The Lost hasta que te salga el trinket.',
  'Touch the white fire, cross the mirror, take Knife Piece 1 in the treasure room and return.':
    'Toca el fuego blanco, cruza el espejo, recoge Knife Piece 1 en la sala del tesoro y regresa.',
  'Press three yellow buttons, ride the minecart, grab Knife Piece 2 and escape.':
    'Pulsa los tres botones amarillos, sube a la vagoneta, recoge Knife Piece 2 y escapa.',
  'Beat Mom, use the knife on the red door, beat the Heart and head to Corpse.':
    'Vence a Mom, usa el cuchillo en la puerta roja, vence a Mom\'s Heart y baja a Corpse.',
  'Bomb the marked skull for The Fool; take a photo after Mom, teleport out and use the photo at the Strange Door.':
    'Explota la calavera marcada con una X para obtener The Fool; toma una foto tras Mom, teletranspórtate fuera y úsala en la Strange Door.',
  "Take Dad's Note; open Mom's chest at Home; use Red Key on the red outline in the hall and touch the character inside.":
    "Recoge Dad's Note; abre el cofre de Mom en Home; usa Red Key en el contorno rojo del pasillo y toca al personaje de dentro.",
  'Leave a trinket in a boss or treasure room; pick up the Cracked Key on the way back and use it in the hall.':
    'Deja un trinket en una sala de jefe o del tesoro; recoge la Cracked Key en el ascenso de vuelta y úsala en el pasillo.',
  'Bring forward the Greedier runs for Lilith, Jacob & Esau or Judas if you need coins; Greedier also fills the normal Greed mark.':
    'Adelanta las partidas de Greedier con Lilith, Jacob & Esau o Judas si necesitas monedas; Greedier también cuenta para la marca de Greed normal.',
  'Aim for Holy Mantle before The Lost.': 'Consigue Holy Mantle antes de jugar con The Lost.',
  'Skip Keeper until he opens; beat Isaac for Wooden Nickel, then Hush for his extra coin heart; save Boss Rush for later.':
    'Omite a Keeper hasta desbloquearlo; vence a Isaac para Wooden Nickel y luego a Hush para su tercer corazón de moneda; deja Boss Rush para después.',
  'Use the blood donation machine 30 times': 'Usa la máquina de donación de sangre 30 veces',
  'Take three star items in one run, such as zodiac signs':
    'Recoge 3 ítems de estrellas/planetas en una partida (como signos del zodiaco)',
  'Spend 40+ coins in a single shop': 'Gasta 40 o más monedas en una sola tienda',
  'Hold 99 coins, then spend them all in one run': 'Llega a 99 monedas y gástalas todas en una partida',
  'Destroy 10 tinted rocks': 'Destruye 10 rocas marcadas (tinted rocks)',
  'Let Baby Plum escape': 'Deja escapar a Baby Plum (sin atacarle)',
  "Bomb the Siren's skull after the fight": 'Explota el cráneo de The Siren tras el combate',
  'Break the minecart, then kill Hornfel before he escapes':
    'Rompe la vagoneta y mata a Hornfel antes de que escape',
  'Beat Isaac, ???, Satan and The Lamb; the trinket counts as one Guppy item while held.':
    'Vence a Isaac, ???, Satan y The Lamb; el trinket cuenta como un ítem de Guppy mientras lo llevas.',
  'Beat Mega Satan now if you can; otherwise leave him for later.':
    'Vence a Mega Satan ahora si puedes; si no, déjalo para más adelante.',
  "Play Cat Got Your Tongue as soon as it opens. Guppy's Hairball — become Guppy to open Challenge #8.":
    "Juega Cat Got Your Tongue en cuanto se abra. Guppy's Hairball: transfórmate en Guppy para desbloquear el desafío #8.",
  'Chapter 1': 'Capítulo 1 (Basement / Cellar / Burning Basement)',
  'Chapter 2': 'Capítulo 2 (Caves / Catacombs / Flooded Caves)',
  'Chapter 3': 'Capítulo 3 (Depths / Necropolis / Dank Depths)',
  'Chapter 4': 'Capítulo 4 (Womb / Utero / Scarred Womb)',
  'Chapter 6': 'Capítulo 6 (The Chest / Dark Room)',
  'Take a lap on a strong run; finish one for Gulp!, two for Butter! and start the fourth for Rerun.':
    'Haz una Victory Lap en una partida fuerte; termina una para Gulp!, dos para Butter! e inicia la cuarta para Rerun.',
  'Return to regular runs for other unlocks.': 'Vuelve a partidas normales para el resto de desbloqueos.',
  'Beat the first floor boss in under a minute; bomb the starting room and pick up the Broken Shovel.':
    'Vence al jefe del primer piso en menos de 1 minuto; pon una bomba en la sala inicial y recoge Broken Shovel.',
  'Keep the shovel; finish Boss Rush to get the other half.':
    'Conserva la pala; completa Boss Rush para conseguir la otra mitad.',
  "Use Mom's Shovel on the grave to unlock The Forgotten and Bone Hearts.":
    "Usa Mom's Shovel en la tumba de Dark Room para desbloquear a The Forgotten y Bone Hearts.",
  'Build level 4 Bandage Girl in one run': 'Forma una Bandage Girl de nivel 4 en una partida',
  'Build level 4 Meat Boy in one run': 'Forma un Meat Boy de nivel 4 en una partida',
  'Take two dead items in one run': 'Recoge 2 ítems "dead" (Dead Cat, Dead Bird, etc.) en una partida',
  'Get three Yes Mother? items in one run': 'Consigue 3 ítems de la transformación Yes Mother? en una partida',
  'Take two syringe items in one run': 'Recoge 2 ítems de jeringa en una partida',
  'Become Beelzebub': 'Transfórmate en Beelzebub',
  'Use Blank Card while holding XIX - The Sun': 'Usa Blank Card llevando XIX - The Sun',
  'Pick up 5 familiars in one run': 'Recoge 5 familiares en una partida',
  'Grow to triple your starting size': 'Crece hasta el triple de tu tamaño inicial',
  'Pick up two battery items in one run': 'Recoge 2 ítems de batería en una partida',
  'Take two technology items in one run': 'Recoge 2 ítems de tecnología en una partida',
  'Visit six shops in one run': 'Visita 6 tiendas en una partida',
  'Collect The Battery, 9 Volt and Car Battery': 'Consigue The Battery, 9 Volt y Car Battery',
  'Use Gulp! five times in one run': 'Usa la píldora Gulp! 5 veces en una partida',
  'Beat a Harbinger': 'Vence a un Jinete (Harbinger)',
  'Beat chapter 1': 'Completa el capítulo 1',
  'Beat chapter 2': 'Completa el capítulo 2',
  'Beat Lokii': 'Vence a Lokii',
  'Beat Gish': 'Vence a Gish',
  'Beat Steven': 'Vence a Steven',
  'Beat C.H.A.D.': 'Vence a C.H.A.D.',
  'Use The Bible on Mom or her Heart': "Usa The Bible contra Mom o Mom's Heart",
  'Beat Ultra Pride or beat ??? as Judas': 'Vence a Ultra Pride o vence a ??? con Judas',
  'Beat Krampus': 'Vence a Krampus',
  'Destroy 5 rainbow poops': 'Destruye 5 cacas arcoíris',
  'Pick up Rubber Cement five times': 'Recoge Rubber Cement 5 veces',
  'Sleep in a bed': 'Duerme en una cama',
  'Have 20 blue flies at the same time': 'Ten 20 moscas azules a la vez',
  'Get five item payouts from Battery Bums': 'Consigue 5 recompensas de ítem de Battery Bums',
  'Get ten tears upgrades in one run': 'Consigue 10 mejoras de lágrimas en una partida',
  'Die to your own poison explosion, such as Ipecac': 'Muere por tu propia explosión venenosa (como Ipecac)',
  '3 charmed enemies, 1 room': 'Ten 3 enemigos encantados a la vez en la misma sala',
  'Use The Magician with homing tears': 'Usa The Magician teniendo lágrimas teledirigidas',
  'Defeat every required Basement boss': 'Vence a todos los jefes requeridos de Basement',
  'Defeat every required Caves boss': 'Vence a todos los jefes requeridos de Caves',
  'Defeat every required Depths boss': 'Vence a todos los jefes requeridos de Depths',
  'Beat all bosses in Downpour': 'Vence a todos los jefes de Downpour',
  'Beat all bosses in Mines': 'Vence a todos los jefes de Mines',
  'Beat all bosses in Mausoleum': 'Vence a todos los jefes de Mausoleum',
  'Destroy 100 tinted rocks': 'Destruye 100 rocas marcadas (tinted rocks)',
  'Destroy 100 rocks': 'Destruye 100 rocas',
  'Destroy 500 rocks': 'Destruye 500 rocas',
  'Destroy 100 poops': 'Destruye 100 cacas',
  'Blow up 20 shopkeepers': 'Explota 20 tenderos (Shopkeepers)',
  'Blow up 30 slot machines': 'Explota 30 máquinas tragaperras',
  'Blow up doors and secret room walls 50 times': 'Explota puertas y muros de salas secretas 50 veces',
  'Beat Basement 40 times': 'Completa Basement 40 veces',
  'Beat chapter 2 30 times': 'Completa el capítulo 2 un total de 30 veces',
  'Beat chapter 3 20 times': 'Completa el capítulo 3 un total de 20 veces',
  'Beat all 7 deadly sins': 'Vence a los 7 pecados capitales',
  'Beat 20 portals': 'Destruye 20 portales',
  'Beat Little Horn 20 times': 'Vence a Little Horn 20 veces',
  'Beat all 5 harbingers': 'Vence a los 5 Jinetes (Harbingers)',
  'Beat an angel 10 times': 'Vence a un ángel 10 veces',
  'Beat Baby Plum 10 times': 'Vence a Baby Plum 10 veces',
  'Kill 10 Battery Bums': 'Mata a 10 Battery Bums',
  'Take 10 Angel Room items': 'Recoge 10 ítems de salas de Ángel',
  'Take 20 items from Devil Rooms': 'Recoge 20 ítems de salas del Diablo',
  'Take 25 deals with the devil': 'Haz 25 pactos con el diablo',
  'Take 25 Angel Room items': 'Recoge 25 ítems de salas de Ángel',
  'Take 50 devil deals': 'Haz 50 pactos con el diablo',
  'Make 50 purchases across shops, devil rooms or black markets':
    'Haz 50 compras entre tiendas, salas del Diablo o mercados negros',
  'Visit ten arcades': 'Visita 10 salas recreativas (Arcades)',
  'Use XIII - Death 4 times': 'Usa XIII - Death 4 veces',
  'Play Shell Game or Hell Game 100 times': 'Juega 100 veces al Shell Game o Hell Game',
  "Recharge using Lil' Batteries 20 times": "Recarga con Lil' Batteries 20 veces",
  'Use cards and runes 20 times': 'Usa cartas y runas 20 veces',
  'Open 20 locked chests': 'Abre 20 cofres cerrados con llave',
  'Acquire Blood Clot 10 times': 'Consigue Blood Clot 10 veces',
  'Sleep in 10 beds': 'Duerme en 10 camas',
  'Beat Mega Satan with all 17 regular characters.':
    'Vence a Mega Satan con los 17 personajes normales.',
  'Finish every hard mark with each regular character; Greedier fills the Greed mark.':
    'Completa todas las marcas en Hard con cada personaje normal; Greedier también cuenta para la marca de Greed.',
  'Beat Isaac and ??? on the upper route, then Satan and The Lamb on the lower route; either pair can come first.':
    'Vence a Isaac y ??? en la ruta superior (arriba), y a Satan y The Lamb en la ruta inferior (abajo); el orden da igual.',
  'Finish Boss Rush and Hush with the same tainted character; separate runs count.':
    'Completa Boss Rush y Hush con el mismo personaje Tainted; cuentan en partidas separadas.',
  'A question mark after a tarot card means its reversed version; win Greedier to unlock it.':
    'Un signo de interrogación tras una carta del tarot indica su versión invertida; gana Greedier para desbloquearla.',
  'Die 100 times across runs': 'Muere 100 veces entre partidas',
  'Get a 3-win streak': 'Consigue una racha de 3 victorias seguidas',
  'Win five in a row with different characters': 'Gana 5 partidas seguidas con personajes distintos',
  'Complete the bestiary': 'Completa el bestiario',
  'Lamb under 20:00': 'Vence a The Lamb en menos de 20:00',
  'Beat The Lamb without taking hearts, coins or bombs':
    'Vence a The Lamb sin recoger corazones, monedas ni bombas',
  'Reset seven times in a row (Switch/PS4: lose ten in a row)':
    'Reinicia 7 veces seguidas (en Switch/PS4: pierde 10 seguidas)',
  'Finish a full chapter after Basement on half a heart':
    'Completa un capítulo entero después de Basement con medio corazón',
  '50 items in one run': 'Recoge 50 ítems en una sola partida',
  'Beat Isaac and ??? for Wicked Crown after the lower route; beat Mega Satan for Hell Game.':
    'Vence a Isaac y ??? para Wicked Crown tras la ruta inferior; vence a Mega Satan para Hell Game.',
  'Skip Mega Satan if you cleared him earlier.': 'Omite a Mega Satan si ya lo venciste antes.',
  'Check all 34 characters for 12 red marks each; collect Death Certificate once it unlocks.':
    'Comprueba que los 34 personajes tengan sus 12 marcas rojas; recoge Death Certificate en cuanto se desbloquee.',
  'You need The Family Man, a Lokii kill, Judas and It Lives!.':
    'Necesitas completar The Family Man, matar a Lokii, y desbloquear a Judas e It Lives!.',
  'The Negative and a Mega Satan win open it much earlier; leave it untouched until the final check.':
    'The Negative y una victoria contra Mega Satan lo abren mucho antes; déjalo sin tocar hasta la revisión final.',
  'Fill every square; unlocking an item alone does not count as collecting it.':
    'Rellena todas las casillas; desbloquear un ítem no cuenta como haberlo recogido.',
  'Finish any missing entries.': 'Completa las entradas que falten.',
  'Check Dedication, Broken Modem and The Marathon.':
    'Comprueba Dedication, Broken Modem y The Marathon.',
  'Check Platinum God, The Real Platinum God, 1001% and 1000000%; only Ultra Hard and Dead God should be missing.':
    'Comprueba Platinum God, The Real Platinum God, 1001% y 1000000%; solo deberían faltar Ultra Hard y Dead God.',
  'Defeat Mom': 'Vence a Mom',
  'Play an online game': 'Juega una partida online',
  'Win an online run': 'Gana una partida online',
  'Win an online daily run': 'Gana un desafío diario online',
};

export function translateSection(id: string, title: string, description: string, lang: Lang) {
  if (lang !== 'es') return { title, description };
  return SECTIONS_ES[id] ?? { title, description };
}

export function translateStep(step: RouteStep, lang: Lang) {
  if (lang !== 'es') {
    return { route: step.route, note: step.note, banner: step.banner, verify: step.verify };
  }
  return {
    route: STEP_ROUTES_ES[step.route] ?? step.route,
    note: step.note ? (STEP_NOTES_ES[step.note] ?? step.note) : '',
    banner: step.banner ? { title: step.banner.title, text: BANNERS_ES[step.banner.text] ?? step.banner.text } : null,
    verify: step.verify ? (VERIFY_ES[step.verify] ?? step.verify) : null,
  };
}

export function translateSidePanel(panel: SidePanel, lang: Lang) {
  if (lang !== 'es') return { title: panel.title, description: panel.description };
  return {
    title: PANEL_TITLES_ES[panel.title] ?? panel.title,
    description: panel.description ? (PANEL_DESCRIPTIONS_ES[panel.description] ?? panel.description) : undefined,
  };
}

export function translateSideItem(item: SideItem, lang: Lang) {
  if (lang !== 'es') return { label: item.label, detail: item.detail, amount: item.amount };
  return {
    label: item.label ? (SIDE_LABELS_ES[item.label] ?? item.label) : null,
    detail: item.detail ? (SIDE_DETAILS_ES[item.detail] ?? item.detail) : '',
    amount: item.amount ? (SIDE_AMOUNTS_ES[item.amount] ?? item.amount) : null,
  };
}
