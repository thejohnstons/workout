/* =====================================================================
   Move well: hyrox.js
   Two HYROX programs written for Thea (Dec 2026), for training at home:
   - HYROX Race Prep: 12 weeks, 3 sessions a week + her usual key run.
     Start it about 12 weeks before race day.
   - HYROX Hybrid: 8 weeks of strength first, HYROX-style conditioning,
     calisthenics skills and an optional station and mobility day.
   The race: 8 × 1 km runs, each followed by a station: SkiErg 1000 m,
   sled push 50 m, sled pull 50 m, burpee broad jumps 80 m, row 1000 m,
   farmers carry 200 m, sandbag lunges 100 m, wall balls 100.
   There's no SkiErg, sled, rower or wall ball at home, so every station has
   a home swap (dumbbells, the 8 kg kettlebell, bands, the skipping rope).
   No week repeats inside a 4-week block: runs, stations and lifts all rotate.
   ===================================================================== */

export const HYROX_EX = {
  hx_run:{n:'Run',v:'Time to run.',q:'hyrox compromised running tips',dist:1},
  hx_dbskier:{n:'Dumbbell ski swings (SkiErg swap)',v:'Ski swings.',q:'dumbbell skier swing exercise',w:1},
  hx_skiband:{n:'Band ski pulls (SkiErg swap)',v:'Band ski pulls.',q:'resistance band ski erg alternative straight arm pulldown hinge'},
  hx_walldrive:{n:'Wall drives (sled push swap)',v:'Wall drives.',q:'wall drive sprint drill sled push alternative',low:'hx_wallsit'},
  hx_wallsit:{n:'Wall sit',v:'Wall sit.',q:'wall sit proper form'},
  hx_bearcrawl:{n:'Bear crawl',v:'Bear crawl.',q:'bear crawl forward and backward form'},
  hx_backdrag:{n:'Backward walk with dumbbells (sled pull swap)',v:'Backward walk.',q:'backward walking sled drag alternative',w:1},
  hx_bbj:{n:'Burpee broad jumps',v:'Burpee broad jumps.',q:'hyrox burpee broad jump technique',low:'modburpee'},
  hx_highpull:{n:'Dumbbell high pulls (row swap)',v:'High pulls.',q:'dumbbell high pull form',w:1},
  hx_farmer:{n:'Farmers carry',v:'Farmers carry.',q:'farmers carry form dumbbells',w:1,dist:1},
  hx_frlunge:{n:'Front-rack walking lunges (sandbag swap)',v:'Walking lunges.',q:'dumbbell front rack walking lunge',w:1,alt:1},
  hx_gobletlunge:{n:'Goblet walking lunges',v:'Walking lunges.',q:'goblet walking lunge dumbbell',w:1,alt:1},
  hx_kbthruster:{n:'Kettlebell goblet thrusters (wall-ball swap)',v:'Thrusters.',q:'kettlebell goblet thruster',w:1}
};

export const HYROX_GEAR = {
  hx_run:'Running shoes · out the door and back', hx_dbskier:'Two light–medium dumbbells', hx_skiband:'Long band looped high (pergola, tree branch or a door anchor)',
  hx_walldrive:'A wall', hx_wallsit:'A wall', hx_bearcrawl:'Bodyweight · a clear stretch of floor or grass', hx_backdrag:'Two dumbbells · a clear path (hallway or backyard)',
  hx_bbj:'Bodyweight · lawn or a clear path', hx_highpull:'Two dumbbells', hx_farmer:'Your heaviest pair of dumbbells you can hold tall', hx_frlunge:'Two dumbbells on your shoulders',
  hx_gobletlunge:'One dumbbell or the 8 kg kettlebell', hx_kbthruster:'8 kg kettlebell'
};

// Muscles for the body map
export const HYROX_WORKS = {
  hx_run:[['quads','calves'],['glutes','hamstrings']], hx_dbskier:[['glutes','hamstrings'],['lats','shoulders']], hx_skiband:[['lats','triceps'],['abs','glutes']],
  hx_walldrive:[['quads','glutes'],['calves','abs']], hx_wallsit:[['quads'],['glutes']], hx_bearcrawl:[['shoulders','abs'],['quads']],
  hx_backdrag:[['quads','forearms'],['calves','traps']], hx_bbj:[['quads','glutes'],['chest','shoulders','calves']], hx_highpull:[['traps','shoulders'],['glutes','hamstrings']],
  hx_farmer:[['forearms','traps'],['abs','glutes']], hx_frlunge:[['quads','glutes'],['abs','shoulders']], hx_gobletlunge:[['quads','glutes'],['abs']],
  hx_kbthruster:[['quads','shoulders'],['glutes','triceps']]
};

