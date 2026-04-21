const nWallpapers = 10000;
const nSavedIds = 1000;

const wallpapers = Array.from({ length: nWallpapers }, (_, i) => ({ id: `wp-${i}` }));
const savedIds = Array.from({ length: nSavedIds }, (_, i) => `wp-${i * 5}`); // Some overlap

console.log(`Benchmarking filter with ${nWallpapers} wallpapers and ${nSavedIds} savedIds...`);

console.time('includes');
for (let i = 0; i < 1000; i++) {
  wallpapers.filter(wp => savedIds.includes(wp.id));
}
console.timeEnd('includes');

console.time('set');
for (let i = 0; i < 1000; i++) {
  const savedSet = new Set(savedIds);
  wallpapers.filter(wp => savedSet.has(wp.id));
}
console.timeEnd('set');
