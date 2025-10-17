const express = require('express');
const axios = require('axios');
const cors = require('cors');
const natural = require('natural');
const compromise = require('compromise');
const { franc } = require('franc');
const { OpenAI } = require('openai');
const logger = require('./logger');
require('dotenv').config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files from the root

// Log incoming requests
app.use((req, res, next) => {
  logger.info(`Incoming request: ${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });
  next();
});

// Sample API keys (these would need to be replaced with real keys)
// For demonstration purposes, I'm using placeholder values
const NEWS_API_KEYS = {
 guardian: process.env.GUARDIAN_API_KEY || 'test-guardian-key',
  newsapi: process.env.NEWSAPI_API_KEY || 'test-newsapi-key',
  mediastack: process.env.MEDIASTACK_API_KEY || 'test-mediastack-key',
  aylien: process.env.AYLIEN_API_KEY || 'test-aylien-key',
  reddit: process.env.REDDIT_API_KEY || 'test-reddit-key'
};

// Telugu language support functions
function isTelugu(text) {
  // Check if text contains Telugu characters (Unicode range: 0x0C00 to 0x0C7F)
  const teluguRegex = /[\u0C00-\u0C7F]/;
  return teluguRegex.test(text);
}

function extractTeluguKeywords(text, numKeywords = 10) {
  // For Telugu text, we'll use character frequency instead of word frequency
 // since Telugu is a complex script with compound characters
  const teluguChars = text.match(/[\u0C00-\u0C7F]/g) || [];
  
  const charCount = {};
 teluguChars.forEach(char => {
    charCount[char] = (charCount[char] || 0) + 1;
  });
  
  return Object.entries(charCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, numKeywords)
    .map(entry => entry[0]);
}

function extractKeywords(text, numKeywords = 10) {
  // Check if text is in Telugu
  if (isTelugu(text)) {
    return extractTeluguKeywords(text, numKeywords);
  }
  
  // Simple keyword extraction for English - in a real implementation, this would use NLP
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3 && !['this', 'that', 'have', 'from', 'with', 'which', 'when', 'where', 'who', 'what', 'why', 'how', 'will', 'would', 'could', 'should', 'than', 'then', 'been', 'said', 'says', 'say'].includes(word));

  const wordCount = {};
  words.forEach(word => {
    wordCount[word] = (wordCount[word] || 0) + 1;
  });

  return Object.entries(wordCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, numKeywords)
    .map(entry => entry[0]);
}

// Function to compare content similarity (enhanced for Telugu)
function calculateSimilarity(content1, content2) {
  // Check if either content is in Telugu
  if (isTelugu(content1) || isTelugu(content2)) {
    // For Telugu content, use character-based similarity
    const teluguChars1 = content1.match(/[\u0C00-\u0C7F]/g) || [];
    const teluguChars2 = content2.match(/[\u0C00-\u0C7F]/g) || [];
    
    const commonChars = teluguChars1.filter(char => teluguChars2.includes(char));
    const totalChars = new Set([...teluguChars1, ...teluguChars2]).size;
    
    return totalChars > 0 ? (commonChars.length / totalChars) * 100 : 0;
  } else {
    // For English content, use the original keyword-based similarity
    const keywords1 = extractKeywords(content1);
    const keywords2 = extractKeywords(content2);
    
    const commonKeywords = keywords1.filter(keyword => keywords2.includes(keyword));
    const totalKeywords = new Set([...keywords1, ...keywords2]).size;
    
    return totalKeywords > 0 ? (commonKeywords.length / totalKeywords) * 100 : 0;
  }
}

// Function to perform AI content analysis with Telugu support using OpenAI
async function performAIAnalysis(articleContent) {
  // Detect language
  const language = franc(articleContent);
  const isTeluguContent = isTelugu(articleContent) || language === 'tel';
  
  try {
    // Call OpenAI API for content analysis
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are an expert fact-checker and content analyzer. Analyze the provided article content and assess its authenticity, reliability, and trustworthiness. Provide detailed analysis in the following JSON format: {
            "language": "detected language (English or Telugu)",
            "writingStyle": {
              "avgSentenceLength": number,
              "avgWordLength": number,
              "emotionalLanguage": number (percentage),
              "superlativeUsage": number (percentage),
              "exclamationFrequency": number,
              "questionFrequency": number,
              "styleFlags": array of objects with type, severity, and message
            },
            "factualClaims": array of objects with text, position, indicator, and confidence,
            "citations": {
              "urls": array of URLs found,
              "citations": array of citation patterns found,
              "citationCount": number,
              "citationQuality": object with score, message, and severity
            },
            "imageContext": {
              "suspiciousImageMentions": number,
              "imageFlags": string
            },
            "questionableFlags": array of objects with type, severity, and message,
            "trustScore": number (0-100),
            "analysisTimestamp": string (ISO format)
          }

          Be thorough in your analysis and consider the following factors:
          - Writing style and language use
          - Presence of factual claims and their support
          - Citation quality and reliability
          - Use of emotional or sensational language
          - Presence of conspiracy theories or logical fallacies
          - Overall trustworthiness based on these factors

          Respond only with the JSON object and nothing else.`
        },
        {
          role: "user",
          content: `Please analyze the following article content:\n\n${articleContent.substring(0, 4000)}` // Limit content to stay within token limits
        }
      ],
      temperature: 0.1, // Reduced temperature for more consistent responses
      max_tokens: 1500
    });

    // Parse the response from OpenAI
    const aiAnalysis = JSON.parse(response.choices[0].message.content.trim());
    
    return aiAnalysis;
  } catch (error) {
    console.error('Error with OpenAI API:', error);
    // Fallback to original implementation if API call fails
    return new Promise((resolve) => {
      setTimeout(() => {
        if (isTeluguContent) {
          // Simulate analysis results for Telugu content
          const sentences = articleContent.split(/[.!?।॥\u0C64\u0C65]+/).filter(s => s.trim().length > 0); // Telugu sentence separators
          const teluguChars = articleContent.match(/[\u0C00-\u0C7F]/g) || [];
          
          const avgSentenceLength = sentences.length > 0 
            ? sentences.reduce((sum, sentence) => {
                const sentenceChars = sentence.match(/[\u0C00-\u0C7F]/g) || [];
                return sum + sentenceChars.length;
              }, 0) / sentences.length
            : 0;
          
          // For Telugu, we'll count characters instead of words
          const avgWordLength = teluguChars.length > 0 
            ? teluguChars.length / Math.max(1, sentences.length)
            : 0;
          
          // Telugu-specific emotional indicators (common Telugu emotional words in Roman script or translated)
          const teluguEmotionalWords = ['షాకింగ్', 'షాకింగ్', 'అద్భుతమైన', 'అద్భుతమైన', 'గొప్ప', 'చెడు', 'భయంకరమైన', 'అద్భుతమైన'];
          const emotionalCount = teluguEmotionalWords.filter(word => articleContent.includes(word)).length;
          
          // Count Telugu-specific superlatives
          const teluguSuperlativeWords = ['ఉత్తమ', 'అసలు', 'అత్యుత్తమ', 'అతి', 'అత్యంత', 'అత్యలా', 'సంపూర్ణంగా'];
          const superlativeCount = teluguSuperlativeWords.filter(word => articleContent.includes(word)).length;
          
          // Count Telugu question and exclamation characters
          const questionCount = (articleContent.match(/[?్?]/g) || []).length;
          const exclamationCount = (articleContent.match(/[!్!]/g) || []).length;
          
          const emotionalLanguagePercentage = teluguChars.length > 0 
            ? Math.round((emotionalCount / teluguChars.length) * 100 * 100) / 100 
            : 0;
          const superlativeUsagePercentage = teluguChars.length > 0 
            ? Math.round((superlativeCount / teluguChars.length) * 10) / 10 
            : 0;
          
          // Identify style flags for Telugu content
          const styleFlags = [];
          if (avgSentenceLength > 25) {
            styleFlags.push({
              type: 'complex_sentences',
              severity: 'medium',
              message: 'చాలా పొడవైన వాక్యాలు సంక్లిష్టమైన లేదా గందరగోళపరిచే రచనను సూచిస్తాయి (Very long sentences may indicate complex or confusing writing)'
            });
          }
          if (emotionalCount > 5) {
            styleFlags.push({
              type: 'emotional_language',
              severity: 'high',
              message: 'అతిగా భావోద్వేగ భాష సెన్సేషనల్ చేసిన కంటెంట్ లో తరచుగా కనిపిస్తుంది (Excessive emotional language often found in sensationalized content)'
            });
          }
          if (superlativeCount > 10) {
            styleFlags.push({
              type: 'superlative_overuse',
              severity: 'medium',
              message: 'అతిశయోక్తి ఉపయోగం అతిగా ఉండటం అతిగా చెప్పబడిన వాటిని సూచిస్తుంది (Overuse of superlatives may indicate exaggerated claims)'
            });
          }
          if (exclamationCount > 3) {
            styleFlags.push({
              type: 'exclamation_overuse',
              severity: 'low',
              message: 'ఎక్కువ ఉద్దీపన గుర్తులు క్లిక్ బైట్ వంటి రచనను సూచిస్తాయి (Frequent exclamation marks may indicate clickbait-style writing)'
            });
          }
          
          // Identify factual claims in Telugu
          const teluguClaimIndicators = [
            'పరిశోధనలు చూపిస్తున్నాయి',
            'పరిశోధన సూచిస్తుంది',
            'ప్రకారం',
            'నిపుణులు చెబుతున్నారు',
            'శాస్త్రవేత్తలు కనుగొన్నారు',
            'ఇది నిరూపించబడింది',
            'నిజం:',
            'అస్సలు కాదు',
            'వాటిని తోసిపుచ్చలేం'
          ];
          
          const claims = [];
          sentences.forEach((sentence, index) => {
            const lowerSentence = sentence.toLowerCase();
            teluguClaimIndicators.forEach(indicator => {
              if (lowerSentence.includes(indicator.toLowerCase())) {
                claims.push({
                  text: sentence.trim(),
                  position: index,
                  indicator: indicator,
                  confidence: Math.round(((sentence.length / 100) + (sentence.includes('http') ? 0.8 : 0.2) + (sentence.toLowerCase().includes('definitely') ? 0.9 : 0.4)) / 3 * 100)
                });
              }
            });
          });
          
          // Analyze citations in Telugu content
          const urlRegex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)/g;
          const urls = articleContent.match(urlRegex) || [];
          
          const citationPatterns = [
            /\[\d+\]/g, // [1], [2], etc.
            /\(\w+\s*\d+\)/g, // (Smith 2020), (Johnson 2019), etc.
            /ref:\s*\w+/gi // ref: something
          ];
          
          const citations = [];
          citationPatterns.forEach(pattern => {
            const matches = articleContent.match(pattern);
            if (matches) {
              matches.forEach(match => {
                citations.push({
                  text: match,
                  type: 'citation'
                });
              });
            }
          });
          
          // Evaluate citation quality for Telugu content
          const totalCitations = urls.length + citations.length;
          let citationQuality = {
            score: 0,
            message: 'సరస్సులను తనిఖీ చేయడం లేదు - వనరులను ధృవీకరించడం సాధ్యం కాదు (No citations found - inability to verify sources)',
            severity: 'high'
          };
          
          if (totalCitations > 0) {
            // For Telugu content, check for Telugu news domains
            const reputableDomains = ['gov', 'edu', 'org', 'telugu.ac.in', 'telugunews.com', 'eenadu.net', 'sakshi.com'];
            const reputableCount = urls.filter(url => {
              try {
                const domain = new URL(url).hostname;
                return reputableDomains.some(repDomain => domain.includes(repDomain));
              } catch {
                return false;
              }
            }).length;
            
            const qualityScore = Math.round((reputableCount / totalCitations) * 10);
            if (qualityScore >= 70) {
              citationQuality = {
                score: qualityScore,
                message: 'అత్యుత్తమ నాణ్యత గల ఉద్దరణలు ప్రతిష్టాత్మక వనరుల నుండి (High-quality citations from reputable sources)',
                severity: 'low'
              };
            } else if (qualityScore >= 40) {
              citationQuality = {
                score: qualityScore,
                message: 'మధ్యస్థ నాణ్యత గల ఉద్దరణలు - కొన్ని వనరులు మరింత ప్రతిష్టాత్మకంగా ఉండవచ్చు (Moderate citation quality - some sources could be more reputable)',
                severity: 'medium'
              };
            } else {
              citationQuality = {
                score: qualityScore,
                message: 'తక్కువ నాణ్యత గల ఉద్దరణలు - చాలా వనరులకు విశ్వసనీయత లేదు (Low citation quality - many sources lack credibility)',
                severity: 'high'
              };
            }
          }
          
          // Flag questionable content in Telugu
          const questionableFlags = [];
          const teluguConspiracyTerms = ['కుట్ర', 'కొత్త ప్రపంచ క్రమం', 'వారు మీకు తెలియకుండా ఉంచాలనుకుంటున్నారు', 'సాక్ష్యం ఉంది', 'లేపనం'];
          const conspiracyCount = teluguConspiracyTerms.filter(term =>
            articleContent.toLowerCase().includes(term.toLowerCase())
          ).length;
          
          if (conspiracyCount > 0) {
            questionableFlags.push({
              type: 'conspiracy_language',
              severity: 'high',
              message: 'కుట్ర సిద్ధాంతాలతో సంబంధం ఉన్న భాషను కలిగి ఉంది (Contains language commonly associated with conspiracy theories)'
            });
          }
          
          const teluguAbsoluteClaims = ['ఎప్పటిలా', 'ఎప్పుడూ', 'ప్రతిదీ', 'ఏమీ', 'అసాధ్యం', 'హామీ'];
          const absoluteCount = teluguAbsoluteClaims.filter(claim =>
            articleContent.toLowerCase().includes(claim.toLowerCase())
          ).length;
          
          if (absoluteCount > 3) {
            questionableFlags.push({
              type: 'absolute_claims',
              severity: 'medium',
              message: 'అతిగా ఉన్న సంపూర్ణ వాదనలు అతిగా ఉన్నాయి ఇది అతిగా ఉన్న దావాలను సూచిస్తుంది (Contains excessive absolute claims that may be exaggerated)'
            });
          }
          
          const teluguFallacyPatterns = [
            'ప్రతి ఒక్కరూ తెలుసు',
            'సాధారణ సెన్స్ మాకు చెబుతుంది',
            'స్పష్టంగా',
            'స్పష్టం'
          ];
          
          const fallacyCount = teluguFallacyPatterns.filter(pattern =>
            articleContent.toLowerCase().includes(pattern.toLowerCase())
          ).length;
          
          if (fallacyCount > 2) {
            questionableFlags.push({
              type: 'logical_fallacies',
              severity: 'medium',
              message: 'తార్కిక తప్పుడు పొరపాట్లను సూచించే భాషను కలిగి ఉంది (Contains language that may indicate logical fallacies)'
            });
          }
          
          // Calculate trust score for Telugu content
          let trustScore = 100;
          if (emotionalLanguagePercentage > 5) trustScore -= 15;
          if (superlativeUsagePercentage > 8) trustScore -= 10;
          if (exclamationCount > 5) trustScore -= 5;
          if (citationQuality.score < 40) trustScore -= 20;
          else if (citationQuality.score < 70) trustScore -= 10;
          questionableFlags.forEach(flag => {
            if (flag.severity === 'high') trustScore -= 25;
            else if (flag.severity === 'medium') trustScore -= 15;
            else if (flag.severity === 'low') trustScore -= 5;
          });
          trustScore = Math.max(0, Math.min(100, Math.round(trustScore)));
          
          resolve({
            language: 'Telugu',
            writingStyle: {
              avgSentenceLength: Math.round(avgSentenceLength * 10) / 100,
              avgWordLength: Math.round(avgWordLength * 100) / 10,
              emotionalLanguage: emotionalLanguagePercentage,
              superlativeUsage: superlativeUsagePercentage,
              exclamationFrequency: exclamationCount,
              questionFrequency: questionCount,
              styleFlags: styleFlags
            },
            factualClaims: claims,
            citations: {
              urls: urls,
              citations: citations,
              citationCount: totalCitations,
              citationQuality: citationQuality
            },
            imageContext: {
              suspiciousImageMentions: 0, // Simplified for demo
              imageFlags: 'చిత్రాల జోకొప్పిడి సంబంధిత సమస్యలు పేర్కొనబడలేదు (No image manipulation concerns mentioned)'
            },
            questionableFlags: questionableFlags,
            trustScore: trustScore,
            analysisTimestamp: new Date().toISOString()
          });
        } else {
          // Original analysis for English content
          const sentences = articleContent.split(/[.!?]+/).filter(s => s.trim().length > 0);
          const words = articleContent.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 0);

          const avgSentenceLength = sentences.reduce((sum, sentence) => sum + sentence.split(/\s+/).length, 0) / sentences.length;
          const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / words.length;

          // Count emotional language indicators
          const emotionalWords = ['shocking', 'unbelievable', 'outrageous', 'incredible', 'amazing', 'terrible', 'horrible', 'awful'];
          const emotionalCount = words.filter(word => emotionalWords.includes(word)).length;

          // Count superlatives
          const superlativeWords = ['best', 'worst', 'greatest', 'most', 'least', 'extremely', 'absolutely', 'completely'];
          const superlativeCount = words.filter(word => superlativeWords.includes(word)).length;

          // Count exclamation marks and question marks
          const exclamationCount = (articleContent.match(/!/g) || []).length;
          const questionCount = (articleContent.match(/\?/g) || []).length;

          const emotionalLanguagePercentage = Math.round((emotionalCount / words.length) * 100 * 100) / 100;
          const superlativeUsagePercentage = Math.round((superlativeCount / words.length) * 10) / 10;

          // Identify style flags
          const styleFlags = [];
          if (avgSentenceLength > 25) {
            styleFlags.push({
              type: 'complex_sentences',
              severity: 'medium',
              message: 'Very long sentences may indicate complex or confusing writing'
            });
          }
          if (emotionalCount > 5) {
            styleFlags.push({
              type: 'emotional_language',
              severity: 'high',
              message: 'Excessive emotional language often found in sensationalized content'
            });
          }
          if (superlativeCount > 10) {
            styleFlags.push({
              type: 'superlative_overuse',
              severity: 'medium',
              message: 'Overuse of superlatives may indicate exaggerated claims'
            });
          }
          if (exclamationCount > 3) {
            styleFlags.push({
              type: 'exclamation_overuse',
              severity: 'low',
              message: 'Frequent exclamation marks may indicate clickbait-style writing'
            });
          }

          // Identify factual claims
          const claimIndicators = [
            'studies show',
            'research indicates',
            'according to',
            'experts say',
            'scientists found',
            'it is proven',
            'fact:', // This would be a red flag as real facts don't need labels
            'undeniable',
            'cannot be disputed'
          ];

          const claims = [];
          sentences.forEach((sentence, index) => {
            const lowerSentence = sentence.toLowerCase();
            claimIndicators.forEach(indicator => {
              if (lowerSentence.includes(indicator)) {
                claims.push({
                  text: sentence.trim(),
                  position: index,
                  indicator: indicator,
                  confidence: Math.round(((sentence.length / 100) + (sentence.includes('http') ? 0.8 : 0.2) + (sentence.toLowerCase().includes('definitely') ? 0.9 : 0.4)) / 3 * 100)
                });
              }
            });
          });

          // Analyze citations
          const urlRegex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)/g;
          const urls = articleContent.match(urlRegex) || [];

          const citationPatterns = [
            /\[\d+\]/g, // [1], [2], etc.
            /\(\w+\s*\d+\)/g, // (Smith 2020), (Johnson 2019), etc.
            /ref:\s*\w+/gi // ref: something
          ];

          const citations = [];
          citationPatterns.forEach(pattern => {
            const matches = articleContent.match(pattern);
            if (matches) {
              matches.forEach(match => {
                citations.push({
                  text: match,
                  type: 'citation'
                });
              });
            }
          });

          // Evaluate citation quality
          const totalCitations = urls.length + citations.length;
          let citationQuality = {
            score: 0,
            message: 'No citations found - inability to verify sources',
            severity: 'high'
          };

          if (totalCitations > 0) {
            const reputableDomains = ['gov', 'edu', 'org', 'nature.com', 'science.com', 'nytimes.com', 'washingtonpost.com'];
            const reputableCount = urls.filter(url => {
              try {
                const domain = new URL(url).hostname;
                return reputableDomains.some(repDomain => domain.includes(repDomain));
              } catch {
                return false;
              }
            }).length;

            const qualityScore = Math.round((reputableCount / totalCitations) * 10);
            if (qualityScore >= 70) {
              citationQuality = {
                score: qualityScore,
                message: 'High-quality citations from reputable sources',
                severity: 'low'
              };
            } else if (qualityScore >= 40) {
              citationQuality = {
                score: qualityScore,
                message: 'Moderate citation quality - some sources could be more reputable',
                severity: 'medium'
              };
            } else {
              citationQuality = {
                score: qualityScore,
                message: 'Low citation quality - many sources lack credibility',
                severity: 'high'
              };
            }
          }

          // Flag questionable content
          const questionableFlags = [];
          const conspiracyTerms = ['deep state', 'new world order', 'they don\'t want you to know', 'proof that', 'wake up'];
          const conspiracyCount = conspiracyTerms.filter(term =>
            articleContent.toLowerCase().includes(term)
          ).length;

          if (conspiracyCount > 0) {
            questionableFlags.push({
              type: 'conspiracy_language',
              severity: 'high',
              message: 'Contains language commonly associated with conspiracy theories'
            });
          }

          const absoluteClaims = ['never', 'always', 'every', 'none', 'impossible', 'guaranteed'];
          const absoluteCount = absoluteClaims.filter(claim =>
            articleContent.toLowerCase().includes(claim)
          ).length;

          if (absoluteCount > 3) {
            questionableFlags.push({
              type: 'absolute_claims',
              severity: 'medium',
              message: 'Contains excessive absolute claims that may be exaggerated'
            });
          }

          const fallacyPatterns = [
            'everyone knows that',
            'common sense tells us',
            'obviously',
            'clearly'
          ];

          const fallacyCount = fallacyPatterns.filter(pattern =>
            articleContent.toLowerCase().includes(pattern)
          ).length;

          if (fallacyCount > 2) {
            questionableFlags.push({
              type: 'logical_fallacies',
              severity: 'medium',
              message: 'Contains language that may indicate logical fallacies'
            });
          }

          // Calculate trust score
          let trustScore = 100;
          if (emotionalLanguagePercentage > 5) trustScore -= 15;
          if (superlativeUsagePercentage > 8) trustScore -= 10;
          if (exclamationCount > 5) trustScore -= 5;
          if (citationQuality.score < 40) trustScore -= 20;
          else if (citationQuality.score < 70) trustScore -= 10;
          questionableFlags.forEach(flag => {
            if (flag.severity === 'high') trustScore -= 25;
            else if (flag.severity === 'medium') trustScore -= 15;
            else if (flag.severity === 'low') trustScore -= 5;
          });
          trustScore = Math.max(0, Math.min(100, Math.round(trustScore)));

          resolve({
            language: 'English',
            writingStyle: {
              avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
              avgWordLength: Math.round(avgWordLength * 100) / 10,
              emotionalLanguage: emotionalLanguagePercentage,
              superlativeUsage: superlativeUsagePercentage,
              exclamationFrequency: exclamationCount,
              questionFrequency: questionCount,
              styleFlags: styleFlags
            },
            factualClaims: claims,
            citations: {
              urls: urls,
              citations: citations,
              citationCount: totalCitations,
              citationQuality: citationQuality
            },
            imageContext: {
              suspiciousImageMentions: 0, // Simplified for demo
              imageFlags: 'No image manipulation concerns mentioned'
            },
            questionableFlags: questionableFlags,
            trustScore: trustScore,
            analysisTimestamp: new Date().toISOString()
          });
        }
      }, 500); // Simulate processing time
    });
  }
}

