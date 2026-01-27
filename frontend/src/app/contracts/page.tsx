'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore as useAuth } from '@/lib/store';
import { Card, Button, Badge, Avatar, Spinner, EmptyState, Modal } from '@/components/ui';

interface Contract {
  id: string;
  status: string;
  agreedRate: number;
  deliverables: string[];
  brandSignedAt: string | null;
  creatorSignedAt: string | null;
  createdAt: string;
  campaign: {
    id: string;
    title: string;
    endDate: string;
    platform: string;
    contentType: string;
  };
  brand: {
    id: string;
    name: string;
    company: string;
    profileImage: string | null;
  };
  creator: {
    id: string;
    name: string;
    username: string;
    profileImage: string | null;
  };
}

const statusColors: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
  PENDING_SIGNATURE: 'warning',
  BRAND_SIGNED: 'info',
  CREATOR_SIGNED: 'info',
  ACTIVE: 'success',
  COMPLETED: 'primary',
  CANCELLED: 'danger',
  DISPUTED: 'danger',
};

const statusLabels: Record<string, string> = {
  PENDING_SIGNATURE: 'Pending Signatures',
  BRAND_SIGNED: 'Awaiting Creator Signature',
  CREATOR_SIGNED: 'Awaiting Brand Signature',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Under Dispute',
};

export default function ContractsPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [showSignModal, setShowSignModal] = useState(false);
  const [signing, setSigning] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const isBrand = user?.role === 'BUSINESS';

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    fetchContracts();
  }, [token]);

  const fetchContracts = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/contracts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setContracts(data.data.contracts);
      }
    } catch (error) {
      console.error('Failed to fetch contracts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async (contractId: string) => {
    setSigning(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/contracts/${contractId}/sign`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setShowSignModal(false);
        setSelectedContract(null);
        fetchContracts();
        alert(data.message);
      } else {
        alert(data.error || 'Failed to sign');
      }
    } catch (error) {
      alert('Failed to sign contract');
    } finally {
      setSigning(false);
    }
  };

  const canSign = (contract: Contract) => {
    if (isBrand) {
      return !contract.brandSignedAt && ['PENDING_SIGNATURE', 'CREATOR_SIGNED'].includes(contract.status);
    } else {
      return !contract.creatorSignedAt && ['PENDING_SIGNATURE', 'BRAND_SIGNED'].includes(contract.status);
    }
  };

  const filteredContracts = statusFilter
    ? contracts.filter(c => c.status === statusFilter)
    : contracts;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50/30">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Contracts
              </h1>
              <p className="text-gray-500">Manage your campaign contracts and agreements</p>
            </div>
            <Button variant="secondary" onClick={() => router.push('/dashboard')}>
              ← Dashboard
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter('')}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                statusFilter === '' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            {['PENDING_SIGNATURE', 'ACTIVE', 'COMPLETED', 'CANCELLED'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  statusFilter === status ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {statusLabels[status]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Contracts List */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {filteredContracts.length === 0 ? (
          <EmptyState
            icon={
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            }
            title="No contracts found"
            description={statusFilter ? "Try selecting a different status filter" : "Contracts will appear here once you accept or receive offers"}
            action={
              !isBrand && (
                <Button variant="primary" onClick={() => router.push('/marketplace')}>
                  Browse Campaigns
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredContracts.map((contract) => (
              <Card key={contract.id} variant="glass" className="overflow-hidden">
                <div className="p-6">
                  <div className="flex items-start gap-4">
                    {/* Other Party Avatar */}
                    <Avatar
                      src={isBrand ? contract.creator.profileImage : contract.brand.profileImage}
                      name={isBrand ? contract.creator.name : (contract.brand.company || contract.brand.name)}
                      size="lg"
                    />

                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {contract.campaign.title}
                          </h3>
                          <p className="text-sm text-gray-500">
                            with {isBrand 
                              ? `@${contract.creator.username || contract.creator.name}` 
                              : (contract.brand.company || contract.brand.name)}
                          </p>
                        </div>
                        <Badge variant={statusColors[contract.status]}>
                          {statusLabels[contract.status]}
                        </Badge>
                      </div>

                      {/* Details */}
                      <div className="grid sm:grid-cols-4 gap-4 mt-4">
                        <div>
                          <p className="text-xs text-gray-500">Agreed Rate</p>
                          <p className="font-semibold text-purple-600">৳{contract.agreedRate.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Platform</p>
                          <p className="font-medium text-gray-900">{contract.campaign.platform}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Content Type</p>
                          <p className="font-medium text-gray-900">{contract.campaign.contentType}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Deadline</p>
                          <p className="font-medium text-gray-900">
                            {new Date(contract.campaign.endDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {/* Signatures Status */}
                      <div className="flex items-center gap-6 mt-4 pt-4 border-t">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${contract.brandSignedAt ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                          <span className="text-sm text-gray-600">Brand signed</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${contract.creatorSignedAt ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                          <span className="text-sm text-gray-600">Creator signed</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/contracts/${contract.id}`)}
                      >
                        View Details
                      </Button>
                      {canSign(contract) && (
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => {
                            setSelectedContract(contract);
                            setShowSignModal(true);
                          }}
                        >
                          Sign Contract
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Sign Modal */}
      <Modal
        isOpen={showSignModal}
        onClose={() => {
          setShowSignModal(false);
          setSelectedContract(null);
        }}
        title="Sign Contract"
        size="lg"
      >
        {selectedContract && (
          <div className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-4">
              <h4 className="font-semibold text-gray-900 mb-2">{selectedContract.campaign.title}</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Agreed Rate</p>
                  <p className="font-semibold text-purple-600">৳{selectedContract.agreedRate.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-500">Platform</p>
                  <p className="font-medium">{selectedContract.campaign.platform}</p>
                </div>
              </div>
            </div>

            {selectedContract.deliverables && selectedContract.deliverables.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Deliverables</h4>
                <ul className="space-y-2">
                  {selectedContract.deliverables.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                      <svg className="w-5 h-5 text-purple-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-sm text-amber-800">
                By signing this contract, you agree to complete all deliverables by the deadline.
                {!isBrand && ' Payment will be released upon brand approval of your content.'}
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => {
                  setShowSignModal(false);
                  setSelectedContract(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                loading={signing}
                onClick={() => handleSign(selectedContract.id)}
              >
                Sign Contract
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}


