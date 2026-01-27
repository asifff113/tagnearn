'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { dashboardApi, campaignApi } from '@/lib/api';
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
  Wallet,
  Settings,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Instagram,
  Facebook,
  Twitter,
  Shield,
  Sparkles,
} from 'lucide-react';

interface DashboardData {
  user: any;
  stats: {
    totalEarnings: number;
    pendingEarnings: number;
    thisMonthEarnings: number;
    totalPosts: number;
    approvedPosts: number;
    pendingPosts: number;
    activeCampaigns: number;
  };
  recentPosts: any[];
  recentEarnings: any[];
}

export default function UserDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // Wait for auth store to hydrate
    if (authLoading) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user?.role === 'BUSINESS') {
      router.push('/dashboard/business');
      return;
    }

    // Admin can access user dashboard too
    fetchData();
  }, [isAuthenticated, user, router, authLoading]);

  const fetchData = async () => {
    try {
      const [dashboardRes, campaignsRes] = await Promise.all([
        dashboardApi.getUserDashboard(),
        campaignApi.getAll({ limit: 5 }),
      ]);
      setDashboardData(dashboardRes.data.data);
      setCampaigns(campaignsRes.data.data.campaigns);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
    toast.success('Logged out successfully');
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
        return <FileText className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge badge-warning flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</span>;
      case 'APPROVED':
        return <span className="badge badge-success flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Approved</span>;
      case 'REJECTED':
        return <span className="badge badge-error flex items-center gap-1"><XCircle className="w-3 h-3" /> Rejected</span>;
      case 'PAID':
        return <span className="badge badge-info flex items-center gap-1"><DollarSign className="w-3 h-3" /> Paid</span>;
      default:
        return <span className="badge">{status}</span>;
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
    { name: 'Dashboard', href: '/dashboard', icon: Home, current: true },
    { name: 'Campaigns', href: '/dashboard/campaigns', icon: Briefcase },
    { name: 'My Posts', href: '/dashboard/posts', icon: FileText },
    { name: 'Earnings', href: '/dashboard/earnings', icon: Wallet },
    { name: 'AI Assistant', href: '/dashboard/ai', icon: Sparkles },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
    // Admin panel link - only shown for admins
    ...(user?.role === 'ADMIN' ? [{ name: 'Admin Panel', href: '/dashboard/admin', icon: Shield }] : []),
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
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-gray-900">{user?.name}</p>
                <p className="text-sm text-gray-500">@{user?.username}</p>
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
              <button className="relative p-2 text-gray-400 hover:text-gray-600">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-8">
          {/* Welcome */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-gray-600">Here's what's happening with your earnings</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: 'Total Earnings',
                value: `$${dashboardData?.stats.totalEarnings.toFixed(2) || '0.00'}`,
                icon: DollarSign,
                color: 'bg-green-500',
              },
              {
                label: 'Pending Earnings',
                value: `$${dashboardData?.stats.pendingEarnings.toFixed(2) || '0.00'}`,
                icon: Clock,
                color: 'bg-yellow-500',
              },
              {
                label: 'Total Posts',
                value: dashboardData?.stats.totalPosts || 0,
                icon: FileText,
                color: 'bg-blue-500',
              },
              {
                label: 'This Month',
                value: `$${dashboardData?.stats.thisMonthEarnings.toFixed(2) || '0.00'}`,
                icon: TrendingUp,
                color: 'bg-purple-500',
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
            {/* Available Campaigns */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Available Campaigns</h2>
                <Link href="/dashboard/campaigns" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="space-y-4">
                {campaigns.length > 0 ? (
                  campaigns.map((campaign) => (
                    <Link
                      key={campaign.id}
                      href={`/dashboard/campaigns/${campaign.id}`}
                      className="block p-4 border border-gray-100 rounded-xl hover:border-primary-200 hover:bg-primary-50/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">{campaign.title}</h3>
                          <p className="text-sm text-gray-500">{campaign.business.companyName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary-600">${campaign.paymentPerPost}</p>
                          <p className="text-xs text-gray-500">per post</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        {campaign.targetPlatforms.map((platform: string) => (
                          <span key={platform} className="badge badge-info">
                            {platform}
                          </span>
                        ))}
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No campaigns available</p>
                )}
              </div>
            </div>

            {/* Recent Posts */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-gray-900">Recent Posts</h2>
                <Link href="/dashboard/posts" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                  View All <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="space-y-4">
                {dashboardData?.recentPosts && dashboardData.recentPosts.length > 0 ? (
                  dashboardData.recentPosts.map((post) => (
                    <div key={post.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                          {getPlatformIcon(post.platform)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{post.campaign.title}</p>
                          <p className="text-sm text-gray-500">{post.campaign.business.companyName}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        {getStatusBadge(post.status)}
                        {post.status === 'APPROVED' && (
                          <p className="text-sm text-green-600 font-medium mt-1">+${post.earnings.toFixed(2)}</p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No posts yet</p>
                    <Link href="/dashboard/campaigns" className="btn btn-primary">
                      Browse Campaigns
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          {!user?.isVerified && (
            <div className="mt-8 card bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold mb-2">Complete Your Profile</h3>
                  <p className="text-primary-100">
                    Link your social media accounts to start earning. You need at least 2,000 followers.
                  </p>
                </div>
                <Link href="/dashboard/settings" className="btn bg-white text-primary-600 hover:bg-primary-50">
                  Add Social Links
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}


