'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { dashboardApi, campaignApi, postApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  DollarSign,
  TrendingUp,
  FileText,
  Bell,
  LogOut,
  Menu,
  X,
  Home,
  Briefcase,
  Users,
  Settings,
  Plus,
  ChevronRight,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';

interface BusinessDashboardData {
  business: any;
  stats: {
    totalSpent: number;
    totalCampaigns: number;
    activeCampaigns: number;
    totalPosts: number;
    totalEngagement: number;
    budgetRemaining: number;
  };
  recentCampaigns: any[];
  pendingPosts: any[];
  topPerformingPosts: any[];
}

export default function BusinessDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<BusinessDashboardData | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reviewingPost, setReviewingPost] = useState<string | null>(null);

  useEffect(() => {
    // Wait for auth store to hydrate
    if (authLoading) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user?.role !== 'BUSINESS') {
      router.push('/dashboard');
      return;
    }

    fetchData();
  }, [isAuthenticated, user, router, authLoading]);

  const fetchData = async () => {
    try {
      const response = await dashboardApi.getBusinessDashboard();
      setDashboardData(response.data.data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        router.push('/dashboard/business/setup');
      } else {
        toast.error('Failed to load dashboard');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
    toast.success('Logged out successfully');
  };

  const handleReviewPost = async (postId: string, status: 'APPROVED' | 'REJECTED', engagement?: any) => {
    setReviewingPost(postId);
    try {
      await postApi.review(postId, {
        status,
        ...(status === 'APPROVED' && engagement),
      });
      toast.success(`Post ${status.toLowerCase()}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to review post');
    } finally {
      setReviewingPost(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const navigation = [
    { name: 'Dashboard', href: '/dashboard/business', icon: Home, current: true },
    { name: 'Campaigns', href: '/dashboard/business/campaigns', icon: Briefcase },
    { name: 'Posts', href: '/dashboard/business/posts', icon: FileText },
    { name: 'Analytics', href: '/dashboard/business/analytics', icon: TrendingUp },
    { name: 'Settings', href: '/dashboard/business/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">#</span>
              </div>
              <span className="font-bold text-lg text-gray-900">Tag&Earn</span>
            </Link>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  item.current
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center text-white font-medium">
                {dashboardData?.business?.companyName?.charAt(0).toUpperCase() || 'B'}
              </div>
              <div>
                <p className="font-medium text-gray-900">{dashboardData?.business?.companyName}</p>
                <p className="text-sm text-gray-500">{dashboardData?.business?.subscriptionTier}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 w-full px-3 py-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
          <div className="flex items-center justify-between h-16 px-4">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden">
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-4">
              <Link href="/dashboard/business/campaigns/new" className="btn btn-primary">
                <Plus className="w-4 h-4" />
                New Campaign
              </Link>
              <button className="relative p-2 text-gray-400 hover:text-gray-600">
                <Bell className="w-5 h-5" />
                {(dashboardData?.pendingPosts?.length || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs">
                    {dashboardData?.pendingPosts?.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-8">
          {/* Welcome */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome, {dashboardData?.business?.companyName}! 🚀
            </h1>
            <p className="text-gray-600">Monitor your campaigns and track engagement</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: 'Total Spent',
                value: `$${dashboardData?.stats.totalSpent.toFixed(2) || '0.00'}`,
                icon: DollarSign,
                color: 'bg-blue-500',
              },
              {
                label: 'Active Campaigns',
                value: dashboardData?.stats.activeCampaigns || 0,
                icon: Briefcase,
                color: 'bg-green-500',
              },
              {
                label: 'Total Posts',
                value: dashboardData?.stats.totalPosts || 0,
                icon: FileText,
                color: 'bg-purple-500',
              },
              {
                label: 'Total Engagement',
                value: (dashboardData?.stats.totalEngagement || 0).toLocaleString(),
                icon: TrendingUp,
                color: 'bg-orange-500',
              },
            ].map((stat, index) => (
              <div key={index} className="card">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Pending Posts for Review */}
            <div className="card lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">
                  Pending Posts for Review
                  {(dashboardData?.pendingPosts?.length || 0) > 0 && (
                    <span className="ml-2 badge badge-warning">{dashboardData?.pendingPosts?.length}</span>
                  )}
                </h2>
                <Link href="/dashboard/business/posts" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="space-y-4">
                {dashboardData?.pendingPosts && dashboardData.pendingPosts.length > 0 ? (
                  dashboardData.pendingPosts.slice(0, 5).map((post) => (
                    <div key={post.id} className="p-4 border border-gray-200 rounded-xl">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center text-white font-medium">
                            {post.user.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{post.user.name}</p>
                            <p className="text-sm text-gray-500">@{post.user.username} • {post.user.followerCount.toLocaleString()} followers</p>
                          </div>
                        </div>
                        <span className="badge badge-info">{post.platform}</span>
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-gray-600">{post.campaign.title}</p>
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1 mt-1"
                        >
                          View Post <Eye className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex items-center gap-2 mt-4">
                        <button
                          onClick={() => handleReviewPost(post.id, 'APPROVED', { likes: 100, comments: 10, shares: 5, views: 1000 })}
                          disabled={reviewingPost === post.id}
                          className="btn btn-primary flex-1"
                        >
                          {reviewingPost === post.id ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4" />
                              Approve
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleReviewPost(post.id, 'REJECTED')}
                          disabled={reviewingPost === post.id}
                          className="btn bg-red-500 text-white hover:bg-red-600 flex-1"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No posts pending review</p>
                )}
              </div>
            </div>

            {/* Recent Campaigns */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Recent Campaigns</h2>
                <Link href="/dashboard/business/campaigns" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="space-y-4">
                {dashboardData?.recentCampaigns && dashboardData.recentCampaigns.length > 0 ? (
                  dashboardData.recentCampaigns.map((campaign) => (
                    <Link
                      key={campaign.id}
                      href={`/dashboard/business/campaigns/${campaign.id}`}
                      className="block p-4 border border-gray-100 rounded-xl hover:border-primary-200 hover:bg-primary-50/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">{campaign.title}</h3>
                          <p className="text-sm text-gray-500">{campaign._count.posts} posts received</p>
                        </div>
                        <span className={`badge ${campaign.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>
                          {campaign.status}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-4 text-sm text-gray-500">
                        <span>Budget: ${campaign.budget}</span>
                        <span>Remaining: ${campaign.remainingBudget}</span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No campaigns yet</p>
                    <Link href="/dashboard/business/campaigns/new" className="btn btn-primary">
                      Create Campaign
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Top Performing Posts */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Top Performing Posts</h2>
              </div>
              <div className="space-y-4">
                {dashboardData?.topPerformingPosts && dashboardData.topPerformingPosts.length > 0 ? (
                  dashboardData.topPerformingPosts.map((post, index) => (
                    <div key={post.id} className="flex items-center gap-4 p-3 border border-gray-100 rounded-xl">
                      <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-sm">
                        #{index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{post.user.name}</p>
                        <p className="text-sm text-gray-500">{post.campaign.title}</p>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Heart className="w-4 h-4" /> {post.likes}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4" /> {post.comments}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No approved posts yet</p>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}


