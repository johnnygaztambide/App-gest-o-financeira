import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Event {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  budget: number;
  start_date: string | null;
  end_date: string | null;
  status: 'planning' | 'active' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface EventItem {
  id: string;
  event_id: string;
  user_id: string;
  name: string;
  estimated: number;
  actual: number;
  transaction_id: string | null;
  paid: boolean;
  created_at: string;
}

export function useEvents() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: ['events', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Event[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const itemsQuery = useQuery({
    queryKey: ['event_items', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_items')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as EventItem[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addEvent = useMutation({
    mutationFn: async (event: Omit<Event, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('events')
        .insert({ ...event, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });

  const updateEvent = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Event> & { id: string }) => {
      const { data, error } = await supabase
        .from('events')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
  });

  const deleteEvent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event_items'] });
    },
  });

  const addEventItem = useMutation({
    mutationFn: async (item: Omit<EventItem, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('event_items')
        .insert(item)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event_items'] }),
  });

  const updateEventItem = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EventItem> & { id: string }) => {
      const { data, error } = await supabase
        .from('event_items')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event_items'] }),
  });

  const deleteEventItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('event_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event_items'] }),
  });

  return {
    events: eventsQuery.data ?? [],
    eventItems: itemsQuery.data ?? [],
    isLoading: eventsQuery.isLoading,
    isError: eventsQuery.isError,
    refetch: eventsQuery.refetch,
    addEvent,
    updateEvent,
    deleteEvent,
    addEventItem,
    updateEventItem,
    deleteEventItem,
  };
}