// Function to check content against news sources (with Telugu support)
async function checkAgainstSources(articleTitle, articleContent) {
  // Detect if content is in Telugu
  const isTeluguContent = isTelugu(articleContent) || franc(articleContent) === 'tel';
  
  // Extract keywords from the article content for searching
  const keywords = extractKeywords(articleContent, 5); // Get top 5 keywords
  const searchQuery = keywords.length > 0 ? keywords.join(' ') : articleTitle.split(' ').slice(0, 3).join(' ');
  
  const matchingSources = [];
  const sourcesChecked = [];
  let totalSources = 0;
  
  // Try Guardian API first
  try {
    const guardianApiKey = process.env.GUARDIAN_API_KEY;
    if (guardianApiKey && guardianApiKey !== 'test-guardian-key' && guardianApiKey !== 'your_guardian_api_key_here') {
      const guardianResponse = await axios.get('https://content.guardianapis.com/search', {
        params: {
          'api-key': guardianApiKey,
          'q': searchQuery,
          'show-fields': 'body,trailText,headline',
          'page-size': 5
        },
        timeout: 5000
      });
      
      if (guardianResponse.data && guardianResponse.data.response && guardianResponse.data.response.results) {
        const guardianResults = guardianResponse.data.response.results;
        sourcesChecked.push('The Guardian');
        totalSources += guardianResults.length;
        
        for (const article of guardianResults) {
          const similarity = calculateSimilarity(articleContent, article.fields?.body || article.webTitle || '');
          if (similarity > 30) { // Only include if similarity is above threshold
            matchingSources.push({
              url: article.webUrl,
              title: article.webTitle || article.sectionName,
              source: 'The Guardian',
              matchType: similarity > 70 ? 'high' : similarity > 40 ? 'medium' : 'low',
              similarity: Math.round(similarity)
            });
          }
        }
      }
    }
  } catch (guardianError) {
    console.error('Error fetching from Guardian API:', guardianError.message);
  }

  // Try Mediastack API
  try {
    const mediastackApiKey = process.env.MEDIASTACK_API_KEY;
    if (mediastackApiKey && mediastackApiKey !== 'test-mediastack-key' && mediastackApiKey !== 'your_mediastack_api_key_here') {
      const mediastackResponse = await axios.get('http://api.mediastack.com/v1/news', {
        params: {
          access_key: mediastackApiKey,
          keywords: searchQuery,
          languages: 'en',
          limit: 5
        },
        timeout: 5000
      });
      
      if (mediastackResponse.data && mediastackResponse.data.data) {
        const mediastackResults = mediastackResponse.data.data;
        sourcesChecked.push('Mediastack');
        totalSources += mediastackResults.length;
        
        for (const article of mediastackResults) {
          const articleText = `${article.title} ${article.description} ${article.content || ''}`;
          const similarity = calculateSimilarity(articleContent, articleText);
          if (similarity > 30) { // Only include if similarity is above threshold
            matchingSources.push({
              url: article.url,
              title: article.title,
              source: article.source || 'Mediastack',
              matchType: similarity > 70 ? 'high' : similarity > 40 ? 'medium' : 'low',
              similarity: Math.round(similarity)
            });
          }
        }
      }
    }
  } catch (mediastackError) {
    console.error('Error fetching from Mediastack API:', mediastackError.message);
  }

  // Calculate overall agreement based on matching sources
  const agreementSummary = {
    high: matchingSources.filter(s => s.matchType === 'high').length,
    medium: matchingSources.filter(s => s.matchType === 'medium').length,
    low: matchingSources.filter(s => s.matchType === 'low').length,
    total: matchingSources.length
  };

  // Calculate overall agreement percentage
  let overallAgreement = 0;
  if (matchingSources.length > 0) {
    const totalSimilarity = matchingSources.reduce((sum, source) => sum + source.similarity, 0);
    overallAgreement = Math.round(totalSimilarity / matchingSources.length);
  }

  return {
    sourcesChecked: sourcesChecked,
    totalSources: totalSources,
    matchingSources: matchingSources,
    overallAgreement: overallAgreement,
    agreementSummary: agreementSummary
  };
}