/* Warm-ups and cool-downs for HYROX days rotate from these (see WARM_POOL / COOL_POOL) */
export const HYROX_WARM = ['legswingF','legswingS','hipgate','askips','buttkicks','lungetwist','m_wgs','skip','ev_inchworm','pogo','m_hipcars','bearplank','m_kneewall','highknees'];
export const HYROX_COOL = ['couch','calfs','lowlunge','pigeon','quad','ham','lizard','chestst','thread','puppy','ankle','fig4','hip9090'];

/* ---------- building blocks ---------- */
const E = (id, sets, reps, rest = 60, label, note) => ({id, sets, reps, rest, ...(label ? {label} : {}), ...(note ? {note} : {})});
const SS = (...items) => ({ss:items});
const run = (sets, reps, rest, label, note) => E('hx_run', sets, reps, rest, label, note);
const day = (title, gear, ex, extra = {}) => ({title, coolType:'hyrox', gear, ex, ...extra});
// One run + one station, done once (for the race-style sessions)
const leg = (dist, id, reps, label, rest = 60, note) => SS(run(1, dist, 0, `Run ${dist}`), E(id, 1, reps, rest, label, note));

const G_HOME = 'Dumbbells, kettlebell, band and running shoes';

/* =====================================================================
   HYROX RACE PREP: 12 weeks, 3 sessions + her usual Saturday key run
   Weeks 1–4 Base · 5–8 Build · 9–12 Race-specific (week 11 full simulation)
   ===================================================================== */
