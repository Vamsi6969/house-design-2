// House data for the north-facing corner house, all in feet.
// x runs across the plot: 0 = east boundary (on the east road, left when you face the house from the north road), 37 = west boundary.
// y runs into the plot: 0 = north road edge, 50 = south (back) boundary.
window.HD = (() => {
  const PW = 37, PD = 50;                          // plot: 37′ along the north road, 50′ along the east road
  const FZ = 1.5, CZ = 11.5, CEIL = 11;            // floor level (18″ plinth), roof top, ceiling underside
  const HOUSE = [5, 14, 33.5, 47];                 // outer face of the house walls: 5′ east, 14′ north, 3′6″ west, 3′ south
  // Outside stair at the front, where the tulasi kota stood: it starts on the portico (at floor level) beside the main door and climbs east
  // along the north wall, 15 open treads and 16 risers, to a landing in the north-east corner that turns south over the east path onto the roof.
  const tr = 10 / 12, r = (CZ - FZ) / 16, sx = 15.5, sl = sx - 15 * tr;
  const STAIR = {r, tr, n: 16, z0: FZ, band: [11, 14], x0: sx, xl: sl, x1: 0, land: [[0, 11, sl, 14], [0, 14, 5, 17.5]]};
  // Portico in front of the main door: a cantilevered slab over a stone landing, with three 6″ steps.
  const PORT = {r: [15.5, 9, 22, 14], st: [15.9, 21], s: [9.08, 9.92, 10.75], z: 9.8};
  const PERG = [22, .5, 37, 14];                 // pergola over the car
  const GATE = {n: [15, 18.5], e: [1, 10]};        // walking gate on the north road, car gate on the east road
  const SUMP = [.9, 10.6, 4.9, 13.2], SEPTIC = [33.9, 21, 36.6, 26.5], SHADE = [1.5, 39, 5, 47];
  const BEDS = [[1, .1, 13.6, 1.1], [19.9, .1, 21.9, 1.1]];   // low planters along the north wall

  const ft = v => {
    let f = Math.floor(v + 1e-6), i = Math.round((v - f) * 12);
    if (i === 12) { f++; i = 0; }
    return f + '′' + (i ? i + '″' : '');
  };

  // r: clear floor areas. sz: rectangle the size is read from. typ: usual range in sq ft. sp: walk-in spot [x, y, look x, look y, level]
  // lp / lpw: label spot [x, y, max width] on the upright and the sideways plan.
  const ROOMS = [
    {id: 'court', n: 'Front court', lv: 'o', c: '#e2ddd4', r: [[0, 0, 15.5, 11], [15.5, 0, 22, 9]], dim: 'North-east corner', lp: [6.3, 5.6, 9], lpw: [6.3, 5.6, 9],
     vz: 'North-east: the stair stands here now, so this corner is no longer kept open',
     sp: [12, 4.2, 3.5, 11.5], d: 'The north-east corner, where the two roads meet. The car comes in through the east gate and the family through the north gate, both in the north-east half of their side. The stair to the roof runs along the front wall here, and the underground sump sits beneath its landing.',
     f: ['Car gate on the east road', 'Walking gate on the north road', 'Sump under the stair landing']},
    {id: 'parking', n: 'Car parking', lv: 'o', c: '#e2ddd4', r: [[22, 0, 37, 14]], typ: [150, 260], lp: [29.5, 11, 9], lpw: [29.5, 11.2, 9],
     vz: 'North-west: Vastu’s place for vehicles',
     sp: [19.5, 4.6, 30, 5.5], d: 'An SUV parks in the north-west corner under a wooden pergola with a clear roof. It drives in through the east gate and along the front, and reverses in so it can leave nose-first. Behind it a 6′ walkway leads to the west side path.',
     f: ['SUV 15′ × 6′', 'Pergola with clear roof', '6′ walkway behind the car']},
    {id: 'portico', n: 'Portico', lv: 'o', c: '#e9dfcf', r: [[15.5, 9, 22, 14]], typ: [30, 80], lp: [18.75, 12.5, 8], lpw: [18.9, 12.3, 4.6],
     vz: 'Main door in the north-east half (Kubera pada)',
     sp: [17.25, 6.6, 17.5, 16], d: 'A covered porch in front of the main door: three 6″ steps up to a stone landing, under a slab roof on two stone pillars, set lower than the main roof. The teak main door sits just east of the middle of the north wall, the most favoured spot for a north-facing door. The stair to the roof starts from its east end, right beside the main door.',
     f: ['3 steps up to the 18″ plinth', 'Slab roof on 2 pillars', 'Roof stair starts here']},
    {id: 'living', n: 'Living room', c: '#f1e2d1', r: [[5.75, 14.75, 20.75, 27.25]], typ: [120, 220], lp: [12.5, 17.6, 8], lpw: [12.5, 17.6, 5.6],
     vz: 'North and north-east: open and bright, as Vastu likes',
     sp: [16, 17.2, 7, 23], d: 'The main door opens into the living room. A 3-seater sofa stands against the west wall facing the TV on the east wall, with a round coffee table between them. It has a window on the east and two on the north, which look out through the open treads of the front stair, and it runs straight into the dining area behind.',
     f: ['3-seater sofa', 'TV on the east wall', 'Windows north and east']},
    {id: 'dining', n: 'Dining', c: '#efe3d2', r: [[5.75, 27.25, 20.75, 36.25]], typ: [80, 150], lp: [18.2, 28.3, 4.4], lpw: [17.3, 33.2, 4.4],
     vz: 'Centre (Brahmasthan) kept open',
     sp: [18.5, 27.6, 11, 31.75], d: 'A 6-seater table by the east window, open to the living room. The centre of the house falls here, marked by a brass inlay in the floor and kept free of walls, pillars and toilets. A crockery unit with a wash basin stands on the south wall, beside the kitchen door.',
     f: ['6-seater table 6′ × 3′', 'Brass inlay at the centre', 'Basin + crockery unit']},
    {id: 'kitchen', n: 'Kitchen', c: '#e6ebea', r: [[5.75, 36.75, 15.25, 46.25]], typ: [70, 120], lp: [11.4, 40.4, 5.4], lpw: [11.4, 40.4, 6],
     vz: 'South-east: Vastu’s fire corner',
     sp: [11.5, 39.5, 6.5, 41], d: 'An L-shaped counter on the east and south walls. The hob is on the east counter so the cook faces east, the sink sits under the east window, the fridge stands in the south-west corner and a back door on the east wall opens onto the utility.',
     f: ['Cook faces east', 'L-shaped counter', 'Back door to the utility']},
    {id: 'utility', n: 'Utility', lv: 'o', c: '#e3e7e8', r: [[0, 39, 5, 47]], typ: [30, 70], lp: [1.6, 43, 2.9], lpw: [1.6, 43, 6],
     vz: 'South-east, right outside the kitchen',
     sp: [1.6, 46.5, 4, 41.5], d: 'A covered wash area on the east side, just outside the kitchen’s back door: the washing machine and a stone wash counter with a tap stand against the house wall, under a sunshade. The east path runs past it.',
     f: ['Washing machine', 'Wash counter + tap', 'Under a 3′6″ sunshade']},
    {id: 'lobby', n: 'Bedroom lobby', c: '#f4ece0', r: [[20.75, 27.75, 26.75, 33.75]], sz: [21.25, 27.75, 26.75, 33.75], typ: [25, 60], lp: [24, 30.9, 4.6], lpw: [24, 30.8, 5],
     sp: [22.5, 30.8, 29, 32], d: 'A small lobby off the dining area. Bedroom 2 opens to the north, the master bedroom to the south and the common bathroom to the west, so no bedroom door faces the living room.',
     f: ['Doors to all 3 rooms', 'Open to the dining', 'Quiet side of the house']},
    {id: 'cbath', n: 'Common bathroom', c: '#dfe5e2', r: [[27.25, 27.75, 32.75, 33.75]], typ: [30, 50], lp: [28.6, 32.3, 2.5], lpw: [28.7, 32.4, 2.4],
     vz: 'West: a good place for a bathroom',
     sp: [28.3, 32, 31.5, 29], d: 'For guests and bedroom 2, off the lobby: a shower with a glass screen, a WC facing north and a basin, with a ventilator on the west wall.',
     f: ['Shower + WC + basin', 'Glass shower screen', 'Door from the lobby']},
    {id: 'bed2', n: 'Bedroom 2', c: '#ebe2d6', r: [[21.25, 14.75, 32.75, 27.25]], typ: [100, 160], lp: [26.6, 16.3, 7.2], lpw: [24.6, 23, 5.6],
     vz: 'North-west: good for children or guests',
     sp: [24, 24, 29, 22], d: 'A queen bed with its head to the south, a wardrobe in the north-west corner and a study desk facing east. A north window beside the desk looks over the car pergola, and a west window onto the side path.',
     f: ['Queen bed 5′ × 6′6″', 'Wardrobe 3′9″', 'Study desk facing east']},
    {id: 'bed1', n: 'Master bedroom', c: '#ebe2d6', r: [[21.25, 34.25, 32.75, 46.25]], typ: [120, 200], lp: [27.4, 36.9, 7], lpw: [27.6, 36.6, 4.4],
     vz: 'South-west: Vastu’s place for the master bedroom',
     sp: [23.6, 36.6, 27.75, 43], d: 'In the south-west corner: a king bed with its head to the south, a wardrobe on the west wall, a dresser and a west window. Its own bathroom opens from the east wall.',
     f: ['King bed 6′ × 6′6″', 'Wardrobe 4′', 'Attached bathroom']},
    {id: 'bath1', n: 'Master bathroom', c: '#dfe5e2', r: [[15.75, 36.75, 20.75, 46.25]], typ: [35, 50], lp: [18.9, 41.5, 3.2], lpw: [18.7, 41.2, 4.4],
     vz: 'South: away from the north-east and the centre',
     sp: [19.25, 40.3, 16.6, 44.6], d: 'A 5′ × 9′6″ bathroom off the master bedroom: the WC and a vanity basin in the dry half, and a glass-screened shower at the far end under a ventilator.',
     f: ['Dry and wet areas', 'Glass shower screen', 'Vanity with mirror']},
    {id: 'stair', n: 'Staircase', lv: 'o', c: '#e2c9a6', r: [[STAIR.x1, STAIR.band[0], STAIR.x0, STAIR.band[1]], STAIR.land[1]], dim: '3′ wide, 16 steps', typ: [40, 80], lp: [9, 12.5, 9], lpw: [9, 12.5, 2.6],
     vz: 'North-east: Vastu prefers this corner light and open, so a stair here is usually avoided',
     sp: [17, 12.55, 4, 12.55], d: 'An open stair at the front, where the tulasi kota used to be, so the roof (or a future first floor) has its own way in without going through the house. It starts on the portico beside the main door and climbs 16 steps east along the front wall to a landing in the north-east corner, which turns over the east path and opens onto the roof. Open stone treads on steel stringers let light through to the living room windows. Steps are 7½″ high and 10″ deep, with a bronze railing and lit treads.',
     f: ['16 steps, 7½″ high', 'Starts from the portico', 'Landing opens onto the roof']},
    {id: 'garden', n: 'Side paths', lv: 'o', c: '#e4dccd', r: [[0, 14, 5, 39], [0, 47, 37, 50], [33.5, 14, 37, 47]], dim: '5′ east, 3′6″ west, 3′ back',
     vz: 'More open space on the north and east than the south and west',
     sp: [35.25, 19, 35.25, 46], d: 'A stone path right round the house: 5′ wide on the east, along the road, 3′6″ on the west and 3′ at the back. At the front the stair landing passes over the east path, two scooters park along it and the utility sits at its south end. The septic tank lies under the west path, and creepers cover the back walls.',
     f: ['Walk right round', 'Scooter parking', 'Wall lights for the evening']},
    {id: 'terrace', n: 'Terrace', lv: 'r', c: '#d8c8b2', r: [[5, 14, 33.5, 47]], dim: '28′6″ × 33′',
     vz: 'Water tank in the south-west, the highest point',
     sp: [24.5, 33, 12, 20, 'r'], d: 'The open roof, reached by the stair from the portico, which lands in the north-east corner. The water tank stands in the south-west corner, the highest point, as Vastu prefers, and the rest is free for drying clothes, plants or a future first floor.',
     f: ['28′6″ × 33′ roof', 'Water tank in the south-west', 'Parapet all round']},
  ];

  // Walls: r = rectangle. o = openings [from, to, kind, sill, head, hinge (0 at from, 1 at to), swing (+1/-1 across the wall)].
  // Kinds: W window, V ventilator, D door, M main door, P pooja double door, O open doorway, S sliding pocket door (hinge = pocket end).
  const WALLS = [
    {r: [5, 14, 33.5, 14.75], ext: 'y0', o: [[7, 10, 'W', 3, 7], [11.5, 14.75, 'W', 3, 7], [15.75, 19.25, 'M', 0, 8, 0, 1], [21.6, 24.6, 'W', 3, 7]]},
    {r: [5, 14.75, 5.75, 46.25], ext: 'x0', o: [[16.25, 19.75, 'W', 3, 7], [29.5, 34, 'W', 3, 7], [40, 43, 'W', 3.6, 7], [43.5, 46, 'D', 0, 7, 1, 1]]},
    {r: [32.75, 14.75, 33.5, 46.25], ext: 'x1', o: [[19.5, 22.5, 'W', 3, 7], [31.25, 33.25, 'V', 5, 7], [40, 44, 'W', 3, 7]]},
    {r: [5, 46.25, 33.5, 47], ext: 'y1', o: [[17.25, 19.25, 'V', 5.5, 7]]},
    // bedroom 2, lobby, common bathroom, master bedroom
    {r: [20.75, 14.75, 21.25, 27.25]},
    {r: [20.75, 27.25, 32.75, 27.75], o: [[22, 25, 'D', 0, 7, 0, -1]]},
    {r: [26.75, 27.75, 27.25, 33.75], o: [[30.75, 33.25, 'D', 0, 7, 1, 1]]},
    {r: [20.75, 33.75, 32.75, 34.25], o: [[22, 25, 'D', 0, 7, 0, 1]]},
    {r: [20.75, 34.25, 21.25, 46.25], o: [[38, 40.5, 'D', 0, 7, 0, -1]]},
    // kitchen and master bathroom behind the dining area
    {r: [5.75, 36.25, 20.75, 36.75], o: [[12, 14.75, 'D', 0, 7, 1, 1]]},
    {r: [15.25, 36.75, 15.75, 46.25]},
  ];

  // Furniture: t type, r footprint, n name shown with its size. rot: turn (radians, anticlockwise on the plan) of the piece about its centre.
  // lv: 'o' outside on the ground, 'r' on the roof.
  const Q = Math.PI / 2;
  const FURN = [
    {t: 'rug', r: [11.25, 19.75, 17.25, 25.25], c: '#c9bea9', n: 'Rug'},
    {t: 'sofa', r: [18, 19.4, 20.75, 25.65], b: 'x1', arm: ['y0', 'y1'], n: '3-seater sofa', sz: '6′3″ × 2′9″'},
    {t: 'coffee', r: [13.25, 21.25, 15.75, 23.75], n: 'Round coffee table'},
    {t: 'tvunit', r: [5.95, 20.5, 7.25, 24.5], rot: Q, n: 'TV unit with 55″ TV', sz: '4′ × 1′3″'},
    {t: 'plant', r: [19.6, 15.2, 20.5, 16.1], n: 'Plant'},
    {t: 'plant', r: [11.15, 15.2, 12.05, 16.1], n: 'Plant'},
    {t: 'plant', r: [6, 14.95, 6.9, 15.85], n: 'Plant'},
    {t: 'dtable', r: [8, 30.25, 14, 33.25], rot: Q, n: 'Dining table, 6 seats', sz: '6′ × 3′'},
    {t: 'console', r: [15.9, 35, 20.6, 36.25], basin: 1, n: 'Crockery unit + wash basin'},
    {t: 'medal', r: [18, 29.25, 20.5, 31.75], n: 'Brass inlay at the centre (Brahmasthan)', sz: '2′6″ round'},
    {t: 'plant', r: [5.95, 35.15, 6.85, 36.05], n: 'Plant'},
    {t: 'counter', r: [5.75, 36.75, 7.75, 43.25], n: 'East counter'},
    {t: 'counter', r: [9.75, 44.25, 12.75, 46.25], n: 'South counter'},
    {t: 'hob', r: [6.05, 37.6, 7.45, 40], n: 'Hob, 4 burners'},
    {t: 'sinkk', r: [6.1, 40.4, 7.5, 42.6], rot: -Q, n: 'Kitchen sink'},
    {t: 'hood', r: [5.75, 37.8, 7.25, 39.8], rot: -Q, n: 'Chimney'},
    {t: 'upper', r: [9.75, 45, 12.75, 46.25], n: 'Upper cabinets'},
    {t: 'fridge', r: [12.95, 44, 15.15, 46.2], n: 'Fridge'},
    {t: 'washer', r: [3, 39.5, 5, 41.5], rot: -Q, lv: 'o', n: 'Washing machine'},
    {t: 'counter', r: [3, 41.5, 5, 43.5], lv: 'o', n: 'Stone wash counter'},
    {t: 'sinkk', r: [3.4, 41.8, 4.8, 43.25], rot: Q, lv: 'o', n: 'Wash sink + tap'},
    {t: 'plant', r: [25.8, 27.85, 26.7, 28.75], n: 'Plant'},
    {t: 'basin', r: [27.35, 27.75, 29.2, 29.3], n: 'Basin'},
    {t: 'shower', r: [29.5, 27.75, 32.75, 30.75], g: [29.42, 27.75, 29.5, 29.9], hd: [32.55, 29.25], n: 'Shower area'},
    {t: 'wc', r: [30.9, 31.4, 32.2, 33.75], o: 'y1', n: 'WC'},
    {t: 'wc', r: [16.4, 36.75, 17.7, 39.1], n: 'WC'},
    {t: 'basin', r: [15.75, 39.9, 17.3, 42.1], o: 'x0', n: 'Vanity basin'},
    {t: 'shower', r: [15.75, 43.25, 20.75, 46.25], g: [15.75, 43.17, 18.6, 43.25], hd: [16, 44.75], n: 'Shower area'},
    {t: 'rug', r: [24.75, 19.25, 32.25, 24.25], c: '#cfc5b4', n: 'Rug'},
    {t: 'bed', r: [26.5, 20.75, 31.5, 27.25], c: '#c8743f', n: 'Queen bed'},
    {t: 'side', r: [25, 25.7, 26.3, 27], n: 'Bedside table'},
    {t: 'side', r: [31.6, 25.7, 32.75, 27], n: 'Bedside table'},
    {t: 'ward', r: [30.75, 14.75, 32.75, 18.5], o: 'x0', nd: 2, n: 'Wardrobe'},
    {t: 'desk', r: [21.25, 15.5, 22.75, 19], o: 'x1', n: 'Study desk'},
    {t: 'chair', r: [22.95, 16.55, 23.95, 17.95], b: 'x1', n: 'Chair'},
    {t: 'rug', r: [22.75, 36.75, 32, 41.25], c: '#cfc5b4', n: 'Rug'},
    {t: 'bed', r: [24.75, 39.75, 30.75, 46.25], c: '#6f7f4f', n: 'King bed'},
    {t: 'side', r: [23.2, 44.75, 24.6, 46.15], n: 'Bedside table'},
    {t: 'side', r: [30.9, 44.75, 32.3, 46.15], n: 'Bedside table'},
    {t: 'ward', r: [30.75, 34.25, 32.75, 38.25], o: 'x0', nd: 2, n: 'Wardrobe'},
    {t: 'desk', r: [21.25, 41.6, 22.75, 44.6], o: 'x1', mir: 1, n: 'Dresser with mirror'},
    {t: 'chair', r: [22.95, 42.4, 23.95, 43.8], b: 'x1', n: 'Stool'},
    {t: 'car', r: [21.75, 2, 36.75, 8], c: '#f1efe9', suv: 1, rot: -Q, lv: 'o', n: 'SUV'},
    {t: 'scooter', r: [.75, 18.2, 2.55, 24.2], c: '#7a2220', lv: 'o', n: 'Scooter'},
    {t: 'scooter', r: [.75, 24.7, 2.55, 30.7], c: '#ebe4d6', lv: 'o', n: 'Scooter'},
    {t: 'tank', r: [28, 41.75, 31.75, 45.5], lv: 'r', n: 'Water tank on a 4′6″ stand'},
    {t: 'plant', r: [31.2, 19.4, 32.2, 20.4], lv: 'r', n: 'Plant'},
    {t: 'plant', r: [6.2, 44.8, 7.2, 45.8], lv: 'r', n: 'Plant'},
  ];

  const area = rm => rm.a || rm.r.reduce((s, q) => s + (q[2] - q[0]) * (q[3] - q[1]), 0);
  const box = rm => rm.sz || rm.r[0];
  const dims = rm => { if (rm.dim) return rm.dim; const b = box(rm); return ft(b[2] - b[0]) + ' × ' + ft(b[3] - b[1]); };
  const inR = (q, x, y) => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3];
  const byId = Object.fromEntries(ROOMS.map(r => [r.id, r]));
  // on the steps or the landing (when above the ground there), else the roof, else whichever room the spot is in
  const onStair = (x, y) => (y > STAIR.band[0] && y < STAIR.band[1] && x > Math.min(STAIR.x0, STAIR.x1) && x < Math.max(STAIR.x0, STAIR.x1)) || STAIR.land.some(q => inR(q, x, y));
  const roomAt = (x, y, h) => {
    if (onStair(x, y) && (h === undefined || h > FZ + .3)) return 'stair';
    if (h !== undefined && h > CZ - .8) return byId.terrace.r.some(q => inR(q, x, y)) ? 'terrace' : null;
    for (const rm of ROOMS) if (rm.lv !== 'r' && rm.id !== 'stair' && rm.r.some(q => inR(q, x, y))) return rm.id;
    return null;
  };
  // the piece as built before its turn: a quarter turn swaps its width and depth about the centre
  const unturned = f => {
    const [x0, y0, x1, y1] = f.r;
    if (!f.rot || Math.abs(Math.sin(f.rot)) < .5) return f.r;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, d = y1 - y0;
    return [cx - d / 2, cy - w / 2, cx + d / 2, cy + w / 2];
  };
  const totals = (() => {
    const plot = PW * PD, built = (HOUSE[2] - HOUSE[0]) * (HOUSE[3] - HOUSE[1]);
    const carpet = ROOMS.filter(r => !r.lv).reduce((s, r) => s + area(r), 0);
    return {plot, built, open: plot - built, carpet, walls: built - carpet};
  })();

  return {PW, PD, FZ, CZ, CEIL, HOUSE, BEDS, STAIR, PORT, PERG, GATE, SUMP, SEPTIC, SHADE, ROOMS, WALLS, FURN, ft, area, box, dims, inR, byId, roomAt, unturned, totals};
})();
