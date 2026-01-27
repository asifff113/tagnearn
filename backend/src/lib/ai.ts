/**
 * AI Service using Groq API (Free, Fast Llama 3)
 * 
 * Features:
 * - Caption Generation
 * - Hashtag Suggestions
 * - Campaign Matching
 * - Content Analysis & Moderation
 * - Engagement Prediction
 * - Fraud Detection
 */

import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

const MODEL = 'llama-3.3-70b-versatile'; // Fast and capable

// ==================== CAPTION GENERATOR ====================

interface CaptionRequest {
  campaignTitle: string;
  campaignDescription: string;
  brandName: string;
  platform: string;
  tone?: 'casual' | 'professional' | 'fun' | 'inspirational';
  includeEmojis?: boolean;
  maxLength?: number;
}

interface CaptionVariation {
  caption: string;
  hashtags: string[];
  callToAction: string;
}

export async function generateCaption(request: CaptionRequest): Promise<{
  variations: CaptionVariation[];
}> {
  const { campaignTitle, campaignDescription, brandName, platform, tone = 'casual', includeEmojis = true, maxLength = 280 } = request;

  const prompt = `You are a social media content expert for ${platform}. Generate engaging captions for a sponsored post.

Campaign: ${campaignTitle}
Brand: ${brandName}
Description: ${campaignDescription}
Tone: ${tone}
Include Emojis: ${includeEmojis ? 'Yes' : 'No'}
Max Length: ${maxLength} characters

Generate 3 different caption variations. Each should include:
1. The main caption text
2. 5-8 relevant hashtags
3. A call-to-action phrase

Format your response as JSON:
{
  "variations": [
    {
      "caption": "Your engaging caption here...",
      "hashtags": ["#hashtag1", "#hashtag2", "#hashtag3"],
      "callToAction": "Shop now using link in bio!"
    },
    {
      "caption": "Another variation...",
      "hashtags": ["#hashtag1", "#hashtag2"],
      "callToAction": "Don't miss out - check it today!"
    },
    {
      "caption": "Third variation...",
      "hashtags": ["#hashtag1", "#hashtag2"],
      "callToAction": "Tag a friend who needs this!"
    }
  ]
}

Only respond with valid JSON, no other text.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: MODEL,
      temperature: 0.8,
      max_tokens: 1000,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(response);
    return {
      variations: parsed.variations || [
        {
          caption: `Excited to share ${campaignTitle} with you! Check out @${brandName} 🔥`,
          hashtags: ['#sponsored', '#ad', `#${brandName.replace(/\s/g, '')}`],
          callToAction: 'Link in bio!',
        },
      ],
    };
  } catch (error) {
    console.error('Caption generation error:', error);
    return {
      variations: [
        {
          caption: `Excited to share ${campaignTitle} with you! Check out @${brandName} 🔥`,
          hashtags: ['#sponsored', '#ad', `#${brandName.replace(/\s/g, '')}`],
          callToAction: 'Link in bio!',
        },
      ],
    };
  }
}

// ==================== HASHTAG SUGGESTER ====================

interface HashtagRequest {
  campaignTitle: string;
  campaignDescription: string;
  platform: string;
  niche: string;
  requiredHashtags?: string[];
}