const RP = {
  1:{phase:'Base · learn the stations', days:{
    A:day('Strength & Carries', 'Dumbbells, bench and a band', [
      E('goblet',4,'8',90), E('rdl',4,'8',90), SS(E('row1',3,'10 each'), E('pushup',3,'8',60)),
      E('hx_farmer',4,'40 m',60,null,'Walk tall, short quick steps. Turn and come back if you run out of room.'), SS(E('pallof',3,'10 each'), E('tibraise',3,'15',45)) ]),
    B:day('Run + Burpee Broad Jumps', 'Running shoes · lawn or a clear path', [
      SS(run(4,'400 m',0,'Run 400 m · steady, comfortably hard'), E('hx_bbj',4,'6',90,null,'Step back and up if you need to. Land soft.')),
      SS(E('hx_wallsit',3,'40 s'), E('deadbug',3,'10 each',45)) ]),
    C:day('Station Circuit', G_HOME, [
      SS(E('hx_dbskier',3,'45 s'), E('hx_frlunge',3,'16'), E('ev_thruster',3,'12',0,'Wall-ball swap: dumbbell thrusters'), E('skip',3,'60 s',90)),
      SS(E('suitcase',2,'30 s each'), E('sideplank',2,'25 s each',45)) ])
  }},
  2:{phase:'Base · pull and push', days:{
    A:day('Single Leg & Pull', 'Dumbbells, bench and a band', [
      E('bulgarian',3,'8 each',90), E('row',4,'8',90), E('ev_pushpress',3,'8',75),
      SS(E('hx_backdrag',4,'40 s'), E('bandrow',4,'15',60)), E('copenhagen',3,'15 s each',45) ]),
    B:day('Run + Lunges', 'Running shoes and a dumbbell', [
      SS(run(3,'600 m',0,'Run 600 m · steady'), E('hx_gobletlunge',3,'16',90)),
      SS(E('hx_bearcrawl',3,'30 s'), E('hollow',3,'20 s',45)) ]),
    C:day('Engine Rounds', G_HOME, [
      SS(E('hx_highpull',4,'12'), E('hx_bbj',4,'5'), E('hx_kbthruster',4,'12'), E('hx_walldrive',4,'30 s',90)),
      SS(E('slcalf',2,'12 each'), E('m_backwalk',2,'40 s',30)) ])
  }},
  3:{phase:'Base · run ladder', days:{
    A:day('Deadlift & Step-ups', 'Dumbbells, bench and the kettlebell', [
      E('sumodl',4,'8',90), E('stepup',3,'8 each',75), SS(E('renegade',3,'8 each'), E('zpress',3,'10',60)),
      E('hx_farmer',5,'30 m',60,null,'Go heavier than week 1.'), SS(E('airplane',2,'5 each'), E('tibraise',2,'15',45)) ]),
    B:day('Run Ladder', 'Running shoes, dumbbells and a skipping rope', [
      SS(run(1,'200 m',0), E('skip',1,'60 s',60)),
      SS(run(1,'400 m',0), E('hx_dbskier',1,'45 s',75)),
      SS(run(1,'600 m',0), E('ev_thruster',1,'12',90,'Wall-ball swap: dumbbell thrusters')),
      SS(run(1,'400 m',0), E('hx_bbj',1,'6',75)),
      SS(run(1,'200 m',0,'Run 200 m · strong finish'), E('hx_wallsit',1,'45 s',60)) ]),
    C:day('Stations in Pairs', G_HOME, [
      SS(E('hx_skiband',3,'45 s'), E('hx_backdrag',3,'40 s',60)),
      SS(E('hx_frlunge',3,'20'), E('hx_farmer',3,'40 m',75)),
      SS(E('ev_thruster',3,'15',0,'Wall-ball swap: dumbbell thrusters'), E('hollow',3,'25 s',60)) ])
  }},
  4:{phase:'Lighter', days:{
    A:day('Strength, Lighter', 'Kettlebell, dumbbells and a bench', [
      E('kbgoblet',3,'10',75), E('sldl',3,'8 each',75), SS(E('kbrow',3,'10 each'), E('pushup',3,'8',60)),
      E('suitcase',3,'30 s each',45), E('getup',2,'2 each',60) ]),
    B:day('Easy Run + Technique', 'Running shoes', [
      SS(run(3,'400 m',0,'Run 400 m · easy, chatty pace'), E('hx_bbj',3,'4',90,null,'Slow and tidy: practise the landing and the jump.')),
      E('m_9090',2,'8',30) ]),
    C:day('Stations in Race Order', G_HOME, [
      SS(E('hx_dbskier',2,'40 s',0,'1 · SkiErg swap: ski swings'), E('hx_walldrive',2,'20 s',0,'2 · Sled push swap: wall drives'), E('hx_backdrag',2,'30 s',0,'3 · Sled pull swap: backward walk'),
         E('modburpee',2,'6',0,'4 · Burpees (easy version)'), E('hx_highpull',2,'10',0,'5 · Row swap: high pulls'), E('hx_farmer',2,'30 m',0,'6 · Farmers carry'),
         E('wlunge',2,'16',0,'7 · Lunges'), E('hx_kbthruster',2,'10',120,'8 · Wall-ball swap: thrusters')) ], {note:'Unhurried: learn the order you’ll meet the stations on race day.'})
  }},
  5:{phase:'Build · heavier', days:{
    A:day('Heavy Lower & Carries', 'Dumbbells and a bench', [
      E('goblet',5,'5',120), E('rdl',4,'6',120), SS(E('row',4,'8'), E('chest',4,'8',75)),
      E('hx_farmer',4,'50 m',60), SS(E('copenhagen',3,'20 s each'), E('pallof',3,'10 each',45)) ]),
    B:day('800s + Thrusters', 'Running shoes and dumbbells', [
      SS(run(4,'800 m',0,'Run 800 m · goal race pace'), E('ev_thruster',4,'15',90,'Wall-ball swap: dumbbell thrusters')) ]),
    C:day('Sled Day (Push & Pull)', G_HOME, [
      SS(E('hx_walldrive',5,'30 s'), E('hx_gobletlunge',5,'10',60)),
      SS(E('hx_backdrag',4,'45 s'), E('bandrow',4,'20',60)),
      SS(E('hx_bearcrawl',3,'30 s'), E('deadbug',3,'10 each',45)) ])
  }},
  6:{phase:'Build · 1 km repeats', days:{
    A:day('Deadlift & Split Squats', 'Dumbbells and a bench', [
      E('sumodl',4,'6',120), E('split',4,'8 each',90), SS(E('renegade',4,'8 each'), E('ev_pushpress',4,'6',75)),
      E('suitcase',3,'40 s each',45), E('slcalf',3,'12 each',45) ]),
    B:day('1 km Repeats', 'Running shoes · lawn or a clear path', [
      SS(run(3,'1 km',0,'Run 1 km · race pace'), E('hx_bbj',3,'10',120)),
      SS(E('hollow',2,'30 s'), E('sideplank',2,'30 s each',45)) ]),
    C:day('Long Engine', G_HOME, [
      SS(E('hx_dbskier',5,'60 s'), E('hx_frlunge',5,'16'), E('hx_highpull',5,'12'), E('skip',5,'60 s',90)) ])
  }},
  7:{phase:'Build · run on tired legs', days:{
    A:day('Step-ups & Press', 'Dumbbells, kettlebell and a bench', [
      E('stepup',4,'8 each',90), E('sldl',3,'8 each',75), SS(E('row1',4,'10 each'), E('kbpress',4,'8 each',60)),
      E('hx_farmer',6,'40 m',60,null,'Heaviest pair you can hold tall.'), SS(E('tibraise',3,'20'), E('airplane',2,'5 each',45)) ]),
    B:day('Lunges, Then Run', 'Running shoes and a dumbbell', [
      SS(E('hx_gobletlunge',4,'20'), run(4,'600 m',90,'Run 600 m · straight after the lunges')),
      SS(E('hx_wallsit',2,'60 s'), E('plank',2,'45 s',45)) ], {note:'Stations first, then run: this is how race running feels.'}),
    C:day('Ski, Squat, Jump, Drag', G_HOME, [
      SS(E('hx_skiband',4,'60 s'), E('hx_kbthruster',4,'15'), E('hx_bbj',4,'6'), E('hx_backdrag',4,'45 s',90)) ])
  }},
  8:{phase:'Lighter · half race, first half', days:{
    A:day('Strength, Lighter', 'Kettlebell, dumbbells and a band', [
      E('kbgoblet',3,'12',60), E('rdl',3,'10',75), SS(E('bandrow',3,'15'), E('pushup',3,'10',60)),
      E('windmill',2,'5 each',45), E('getup',2,'2 each',60) ]),
    B:day('Easy Run + Skips', 'Running shoes and a skipping rope', [
      SS(run(4,'400 m',0,'Run 400 m · smooth and relaxed'), E('skip',4,'45 s',75)) ]),
    C:day('Half Race: Stations 1–4', G_HOME, [
      leg('500 m','hx_dbskier','75 s','1 · SkiErg swap: ski swings'),
      leg('500 m','hx_walldrive','45 s','2 · Sled push swap: wall drives'),
      leg('500 m','hx_backdrag','45 s','3 · Sled pull swap: backward walk'),
      leg('500 m','hx_bbj','10','4 · Burpee broad jumps',90) ], {note:'Half distances, steady effort. Notice how your legs feel on each run.'})
  }},
  9:{phase:'Race-specific · race pace', days:{
    A:day('Heavy Lower & Carries', 'Dumbbells and a bench', [
      E('goblet',4,'6',120), E('rdl',4,'6',120), SS(E('row',4,'8'), E('ev_pushpress',4,'6',75)),
      E('hx_farmer',4,'60 m',60), SS(E('copenhagen',2,'25 s each'), E('tibraise',2,'20',45)) ]),
    B:day('1 km + Thrusters', 'Running shoes and dumbbells', [
      SS(run(4,'1 km',0,'Run 1 km · race pace'), E('ev_thruster',4,'20',120,'Wall-ball swap: dumbbell thrusters')) ]),
    C:day('Half Race: Stations 5–8', G_HOME, [
      leg('500 m','hx_highpull','20','5 · Row swap: high pulls'),
      leg('500 m','hx_farmer','60 m','6 · Farmers carry'),
      leg('500 m','hx_frlunge','24','7 · Sandbag swap: front-rack lunges'),
      leg('500 m','ev_thruster','25','8 · Wall-ball swap: thrusters',90) ], {note:'Hold the same pace on every run, even the last one.'})
  }},
  10:{phase:'Race-specific · sandwich', days:{
    A:day('Single Leg & Pull', 'Dumbbells and a bench', [
      E('bulgarian',4,'6 each',90), E('sumodl',4,'6',120), SS(E('renegade',3,'8 each'), E('chest',3,'8',75)),
      E('suitcase',3,'45 s each',45), E('slcalf',3,'15 each',45) ]),
    B:day('Station Sandwich', 'Running shoes and a wall', [
      SS(E('hx_bbj',3,'10'), run(3,'1 km',0,'Run 1 km · race pace'), E('hx_wallsit',3,'45 s',120)) ]),
    C:day('Long Engine II', G_HOME, [
      SS(E('hx_skiband',5,'60 s'), E('hx_frlunge',5,'20'), E('hx_kbthruster',5,'15'), E('hx_bearcrawl',5,'30 s',90)) ])
  }},
  11:{phase:'Full simulation', days:{
    A:day('Strength, Sharp & Light', 'Kettlebell, dumbbells and a bench', [
      E('kbgoblet',3,'8',75), E('sldl',3,'6 each',75), SS(E('row1',3,'8 each'), E('pushup',3,'8',60)), E('hollow',2,'30 s',45) ]),
    B:day('Shake-out Run', 'Running shoes and a skipping rope', [
      SS(run(3,'400 m',0,'Run 400 m · relaxed'), E('skip',3,'45 s',60)) ]),
    C:day('Full HYROX Simulation', G_HOME, [
      leg('1 km','hx_dbskier','180 s','1 · SkiErg swap: ski swings',60),
      leg('1 km','hx_walldrive','90 s','2 · Sled push swap: wall drives',60),
      leg('1 km','hx_backdrag','90 s','3 · Sled pull swap: backward walk',60),
      leg('1 km','hx_bbj','30','4 · Burpee broad jumps',60),
      leg('1 km','skip','180 s','5 · Row swap: skipping',60),
      leg('1 km','hx_farmer','200 m','6 · Farmers carry',60),
      leg('1 km','hx_frlunge','60','7 · Sandbag swap: front-rack lunges',60),
      leg('1 km','ev_thruster','50','8 · Wall-ball swap: thrusters',60,'At the race this is 100 wall balls with a 4 kg ball. 50 dumbbell thrusters is the home version.') ],
      {note:'8 km of running plus stations. If that’s still a big jump from your key run, make every run 500 m. Write down your total time! Make tomorrow’s key run an easy 20–30 minute jog.'})
  }},
  12:{phase:'Taper · race', days:{
    A:day('Prime the Legs', 'Dumbbells and a bench', [
      E('goblet',2,'6',90,null,'Lighter than usual: crisp and fast.'), SS(E('hx_bbj',2,'5'), E('hx_dbskier',2,'30 s',75)), E('m_wgs',2,'4 each',30) ]),
    B:day('Strides', 'Running shoes', [
      SS(run(4,'200 m',0,'Run 200 m · quick, relaxed strides'), E('skip',4,'30 s',60,'Easy skipping')) ]),
    C:day('Race Day (or a Mini Test)', G_HOME, [
      leg('1 km','hx_dbskier','90 s','1 · SkiErg swap: ski swings'),
      leg('1 km','hx_bbj','15','4 · Burpee broad jumps'),
      leg('1 km','hx_farmer','100 m','6 · Farmers carry'),
      leg('1 km','ev_thruster','30','8 · Wall-ball swap: thrusters',90) ], {note:'Race this week? Skip this and go race! 🏁 Otherwise, a short test to see how far you’ve come.'})
  }}
};

