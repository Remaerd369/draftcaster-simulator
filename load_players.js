import fs from 'fs';
import path from 'path';

// Read the player data file
const filePath = 'attached_assets/Pasted-ID-Name-Position-ADP-Team-1109979-Ja-Marr-Chase-WR-1-1375817-CIN-883302-Saquon-Barkley-RB-2-804481-P-1752106338503_1752106338503_1752119457091.txt';
const data = fs.readFileSync(filePath, 'utf8');

// Parse the TSV data
const lines = data.trim().split('\n');
const headers = lines[0].split('\t'); // Skip header line
const players = [];

for (let i = 1; i < lines.length; i++) {
  const columns = lines[i].split('\t');
  if (columns.length >= 5) {
    const id = columns[0];
    const name = columns[1];
    const position = columns[2];
    const adpString = columns[3];
    const team = columns[4];
    
    // Handle missing ADP values - mark as "ND" (Not Drafted)
    const adp = adpString && adpString.trim() !== '' ? adpString.trim() : 'ND';
    
    // Calculate tier based on ADP or position in file
    let tier = Math.ceil(i / 12); // Every 12 players is a new tier
    if (tier > 20) tier = 20;
    
    players.push({
      originalId: id,
      name: name.replace(/'/g, "''"), // Escape single quotes for SQL
      position: position,
      adp: adp,
      team: team,
      tier: tier
    });
  }
}

console.log(`Parsed ${players.length} players`);
console.log(`First player: ${players[0].name} (${players[0].position}, ${players[0].adp}, ${players[0].team})`);
console.log(`Last player: ${players[players.length-1].name} (${players[players.length-1].position}, ${players[players.length-1].adp}, ${players[players.length-1].team})`);

// Generate SQL insert statements in batches
const batchSize = 50;
for (let i = 0; i < players.length; i += batchSize) {
  const batch = players.slice(i, i + batchSize);
  const values = batch.map(p => {
    const adpValue = p.adp !== null ? p.adp : 'NULL';
    return `('${p.name}', '${p.position}', ${adpValue}, '${p.team}', ${p.tier})`;
  }).join(',\n');
  
  console.log(`\n-- Batch ${Math.floor(i/batchSize) + 1}: Players ${i+1}-${Math.min(i+batchSize, players.length)}`);
  console.log(`INSERT INTO players (name, position, adp, team, tier) VALUES\n${values};`);
}