import { api } from './request'
import type { PortalTodo, TodoEditableFields } from '../types'

export const todosApi = {
  list: (completed?: boolean) => api.get<PortalTodo[]>('/todos', { params: { completed } }),
  create: (data: TodoEditableFields) => api.post<PortalTodo>('/todos', data),
  update: (id: number | string, data: TodoEditableFields) => api.put<PortalTodo>(`/todos/${id}`, data),
  remove: (id: number | string) => api.delete<void>(`/todos/${id}`),
  complete: (id: number | string, completed: boolean) => api.post<void>(`/todos/${id}/complete`, { completed })
}