/* =====================================================================
   HYROX HYBRID: 8 weeks (4 different weeks, then round 2 steps up)
   Strength first, a HYROX-style finish, calisthenics skills at your level,
   and an optional 4th day for stations and mobility. Her runs carry on as usual.
   ===================================================================== */
const HY = {
  1:{phase:'Strength base', days:{
    A:day('Lower Strength + Lunge Finisher', 'Dumbbells, bench and a skipping rope', [
      E('goblet',4,'6-8',120), E('rdl',4,'8',90), E('bulgarian',3,'8 each',90),
      SS(E('hx_frlunge',3,'16'), E('skip',3,'60 s',60)), E('tibraise',2,'20',30) ]),
    B:day('Upper Strength + Skills', 'Dumbbells, bench, band and a wall', [
      E('cali:push',3,'auto',90), E('row',4,'8',90), E('ev_pushpress',3,'8',75),
      SS(E('cali:hspu',3,'auto'), E('pullapart',3,'15',60)), E('hx_farmer',3,'40 m',60) ]),
    C:day('Full Body Engine', G_HOME, [
      E('sumodl',3,'8',120),
      SS(run(3,'400 m',0,'Run 400 m · strong'), E('hx_bbj',3,'6'), E('ev_thruster',3,'12',90,'Wall-ball swap: dumbbell thrusters')),
      SS(E('copenhagen',2,'20 s each'), E('hollow',2,'25 s',45)) ]),
    D:day('Stations & Mobility', 'Dumbbells and a clear path', [
      SS(E('hx_dbskier',3,'45 s'), E('hx_backdrag',3,'40 s'), E('hx_bearcrawl',3,'30 s',60)),
      E('m_9090',2,'8',30), E('m_kneewall',2,'10 each',20) ], {optional:true})
  }},
  2:{phase:'Build', days:{
    A:day('Glutes, Legs + Sled Finisher', 'Dumbbells, bench and a wall', [
      E('thrust',4,'8',90), E('stepup',3,'8 each',90), E('cali:legs',3,'auto',90),
      SS(E('hx_walldrive',4,'30 s'), E('hx_gobletlunge',4,'12',75)), E('slcalf',2,'12 each',45) ]),
    B:day('Pull, Press + L-sit', 'Dumbbells, band and a bench', [
      E('cali:pull',3,'auto',90), E('renegade',3,'8 each',75), E('zpress',3,'8',75),
      SS(E('cali:lsit',3,'auto'), E('pallof',3,'10 each',45)), E('suitcase',3,'40 s each',45) ]),
    C:day('Swing, Ski & Run', G_HOME, [
      E('kbswing',4,'15',60),
      SS(E('hx_dbskier',4,'45 s'), run(4,'300 m',0,'Run 300 m · quick'), E('hx_kbthruster',4,'12',90)),
      SS(E('sideplank',2,'30 s each'), E('deadbug',2,'10 each',45)) ]),
    D:day('Carries & Mobility', 'Dumbbells and a band', [
      SS(E('hx_highpull',3,'12'), E('hx_farmer',3,'40 m'), E('hx_frlunge',3,'12',60)),
      E('m_wgs',2,'4 each',30), E('m_spanish',2,'30 s',30) ], {optional:true})
  }},
  3:{phase:'Heavy', days:{
    A:day('Heavy Squat + Jump Finisher', 'Dumbbells and a wall', [
      E('goblet',4,'5',120,null,'Heavier than week 1.'), E('sldl',3,'8 each',75), E('cossack',3,'6 each',60),
      SS(E('hx_bbj',4,'5'), E('hx_wallsit',4,'40 s',75)) ]),
    B:day('Push, Row + Handstand', 'Dumbbells, kettlebell, band and a wall', [
      E('cali:push',4,'auto',90), E('row1',4,'8 each',75), E('kbpress',3,'8 each',60),
      SS(E('cali:handstand',3,'auto'), E('bandrow',3,'15',60)), E('hx_farmer',4,'50 m',60) ]),
    C:day('Lunges Into Runs', G_HOME, [
      E('rdl',3,'8',90),
      SS(E('hx_frlunge',3,'16'), run(3,'600 m',90,'Run 600 m · straight after the lunges')),
      SS(E('getup',2,'2 each'), E('hollow',2,'25 s',45)) ]),
    D:day('Engine & Mobility', 'Skipping rope, dumbbells and a clear path', [
      SS(E('skip',4,'60 s'), E('hx_bearcrawl',4,'30 s'), E('ev_thruster',4,'10',60,'Wall-ball swap: dumbbell thrusters')),
      E('m_deepsq',2,'45 s',30), E('m_openbook',2,'8 each',20) ], {optional:true})
  }},
  4:{phase:'Lighter + mini race', days:{
    A:day('Single-leg Control + Ski Finisher', 'Kettlebell, dumbbells and a bench', [
      E('kbgoblet',3,'10',75), E('airplane',3,'5 each',45), E('stepdown',3,'8 each',60),
      SS(E('hx_gobletlunge',3,'12'), E('hx_dbskier',3,'40 s',60)) ]),
    B:day('Upper Skills, Lighter', 'Dumbbells, band and parallettes or chairs', [
      E('cali:push',3,'auto',90), E('bandrow',3,'15',60), E('cuban',3,'10',45),
      SS(E('cali:lsit',3,'auto'), E('hx_farmer',3,'40 m',60)) ]),
    C:day('Mini HYROX (Half Stations)', G_HOME, [
      leg('400 m','hx_dbskier','60 s','1 · SkiErg swap: ski swings'),
      leg('400 m','hx_backdrag','45 s','3 · Sled pull swap: backward walk'),
      leg('400 m','hx_bbj','8','4 · Burpee broad jumps'),
      leg('400 m','ev_thruster','15','8 · Wall-ball swap: thrusters',90) ], {note:'A taste of race day at a steady effort. Note your time and try to beat it in round 2.'}),
    D:day('Easy Carries & Joints', 'Dumbbells', [
      SS(E('suitcase',2,'30 s each'), E('m_backwalk',2,'40 s',30)),
      E('m_hipcars',2,'5 each',20), E('m_shcars',2,'5 each',20), E('m_catcow',2,'10',20) ], {optional:true})
  }}
};

