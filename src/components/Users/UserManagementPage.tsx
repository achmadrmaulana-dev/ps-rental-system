import { useEffect, useState, useCallback } from 'react';
import { UserCog, Shield, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../contexts/AppContext';
import { formatDateTime } from '../../lib/utils';
import Badge from '../ui/Badge';
import type { Profile, ActivityLog } from '../../types';

export default function UserManagementPage() {
  const { tr } = useApp();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [logs, setLogs] = useState<(ActivityLog & { profiles?: Profile })[]>([]);
  const [tab, setTab] = useState<'users' | 'logs'>('users');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const [profilesRes, logsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at'),
      supabase.from('activity_logs').select('*, profiles(full_name, role)').order('created_at', { ascending: false }).limit(50),
    ]);
    setProfiles(profilesRes.data || []);
    setLogs((logsRes.data || []) as (ActivityLog & { profiles?: Profile })[]);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function toggleActive(profile: Profile) {
    await supabase.from('profiles').update({ is_active: !profile.is_active }).eq('id', profile.id);
    fetchData();
  }

  const roleColor = (r: string) => r === 'admin' ? 'red' : r === 'owner' ? 'orange' : r === 'kasir' ? 'blue' : 'gray';

  return (
    <div className="space-y-6">
      <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1 w-fit">
        <button onClick={() => setTab('users')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'users' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
          <UserCog size={14} className="inline mr-1" />{tr('users.title')}
        </button>
        <button onClick={() => setTab('logs')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === 'logs' ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm' : 'text-gray-500 dark:text-gray-400'}`}>
          <Clock size={14} className="inline mr-1" />{tr('users.activityLog')}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full" /></div>
      ) : (
        <>
          {tab === 'users' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {profiles.map(p => (
                <div key={p.id} className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <span className="text-blue-600 font-bold text-sm">{p.full_name.charAt(0).toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{p.full_name}</p>
                        <Badge variant={roleColor(p.role) as 'red' | 'orange' | 'blue' | 'gray'}>{p.role}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge variant={p.is_active ? 'green' : 'gray'}>{p.is_active ? tr('users.active') : tr('users.inactive')}</Badge>
                    <button onClick={() => toggleActive(p)} className={`text-xs px-3 py-1.5 rounded-xl transition-colors ${p.is_active ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}>
                      {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'logs' && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
              {logs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Clock size={32} className="mx-auto mb-2 opacity-40" />
                  <p>Belum ada log aktivitas</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700/50">
                    <tr>
                      {['Waktu', 'Pengguna', 'Aksi', 'Modul', 'Keterangan'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {logs.map(l => (
                      <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(l.created_at)}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{l.profiles?.full_name || 'System'}</td>
                        <td className="px-4 py-3"><Badge variant="blue">{l.action}</Badge></td>
                        <td className="px-4 py-3 text-gray-500">{l.module}</td>
                        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-xs truncate">{l.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
