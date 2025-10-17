# TruthCheck User Manual

## Overview
TruthCheck is a fake news detection system that verifies the authenticity of news articles by analyzing content and cross-referencing with multiple reliable sources. The system provides a confidence score and detailed analysis to help users determine if an article is real or fake news.

## Features
- Dark-themed UI with glassmorphism design
- URL submission for news verification
- Real-time validation and feedback
- Confidence scoring system
- Submission history tracking
- Detailed analysis of writing style and content
- Cross-referencing with multiple news sources
- Support for Telugu language content analysis

## How to Use

### 1. Access the Application
- Navigate to the application in your web browser
- The main page will display a clean, dark-themed interface

### 2. Submit a URL for Verification
- Enter the URL of the news article you want to verify in the input field
- Click the "Check Truthfulness" button or press Enter
- The system will analyze the content and cross-reference it with multiple news sources

### 3. Review Results
- The verification results will display:
  - Overall authenticity determination (Real News or Potential Fake News)
  - Confidence level percentage
  - Detailed AI content analysis
  - Cross-reference results with matching sources
  - Writing style analysis
  - Citation quality assessment
  - Questionable content flags

### 4. Browse History
- Previous submissions are stored in the "Recent Submissions" section
- Click "Check again" to re-verify a previously submitted URL

## Understanding Results

### Authenticity Determination
- **Real News**: Article is likely authentic based on source agreement and content analysis
- **Potential Fake News**: Article may contain misleading information or lacks reliable source support

### Confidence Level
- A percentage indicating how confident the system is in its determination
- Based on source agreement and content analysis factors

### AI Content Analysis
- **Writing Style**: Analysis of sentence length, word usage, emotional language, etc.
- **Citations**: Quality and reliability of sources cited in the article
- **Questionable Flags**: Issues identified in the content that may indicate unreliable information

## Technical Details

### Supported Languages
- English
- Telugu (with specialized analysis)

### Analysis Process
1. Content extraction from the provided URL
2. Writing style analysis for emotional language, superlatives, etc.
3. Cross-referencing with multiple news sources
4. Citation quality assessment
5. Trust score calculation based on multiple factors

## Deployment

### Prerequisites
- Node.js (version 16 or higher)
- npm (version 8 or higher)

### Installation
1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd truthcheck
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Configuration
1. Create a `.env` file with your API keys:
   ```
   GUARDIAN_API_KEY=your_guardian_api_key_here
   NEWSAPI_API_KEY=your_newsapi_api_key_here
   MEDIASTACK_API_KEY=your_mediastack_api_key_here
   AYLIEN_API_KEY=your_aylien_api_key_here
   REDDIT_API_KEY=your_reddit_api_key_here
   PORT=3002
   NODE_ENV=development
   ```

### Running the Application
1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open your browser and navigate to `http://localhost:3002`

### Production Deployment
1. Start the production server:
   ```bash
   npm start
   ```

## Troubleshooting

### Common Issues
- **Invalid URL Error**: Ensure the URL is properly formatted with http:// or https://
- **Verification Timeout**: Some articles may take longer to process
- **API Limitations**: Some news sources may have API access restrictions

### Error Messages
- "URL and content are required": Check that you've entered a valid URL
- "Invalid URL format": Verify the URL format is correct
- "Verification failed": The system encountered an error processing your request

## Support

For technical issues or questions, please contact the development team or refer to the project documentation.
