'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import {
  Home,
  Briefcase,
  FileText,
  Settings,
  LogOut,
  Menu,
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Eye,
  Heart,
  MessageCircle,
  Share2,
} from 'lucide-react';

export default function BusinessAnalyticsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const sidebarLinks = [
    { href: '/dashboard/business', icon: Home, label: 'Dashboard' },
    { href: '/dashboard/business/campaigns', icon: Briefcase, label: 'Campaigns' },
    { href: '/dashboard/business/posts', icon: FileText, label: 'Review Posts' },
    { href: '/dashboard/business/analytics', icon: BarChart3, label: 'Analytics', active: true },
    { href: '/dashboard/business/settings', icon: Settings, label: 'Settings' },
  ];

  // Mock analytics data
  const analytics = {
    totalReach: 125000,
    totalEngagement: 45000,
    totalPosts: 156,
    avgEngagementRate: 4.8,
    platformBreakdown: [
      { name: 'Instagram', reach: 65000, posts: 78, color: 'bg-pink-500' },
      { name: 'Facebook', reach: 35000, posts: 45, color: 'bg-blue-500' },
      { name: 'Twitter', reach: 15000, posts: 23, color: 'bg-sky-500' },
      { name: 'TikTok', reach: 10000, posts: 10, color: 'bg-gray-800' },
    ],
    topPosts: [
      { platform: 'Instagram', user: '@fashionista', engagement: 5200, earnings: 500 },
      { platform: 'Facebook', user: '@localfoodie', engagement: 3800, earnings: 400 },
      { platform: 'Twitter', user: '@techreview', engagement: 2500, earnings: 350 },
    ],
    monthlyData: [
      { month: 'Jan', reach: 15000, engagement: 5000 },
      { month: 'Feb', reach: 22000, engagement: 7500 },
      { month: 'Mar', reach: 28000, engagement: 9200 },
      { month: 'Apr', reach: 35000, engagement: 12000 },
      { month: 'May', reach: 25000, engagement: 11300 },
    ],
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-gray-200">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="Tag&Earn" className="h-10 w-auto" />
          </Link>
        </div>

        <nav className="p-4 space-y-1">
          {sidebarLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                link.active
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <link.icon className="w-5 h-5" />
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-semibold text-gray-900">Analytics</h1>
            <div />
          </div>
        </header>

        <main className="p-4 lg:p-8">
          {/* Overview Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-xl p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Eye className="w-5 h-5 text-blue-600" />
                </div>
                <span className="text-sm text-gray-600">Total Reach</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{analytics.totalReach.toLocaleString()}</p>
              <p className="text-sm text-green-600 mt-1">↑ 12% from last month</p>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-pink-100 rounded-lg">
                  <Heart className="w-5 h-5 text-pink-600" />
                </div>
                <span className="text-sm text-gray-600">Total Engagement</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{analytics.totalEngagement.toLocaleString()}</p>
              <p className="text-sm text-green-600 mt-1">↑ 8% from last month</p>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <FileText className="w-5 h-5 text-purple-600" />
                </div>
                <span className="text-sm text-gray-600">Total Posts</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{analytics.totalPosts}</p>
              <p className="text-sm text-green-600 mt-1">↑ 15 this week</p>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-100 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
                <span className="text-sm text-gray-600">Avg. Engagement Rate</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{analytics.avgEngagementRate}%</p>
              <p className="text-sm text-green-600 mt-1">↑ 0.5% from last month</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* Platform Breakdown */}
            <div className="bg-white rounded-xl p-6 border border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Platform Breakdown</h2>
              <div className="space-y-4">
                {analytics.platformBreakdown.map((platform) => (
                  <div key={platform.name} className="flex items-center gap-4">
                    <div className="w-24 text-sm font-medium text-gray-700">{platform.name}</div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${platform.color}`}
                          style={{ width: `${(platform.reach / analytics.totalReach) * 100}%` }}
                        />
                      </div>
                    </div>
                    <div className="w-20 text-right text-sm text-gray-600">
                      {platform.reach.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Performing Posts */}
            <div className="bg-white rounded-xl p-6 border border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Posts</h2>
              <div className="space-y-4">
                {analytics.topPosts.map((post, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{post.user}</p>
                      <p className="text-sm text-gray-600">{post.platform}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">{post.engagement.toLocaleString()} engagements</p>
                      <p className="text-sm text-green-600">৳{post.earnings} earned</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Monthly Trend */}
          <div className="bg-white rounded-xl p-6 border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Performance</h2>
            <div className="h-64 flex items-end justify-between gap-4">
              {analytics.monthlyData.map((data) => (
                <div key={data.month} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full flex gap-1 justify-center" style={{ height: '200px' }}>
                    <div
                      className="w-8 bg-blue-200 rounded-t"
                      style={{ height: `${(data.reach / 40000) * 100}%` }}
                      title={`Reach: ${data.reach.toLocaleString()}`}
                    />
                    <div
                      className="w-8 bg-pink-400 rounded-t"
                      style={{ height: `${(data.engagement / 15000) * 100}%` }}
                      title={`Engagement: ${data.engagement.toLocaleString()}`}
                    />
                  </div>
                  <span className="text-sm text-gray-600">{data.month}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-200 rounded" />
                <span className="text-sm text-gray-600">Reach</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-pink-400 rounded" />
                <span className="text-sm text-gray-600">Engagement</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}


