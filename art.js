'use strict';
// Hand-painted atlas generated locally. Tiles are sampled with nearest filtering.
function poly(g, col, ...p) {
  // The HUD layer takes no anti-aliasing: see pixels.js.
  if (g.hard) return hardPoly(g, col, p);
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
}
function rect(g, col, ...p) {
  if (g.hard) return hardRect(g, col, ...p);
  g.fillStyle = col;
  g.fillRect(...p);
}
function label(g, str, x, y, w, h, col, italic = false) {
  g.save();
  g.textAlign = 'left';
  g.fillStyle = col;
  g.font = (italic ? 'italic ' : '') + '1000 100px Arial, sans-serif';
  g.translate(x, y);
  g.scale(w / g.measureText(str).width, h / 73);
  g.fillText(str, 0, 0);
  g.restore();
}
function skyArt(reg = regions[0]) {
  const g = canvas(1280, 150),
    r = randomStream(175),
    look = reg.sky;
  const grad = g.createLinearGradient(0, 0, 0, 94);
  grad.addColorStop(0, look.stops[0]);
  grad.addColorStop(0.52, look.stops[1]);
  grad.addColorStop(1, look.stops[2]);
  rect(g, grad, 0, 0, 1280, 150);
  for (let i = 0; i < look.clouds; i++) {
    const x = r() * 1280,
      y = 28 + r() * 55,
      size = 8 + r() * 25;
    for (let j = 0; j < 20; j++) {
      const dx = (r() - 0.5) * size * 4,
        h = (1 - abs(dx) / (size * 2)) * (0.2 + 0.65 * r()) * size;
      for (const off of [-1280, 0, 1280]) {
        const left = floor(off + x + dx),
          w = 3 + floor(r() * size * 0.9);
        rect(g, look.cloud[0], left, floor(y - h), w, 1 + floor(h));
        rect(g, look.cloud[1], left, floor(y - h) - 1, w, 1 + floor(h * 0.6));
      }
    }
  }
  if (look.sea) {
    rect(g, look.sea[0], 0, 86, 1280, 64);
    for (let i = 0; i < 260; i++) rect(g, look.sea[1], floor(r() * 1280), 87 + floor(r() * r() * 14), 2 + floor(r() * 9), 1);
  }
  for (const [k, col] of look.hills.entries()) {
    for (let x = 0; x < 1280; x++) {
      const t = (x * TAU) / 1280;
      let y = 79 + 6 * k + sin(t * 7 + k * 17) * 5 + 3 * sin(t * 16 + k) + sin(t * 44) * 1.2 - r() * 2;
      if (look.peaks) {
        // Saw-toothed granite ridges, high inland and dipping below the
        // sea horizon where the coast opens up.
        const inland = 0.5 + 0.5 * sin(t * 2 + 0.6 + k * 0.5);
        y += 22 * (1 - inland) - inland * (16 * abs(sin(t * 9 + k * 3)) + 7 * abs(sin(t * 23 + k * 5)) - 6);
      }
      rect(g, col, x, floor(y), 1, 80);
    }
  }
  return g.canvas;
}
function makeAtlas() {
  // Sixteen tiles across, sixteen down.
  const sheet = canvas(4096, 4096),
    r = randomStream(206);
  const white = '#fffdf3',
    navy = '#102344',
    red = '#ee2025',
    yellow = '#ffda1d';
  function tile(id, size, paint) {
    const g = canvas(size, size);
    paint(g);
    sheet.imageSmoothingEnabled = false;
    sheet.drawImage(g.canvas, (id % 16) * 256, floor(id / 16) * 256, 256, 256);
  }
  tile(0, 1, (g) => rect(g, 'white', 0, 0, 1, 1));
  tile(1, 128, (g) => {
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const a = abs(x - 64) + sin((y * TAU) / 128) * 1.3;
        const worn = Math.exp(-(((a - 14) / 6) ** 2)) + Math.exp(-(((a - 41) / 6) ** 2));
        const n = floor(
          32 * r() + 7 * sin(x * 3) + 8 * sin(x * 0.25) - 22 * worn - 32 * max(0, (a - 54) / 10),
        );
        rect(g, 'rgb(' + (185 + n) + ',' + (139 + n) + ',' + (90 + n) + ')', x, y, 1, 1);
      }
    for (let i = 0; i < 1250; i++) {
      const x = floor(r() * 128),
        y = floor(r() * 128);
      rect(g, r() < 0.5 ? '#926238' : '#ebc491', x, y, r() < 0.2 ? 2 : 1, 1);
    }
  });
  tile(2, 64, (g) => {
    rect(g, '#91a449', 0, 0, 64, 64);
    for (let i = 0; i < 1800; i++)
      rect(
        g,
        ['#839846', '#698039', '#a4af4c', '#b2b950', '#596c34'][floor(r() * 5)],
        floor(r() * 64),
        floor(r() * 64),
        1 + floor(r() * 4),
        1 + floor(r() * 3),
      );
  });
  for (let k = 0; k < 4; k++)
    tile(3 + k, 128, (g) => {
      rect(g, '#443531', 61, 30, 6, 98);
      rect(g, '#75503c', 61, 62, 2, 65);
      const colors =
        k % 2
          ? ['#102f29', '#19412c', '#34592c', '#607936', '#859537']
          : ['#102d29', '#144638', '#26604a', '#467447', '#6f9043'];
      for (let y = 103; y > 0; y -= 4) {
        const size = (5 + y * (k < 2 ? 0.49 : 0.33)) * (0.68 + 0.37 * r());
        for (const s of [-1, 1]) {
          const w = s * size * (0.6 + 0.4 * r());
          poly(g, colors[0], 64, y - 13, 64 + w, y + 8, 64, y + 3);
          for (let i = 0; i < 44; i++) {
            const a = r(),
              x = 64 + w * a,
              j = y + (a - 0.6) * 15 + r() * 8;
            rect(
              g,
              colors[floor(r() * 2) + (s < 0 ? 1 : 0) + (i > 33 ? 1 : 0)],
              floor(x),
              floor(j) - 4,
              2 + floor(5 * r()),
              2 + floor(7 * r()),
            );
          }
        }
      }
    });
  tile(7, 64, (g) => {
    for (let i = 0; i < 120; i++) {
      const x = floor(r() * 64),
        h = floor(10 + r() * 54);
      poly(
        g,
        ['#728335', '#9eab43', '#ccba4d', '#606e2a'][i % 4],
        x,
        64,
        x + 4,
        64,
        x + floor(10 * r()) - 5,
        64 - h,
      );
    }
  });
  // Silver 206. Paint the markings directly on the panel textures so they
  // follow the curved mesh and stay attached as the vertices snap to pixels.
  const metal = (g, ...stops) => {
    const gradient = g.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([at, c]) => gradient.addColorStop(at, c));
    rect(g, gradient, 0, 0, 256, 256);
  };
  function michelin(g, x, y, w, h) {
    rect(g, '#172039', x, y, w, h);
    label(g, 'MICHELIN', x + 2, y + h * 0.81, w - 4, h * 0.63, white, true);
  }
  function plate(g, x, y, w, h) {
    rect(g, '#282838', x - 3, y - 5, w + 6, h + 9);
    rect(g, '#1863b2', x, y, w, h);
    rect(g, '#edeada', x + 0.087 * w, y, w * 0.826, h);
    label(g, 'BW 274 HX', x + 0.11 * w, y + 0.83 * h, w * 0.78, h * 0.68, '#151826');
  }
  tile(8, 256, (g) => {
    metal(g, [0, '#080e1a'], [0.47, '#172439'], [0.62, '#334664'], [1, '#101722']);
    poly(g, '#223456', 0, 101, 171, 139, 256, 99, 256, 144, 0, 157);
    for (let i = 40; i < 240; i += 26) rect(g, '#1a2435', 0, i, 256, 2);
    poly(g, '#080e18', 119, 247, 126, 230, 193, 206, 196, 211);
    rect(g, '#08101b', 0, 248, 256, 8);
  });
  for (const on of [false, true])
    tile(on ? 17 : 9, 256, (g) => {
      metal(g, [0, '#f3f6fe'], [0.25, '#adb5c2'], [0.48, '#8990a1'], [0.86, '#686d7a'], [1, '#494c59']);
      label(g, 'ROYALTECH', 88, 55, 80, 30, '#187bbb', true);
      for (let i = 0; i < 2; i++) {
        g.save();
        if (i) {
          g.translate(256, 0);
          g.scale(-1, 1);
        }

        poly(g, '#5b5c6e', 67, 71, 68, 70, 80, 256, 78, 256);
        // Entire lens wraps onto the side return of the hatch.
        poly(g, '#491222', 0, 23, 21, 15, 43, 23, 53, 43, 58, 77, 62, 151, 57, 161, 22, 141, 7, 111, 0, 70);
        poly(g, '#c40d1a', 0, 31, 20, 20, 43, 29, 53, 57, 57, 96, 59, 149, 24, 132, 7, 103, 0, 66);
        poly(g, '#f33838', 2, 45, 16, 30, 42, 37, 48, 53, 18, 46);
        poly(g, on ? '#ff7935' : '#e52a1c', 10, 81, 53, 90, 59, 149, 24, 132, 11, 106);
        poly(g, on ? '#fff4a8' : '#ff6238', 14, 100, 55, 109, 58, 134, 25, 124);
        g.restore();
      }
      label(g, '206', 63, 49, 21, 30, red, true);
      label(g, '206', 172, 49, 21, 30, red, true);
      poly(g, '#383a45', 77, 115, 85, 87, 171, 87, 179, 115);
      rect(g, white, 125, 92, 6, 12);
      plate(g, 84, 119, 88, 103);
    });
  for (const right of [false, true])
    tile(right ? 18 : 10, 256, (g) => {
      metal(
        g,
        [0, '#b3baca'],
        [0.16, '#e1e3e7'],
        [0.46, '#9499a2'],
        [0.62, '#696b76'],
        [0.64, '#afb0ba'],
        [0.95, '#61606a'],
        [1, '#333541'],
      );
      const x = right ? 12 : 178;
      rect(g, white, x, 10, 66, 167);
      rect(g, '#20519e', x, 10, 66, 43);
      label(g, 'RALLY GREECE', x + 3, 41, 60, 21, white, true);
      label(g, '3', x + 15, 158, 37, 88, '#131622');
      const door = right ? 78 : 75;
      rect(g, '#111728', door, 10, 103, 35);
      label(g, 'PlayStation.2', door + 2, 37, 99, 19, white, true);
      poly(g, '#293b72', 101, 88, 147, 59, 154, 124, 111, 148);
      label(g, 'McArthur', 109, 104, 39, 14, white, true);
      rect(g, '#ce2e20', 107, 115, 53, 21);
      label(g, 'Designer Outlets', 108, 130, 50, 10, white);
      label(g, 'Oldrati', right ? 161 : 5, 204, 86, 37, '#e74b0e', true);
      rect(g, '#3b3d47', right ? 192 : 62, 0, 2, 217);
      michelin(g, right ? 12 : 166, 216, 78, 28);
    });
  tile(15, 256, (g) => {
    metal(
      g,
      [0, '#777e8d'],
      [0.11, '#e3e6ee'],
      [0.24, '#9197a4'],
      [0.56, '#545863'],
      [0.77, '#3b3d46'],
      [0.82, '#a4a8b2'],
      [1, '#51535e'],
    );
    michelin(g, 7, 61, 48, 42);
    michelin(g, 201, 61, 48, 42);
    label(g, 'F.P.F. sport', 104, 107, 48, 23, '#d9dce6', true);
    rect(g, '#291923', 115, 138, 26, 38);
    rect(g, '#c6121a', 118, 143, 20, 28);
    rect(g, '#fc4522', 119, 145, 16, 9);
  });
  tile(19, 256, (g) => {
    metal(g, [0, '#dfe7ef'], [0.16, '#8e98ab'], [0.34, '#5c687b'], [1, '#151d2a']);
    label(g, 'PEUGEOT SPORT', 38, 35, 180, 22, '#db3544', true);
    for (const x of [25, 139]) {
      poly(g, '#1a2030', x, 220, x + 4, 145, x + 26, 109, x + 48, 117, x + 63, 155, x + 70, 226);
      rect(g, '#353848', x + 12, 143, 39, 36);
      poly(g, '#080f1c', x + 13, 154, x + 51, 153, x + 51, 179, x + 12, 172);
      poly(g, '#141821', x - 13, 192, x - 14, 185, x + 81, 232, x + 84, 242);
    }
  });
  tile(20, 256, (g) => {
    metal(g, [0, '#e4e9f4'], [0.41, '#c2c8d6'], [1, '#888f9e']);
    for (let i = 0; i < 3; i++) rect(g, '#232431', 183 + 10 * i, 28, 6, 40);
    poly(g, '#222332', 39, 30, 70, 29, 66, 72);
    poly(g, '#2362b0', 91, 48, 155, 48, 163, 86, 81, 86);
    label(g, 'GREECE', 92, 77, 59, 19, white, true);
    rect(g, '#696e76', 86, 97, 84, 5);
    rect(g, red, 64, 114, 128, 63);
    label(g, 'TOTAL', 69, 164, 118, 36, white, true);
    for (let i = 0; i < 2; i++) {
      g.save();
      if (i) {
        g.translate(256, 0);
        g.scale(-1, 1);
      }
      poly(g, '#353849', 8, 117, 15, 108, 32, 118, 85, 242, 73, 253, 26, 246, 11, 209);
      poly(g, '#b3c9df', 11, 121, 17, 115, 32, 128, 79, 240, 40, 232, 18, 211);
      poly(g, '#fdf7e4', 15, 136, 35, 150, 62, 221, 31, 214, 21, 191);
      rect(g, '#ffec9e', 26, 156, 15, 49);
      g.restore();
    }
  });
  tile(21, 256, (g) => {
    metal(
      g,
      [0, '#555969'],
      [0.16, '#85899a'],
      [0.25, '#d8dfe9'],
      [0.4, '#757d89'],
      [0.81, '#545764'],
      [1, '#252938'],
    );
    poly(g, '#080e18', 76, 0, 180, 0, 174, 31, 82, 31);
    poly(g, '#030815', 47, 100, 209, 100, 199, 164, 177, 212, 79, 212, 57, 164);
    rect(g, '#232537', 73, 115, 110, 76);
    for (let x = 74; x < 183; x += 7) rect(g, '#131628', x, 115, 2, 76);
    michelin(g, 4, 91, 41, 29);
    michelin(g, 211, 91, 41, 29);
    label(g, 'F.P.F. sport', 95, 82, 66, 23, '#273859', true);
    plate(g, 104, 215, 48, 34);
    for (const x of [12, 213]) {
      rect(g, red, x, 32, 32, 24);
      label(g, 'TOTAL', x + 2, 52, 28, 14, white);
      label(g, '>>>', x, 199, 30, 53, '#e8ae0a', true);
    }
  });
  tile(22, 256, (g) => {
    metal(g, [0, '#6a7283'], [0.31, '#3d424e'], [1, '#272932']);
    label(g, 'RICAMBI ORIGINALI PEUGEOT', 22, 202, 212, 152, '#e8ebee');
  });
  tile(23, 128, (g) => {
    function disc(x, y, r, c) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
    disc(64, 64, 66, '#151721');
    disc(64, 64, 59, '#262732');
    disc(64, 64, 49, '#13141e');
    disc(64, 64, 43, '#dadce1');
    disc(64, 64, 39, '#9b9ea8');
    for (let k = 0; k < 14; k++)
      disc(64 + 31 * sin((k * TAU) / 14), 64 + 31 * cos((k * TAU) / 14), 5, '#242630');
    disc(64, 64, 22, '#c6c7cb');
    disc(64, 64, 9, '#3a3941');
    for (let k = 0; k < 5; k++)
      disc(64 + 15 * sin((k * TAU) / 5), 64 + 15 * cos((k * TAU) / 5), 3, '#45404a');
    label(g, 'MICHELIN', 40, 16, 48, 7, '#8ca1c6', true);
  });
  tile(24, 128, (g) => {
    metal(g, [0, '#1d2937'], [0.35, '#3a4b67'], [0.6, '#101621'], [1, '#060910']);
    for (const y of [42, 73]) {
      rect(g, '#32a475', 13, y, 6, 15);
      rect(g, white, 19, y, 6, 15);
      rect(g, red, 25, y, 6, 15);
      label(g, y === 42 ? 'A. BLUETAMERACING' : 'A. LEBERTRE', 35, y + 14, 81, 14, white, true);
    }
  });
  tile(25, 128, (g) => {
    label(g, '206', 4, 90, 116, 72, '#fff', true);
    label(g, '206', 7, 84, 108, 60, '#d63532', true);
    label(g, 'jolly motor', 8, 116, 108, 22, '#f9f8ec', true);
  });
  tile(26, 128, (g) => {
    poly(g, '#101623', 2, 5, 126, 5, 106, 108, 64, 126, 22, 108);
    poly(
      g,
      '#dee3ed',
      31,
      28,
      63,
      12,
      81,
      18,
      79,
      31,
      96,
      55,
      80,
      74,
      95,
      98,
      78,
      100,
      61,
      72,
      48,
      100,
      28,
      100,
      52,
      63,
      28,
      52,
      27,
      42,
      60,
      48,
      54,
      30,
      33,
      37,
    );
  });
  tile(27, 128, (g) => {
    rect(g, '#f5fff3', 0, 0, 128, 128);
    rect(g, '#68bd7a', 4, 7, 120, 114);
    label(g, 'CORALBA', 10, 95, 106, 61, '#183627', true);
  });
  tile(11, 128, (g) => {
    rect(g, red, 0, 0, 128, 128);
    rect(g, '#91162a', 0, 96, 128, 32);
    label(g, 'VITESSE', 9, 79, 107, 55, white, true);
  });
  tile(12, 128, (g) => {
    rect(g, white, 0, 0, 128, 128);
    rect(g, '#16478d', 34, 0, 20, 128);
    rect(g, '#16478d', 0, 48, 128, 31);
  });
  tile(13, 256, (g) => {
    rect(g, navy, 0, 0, 256, 256);
    label(g, 'RALLYE', 15, 182, 155, 111, white, true);
    label(g, '98', 175, 182, 64, 111, yellow, true);
    rect(g, red, 0, 211, 256, 12);
  });
  tile(14, 64, (g) => {
    rect(g, '#202330', 0, 0, 64, 64);
    poly(g, yellow, 4, 0, 30, 0, 60, 32, 30, 64, 4, 64, 34, 32);
  });
  tile(16, 128, (g) => {
    rect(g, '#a33125', 0, 0, 128, 128);
    for (let i = 0; i < 128; i += 6) rect(g, '#752824', i, 0, 2, 128);
    for (const i of [6, 88]) {
      rect(g, '#fff5cd', i, 32, 33, 49);
      rect(g, '#364354', i + 3, 35, 27, 43);
      rect(g, white, i + 15, 32, 3, 49);
      rect(g, white, i, 55, 33, 3);
    }
  });
  for (const id of [28, 29])
    tile(id, 256, (g) => {
      rect(g, '#0e203d', 0, 0, 256, 256);
      for (const x of [0, 196])
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 3; j++) rect(g, (i + j) % 2 ? '#101d37' : white, x + 20 * j, i * 51, 20, 52);
      rect(g, id === 28 ? red : yellow, 60, 0, 136, 28);
      label(g, id === 28 ? 'START' : 'FINISH', 68, 190, 115, 123, white, true);
    });
  tile(30, 128, (g) => {
    rect(g, '#a68a65', 0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      rect(g, i % 3 ? '#7d604a' : '#6b5444', 0, i * 8, 128, 2);
      for (let j = 0; j < 12; j++) rect(g, '#93785a', r() * 128, i * 8 + 2 + r() * 5, r() * 28, 1);
    }
    for (const x of [12, 109]) rect(g, '#574939', x, 0, 7, 128);
  });
  for (const id of [31, 32])
    tile(id, 128, (g) => {
      rect(g, id === 31 ? white : yellow, 0, 0, 128, 128);
      rect(g, '#192138', 4, 6, 120, 116);
      label(g, id === 31 ? '100' : '50', 11, 97, 103, 67, id === 31 ? white : yellow, true);
    });
  deltaPaint(tile);
  spectatorArt(tile);
  for (let i = 0; i < 4; i++)
    tile(55 + i, 16, (g) => {
      for (let x = 0; x < 16; x++)
        for (let y = 0; y < 16; y++) {
          const radius = hypot(x - 7.5, y - 7.5);
          if (r() < (1 - radius / 8) * (0.84 - i * 0.22)) rect(g, white, x, y, 1, 1);
        }
    });
  imprezaPaint(tile);
  lancerPaint(tile);
  celicaPaint(tile);
  t16Paint(tile);
  jdmPaint(tile);
  sceneryArt(tile, regions[0]);
  return sheet.canvas;
}

