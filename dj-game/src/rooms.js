// The eight rooms of the climb. Sizes are in metres, seen from behind the decks.
//  dim   half width, ceiling (0 = open sky), back wall z
//  sign  the lit sign: centre x, centre y, half width, half height
//  eye   height of your eyes, distance behind the booth, tilt
//  crowd rows, first row z, gap between rows, half width at front and back, people per metre
//  rig   moving lights, height, length of beam, brightness (negative height: from the ground up)
const ROOMS = [
  { id: 'bedroom', name: 'The bedroom', line: 'Three friends, one lamp, nobody to impress.', cap: 'Bedroom', people: 'friends', dim: [2.7, 2.55, -4.7], sign: [0.95, 1.98, 0.95, 0.148], eye: [1.74, 1.35, -0.07], size: 0.8, rig: [0, 2.4, 2, 0], air: 0.03,
    spots: [[-1.25, -2.5, 0.1], [-0.35, -3.1, 0.62], [1.15, -2.7, 0.35]] },
  { id: 'party', name: 'House party', line: 'Someone moved the sofa. The kitchen is louder than you.', cap: 'House party', people: 'guests', dim: [4.2, 2.8, -8.2], sign: [1.35, 2.3, 1.5, 0.234], eye: [1.86, 1.5, -0.07], size: 0.82, rig: [4, 2.7, 3.2, 0.55], air: 0.05, crowd: [7, -1.5, 0.85, 2.6, 3.7, 1.05] },
  { id: 'bar', name: 'The back bar', line: 'Sixty regulars. They came to talk. Change that.', cap: 'Back bar', people: 'regulars', dim: [5.4, 3.3, -12.5], sign: [0, 2.86, 2.1, 0.328], eye: [2.05, 1.7, -0.075], size: 0.88, rig: [6, 3.2, 4, 0.6], air: 0.05, crowd: [10, -1.3, 0.92, 4, 5, 0.85] },
  { id: 'rooftop', name: 'Rooftop at sunset', line: 'Golden hour. Long, warm blends and no sudden moves.', cap: 'Rooftop', people: 'people', dim: [8.5, 0, -17], sign: [0, 1.95, 3, 0.47], eye: [2.45, 2, -0.085], size: 0.95, rig: [6, 5.2, 6, 0.3], air: 0.02, sun: [1, 0.5, 0.26], crowd: [16, -0.9, 0.95, 6, 8, 0.8] },
  { id: 'basement', name: 'The basement', line: 'Low ceiling, no windows, sweat on the walls.', cap: 'Basement', people: 'heads', dim: [7.4, 3.5, -20], sign: [0, 2.9, 2.9, 0.453], eye: [2.35, 2, -0.09], size: 0.98, rig: [12, 3.4, 4.6, 0.9], air: 0.055, crowd: [21, -0.7, 0.85, 5.6, 7, 1.12] },
  { id: 'warehouse', name: 'The warehouse', line: 'Nine hundred people and a sound system with its own truck.', cap: 'Warehouse', people: 'ravers', dim: [15, 7.6, -36], sign: [0, 5.47, 11, 1.72], eye: [2.85, 2.2, -0.115], size: 1.02, rig: [16, 7.3, 9.5, 1], air: 0.036, crowd: [31, -0.7, 0.98, 6.5, 14.2, 1.15] },
  { id: 'beach', name: 'Sunrise on the beach', line: 'They danced all night. Bring them into the morning.', cap: 'Beach', people: 'dancers', dim: [30, 0, -44], sign: [0, 6.6, 6.4, 1], eye: [3.3, 2.4, -0.1], size: 1.02, rig: [10, -0.5, 17, 0.28], air: 0.012, sun: [1, 0.62, 0.42], crowd: [40, -0.7, 0.98, 8, 26, 0.92] },
  { id: 'mainstage', name: 'Main stage', line: 'Twenty thousand. Every one of them heard that last mix.', cap: 'Main stage', people: 'people', dim: [46, 0, -72], sign: [0, 13.5, 14, 2.19], eye: [4.4, 2.8, -0.105], size: 1.04, rig: [22, -0.4, 34, 0.75], air: 0.014, sun: [0.1, 0.12, 0.24], crowd: [50, -0.6, 0.98, 10, 38, 0.92] },
];