const raceFirst = RP[1].days, hybridFirst = HY[1].days;
export const HYROX_PROGRAMS = [
 {id:'hyrox_race', e:'🏁', name:'HYROX Race Prep', weeks:12, level:'Intermediate', tag:'12 weeks · 3 sessions + your key run', isNew:true, c:'peach', noSkill:true,
  blurb:'Race-specific training for a HYROX day: 8 × 1 km runs, each with a station. Built for home, so every station has a swap (dumbbells, kettlebell, band, rope). Base, then Build, then Race-specific, with a full simulation in week 11 and an easy race week. Start it 12 weeks before your race, and keep your Saturday key run going alongside. At the gym? Tap “At the gym today?” for the real stations and race weights.',
  progression:{
    week_1:'Learn the stations and find your weights.', week_2:'Single-leg strength, pulling, and your first sled swaps.', week_3:'A run ladder and heavier carries.',
    week_4:'Lighter week: run easy, then go through all 8 stations in race order.', week_5:'Heavier lifts. 800 m repeats at goal race pace.', week_6:'Your first 1 km repeats.',
    week_7:'Stations first, then run: practising running on tired legs.', week_8:'Lighter week, plus the first half of the race at half distance.', week_9:'1 km repeats at race pace, then the second half of the race at half distance.',
    week_10:'The station sandwich and a long engine session.', week_11:'Full simulation: 8 × (1 km run + station). Time it!', week_12:'Taper: short, sharp and fresh for race day.',
    after_cycle:'Race done? Have a rest week, then go back to HYROX Hybrid or your favourite program.'},
  days:raceFirst, weeksData:RP},
 {id:'hyrox_hybrid', e:'🔋', name:'HYROX Hybrid', weeks:8, level:'All levels', tag:'Strength + HYROX + skills · 3 + 1 optional', isNew:true, c:'lime', roundBump:true,
  blurb:'Strength first for lean, strong and capable, then a short HYROX-style finish. Calisthenics skills at your level (push-ups, handstands, L-sit, pistols), carries for grip, and an optional station and mobility day. Fits around your runs towards 10 km. A great base before HYROX Race Prep. At the gym? Tap “At the gym today?” for the real stations.',
  optionalNote:'The 4th day is optional: skip it in a busy or tired week.',
  progression:{
    week_1:'Strength base: find your weights.', week_2:'Build: glutes, pulling and the L-sit.', week_3:'Heavy: fewer reps, heavier weights.',
    week_4:'Lighter, plus a mini HYROX to time.', after_cycle:'Weeks 5–8: the same 4 weeks with one extra set on the strength and station work. Beat your mini HYROX time in week 8!'},
  days:hybridFirst, weeksData:HY}
];

