import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Enrollment, QuizAttempt, QuizResult } from '../types';

export function useMyEnrollments() {
  return useQuery({
    queryKey: ['enrollments', 'me'],
    queryFn: async () => (await api.get<Enrollment[]>('/enrollments/me')).data,
  });
}

export function useEnrollment(courseId?: string) {
  return useQuery({
    queryKey: ['enrollment', courseId],
    queryFn: async () => {
      try {
        return (await api.get<Enrollment>(`/enrollments/${courseId}`)).data;
      } catch (err: any) {
        // 404 just means "not enrolled yet" - treat as null, not an error.
        if (err?.response?.status === 404) return null;
        throw err;
      }
    },
    enabled: Boolean(courseId),
  });
}

export function useEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (courseId: string) =>
      (await api.post<Enrollment>('/enrollments', { courseId })).data,
    onSuccess: (_data, courseId) => {
      qc.invalidateQueries({ queryKey: ['enrollment', courseId] });
      qc.invalidateQueries({ queryKey: ['enrollments', 'me'] });
    },
  });
}

export function useCompleteLesson(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (lessonId: string) =>
      (await api.post<Enrollment>(`/enrollments/${courseId}/lessons/${lessonId}/complete`, {}))
        .data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['enrollment', courseId] });
      qc.invalidateQueries({ queryKey: ['enrollments', 'me'] });
    },
  });
}

export function useSubmitQuiz(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (answers: number[]) =>
      (await api.post<QuizResult>(`/enrollments/${courseId}/quiz`, { answers })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['enrollment', courseId] });
      qc.invalidateQueries({ queryKey: ['enrollments', 'me'] });
      qc.invalidateQueries({ queryKey: ['attempts', courseId] });
    },
  });
}

export function useAttempts(courseId?: string) {
  return useQuery({
    queryKey: ['attempts', courseId],
    queryFn: async () => (await api.get<QuizAttempt[]>(`/enrollments/${courseId}/attempts`)).data,
    enabled: Boolean(courseId),
  });
}
