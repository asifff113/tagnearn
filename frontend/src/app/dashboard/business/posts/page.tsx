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
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  ExternalLink,
  Search,
  Home,
  Briefcase,
  Settings,
  LogOut,
  Menu,
  BarChart3,
  Eye,
  ThumbsUp,
  ThumbsDown,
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
  rejectionReason?: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    username: string;
    avatar?: string;
  };
  campaign: {
    id: string;
    title: string;
    paymentPerPost: number;
  };
}

export default function BusinessPostsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('PENDING');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reviewingPost, setReviewingPost] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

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

    fetchPosts();
  }, [isAuthenticated, authLoading, user, router, filter]);

  const fetchPosts = async () => {
    try {
      // This would need a business posts endpoint - for now using placeholder
      const response = await postApi.getMyPosts({ status: filter, limit: 50 });
      setPosts(response.data.data.posts || []);
    } catch (error) {
      console.error('Failed to load posts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (postId: string) => {
    try {
      await postApi.review(postId, { status: 'APPROVED' });
      toast.success('Post approved!');
      fetchPosts();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to approve post');
    }
  };

  const handleReject = async (postId: string) => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    try {
      await postApi.review(postId, { status: 'REJECTED', rejectionReason });
      toast.success('Post rejected');
      setReviewingPost(null);
      setRejectionReason('');
      fetchPosts();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to reject post');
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
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  const sidebarLinks = [
    { href: '/dashboard/business', icon: Home, label: 'Dashboard' },
    { href: '/dashboard/business/campaigns', icon: Briefcase, label: 'Campaigns' },
    { href: '/dashboard/business/posts', icon: FileText, label: 'Review Posts', active: true },
    { href: '/dashboard/business/analytics', icon: BarChart3, label: 'Analytics' },
    { href: '/dashboard/business/settings', icon: Settings, label: 'Settings' },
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
            <h1 className="text-xl font-semibold text-gray-900">Review Posts</h1>
            <div />
          </div>
        </header>

        <main className="p-4 lg:p-8">
          {/* Filters */}
          <div className="bg-white rounded-xl p-4 border border-gray-100 mb-6">
            <div className="flex gap-2 flex-wrap">
              {['PENDING', 'APPROVED', 'REJECTED', 'PAID'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === status
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Posts List */}
          {posts.length === 0 ? (
            <div className="bg-white rounded-xl p-12 border border-gray-100 text-center">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No posts to review</h3>
              <p className="text-gray-600">
                Posts submitted for your campaigns will appear here for review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="bg-white rounded-xl p-6 border border-gray-100"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-gray-100 rounded-lg">
                        {getPlatformIcon(post.platform)}
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{post.campaign?.title}</h3>
                        <p className="text-sm text-gray-600">
                          by @{post.user?.username} • {new Date(post.createdAt).toLocaleDateString()}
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

                    {post.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(post.id)}
                          className="btn bg-green-600 text-white hover:bg-green-700"
                        >
                          <ThumbsUp className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => setReviewingPost(post.id)}
                          className="btn bg-red-600 text-white hover:bg-red-700"
                        >
                          <ThumbsDown className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    )}

                    {post.status === 'APPROVED' && (
                      <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Approved
                      </span>
                    )}

                    {post.status === 'REJECTED' && (
                      <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium flex items-center gap-1">
                        <XCircle className="w-4 h-4" />
                        Rejected
                      </span>
                    )}

                    {post.status === 'PAID' && (
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        Paid
                      </span>
                    )}
                  </div>

                  {/* Rejection form */}
                  {reviewingPost === post.id && (
                    <div className="mt-4 p-4 bg-red-50 rounded-lg">
                      <label className="block text-sm font-medium text-red-800 mb-2">
                        Rejection Reason
                      </label>
                      <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-red-200 rounded-lg focus:ring-2 focus:ring-red-500"
                        placeholder="Explain why this post is being rejected..."
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleReject(post.id)}
                          className="btn bg-red-600 text-white hover:bg-red-700"
                        >
                          Confirm Rejection
                        </button>
                        <button
                          onClick={() => {
                            setReviewingPost(null);
                            setRejectionReason('');
                          }}
                          className="btn btn-ghost"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {post.rejectionReason && (
                    <div className="mt-4 p-3 bg-red-50 rounded-lg">
                      <p className="text-sm text-red-700">
                        <strong>Rejection reason:</strong> {post.rejectionReason}
                      </p>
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


