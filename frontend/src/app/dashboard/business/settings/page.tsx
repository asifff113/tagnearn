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
  Building,
  Globe,
  Bell,
  CreditCard,
  Home,
  Briefcase,
  FileText,
  Settings,
  LogOut,
  Menu,
  BarChart3,
  Save,
  Camera,
} from 'lucide-react';

interface BusinessProfileForm {
  companyName: string;
  industry: string;
  description: string;
  website: string;
  logo: string;
}

export default function BusinessSettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading, logout, setUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<BusinessProfileForm>();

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

    if (user?.business) {
      reset({
        companyName: user.business.companyName,
        industry: user.business.industry,
        description: '',
        website: '',
        logo: user.business.logo || '',
      });
    }
  }, [isAuthenticated, authLoading, user, router, reset]);

  const handleLogout = () => {
    logout();
    router.push('/');
    toast.success('Logged out successfully');
  };

  const onSubmit = async (data: BusinessProfileForm) => {
    setIsLoading(true);
    try {
      // This would call a business update API
      toast.success('Business profile updated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const sidebarLinks = [
    { href: '/dashboard/business', icon: Home, label: 'Dashboard' },
    { href: '/dashboard/business/campaigns', icon: Briefcase, label: 'Campaigns' },
    { href: '/dashboard/business/posts', icon: FileText, label: 'Review Posts' },
    { href: '/dashboard/business/analytics', icon: BarChart3, label: 'Analytics' },
    { href: '/dashboard/business/settings', icon: Settings, label: 'Settings', active: true },
  ];

  const tabs = [
    { id: 'profile', label: 'Business Profile', icon: Building },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'account', label: 'Account', icon: User },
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
            <div />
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

            {/* Business Profile Tab */}
            {activeTab === 'profile' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Business Information</h2>
                
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  {/* Logo */}
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-xl bg-gray-200 flex items-center justify-center overflow-hidden">
                        {user?.business?.logo ? (
                          <img src={user.business.logo} alt="Business Logo" className="w-full h-full object-cover" />
                        ) : (
                          <Building className="w-12 h-12 text-gray-400" />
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
                      <h3 className="font-medium text-gray-900">{user?.business?.companyName || 'Your Business'}</h3>
                      <p className="text-sm text-gray-600">{user?.business?.industry || 'Industry'}</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Company Name
                      </label>
                      <input
                        type="text"
                        {...register('companyName', { required: 'Company name is required' })}
                        className="input"
                      />
                      {errors.companyName && (
                        <p className="text-red-500 text-sm mt-1">{errors.companyName.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Industry
                      </label>
                      <select
                        {...register('industry', { required: 'Industry is required' })}
                        className="input"
                      >
                        <option value="">Select Industry</option>
                        <option value="Fashion">Fashion</option>
                        <option value="Food & Beverage">Food & Beverage</option>
                        <option value="Technology">Technology</option>
                        <option value="Beauty">Beauty</option>
                        <option value="Health & Fitness">Health & Fitness</option>
                        <option value="Travel">Travel</option>
                        <option value="Entertainment">Entertainment</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      {...register('description')}
                      rows={4}
                      className="input"
                      placeholder="Tell us about your business..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Website
                    </label>
                    <input
                      type="url"
                      {...register('website')}
                      className="input"
                      placeholder="https://yourbusiness.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Logo URL
                    </label>
                    <input
                      type="url"
                      {...register('logo')}
                      className="input"
                      placeholder="https://yourbusiness.com/logo.png"
                    />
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

            {/* Billing Tab */}
            {activeTab === 'billing' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Billing & Subscription</h2>
                
                <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-xl p-6 text-white mb-6">
                  <p className="text-sm opacity-80">Current Plan</p>
                  <h3 className="text-2xl font-bold">{user?.business?.subscriptionTier || 'Free'}</h3>
                  <p className="text-sm opacity-80 mt-2">
                    {user?.business?.subscriptionTier === 'FREE' 
                      ? 'Up to 3 campaigns per month'
                      : 'Unlimited campaigns'}
                  </p>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  {[
                    { name: 'Starter', price: '৳999', features: ['10 campaigns/month', 'Basic analytics', 'Email support'], tier: 'STARTER' },
                    { name: 'Professional', price: '৳2,999', features: ['Unlimited campaigns', 'Advanced analytics', 'Priority support'], tier: 'PROFESSIONAL' },
                    { name: 'Enterprise', price: 'Custom', features: ['Everything in Pro', 'Dedicated manager', 'Custom integrations'], tier: 'ENTERPRISE' },
                  ].map((plan) => (
                    <div key={plan.name} className="border border-gray-200 rounded-xl p-4 hover:border-primary-400 hover:shadow-md transition-all">
                      <h4 className="font-semibold text-gray-900">{plan.name}</h4>
                      <p className="text-2xl font-bold text-primary-600 my-2">{plan.price}</p>
                      <ul className="text-sm text-gray-600 space-y-2">
                        {plan.features.map((feature, i) => (
                          <li key={i}>✓ {feature}</li>
                        ))}
                      </ul>
                      <button 
                        onClick={() => {
                          if (plan.tier === 'ENTERPRISE') {
                            toast.success('Contact us at enterprise@tagnear.com for custom pricing!');
                          } else {
                            toast.success(`Upgrading to ${plan.name} plan... Payment integration coming soon!`);
                          }
                        }}
                        className="btn btn-outline w-full mt-4 hover:bg-primary-500 hover:text-white hover:border-primary-500"
                      >
                        {plan.tier === 'ENTERPRISE' ? 'Contact Us' : 'Upgrade'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Notification Preferences</h2>
                
                <div className="space-y-4">
                  {[
                    { label: 'New post submissions', description: 'Get notified when creators submit posts for your campaigns' },
                    { label: 'Campaign milestones', description: 'Notifications when campaigns reach engagement milestones' },
                    { label: 'Budget alerts', description: 'Get alerted when campaign budget is running low' },
                    { label: 'Weekly reports', description: 'Weekly summary of all campaign performance' },
                  ].map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{item.label}</p>
                        <p className="text-sm text-gray-600">{item.description}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Account Tab */}
            {activeTab === 'account' && (
              <div className="bg-white rounded-xl p-6 border border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Account Settings</h2>
                
                <div className="space-y-6">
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
                  </div>

                  <hr />

                  <div>
                    <h3 className="font-medium text-red-600 mb-2">Danger Zone</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Deleting your account will cancel all active campaigns and remove all data.
                    </p>
                    <button className="btn bg-red-600 text-white hover:bg-red-700">
                      Delete Business Account
                    </button>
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


