'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore as useAuth } from '@/lib/store';
import { Card, Button, Badge, Input, Spinner, EmptyState, Modal, StatCard, Progress } from '@/components/ui';

interface WalletBalance {
  totalEarnings: number;
  availableBalance: number;
  pendingBalance: number;
}

interface Transaction {
  id: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  type: 'CREDIT' | 'DEBIT';
  reference: string;
  referenceType: string;
  description: string;
  createdAt: string;
}

interface Withdrawal {
  id: string;
  amount: number;
  fee: number;
  netAmount: number;
  paymentMethod: string;
  accountDetails: string;
  status: string;
  requestedAt: string;
  processedAt?: string;
}

const paymentMethods = [
  { id: 'BKASH', name: 'bKash', icon: '📱', description: 'Instant transfer' },
  { id: 'NAGAD', name: 'Nagad', icon: '💳', description: 'Instant transfer' },
  { id: 'BANK_TRANSFER', name: 'Bank Transfer', icon: '🏦', description: '1-3 business days' },
  { id: 'PAYPAL', name: 'PayPal', icon: '💰', description: '1-2 business days' },
];

export default function WalletPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({
    amount: '',
    paymentMethod: 'BKASH',
    accountDetails: '',
    accountName: '',
  });

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    fetchWalletData();
  }, [token]);

  const fetchWalletData = async () => {
    try {
      const [balanceRes, transactionsRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/balance`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/transactions`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const balanceData = await balanceRes.json();
      const transactionsData = await transactionsRes.json();

      if (balanceData.success) setBalance(balanceData.data);
      if (transactionsData.success) setTransactions(transactionsData.data.transactions);
    } catch (error) {
      console.error('Failed to fetch wallet data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawForm.amount);
    if (isNaN(amount) || amount < 100) {
      alert('Minimum withdrawal amount is ৳100');
      return;
    }
    if (!withdrawForm.accountDetails) {
      alert('Please enter your account details');
      return;
    }

    setWithdrawing(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/withdraw`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          paymentMethod: withdrawForm.paymentMethod,
          accountDetails: withdrawForm.accountDetails,
          accountName: withdrawForm.accountName,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowWithdrawModal(false);
        setWithdrawForm({ amount: '', paymentMethod: 'BKASH', accountDetails: '', accountName: '' });
        fetchWalletData();
        alert('Withdrawal request submitted successfully!');
      } else {
        alert(data.error || 'Failed to submit withdrawal');
      }
    } catch (error) {
      alert('Failed to submit withdrawal');
    } finally {
      setWithdrawing(false);
    }
  };

  const calculateFee = (amount: number) => {
    if (isNaN(amount) || amount <= 0) return 0;
    return Math.max(amount * 0.02, 10); // 2% fee, minimum 10 BDT
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const amount = parseFloat(withdrawForm.amount) || 0;
  const fee = calculateFee(amount);
  const netAmount = Math.max(0, amount - fee);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50/30">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Wallet
              </h1>
              <p className="text-gray-500">Manage your earnings and withdrawals</p>
            </div>
            <Button variant="secondary" onClick={() => router.push('/dashboard')}>
              ← Dashboard
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Balance Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <StatCard
            title="Total Earnings"
            value={`৳${balance?.totalEarnings?.toLocaleString() || '0'}`}
            icon={
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
          
          <StatCard
            title="Available Balance"
            value={`৳${balance?.availableBalance?.toLocaleString() || '0'}`}
            variant="gradient"
            icon={
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            }
          />

          <StatCard
            title="Pending Balance"
            value={`৳${balance?.pendingBalance?.toLocaleString() || '0'}`}
            icon={
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
        </div>

        {/* Withdraw Button */}
        <Card variant="glass" className="mb-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6">
            <div>
              <h3 className="font-semibold text-gray-900">Ready to withdraw?</h3>
              <p className="text-sm text-gray-500">
                Minimum withdrawal: ৳100 | Fee: 2% (min ৳10)
              </p>
            </div>
            <Button
              variant="primary"
              onClick={() => setShowWithdrawModal(true)}
              disabled={!balance?.availableBalance || balance.availableBalance < 100}
            >
              Withdraw Funds
            </Button>
          </div>
        </Card>

        {/* Transaction History */}
        <Card variant="default" padding="none">
          <div className="p-6 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Transaction History</h2>
          </div>

          {transactions.length === 0 ? (
            <EmptyState
              icon={
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              }
              title="No transactions yet"
              description="Your transaction history will appear here once you start earning"
            />
          ) : (
            <div className="divide-y">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      tx.type === 'CREDIT' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
                    }`}>
                      {tx.type === 'CREDIT' ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                        </svg>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{tx.description}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(tx.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className={`font-semibold ${tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {tx.type === 'CREDIT' ? '+' : '-'}৳{Math.abs(tx.amount).toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">
                        Balance: ৳{tx.balanceAfter.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Withdraw Modal */}
      <Modal
        isOpen={showWithdrawModal}
        onClose={() => setShowWithdrawModal(false)}
        title="Withdraw Funds"
        size="lg"
      >
        <div className="space-y-6">
          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Payment Method
            </label>
            <div className="grid grid-cols-2 gap-3">
              {paymentMethods.map((method) => (
                <button
                  key={method.id}
                  onClick={() => setWithdrawForm({ ...withdrawForm, paymentMethod: method.id })}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    withdrawForm.paymentMethod === method.id
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <span className="text-2xl">{method.icon}</span>
                  <p className="font-medium text-gray-900 mt-1">{method.name}</p>
                  <p className="text-xs text-gray-500">{method.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount (BDT)
            </label>
            <Input
              type="number"
              placeholder="Enter amount"
              value={withdrawForm.amount}
              onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
              leftIcon={<span className="text-gray-400">৳</span>}
            />
            <div className="flex justify-between text-sm mt-2">
              <span className="text-gray-500">Available: ৳{balance?.availableBalance?.toLocaleString()}</span>
              <button
                className="text-purple-600 hover:underline"
                onClick={() => setWithdrawForm({
                  ...withdrawForm,
                  amount: (balance?.availableBalance || 0).toString()
                })}
              >
                Withdraw All
              </button>
            </div>
          </div>

          {/* Account Details */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {withdrawForm.paymentMethod === 'BANK_TRANSFER' ? 'Account Number' : 'Phone Number'}
            </label>
            <Input
              placeholder={withdrawForm.paymentMethod === 'BANK_TRANSFER' ? 'Enter account number' : 'Enter phone number'}
              value={withdrawForm.accountDetails}
              onChange={(e) => setWithdrawForm({ ...withdrawForm, accountDetails: e.target.value })}
            />
          </div>

          {/* Account Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Account Holder Name (Optional)
            </label>
            <Input
              placeholder="Enter name"
              value={withdrawForm.accountName}
              onChange={(e) => setWithdrawForm({ ...withdrawForm, accountName: e.target.value })}
            />
          </div>

          {/* Summary */}
          {amount > 0 && (
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Withdrawal Amount</span>
                <span className="font-medium">৳{amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Processing Fee (2%)</span>
                <span className="text-red-500">-৳{fee.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-2 border-t">
                <span className="font-medium text-gray-900">You&apos;ll Receive</span>
                <span className="font-bold text-purple-600">৳{netAmount.toLocaleString()}</span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => setShowWithdrawModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-1"
              loading={withdrawing}
              onClick={handleWithdraw}
              disabled={amount < 100 || !withdrawForm.accountDetails}
            >
              Request Withdrawal
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


