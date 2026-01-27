'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';
import {
  Users,
  Building2,
  Megaphone,
  FileCheck,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  ExternalLink,
  Eye,
  AlertTriangle,
} from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalBusinesses: number;
  totalCampaigns: number;
  activeCampaigns: number;
  pendingPosts: number;
  totalEarnings: number;
  pendingWithdrawals: number;
}

interface Post {
  id: string;
  postUrl: string;
  screenshotUrl?: string;
  platform: string;
  status: string;
  submittedAt: string;
  user: {
    id: string;
    name: string;
    username: string;
    avatar?: string;
    followerCount: number;
    instagramHandle?: string;
  };
  campaign: {
    id: string;
    title: string;
    paymentPerPost: number;
    hashtags: string[];
    business: {
      companyName: string;
      logo?: string;
    };
  };
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState('ALL');
  const [reviewingPost, setReviewingPost] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    if (user?.role !== 'ADMIN') {
      toast.error('Access denied. Admin only.');
      router.push('/dashboard');
      return;
    }
    fetchData();
  }, [isAuthenticated, user, router]);

  const fetchData = async () => {
    try {
      const [statsRes, postsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get(`/admin/posts/pending?status=${filter}`),
      ]);
      setStats(statsRes.data.data);
      setPendingPosts(postsRes.data.data.posts);
      setStatusCounts(postsRes.data.data.statusCounts);
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
      toast.error('Failed to load admin dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (postId: string) => {
    setReviewingPost(postId);
    try {
      await api.put(`/posts/${postId}/review`, { status: 'APPROVED' });
      toast.success('Post approved! Creator has been paid.');
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to approve post');
    } finally {
      setReviewingPost(null);
    }
  };

  const handleReject = async (postId: string) => {
    setReviewingPost(postId);
    try {
      await api.put(`/posts/${postId}/review`, { 
        status: 'REJECTED',
        rejectionReason: rejectionReason || 'Does not meet campaign requirements',
      });
      toast.success('Post rejected.');
      setShowRejectModal(null);
      setRejectionReason('');
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to reject post');
    } finally {
      setReviewingPost(null);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user?.role === 'ADMIN') {
      fetchData();
    }
  }, [filter]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-xl font-bold text-primary-600">Tag&Earn</Link>
              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded">ADMIN</span>
            </div>
            <div className="flex items-center gap-4">
              <Link 
                href="/dashboard" 
                className="text-sm text-gray-600 hover:text-primary-600 transition-colors"
              >
                Creator Dashboard
              </Link>
              <Link 
                href="/marketplace" 
                className="text-sm text-gray-600 hover:text-primary-600 transition-colors"
              >
                Marketplace
              </Link>
              <button
                onClick={() => { logout(); router.push('/'); }}
                className="text-sm text-red-600 hover:text-red-700 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">Manage users, review posts, and monitor platform activity</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalUsers || 0}</p>
                <p className="text-xs text-gray-500">Creators</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Building2 className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalBusinesses || 0}</p>
                <p className="text-xs text-gray-500">Businesses</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Megaphone className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.activeCampaigns || 0}</p>
                <p className="text-xs text-gray-500">Active Campaigns</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.pendingPosts || 0}</p>
                <p className="text-xs text-gray-500">Pending Review</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">${(stats?.totalEarnings || 0).toLocaleString()}</p>
                <p className="text-xs text-gray-500">Total Paid</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.pendingWithdrawals || 0}</p>
                <p className="text-xs text-gray-500">Pending Payouts</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                <FileCheck className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalCampaigns || 0}</p>
                <p className="text-xs text-gray-500">Total Campaigns</p>
              </div>
            </div>
          </div>
        </div>

        {/* Post Review Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Post Review Queue</h2>
              <div className="flex gap-2">
                {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      filter === status
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {status} {statusCounts[status] ? `(${statusCounts[status]})` : ''}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {pendingPosts.length === 0 ? (
            <div className="p-12 text-center">
              <FileCheck className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No posts to review</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {pendingPosts.map((post) => (
                <div key={post.id} className="p-6">
                  <div className="flex items-start gap-6">
                    {/* Creator Info */}
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary-400 to-secondary-400 rounded-full flex items-center justify-center text-white font-bold">
                        {post.user.name.charAt(0)}
                      </div>
                    </div>

                    {/* Post Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-gray-900">{post.user.name}</p>
                          <p className="text-sm text-gray-500">
                            @{post.user.username} • {post.user.followerCount.toLocaleString()} followers
                          </p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          post.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          post.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {post.status}
                        </span>
                      </div>

                      <div className="mt-3 p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">
                            Campaign: {post.campaign.title}
                          </span>
                          <span className="text-sm font-bold text-primary-600">
                            ${post.campaign.paymentPerPost} per post
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">
                          Brand: {post.campaign.business.companyName}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {post.campaign.hashtags.map((tag) => (
                            <span key={tag} className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-4">
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
                          {post.platform}
                        </span>
                        <a
                          href={post.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                        >
                          <ExternalLink className="w-4 h-4" />
                          View Post
                        </a>
                        <span className="text-xs text-gray-500">
                          Submitted: {new Date(post.submittedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {post.status === 'PENDING' && (
                      <div className="flex-shrink-0 flex gap-2">
                        <button
                          onClick={() => handleApprove(post.id)}
                          disabled={reviewingPost === post.id}
                          className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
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
                          onClick={() => setShowRejectModal(post.id)}
                          disabled={reviewingPost === post.id}
                          className="flex items-center gap-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Reject Post</h3>
              <p className="text-sm text-gray-600 mb-4">
                Please provide a reason for rejection. This will be sent to the creator.
              </p>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Missing required hashtag, Post is not public, Wrong platform..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                rows={3}
              />
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => {
                    setShowRejectModal(null);
                    setRejectionReason('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleReject(showRejectModal)}
                  disabled={reviewingPost === showRejectModal}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {reviewingPost === showRejectModal ? 'Rejecting...' : 'Reject Post'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
