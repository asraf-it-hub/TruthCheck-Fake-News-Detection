// Test script to submit a real article for verification
const axios = require('axios');

async function testWithRealisticContent() {
  try {
    console.log('Testing TruthCheck server with realistic content...');
    
    const testUrl = 'http://localhost:3002/api/verify';
    
    // Example request with more realistic content
    const testData = {
      url: 'https://www.reuters.com/world/middle-east/ten-people-wounded-beirut-blasts-security-sources-2024-10-13/',
      title: 'Ten people wounded in Beirut blasts - security sources',
      content: 'Ten people were wounded in Beirut blasts on Sunday, according to security sources. The explosions occurred in the southern suburbs of the Lebanese capital, causing panic among residents. Security forces have cordoned off the area and are investigating the cause of the blasts. This is a breaking news story that requires verification from multiple sources to confirm its accuracy and prevent the spread of misinformation.'
    };
    
    console.log('Sending test request to:', testUrl);
    
    const response = await axios.post(testUrl, testData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response received:', response.status);
    console.log('Detailed response data:');
    console.log(JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('Error during test:', error.message);
    if (error.response) {
      console.log('Error response:', error.response.status, error.response.data);
    }
  }
}

// Run the test
testWithRealisticContent();
