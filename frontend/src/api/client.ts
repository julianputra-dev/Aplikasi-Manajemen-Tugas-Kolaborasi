import axios from 'axios';
import type {
  ApiErrorResponse,
  ApiMessageResponse,
  ApiResponse,
  Category,
  CreateCategoryPayload,
  CreateTaskPayload,
  LoginPayload,
  PaginatedResponse,
  RegisterPayload,
  Task,
  TaskDetail,
  TaskQueryParams,
  UpdateCategoryPayload,
  UpdateTaskPayload,
  User,
} from '../types';

/**
 * Instance Axios terpusat untuk berkomunikasi dengan REST API backend.
 * `withCredentials: true` wajib diaktifkan agar browser otomatis mengirim dan
 * menyimpan HTTP-Only Cookie JWT pada setiap request lintas origin (CORS).
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Mengekstrak pesan error dan objek validasi per-field dari respons error backend.
 */
export const extractApiError = (error: unknown): ApiErrorResponse => {
  if (axios.isAxiosError<ApiErrorResponse>(error) && error.response?.data) {
    return {
      success: false,
      message: error.response.data.message || 'Terjadi kesalahan pada server',
      errors: error.response.data.errors,
    };
  }

  return {
    success: false,
    message: 'Tidak dapat terhubung ke server. Periksa koneksi Anda.',
  };
};

// ============================================================================
// Endpoint Autentikasi (/api/auth/*)
// ============================================================================

export const registerUser = async (payload: RegisterPayload): Promise<ApiResponse<User>> => {
  const { data } = await apiClient.post<ApiResponse<User>>('/auth/register', payload);
  return data;
};

export const loginUser = async (payload: LoginPayload): Promise<ApiResponse<User>> => {
  const { data } = await apiClient.post<ApiResponse<User>>('/auth/login', payload);
  return data;
};

export const logoutUser = async (): Promise<ApiMessageResponse> => {
  const { data } = await apiClient.post<ApiMessageResponse>('/auth/logout');
  return data;
};

export const fetchCurrentUser = async (): Promise<User> => {
  const { data } = await apiClient.get<ApiResponse<User>>('/auth/me');
  return data.data;
};

// ============================================================================
// Endpoint Manajemen Kategori (/api/categories/*)
// ============================================================================

export const fetchCategories = async (): Promise<Category[]> => {
  const { data } = await apiClient.get<ApiResponse<Category[]>>('/categories');
  return data.data;
};

export const createCategory = async (
  payload: CreateCategoryPayload
): Promise<ApiResponse<Category>> => {
  const { data } = await apiClient.post<ApiResponse<Category>>('/categories', payload);
  return data;
};

export const updateCategory = async (
  id: string,
  payload: UpdateCategoryPayload
): Promise<ApiResponse<Category>> => {
  const { data } = await apiClient.patch<ApiResponse<Category>>(`/categories/${id}`, payload);
  return data;
};

export const deleteCategory = async (id: string): Promise<ApiMessageResponse> => {
  const { data } = await apiClient.delete<ApiMessageResponse>(`/categories/${id}`);
  return data;
};

// ============================================================================
// Endpoint Manajemen Tugas & Activity Log (/api/tasks/*)
// ============================================================================

export const fetchTasks = async (params: TaskQueryParams): Promise<PaginatedResponse<Task>> => {
  // Bersihkan parameter kosong agar query string yang dikirim ke server selalu rapi & valid
  const cleanParams: Record<string, string | number> = {};
  if (params.search && params.search.trim() !== '') cleanParams.search = params.search.trim();
  if (params.status) cleanParams.status = params.status;
  if (params.priority) cleanParams.priority = params.priority;
  if (params.categoryId) cleanParams.categoryId = params.categoryId;
  if (params.sortBy) cleanParams.sortBy = params.sortBy;
  if (params.sortOrder) cleanParams.sortOrder = params.sortOrder;
  if (params.page) cleanParams.page = params.page;
  if (params.limit) cleanParams.limit = params.limit;

  const { data } = await apiClient.get<PaginatedResponse<Task>>('/tasks', {
    params: cleanParams,
  });
  return data;
};

export const fetchTaskDetail = async (id: string): Promise<TaskDetail> => {
  const { data } = await apiClient.get<ApiResponse<TaskDetail>>(`/tasks/${id}`);
  return data.data;
};

export const createTask = async (payload: CreateTaskPayload): Promise<ApiResponse<Task>> => {
  const { data } = await apiClient.post<ApiResponse<Task>>('/tasks', payload);
  return data;
};

export const updateTask = async (
  id: string,
  payload: UpdateTaskPayload
): Promise<ApiResponse<Task>> => {
  const { data } = await apiClient.patch<ApiResponse<Task>>(`/tasks/${id}`, payload);
  return data;
};

export const deleteTask = async (id: string): Promise<ApiMessageResponse> => {
  const { data } = await apiClient.delete<ApiMessageResponse>(`/tasks/${id}`);
  return data;
};
