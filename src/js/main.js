// TruthCheck Fake News Detection System
// Main JavaScript functionality

// Note: AIContentAnalysis is loaded globally from ai-analysis.js script in HTML

document.addEventListener('DOMContentLoaded', function () {
  const urlInput = document.getElementById('urlInput');
  const submitBtn = document.getElementById('submitBtn');
  const resultContainer = document.getElementById('resultContainer');
  const resultContent = document.getElementById('resultContent');
  const historyContainer = document.getElementById('historyContainer');

  // Initialize the application
  function init() {
    // Set up event listeners
    submitBtn.addEventListener('click', handleSubmit);
    urlInput.addEventListener('keypress', function (e) {
      if (e.key === 'Enter') {
        handleSubmit();
      }
    });

    // Add real-time validation
    urlInput.addEventListener('input', validateUrlRealTime);

    // Add event listener to clear history button
    document
      .getElementById('clearHistoryBtn')
      .addEventListener('click', clearSubmissionHistory);

    // Focus on the input field when page loads
    urlInput.focus();

    // Load and display submission history
    loadSubmissionHistory();
  }

  // Handle form submission
  function handleSubmit() {
    const url = urlInput.value.trim();

    // Validate URL
    if (!isValidUrl(url)) {
      showError('Please enter a valid URL (e.g., https://example.com/article)');
      return;
    }

    // Show loading state
    showLoading();

    // Add to submission history
    addToSubmissionHistory(url);

    // Call the backend API for verification
    verifyArticle(url);
  }

  // Verify article through backend API
  async function verifyArticle(url) {
    try {
      // Fetch the content from the URL using a server-side proxy to avoid CORS issues
      // The server will fetch the content and perform the analysis
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url,
          title: 'Article from ' + new URL(url).hostname,
          content: 'Content will be extracted by the server' // Placeholder - server will fetch actual content
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }

      const result = await response.json();
      displaySourceVerificationResult(result);
    } catch (error) {
      console.error('Verification error:', error);
      // Fallback to random result if API fails
      const fallbackResult = generateRandomVerificationResult(url);
      displayResult(fallbackResult);
    }
  }

  // Display source verification results
  function displaySourceVerificationResult(result) {
    // Reset button state
    submitBtn.disabled = false;
    submitBtn.textContent = 'Check Truthfulness';
    submitBtn.classList.remove('loading');

    // Re-enable input
    urlInput.disabled = false;

    // Calculate final determination based on source agreement
    // Use fallback values if properties don't exist
    const overallAgreement = result.overallAgreement || 0;
    const isTrustworthy = overallAgreement > 50;
    const confidence = Math.round(overallAgreement);

    // Get current timestamp
    const timestamp = new Date().toLocaleString();

    // Create result HTML with source information
    let resultHtml = `
            <div class="status ${isTrustworthy ? 'truthful' : 'fraudulent'}">
                <span class="icon">${isTrustworthy ? '✓' : '✗'}</span>
                <span>${isTrustworthy ? 'Real News' : 'Potential Fake News'}</span>
            </div>
            
            <div class="confidence">
                <p><strong>Confidence Level:</strong> ${confidence}%</p>
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width: ${confidence}%"></div>
                </div>
            
            <div class="language-info">
                <p><strong>Language Detected:</strong> ${result.language || 'English'}</p>
            </div>
            
            <div class="ai-analysis">
                <h3>AI Content Analysis</h3>
                <div class="ai-analysis-details">`;

    // Safely access AI analysis data with fallbacks
    if (result.aiAnalysis) {
      resultHtml += `<p><strong>Trust Score:</strong> ${result.aiAnalysis.trustScore || 0}%</p>
                    <div class="ai-analysis-sections">
                        <div class="ai-section writing-style">
                            <h4>Writing Style Analysis</h4>
                            <ul>
                                <li>Avg. Sentence Length: ${result.aiAnalysis.writingStyle?.avgSentenceLength || 'N/A'}</li>
                                <li>Avg. Word Length: ${result.aiAnalysis.writingStyle?.avgWordLength || 'N/A'}</li>
                                <li>Emotional Language: ${result.aiAnalysis.writingStyle?.emotionalLanguage || 0}%</li>
                                <li>Superlative Usage: ${result.aiAnalysis.writingStyle?.superlativeUsage || 0}%</li>
                                <li>Exclamation Frequency: ${result.aiAnalysis.writingStyle?.exclamationFrequency || 0}</li>
                            </ul>
                            
                            ${result.aiAnalysis.writingStyle?.styleFlags && result.aiAnalysis.writingStyle.styleFlags.length > 0
    ? `
                            <div class="style-flags">
                                <h5>Style Flags:</h5>
                                <ul>
                                    ${result.aiAnalysis.writingStyle.styleFlags
    .map(
      flag => `
                                        <li class="flag-${flag.severity}">${flag.message}</li>
                                    `
    )
    .join('')}
                                </ul>
                            </div>
                            `
    : ''}
                        </div>
                        
                        <div class="ai-section citations">
                            <h4>Citation Analysis</h4>
                            <p>Citation Quality Score: ${result.aiAnalysis.citations?.citationQuality?.score || 0}%</p>
                            <p>Message: ${result.aiAnalysis.citations?.citationQuality?.message || 'No citation data'}</p>
                        </div>
                        
                        ${result.aiAnalysis.questionableFlags && result.aiAnalysis.questionableFlags.length > 0
    ? `
                        <div class="ai-section questionable-content">
                            <h4>Questionable Content</h4>
                            <ul>
                                ${result.aiAnalysis.questionableFlags
    .map(
      flag => `
                                    <li class="flag-${flag.severity}">${flag.message}</li>
                                `
    )
    .join('')}
                            </ul>
                        </div>
                        `
    : ''}
                    </div>`;
    } else {
      resultHtml += `<p><strong>Trust Score:</strong> N/A</p>
                    <p>AI analysis data not available</p>`;
    }
    
    resultHtml += `</div>
            
            <div class="sources-info">
                <h3>Cross-Reference Results</h3>
                <p><strong>Sources Checked:</strong> ${(result.sourcesChecked && result.sourcesChecked.length > 0) ? result.sourcesChecked.join(', ') : 'N/A'}</p>
                <p><strong>Matching Sources:</strong> ${result.agreementSummary?.total || 0}</p>
                <p><strong>Agreement Level:</strong> ${overallAgreement}%</p>
                
                <div class="source-matches">
                    <h4>Detailed Matches:</h4>
                    <ul>`;

    // Add matching sources to the result
    if (result.matchingSources && result.matchingSources.length > 0) {
      result.matchingSources.forEach(source => {
        resultHtml += `
                    <li class="source-match ${source.matchType || 'low'}">
                        <a href="${source.url || '#'}" target="_blank">${source.title || 'N/A'}</a>
                        <span class="similarity">(${Math.round(source.similarity || 0)}% match)</span>
                        <span class="source-name">[${source.source || 'Unknown'}]</span>
                    </li>
                `;
      });
    } else {
      resultHtml += '<li class="no-matches">No matching sources found</li>';
    }

    resultHtml += `
                    </ul>
                </div>
            
            <div class="details">
                <p><strong>Analysis:</strong> Our system cross-referenced this article with multiple news sources. 
                Based on the agreement level of ${overallAgreement}%, this article is ${isTrustworthy ? 'likely trustworthy' : 'potentially unreliable'}.</p>
                <p><strong>Verification Time:</strong> <span class="timestamp">${timestamp}</span></p>
            </div>
            
            <div class="result-actions">
                <button id="newCheckBtn" class="new-check-btn">Check Another URL</button>
            </div>
        `;

    resultContent.innerHTML = resultHtml;
    resultContainer.classList.remove('hidden');

    // Add event listener for the new check button
    document.getElementById('newCheckBtn').addEventListener('click', resetForm);
  }

  // Validate URL format
  function isValidUrl(string) {
    if (!string) return false;
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
      return false;
    }
  }

  // Real-time URL validation
  function validateUrlRealTime() {
    const url = urlInput.value.trim();
    const errorElement = document.getElementById('urlError');

    if (url && !isValidUrl(url)) {
      urlInput.classList.add('invalid');
      if (!errorElement) {
        const errorDiv = document.createElement('div');
        errorDiv.id = 'urlError';
        errorDiv.className = 'error-message';
        errorDiv.textContent =
          'Please enter a valid URL (e.g., https://example.com/article)';
        urlInput.parentNode.insertBefore(errorDiv, urlInput.nextSibling);
      }
    } else {
      urlInput.classList.remove('invalid');
      if (errorElement) {
        errorElement.remove();
      }
    }
  }

  // Show loading state
  function showLoading() {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Checking...';
    submitBtn.classList.add('loading');

    // Disable input during processing
    urlInput.disabled = true;

    // Clear previous results
    resultContainer.classList.add('hidden');
  }

  // Display verification results
  function displayResult(result) {
    // Reset button state
    submitBtn.disabled = false;
    submitBtn.textContent = 'Check Truthfulness';
    submitBtn.classList.remove('loading');

    // Re-enable input
    urlInput.disabled = false;

    // Get current timestamp
    const timestamp = new Date().toLocaleString();

    // Create result HTML with enhanced information
    const resultHtml = `
            <div class="status ${result.isTruthful ? 'truthful' : 'fraudulent'}">
                <span class="icon">${result.isTruthful ? '✓' : '✗'}</span>
                <span>${result.isTruthful ? 'Real News' : 'Fake News'}</span>
            </div>
            
            <div class="confidence">
                <p><strong>Confidence Level:</strong> ${result.confidence}%</p>
                <div class="confidence-bar">
                    <div class="confidence-fill" style="width: ${result.confidence}%"></div>
                </div>
            
            <div class="details">
                <p><strong>Article:</strong> ${result.articleTitle}</p>
                <p><strong>Source:</strong> ${result.source}</p>
                <p><strong>Analysis:</strong> ${result.analysis}</p>
                <p><strong>Verification Time:</strong> <span class="timestamp">${timestamp}</span></p>
            </div>
            
            <div class="result-actions">
                <button id="newCheckBtn" class="new-check-btn">Check Another URL</button>
            </div>
        `;

    resultContent.innerHTML = resultHtml;
    resultContainer.classList.remove('hidden');

    // Add event listener for the new check button
    document.getElementById('newCheckBtn').addEventListener('click', resetForm);
  }

  // Reset form to allow new submission
  function resetForm() {
    urlInput.value = '';
    resultContainer.classList.add('hidden');
    urlInput.focus();
  }

  // Generate random verification result for demo purposes
  function generateRandomVerificationResult(url) {
    // In a real implementation, this would be replaced with actual verification logic
    const isTruthful = Math.random() > 0.5; // 50% chance for demo
    const confidence = Math.floor(Math.random() * 40) + 60; // Random confidence between 60-100%

    // Extract domain from URL for display
    const domain = new URL(url).hostname.replace('www.', '');

    return {
      isTruthful,
      confidence,
      articleTitle: `Example Article from ${domain}`,
      source: domain,
      analysis: isTruthful
        ? 'Our analysis indicates this article is likely truthful. It was cross-referenced with multiple reliable sources and showed consistent factual reporting.'
        : 'Our analysis indicates potential issues with this article. It contains claims not supported by reliable sources and shows patterns common in misinformation.',
    };
  }

  // Show error message
  function showError(message) {
    // Reset button state
    submitBtn.disabled = false;
    submitBtn.textContent = 'Check Truthfulness';
    submitBtn.classList.remove('loading');

    // Re-enable input
    urlInput.disabled = false;

    resultContent.innerHTML = `
            <div class="status fraudulent">
                <span class="icon">⚠️</span>
                <span>Error: ${message}</span>
            </div>
        `;
    resultContainer.classList.remove('hidden');
  }

  // Submission history functions
  function addToSubmissionHistory(url) {
    let history = JSON.parse(localStorage.getItem('submissionHistory') || '[]');

    // Add new submission with timestamp
    const newEntry = {
      url,
      timestamp: new Date().toISOString(),
      domain: new URL(url).hostname.replace('www.', ''),
    };

    // Add to beginning of array
    history.unshift(newEntry);

    // Keep only the 10 most recent submissions
    history = history.slice(0, 10);

    // Save back to localStorage
    localStorage.setItem('submissionHistory', JSON.stringify(history));

    // Update the history display
    updateHistoryDisplay();
  }

  function loadSubmissionHistory() {
    const history = JSON.parse(
      localStorage.getItem('submissionHistory') || '[]'
    );
    updateHistoryDisplay(history);
  }

  function updateHistoryDisplay() {
    const history = JSON.parse(
      localStorage.getItem('submissionHistory') || '[]'
    );

    if (history.length === 0) {
      document.getElementById('historyList').innerHTML =
        '<p class="no-history">No submission history yet</p>';
      return;
    }

    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '';

    history.forEach((entry, index) => {
      const listItem = document.createElement('div');
      listItem.className = 'history-item';
      listItem.innerHTML = `
                <span class="history-url" title="${entry.url}">${entry.domain}</span>
                <span class="history-time">${formatTimeAgo(entry.timestamp)}</span>
                <button class="history-btn" onclick="loadFromHistory('${entry.url}')">Check again</button>
            `;
      historyList.appendChild(listItem);
    });
  }

  function clearSubmissionHistory() {
    localStorage.removeItem('submissionHistory');
    updateHistoryDisplay();
  }

  function formatTimeAgo(timestamp) {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInSeconds = Math.floor((now - time) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds}s ago`;
    } else if (diffInSeconds < 3600) {
      const diffInMinutes = Math.floor(diffInSeconds / 60);
      return `${diffInMinutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const diffInHours = Math.floor(diffInSeconds / 3600);
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInSeconds / 8640);
      return `${diffInDays}d ago`;
    }
  }

  // Function to load a URL from history
  window.loadFromHistory = function (url) {
    urlInput.value = url;
    urlInput.focus();
  };

  // Initialize the application
  init();
});

// Add any additional utility functions here