/* =====================================================================
   GYM DAYS: tap "At the gym today?" on a HYROX day and the home swaps
   become the real stations, with race weights building fast:
   about 60% of race weight in Base, 75–85% in Build, race weight from week 9.
   Race-style legs (a run + a numbered station) use the real race distances,
   scaled to the run (500 m run → half the station).
   ===================================================================== */
export const GYM_EX = {
  gx_ski:{n:'SkiErg',v:'SkiErg.',q:'hyrox skierg technique',dist:1},
  gx_sledpush:{n:'Sled push',v:'Sled push.',q:'hyrox sled push technique',dist:1},
  gx_sledpull:{n:'Sled pull',v:'Sled pull.',q:'hyrox sled pull technique rope',dist:1},
  gx_row:{n:'Rower',v:'Row.',q:'hyrox rowing technique',dist:1},
  gx_sandbag:{n:'Sandbag lunges',v:'Sandbag lunges.',q:'hyrox sandbag lunges technique',w:1,alt:1},
  gx_wallball:{n:'Wall balls',v:'Wall balls.',q:'hyrox wall balls technique',w:1}
};
export const GYM_GEAR = {gx_ski:'Gym: SkiErg', gx_sledpush:'Gym: sled + plates', gx_sledpull:'Gym: sled + rope', gx_row:'Gym: rower', gx_sandbag:'Gym: sandbag', gx_wallball:'Gym: wall ball + target'};
export const GYM_WORKS = {gx_ski:[['lats','triceps'],['abs','glutes']], gx_sledpush:[['quads','glutes'],['calves','shoulders']], gx_sledpull:[['lats','hamstrings'],['biceps','forearms','glutes']],
  gx_row:[['lats','quads'],['glutes','biceps']], gx_sandbag:[['quads','glutes'],['abs','traps']], gx_wallball:[['quads','shoulders'],['glutes','triceps']]};

