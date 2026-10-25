const fs = require('fs').promises;
const path = require('path');

// Build the full path to a file inside the /data folder
const filePath = (name) => path.join(__dirname, '..', 'data', `${name}.json`);

// Read a JSON file and return it as a JS array
async function read(name) {
  const raw = await fs.readFile(filePath(name), 'utf-8');
  return JSON.parse(raw);
}

// Write a JS array back to the file as formatted JSON
async function write(name, data) {
  await fs.writeFile(filePath(name), JSON.stringify(data, null, 2));
}

module.exports = { read, write };