'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { Building2, Globe, Briefcase, FileText, ArrowRight, ArrowLeft } from 'lucide-react';
import { businessApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface BusinessSetupForm {
  companyName: string;
  industry: string;
  description: string;
  website: string;
}

const industries = [
  'E-commerce',
  'Fashion & Beauty',
  'Food & Beverage',
  'Technology',
  'Healthcare',
  'Education',
  'Finance',
  'Entertainment',
  'Travel & Tourism',
  'Real Estate',
  'Automotive',
  'Sports & Fitness',
  'Home & Garden',
  'Other',
];

export default function BusinessSetupPage() {
  const router = useRouter();
  const { setUser, user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BusinessSetupForm>();

  const onSubmit = async (data: BusinessSetupForm) => {
    setIsLoading(true);
    try {
      await businessApi.createProfile(data);
      
      // Update user state
      if (user) {
        setUser({
          ...user,
          role: 'BUSINESS',
        });
      }
      
      toast.success('Business profile created!');
      router.push('/dashboard/business');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create business profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <Link href="/dashboard" className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-8">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="card">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Set Up Your Business Profile</h1>
            <p className="text-gray-600 mt-2">
              Tell us about your business to start creating campaigns
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company Name *
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  {...register('companyName', {
                    required: 'Company name is required',
                    minLength: { value: 2, message: 'Company name must be at least 2 characters' },
                  })}
                  className="input pl-10"
                  placeholder="Your Company Name"
                />
              </div>
              {errors.companyName && (
                <p className="text-red-500 text-sm mt-1">{errors.companyName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Industry *
              </label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <select
                  {...register('industry', {
                    required: 'Please select an industry',
                  })}
                  className="input pl-10 appearance-none"
                >
                  <option value="">Select your industry</option>
                  {industries.map((industry) => (
                    <option key={industry} value={industry}>
                      {industry}
                    </option>
                  ))}
                </select>
              </div>
              {errors.industry && (
                <p className="text-red-500 text-sm mt-1">{errors.industry.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Website (optional)
              </label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="url"
                  {...register('website', {
                    pattern: {
                      value: /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
                      message: 'Please enter a valid URL',
                    },
                  })}
                  className="input pl-10"
                  placeholder="https://yourcompany.com"
                />
              </div>
              {errors.website && (
                <p className="text-red-500 text-sm mt-1">{errors.website.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (optional)
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <textarea
                  {...register('description')}
                  className="input pl-10 min-h-[120px]"
                  placeholder="Tell us about your business and what you're looking to achieve with influencer marketing..."
                />
              </div>
            </div>

            <div className="bg-primary-50 rounded-xl p-4">
              <h3 className="font-medium text-primary-900 mb-2">What happens next?</h3>
              <ul className="text-sm text-primary-700 space-y-1">
                <li>• Create your first campaign to start reaching influencers</li>
                <li>• Set your budget and target audience</li>
                <li>• Influencers will apply and create content for you</li>
                <li>• Review and approve posts, pay only for verified content</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full py-3"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Complete Setup
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}


