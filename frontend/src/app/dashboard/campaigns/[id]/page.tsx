'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import { campaignApi, postApi } from '@/lib/api';
import {
  ArrowLeft,
  DollarSign,
  Users,
  Calendar,
  Hash,
  ExternalLink,
  CheckCircle,
  Instagram,
  Facebook,
  Twitter,
  Clock,
  Globe,
  AlertCircle,
} from 'lucide-react';

interface SubmitPostForm {
  platform: string;
  postUrl: string;
}

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated, user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [campaign, setCampaign] = useState<any>(null);
  const [showSubmitForm, setShowSubmitForm] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SubmitPostForm>();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchCampaign();
  }, [isAuthenticated, router, params.id]);

  const fetchCampaign = async () => {
    try {
      const response = await campaignApi.getById(params.id as string);
      setCampaign(response.data.data);
    } catch (error) {
      toast.error('Failed to load campaign');
      router.push('/dashboard/campaigns');
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: SubmitPostForm) => {
    setIsSubmitting(true);
    try {
      await postApi.submit({
        campaignId: params.id,
        ...data,
      });
      toast.success('Post submitted successfully!');
      setShowSubmitForm(false);
      reset();
      fetchCampaign();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to submit post');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'INSTAGRAM':
        return <Instagram className="w-5 h-5" />;
      case 'FACEBOOK':
        return <Facebook className="w-5 h-5" />;
      case 'TWITTER':
        return <Twitter className="w-5 h-5" />;
      default:
        return <Globe className="w-5 h-5" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!campaign) {
    return null;
  }

  const canParticipate = !campaign.hasParticipated && 
    user?.isVerified && 
    (user?.followerCount || 0) >= campaign.minFollowers &&
    (!campaign.maxFollowers || (user?.followerCount || 0) <= campaign.maxFollowers);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link href="/dashboard/campaigns" className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Campaigns
        </Link>

        <div className="card mb-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-xl flex items-center justify-center text-2xl font-bold text-primary-600">
                {campaign.business.companyName.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{campaign.title}</h1>
                <p className="text-gray-600">{campaign.business.companyName}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-primary-600">${campaign.paymentPerPost}</p>
              <p className="text-sm text-gray-500">per approved post</p>
            </div>
          </div>

          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-500 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-sm">Min Followers</span>
              </div>
              <p className="font-bold text-gray-900">{campaign.minFollowers.toLocaleString()}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-500 mb-1">
                <DollarSign className="w-4 h-4" />
                <span className="text-sm">Budget Left</span>
              </div>
              <p className="font-bold text-gray-900">${campaign.remainingBudget}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-500 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">End Date</span>
              </div>
              <p className="font-bold text-gray-900">{new Date(campaign.endDate).toLocaleDateString()}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-500 mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Total Posts</span>
              </div>
              <p className="font-bold text-gray-900">{campaign.totalPosts}</p>
            </div>
          </div>

          <div className="mb-6">
            <h2 className="font-bold text-gray-900 mb-2">Platforms</h2>
            <div className="flex flex-wrap gap-2">
              {campaign.targetPlatforms.map((platform: string) => (
                <span key={platform} className="badge badge-info flex items-center gap-1 px-3 py-1">
                  {getPlatformIcon(platform)}
                  {platform}
                </span>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h2 className="font-bold text-gray-900 mb-2">Required Hashtags</h2>
            <div className="flex flex-wrap gap-2">
              {campaign.hashtags.map((tag: string) => (
                <span key={tag} className="flex items-center gap-1 text-primary-600 bg-primary-50 px-3 py-1 rounded-full text-sm">
                  <Hash className="w-4 h-4" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h2 className="font-bold text-gray-900 mb-2">Description</h2>
            <p className="text-gray-600">{campaign.description}</p>
          </div>

          <div className="mb-6">
            <h2 className="font-bold text-gray-900 mb-2">Requirements</h2>
            <p className="text-gray-600 whitespace-pre-line">{campaign.requirements}</p>
          </div>

          {campaign.business.website && (
            <a
              href={campaign.business.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 hover:text-primary-700 flex items-center gap-1 mb-6"
            >
              Visit {campaign.business.companyName} <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Submit Post Section */}
        {campaign.hasParticipated ? (
          <div className="card bg-green-50 border-green-200">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-green-500" />
              <div>
                <h3 className="font-bold text-green-900">You've already submitted a post!</h3>
                <p className="text-green-700">Check your posts page to see the status.</p>
              </div>
            </div>
            {campaign.userPost && (
              <div className="mt-4 p-4 bg-white rounded-lg">
                <p className="text-sm text-gray-500">Status: <span className={`badge ${campaign.userPost.status === 'APPROVED' ? 'badge-success' : campaign.userPost.status === 'PENDING' ? 'badge-warning' : 'badge-error'}`}>{campaign.userPost.status}</span></p>
                <a href={campaign.userPost.postUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1 mt-2">
                  View your post <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        ) : !user?.isVerified ? (
          <div className="card bg-yellow-50 border-yellow-200">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-8 h-8 text-yellow-500" />
              <div>
                <h3 className="font-bold text-yellow-900">Complete your profile first</h3>
                <p className="text-yellow-700">You need to verify your social media accounts to participate.</p>
              </div>
            </div>
            <Link href="/dashboard/settings" className="btn btn-primary mt-4">
              Complete Profile
            </Link>
          </div>
        ) : (user?.followerCount || 0) < campaign.minFollowers ? (
          <div className="card bg-red-50 border-red-200">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-8 h-8 text-red-500" />
              <div>
                <h3 className="font-bold text-red-900">Follower requirement not met</h3>
                <p className="text-red-700">
                  This campaign requires {campaign.minFollowers.toLocaleString()} followers. 
                  You have {(user?.followerCount || 0).toLocaleString()} followers.
                </p>
              </div>
            </div>
          </div>
        ) : showSubmitForm ? (
          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Submit Your Post</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Platform *</label>
                <select
                  {...register('platform', { required: 'Please select a platform' })}
                  className="input"
                >
                  <option value="">Select platform</option>
                  {campaign.targetPlatforms.map((p: string) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {errors.platform && (
                  <p className="text-red-500 text-sm mt-1">{errors.platform.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Post URL *</label>
                <input
                  type="url"
                  {...register('postUrl', {
                    required: 'Post URL is required',
                    pattern: {
                      value: /^https?:\/\/.+/,
                      message: 'Please enter a valid URL',
                    },
                  })}
                  className="input"
                  placeholder="https://instagram.com/p/..."
                />
                {errors.postUrl && (
                  <p className="text-red-500 text-sm mt-1">{errors.postUrl.message}</p>
                )}
              </div>

              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
                <p className="font-medium text-gray-900 mb-2">Before submitting, make sure:</p>
                <ul className="space-y-1">
                  <li>✓ Your post includes all required hashtags</li>
                  <li>✓ The post is public and visible</li>
                  <li>✓ The content follows campaign requirements</li>
                </ul>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowSubmitForm(false)}
                  className="btn btn-ghost flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn btn-primary flex-1"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    'Submit Post'
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="card bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold mb-2">Ready to earn ${campaign.paymentPerPost}?</h3>
                <p className="text-primary-100">
                  Create a post following the requirements and submit it for review.
                </p>
              </div>
              <button
                onClick={() => setShowSubmitForm(true)}
                className="btn bg-white text-primary-600 hover:bg-primary-50"
              >
                Submit Post
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
