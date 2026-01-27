'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { aiApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  BarChart3,
  Sparkles,
  Loader2,
  ArrowLeft,
  Heart,
  MessageCircle,
  Share2,
  Eye,
  Zap,
  AlertCircle,
  CheckCircle,
  Clock,
} from 'lucide-react';

interface PredictionResult {
  predictedLikes: { min: number; max: number; expected: number };
  predictedComments: { min: number; max: number; expected: number };
  predictedShares: { min: number; max: number; expected: number };
  predictedEngagementRate: number;
  confidence: number;
  suggestions: string[];
  bestPostingTime: string;
  overallScore: number;
}

export default function EngagementPredictorPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [caption, setCaption] = useState('');
  const [platform, setPlatform] = useState('instagram');
  const [followerCount, setFollowerCount] = useState(user?.followerCount || 10000);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);

  const platforms = [
    { value: 'instagram', label: 'Instagram' },
    { value: 'twitter', label: 'Twitter/X' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'linkedin', label: 'LinkedIn' },
  ];

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.followerCount) {
      setFollowerCount(user.followerCount);
    }
  }, [isAuthenticated, authLoading, router, user]);

  const predictEngagement = async () => {
    if (!caption.trim()) {
      toast.error('Please enter a caption to analyze');
      return;
    }

    setIsLoading(true);

    try {
      const upperPlatform = platform.toUpperCase();
      const response = await aiApi.predictEngagement({ caption, platform: upperPlatform, hashtags: [], followerCount });
      setResult(response.data.data);
      toast.success('Prediction complete!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to predict engagement');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'from-green-500 to-emerald-500';
    if (score >= 60) return 'from-yellow-500 to-orange-500';
    return 'from-red-500 to-pink-500';
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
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
              <BarChart3 className="w-8 h-8 text-orange-600" />
              Engagement Predictor
            </h1>
            <p className="text-gray-600 mt-1">
              Predict how your post will perform before publishing
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-600" />
                Enter Your Post Details
              </h2>

              {/* Caption */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Caption / Content
                </label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Paste your post caption here... Include hashtags if any."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 h-40 resize-none bg-white text-gray-900"
                />
                <p className="text-xs text-gray-500 mt-1">{caption.length} characters</p>
              </div>

              {/* Platform */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Platform</label>
                <div className="grid grid-cols-3 gap-2">
                  {platforms.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setPlatform(p.value)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        platform === p.value
                          ? 'bg-orange-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Follower Count */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Follower Count
                </label>
                <input
                  type="number"
                  value={followerCount}
                  onChange={(e) => setFollowerCount(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                />
              </div>

              {/* Predict Button */}
              <button
                onClick={predictEngagement}
                disabled={isLoading || !caption.trim()}
                className="w-full py-4 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-5 h-5" />
                    Predict Engagement
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {!result ? (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
                <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Prediction Results
                </h3>
                <p className="text-gray-500">
                  Enter your post details and click predict to see estimated engagement
                </p>
              </div>
            ) : (
              <>
                {/* Overall Score */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">Overall Score</h3>
                    <span className="text-sm text-gray-500">
                      Confidence: {result.confidence}%
                    </span>
                  </div>
                  <div className="flex items-center gap-6">
                    <div
                      className={`w-24 h-24 rounded-2xl bg-gradient-to-br ${getScoreBg(
                        result.overallScore
                      )} flex items-center justify-center text-white`}
                    >
                      <span className="text-3xl font-bold">{result.overallScore}</span>
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${getScoreColor(result.overallScore)}`}>
                        {result.overallScore >= 80
                          ? 'Excellent!'
                          : result.overallScore >= 60
                          ? 'Good'
                          : 'Needs Work'}
                      </p>
                      <p className="text-gray-500 text-sm">
                        Expected engagement rate: {result.predictedEngagementRate}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Predicted Metrics */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center">
                    <Heart className="w-6 h-6 text-red-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-gray-900">
                      {result.predictedLikes.expected.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {result.predictedLikes.min.toLocaleString()} -{' '}
                      {result.predictedLikes.max.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">Likes</p>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center">
                    <MessageCircle className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-gray-900">
                      {result.predictedComments.expected.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {result.predictedComments.min.toLocaleString()} -{' '}
                      {result.predictedComments.max.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">Comments</p>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center">
                    <Share2 className="w-6 h-6 text-green-500 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-gray-900">
                      {result.predictedShares.expected.toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {result.predictedShares.min.toLocaleString()} -{' '}
                      {result.predictedShares.max.toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">Shares</p>
                  </div>
                </div>

                {/* Best Posting Time */}
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl p-4 text-white">
                  <div className="flex items-center gap-3">
                    <Clock className="w-6 h-6" />
                    <div>
                      <p className="text-sm opacity-90">Best Time to Post</p>
                      <p className="font-semibold">{result.bestPostingTime}</p>
                    </div>
                  </div>
                </div>

                {/* Suggestions */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-500" />
                    Suggestions to Improve
                  </h3>
                  <ul className="space-y-3">
                    {result.suggestions.map((suggestion, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">{suggestion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