// Cutout fans in winter jackets. Faces, raised arms and cameras read
// as single pixels from the driving camera.
function spectatorArt(tile) {
  for (let i = 0; i < 8; i++)
    tile(47 + i, 32, (g) => {
      const coat = ['#f34c25', '#214cb3', '#fccc25', '#23896e', '#c8243e', '#dcdde4', '#2855ac', '#f68212'][
        i
      ];
      const skin = i % 3 ? '#ffc18a' : '#b26f4c',
        dark = '#191629',
        pants = i % 2 ? '#283355' : '#202235';
      const box = (x, y, w, h, c) => rect(g, c, x, y, w, h);
      box(11, 17, 10, 5, pants);
      for (const k of [10, 17]) {
        box(k, 20, 5, 11, pants);
        box(k, 22, 2, 8, '#465079');
        box(k - 1, 30, 7, 2, dark);
      }
      box(10, 9, 12, 10, dark);
      box(11, 8, 10, 10, coat);
      box(15, 9, 1, 8, dark);
      box(11, 16, 10, 1, '#ffffffaa');
      box(13, 2, 6, 6, dark);
      box(14, 3, 5, 5, skin);
      box(14, 4, 5, 1, dark);
      box(13, 1, 6, 2, coat);
      box(13, 2, 9, 1, i % 2 ? dark : '#ffdf4a');
      for (const side of [-1, 1]) {
        const x = side < 0 ? 7 : 21;
        if (i === 5 || i === 0) {
          box(x, 9, 4, 5, coat);
          box(x, 6, 4, 5, skin);
          box(10, 4, 12, 4, dark);
          box(14, 3, 5, 6, '#424b65');
          box(15, 4, 3, 4, '#101324');
          box(16, 4, 1, 1, '#cbf3ff');
        } else if (i === 7) {
          box(x, 9, 4, 9, dark);
          box(x, 17, 4, 3, skin);
          box(11, 12, 10, 2, '#f8ff66');
          box(11, 15, 10, 2, '#f8ff66');
        } else if (i % 2 || side > 0) {
          box(x, 7, 4, 6, coat);
          box(x + side * 3, 4, 4, 6, coat);
          box(x + side * 3, 1, 3, 4, skin);
        } else {
          box(x, 9, 4, 8, coat);
          box(x, 17, 3, 3, skin);
        }
      }
    });
}

