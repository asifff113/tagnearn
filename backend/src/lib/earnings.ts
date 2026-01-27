/**
 * Dynamic Earnings Calculator
 * 
 * Calculates creator earnings based on:
 * - Creator's follower count
 * - Post engagement metrics (likes, comments, shares, views)
 * - Campaign payment rates
 */

interface Campaign {
  ratePerThousandFollowers: number;
  ratePerLike: number;
  ratePerComment: number;
  ratePerShare: number;
  ratePerView: number;
  minPaymentPerPost: number | null;
  maxPaymentPerPost: number | null;
  paymentPerPost: number; // Legacy fallback
}

interface PostMetrics {
  likes: number;
  comments: number;
  shares: number;
  views: number;
  saves?: number;
}

interface EarningsBreakdown {
  baseEarnings: number;
  followerBonus: number;
  engagementBonus: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
  };
  totalBeforeCaps: number;
  finalEarnings: number;
  cappedBy: 'min' | 'max' | 'none';
}

/**
 * Calculate dynamic earnings for a post based on creator metrics and engagement
 */
export function calculateDynamicEarnings(
  followerCount: number,
  metrics: PostMetrics,
  campaign: Campaign
): EarningsBreakdown {
  // Base earnings from follower count
  const followerBonus = (followerCount / 1000) * campaign.ratePerThousandFollowers;
  
  // Engagement-based bonuses
  const likesBonus = metrics.likes * campaign.ratePerLike;
  const commentsBonus = metrics.comments * campaign.ratePerComment;
  const sharesBonus = metrics.shares * campaign.ratePerShare;
  const viewsBonus = (metrics.views / 1000) * (campaign.ratePerView * 1000); // Per 1K views
  
  const engagementTotal = likesBonus + commentsBonus + sharesBonus + viewsBonus;
  const totalBeforeCaps = followerBonus + engagementTotal;
  
  // Apply min/max caps
  let finalEarnings = totalBeforeCaps;
  let cappedBy: 'min' | 'max' | 'none' = 'none';
  
  if (campaign.minPaymentPerPost && finalEarnings < campaign.minPaymentPerPost) {
    finalEarnings = campaign.minPaymentPerPost;
    cappedBy = 'min';
  }
  
  if (campaign.maxPaymentPerPost && finalEarnings > campaign.maxPaymentPerPost) {
    finalEarnings = campaign.maxPaymentPerPost;
    cappedBy = 'max';
  }
  
  return {
    baseEarnings: 0, // Not used in new model
    followerBonus,
    engagementBonus: {
      likes: likesBonus,
      comments: commentsBonus,
      shares: sharesBonus,
      views: viewsBonus,
    },
    totalBeforeCaps,
    finalEarnings: Math.round(finalEarnings * 100) / 100, // Round to 2 decimal places
    cappedBy,
  };
}

/**
 * Estimate earnings range for a creator based on their follower count
 * Used to show potential earnings on marketplace before joining
 */
export function estimateEarningsRange(
  followerCount: number,
  campaign: Campaign
): { min: number; max: number; base: number } {
  // Base earnings from followers only
  const baseFromFollowers = (followerCount / 1000) * campaign.ratePerThousandFollowers;
  
  // Estimate low engagement (1% engagement rate)
  const lowEngagement = {
    likes: Math.floor(followerCount * 0.01),
    comments: Math.floor(followerCount * 0.001),
    shares: Math.floor(followerCount * 0.0005),
    views: Math.floor(followerCount * 0.3),
  };
  
  // Estimate high engagement (10% engagement rate)
  const highEngagement = {
    likes: Math.floor(followerCount * 0.1),
    comments: Math.floor(followerCount * 0.02),
    shares: Math.floor(followerCount * 0.01),
    views: Math.floor(followerCount * 1.5),
  };
  
  const lowEstimate = calculateDynamicEarnings(followerCount, lowEngagement, campaign);
  const highEstimate = calculateDynamicEarnings(followerCount, highEngagement, campaign);
  
  return {
    min: lowEstimate.finalEarnings,
    max: highEstimate.finalEarnings,
    base: Math.round(baseFromFollowers * 100) / 100,
  };
}

/**
 * Calculate engagement rate percentage
 */
export function calculateEngagementRate(metrics: PostMetrics, followerCount: number): number {
  if (followerCount === 0) return 0;
  
  const totalEngagements = metrics.likes + metrics.comments + metrics.shares + (metrics.saves || 0);
  const rate = (totalEngagements / followerCount) * 100;
  
  return Math.round(rate * 100) / 100; // Round to 2 decimal places
}
