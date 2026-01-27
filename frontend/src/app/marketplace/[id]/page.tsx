'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore as useAuth } from '@/lib/store';
import { Card, Button, Badge, Avatar, Spinner, Modal } from '@/components/ui';

interface CampaignDetail {
  id: string;
  title: string;
  description: string;
  budget: number;
  remainingBudget: number;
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
  hashtags: string[];
  startDate: string;
  endDate: string;
  minFollowers: number;
  targetNiches: string[];
  targetCountries: string[];
  status: string;
  maxParticipants: number;
  deliverables: string[];
  websiteUrl?: string;
  business: {
    id: string;
    companyName: string;
    logo: string | null;
    industry: string | null;
    website?: string;
  };
  _count: {
    posts: number;
    participants: number;
  };
}

// Helper function to estimate earnings based on follower count
function estimateEarnings(campaign: CampaignDetail, followerCount: number): { min: number; max: number; base: number } {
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

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { token, user } = useAuth();
  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState('');
  const [hasApplied, setHasApplied] = useState(false);

  const campaignId = params.id as string;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    fetchCampaign();
  }, [token, campaignId]);

  const fetchCampaign = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/campaigns/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setCampaign(data.data);
        // Check if user has already applied
        checkApplicationStatus();
      }
    } catch (error) {
      console.error('Failed to fetch campaign:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkApplicationStatus = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/campaigns/${campaignId}/participation`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setHasApplied(true);
      }
    } catch (error) {
      // Not applied yet, that's okay
      console.log('Not applied to this campaign yet');
    }
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/campaigns/${campaignId}/join`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: applicationMessage }),
      });
      const data = await res.json();
      if (data.success) {
        setHasApplied(true);
        setShowApplyModal(false);
        alert('You have joined the campaign! Now post on social media and submit your post.');
        router.push('/dashboard/posts');
      } else {
        alert(data.error || 'Failed to join campaign');
      }
    } catch (error) {
      alert('Failed to join campaign');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900">Campaign not found</h2>
          <Button variant="outline" className="mt-4" onClick={() => router.push('/marketplace')}>
            Back to Marketplace
          </Button>
        </div>
      </div>
    );
  }

  const daysLeft = Math.ceil((new Date(campaign.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const spotsLeft = (campaign.maxParticipants || 100) - (campaign._count?.participants || 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50/30">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => router.push('/marketplace')}>
            ← Back to Marketplace
          </Button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Campaign Header */}
            <Card variant="glass" padding="lg">
              <div className="flex items-start gap-4 mb-6">
                <Avatar
                  src={campaign.business?.logo}
                  name={campaign.business?.companyName || 'Brand'}
                  size="lg"
                />
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    {campaign.business?.companyName || 'Brand'}
                  </p>
                  <p className="text-sm text-gray-500">{campaign.business?.industry || 'Business'}</p>
                  {campaign.business?.website && (
                    <a href={campaign.business.website} target="_blank" rel="noopener noreferrer" className="text-sm text-purple-600 hover:underline mt-1 inline-block">
                      Visit {campaign.business.companyName} ↗
                    </a>
                  )}
                </div>
              </div>

              <h1 className="text-2xl font-bold text-gray-900 mb-4">{campaign.title}</h1>
              
              <div className="flex flex-wrap gap-2 mb-4">
                {campaign.targetPlatforms?.map((platform) => (
                  <Badge key={platform} variant="primary">{platform}</Badge>
                ))}
                <Badge variant="info">{campaign.contentType}</Badge>
                {campaign.targetNiches?.map((niche) => (
                  <Badge key={niche} variant="default">{niche}</Badge>
                ))}
              </div>

              <p className="text-gray-600 whitespace-pre-wrap">{campaign.description}</p>
            </Card>

            {/* Requirements */}
            <Card variant="glass" padding="lg">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Requirements</h2>
              <div className="prose prose-sm max-w-none text-gray-600">
                <p className="whitespace-pre-wrap">{campaign.requirements}</p>
              </div>

              {campaign.deliverables && campaign.deliverables.length > 0 && (
                <>
                  <h3 className="text-md font-semibold text-gray-900 mt-6 mb-3">Deliverables</h3>
                  <ul className="space-y-2">
                    {campaign.deliverables.map((item, index) => (
                      <li key={index} className="flex items-start gap-2 text-gray-600">
                        <svg className="w-5 h-5 text-purple-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {campaign.hashtags && campaign.hashtags.length > 0 && (
                <>
                  <h3 className="text-md font-semibold text-gray-900 mt-6 mb-3">Required Hashtags</h3>
                  <div className="flex flex-wrap gap-2">
                    {campaign.hashtags.map((tag) => (
                      <span key={tag} className="text-purple-600 bg-purple-50 px-3 py-1 rounded-full text-sm">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </Card>

            {/* Eligibility */}
            <Card variant="glass" padding="lg">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Eligibility Criteria</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Min Followers</p>
                    <p className="font-semibold text-gray-900">
                      {(campaign.minFollowers || 0) >= 1000000
                        ? `${((campaign.minFollowers || 0) / 1000000).toFixed(1)}M`
                        : (campaign.minFollowers || 0) >= 1000
                        ? `${((campaign.minFollowers || 0) / 1000).toFixed(0)}K`
                        : campaign.minFollowers || 0}+
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Location</p>
                    <p className="font-semibold text-gray-900">
                      {campaign.targetCountries?.length > 0 
                        ? campaign.targetCountries.join(', ')
                        : 'Worldwide'}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Payout Card */}
            <Card variant="gradient" padding="lg">
              <div className="text-center">
                <p className="text-white/80 text-sm mb-1">Your Estimated Earnings</p>
                {user?.followerCount ? (
                  <>
                    {(() => {
                      const est = estimateEarnings(campaign, user.followerCount);
                      return (
                        <>
                          <p className="text-3xl font-bold text-white mb-1">
                            ৳{est.min.toLocaleString()} - ৳{est.max.toLocaleString()}
                          </p>
                          <p className="text-white/70 text-xs">Based on your {(user.followerCount / 1000).toFixed(0)}K followers</p>
                        </>
                      );
                    })()}
                  </>
                ) : (
                  <>
                    <p className="text-4xl font-bold text-white mb-2">
                      ৳{(campaign.paymentPerPost || 0).toLocaleString()}+
                    </p>
                  </>
                )}
                <p className="text-white/80 text-sm mt-2">per approved post</p>
              </div>

              {/* Payment Rates Breakdown */}
              <div className="mt-4 pt-4 border-t border-white/20 space-y-1 text-sm">
                <p className="text-white/60 text-xs mb-2">How earnings are calculated:</p>
                <div className="flex justify-between">
                  <span className="text-white/70">Per 1K Followers</span>
                  <span className="text-white">৳{(campaign.ratePerThousandFollowers || 0.50).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Per Like</span>
                  <span className="text-white">৳{(campaign.ratePerLike || 0.001).toFixed(3)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Per Comment</span>
                  <span className="text-white">৳{(campaign.ratePerComment || 0.01).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Per Share</span>
                  <span className="text-white">৳{(campaign.ratePerShare || 0.02).toFixed(2)}</span>
                </div>
                {campaign.minPaymentPerPost && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Min Guaranteed</span>
                    <span>৳{campaign.minPaymentPerPost.toLocaleString()}</span>
                  </div>
                )}
                {campaign.maxPaymentPerPost && (
                  <div className="flex justify-between text-amber-300">
                    <span>Max Cap</span>
                    <span>৳{campaign.maxPaymentPerPost.toLocaleString()}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-white/20">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-white/80">Remaining Budget</span>
                  <span className="text-white font-semibold">৳{(campaign.remainingBudget || campaign.budget || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-white/80">Posts Approved</span>
                  <span className="text-white font-semibold">{campaign._count?.posts || 0}</span>
                </div>
              </div>
            </Card>

            {/* Quick Stats */}
            <Card variant="glass" padding="lg">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Days Left</span>
                  <span className={`font-semibold ${daysLeft <= 3 ? 'text-red-500' : 'text-gray-900'}`}>
                    {daysLeft > 0 ? `${daysLeft} days` : 'Ended'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Spots Available</span>
                  <span className={`font-semibold ${spotsLeft <= 3 ? 'text-amber-500' : 'text-gray-900'}`}>
                    {spotsLeft} / {campaign.maxParticipants}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Start Date</span>
                  <span className="font-semibold text-gray-900">
                    {new Date(campaign.startDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">End Date</span>
                  <span className="font-semibold text-gray-900">
                    {new Date(campaign.endDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Card>

            {/* Apply Button */}
            <Card variant="default" padding="lg">
              {hasApplied ? (
                <div className="text-center">
                  <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="font-semibold text-gray-900">Already Applied</p>
                  <p className="text-sm text-gray-500 mt-1">
                    You&apos;ve already applied to this campaign
                  </p>
                </div>
              ) : spotsLeft <= 0 ? (
                <div className="text-center">
                  <p className="font-semibold text-red-600">Campaign Full</p>
                  <p className="text-sm text-gray-500 mt-1">
                    All spots have been filled
                  </p>
                </div>
              ) : daysLeft <= 0 ? (
                <div className="text-center">
                  <p className="font-semibold text-red-600">Campaign Ended</p>
                  <p className="text-sm text-gray-500 mt-1">
                    This campaign is no longer accepting applications
                  </p>
                </div>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={() => setShowApplyModal(true)}
                  >
                    Apply Now
                  </Button>
                  <p className="text-xs text-gray-500 text-center mt-3">
                    By applying, you agree to complete the deliverables within the specified timeline.
                  </p>
                </>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      <Modal isOpen={showApplyModal} onClose={() => setShowApplyModal(false)} title="Apply to Campaign">
        <div className="space-y-4">
          <p className="text-gray-600">
            Tell the brand why you&apos;re a great fit for this campaign (optional):
          </p>
          <textarea
            value={applicationMessage}
            onChange={(e) => setApplicationMessage(e.target.value)}
            placeholder="I'd be perfect for this campaign because..."
            rows={4}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
          />
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setShowApplyModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" onClick={handleApply} loading={applying}>
              Submit Application
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