// Other locations repaint the road, ground, tree and verge tiles over a copy
// of the Finnish sheet. Everything else in the atlas is shared.
const regionSheets = new Map();
function regionAtlas(base, reg) {
  if (!reg.art && !reg.look) return base;
  if (regionSheets.has(reg.id)) return regionSheets.get(reg.id);
  const sheet = canvas(4096, 4096),
    r = randomStream(1998 + reg.salt);
  sheet.drawImage(base, 0, 0);
  sheet.imageSmoothingEnabled = false;
  function tile(id, size, paint) {
    const g = canvas(size, size);
    paint(g);
    sheet.clearRect((id % 16) * 256, floor(id / 16) * 256, 256, 256);
    sheet.drawImage(g.canvas, (id % 16) * 256, floor(id / 16) * 256, 256, 256);
  }
  if (reg.look) {
    paintLook(tile, r, reg.look);
    sceneryArt(tile, reg);
    regionSheets.set(reg.id, sheet.canvas);
    return sheet.canvas;
  }
  const snow = reg.art === 'snow';
  const pick = (list) => list[floor(r() * list.length)];
  // Road: two worn tyre lines on a loose surface.
  tile(1, 128, (g) => {
    const [cr, cg, cb] = snow ? [226, 233, 241] : [201, 128, 78];
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const a = abs(x - 64) + sin((y * TAU) / 128) * 1.3;
        const worn = Math.exp(-(((a - 14) / 6) ** 2)) + Math.exp(-(((a - 41) / 6) ** 2));
        const n = snow
          ? floor(14 * r() + 3 * sin(x * 0.25) - 30 * worn + 10 * max(0, (a - 54) / 10))
          : floor(30 * r() + 7 * sin(x * 3) + 8 * sin(x * 0.25) - 24 * worn - 26 * max(0, (a - 54) / 10));
        rect(g, 'rgb(' + (cr + n) + ',' + (cg + n * (snow ? 0.9 : 1)) + ',' + (cb + n * (snow ? 0.7 : 1)) + ')', x, y, 1, 1);
      }
    for (let i = 0; i < (snow ? 500 : 1250); i++)
      rect(
        g,
        snow ? pick(['#ffffff', '#b9c8d8', '#a7947f']) : pick(['#8d4f2c', '#e9a878', '#6e4a36']),
        floor(r() * 128),
        floor(r() * 128),
        r() < 0.2 ? 2 : 1,
        1,
      );
  });
  tile(2, 64, (g) => {
    rect(g, snow ? '#f1f5f9' : '#c9a659', 0, 0, 64, 64);
    const dabs = snow
      ? ['#ffffff', '#e3eaf2', '#d5e0ec', '#ffffff', '#c9d6e4']
      : ['#b8964c', '#d8b866', '#a88442', '#e2c877', '#8f7a3c'];
    for (let i = 0; i < (snow ? 700 : 1800); i++)
      rect(g, pick(dabs), floor(r() * 64), floor(r() * 64), 1 + floor(r() * 4), 1 + floor(r() * 3));
  });
  for (let k = 0; k < 4; k++)
    tile(3 + k, 128, (g) => {
      if (snow) {
        // Snow sits on the upper side of every bough.
        rect(g, '#443531', 61, 30, 6, 98);
        rect(g, '#75503c', 61, 62, 2, 65);
        const colors = k % 2 ? ['#12302b', '#1d4632', '#3f6a45'] : ['#112e2a', '#17493b', '#2f6a53'];
        for (let y = 103; y > 0; y -= 4) {
          const size = (5 + y * (k < 2 ? 0.49 : 0.33)) * (0.68 + 0.37 * r());
          for (const s of [-1, 1]) {
            const w = s * size * (0.6 + 0.4 * r());
            poly(g, colors[0], 64, y - 13, 64 + w, y + 8, 64, y + 3);
            for (let i = 0; i < 44; i++) {
              const a = r(),
                x = 64 + w * a,
                j = y + (a - 0.6) * 15 + r() * 8;
              rect(
                g,
                i > 27 ? (r() < 0.75 ? '#ffffff' : '#d5e2ee') : colors[floor(r() * 3)],
                floor(x),
                floor(j) - (i > 27 ? 8 : 4),
                2 + floor(5 * r()),
                i > 27 ? 2 + floor(3 * r()) : 2 + floor(7 * r()),
              );
            }
          }
        }
        return;
      }
      // Acacia: forked trunk under a flat, layered crown.
      const lean = (k - 1.5) * 5;
      poly(g, '#4a3526', 60, 128, 68, 128, 66 + lean, 62, 61 + lean, 62);
      for (const s of [-1, 1]) {
        const reach = 26 + r() * 20;
        poly(g, '#4a3526', 62 + lean, 70, 66 + lean, 66, 64 + lean + s * reach, 34, 62 + lean + s * reach, 36);
        poly(g, '#6b4a34', 63 + lean, 66, 65 + lean, 64, 64 + lean + s * reach * 0.5, 44, 63 + lean + s * reach * 0.5, 46);
      }
      const leaves = k % 2 ? ['#34451d', '#4f6126', '#6f7c2e', '#93963c'] : ['#3b4a20', '#5a6a2a', '#7c8433', '#a5a144'];
      for (let layer = 0; layer < 3; layer++) {
        const cy = 36 - layer * 8,
          half = 60 - layer * 9;
        for (let i = 0; i < 230; i++) {
          const a = r() * 2 - 1,
            x = 64 + lean * 0.6 + a * half,
            rise = Math.sqrt(1 - a * a) * (7 + r() * 3),
            y = cy - rise * r() + 3;
          rect(g, leaves[min(3, layer + floor(r() * 2))], floor(x) - 2, floor(y) - 2, 3 + floor(5 * r()), 2 + floor(3 * r()));
        }
      }
    });
  tile(7, 64, (g) => {
    if (snow) {
      // Clumps of ploughed snow along the verge.
      for (let i = 0; i < 26; i++) {
        const x = floor(r() * 64),
          w = 6 + floor(r() * 12),
          h = 8 + floor(r() * 26);
        for (let j = 0; j < h; j += 2) {
          const half = w * Math.sqrt(1 - (j / h) ** 2) * 0.5;
          rect(g, j > h * 0.55 ? '#ffffff' : pick(['#e4ecf4', '#d3dfeb']), floor(x - half), 62 - j, max(1, floor(half * 2)), 2);
        }
      }
      return;
    }
    for (let i = 0; i < 120; i++) {
      const x = floor(r() * 64),
        h = floor(10 + r() * 54);
      poly(g, ['#b39a45', '#d9c261', '#e8d27a', '#8d7a35'][i % 4], x, 64, x + 4, 64, x + floor(10 * r()) - 5, 64 - h);
    }
  });
  // National flag on the poles at the start.
  tile(12, 128, (g) => {
    if (snow) {
      rect(g, '#1a5ea8', 0, 0, 128, 128);
      rect(g, '#ffd21f', 34, 0, 20, 128);
      rect(g, '#ffd21f', 0, 50, 128, 28);
      return;
    }
    rect(g, '#17171c', 0, 0, 128, 43);
    rect(g, '#c8202c', 0, 43, 128, 42);
    rect(g, '#1f7a3d', 0, 85, 128, 43);
    rect(g, '#fffdf3', 0, 37, 128, 6);
    rect(g, '#fffdf3', 0, 85, 128, 6);
    g.fillStyle = '#c8202c';
    g.beginPath();
    g.ellipse(64, 64, 15, 34, 0, 0, TAU);
    g.fill();
    rect(g, '#17171c', 62, 34, 4, 60);
  });
  sceneryArt(tile, reg);
  regionSheets.set(reg.id, sheet.canvas);
  return sheet.canvas;
}

