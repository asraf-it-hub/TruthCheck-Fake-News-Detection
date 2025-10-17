// Simple test file for TruthCheck server functionality
const axios = require('axios');

// Test the server functionality
async function testServer() {
  try {
    console.log('Testing TruthCheck server...');
    
    // Test the API endpoint
    const testUrl = 'http://localhost:3002/api/verify';
    
    // Example request body
    const testData = {
      url: 'https://example.com/article',
      title: 'Test Article',
      content: 'This is a test article content for verification purposes. The system should analyze this content for potential fake news indicators.'
    };
    
    console.log('Sending test request to:', testUrl);
    
    // Wait a moment to ensure server is running
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const response = await axios.post(testUrl, testData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response received:', response.status);
    console.log('Response data:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    if (error.response) {
      console.log('Error response from server:', error.response.status, error.response.data);
    } else {
      console.log('Error connecting to server:', error.message);
      console.log('Make sure the server is running on port 3002');
    }
  }
}

// Run the test
testServer();
