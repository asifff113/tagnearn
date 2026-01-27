'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore as useAuth } from '@/lib/store';
import { Card, Button, Badge, Input, Avatar, Spinner, EmptyState } from '@/components/ui';

interface Campaign {
  id: string;
  title: string;
  description: string;
  budget: number;
  paymentPerPost: number;
  // Dynamic payment rates
  ratePerThousandFollowers?: number;
  ratePerLike?: number;
  ratePerComment?: number;
  ratePerShare?: number;
  ratePerView?: number;
  minPaymentPerPost?: number;
  maxPaymentPerPost?: number;
  // Other fields
  targetPlatforms: string[];
  contentType: string;
  requirements: string;
  startDate: string;
  endDate: string;
  createdAt?: string;
  minFollowers: number;
  targetNiches: string[];
  status: string;
  maxParticipants: number;
  hashtags: string[];
  business: {
    companyName: string;
    logo: string | null;
    industry: string | null;
  };
  _count?: {
    posts: number;
  };
}

// Helper function to estimate earnings based on follower count
function estimateEarnings(campaign: Campaign, followerCount: number): { min: number; max: number; base: number } {
  const ratePerK = campaign.ratePerThousandFollowers ?? 0.50;
  const ratePerLike = campaign.ratePerLike ?? 0.001;
  const ratePerComment = campaign.ratePerComment ?? 0.01;
  const ratePerShare = campaign.ratePerShare ?? 0.02;
  const ratePerView = campaign.ratePerView ?? 0.10;
  
  // Base from followers
  const baseFromFollowers = (followerCount / 1000) * ratePerK;
  
  // Low engagement estimate (1% rate)
  const lowLikes = Math.floor(followerCount * 0.01);
  const lowComments = Math.floor(followerCount * 0.001);
  const lowShares = Math.floor(followerCount * 0.0005);
  const lowViews = Math.floor(followerCount * 0.3);
  const lowEngagement = lowLikes * ratePerLike + lowComments * ratePerComment + lowShares * ratePerShare + (lowViews / 1000) * ratePerView;
  
  // High engagement estimate (10% rate)
  const highLikes = Math.floor(followerCount * 0.1);
  const highComments = Math.floor(followerCount * 0.02);
  const highShares = Math.floor(followerCount * 0.01);
  const highViews = Math.floor(followerCount * 1.5);
  const highEngagement = highLikes * ratePerLike + highComments * ratePerComment + highShares * ratePerShare + (highViews / 1000) * ratePerView;
  
  let minEstimate = baseFromFollowers + lowEngagement;
  let maxEstimate = baseFromFollowers + highEngagement;
  
  // Apply caps
  if (campaign.minPaymentPerPost && minEstimate < campaign.minPaymentPerPost) {
    minEstimate = campaign.minPaymentPerPost;
  }
  if (campaign.maxPaymentPerPost && maxEstimate > campaign.maxPaymentPerPost) {
    maxEstimate = campaign.maxPaymentPerPost;
  }
  
  return {
    min: Math.round(minEstimate * 100) / 100,
    max: Math.round(maxEstimate * 100) / 100,
    base: Math.round(baseFromFollowers * 100) / 100,
  };
}

const platformIcons: Record<string, string> = {
  INSTAGRAM: '📸',
  FACEBOOK: '👤',
  TIKTOK: '🎵',
  YOUTUBE: '▶️',
};

const contentTypeLabels: Record<string, string> = {
  POST: 'Photo Post',
  STORY: 'Story',
  REEL: 'Reel/Short',
  VIDEO: 'Video',
  CAROUSEL: 'Carousel',
};