// Tarmac, mud and Mediterranean scenery, described by a location's `look`.
function paintLook(tile, r, look) {
  const pick = (list) => list[floor(r() * list.length)];
  tile(1, 128, (g) => {
    const [cr, cg, cb] = look.road;
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const a = abs(x - 64) + sin((y * TAU) / 128) * 1.3;
        const worn = Math.exp(-(((a - 14) / 6) ** 2)) + Math.exp(-(((a - 41) / 6) ** 2));
        // Tarmac polishes pale where tyres run. Mud is cut into dark ruts.
        const n = look.tarmac
          ? floor(16 * r() + 4 * sin(x * 0.7 + y * 0.31) + 9 * worn - 10 * max(0, (a - 56) / 8))
          : floor(26 * r() + 7 * sin(x * 3) + 8 * sin(x * 0.25) - look.rut * worn - 26 * max(0, (a - 54) / 10));
        rect(g, 'rgb(' + (cr + n) + ',' + (cg + n) + ',' + (cb + n) + ')', x, y, 1, 1);
      }
    if (look.tarmac) {
      // Patches, cracks and a worn white line down each edge.
      for (let i = 0; i < (look.patches ?? 9); i++)
        rect(g, 'rgba(40,40,46,.35)', floor(r() * 110), floor(r() * 120), 6 + floor(r() * 16), 3 + floor(r() * 7));
      for (let i = 0; i < 260; i++) rect(g, r() < 0.5 ? '#4c4d52' : '#8a8b90', floor(r() * 128), floor(r() * 128), 1, 1);
      for (const x of [5, 121]) for (let y = 0; y < 128; y += 2) if (r() < 0.85) rect(g, '#d9d9d2', x, y, 2, 2);
    } else
      for (let i = 0; i < 1250; i++)
        rect(g, pick(look.specks), floor(r() * 128), floor(r() * 128), r() < 0.2 ? 2 : 1, 1);
  });
  tile(2, 64, (g) => {
    rect(g, look.ground, 0, 0, 64, 64);
    for (let i = 0; i < 1800; i++)
      rect(g, pick(look.dabs), floor(r() * 64), floor(r() * 64), 1 + floor(r() * 4), 1 + floor(r() * 3));
  });
  const leaves = look.leaves;
  for (let k = 0; k < 4; k++)
    tile(3 + k, 128, (g) => {
      const kind = look.trees[k],
        leaves = kind === 'maple' ? look.maple : look.leaves;
      if (kind === 'cypress') {
        // A dark flame on a short trunk.
        rect(g, '#4a3526', 61, 104, 6, 24);
        for (let y = 122; y > 4; y -= 2) {
          const t = (122 - y) / 118,
            half = (4 + 15 * Math.sin(PI * min(1, t * 1.15)) ** 0.7) * (0.9 + 0.2 * r()) * (1 + k * 0.12);
          for (let i = 0; i < 9; i++) {
            const a = r() * 2 - 1;
            rect(g, leaves[min(3, floor(r() * 2) + (a > 0.2 ? 1 : 0) + (a > 0.7 ? 1 : 0))], floor(64 + a * half) - 1, y - 2, 3, 4);
          }
        }
      } else if (kind === 'laricio') {
        // Corsican pine: a tall straight bole under flat, ragged tiers.
        const lean = (k - 0.5) * 3;
        poly(g, '#3e2c26', 61, 128, 67, 128, 65 + lean, 12, 63 + lean, 12);
        rect(g, '#6a4a3a', 61, 70, 2, 58);
        for (let tier = 0; tier < 7; tier++) {
          const cy = 12 + tier * 9 + floor(r() * 3),
            half = (10 + 34 * Math.sin((PI * (tier + 1.5)) / 8.5)) * (0.75 + 0.4 * r()),
            shift = (r() - 0.5) * 12 + lean * (1 - tier / 7);
          poly(g, '#3e2c26', 64 + lean, cy + 4, 64 + shift + half * 0.7, cy + 1, 64 + shift + half * 0.7, cy + 2, 64 + lean, cy + 6);
          for (let i = 0; i < 150; i++) {
            const a = r() * 2 - 1,
              y = cy - (1 - a * a) * 5 * r() + r() * 3;
            rect(g, leaves[min(3, floor(r() * 2) + (y < cy - 1 ? 1 : 0) + (tier < 2 ? 1 : 0))], floor(64 + shift + a * half) - 2, floor(y) - 2, 3 + floor(4 * r()), 2 + floor(2 * r()));
          }
        }
      } else if (kind === 'oak' || kind === 'maple') {
        // Holm oak, chestnut or maple: a short trunk under a dense, rounded crown.
        const lean = (k - 2.5) * 6;
        poly(g, '#3b2c24', 59, 128, 69, 128, 67 + lean, 74, 61 + lean, 74);
        for (const s of [-1, 1]) poly(g, '#3b2c24', 62 + lean, 82, 66 + lean, 80, 64 + lean + s * 26, 56, 62 + lean + s * 26, 58);
        for (let i = 0; i < 1500; i++) {
          const a = r() * TAU,
            d = Math.sqrt(r()),
            x = 64 + lean * 0.7 + cos(a) * d * 58,
            y = 54 + sin(a) * d * 44;
          // Lit from above, shaded underneath.
          const shade = clamp(floor((64 - y) / 22 + r() * 1.6 + 0.6), 0, 3);
          rect(g, leaves[shade], floor(x) - 2, floor(y) - 2, 3 + floor(4 * r()), 2 + floor(3 * r()));
        }
      } else if (kind === 'umbrella') {
        // Umbrella pine or olive: bare trunk under a broad, layered crown.
        const lean = (k - 1.5) * 5;
        poly(g, '#4a3526', 60, 128, 68, 128, 66 + lean, 60, 61 + lean, 60);
        for (const s of [-1, 1]) {
          const reach = 24 + r() * 18;
          poly(g, '#4a3526', 62 + lean, 68, 66 + lean, 64, 64 + lean + s * reach, 36, 62 + lean + s * reach, 38);
        }
        for (let layer = 0; layer < 4; layer++) {
          const cy = 42 - layer * 9,
            half = 58 - layer * 10;
          for (let i = 0; i < 230; i++) {
            const a = r() * 2 - 1,
              rise = Math.sqrt(1 - a * a) * (9 + r() * 4);
            rect(g, leaves[min(3, layer + floor(r() * 2) - (layer > 1 ? 1 : 0))], floor(64 + lean * 0.6 + a * half) - 2, floor(cy - rise * r() + 3) - 2, 3 + floor(5 * r()), 2 + floor(3 * r()));
          }
        }
      } else {
        rect(g, '#3b2d2a', 61, 30, 6, 98);
        for (let y = 103; y > 0; y -= 4) {
          const size = (5 + y * (k < 2 ? 0.49 : 0.33)) * (0.68 + 0.37 * r());
          for (const s of [-1, 1]) {
            const w = s * size * (0.6 + 0.4 * r());
            poly(g, leaves[0], 64, y - 13, 64 + w, y + 8, 64, y + 3);
            for (let i = 0; i < 44; i++) {
              const a = r();
              rect(g, leaves[floor(r() * 2) + (s < 0 ? 1 : 0) + (i > 33 ? 1 : 0)], floor(64 + w * a), floor(y + (a - 0.6) * 15 + r() * 8) - 4, 2 + floor(5 * r()), 2 + floor(7 * r()));
            }
          }
        }
      }
    });
  tile(7, 64, (g) => {
    for (let i = 0; i < 120; i++) {
      const x = floor(r() * 64),
        h = floor(10 + r() * 54);
      poly(g, look.tuft[i % 4], x, 64, x + 4, 64, x + floor(10 * r()) - 5, 64 - h);
    }
  });
  if (look.shrubs)
    for (const id of [9, 10])
      tile(id, 128, (g) => {
        // Maquis: overlapping domes of evergreen scrub, white cistus in
        // one sheet and yellow broom in the other.
        const flower = id === 9 ? ['#d9d3c4', '#c9aeb6'] : ['#d8b832', '#e6cc4c'];
        for (let n = 0; n < 7; n++) {
          const cx = 14 + r() * 100,
            rx = 18 + r() * 26,
            ry = 34 + r() * 70;
          for (let i = 0; i < 360; i++) {
            const a = r() * 2 - 1,
              x = cx + a * rx,
              y = 128 - Math.sqrt(1 - a * a) * ry * Math.sqrt(r());
            const shade = clamp(floor(((128 - y) / ry) * 3 + r() * 1.5), 0, 4);
            rect(g, look.shrubs[shade], floor(x) - 2, floor(y) - 1, 3 + floor(4 * r()), 2 + floor(3 * r()));
          }
          for (let i = 0; i < (id === 9 ? 4 : 7); i++) {
            const a = r() * 2 - 1;
            rect(g, flower[floor(r() * 2)], floor(cx + a * rx * 0.8), floor(128 - Math.sqrt(1 - a * a) * ry * (0.55 + 0.4 * r())), 2, 2);
          }
        }
      });
  if (look.granite)
    // Tile 254: clear of every car's body tiles, which liveries repaint.
    tile(254, 128, (g) => {
      // Dry-laid granite: courses of rough blocks with dark joints.
      rect(g, look.granite[4], 0, 0, 128, 128);
      for (let y = 0; y < 128; ) {
        const h = 10 + floor(r() * 10);
        for (let x = -floor(r() * 20); x < 128; ) {
          const w = 14 + floor(r() * 22),
            col = pick(look.granite.slice(0, 4));
          rect(g, col, x + 1, y + 1, w - 2, h - 2);
          for (let i = 0; i < 14; i++) rect(g, pick(look.granite.slice(0, 4)), x + 1 + floor(r() * (w - 3)), y + 1 + floor(r() * (h - 3)), 2, 1);
          rect(g, look.granite[2], x + 1, y + h - 3, w - 2, 2);
          x += w;
        }
        y += h;
      }
      // Keep the top and bottom rows whole so the wall tiles vertically.
      rect(g, look.granite[4], 0, 127, 128, 1);
    });
  tile(12, 128, (g) => {
    if (look.flag === 'wal') {
      rect(g, '#fffdf3', 0, 0, 128, 64);
      rect(g, '#1f8a45', 0, 64, 128, 64);
      // A red dragon, as well as it reads at this size.
      poly(g, '#d8202c', 26, 78, 40, 52, 58, 46, 72, 34, 92, 38, 84, 50, 104, 62, 96, 84, 74, 80, 60, 92, 44, 84);
      rect(g, '#d8202c', 40, 84, 8, 14);
      rect(g, '#d8202c', 80, 82, 8, 14);
      return;
    }
    if (look.flag === 'jpn') {
      rect(g, '#fffdf3', 0, 0, 128, 128);
      g.fillStyle = '#c8202c';
      g.beginPath();
      g.arc(64, 64, 34, 0, TAU);
      g.fill();
      return;
    }
    if (look.flag === 'cor') {
      rect(g, '#fffdf3', 0, 0, 128, 128);
      g.fillStyle = '#17171c';
      g.beginPath();
      g.ellipse(64, 62, 22, 30, 0, 0, TAU);
      g.fill();
      rect(g, '#17171c', 52, 86, 22, 16);
      rect(g, '#fffdf3', 40, 46, 50, 7);
      return;
    }
    rect(g, look.flag === 'ita' ? '#1f8a45' : '#1f3f9e', 0, 0, 43, 128);
    rect(g, '#fffdf3', 43, 0, 42, 128);
    rect(g, '#d8202c', 85, 0, 43, 128);
  });
  if (look.wall)
    tile(16, 128, (g) => {
      // Stone farmhouse wall with shuttered windows.
      rect(g, look.wall[0], 0, 0, 128, 128);
      for (let y = 0; y < 128; y += 8)
        for (let x = (y / 8) % 2 ? -8 : 0; x < 128; x += 16 + floor(r() * 6)) {
          rect(g, look.wall[1], x, y, 1, 8);
          if (r() < 0.3) rect(g, look.wall[1], x + 2, y + 2, 9, 4);
        }
      for (let y = 0; y < 128; y += 8) rect(g, look.wall[1], 0, y, 128, 1);
      for (const i of [6, 88]) {
        rect(g, '#f3ead2', i, 32, 33, 49);
        rect(g, '#2b3340', i + 3, 35, 27, 43);
        rect(g, look.wall[2], i + 3, 35, 9, 43);
        rect(g, look.wall[2], i + 21, 35, 9, 43);
      }
    });
}
