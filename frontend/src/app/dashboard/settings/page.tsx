'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useAuthStore } from '@/lib/store';
import { userApi } from '@/lib/api';
import toast from 'react-hot-toast';
import {
  User,
  Mail,
  Lock,
  Bell,
  Shield,
  CreditCard,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Plus,
  Trash2,
  Save,
  Home,
  FileText,
  Briefcase,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  Camera,
  Check,
} from 'lucide-react';

interface ProfileForm {
  name: string;
  bio: string;
  avatar: string;
}

interface SocialLinkForm {
  platform: string;
  url: string;
  username: string;
  followers: number;
}

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAddSocial, setShowAddSocial] = useState(false);
  const [editingSocialLink, setEditingSocialLink] = useState<any>(null);
  const [deletingLinkId, setDeletingLinkId] = useState<string | null>(null);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
    reset: resetProfile,
  } = useForm<ProfileForm>();

  const {
    register: registerSocial,
    handleSubmit: handleSocialSubmit,
    formState: { errors: socialErrors },
    reset: resetSocial,
  } = useForm<SocialLinkForm>();

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user) {
      resetProfile({
        name: user.name,
        bio: user.bio || '',
        avatar: user.avatar || '',
      });
    }
  }, [isAuthenticated, authLoading, user, router, resetProfile]);

  const handleLogout = () => {
    logout();
    router.push('/');
    toast.success('Logged out successfully');
  };

  const onProfileSubmit = async (data: ProfileForm) => {
    setIsLoading(true);
    try {
      const response = await userApi.updateProfile(data);
      setUser({ ...user!, ...response.data.data });
      toast.success('Profile updated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const onSocialSubmit = async (data: SocialLinkForm) => {
    setIsLoading(true);
    try {
      if (editingSocialLink) {
        // Update existing social link
        await userApi.updateSocialLink(editingSocialLink.id, {
          ...data,
          followers: parseInt(data.followers.toString()),
        });
        toast.success('Social link updated successfully');
      } else {
        // Add new social link
        await userApi.addSocialLink({
          ...data,
          followers: parseInt(data.followers.toString()),
        });
        toast.success('Social link added successfully');
      }
      setShowAddSocial(false);
      setEditingSocialLink(null);
      resetSocial();
      // Refresh user data
      const profileRes = await userApi.getProfile();
      setUser(profileRes.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save social link');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSocialLink = async (linkId: string) => {
    if (!linkId) {
      toast.error('Cannot delete this link');
      return;
    }
    
    if (!confirm('Are you sure you want to delete this social account?')) {
      return;
    }

    setDeletingLinkId(linkId);
    try {
      await userApi.deleteSocialLink(linkId);
      toast.success('Social link deleted successfully');
      // Refresh user data
      const profileRes = await userApi.getProfile();
      setUser(profileRes.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete social link');
    } finally {
      setDeletingLinkId(null);
    }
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
        return <User className="w-5 h-5" />;
    }
  };

  const sidebarLinks = [
    { href: '/dashboard', icon: Home, label: 'Dashboard' },
    { href: '/dashboard/posts', icon: FileText, label: 'My Posts' },
    { href: '/dashboard/campaigns', icon: Briefcase, label: 'Campaigns' },
    { href: '/dashboard/earnings', icon: Wallet, label: 'Earnings' },
    { href: '/dashboard/settings', icon: Settings, label: 'Settings', active: true },
  ];

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'social', label: 'Social Links', icon: Instagram },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'payment', label: 'Payment', icon: CreditCard },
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
            <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">
                Welcome, {user?.name}
              </span>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-8">
          <div className="max-w-4xl mx-auto">
            {/* Tabs */}
            <div className="bg-white rounded-xl border border-gray-100 mb-6">
              <div className="flex overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Profile Information</h2>
                
                <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-6">
                  {/* Avatar */}
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                        {user?.avatar ? (
                          <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-12 h-12 text-gray-400" />
                        )}
                      </div>
                      <button
                        type="button"
                        className="absolute bottom-0 right-0 p-2 bg-primary-600 text-white rounded-full hover:bg-primary-700"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{user?.name}</h3>
                      <p className="text-sm text-gray-600">@{user?.username}</p>
                    </div>
                  </div>

                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      {...registerProfile('name', { required: 'Name is required' })}
                      className="input"
                    />
                    {profileErrors.name && (
                      <p className="text-red-500 text-sm mt-1">{profileErrors.name.message}</p>
                    )}
                  </div>

                  {/* Bio */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bio
                    </label>
                    <textarea
                      {...registerProfile('bio')}
                      rows={4}
                      className="input"
                      placeholder="Tell us about yourself..."
                    />
                  </div>

                  {/* Avatar URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Avatar URL
                    </label>
                    <input
                      type="url"
                      {...registerProfile('avatar')}
                      className="input"
                      placeholder="https://example.com/avatar.jpg"
                    />
                  </div>

                  {/* Email (read-only) */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="input bg-gray-50 cursor-not-allowed"
                    />
                    <p className="text-sm text-gray-500 mt-1">Email cannot be changed</p>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn btn-primary"
                  >
                    {isLoading ? (
                      <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* Social Links Tab */}
            {activeTab === 'social' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Social Media Links</h2>
                  <button
                    onClick={() => setShowAddSocial(true)}
                    className="btn btn-primary"
                  >
                    <Plus className="w-4 h-4" />
                    Add Account
                  </button>
                </div>

                {/* Add/Edit Social Modal */}
                {showAddSocial && (
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-4">
                      {editingSocialLink ? 'Edit Social Account' : 'Add Social Account'}
                    </h3>
                    <form onSubmit={handleSocialSubmit(onSocialSubmit)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Platform
                          </label>
                          <select
                            {...registerSocial('platform', { required: 'Platform is required' })}
                            className="input"
                          >
                            <option value="">Select Platform</option>
                            <option value="INSTAGRAM">Instagram</option>
                            <option value="FACEBOOK">Facebook</option>
                            <option value="TWITTER">Twitter</option>
                            <option value="TIKTOK">TikTok</option>
                            <option value="YOUTUBE">YouTube</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Username
                          </label>
                          <input
                            type="text"
                            {...registerSocial('username', { required: 'Username is required' })}
                            className="input"
                            placeholder="@yourusername"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Profile URL
                        </label>
                        <input
                          type="url"
                          {...registerSocial('url', { required: 'URL is required' })}
                          className="input"
                          placeholder="https://instagram.com/yourusername"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Followers
                        </label>
                        <input
                          type="number"
                          {...registerSocial('followers', { required: 'Followers count is required', min: 0 })}
                          className="input"
                          placeholder="10000"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" disabled={isLoading} className="btn btn-primary">
                          {isLoading ? 'Saving...' : (editingSocialLink ? 'Update Account' : 'Add Account')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddSocial(false);
                            setEditingSocialLink(null);
                            resetSocial();
                          }}
                          className="btn btn-ghost"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Existing Social Links */}
                <div className="space-y-4">
                  {user?.socialLinks && user.socialLinks.length > 0 ? (
                    user.socialLinks.map((link: any, index: number) => (
                      <div
                        key={link.id || index}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          {getPlatformIcon(link.platform)}
                          <div>
                            <p className="font-medium text-gray-900">@{link.username}</p>
                            <p className="text-sm text-gray-600">
                              {link.followers?.toLocaleString()} followers
                            </p>
                            {link.url && (
                              <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 hover:underline">
                                {link.url}
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {link.isVerified && (
                            <span className="flex items-center gap-1 text-green-600 text-sm mr-2">
                              <Check className="w-4 h-4" /> Verified
                            </span>
                          )}
                          <button
                            onClick={() => {
                              setEditingSocialLink(link);
                              resetSocial({
                                platform: link.platform,
                                username: link.username,
                                url: link.url || '',
                                followers: link.followers || 0,
                              });
                              setShowAddSocial(true);
                            }}
                            className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteSocialLink(link.id)}
                            disabled={deletingLinkId === link.id}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            {deletingLinkId === link.id ? (
                              <span className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin inline-block"></span>
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Instagram className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No social accounts linked yet</p>
                      <p className="text-sm">Add your social media accounts to start earning</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Notification Preferences</h2>
                
                <div className="space-y-4">
                  {[
                    { label: 'New campaign opportunities', description: 'Get notified when new campaigns match your profile' },
                    { label: 'Post status updates', description: 'Notifications when your posts are reviewed' },
                    { label: 'Payment notifications', description: 'Get notified when you receive payments' },
                    { label: 'Weekly summary', description: 'Weekly summary of your earnings and activity' },
                    { label: 'Marketing emails', description: 'Tips and updates from Tag&Earn' },
                  ].map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{item.label}</p>
                        <p className="text-sm text-gray-600">{item.description}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked={index < 3} className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Security Settings</h2>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="font-medium text-gray-900 mb-4">Change Password</h3>
                    <div className="space-y-4 max-w-md">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Current Password
                        </label>
                        <input type="password" className="input" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          New Password
                        </label>
                        <input type="password" className="input" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Confirm New Password
                        </label>
                        <input type="password" className="input" />
                      </div>
                      <button className="btn btn-primary">
                        <Lock className="w-4 h-4" />
                        Update Password
                      </button>
                    </div>
                  </div>

                  <hr />

                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Two-Factor Authentication</h3>
                    <p className="text-sm text-gray-600 mb-4">Add an extra layer of security to your account</p>
                    <button className="btn btn-outline">Enable 2FA</button>
                  </div>

                  <hr />

                  <div>
                    <h3 className="font-medium text-red-600 mb-2">Danger Zone</h3>
                    <p className="text-sm text-gray-600 mb-4">Once you delete your account, there is no going back.</p>
                    <button className="btn bg-red-600 text-white hover:bg-red-700">
                      Delete Account
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Tab */}
            {activeTab === 'payment' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Payment Methods</h2>
                
                <div className="space-y-4">
                  <p className="text-gray-600">Add your preferred payment methods to receive earnings.</p>
                  
                  <div className="grid gap-4">
                    {[
                      { name: 'bKash', icon: '📱', color: 'bg-pink-50' },
                      { name: 'Nagad', icon: '💳', color: 'bg-orange-50' },
                      { name: 'Bank Transfer', icon: '🏦', color: 'bg-blue-50' },
                      { name: 'PayPal', icon: '💰', color: 'bg-indigo-50' },
                    ].map((method) => (
                      <div
                        key={method.name}
                        className={`flex items-center justify-between p-4 ${method.color} rounded-lg border border-gray-200`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{method.icon}</span>
                          <span className="font-medium text-gray-900">{method.name}</span>
                        </div>
                        <button className="text-primary-600 hover:text-primary-700 font-medium text-sm">
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}