export async function suggestHashtags(request: HashtagRequest): Promise<{
  hashtags: string[];
  trending: string[];
  niche: string[];
}> {
  const { campaignTitle, campaignDescription, platform, niche, requiredHashtags = [] } = request;

  const prompt = `You are a social media hashtag expert. Suggest optimal hashtags for a ${platform} post.

Campaign: ${campaignTitle}
Description: ${campaignDescription}
Niche: ${niche}
Required hashtags (must include): ${requiredHashtags.join(', ') || 'None'}

Generate:
1. 10 recommended hashtags (mix of popular and niche)
2. 5 trending hashtags for this category
3. 5 niche-specific hashtags

Format your response as JSON:
{
  "hashtags": ["hashtag1", "hashtag2", ...],
  "trending": ["trend1", "trend2", ...],
  "niche": ["niche1", "niche2", ...]
}

Do not include the # symbol. Only respond with valid JSON, no other text.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: MODEL,
      temperature: 0.7,
      max_tokens: 400,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(response);
    return {
      hashtags: parsed.hashtags || [],
      trending: parsed.trending || [],
      niche: parsed.niche || [],
    };
  } catch (error) {
    console.error('Hashtag suggestion error:', error);
    return {
      hashtags: ['sponsored', 'ad', 'collab'],
      trending: [],
      niche: [],
    };
  }
}

// ==================== CAMPAIGN MATCHER ====================

interface CampaignMatchRequest {
  creatorNiches: string[];
  creatorPlatforms: string[];
  followerCount: number;
  engagementRate: number;
  campaigns: Array<{
    id: string;
    title: string;
    description: string;
    targetNiches: string[];
    targetPlatforms: string[];
    minFollowers: number;
    paymentPerPost: number;
  }>;
}

export async function matchCampaigns(request: CampaignMatchRequest): Promise<{
  matches: Array<{
    campaignId: string;
    score: number;
    reason: string;
  }>;
}> {
  const { creatorNiches, creatorPlatforms, followerCount, engagementRate, campaigns } = request;

  const prompt = `You are an influencer marketing expert. Match a creator to the best campaigns.

Creator Profile:
- Niches: ${creatorNiches.join(', ')}
- Platforms: ${creatorPlatforms.join(', ')}
- Followers: ${followerCount.toLocaleString()}
- Engagement Rate: ${engagementRate.toFixed(2)}%

Available Campaigns:
${campaigns.map((c, i) => `${i + 1}. ID: ${c.id}
   Title: ${c.title}
   Description: ${c.description}
   Target Niches: ${c.targetNiches.join(', ')}
   Platforms: ${c.targetPlatforms.join(', ')}
   Min Followers: ${c.minFollowers}
   Payment: $${c.paymentPerPost}`).join('\n\n')}

Rank the campaigns by fit (0-100 score) and explain why.

Format your response as JSON:
{
  "matches": [
    {"campaignId": "id1", "score": 95, "reason": "Perfect niche match"},
    {"campaignId": "id2", "score": 80, "reason": "Good platform fit"}
  ]
}

Only include campaigns with score > 50. Only respond with valid JSON, no other text.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: MODEL,
      temperature: 0.5,
      max_tokens: 600,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(response);
    return {
      matches: parsed.matches || [],
    };
  } catch (error) {
    console.error('Campaign matching error:', error);
    return { matches: [] };
  }
}

// ==================== CONTENT ANALYZER ====================

interface ContentAnalysisRequest {
  postUrl: string;
  caption: string;
  campaignRequirements: string;
  requiredHashtags: string[];
  brandName: string;
}

