import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { User } from '../types';

// Admin-only: list all users. The API enforces the admin role; if a non-admin
// somehow calls it they get a 403.
export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get<User[]>('/users')).data,
  });
}
