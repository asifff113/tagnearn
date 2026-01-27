'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '@/lib/store';
import { campaignApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Save,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Plus,
  X,
} from 'lucide-react';

interface CampaignForm {
  title: string;
  description: string;
  requirements: string;
  budget: number;
  paymentPerPost: number;
  // Dynamic payment rates
  ratePerThousandFollowers: number;
  ratePerLike: number;
  ratePerComment: number;
  ratePerShare: number;
  ratePerView: number;
  minPaymentPerPost?: number;
  maxPaymentPerPost?: number;
  // Targeting
  minFollowers: number;
  maxFollowers: number;
  startDate: string;
  endDate: string;
}

export default function NewCampaignPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [hashtagInput, setHashtagInput] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CampaignForm>();

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user?.role !== 'BUSINESS') {
      router.push('/dashboard');
      return;
    }
  }, [isAuthenticated, authLoading, user, router]);

  const addHashtag = () => {
    const tag = hashtagInput.trim().replace(/^#/, '');
    if (tag && !hashtags.includes(tag)) {
      setHashtags([...hashtags, tag]);
      setHashtagInput('');
    }
  };

  const removeHashtag = (tag: string) => {
    setHashtags(hashtags.filter((h) => h !== tag));
  };

  const togglePlatform = (platform: string) => {
    if (selectedPlatforms.includes(platform)) {
      setSelectedPlatforms(selectedPlatforms.filter((p) => p !== platform));
    } else {
      setSelectedPlatforms([...selectedPlatforms, platform]);
    }
  };

  const onSubmit = async (data: CampaignForm) => {
    if (hashtags.length === 0) {
      toast.error('Please add at least one hashtag');
      return;
    }
    if (selectedPlatforms.length === 0) {
      toast.error('Please select at least one platform');
      return;
    }

    setIsSubmitting(true);
    try {
      await campaignApi.create({
        ...data,
        hashtags,
        targetPlatforms: selectedPlatforms,
        budget: parseFloat(data.budget.toString()),
        paymentPerPost: parseFloat(data.paymentPerPost.toString()),
        // Dynamic payment rates
        ratePerThousandFollowers: parseFloat(data.ratePerThousandFollowers?.toString() || '0.50'),
        ratePerLike: parseFloat(data.ratePerLike?.toString() || '0.001'),
        ratePerComment: parseFloat(data.ratePerComment?.toString() || '0.01'),
        ratePerShare: parseFloat(data.ratePerShare?.toString() || '0.02'),
        ratePerView: parseFloat(data.ratePerView?.toString() || '0.0001'),
        minPaymentPerPost: data.minPaymentPerPost ? parseFloat(data.minPaymentPerPost.toString()) : null,
        maxPaymentPerPost: data.maxPaymentPerPost ? parseFloat(data.maxPaymentPerPost.toString()) : null,
        // Targeting
        minFollowers: parseInt(data.minFollowers.toString()),
        maxFollowers: data.maxFollowers ? parseInt(data.maxFollowers.toString()) : null,
      });
      toast.success('Campaign created successfully!');
      router.push('/dashboard/business/campaigns');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create campaign');
    } finally {
      setIsSubmitting(false);
    }
  };

  const platforms = [
    { id: 'INSTAGRAM', name: 'Instagram', icon: Instagram, color: 'pink' },
    { id: 'FACEBOOK', name: 'Facebook', icon: Facebook, color: 'blue' },
    { id: 'TWITTER', name: 'Twitter', icon: Twitter, color: 'sky' },
    { id: 'YOUTUBE', name: 'YouTube', icon: Youtube, color: 'red' },
    { id: 'TIKTOK', name: 'TikTok', icon: null, color: 'gray' },
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/dashboard/business/campaigns"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Campaigns
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Create New Campaign</h1>
          <p className="text-gray-600">Fill in the details to create a new marketing campaign</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Campaign Title *
                </label>
                <input
                  type="text"
                  {...register('title', {
                    required: 'Title is required',
                    minLength: { value: 5, message: 'Title must be at least 5 characters' },
                  })}
                  className="input"
                  placeholder="e.g., Summer Sale Promotion"
                />
                {errors.title && (
                  <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <textarea
                  {...register('description', {
                    required: 'Description is required',
                    minLength: { value: 20, message: 'Description must be at least 20 characters' },
                  })}
                  rows={4}
                  className="input"
                  placeholder="Describe your campaign and what you want creators to promote..."
                />
                {errors.description && (
                  <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Requirements *
                </label>
                <textarea
                  {...register('requirements', {
                    required: 'Requirements are required',
                    minLength: { value: 10, message: 'Requirements must be at least 10 characters' },
                  })}
                  rows={4}
                  className="input"
                  placeholder="List the requirements for posts (e.g., must show product, must mention discount code)..."
                />
                {errors.requirements && (
                  <p className="text-red-500 text-sm mt-1">{errors.requirements.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Platforms & Hashtags */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Platforms & Hashtags</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Platforms *
                </label>
                <div className="flex flex-wrap gap-3">
                  {platforms.map((platform) => (
                    <button
                      key={platform.id}
                      type="button"
                      onClick={() => togglePlatform(platform.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-colors ${
                        selectedPlatforms.includes(platform.id)
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {platform.icon && <platform.icon className="w-5 h-5" />}
                      {platform.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Required Hashtags *
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={hashtagInput}
                    onChange={(e) => setHashtagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addHashtag())}
                    className="input flex-1"
                    placeholder="Enter hashtag (without #)"
                  />
                  <button
                    type="button"
                    onClick={addHashtag}
                    className="btn btn-outline"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-sm"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeHashtag(tag)}
                        className="hover:text-primary-900"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Budget & Payment */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Budget & Payment</h2>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Budget (৳) *
                </label>
                <input
                  type="number"
                  {...register('budget', {
                    required: 'Budget is required',
                    min: { value: 100, message: 'Minimum budget is ৳100' },
                  })}
                  className="input"
                  placeholder="10000"
                />
                {errors.budget && (
                  <p className="text-red-500 text-sm mt-1">{errors.budget.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Base Rate (Legacy) (৳)
                </label>
                <input
                  type="number"
                  {...register('paymentPerPost', {
                    required: 'Payment per post is required',
                    min: { value: 1, message: 'Minimum is ৳1' },
                  })}
                  className="input"
                  placeholder="500"
                />
                {errors.paymentPerPost && (
                  <p className="text-red-500 text-sm mt-1">{errors.paymentPerPost.message}</p>
                )}
              </div>
            </div>

            {/* Dynamic Payment Rates */}
            <div className="border-t border-gray-100 pt-6">
              <h3 className="text-md font-medium text-gray-800 mb-3">Dynamic Payment Rates</h3>
              <p className="text-sm text-gray-500 mb-4">
                Set rates to pay creators based on their follower count and engagement. This creates fair, performance-based payments.
              </p>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate per 1K Followers (৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('ratePerThousandFollowers')}
                    className="input"
                    placeholder="0.50"
                    defaultValue={0.50}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate per Like (৳)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    {...register('ratePerLike')}
                    className="input"
                    placeholder="0.001"
                    defaultValue={0.001}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate per Comment (৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('ratePerComment')}
                    className="input"
                    placeholder="0.01"
                    defaultValue={0.01}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate per Share (৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('ratePerShare')}
                    className="input"
                    placeholder="0.02"
                    defaultValue={0.02}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate per 1K Views (৳)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    {...register('ratePerView')}
                    className="input"
                    placeholder="0.10"
                    defaultValue={0.10}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Minimum Payment/Post (৳)
                  </label>
                  <input
                    type="number"
                    {...register('minPaymentPerPost')}
                    className="input"
                    placeholder="50 (optional)"
                  />
                  <p className="text-xs text-gray-400 mt-1">Guaranteed minimum per post</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Maximum Payment/Post (৳)
                  </label>
                  <input
                    type="number"
                    {...register('maxPaymentPerPost')}
                    className="input"
                    placeholder="5000 (optional)"
                  />
                  <p className="text-xs text-gray-400 mt-1">Cap to control spending</p>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-500 mt-4">
              Note: Tag&Earn charges a 20% commission. Creators will receive 80% of calculated earnings.
            </p>
          </div>

          {/* Targeting */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Creator Requirements</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Minimum Followers *
                </label>
                <input
                  type="number"
                  {...register('minFollowers', {
                    required: 'Minimum followers is required',
                    min: { value: 2000, message: 'Minimum is 2,000 followers' },
                  })}
                  className="input"
                  placeholder="2000"
                  defaultValue={2000}
                />
                {errors.minFollowers && (
                  <p className="text-red-500 text-sm mt-1">{errors.minFollowers.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Maximum Followers (Optional)
                </label>
                <input
                  type="number"
                  {...register('maxFollowers')}
                  className="input"
                  placeholder="100000"
                />
              </div>
            </div>
          </div>

          {/* Duration */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Campaign Duration</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  {...register('startDate', { required: 'Start date is required' })}
                  className="input"
                  min={new Date().toISOString().split('T')[0]}
                />
                {errors.startDate && (
                  <p className="text-red-500 text-sm mt-1">{errors.startDate.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  {...register('endDate', { required: 'End date is required' })}
                  className="input"
                />
                {errors.endDate && (
                  <p className="text-red-500 text-sm mt-1">{errors.endDate.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary flex-1"
            >
              {isSubmitting ? (
                <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Create Campaign
                </>
              )}
            </button>
            <Link href="/dashboard/business/campaigns" className="btn btn-ghost">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}


