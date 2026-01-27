// Shared types for Tag&Earn platform

export interface User {
  id: string;
  email: string;
  name: string;
  username: string;
  avatar?: string;
  bio?: string;
  socialLinks: SocialLink[];
  followerCount: number;
  isVerified: boolean;
  role: UserRole;
  earnings: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  username: string;
  followers: number;
  isVerified: boolean;
}

export type SocialPlatform = 'instagram' | 'facebook' | 'twitter' | 'tiktok' | 'youtube';

export type UserRole = 'user' | 'business' | 'admin';

export interface Business {
  id: string;
  userId: string;
  companyName: string;
  logo?: string;
  description?: string;
  website?: string;
  industry: string;
  subscriptionTier: SubscriptionTier;
  totalSpent: number;
  createdAt: Date;
  updatedAt: Date;
}

export type SubscriptionTier = 'free' | 'starter' | 'professional' | 'enterprise';

export interface Campaign {
  id: string;
  businessId: string;
  title: string;
  description: string;
  requirements: string;
  hashtags: string[];
  targetPlatforms: SocialPlatform[];
  budget: number;
  remainingBudget: number;
  paymentPerPost: number;
  minFollowers: number;
  maxFollowers?: number;
  startDate: Date;
  endDate: Date;
  status: CampaignStatus;
  imageUrl?: string;
  totalPosts: number;
  totalEngagement: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface Post {
  id: string;
  userId: string;
  campaignId: string;
  platform: SocialPlatform;
  postUrl: string;
  screenshotUrl?: string;
  likes: number;
  comments: number;
  shares: number;
  views: number;
  engagementRate: number;
  status: PostStatus;
  earnings: number;
  submittedAt: Date;
  verifiedAt?: Date;
  paidAt?: Date;
}

export type PostStatus = 'pending' | 'approved' | 'rejected' | 'paid';

export interface Earning {
  id: string;
  userId: string;
  postId?: string;
  amount: number;
  type: EarningType;
  status: EarningStatus;
  description: string;
  createdAt: Date;
  processedAt?: Date;
}

export type EarningType = 'post_payment' | 'bonus' | 'referral' | 'withdrawal';
export type EarningStatus = 'pending' | 'processed' | 'failed';

export interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  accountDetails: string;
  status: WithdrawalStatus;
  requestedAt: Date;
  processedAt?: Date;
}

export type PaymentMethod = 'bkash' | 'nagad' | 'bank_transfer' | 'paypal';
export type WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: Date;
}

export type NotificationType = 'campaign' | 'payment' | 'post' | 'system';

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  username: string;
  role: 'user' | 'business';
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

// Dashboard stats
export interface UserDashboardStats {
  totalEarnings: number;
  pendingEarnings: number;
  totalPosts: number;
  activeCampaigns: number;
  averageEngagement: number;
  thisMonthEarnings: number;
}

export interface BusinessDashboardStats {
  totalSpent: number;
  activeCampaigns: number;
  totalReach: number;
  totalEngagement: number;
  averageCPC: number;
  postsReceived: number;
}