// Function to determine if content is real or fake news based on AI analysis
function determineRealOrFake(aiAnalysis) {
  // Simple heuristic to determine if content is real or fake news based on trust score and flags
  const trustScore = aiAnalysis.trustScore;
  const questionableFlags = aiAnalysis.questionableFlags;
  const styleFlags = aiAnalysis.writingStyle.styleFlags;
  const citationQuality = aiAnalysis.citations.citationQuality;
  
  // If trust score is high and there are few flags, consider it real news
  if (trustScore >= 70 && questionableFlags.length === 0 && styleFlags.length === 0) {
    return {
      isRealNews: true,
      confidence: trustScore,
      message: 'Content appears to be authentic based on analysis'
    };
  }
  
  // If trust score is low or there are significant questionable flags, consider it fake news
  if (trustScore < 50 || questionableFlags.some(flag => flag.severity === 'high')) {
    return {
      isRealNews: false,
      confidence: 100 - trustScore,
      message: 'Content appears to be potentially fake based on analysis'
    };
  }
  
  // For medium trust scores, evaluate based on other factors
  if (citationQuality.severity === 'high' || citationQuality.score < 30) {
    return {
      isRealNews: false,
      confidence: Math.max(50, 100 - trustScore),
      message: 'Content has low citation quality which affects authenticity'
    };
  }
  
  // Default to the trust score for ambiguous cases
  return {
    isRealNews: trustScore >= 60,
    confidence: trustScore,
    message: trustScore >= 60 ? 'Content appears to be authentic but with some concerns' : 'Content appears to be potentially fake with some authentic elements'
  };
}