// Race standards (weights include the sled). Source: hyrox.com and the HYROX rulebook weights for 2025/26.
export const DIVISIONS = {
  open:{name:'Women’s Open', push:102, pull:78, farmer:16, bag:10, ball:4},
  pro:{name:'Women’s Pro', push:152, pull:103, farmer:24, bag:20, ball:6}
};
const RACE = {1:['gx_ski',1000,'m'], 2:['gx_sledpush',50,'m'], 3:['gx_sledpull',50,'m'], 4:['hx_bbj',80,'m'], 5:['gx_row',1000,'m'], 6:['hx_farmer',200,'m'], 7:['gx_sandbag',100,'m'], 8:['gx_wallball',100,'reps']};
const BBJ_PER_M = 1 / 1.8;                      // about 1.8 m per burpee broad jump
const LUNGE_PER_M = 1 / 1.1;                    // about 1.1 m per lunge step
// How close to race weight, by program week
export function gymPct(programId, week){
  if(programId === 'hyrox_race') return ({1:.6,2:.6,3:.65,4:.5,5:.75,6:.8,7:.85,8:.7,9:1,10:1,11:1,12:.8})[((week-1)%12)+1];
  const w = ((week-1) % 4) + 1, round = Math.floor((week-1) / 4);
  return Math.min(1, ({1:.6,2:.7,3:.8,4:.6})[w] + round * .1);
}
const r5 = x => Math.max(5, Math.round(x / 5) * 5), r50 = x => Math.max(50, Math.round(x / 50) * 50), r125 = x => Math.max(12.5, Math.round(x / 12.5) * 12.5);
const secsOf = r => { const m = String(r).match(/(\d+)\s*s\b/); return m ? +m[1] : 0; };
const numOf = r => +(String(r).match(/\d+(\.\d+)?/) || [0])[0];
const kgTxt = (pct, race, sled) => `Aim for about ${pct >= 1 ? race : Math.min(race, Math.round(race * pct / 2.5) * 2.5)} kg${sled ? ' including the sled' : ''} (race: ${race} kg).`;
const ballTxt = (pct, div) => `${pct >= .85 ? div.ball : Math.max(2, div.ball - 1)} kg ball${pct >= .85 ? ' (race weight)' : ` (race: ${div.ball} kg)`}. Hit the target every rep.`;
const dbTxt = (pct, div) => `About ${Math.round(div.farmer * pct)} kg in each hand (race: 2 × ${div.farmer} kg).`;

