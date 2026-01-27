'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { campaignApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  Search,
  Filter,
  ArrowLeft,
  DollarSign,
  Users,
  Calendar,
  Instagram,
  Facebook,
  Twitter,
  ChevronRight,
} from 'lucide-react';

export default function CampaignsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchCampaigns();
  }, [isAuthenticated, router, platform]);

  const fetchCampaigns = async () => {
    try {
      const params: any = { limit: 20 };
      if (platform) params.platform = platform;
      if (search) params.search = search;
      
      const response = await campaignApi.getAll(params);
      setCampaigns(response.data.data.campaigns);
    } catch (error) {
      toast.error('Failed to load campaigns');
    } finally {
      setIsLoading(false);
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'INSTAGRAM':
        return <Instagram className="w-4 h-4" />;
      case 'FACEBOOK':
        return <Facebook className="w-4 h-4" />;
      case 'TWITTER':
        return <Twitter className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCampaigns();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Available Campaigns</h1>
            <p className="text-gray-600">Find campaigns that match your audience</p>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="input pl-10"
              />
            </div>
            <div className="flex gap-4">
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="input w-auto"
              >
                <option value="">All Platforms</option>
                <option value="INSTAGRAM">Instagram</option>
                <option value="FACEBOOK">Facebook</option>
                <option value="TWITTER">Twitter</option>
                <option value="TIKTOK">TikTok</option>
                <option value="YOUTUBE">YouTube</option>
              </select>
              <button type="submit" className="btn btn-primary">
                <Filter className="w-4 h-4" />
                Filter
              </button>
            </div>
          </form>
        </div>

        {/* Campaigns Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.length > 0 ? (
            campaigns.map((campaign) => (
              <Link
                key={campaign.id}
                href={`/dashboard/campaigns/${campaign.id}`}
                className="card hover:shadow-lg transition-shadow group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-xl flex items-center justify-center">
                    <span className="text-2xl">
                      {campaign.business.logo ? (
                        <img src={campaign.business.logo} alt="" className="w-8 h-8 rounded" />
                      ) : (
                        campaign.business.companyName.charAt(0)
                      )}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary-600">${campaign.paymentPerPost}</p>
                    <p className="text-xs text-gray-500">per post</p>
                  </div>
                </div>

                <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary-600 transition-colors">
                  {campaign.title}
                </h3>
                <p className="text-sm text-gray-500 mb-3">{campaign.business.companyName}</p>
                
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                  {campaign.description}
                </p>

                <div className="flex flex-wrap gap-2 mb-4">
                  {campaign.targetPlatforms.map((p: string) => (
                    <span key={p} className="badge badge-info flex items-center gap-1">
                      {getPlatformIcon(p)}
                      {p}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-sm text-gray-500 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {campaign.minFollowers.toLocaleString()}+ followers
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(campaign.endDate).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-gray-500">{campaign._count.posts} posts</span>
                  <span className="text-primary-600 flex items-center gap-1 text-sm font-medium">
                    View Details <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 mb-4">No campaigns found</p>
              <p className="text-sm text-gray-400">Try adjusting your filters or check back later</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


