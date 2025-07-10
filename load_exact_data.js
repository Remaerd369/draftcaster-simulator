import fs from 'fs';

// Read the exact TSV file you provided
const filePath = 'attached_assets/Pasted-ID-Name-Position-ADP-Team-1109979-Ja-Marr-Chase-WR-1-1375817-CIN-883302-Saquon-Barkley-RB-2-804481-P-1752106338503_1752106338503_1752120133028.txt';
const data = fs.readFileSync(filePath, 'utf8');

// Parse TSV data
const lines = data.trim().split('\n');
const players = [];

// Skip header row, process all data rows
for (let i = 1; i < lines.length; i++) {
  const columns = lines[i].split('\t');
  if (columns.length >= 5) {
    const originalId = columns[0];
    const name = columns[1].replace(/'/g, "''"); // Escape quotes for SQL
    const position = columns[2];
    const adpValue = columns[3].trim();
    const team = columns[4];
    
    // Handle empty ADP values as "ND"
    const adp = adpValue === '' ? 'ND' : adpValue;
    
    // Calculate tier (every 12 players = new tier, max 20)
    const tier = Math.min(Math.ceil(i / 12), 20);
    
    players.push({
      originalId,
      name,
      position,
      adp,
      team,
      tier
    });
  }
}

console.log(`Found ${players.length} players to load`);
console.log(`First: ${players[0].name} (${players[0].position}, ADP: ${players[0].adp}, ${players[0].team})`);
console.log(`Last: ${players[players.length-1].name} (${players[players.length-1].position}, ADP: ${players[players.length-1].adp}, ${players[players.length-1].team})`);

// Generate INSERT statements in batches of 100
const batchSize = 100;
for (let i = 0; i < players.length; i += batchSize) {
  const batch = players.slice(i, i + batchSize);
  const values = batch.map(p => 
    `('${p.name}', '${p.position}', '${p.adp}', '${p.team}', ${p.tier})`
  ).join(',\n');
  
  console.log(`\n-- Batch ${Math.floor(i/batchSize) + 1}: Players ${i+1}-${Math.min(i+batchSize, players.length)}`);
  console.log(`INSERT INTO players (name, position, adp, team, tier) VALUES\n${values};`);
}