function gymItem(it, pct, div, raceFrac, stationNo){
  let add = (o, note) => ({...o, note: [note, it.note].filter(Boolean).join(' ')});
  if(raceFrac && RACE[stationNo]){
    add = (o, note) => ({...o, note: note || ''});   // the home-swap note doesn't apply at the gym
    const [id, full] = RACE[stationNo], amt = full * raceFrac;
    const label = `${stationNo} · ${(GYM_EX[id] || HYROX_EX[id]).n}`;
    if(id === 'gx_ski' || id === 'gx_row') return add({...it, id, reps:`${r50(amt)} m`, label});
    if(id === 'gx_sledpush') return add({...it, id, reps:`${r125(amt)} m`, label}, kgTxt(pct, div.push, true));
    if(id === 'gx_sledpull') return add({...it, id, reps:`${r125(amt)} m`, label}, kgTxt(pct, div.pull, true));
    if(id === 'hx_bbj') return {...it, id, reps:String(Math.round(amt * BBJ_PER_M)), label, note:`Race: 80 m of burpee broad jumps.`};
    if(id === 'hx_farmer') return add({...it, id, reps:`${r50(amt)} m`, label}, dbTxt(pct, div));
    if(id === 'gx_sandbag') return add({...it, id, reps:String(Math.round(amt * LUNGE_PER_M / 2) * 2), label}, kgTxt(pct, div.bag) + ' Race: 100 m.');
    if(id === 'gx_wallball') return add({...it, id, reps:String(r5(amt)), label}, ballTxt(pct, div));
  }
  const id = it.id, s = secsOf(it.reps), n = numOf(it.reps), rowSwap = /Row swap/.test(it.label || '');
  const clean = o => { const {label, ...rest} = o; return rest; };
  if(id === 'hx_dbskier' || id === 'hx_skiband') return clean({...it, id:'gx_ski', reps:`${r50(Math.max(250, s * 4))} m`});
  if(id === 'hx_walldrive') return add(clean({...it, id:'gx_sledpush', reps:`${r125(12.5 * Math.max(1, Math.round(s / 15)))} m`}), kgTxt(pct, div.push, true));
  if(id === 'hx_backdrag') return add(clean({...it, id:'gx_sledpull', reps:`${r125(12.5 * Math.max(1, Math.round(s / 15)))} m`}), kgTxt(pct, div.pull, true));
  if(id === 'hx_highpull') return clean({...it, id:'gx_row', reps:`${r50(n * 20)} m`});
  if(id === 'skip' && rowSwap) return clean({...it, id:'gx_row', reps:`${r50(s * 4)} m`});
  if(id === 'hx_frlunge') return add(clean({...it, id:'gx_sandbag'}), kgTxt(pct, div.bag));
  if(id === 'hx_kbthruster' || (id === 'ev_thruster' && /Wall-ball/.test(it.label || ''))) return add(clean({...it, id:'gx_wallball', reps:String(r5(n * 1.25))}), ballTxt(pct, div));
  if(id === 'hx_farmer') return add(it, dbTxt(pct, div));
  return it;
}
// The session with real stations. A race-style leg is a run (sets 1) followed by a numbered station.
export function gymSession(session, programId, week, division){
  const div = DIVISIONS[division] || DIVISIONS.open, pct = gymPct(programId, week);
  const ex = session.ex.map(b => {
    if(b.ss && b.ss.length === 2 && b.ss[0].id === 'hx_run' && b.ss[0].sets === 1 && /^\d\s·/.test(b.ss[1].label || '')){
      const runM = /km/.test(b.ss[0].reps) ? numOf(b.ss[0].reps) * 1000 : numOf(b.ss[0].reps);
      return {ss:[b.ss[0], gymItem(b.ss[1], pct, div, runM / 1000, +b.ss[1].label[0])]};
    }
    return b.ss ? {ss: b.ss.map(i => gymItem(i, pct, div))} : gymItem(b, pct, div);
  });
  return {...session, ex, gym:true, title: session.title, styleNote: [session.styleNote, `Gym day · ${div.name} · about ${Math.round(pct * 100)}% of race weight.`].filter(Boolean).join(' ')};
}
