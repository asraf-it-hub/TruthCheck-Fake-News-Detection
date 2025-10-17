# TruthCheck - Fake News Detection System

TruthCheck is a web application that verifies the authenticity of news articles by analyzing content and cross-referencing with multiple reliable sources. The system provides a confidence score and detailed analysis to help users determine if an article is real or fake news.

## Features

- Dark-themed UI with glassmorphism design
- URL submission for news verification
- Real-time validation and feedback
- Confidence scoring system
- Submission history tracking
- Responsive design for all devices

## Prerequisites

- Node.js (version 16 or higher)
- npm (version 8 or higher)

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd truthcheck
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file by copying the example:
   ```bash
   cp .env.example .env
   ```

4. Add your API keys to the `.env` file (see below for required APIs)

## API Key Setup

This project requires several API keys to function properly. You'll need to sign up for the following services and add the keys to your `.env` file:

- OpenAI API Key: https://platform.openai.com/
- The Guardian API Key: https://open-platform.theguardian.com/
- NewsAPI Key: https://newsapi.org/
- Mediastack API Key: https://mediastack.com/
- AYLIEN API Key: https://aylien.com/
- Reddit API Key: https://www.reddit.com/dev/

## Development Setup

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open your browser and navigate to `http://localhost:3002`

## Available Scripts

- `npm start` - Start the production server
- `npm run dev` - Start the development server on port 3002
- `npm run lint` - Run ESLint on the source files
- `npm run lint:fix` - Run ESLint and fix fixable issues
- `npm run format` - Format the source files with Prettier

## Project Structure

```
truthcheck/
├── index.html              # Main HTML file
├── package.json            # Project configuration and dependencies
├── README.md              # This file
├── .eslintrc.json         # ESLint configuration
├── .prettierrc            # Prettier configuration
├── .github/
│   └── workflows/
│       └── ci.yml         # CI/CD pipeline configuration
├── src/
│   ├── css/
│   │   └── style.css      # Main stylesheet
│   ├── js/
│   │   └── main.js        # Main JavaScript file
│   └── assets/            # Static assets (images, icons, etc.)
└── docs/                  # Documentation files
```

## Linting and Formatting

This project uses ESLint for code linting and Prettier for code formatting. Please run the following commands before committing your code:

```bash
npm run lint:fix
npm run format
```

## CI/CD Pipeline

The project includes a GitHub Actions workflow that:
- Runs on every push and pull request
- Checks code formatting
- Runs linting
- Validates the application structure

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run linting and formatting (`npm run lint:fix` and `npm run format`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
