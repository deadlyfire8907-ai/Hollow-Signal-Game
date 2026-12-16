'use strict';
(() => {
  const names = {
    wood: 'Wood',
    stick: 'Sticks',
    stone: 'Stone',
    fibre: 'Plant fibre',
    berry: 'Wild berries',
    seed: 'Seeds',
    water: 'Clean water',
    ration: 'Rations',
    bandage: 'Bandage',
    meal: 'Cooked meal',
    fish: 'Fish',
    wheat: 'Grain',
    axe: 'Stone axe',
    pick: 'Stone pick',
    rod: 'Fishing rod',
    steelPick: 'Steel pick',
    rover: 'Industrial rover',
    coat: 'Lined coat',
    ironOre: 'Iron ore',
    copperOre: 'Copper ore',
    coal: 'Coal',
    sand: 'Sand',
    clay: 'Clay',
    quartz: 'Signal quartz',
    plank: 'Planks',
    brick: 'Bricks',
    iron: 'Iron ingot',
    copper: 'Copper ingot',
    plate: 'Metal plate',
    glass: 'Glass',
    gear: 'Gears',
    pipe: 'Pipes',
    wire: 'Copper wire',
    chip: 'Circuit',
    cell: 'Power cell',
    oil: 'Crude oil',
    tin: 'Tin ore',
    lime: 'Limestone',
    steel: 'Steel',
    cement: 'Concrete',
    char: 'Charcoal',
    meat: 'Raw meat',
    raw: 'River water',
    rot: 'Compost',
    flour: 'Flour',
    grit: 'Iron concentrate',
    part: 'Components',
    diesel: 'Refined fuel',
    sample: 'Research kit',
    core: 'Logic core',
    coil: 'Pulse emitter',
    bread: 'Field bread',
    lens: 'Survey lens',
    kit: 'Trauma kit',
  };
  const itemArt = Object.fromEntries(Object.keys(names).map((x, i) => [x, i]));
  Object.assign(itemArt, {
    tin: 18,
    lime: 2,
    steel: 26,
    cement: 25,
    char: 20,
    meat: 9,
    raw: 6,
    rot: 5,
    flour: 5,
    grit: 18,
    part: 30,
    diesel: 35,
    sample: 34,
    core: 33,
    coil: 32,
    bread: 7,
    lens: 29,
    kit: 8,
  });
  const food = {
    water: [0, 45, 0],
    ration: [35, 4, 6],
    berry: [10, 6, 0],
    meal: [50, 5, 12],
    bread: [36, 0, 5],
    bandage: [0, 0, 32],
    kit: [0, 0, 85],
    raw: [0, 30, -8],
  };
  const tools = ['axe', 'pick', 'steelPick', 'rod', 'coat', 'coil', 'lens', 'rover'];
  const eras = [
    'Field survival',
    'Early engineering',
    'Mechanical automation',
    'Industrial revolution',
    'Advanced industry',
    'Endgame engineering',
  ];
  const tech = {};
  function T(id, name, era, needs, cost, logs, desc) {
    tech[id] = { id, name, era, needs, cost, logs, desc };
  }
  T('camp', 'Fieldcraft', 1, [], {}, 0, 'Hand tools, campfire, shelter, storage and basic crops.');
  T(
    'outdoor',
    'Wilderness skills',
    1,
    ['camp'],
    { fibre: 5, berry: 2, stick: 4 },
    0,
    'Fishing, warm clothing and trauma kits.',
  );
  T(
    'woodwork',
    'Construction',
    2,
    ['camp'],
    { wood: 6, stone: 5, fibre: 3 },
    1,
    'Workbench, millwork, roads and timber structures.',
  );
  T(
    'forge',
    'Metallurgy',
    2,
    ['woodwork'],
    { plank: 4, stone: 8, clay: 3 },
    1,
    'Furnaces, ingots, cast gears and metalwork.',
  );
  T(
    'rotor',
    'Rotational power',
    2,
    ['forge'],
    { gear: 3, plank: 6, copper: 2 },
    1,
    'Connect mills, shafts and gearboxes to power machines.',
  );
  T(
    'haul',
    'Logistics',
    3,
    ['rotor'],
    { gear: 4, plate: 3, plank: 6 },
    2,
    'Belts, sorters, junctions and clutches.',
  );
  T(
    'drill',
    'Extraction',
    3,
    ['haul'],
    { plate: 6, gear: 5, brick: 4 },
    2,
    'Drills, presses, crushers, logging, steel and oil extraction.',
  );
  T(
    'grow',
    'Agriculture',
    3,
    ['haul', 'outdoor'],
    { seed: 6, pipe: 3, gear: 3 },
    2,
    'Irrigation, filtered water, orchard, milling and automatic food.',
  );
  T(
    'grid',
    'Electrical engineering',
    4,
    ['drill'],
    { wire: 12, steel: 5, glass: 3, sample: 1 },
    3,
    'Coal, cables, batteries, electric smelting and mining.',
  );
  T(
    'chem',
    'Chemistry',
    4,
    ['grid'],
    { oil: 4, pipe: 6, glass: 5, sample: 2 },
    3,
    'Refining, steam, concrete and reinforced walls.',
  );
  T(
    'logic',
    'Electronics',
    5,
    ['grid'],
    { quartz: 4, wire: 10, tin: 4, sample: 3 },
    4,
    'Make circuits, solar modules, pulse emitters and perimeter sensors.',
  );
  T(
    'industry',
    'Manufacturing',
    5,
    ['logic', 'chem'],
    { chip: 6, steel: 8, cement: 6, sample: 3 },
    4,
    'Assemblers, generators, autonomous defense and freight drones.',
  );
  T(
    'signal',
    'Advanced engineering',
    6,
    ['industry'],
    { part: 6, chip: 6, quartz: 6, sample: 5 },
    6,
    'Laboratories, induction power, deep extraction and the long-range relay.',
  );
  const buildings = {};
  // load is the energy demand per second. Negative numbers denote generators.
  function B(id, name, group, art, tech, cost, desc, opts = {}) {
    buildings[id] = { id, name, group, art, tech, cost, desc, ...opts };
  }
  const camp = 'Camp',
    base = 'Structures',
    rot = 'Drive',
    log = 'Transport',
    fac = 'Industry',
    farm = 'Food & water',
    elec = 'Electric',
    end = 'Signal';
  B(
    'fire',
    'Campfire',
    camp,
    'm13',
    'camp',
    { wood: 3, stone: 4 },
    'Heat, cooking and water boiling. Each recipe uses wood.',
  );
  B(
    'tent',
    'Field shelter',
    camp,
    'g13',
    'camp',
    { wood: 6, fibre: 5, stick: 3 },
    'Sleep to dawn and set a recovery point.',
  );
  B(
    'chest',
    'Storage chest',
    camp,
    'm15',
    'camp',
    { wood: 4, stick: 2 },
    'Holds 300 units. Enable the outlet to feed a line.',
    { store: 300 },
  );
  B(
    'bed',
    'Garden bed',
    farm,
    'm14',
    'camp',
    { seed: 2, stick: 3 },
    'Grows grain outdoors. Replant with seeds after harvest.',
    { cycle: 46, crop: true },
  );
  B(
    'catch',
    'Rain collector',
    farm,
    'm7',
    'camp',
    { fibre: 4, wood: 3 },
    'Gathers drinking water during rain and storms.',
    { cycle: 8 },
  );
  B(
    'floor',
    'Timber floor',
    base,
    'floor',
    'camp',
    { wood: 1 },
    'A clear path. Machines can stand on top.',
    { floor: true },
  );
  B('fence', 'Fence', base, 'e3', 'camp', { stick: 3 }, 'A light barrier for wildlife.', { hp: 65 });
  B('wall', 'Log wall', base, 'e0', 'camp', { wood: 2 }, 'Shelters your camp from prowlers.', { hp: 150 });
  B(
    'door',
    'Gate',
    base,
    'e2',
    'camp',
    { wood: 2, stick: 1 },
    'Pass through your perimeter. Keeps creatures out.',
    { pass: true, hp: 95 },
  );
  B('bridge', 'Footbridge', base, 'bridge', 'camp', { wood: 2 }, 'Build across deep water.', {
    floor: true,
    water: true,
  });
  B(
    'workbench',
    'Workbench',
    camp,
    'g14',
    'woodwork',
    { wood: 6, stone: 3 },
    'Craft planks and components within three tiles.',
  );
  B(
    'hut',
    'Log cabin',
    base,
    'g12',
    'woodwork',
    { plank: 12, stone: 6 },
    'Warm shelter and recovery point.',
    { hp: 350 },
  );
  B(
    'foundation',
    'Concrete foundation',
    base,
    'road',
    'chem',
    { cement: 1 },
    'Doubles structure durability when built underneath.',
    { floor: true },
  );
  B(
    'warehouse',
    'Warehouse',
    base,
    'g12',
    'industry',
    { cement: 4, part: 1, plank: 8 },
    'Industrial storage with room for 2,000 units.',
    { store: 2000, hp: 450 },
  );
  B('road', 'Paved road', base, 'road', 'woodwork', { stone: 2 }, 'Increases walking speed by 40%.', {
    floor: true,
  });
  B('window', 'Window', base, 'e1', 'woodwork', { plank: 2 }, 'A short, solid barrier with a view.', {
    hp: 120,
  });
  B('roof', 'Board roof', base, 'roof', 'woodwork', { plank: 2 }, 'A covered walkway that keeps you dry.', {
    floor: true,
  });
  B(
    'kiln',
    'Furnace',
    fac,
    'g15',
    'forge',
    { stone: 10, clay: 3, wood: 3 },
    'Hand smelt nearby or load ore and fuel into the furnace.',
    { cycle: 5, recipes: ['smelt', 'concentrate', 'copper', 'steel', 'brick', 'glass', 'char'] },
  );
  B(
    'anvil',
    'Anvil',
    fac,
    'e5',
    'forge',
    { iron: 3, stone: 4 },
    'Allows hand crafting of steel tools and precision parts.',
  );
  const drive = { net: 'shaft' },
    grid = { net: 'grid' };
  B(
    'wind',
    'Windmill',
    rot,
    'm0',
    'rotor',
    { plank: 6, gear: 2, stone: 4 },
    'Wind generates 9–14 torque outdoors.',
    { ...drive, load: -10 },
  );
  B('wheel', 'Water wheel', rot, 'm1', 'rotor', { plank: 5, gear: 2 }, 'Steady 16 torque on open water.', {
    ...drive,
    load: -16,
    water: true,
  });
  B(
    'shaft',
    'Drive shaft',
    rot,
    'shaft',
    'rotor',
    { stick: 2 },
    'Transmits rotation between adjacent tiles.',
    { ...drive, pass: true },
  );
  B(
    'gearbox',
    'Gearbox',
    rot,
    'e6',
    'rotor',
    { gear: 2, wood: 2 },
    'Sets network speed. Faster rotations need more torque.',
    drive,
  );
  B(
    'clutch',
    'Clutch',
    rot,
    'shaft',
    'haul',
    { gear: 1, stick: 2 },
    'Switch part of your mechanical line on or off.',
    { ...drive, pass: true },
  );
  B(
    'mill',
    'Sawmill',
    fac,
    'm3',
    'rotor',
    { gear: 2, iron: 2, plank: 3 },
    'Cuts one log into four planks.',
    { ...drive, load: 3, cycle: 3, recipes: ['mill'] },
  );
  for (const [id, name, cost, desc] of [
    ['belt', 'Conveyor', { plank: 1 }, 'Moves items along the arrow. Carries rotation.'],
    ['split', 'Splitter', { gear: 1, plank: 2 }, 'Alternate between straight and right exits.'],
    ['merge', 'Merger', { gear: 1, plank: 2 }, 'Combines side inputs into one output.'],
    ['filter', 'Filter funnel', { gear: 1, iron: 1 }, 'Pass only the selected item.'],
  ])
    B(id, name, log, id, 'haul', cost, desc, { ...drive, load: 0.2, cycle: 0.65, pass: true, belt: true });
  B(
    'drill',
    'Rotary drill',
    fac,
    'm2',
    'drill',
    { gear: 3, plate: 3, plank: 2 },
    'Place on a mineral seam. Taps the deep vein.',
    { ...drive, load: 4, cycle: 5, mine: true },
  );
  B(
    'saw',
    'Mechanical saw',
    fac,
    'm3',
    'drill',
    { gear: 3, plate: 2 },
    'Harvests adjacent trees and replants the stumps.',
    { ...drive, load: 3, cycle: 7 },
  );
  B(
    'crush',
    'Crusher',
    fac,
    'm5',
    'drill',
    { gear: 2, stone: 6, plate: 2 },
    'Double iron yield or grind grain.',
    { ...drive, load: 3, cycle: 3, recipes: ['crush', 'flour'] },
  );
  B('press', 'Press', fac, 'm4', 'drill', { plate: 3, gear: 3 }, 'Stamp plates, gears, pipes and wire.', {
    ...drive,
    load: 3,
    cycle: 3,
    recipes: ['stamp', 'gear', 'pipe', 'wire'],
  });
  B(
    'line',
    'Fluid pipe',
    log,
    'line',
    'grow',
    { pipe: 1 },
    'Routes water or oil along the arrow. No power needed.',
    { cycle: 0.38, belt: true, pass: true },
  );
  B(
    'tank',
    'Fluid tank',
    log,
    'm7',
    'grow',
    { pipe: 3, plate: 2 },
    'Store 500 units of fluid. Optional outlet.',
    { store: 500 },
  );
  B('pump', 'Water pump', farm, 'm6', 'grow', { gear: 2, pipe: 2 }, 'Place in water to pump river water.', {
    ...drive,
    load: 2,
    cycle: 2,
    water: true,
  });
  B(
    'purify',
    'Purifier',
    farm,
    'm7',
    'grow',
    { sand: 5, pipe: 2, gear: 1 },
    'Filter river water without fuel.',
    { ...drive, load: 2, cycle: 2, recipes: ['filter'] },
  );
  B(
    'farm',
    'Auto farm',
    farm,
    'm14',
    'grow',
    { gear: 3, seed: 4, plank: 4 },
    'Feed water to sustain grain or tree production.',
    { ...drive, load: 3, cycle: 10, recipes: ['grain', 'orchard'] },
  );
  B(
    'bake',
    'Bread oven',
    farm,
    'g15',
    'grow',
    { gear: 2, brick: 5 },
    'Knead and bake flour into field bread.',
    { ...drive, load: 2, cycle: 5, recipes: ['bread'] },
  );
  B(
    'cable',
    'Power cable',
    elec,
    'cable',
    'grid',
    { wire: 1 },
    'Carries electricity between adjacent buildings.',
    { ...grid, pass: true },
  );
  B(
    'generator',
    'Coal generator',
    elec,
    'm8',
    'grid',
    { steel: 3, wire: 5, gear: 3 },
    'Burns one coal per 45 seconds for 24 kW.',
    { ...grid, load: -24, fuel: 'coal' },
  );
  B(
    'battery',
    'Accumulator',
    elec,
    'e7',
    'grid',
    { cell: 2, wire: 3 },
    'Buffers 600 kJ of surplus grid power.',
    grid,
  );
  B(
    'electric',
    'Electric drill',
    fac,
    'm2',
    'grid',
    { wire: 5, steel: 3, gear: 2 },
    'High-speed extraction on a mineral seam.',
    { ...grid, load: 6, mine: true, cycle: 2 },
  );
  B(
    'arc',
    'Arc furnace',
    fac,
    'g15',
    'grid',
    { steel: 4, wire: 4, brick: 5 },
    'Smelts ore with electricity.',
    { ...grid, load: 7, cycle: 2, recipes: ['ironArc', 'copperArc', 'steelArc', 'conArc'] },
  );
  B(
    'oilpump',
    'Oil derrick',
    fac,
    'm6',
    'chem',
    { pipe: 3, steel: 2, wire: 3 },
    'Extracts crude from an oil seep.',
    { ...grid, load: 4, cycle: 4, mine: true },
  );
  B(
    'refine',
    'Refinery',
    fac,
    'm10',
    'chem',
    { steel: 4, pipe: 5, wire: 4 },
    'Distills crude into generator fuel.',
    { ...grid, load: 5, cycle: 4, recipes: ['diesel'] },
  );
  B(
    'mix',
    'Concrete mixer',
    fac,
    'm5',
    'chem',
    { steel: 3, gear: 3 },
    'Combines limestone, sand and water.',
    { ...drive, load: 3, cycle: 5, recipes: ['cement'] },
  );
  B(
    'boiler',
    'Steam engine',
    rot,
    'm8',
    'chem',
    { steel: 5, pipe: 5 },
    'Coal and river water supply 45 torque for 45 seconds.',
    { ...drive, load: -45, fuel: 'coal' },
  );
  B(
    'fort',
    'Reinforced wall',
    base,
    'e4',
    'chem',
    { cement: 2, plate: 1 },
    'Heavy barrier against base raids.',
    { hp: 720 },
  );
  B(
    'solar',
    'Solar array',
    elec,
    'm9',
    'logic',
    { glass: 4, chip: 2, wire: 4 },
    'Generates up to 18 kW in sunlight.',
    { ...grid, load: -18 },
  );
  B(
    'sensor',
    'Motion sensor',
    elec,
    'sensor',
    'logic',
    { chip: 1, wire: 3 },
    'Issues a proximity alert within 12 tiles.',
    { ...grid, load: 1 },
  );
  B(
    'dieselGen',
    'Turbine',
    elec,
    'm8',
    'industry',
    { part: 3, steel: 5 },
    'Produces 85 kW per 45 seconds of refined fuel.',
    { ...grid, load: -85, fuel: 'diesel' },
  );
  B(
    'factory',
    'Assembler',
    fac,
    'm11',
    'industry',
    { chip: 3, steel: 4, gear: 4 },
    'Select a component or electronics program.',
    {
      ...grid,
      load: 8,
      cycle: 4,
      recipes: ['chip', 'cell', 'sample', 'part', 'core', 'wire', 'gear', 'pipe', 'glass'],
    },
  );
  B(
    'ward',
    'Pulse ward',
    elec,
    'sensor',
    'industry',
    { part: 2, chip: 2, wire: 3 },
    'Automatically repels hostile echoes within six tiles.',
    { ...grid, load: 4 },
  );
  B(
    'drone',
    'Drone port',
    log,
    'e10',
    'industry',
    { part: 2, cell: 1, chip: 2 },
    'Sends cargo to a receiving port on the same channel.',
    { ...grid, load: 4, cycle: 3 },
  );
  B(
    'lab',
    'Signal lab',
    end,
    'e11',
    'signal',
    { part: 4, glass: 6, chip: 3 },
    'Fabricate logic cores nearby or in the powered chamber.',
    { ...grid, load: 10, cycle: 6, recipes: ['core', 'sample', 'chip'] },
  );
  B(
    'deep',
    'Deep excavator',
    end,
    'm2',
    'signal',
    { part: 4, core: 1 },
    'Fast autonomous seam extraction.',
    { ...grid, load: 10, mine: true, cycle: 0.8 },
  );
  B(
    'induct',
    'Induction array',
    end,
    'm9',
    'signal',
    { core: 2, part: 5, quartz: 5 },
    'Converts the valley signal into 120 kW.',
    { ...grid, load: -120 },
  );
  B(
    'relay',
    'Long-range relay',
    end,
    'm12',
    'signal',
    { core: 3, wire: 20, steel: 8, part: 4 },
    'Bring 30 kW online and choose a transmission.',
    { ...grid, load: 30 },
  );
  const recipes = {};
  function R(id, item, count, cost, tech = 'camp', station = '', desc = '') {
    recipes[id] = { id, item, count, cost, tech, station, desc };
  }
  R('axe', 'axe', 1, { stick: 2, stone: 2, fibre: 1 }, 'camp', '', 'Fell trees rapidly.');
  R('pick', 'pick', 1, { stick: 2, stone: 2, fibre: 1 }, 'camp', '', 'Mine seams and break stone.');
  R('sticks', 'stick', 4, { wood: 1 });
  R('bandage', 'bandage', 1, { fibre: 3 }, 'camp', '', 'Treat wounds and recover health.');
  R('water', 'water', 2, { raw: 2, wood: 1 }, 'camp', 'fire', 'Boil two canteens.');
  for (const id of ['fish', 'meat', 'wheat'])
    R('cook' + id, 'meal', 1, { [id]: 1, wood: 1 }, 'camp', 'fire', 'Restores food and health.');
  R('rod', 'rod', 1, { stick: 4, fibre: 4 }, 'outdoor', '', 'Fish automatically while gathering water.');
  R('coat', 'coat', 1, { fibre: 12, meat: 1 }, 'outdoor', '', 'Retains body heat.');
  R('kit', 'kit', 1, { bandage: 2, berry: 3 }, 'outdoor');
  R('compost', 'seed', 3, { rot: 1 });
  R('plank', 'plank', 2, { wood: 1 }, 'woodwork', 'workbench');
  R('mill', 'plank', 4, { wood: 1 }, 'rotor', 'auto');
  for (const [id, out, n, cost] of [
    ['smelt', 'iron', 1, { ironOre: 1 }],
    ['concentrate', 'iron', 2, { grit: 1 }],
    ['copper', 'copper', 1, { copperOre: 1 }],
    ['brick', 'brick', 3, { clay: 2 }],
    ['glass', 'glass', 2, { sand: 2 }],
  ]) {
    R(id, out, n, { ...cost, wood: 1 }, 'forge', 'kiln');
  }
  R('char', 'char', 3, { wood: 2 }, 'forge', 'kiln');
  R('steel', 'steel', 1, { iron: 1, coal: 1 }, 'drill', 'kiln');
  R('gear', 'gear', 2, { iron: 1 }, 'forge', 'workbench');
  R('plate', 'plate', 2, { iron: 1 }, 'forge', 'anvil');
  R('pipe', 'pipe', 3, { plate: 1 }, 'forge', 'workbench');
  R('wire', 'wire', 4, { copper: 1 }, 'forge', 'workbench');
  R(
    'steelPick',
    'steelPick',
    1,
    { steel: 2, stick: 2 },
    'drill',
    'anvil',
    'Extract quartz and crude oil. Faster mining.',
  );
  R('crush', 'grit', 1, { ironOre: 1 }, 'drill', 'auto');
  R('stamp', 'plate', 3, { iron: 1 }, 'drill', 'auto');
  R('filter', 'water', 1, { raw: 1 }, 'grow', 'auto');
  R('grain', 'wheat', 3, { water: 1 }, 'grow', 'auto');
  R('orchard', 'wood', 4, { water: 1 }, 'grow', 'auto');
  R('flour', 'flour', 2, { wheat: 1 }, 'grow', 'auto');
  R('bread', 'bread', 1, { flour: 1 }, 'grow', 'auto');
  R(
    'sample',
    'sample',
    1,
    { glass: 1, copper: 1, plate: 1 },
    'drill',
    'workbench',
    'Consumed in research.',
  );
  R('cell', 'cell', 1, { copper: 1, tin: 1, coal: 1 }, 'grid', 'workbench');
  R('ironArc', 'iron', 1, { ironOre: 1 }, 'grid', 'auto');
  R('copperArc', 'copper', 1, { copperOre: 1 }, 'grid', 'auto');
  R('steelArc', 'steel', 2, { iron: 2, coal: 1 }, 'grid', 'auto');
  R('conArc', 'iron', 2, { grit: 1 }, 'grid', 'auto');
  R('diesel', 'diesel', 2, { oil: 1 }, 'chem', 'auto');
  R('cement', 'cement', 4, { sand: 1, lime: 1, water: 1 }, 'chem', 'workbench');
  R('chip', 'chip', 2, { wire: 2, tin: 1, quartz: 1 }, 'logic', 'workbench');
  R(
    'coil',
    'coil',
    1,
    { wire: 4, cell: 1, chip: 2 },
    'logic',
    'workbench',
    'Increases your defensive pulse range and strength.',
  );
  R('part', 'part', 1, { gear: 1, steel: 1, chip: 1 }, 'industry', 'anvil');
  R(
    'roverFuel',
    'diesel',
    1,
    { oil: 2, char: 1 },
    'chem',
    'kiln',
    'Fuel for turbines and industrial rovers.',
  );
  R('core', 'core', 1, { chip: 2, cell: 1, quartz: 1 }, 'signal', 'lab');
  R(
    'rover',
    'rover',
    1,
    { part: 4, cell: 2, steel: 6 },
    'industry',
    'workbench',
    'V to drive. Consumes refined fuel while moving.',
  );
  R('lens', 'lens', 1, { core: 1, glass: 2 }, 'signal', 'lab', 'Extends map survey radius.');
  Object.assign(HS, { names, itemArt, food, tools, eras, tech, buildings, recipes });
})();
