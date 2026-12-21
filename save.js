'use strict';
// Local save data: options, personal records with ghosts, remembered stages
// and the championship. Everything lives under one localStorage key.
const saveKey = 'rallye98.v1';
const save = (() => {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(saveKey));
  } catch {}
  return Object.assign({ records: {}, stages: [], champ: null, opts: {} }, data || {});
})();
const ghostLimit = 16;
function trimGhosts(keep) {
  const withGhost = Object.values(save.records)
    .filter((r) => r.ghost)
    .sort((a, b) => b.at - a.at);
  for (const r of withGhost.slice(keep)) delete r.ghost;
}
function persist() {
  trimGhosts(ghostLimit);
  for (const keep of [ghostLimit, 6, 0]) {
    try {
      trimGhosts(keep);
      localStorage.setItem(saveKey, JSON.stringify(save));
      return true;
    } catch {}
  }
  return false;
}

// Ghost tape: x, y, z, yaw at 10 Hz from GO, stored as base64 float32.
function packGhost(samples) {
  const bytes = new Uint8Array(new Float32Array(samples).buffer);
  let str = '';
  for (let i = 0; i < bytes.length; i += 8192) str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(str);
}
function unpackGhost(text) {
  const str = atob(text),
    bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
  return new Float32Array(bytes.buffer, 0, floor(bytes.length / 16) * 4);
}

const recordKey = (regionId, seed, carId, weather) => regionId + ':' + seed + (weather ? '~' + weather : '') + ':' + carId;
function recordFor(stage, car) {
  return stage.region ? save.records[recordKey(stage.region.id, stage.seed, car.id, stage.custom)] : undefined;
}
// Returns true when this run is the new personal best for the stage and car.
function submitRun(stage, car, splits, samples) {
  const key = recordKey(stage.region.id, stage.seed, car.id, stage.custom),
    old = save.records[key];
  rememberStage(stage);
  const better = !old || splits[3] < old.splits[3];
  if (better) save.records[key] = { splits: splits.slice(), at: Date.now(), ghost: packGhost(samples) };
  persist();
  return better;
}
function stageEntry(stage) {
  return save.stages.find((s) => s.seed === stage.seed && s.r === stage.region.id && s.w === stage.custom);
}
function rememberStage(stage) {
  let entry = stageEntry(stage);
  if (!entry) {
    entry = { r: stage.region.id, seed: stage.seed, name: stage.name, km: stage.length / 1000, fav: false };
    // A sky chosen for a custom race, kept so the stage is driven in it again.
    if (stage.custom) entry.w = stage.custom;
    save.stages.push(entry);
  }
  entry.at = Date.now();
  // Favourites stay. Only the ten most recent other stages are listed.
  save.stages.sort((a, b) => b.fav - a.fav || b.at - a.at);
  const recent = save.stages.filter((s) => !s.fav);
  save.stages = save.stages.filter((s) => s.fav || recent.indexOf(s) < 10).slice(0, 40);
  return entry;
}
function toggleFavourite(stage) {
  const entry = rememberStage(stage);
  entry.fav = !entry.fav;
  save.stages.sort((a, b) => b.fav - a.fav || b.at - a.at);
  persist();
  return entry.fav;
}
// The same road, location and car for everybody on a given local date.
function dailySpecial(date = new Date()) {
  const n = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const hash = Math.imul(n ^ 0x5bd1e995, 0x9e3779b1) >>> 0;
  return {
    label: String(n).replace(/(....)(..)(..)/, '$3.$2.$1'),
    seed: hash,
    region: regions[(hash >>> 8) % regions.length],
    // The daily car is always a rally car, whatever else is in the garage.
    car: rallyCars[(hash >>> 16) % rallyCars.length],
  };
}
