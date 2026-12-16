import { apiClient } from './client';
import type {
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  OccupancyPoint,
} from '../types/api';

export async function getDwellMetrics(): Promise<DwellResponse> {
  // confirm endpoint path with Swagger
  const { data } = await apiClient.get<DwellResponse>('/metrics/dwell');
  return data;
}

export async function getFootfallMetrics(): Promise<FootfallResponse> {
  // confirm endpoint path with Swagger
  const { data } = await apiClient.get<FootfallResponse>('/metrics/footfall');
  return data;
}

export async function getOccupancySeries(): Promise<OccupancyPoint[]> {
  // confirm endpoint path with Swagger
  const { data } = await apiClient.get<OccupancyPoint[]>('/metrics/occupancy');
  return data;
}

export async function getDemographics(): Promise<DemographicsResponse> {
  // confirm endpoint path with Swagger
  const { data } = await apiClient.get<DemographicsResponse>('/metrics/demographics');
  return data;
}