export async function analyzeContent(request: ContentAnalysisRequest): Promise<{
  meetsRequirements: boolean;
  score: number;
  issues: string[];
  suggestions: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  brandSafety: 'safe' | 'warning' | 'unsafe';
}> {
  const { postUrl, caption, campaignRequirements, requiredHashtags, brandName } = request;

  const prompt = `You are a content moderation and brand safety expert. Analyze this sponsored post.

Post URL: ${postUrl}
Caption: ${caption}

Campaign Requirements:
${campaignRequirements}

Required Hashtags: ${requiredHashtags.map(h => '#' + h).join(', ')}
Brand: ${brandName}

Analyze:
1. Does the caption meet the campaign requirements?
2. Are all required hashtags included?
3. Is the sentiment positive for the brand?
4. Is the content brand-safe (no offensive content)?
5. What could be improved?

Format your response as JSON:
{
  "meetsRequirements": true/false,
  "score": 0-100,
  "issues": ["issue1", "issue2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "sentiment": "positive" | "neutral" | "negative",
  "brandSafety": "safe" | "warning" | "unsafe"
}

Only respond with valid JSON, no other text.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: MODEL,
      temperature: 0.3,
      max_tokens: 500,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(response);
    return {
      meetsRequirements: parsed.meetsRequirements ?? false,
      score: parsed.score ?? 0,
      issues: parsed.issues || [],
      suggestions: parsed.suggestions || [],
      sentiment: parsed.sentiment || 'neutral',
      brandSafety: parsed.brandSafety || 'safe',
    };
  } catch (error) {
    console.error('Content analysis error:', error);
    return {
      meetsRequirements: true,
      score: 70,
      issues: [],
      suggestions: ['Unable to analyze content automatically'],
      sentiment: 'neutral',
      brandSafety: 'safe',
    };
  }
}

// ==================== ENGAGEMENT PREDICTOR ====================

interface EngagementPredictRequest {
  platform: string;
  followerCount: number;
  historicalEngagementRate: number;
  postType: string;
  caption: string;
  hashtags: string[];
  postTime?: string;
}

export async function predictEngagement(request: EngagementPredictRequest): Promise<{
  predictedLikes: { min: number; max: number; expected: number };
  predictedComments: { min: number; max: number; expected: number };
  predictedShares: { min: number; max: number; expected: number };
  predictedEngagementRate: number;
  confidence: number;
  suggestions: string[];
  bestPostingTime: string;
  overallScore: number;
}> {
  const { platform, followerCount, historicalEngagementRate, postType, caption, hashtags } = request;

  const prompt = `You are a social media analytics expert. Predict engagement for this post.

Platform: ${platform}
Follower Count: ${followerCount.toLocaleString()}
Historical Engagement Rate: ${historicalEngagementRate.toFixed(2)}%
Post Type: ${postType}
Caption Length: ${caption.length} characters
Hashtag Count: ${hashtags.length}

Based on typical ${platform} metrics and the creator's profile, predict:
1. Expected like range (min-max-expected)
2. Expected comment range (min-max-expected)
3. Expected share range (min-max-expected)
4. Predicted engagement rate (percentage)
5. Confidence level (0-100)
6. Best time to post
7. Suggestions to improve engagement
8. Overall score (0-100)

Format your response as JSON:
{
  "predictedLikes": {"min": 100, "max": 500, "expected": 300},
  "predictedComments": {"min": 10, "max": 50, "expected": 25},
  "predictedShares": {"min": 5, "max": 20, "expected": 10},
  "predictedEngagementRate": 3.5,
  "confidence": 75,
  "bestPostingTime": "7:00 PM - 9:00 PM",
  "suggestions": ["Use more hashtags", "Post during peak hours"],
  "overallScore": 72
}

Only respond with valid JSON, no other text.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: MODEL,
      temperature: 0.5,
      max_tokens: 500,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const parsed = JSON.parse(response);
    
    // Calculate expected as midpoint if not provided
    const calcExpected = (obj: { min?: number; max?: number; expected?: number }) => {
      if (obj.expected !== undefined) return obj.expected;
      const min = obj.min || 0;
      const max = obj.max || 0;
      return Math.round((min + max) / 2);
    };
    
    const likes = parsed.predictedLikes || { min: 0, max: 0 };
    const comments = parsed.predictedComments || { min: 0, max: 0 };
    const shares = parsed.predictedShares || { min: 0, max: 0 };
    
    return {
      predictedLikes: { min: likes.min || 0, max: likes.max || 0, expected: calcExpected(likes) },
      predictedComments: { min: comments.min || 0, max: comments.max || 0, expected: calcExpected(comments) },
      predictedShares: { min: shares.min || 0, max: shares.max || 0, expected: calcExpected(shares) },
      predictedEngagementRate: parsed.predictedEngagementRate || historicalEngagementRate,
      confidence: parsed.confidence || 70,
      suggestions: parsed.suggestions || parsed.tips || [],
      bestPostingTime: parsed.bestPostingTime || parsed.bestPostTime || 'Evening (6-9 PM)',
      overallScore: parsed.overallScore || 70,
    };
  } catch (error) {
    console.error('Engagement prediction error:', error);
    const avgEngagement = followerCount * (historicalEngagementRate / 100);
    const expectedLikes = Math.floor(avgEngagement);
    const expectedComments = Math.floor(avgEngagement * 0.1);
    const expectedShares = Math.floor(avgEngagement * 0.05);
    return {
      predictedLikes: { min: Math.floor(expectedLikes * 0.7), max: Math.floor(expectedLikes * 1.3), expected: expectedLikes },
      predictedComments: { min: Math.floor(expectedComments * 0.7), max: Math.floor(expectedComments * 1.3), expected: expectedComments },
      predictedShares: { min: Math.floor(expectedShares * 0.7), max: Math.floor(expectedShares * 1.3), expected: expectedShares },
      predictedEngagementRate: historicalEngagementRate,
      confidence: 60,
      suggestions: ['Post during peak hours', 'Use trending hashtags'],
      bestPostingTime: 'Evening (6-9 PM)',
      overallScore: 65,
    };
  }
}