// API endpoint to verify an article
app.post('/api/verify', async (req, res) => {
  try {
    const { url, title, content } = req.body;

    // Validate request body
    if (!url) {
      return res.status(400).json({ 
        error: 'URL is required', 
        details: { url: !!url }
      });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch (urlError) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Fetch the content from the URL using a server-side request to avoid CORS issues
    let articleContent = '';
    try {
      // Using a simple HTTP request to fetch the content
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 10000 // 10 second timeout - was incorrectly labeled
      });
      
      // Extract text content from HTML - in a real implementation, you'd want to use
      // a more sophisticated HTML parsing library like jsdom or cheerio to extract
      // just the article text and avoid script/style content
      articleContent = response.data.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      
      // Limit content length to prevent processing very large articles
      if (articleContent.length > 10000) {
        articleContent = articleContent.substring(0, 10000);
      }
    } catch (fetchError) {
      console.error('Error fetching URL content:', fetchError.message);
      // If we can't fetch the content, return an error but provide a fallback
      articleContent = `Content could not be fetched from the URL. This may indicate the site has restrictions or the URL is invalid. Error: ${fetchError.message}`;
    }

    // Perform AI content analysis
    const aiAnalysis = await performAIAnalysis(articleContent);

    // Determine if the content is real or fake news based on AI analysis
    const realOrFakeResult = determineRealOrFake(aiAnalysis);

    // In a real implementation, we would fetch the article content from the URL
    // For this demo, we'll use the content provided in the request
    const verificationResult = await checkAgainstSources(title || 'Article', articleContent);

    res.json({
      url,
      status: 'verified',
      language: aiAnalysis.language,
      aiAnalysis,
      realOrFake: realOrFakeResult,
      ...verificationResult
    });
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ 
      error: 'Verification failed', 
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Add error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    timestamp: new Date().toISOString()
  });
});

// Handle 404 for undefined routes
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
});

// Serve the main page
app.get('/', (req, res) => {
  logger.info('Serving main page', { ip: req.ip });
  res.sendFile(__dirname + '/index.html');
});

app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`, {
    port: PORT,
    environment: process.env.NODE_ENV || 'development'
  });
  console.log(`Server is running on port ${PORT}`);
});
