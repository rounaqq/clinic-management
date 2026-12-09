import { CheckCircle2, Loader2, PhoneCall, ShieldAlert, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { adminApi, type AdminContactChange } from '../../services/adminApi';
import { formatDateTimeDdMmYyyy } from '../../utils/date';

export function AdminContactChangesPage() {
  const [requests, setRequests] = useState<AdminContactChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getContactChanges();
      setRequests(res.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load contact change requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, action: 'approve' | 'reject') {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      if (action === 'approve') {
        await adminApi.approveContactChange(id);
        setNotice('Contact change approved and applied to the patient record.');
      } else {
        await adminApi.rejectContactChange(id);
        setNotice('Contact change request rejected.');
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process the request.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#07162c]">Contact Change Requests</h1>
        <p className="text-sm text-slate-500">
          Review OTP-verified requests to change a registered patient&apos;s email or mobile number.
          Approving applies the verified details to the patient record.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading pending requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ShieldAlert className="h-6 w-6 text-slate-400" />
          <p className="text-sm font-semibold text-slate-600">No pending contact change requests</p>
          <p className="text-xs text-slate-500">
            Requests raised at the front desk appear here once the new contact completes OTP verification.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {requests.map((req) => (
            <div key={req.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-base font-bold text-[#07162c]">{req.patientName}</p>
                  <p className="text-xs text-slate-500">Requested {formatDateTimeDdMmYyyy(req.createdAt)}</p>
                </div>
                <Badge tone={req.otpVerified ? 'emerald' : 'amber'}>
                  {req.otpVerified ? 'OTP verified' : 'OTP pending'}
                </Badge>
              </div>

              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Current contact
                  </p>
                  <p className="text-slate-700">{req.currentEmail || '—'}</p>
                  <p className="text-slate-700">{req.currentPhone || '—'}</p>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-blue-500">
                    Requested change
                  </p>
                  <p className="font-semibold text-[#1d4ed8]">{req.newEmail || req.currentEmail}</p>
                  <p className="font-semibold text-[#1d4ed8]">{req.newPhone || req.currentPhone}</p>
                </div>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                <PhoneCall className="h-3.5 w-3.5 text-slate-400" />
                Raised by {req.requestedBy || 'front desk'}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={busyId === req.id || !req.otpVerified}
                  onClick={() => void decide(req.id, 'approve')}
                >
                  {busyId === req.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Approve
                </Button>
                <button
                  type="button"
                  disabled={busyId === req.id}
                  onClick={() => void decide(req.id, 'reject')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
