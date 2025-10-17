// AI Content Analysis Module
// This module provides advanced content analysis capabilities for fake news detection

class AIContentAnalysis {
  constructor() {
    // Initialize NLP tools
    this.natural = window.natural || null;
    this.compromise = window.compromise || null;
    this.franc = window.franc || null;
  }

  // Analyze writing style of an article
  analyzeWritingStyle(text) {
    // Extract sentences
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);

    // Extract words
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);

    // Calculate statistics
    const avgSentenceLength =
      sentences.reduce(
        (sum, sentence) => sum + sentence.split(/\s+/).length,
        0
      ) / sentences.length;
    const avgWordLength =
      words.reduce((sum, word) => sum + word.length, 0) / words.length;

    // Count emotional language indicators
    const emotionalWords = [
      'shocking',
      'unbelievable',
      'outrageous',
      'incredible',
      'amazing',
      'terrible',
      'horrible',
      'awful',
    ];
    const emotionalCount = words.filter(word =>
      emotionalWords.includes(word)
    ).length;

    // Count superlatives
    const superlativeWords = [
      'best',
      'worst',
      'greatest',
      'most',
      'least',
      'extremely',
      'absolutely',
      'completely',
    ];
    const superlativeCount = words.filter(word =>
      superlativeWords.includes(word)
    ).length;

    // Count exclamation marks and question marks
    const exclamationCount = (text.match(/!/g) || []).length;
    const questionCount = (text.match(/\?/g) || []).length;

    return {
      avgSentenceLength: Math.round(avgSentenceLength * 100) / 100,
      avgWordLength: Math.round(avgWordLength * 100) / 100,
      emotionalLanguage:
        Math.round((emotionalCount / words.length) * 100 * 100) / 100,
      superlativeUsage:
        Math.round((superlativeCount / words.length) * 100 * 100) / 100,
      exclamationFrequency: exclamationCount,
      questionFrequency: questionCount,
      styleFlags: this.identifyStyleFlags(
        avgSentenceLength,
        emotionalCount,
        superlativeCount,
        exclamationCount
      ),
    };
  }

  // Identify style flags that may indicate unreliable sources
  identifyStyleFlags(
    avgSentenceLength,
    emotionalCount,
    superlativeCount,
    exclamationCount
  ) {
    const flags = [];

    if (avgSentenceLength > 25) {
      flags.push({
        type: 'complex_sentences',
        severity: 'medium',
        message:
          'Very long sentences may indicate complex or confusing writing',
      });
    }

    if (emotionalCount > 5) {
      flags.push({
        type: 'emotional_language',
        severity: 'high',
        message:
          'Excessive emotional language often found in sensationalized content',
      });
    }

    if (superlativeCount > 10) {
      flags.push({
        type: 'superlative_overuse',
        severity: 'medium',
        message: 'Overuse of superlatives may indicate exaggerated claims',
      });
    }

    if (exclamationCount > 3) {
      flags.push({
        type: 'exclamation_overuse',
        severity: 'low',
        message:
          'Frequent exclamation marks may indicate clickbait-style writing',
      });
    }

    return flags;
  }

  // Identify factual claims in text
  identifyFactualClaims(text) {
    // Simple implementation - in a real system, this would use more sophisticated NLP
    const claimIndicators = [
      'studies show',
      'research indicates',
      'according to',
      'experts say',
      'scientists found',
      'it is proven',
      'fact:', // This would be a red flag as real facts don't need labels
      'undeniable',
      'cannot be disputed',
    ];

    const claims = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);

    sentences.forEach((sentence, index) => {
      const lowerSentence = sentence.toLowerCase();

      claimIndicators.forEach(indicator => {
        if (lowerSentence.includes(indicator)) {
          claims.push({
            text: sentence.trim(),
            position: index,
            indicator,
            confidence: this.calculateClaimConfidence(sentence),
          });
        }
      });
    });

    return claims;
  }

  // Calculate confidence level for a factual claim
  calculateClaimConfidence(sentence) {
    // Simple heuristic - in a real implementation, this would be more sophisticated
    const lengthScore = Math.min(sentence.length / 100, 1); // Longer sentences get higher scores
    const citationScore = sentence.includes('http') ? 0.8 : 0.2; // URLs indicate sources
    const certaintyWords = [
      'definitely',
      'absolutely',
      'certainly',
      'undoubtedly',
    ];
    const certaintyScore = certaintyWords.some(word =>
      sentence.toLowerCase().includes(word)
    )
      ? 0.9
      : 0.4;

    return Math.round(
      ((lengthScore + citationScore + certaintyScore) / 3) * 100
    );
  }

  // Analyze citations in text
  analyzeCitations(text) {
    // Find URLs which might indicate citations
    const urlRegex =
      /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)/g;
    const urls = text.match(urlRegex) || [];

    // Find citation-like patterns
    const citationPatterns = [
      /\[\d+\]/g, // [1], [2], etc.
      /\(\w+\s*\d+\)/g, // (Smith 2020), (Johnson 2019), etc.
      /ref:\s*\w+/gi, // ref: something
    ];

    const citations = [];
    citationPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          citations.push({
            text: match,
            type: 'citation',
          });
        });
      }
    });

    return {
      urls,
      citations,
      citationCount: urls.length + citations.length,
      citationQuality: this.evaluateCitationQuality(urls, citations),
    };
  }

  // Evaluate quality of citations
  evaluateCitationQuality(urls, citations) {
    // Simple evaluation - in a real implementation, this would check domain reputations, etc.
    const totalCitations = urls.length + citations.length;

    if (totalCitations === 0) {
      return {
        score: 0,
        message: 'No citations found - inability to verify sources',
        severity: 'high',
      };
    }

    // Check for reputable domains (simplified)
    const reputableDomains = [
      'gov',
      'edu',
      'org',
      'nature.com',
      'science.com',
      'nytimes.com',
      'washingtonpost.com',
    ];
    const reputableCount = urls.filter(url => {
      try {
        const domain = new URL(url).hostname;
        return reputableDomains.some(repDomain => domain.includes(repDomain));
      } catch {
        return false;
      }
    }).length;

    const qualityScore = Math.round((reputableCount / totalCitations) * 100);

    let message, severity;
    if (qualityScore >= 70) {
      message = 'High-quality citations from reputable sources';
      severity = 'low';
    } else if (qualityScore >= 40) {
      message =
        'Moderate citation quality - some sources could be more reputable';
      severity = 'medium';
    } else {
      message = 'Low citation quality - many sources lack credibility';
      severity = 'high';
    }

    return {
      score: qualityScore,
      message,
      severity,
    };
  }

  // Detect potential image manipulation indicators in text
  analyzeImageContext(text) {
    // Look for phrases that might indicate image manipulation
    const suspiciousPhrases = [
      'photoshopped',
      'fake image',
      'doctored photo',
      'manipulated image',
      'altered picture',
      'staged photo',
    ];

    const suspiciousCount = suspiciousPhrases.filter(phrase =>
      text.toLowerCase().includes(phrase)
    ).length;

    return {
      suspiciousImageMentions: suspiciousCount,
      imageFlags:
        suspiciousCount > 0
          ? 'Potential image manipulation mentioned'
          : 'No image manipulation concerns mentioned',
    };
  }

  // Flag questionable content
  flagQuestionableContent(text) {
    const flags = [];

    // Check for conspiracy theory language
    const conspiracyTerms = [
      'deep state',
      'new world order',
      'they don\'t want you to know',
      'proof that',
      'wake up',
    ];
    const conspiracyCount = conspiracyTerms.filter(term =>
      text.toLowerCase().includes(term)
    ).length;

    if (conspiracyCount > 0) {
      flags.push({
        type: 'conspiracy_language',
        severity: 'high',
        message:
          'Contains language commonly associated with conspiracy theories',
      });
    }

    // Check for absolute claims
    const absoluteClaims = [
      'never',
      'always',
      'every',
      'none',
      'impossible',
      'guaranteed',
    ];
    const absoluteCount = absoluteClaims.filter(claim =>
      text.toLowerCase().includes(claim)
    ).length;

    if (absoluteCount > 3) {
      flags.push({
        type: 'absolute_claims',
        severity: 'medium',
        message: 'Contains excessive absolute claims that may be exaggerated',
      });
    }

    // Check for logical fallacies
    const fallacyPatterns = [
      'everyone knows that',
      'common sense tells us',
      'obviously',
      'clearly',
    ];

    const fallacyCount = fallacyPatterns.filter(pattern =>
      text.toLowerCase().includes(pattern)
    ).length;

    if (fallacyCount > 2) {
      flags.push({
        type: 'logical_fallacies',
        severity: 'medium',
        message: 'Contains language that may indicate logical fallacies',
      });
    }

    return flags;
  }

  // Perform complete AI content analysis
  async analyzeContent(text) {
    // In a real implementation, this would make API calls to AI services
    // For this demo, we'll simulate the analysis

    return new Promise(resolve => {
      setTimeout(() => {
        const writingStyle = this.analyzeWritingStyle(text);
        const factualClaims = this.identifyFactualClaims(text);
        const citations = this.analyzeCitations(text);
        const imageContext = this.analyzeImageContext(text);
        const questionableFlags = this.flagQuestionableContent(text);

        // Calculate overall trust score
        const trustScore = this.calculateTrustScore(
          writingStyle,
          citations,
          questionableFlags
        );

        resolve({
          writingStyle,
          factualClaims,
          citations,
          imageContext,
          questionableFlags,
          trustScore,
          analysisTimestamp: new Date().toISOString(),
        });
      }, 1000); // Simulate processing time
    });
  }

  // Calculate overall trust score based on analysis
  calculateTrustScore(writingStyle, citations, questionableFlags) {
    // Simple weighted scoring - in a real implementation, this would be more sophisticated
    let score = 100;

    // Deduct points for style issues
    if (writingStyle.emotionalLanguage > 5) score -= 15;
    if (writingStyle.superlativeUsage > 8) score -= 10;
    if (writingStyle.exclamationFrequency > 5) score -= 5;

    // Deduct points for citation issues
    if (citations.citationQuality.score < 40) score -= 20;
    else if (citations.citationQuality.score < 70) score -= 10;

    // Deduct points for questionable content
    questionableFlags.forEach(flag => {
      if (flag.severity === 'high') score -= 25;
      else if (flag.severity === 'medium') score -= 15;
      else if (flag.severity === 'low') score -= 5;
    });

    // Ensure score is between 0 and 100
    return Math.max(0, Math.min(100, Math.round(score)));
  }
}

// Export the AIContentAnalysis class
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AIContentAnalysis;
} else {
  window.AIContentAnalysis = AIContentAnalysis;
}
