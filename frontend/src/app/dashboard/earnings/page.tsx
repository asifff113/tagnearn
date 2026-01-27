'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { earningApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

interface WithdrawForm {
  amount: number;
  paymentMethod: string;
  accountDetails: string;
}

export default function EarningsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WithdrawForm>();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [isAuthenticated, router]);

  const fetchData = async () => {
    try {
      const [earningsRes, withdrawalsRes] = await Promise.all([
        earningApi.getEarnings({ limit: 20 }),
        earningApi.getWithdrawals(),
      ]);
      setEarnings(earningsRes.data.data.earnings);
      setSummary(earningsRes.data.data.summary);
      setWithdrawals(withdrawalsRes.data.data);
    } catch (error) {
      toast.error('Failed to load earnings');
    } finally {
      setIsLoading(false);
    }
  };

  const onWithdraw = async (data: WithdrawForm) => {
    setIsWithdrawing(true);
    try {
      await earningApi.withdraw(data);
      toast.success('Withdrawal request submitted!');
      setShowWithdrawModal(false);
      reset();
      fetchData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to process withdrawal');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge badge-warning flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</span>;
      case 'PROCESSED':
      case 'COMPLETED':
        return <span className="badge badge-success flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Completed</span>;
      case 'FAILED':
        return <span className="badge badge-error flex items-center gap-1"><XCircle className="w-3 h-3" /> Failed</span>;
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Earnings & Withdrawals</h1>
            <p className="text-gray-600">Track your income and manage withdrawals</p>
          </div>
          <button
            onClick={() => setShowWithdrawModal(true)}
            className="btn btn-primary"
            disabled={(summary?.pendingEarnings || 0) < 10}
          >
            <Wallet className="w-4 h-4" />
            Withdraw Funds
          </button>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <div className="card">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Earnings</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${summary?.totalEarnings?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Available Balance</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${summary?.pendingEarnings?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Withdrawn</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${summary?.processedEarnings?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Earnings History */}
          <div className="card">
            <h2 className="text-lg font-bold text-gray-900 mb-6">Earnings History</h2>
            <div className="space-y-4">
              {earnings.length > 0 ? (
                earnings.map((earning) => (
                  <div key={earning.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        earning.amount >= 0 ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {earning.amount >= 0 ? (
                          <ArrowUpRight className="w-5 h-5 text-green-600" />
                        ) : (
                          <ArrowDownRight className="w-5 h-5 text-red-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{earning.description}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(earning.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${earning.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {earning.amount >= 0 ? '+' : ''}${Math.abs(earning.amount).toFixed(2)}
                      </p>
                      {getStatusBadge(earning.status)}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No earnings yet</p>
              )}
            </div>
          </div>

          {/* Withdrawals */}
          <div className="card">
            <h2 className="text-lg font-bold text-gray-900 mb-6">Withdrawal History</h2>
            <div className="space-y-4">
              {withdrawals.length > 0 ? (
                withdrawals.map((withdrawal) => (
                  <div key={withdrawal.id} className="p-4 border border-gray-100 rounded-xl">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-gray-900">${withdrawal.amount.toFixed(2)}</p>
                      {getStatusBadge(withdrawal.status)}
                    </div>
                    <div className="text-sm text-gray-500">
                      <p>Method: {withdrawal.paymentMethod}</p>
                      <p>Requested: {new Date(withdrawal.requestedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No withdrawals yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Withdraw Modal */}
        {showWithdrawModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="card max-w-md w-full">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Withdraw Funds</h2>
              <p className="text-gray-600 mb-6">
                Available balance: <span className="font-bold">${summary?.pendingEarnings?.toFixed(2) || '0.00'}</span>
              </p>

              <form onSubmit={handleSubmit(onWithdraw)} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="10"
                    max={summary?.pendingEarnings || 0}
                    {...register('amount', {
                      required: 'Amount is required',
                      min: { value: 10, message: 'Minimum withdrawal is $10' },
                      max: { value: summary?.pendingEarnings || 0, message: 'Insufficient balance' },
                    })}
                    className="input"
                    placeholder="Enter amount"
                  />
                  {errors.amount && (
                    <p className="text-red-500 text-sm mt-1">{errors.amount.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                  <select
                    {...register('paymentMethod', { required: 'Please select a payment method' })}
                    className="input"
                  >
                    <option value="">Select method</option>
                    <option value="BKASH">bKash</option>
                    <option value="NAGAD">Nagad</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="PAYPAL">PayPal</option>
                  </select>
                  {errors.paymentMethod && (
                    <p className="text-red-500 text-sm mt-1">{errors.paymentMethod.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Account Details</label>
                  <input
                    type="text"
                    {...register('accountDetails', {
                      required: 'Account details are required',
                      minLength: { value: 5, message: 'Please provide valid account details' },
                    })}
                    className="input"
                    placeholder="Phone number or account number"
                  />
                  {errors.accountDetails && (
                    <p className="text-red-500 text-sm mt-1">{errors.accountDetails.message}</p>
                  )}
                </div>

                <div className="flex gap-4 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowWithdrawModal(false);
                      reset();
                    }}
                    className="btn btn-ghost flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isWithdrawing}
                    className="btn btn-primary flex-1"
                  >
                    {isWithdrawing ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Withdraw'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


