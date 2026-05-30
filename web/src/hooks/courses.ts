/**
 * React Query hooks for courses.
 *
 * useQuery   = read data (cached, with loading/error state for free).
 * useMutation = change data; on success we "invalidate" the relevant cached
 *               queries so the UI refetches and stays in sync.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Course, CourseSummary, Lesson, Question } from '../types';

export function useCourses(mine = false) {
  return useQuery({
    queryKey: ['courses', { mine }],
    queryFn: async () =>
      (await api.get<CourseSummary[]>(`/courses${mine ? '?mine=true' : ''}`)).data,
  });
}

export function useCourse(id?: string) {
  return useQuery({
    queryKey: ['course', id],
    queryFn: async () => (await api.get<Course>(`/courses/${id}`)).data,
    enabled: Boolean(id),
  });
}

interface CreateCourseInput {
  title: string;
  description: string;
  category?: string;
  level?: string;
}

export function useCreateCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCourseInput) =>
      (await api.post<Course>('/courses', input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['courses'] }),
  });
}

export function useUpdateCourse(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<CreateCourseInput> & { passingScore?: number }) =>
      (await api.patch<Course>(`/courses/${id}`, input)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course', id] });
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
  });
}

export function useAddLesson(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Pick<Lesson, 'title' | 'content'>) =>
      (await api.post<Course>(`/courses/${id}/lessons`, input)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['course', id] }),
  });
}

export function useDeleteLesson(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (lessonId: string) =>
      (await api.delete<Course>(`/courses/${id}/lessons/${lessonId}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['course', id] }),
  });
}

export function useSetQuiz(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (questions: Question[]) =>
      (await api.put<Course>(`/courses/${id}/quiz`, { questions })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['course', id] }),
  });
}

export function usePublishCourse(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.post<Course>(`/courses/${id}/publish`, {})).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['course', id] });
      qc.invalidateQueries({ queryKey: ['courses'] });
    },
  });
}

export function useDeleteCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/courses/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['courses'] }),
  });
}
