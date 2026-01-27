'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { aiApi, campaignApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Wand2,
  Sparkles,
  Copy,
  Check,
  Loader2,
  ArrowLeft,
  RefreshCw,
  Hash,
  MessageSquare,
  Zap,
} from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  description: string;
  requirements: string;
  business: {
    name: string;
  };
}

interface CaptionResult {
  caption: string;
  hashtags: string[];
  callToAction: string;
}

export default function CaptionGeneratorPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>('');
  const [platform, setPlatform] = useState<string>('instagram');
  const [tone, setTone] = useState<string>('casual');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(true);
  const [results, setResults] = useState<CaptionResult[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const platforms = [
    { value: 'instagram', label: 'Instagram' },
    { value: 'twitter', label: 'Twitter/X' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'linkedin', label: 'LinkedIn' },
  ];

  const tones = [
    { value: 'casual', label: 'Casual & Friendly' },
    { value: 'professional', label: 'Professional' },
    { value: 'funny', label: 'Funny & Playful' },
    { value: 'inspirational', label: 'Inspirational' },
    { value: 'urgent', label: 'Urgent & FOMO' },
  ];

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchCampaigns();
  }, [isAuthenticated, authLoading, router]);

  const fetchCampaigns = async () => {
    try {
      const response = await campaignApi.getJoined();
      setCampaigns(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch campaigns:', error);
    } finally {
      setIsLoadingCampaigns(false);
    }
  };

  const generateCaption = async () => {
    if (!selectedCampaign && !customPrompt.trim()) {
      toast.error('Please select a campaign or enter a custom prompt');
      return;
    }

    setIsLoading(true);
    setResults([]);

    try {
      let response;
      const upperPlatform = platform.toUpperCase();
      if (selectedCampaign) {
        response = await aiApi.generateCaption({ campaignId: selectedCampaign, platform: upperPlatform, tone });
      } else {
        response = await aiApi.quickCaption({ product: customPrompt, platform: upperPlatform, tone });
      }

      setResults(response.data.data.variations || []);
      toast.success('Captions generated successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to generate captions');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyAll = (result: CaptionResult) => {
    const fullText = `${result.caption}\n\n${result.hashtags.join(' ')}\n\n${result.callToAction}`;
    navigator.clipboard.writeText(fullText);
    toast.success('Copied full caption with hashtags!');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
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
              <Wand2 className="w-8 h-8 text-purple-600" />
              Caption Generator
            </h1>
            <p className="text-gray-600 mt-1">
              Create engaging captions for your sponsored posts with AI
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                Configure Your Caption
              </h2>

              {/* Campaign Selection */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Campaign (Optional)
                </label>
                {isLoadingCampaigns ? (
                  <div className="flex items-center gap-2 text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading campaigns...
                  </div>
                ) : (
                  <select
                    value={selectedCampaign}
                    onChange={(e) => {
                      setSelectedCampaign(e.target.value);
                      if (e.target.value) setCustomPrompt('');
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-gray-900"
                  >
                    <option value="" className="text-gray-500">-- Choose a campaign --</option>
                    {campaigns.map((campaign) => (
                      <option key={campaign.id} value={campaign.id} className="text-gray-900 bg-white">
                        {campaign.name} - {campaign.business?.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Or Custom Prompt */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Or Enter Custom Topic
                </label>
                <textarea
                  value={customPrompt}
                  onChange={(e) => {
                    setCustomPrompt(e.target.value);
                    if (e.target.value) setSelectedCampaign('');
                  }}
                  placeholder="E.g., Fashion brand collaboration for summer collection, fitness supplement review, tech gadget unboxing..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 h-24 resize-none"
                />
              </div>

              {/* Platform */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Platform
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {platforms.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setPlatform(p.value)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        platform === p.value
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tone */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tone
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {tones.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setTone(t.value)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        tone === t.value
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <button
                onClick={generateCaption}
                disabled={isLoading || (!selectedCampaign && !customPrompt.trim())}
                className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Generate Captions
                  </>
                )}
              </button>
            </div>

            {/* Tips */}
            <div className="bg-purple-50 rounded-2xl p-6">
              <h3 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Pro Tips
              </h3>
              <ul className="text-sm text-purple-800 space-y-2">
                <li>• Match the tone to your audience preferences</li>
                <li>• Use campaign-specific captions for better authenticity</li>
                <li>• Always personalize the generated captions</li>
                <li>• Include relevant hashtags for better reach</li>
              </ul>
            </div>
          </div>

          {/* Results Section */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-purple-600" />
              Generated Captions
            </h2>

            {results.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
                <Wand2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">
                  Your generated captions will appear here
                </p>
              </div>
            ) : (
              results.map((result, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-sm font-medium">
                      Option {index + 1}
                    </span>
                    <button
                      onClick={() => copyAll(result)}
                      className="text-gray-500 hover:text-purple-600 transition-colors flex items-center gap-1 text-sm"
                    >
                      <Copy className="w-4 h-4" />
                      Copy All
                    </button>
                  </div>

                  {/* Caption */}
                  <div className="mb-4">
                    <p className="text-gray-800 whitespace-pre-wrap">{result.caption}</p>
                  </div>

                  {/* Hashtags */}
                  {result.hashtags && result.hashtags.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Hash className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-600">Hashtags</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {result.hashtags.map((tag, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm cursor-pointer hover:bg-blue-100"
                            onClick={() => {
                              navigator.clipboard.writeText(tag);
                              toast.success(`Copied ${tag}`);
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Call to Action */}
                  {result.callToAction && (
                    <div className="pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-4 h-4 text-orange-500" />
                        <span className="text-sm font-medium text-gray-600">
                          Call to Action
                        </span>
                      </div>
                      <p className="text-gray-700 italic">&ldquo;{result.callToAction}&rdquo;</p>
                    </div>
                  )}
                </div>
              ))
            )}

            {results.length > 0 && (
              <button
                onClick={generateCaption}
                disabled={isLoading}
                className="w-full py-3 border-2 border-purple-200 text-purple-600 rounded-xl font-medium hover:bg-purple-50 transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Regenerate
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
