'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { aiApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  Target,
  Sparkles,
  Loader2,
  ArrowLeft,
  Star,
  DollarSign,
  Users,
  ChevronRight,
  RefreshCw,
  Zap,
  CheckCircle,
} from 'lucide-react';

interface MatchedCampaign {
  id: string;
  name: string;
  description: string;
  paymentPerPost: number;
  matchScore: number;
  matchReasons: string[];
  business: {
    id: string;
    name: string;
    logo: string | null;
  };
  category: string;
  requiredFollowers: number;
}

export default function CampaignMatcherPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [matches, setMatches] = useState<MatchedCampaign[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
  }, [isAuthenticated, authLoading, router]);

  const findMatches = async () => {
    setIsLoading(true);
    setHasSearched(true);

    try {
      const response = await aiApi.matchCampaigns();
      // Transform the response to match our interface
      const transformedMatches = (response.data.data.matches || []).map((match: any) => ({
        id: match.campaign?.id || match.campaignId,
        name: match.campaign?.title || 'Unknown Campaign',
        description: match.campaign?.description || '',
        paymentPerPost: match.campaign?.paymentPerPost || 0,
        matchScore: match.score || 0,
        matchReasons: match.reason ? [match.reason] : [],
        business: match.campaign?.business || { id: '', name: 'Unknown', logo: null },
        category: match.campaign?.targetNiches?.[0] || 'General',
        requiredFollowers: match.campaign?.minFollowers || 0,
      }));
      setMatches(transformedMatches);
      if (transformedMatches.length > 0) {
        toast.success(`Found ${transformedMatches.length} matching campaigns!`);
      } else {
        toast('No matching campaigns found at this time', { icon: 'ℹ️' });
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to find matches');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 bg-green-100';
    if (score >= 70) return 'text-blue-600 bg-blue-100';
    if (score >= 50) return 'text-yellow-600 bg-yellow-100';
    return 'text-gray-600 bg-gray-100';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Perfect Match';
    if (score >= 70) return 'Great Match';
    if (score >= 50) return 'Good Match';
    return 'Possible Match';
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Target className="w-8 h-8 text-green-600" />
              AI Campaign Matcher
            </h1>
            <p className="text-gray-600 mt-1">
              Find campaigns that match your profile and content style
            </p>
          </div>
        </div>

        {/* Hero Section */}
        {!hasSearched && (
          <div className="bg-gradient-to-br from-green-600 to-blue-600 rounded-3xl p-8 md:p-12 text-white text-center mb-8">
            <div className="max-w-2xl mx-auto">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/20 mb-6">
                <Sparkles className="w-10 h-10" />
              </div>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Let AI Find Your Perfect Campaigns
              </h2>
              <p className="text-lg text-green-100 mb-8">
                Our AI analyzes your profile, engagement rate, and content history to find
                campaigns that are the best fit for you.
              </p>
              <button
                onClick={findMatches}
                disabled={isLoading}
                className="px-8 py-4 bg-white text-green-600 rounded-xl font-semibold hover:shadow-lg transition-all flex items-center gap-2 mx-auto"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Target className="w-5 h-5" />
                    Find My Matches
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-100 mb-4">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Analyzing Your Profile...</h3>
            <p className="text-gray-500">Finding the best campaign matches for you</p>
          </div>
        )}

        {/* Results */}
        {hasSearched && !isLoading && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                {matches.length > 0
                  ? `${matches.length} Matching Campaigns Found`
                  : 'No Matches Found'}
              </h3>
              <button
                onClick={findMatches}
                className="flex items-center gap-2 px-4 py-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>

            {matches.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
                <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Matching Campaigns Right Now
                </h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Check back later or update your profile to improve your matching score. New
                  campaigns are added regularly!
                </p>
                <button
                  onClick={() => router.push('/dashboard/settings')}
                  className="mt-6 px-6 py-3 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 transition-colors"
                >
                  Update Profile
                </button>
              </div>
            ) : (
              <div className="grid gap-6">
                {matches.map((campaign, index) => (
                  <div
                    key={campaign.id}
                    className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all"
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-6">
                      {/* Left: Campaign Info */}
                      <div className="flex-1">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                            {campaign.business?.logo ? (
                              <img
                                src={campaign.business.logo}
                                alt={campaign.business.name}
                                className="w-full h-full rounded-xl object-cover"
                              />
                            ) : (
                              <span className="text-xl font-bold text-gray-400">
                                {campaign.business?.name?.[0] || 'C'}
                              </span>
                            )}
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900 text-lg">{campaign.name}</h4>
                            <p className="text-gray-500 text-sm">{campaign.business?.name}</p>
                          </div>
                        </div>

                        <p className="text-gray-600 mt-4 line-clamp-2">{campaign.description}</p>

                        {/* Match Reasons */}
                        <div className="mt-4 flex flex-wrap gap-2">
                          {campaign.matchReasons?.map((reason, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm"
                            >
                              <CheckCircle className="w-3 h-3" />
                              {reason}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Right: Score & Action */}
                      <div className="flex flex-row md:flex-col items-center gap-4 md:gap-2 md:text-center">
                        <div
                          className={`px-4 py-2 rounded-xl font-semibold ${getScoreColor(
                            campaign.matchScore
                          )}`}
                        >
                          <div className="text-2xl">{campaign.matchScore}%</div>
                          <div className="text-xs">{getScoreLabel(campaign.matchScore)}</div>
                        </div>

                        <div className="text-center">
                          <div className="flex items-center gap-1 text-green-600 font-semibold">
                            <DollarSign className="w-4 h-4" />
                            {campaign.paymentPerPost}
                          </div>
                          <div className="text-xs text-gray-500">per post</div>
                        </div>

                        <button
                          onClick={() => router.push(`/marketplace/${campaign.id}`)}
                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                        >
                          View
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* How It Works */}
        <div className="mt-12 bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-6 text-center">How It Works</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-purple-100 text-purple-600 mb-4">
                <Users className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Profile Analysis</h4>
              <p className="text-sm text-gray-500">
                AI analyzes your followers, engagement rate, and content categories
              </p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-green-100 text-green-600 mb-4">
                <Target className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Smart Matching</h4>
              <p className="text-sm text-gray-500">
                Campaigns are scored based on fit with your profile and requirements
              </p>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-orange-100 text-orange-600 mb-4">
                <Zap className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Better Earnings</h4>
              <p className="text-sm text-gray-500">
                Higher match scores often lead to better performance and earnings
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
