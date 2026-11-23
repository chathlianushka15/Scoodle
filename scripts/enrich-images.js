const db = require('../utils/db');
const getMeta = require('../utils/meta');

async function run() {
  const list = await db.read('opportunities');
  // Only entries with no image and no uploaded poster, but with a link
  const todo = list.filter((o) => !o.image && !o.poster && o.link);
  const metas = await Promise.all(todo.map((o) => getMeta(o.link)));

  let added = 0;
  todo.forEach((o, i) => {
    if (metas[i].image) { o.image = metas[i].image; added++; }
  });

  await db.write('opportunities', list);
  console.log(`Checked ${todo.length} entries, added ${added} images`);
}

run();