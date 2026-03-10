const fs = require('fs');
const https = require('https');
const path = require('path');

const url = 'https://royaleapi.github.io/cr-api-data/json/cards.json';

https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        const rawCards = JSON.parse(data);

        // We only want actual base cards, not "empty" or duplicate variants.
        // The royaleAPI data usually contains characters.
        const cards = rawCards.filter(c => c.type && c.rarity && c.elixir !== undefined && !c.name.includes("Spawner") && !c.name.includes("Tutorial"));

        const cleanCards = cards.map(c => ({
            id: c.id,
            key: c.key,
            name: c.name,
            elixir: c.elixir,
            type: c.type,
            rarity: c.rarity,
            arena: c.arena || 0,
            description: c.description
        }));

        // Build Similarity Matrix based on Attributes (Elixir, Rarity, Type, Arena)
        // In a real scenario, this would include Deck Synergy.
        const matrix = {};

        for (let i = 0; i < cleanCards.length; i++) {
            const c1 = cleanCards[i];
            matrix[c1.id] = {};

            for (let j = 0; j < cleanCards.length; j++) {
                const c2 = cleanCards[j];
                if (c1.id === c2.id) {
                    matrix[c1.id][c2.id] = 0; // Distance to self is 0
                    continue;
                }

                let distance = 0;

                // 1. Elixir difference (Max weight: ~9)
                distance += Math.abs(c1.elixir - c2.elixir) * 2;

                // 2. Rarity match (If not match, add penalty)
                if (c1.rarity !== c2.rarity) distance += 4;

                // 3. Type match (Troop, Spell, Building)
                if (c1.type !== c2.type) distance += 5;

                // 4. Arena match
                distance += Math.abs((c1.arena || 0) - (c2.arena || 0)) * 0.5;

                // The lower the distance, the more similar they are.
                matrix[c1.id][c2.id] = distance;
            }
        }

        // Now, for each card, sort all other cards by distance to create the "Rankings"
        const rankings = {};
        for (let c1Id in matrix) {
            // Create array of [c2Id, distance]
            const sorted = Object.entries(matrix[c1Id])
                .sort((a, b) => a[1] - b[1])
                .map(entry => entry[0]); // Just keep the sorted IDs

            rankings[c1Id] = sorted;
        }

        const output = {
            cards: cleanCards,
            rankings: rankings
        };

        const outPath = path.join(process.cwd(), 'src/data.json');
        fs.writeFileSync(outPath, JSON.stringify(output, null, 2));
        console.log(`Wrote ${cleanCards.length} cards and their rankings to src/data.json`);
    });
}).on('error', (err) => {
    console.error('Error fetching data:', err.message);
});
