// Logging system for TruthCheck application
const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Log levels
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

// Current log level (can be set via environment variable)
const currentLogLevel = LOG_LEVELS[process.env.LOG_LEVEL || 'INFO'] || LOG_LEVELS.INFO;

// Create a write stream for the log file
const logFileStream = fs.createWriteStream(
  path.join(logsDir, `truthcheck-${new Date().toISOString().split('T')[0]}.log`),
  { flags: 'a' }
);

// Logger object
const logger = {
  // Log to both file and console
  log: (level, message, meta = {}) => {
    if (LOG_LEVELS[level] > currentLogLevel) {
      return; // Skip logging if below current log level
    }

    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...meta
    };

    // Write to file
    logFileStream.write(JSON.stringify(logEntry) + '\n');

    // Write to console
    const consoleMessage = `[${timestamp}] ${level}: ${message}`;
    if (Object.keys(meta).length > 0) {
      console.log(consoleMessage, meta);
    } else {
      console.log(consoleMessage);
    }
 },

  // Specific log level methods
 error: (message, meta = {}) => logger.log('ERROR', message, meta),
  warn: (message, meta = {}) => logger.log('WARN', message, meta),
  info: (message, meta = {}) => logger.log('INFO', message, meta),
  debug: (message, meta = {}) => logger.log('DEBUG', message, meta)
};

// Handle process exit to ensure all logs are written
process.on('exit', () => {
  logFileStream.end();
});

process.on('SIGINT', () => {
  logFileStream.end();
  process.exit(0);
});

process.on('SIGUSR1', () => {
  logFileStream.end();
  process.exit(0);
});

process.on('SIGUSR2', () => {
  logFileStream.end();
  process.exit(0);
});

module.exports = logger;
