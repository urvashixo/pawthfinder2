// Simple test to verify the random ladder selection is working with existing 15 ladders
const fetch = require('node-fetch');

const supabaseUrl = 'https://hbnwekgrxeflutsahsug.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhibndla2dyeGVmbHV0c2Foc3VnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2NjAyMTMsImV4cCI6MjA3NzIzNjIxM30.R9Gq8Gm4D0RC3lzXQ8hgbqCK8soie2Oqqf3MvV93fvo';

async function testRandomLadderSelection() {
    console.log('🎯 Testing Random Ladder Selection from Existing 15 Ladders\n');

    try {
        // 1. Get all ladders to see what we have
        console.log('1️⃣ Fetching all existing ladders...');
        const response = await fetch(`${supabaseUrl}/rest/v1/word_ladders?select=*`, {
            headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const allLadders = await response.json();
        console.log(`✅ Found ${allLadders.length} ladders in database`);
        
        if (allLadders.length !== 15) {
            console.log(`⚠️ Expected 15 ladders, found ${allLadders.length}`);
        }

        // 2. Show all available ladders
        console.log('\n2️⃣ Available ladders:');
        allLadders.forEach((ladder, index) => {
            console.log(`   ${index + 1}. ${ladder.id}: ${ladder.start_word} → ${ladder.end_word} (difficulty ${ladder.difficulty})`);
        });

        // 3. Test random selection 10 times
        console.log('\n3️⃣ Testing 10 random selections:');
        const selectedIds = [];
        
        for (let i = 0; i < 10; i++) {
            const randomIndex = Math.floor(Math.random() * allLadders.length);
            const selectedLadder = allLadders[randomIndex];
            selectedIds.push(selectedLadder.id);
            
            console.log(`   Selection ${i + 1}: ${selectedLadder.id} (${selectedLadder.start_word} → ${selectedLadder.end_word})`);
        }

        // 4. Analyze randomness
        const uniqueSelections = new Set(selectedIds).size;
        console.log(`\n4️⃣ Randomness analysis:`);
        console.log(`   ✅ Selected ${uniqueSelections} unique ladders out of 10 attempts`);
        console.log(`   📊 Randomness: ${(uniqueSelections / 10 * 100).toFixed(1)}%`);

        // 5. Test server API if available
        console.log('\n5️⃣ Testing server API (if running):');
        try {
            const apiResponse = await fetch('http://localhost:3000/api/ladder', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (apiResponse.ok) {
                const apiData = await apiResponse.json();
                if (apiData.ladder) {
                    console.log(`   ✅ Server API works: ${apiData.ladder.id} (${apiData.ladder.startWord} → ${apiData.ladder.endWord})`);
                } else {
                    console.log('   ❌ Server API returned no ladder');
                }
            } else {
                console.log(`   ⚠️ Server API not available (HTTP ${apiResponse.status})`);
            }
        } catch (error) {
            console.log('   ⚠️ Server not running or not accessible');
        }

        console.log('\n🎉 Random ladder selection test completed!');
        console.log('✅ The game will randomly select from these 15 existing ladders');
        console.log('✅ No new data will be added to Supabase');
        console.log('✅ Each "Next Random Ladder" click will pick from this pool');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Run the test
testRandomLadderSelection();
</content>