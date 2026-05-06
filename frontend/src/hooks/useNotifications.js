import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';

export function useNotifications(userId) {
  const [notifications, setNotifications] = useState([]);
  const [unread,        setUnread]        = useState(0);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    setNotifications(data ?? []);
    setUnread((data ?? []).filter(n => !n.is_read).length);
  }, [userId]);

  useEffect(() => {
    load();
    // Real-time subscription
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'notifications',
        filter: `user_id=eq.${userId}`,
      }, payload => {
        setNotifications(prev => [payload.new, ...prev]);
        setUnread(u => u + 1);
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [userId, load]);

  async function markRead(id) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnread(u => Math.max(0, u - 1));
  }

  async function markAllRead() {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnread(0);
  }

  return { notifications, unread, markRead, markAllRead, reload: load };
}