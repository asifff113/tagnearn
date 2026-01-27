'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { postApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  DollarSign,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  ExternalLink,
  Filter,
  Search,
  ArrowLeft,
  Home,
  Briefcase,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

interface Post {
  id: string;
  platform: string;
  postUrl: string;
  screenshotUrl?: string;
  status: string;
  engagement: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
  };
  earnings: number;
  rejectionReason?: string;
  createdAt: string;
  campaign: {
    id: string;
    title: string;
    paymentPerPost: number;
  };
}

export default function MyPostsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    fetchPosts();
  }, [isAuthenticated, authLoading, router]);

  const fetchPosts = async () => {
    try {
      const response = await postApi.getMyPosts({ limit: 50 });
      setPosts(response.data.data.posts || []);
    } catch (error) {
      toast.error('Failed to load posts');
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
        return <Instagram className="w-5 h-5 text-pink-500" />;
      case 'FACEBOOK':
        return <Facebook className="w-5 h-5 text-blue-600" />;
      case 'TWITTER':
        return <Twitter className="w-5 h-5 text-sky-500" />;
      case 'YOUTUBE':
        return <Youtube className="w-5 h-5 text-red-500" />;
      case 'TIKTOK':
        return <FileText className="w-5 h-5 text-gray-800" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'PAID':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            {status === 'PAID' ? 'Paid' : 'Approved'}
          </span>
        );
      case 'PENDING':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-700 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700 flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  const filteredPosts = posts.filter((post) => {
    if (filter !== 'all' && post.status !== filter) return false;
    if (searchTerm && !post.campaign.title.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  const stats = {
    total: posts.length,
    pending: posts.filter((p) => p.status === 'PENDING').length,
    approved: posts.filter((p) => p.status === 'APPROVED' || p.status === 'PAID').length,
    rejected: posts.filter((p) => p.status === 'REJECTED').length,
    totalEarnings: posts.reduce((sum, p) => sum + (p.earnings || 0), 0),
  };

  const sidebarLinks = [
    { href: '/dashboard', icon: Home, label: 'Dashboard' },
    { href: '/dashboard/posts', icon: FileText, label: 'My Posts', active: true },
    { href: '/dashboard/campaigns', icon: Briefcase, label: 'Campaigns' },
    { href: '/dashboard/earnings', icon: Wallet, label: 'Earnings' },
    { href: '/dashboard/settings', icon: Settings, label: 'Settings' },
  ];

  if (authLoading || isLoading) {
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
            <h1 className="text-xl font-semibold text-gray-900">My Posts</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                Welcome, {user?.name}
              </span>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-8">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-sm text-gray-600">Total Posts</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-sm text-gray-600">Approved</p>
              <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-sm text-gray-600">Rejected</p>
              <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gray-100">
              <p className="text-sm text-gray-600">Total Earnings</p>
              <p className="text-2xl font-bold text-primary-600">৳{stats.totalEarnings.toLocaleString()}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl p-4 border border-gray-100 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by campaign name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                {['all', 'PENDING', 'APPROVED', 'REJECTED', 'PAID'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      filter === status
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {status === 'all' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Posts List */}
          {filteredPosts.length === 0 ? (
            <div className="bg-white rounded-xl p-12 border border-gray-100 text-center">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No posts found</h3>
              <p className="text-gray-600 mb-4">
                {posts.length === 0
                  ? "You haven't submitted any posts yet."
                  : 'No posts match your current filters.'}
              </p>
              <Link
                href="/dashboard/campaigns"
                className="btn btn-primary"
              >
                Browse Campaigns
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="bg-white rounded-xl p-6 border border-gray-100 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-gray-100 rounded-lg">
                        {getPlatformIcon(post.platform)}
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{post.campaign.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          Submitted on {new Date(post.createdAt).toLocaleDateString()}
                        </p>
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1 mt-1"
                        >
                          View Post <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Engagement</p>
                        <p className="font-medium text-gray-900">
                          {(post.engagement?.likes || 0) + (post.engagement?.comments || 0) + (post.engagement?.shares || 0)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-600">Earnings</p>
                        <p className="font-medium text-green-600">
                          ৳{(post.earnings || post.campaign.paymentPerPost * 0.8).toLocaleString()}
                        </p>
                      </div>
                      {getStatusBadge(post.status)}
                    </div>
                  </div>

                  {post.status === 'REJECTED' && post.rejectionReason && (
                    <div className="mt-4 p-3 bg-red-50 rounded-lg">
                      <p className="text-sm text-red-700">
                        <strong>Rejection reason:</strong> {post.rejectionReason}
                      </p>
                    </div>
                  )}

                  {post.engagement && (
                    <div className="mt-4 pt-4 border-t border-gray-100 flex gap-6 text-sm text-gray-600">
                      <span>❤️ {post.engagement.likes || 0} likes</span>
                      <span>💬 {post.engagement.comments || 0} comments</span>
                      <span>🔄 {post.engagement.shares || 0} shares</span>
                      <span>👁️ {post.engagement.views || 0} views</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}