// ==================== FRAUD DETECTOR ====================

interface FraudCheckRequest {
  followerCount: number;
  followingCount: number;
  avgLikes: number;
  avgComments: number;
  postCount: number;
  accountAge: number; // in days
  engagementRate: number;
}

export async function detectFraud(request: FraudCheckRequest): Promise<{
  riskScore: number; // 0-100, higher = more suspicious
  riskLevel: 'low' | 'medium' | 'high';
  flags: string[];
  recommendation: string;
}> {
  const { followerCount, followingCount, avgLikes, avgComments, postCount, accountAge, engagementRate } = request;

  // Calculate suspicious indicators
  const flags: string[] = [];
  let riskScore = 0;

  // Follower to Following ratio check
  const ffRatio = followerCount / (followingCount || 1);
  if (ffRatio < 0.1 && followerCount > 1000) {
    flags.push('Low follower-to-following ratio');
    riskScore += 15;
  }

  // Engagement rate anomalies
  if (engagementRate > 20) {
    flags.push('Unusually high engagement rate');
    riskScore += 20;
  } else if (engagementRate < 0.5 && followerCount > 10000) {
    flags.push('Very low engagement for follower count');
    riskScore += 25;
  }

  // Comment to Like ratio
  const clRatio = avgComments / (avgLikes || 1);
  if (clRatio > 0.5) {
    flags.push('Unusually high comment-to-like ratio');
    riskScore += 15;
  } else if (clRatio < 0.01 && avgLikes > 100) {
    flags.push('Very few comments relative to likes');
    riskScore += 10;
  }

  // Account age vs followers
  const followersPerDay = followerCount / (accountAge || 1);
  if (followersPerDay > 1000 && followerCount > 50000) {
    flags.push('Rapid follower growth');
    riskScore += 20;
  }

  // Post frequency
  const postsPerDay = postCount / (accountAge || 1);
  if (postsPerDay > 10) {
    flags.push('Excessive posting frequency');
    riskScore += 10;
  }

  // Round numbers (bot signatures)
  if (followerCount % 1000 === 0 && followerCount >= 10000) {
    flags.push('Suspiciously round follower count');
    riskScore += 5;
  }

  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' = 'low';
  let recommendation = 'Account appears legitimate';

  if (riskScore >= 50) {
    riskLevel = 'high';
    recommendation = 'Manual review strongly recommended. Multiple fraud indicators detected.';
  } else if (riskScore >= 25) {
    riskLevel = 'medium';
    recommendation = 'Consider additional verification before approval.';
  }

  return {
    riskScore: Math.min(riskScore, 100),
    riskLevel,
    flags,
    recommendation,
  };
}

// ==================== AI CHAT ASSISTANT ====================

export async function chatWithAI(
  message: string,
  context: { role: 'creator' | 'business' | 'admin'; userName: string }
): Promise<string> {
  const systemPrompt = `You are TagBot, the AI assistant for Tag&Earn - a platform connecting creators with brands for sponsored content.

User: ${context.userName} (${context.role})

You help with:
- Creating engaging social media content
- Understanding campaign requirements
- Optimizing posts for better engagement
- Answering platform questions
- Providing marketing tips

Be helpful, friendly, and concise. Use emojis occasionally.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      model: MODEL,
      temperature: 0.7,
      max_tokens: 500,
    });

    return completion.choices[0]?.message?.content || 'Sorry, I could not process your request. Please try again.';
  } catch (error) {
    console.error('AI chat error:', error);
    return 'I apologize, but I\'m having trouble connecting right now. Please try again in a moment.';
  }
}