export default function MarketplacePage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('');
  const [selectedContentType, setSelectedContentType] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    fetchCampaigns();
  }, [token]);

  const fetchCampaigns = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/campaigns`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setCampaigns(data.data.campaigns || data.data);
      }
    } catch (error) {
      console.error('Failed to fetch campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (campaignId: string) => {
    router.push(`/marketplace/${campaignId}`);
  };

  const filteredCampaigns = campaigns
    .filter((campaign) => {
      if (searchQuery && !campaign.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !campaign.description?.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (selectedPlatform && !campaign.targetPlatforms?.includes(selectedPlatform)) {
        return false;
      }
      if (selectedContentType && campaign.contentType !== selectedContentType) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'payout-high':
          return (b.paymentPerPost || 0) - (a.paymentPerPost || 0);
        case 'payout-low':
          return (a.paymentPerPost || 0) - (b.paymentPerPost || 0);
        case 'deadline':
          return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
        case 'newest':
        default:
          return new Date(b.startDate || b.createdAt || new Date()).getTime() - new Date(a.startDate || a.createdAt || new Date()).getTime();
      }
    });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50/30">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Campaign Marketplace
              </h1>
              <p className="text-gray-500">Discover campaigns that match your niche</p>
            </div>
            <Button variant="secondary" onClick={() => router.push('/dashboard')}>
              ← Back to Dashboard
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[250px]">
              <Input
                placeholder="Search campaigns..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                }
              />
            </div>

            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">All Platforms</option>
              <option value="INSTAGRAM">Instagram</option>
              <option value="FACEBOOK">Facebook</option>
              <option value="TIKTOK">TikTok</option>
              <option value="YOUTUBE">YouTube</option>
            </select>

            <select
              value={selectedContentType}
              onChange={(e) => setSelectedContentType(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">All Content Types</option>
              <option value="POST">Photo Post</option>
              <option value="STORY">Story</option>
              <option value="REEL">Reel</option>
              <option value="VIDEO">Video</option>
              <option value="CAROUSEL">Carousel</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="newest">Newest First</option>
              <option value="payout-high">Highest Payout</option>
              <option value="payout-low">Lowest Payout</option>
              <option value="deadline">Ending Soon</option>
            </select>
          </div>
        </div>
      </div>

      {/* Campaign Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {filteredCampaigns.length === 0 ? (
          <EmptyState
            icon={
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            }
            title="No campaigns found"
            description="Try adjusting your filters or check back later for new opportunities."
          />
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCampaigns.map((campaign) => (
              <Card key={campaign.id} variant="glass" hover className="flex flex-col">
                {/* Brand Info */}
                <div className="flex items-center gap-3 mb-4">
                  <Avatar
                    src={campaign.business?.logo}
                    name={campaign.business?.companyName || 'Brand'}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {campaign.business?.companyName || 'Brand'}
                    </p>
                    <p className="text-sm text-gray-500 truncate">{campaign.business?.industry || 'Business'}</p>
                  </div>
                  <span className="text-2xl">{campaign.targetPlatforms?.[0] ? platformIcons[campaign.targetPlatforms[0]] || '📱' : '📱'}</span>
                </div>

                {/* Campaign Title */}
                <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2">
                  {campaign.title}
                </h3>

                <p className="text-gray-600 text-sm line-clamp-2 mb-4 flex-1">
                  {campaign.description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="primary">{contentTypeLabels[campaign.contentType] || campaign.contentType}</Badge>
                  {campaign.targetNiches?.slice(0, 2).map((niche) => (
                    <Badge key={niche} variant="default">{niche}</Badge>
                  ))}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 py-4 border-t border-gray-100">
                  <div>
                    <p className="text-xs text-gray-500">Your Estimated Earnings</p>
                    {user?.followerCount ? (
                      <>
                        {(() => {
                          const est = estimateEarnings(campaign, user.followerCount);
                          return (
                            <p className="font-bold text-purple-600">
                              ৳{est.min.toLocaleString()} - ৳{est.max.toLocaleString()}
                            </p>
                          );
                        })()}
                        <p className="text-xs text-gray-400">Based on your {(user.followerCount / 1000).toFixed(0)}K followers</p>
                      </>
                    ) : (
                      <p className="font-bold text-purple-600">৳{(campaign.paymentPerPost || 0).toLocaleString()}+</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Min Followers</p>
                    <p className="font-semibold text-gray-900">
                      {(campaign.minFollowers || 0) >= 1000000
                        ? `${((campaign.minFollowers || 0) / 1000000).toFixed(1)}M`
                        : (campaign.minFollowers || 0) >= 1000
                        ? `${((campaign.minFollowers || 0) / 1000).toFixed(0)}K`
                        : campaign.minFollowers || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Deadline</p>
                    <p className="font-semibold text-gray-900">
                      {new Date(campaign.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Posts</p>
                    <p className="font-semibold text-gray-900">
                      {campaign._count?.posts || 0} submitted
                    </p>
                  </div>
                </div>

                {/* Action */}
                <Button
                  variant="primary"
                  className="w-full mt-auto"
                  onClick={() => handleApply(campaign.id)}
                >
                  View Details & Apply
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


