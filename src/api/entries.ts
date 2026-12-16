import { apiClient } from './client';
import type { PaginatedEntries } from '../types/api';

export interface EntriesQueryParams {
  page?: number;
  pageSize?: number;
}

export async function getEntries(params: EntriesQueryParams = {}): Promise<PaginatedEntries> {
  // confirm endpoint path with Swagger
  const { data } = await apiClient.get<PaginatedEntries>('/entries', { params });
  return data;
}
