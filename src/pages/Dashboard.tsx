import { useCallback, useEffect, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fetchDemographics,
  fetchDwell,
  fetchFootfall,
  fetchOccupancy,
} from "../api/analytics";
import {
  formatCount,
  formatDelta,
  formatDwellTime,
  formatHourLabel,
  getTodayRange,
  type DeltaResult,
} from "../utils/format";
import { AppShell } from "../components/AppShell";
import { ChartCard } from "../components/ChartCard";
import { MetricCard } from "../components/MetricCard";
import { useSite } from "../hooks/useSite";
import { useSocket } from "../hooks/useSocket";
import type {
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  LiveOccupancyEvent,
  OccupancyPoint,
  Site,
} from "../types/api";

interface AsyncCardState<T> {
  data: T | null;
  delta: DeltaResult | null;
  isLoading: boolean;
  error: string | null;
}

interface DemographicDonutSlice {
  name: string;
  value: number;
  color: string;
}

function createInitialState<T>(): AsyncCardState<T> {
  return {
    data: null,
    delta: null,
    isLoading: true,
    error: null,
  };
}

function getErrorMessage(reason: unknown): string {
  if (reason instanceof Error && reason.message.trim().length > 0) {
    return reason.message;
  }
  return "Failed to load data";
}

export function Dashboard(): JSX.Element {
  const { sites, selectedSite, setSelectedSite, sitesError } = useSite();
  const [livePulse, setLivePulse] = useState<boolean>(false);
  const { subscribeLiveOccupancy, reconnectCount } = useSocket();
  const pendingOccupancyRef = useRef<LiveOccupancyEvent | null>(null);
  const occupancyFlushTimerRef = useRef<number | null>(null);

  const [occupancyState, setOccupancyState] =
    useState<AsyncCardState<OccupancyPoint[]>>(createInitialState);
  const [footfallState, setFootfallState] =
    useState<AsyncCardState<FootfallResponse>>(createInitialState);
  const [dwellState, setDwellState] =
    useState<AsyncCardState<DwellResponse>>(createInitialState);
  const [demographicsState, setDemographicsState] =
    useState<AsyncCardState<DemographicsResponse>>(createInitialState);

  const loadOccupancy = useCallback(
    async (site: Site, setLoading = true): Promise<void> => {
      if (setLoading) {
        setOccupancyState((prev) => ({
          ...prev,
          isLoading: true,
          error: null,
        }));
      }
      const today = getTodayRange(site.timezone);
      const yesterday = {
        fromUtc: today.fromUtc - 86_400_000,
        toUtc: today.toUtc - 86_400_000,
      };

      const [todayRes, yesterdayRes] = await Promise.allSettled([
        fetchOccupancy({ siteId: site.id, ...today }, site.timezone),
        fetchOccupancy({ siteId: site.id, ...yesterday }, site.timezone),
      ]);

      if (todayRes.status === "fulfilled") {
        const currentLatest = todayRes.value[todayRes.value.length - 1]?.count;
        let delta: DeltaResult | null = null;
        if (
          yesterdayRes.status === "fulfilled" &&
          currentLatest !== undefined
        ) {
          const prevLatest =
            yesterdayRes.value[yesterdayRes.value.length - 1]?.count;
          if (prevLatest !== undefined) {
            delta = formatDelta(currentLatest, prevLatest);
          }
        }
        setOccupancyState({
          data: todayRes.value,
          delta,
          isLoading: false,
          error: null,
        });
      } else {
        setOccupancyState({
          data: null,
          delta: null,
          isLoading: false,
          error: getErrorMessage(todayRes.reason),
        });
      }
    },
    [],
  );

  const loadFootfall = useCallback(
    async (site: Site, setLoading = true): Promise<void> => {
      if (setLoading) {
        setFootfallState((prev) => ({ ...prev, isLoading: true, error: null }));
      }
      const today = getTodayRange(site.timezone);
      const yesterday = {
        fromUtc: today.fromUtc - 86_400_000,
        toUtc: today.toUtc - 86_400_000,
      };

      const [todayRes, yesterdayRes] = await Promise.allSettled([
        fetchFootfall({ siteId: site.id, ...today }),
        fetchFootfall({ siteId: site.id, ...yesterday }),
      ]);

      if (todayRes.status === "fulfilled") {
        const delta =
          yesterdayRes.status === "fulfilled"
            ? formatDelta(todayRes.value.footfall, yesterdayRes.value.footfall)
            : null;
        setFootfallState({
          data: todayRes.value,
          delta,
          isLoading: false,
          error: null,
        });
      } else {
        setFootfallState({
          data: null,
          delta: null,
          isLoading: false,
          error: getErrorMessage(todayRes.reason),
        });
      }
    },
    [],
  );

  const loadDwell = useCallback(
    async (site: Site, setLoading = true): Promise<void> => {
      if (setLoading) {
        setDwellState((prev) => ({ ...prev, isLoading: true, error: null }));
      }
      const today = getTodayRange(site.timezone);
      const yesterday = {
        fromUtc: today.fromUtc - 86_400_000,
        toUtc: today.toUtc - 86_400_000,
      };

      const [todayRes, yesterdayRes] = await Promise.allSettled([
        fetchDwell({ siteId: site.id, ...today }),
        fetchDwell({ siteId: site.id, ...yesterday }),
      ]);

      if (todayRes.status === "fulfilled") {
        const delta =
          yesterdayRes.status === "fulfilled"
            ? formatDelta(
                todayRes.value.avgDwellMinutes,
                yesterdayRes.value.avgDwellMinutes,
              )
            : null;
        setDwellState({
          data: todayRes.value,
          delta,
          isLoading: false,
          error: null,
        });
      } else {
        setDwellState({
          data: null,
          delta: null,
          isLoading: false,
          error: getErrorMessage(todayRes.reason),
        });
      }
    },
    [],
  );

  const loadDemographics = useCallback(
    async (site: Site, setLoading = true): Promise<void> => {
      if (setLoading) {
        setDemographicsState((prev) => ({
          ...prev,
          isLoading: true,
          error: null,
        }));
      }
      const today = getTodayRange(site.timezone);

      const [res] = await Promise.allSettled([
        fetchDemographics({ siteId: site.id, ...today }, site.timezone),
      ]);

      if (res.status === "fulfilled") {
        setDemographicsState({
          data: res.value,
          delta: null,
          isLoading: false,
          error: null,
        });
      } else {
        setDemographicsState({
          data: null,
          delta: null,
          isLoading: false,
          error: getErrorMessage(res.reason),
        });
      }
    },
    [],
  );

  const loadAll = useCallback(
    async (site: Site, setLoading = true): Promise<void> => {
      await Promise.allSettled([
        loadOccupancy(site, setLoading),
        loadFootfall(site, setLoading),
        loadDwell(site, setLoading),
        loadDemographics(site, setLoading),
      ]);
    },
    [loadDemographics, loadDwell, loadFootfall, loadOccupancy],
  );

  useEffect(() => {
    if (!sitesError) {
      return;
    }
    setOccupancyState({
      data: null,
      delta: null,
      isLoading: false,
      error: sitesError,
    });
    setFootfallState({
      data: null,
      delta: null,
      isLoading: false,
      error: sitesError,
    });
    setDwellState({
      data: null,
      delta: null,
      isLoading: false,
      error: sitesError,
    });
    setDemographicsState({
      data: null,
      delta: null,
      isLoading: false,
      error: sitesError,
    });
  }, [sitesError]);

  useEffect(() => {
    if (selectedSite) {
      void loadAll(selectedSite, false);
    }
  }, [loadAll, selectedSite]);

  useEffect(() => {
    if (reconnectCount > 0 && selectedSite) {
      void loadAll(selectedSite, false);
    }
  }, [loadAll, reconnectCount, selectedSite]);

  useEffect(() => {
    if (!selectedSite) {
      return;
    }

    let pulseTimeout: number | undefined;

    const flushOccupancy = (): void => {
      occupancyFlushTimerRef.current = null;
      const latestEvent = pendingOccupancyRef.current;
      if (!latestEvent) {
        return;
      }
      pendingOccupancyRef.current = null;

      const eventTs = latestEvent.timestamp ?? Date.now();
      const hourLabel = formatHourLabel(eventTs, selectedSite.timezone);

      setOccupancyState((prev) => {
        const currentPoints = prev.data ?? [];
        const nextPoints =
          currentPoints.length > 0
            ? [
                ...currentPoints.slice(0, -1),
                {
                  ...currentPoints[currentPoints.length - 1],
                  utc: eventTs,
                  count: latestEvent.occupancy,
                },
              ]
            : [{ utc: eventTs, time: hourLabel, count: latestEvent.occupancy }];

        return {
          ...prev,
          isLoading: false,
          error: null,
          data: nextPoints,
        };
      });

      setLivePulse(true);
      if (pulseTimeout !== undefined) {
        window.clearTimeout(pulseTimeout);
      }
      pulseTimeout = window.setTimeout(() => {
        setLivePulse(false);
      }, 800);
    };

    const unsubscribe = subscribeLiveOccupancy((event: LiveOccupancyEvent) => {
      if (event.siteId !== selectedSite.id) {
        return;
      }
      pendingOccupancyRef.current = event;
      if (occupancyFlushTimerRef.current === null) {
        occupancyFlushTimerRef.current = window.setTimeout(flushOccupancy, 250);
      }
    });

    return () => {
      unsubscribe();
      pendingOccupancyRef.current = null;
      if (occupancyFlushTimerRef.current !== null) {
        window.clearTimeout(occupancyFlushTimerRef.current);
        occupancyFlushTimerRef.current = null;
      }
      if (pulseTimeout !== undefined) {
        window.clearTimeout(pulseTimeout);
      }
    };
  }, [selectedSite, subscribeLiveOccupancy]);

  const occupancyPoints = occupancyState.data ?? [];
  const latestOccupancy =
    occupancyPoints.length > 0
      ? occupancyPoints[occupancyPoints.length - 1].count
      : null;
  const liveMarkerTime =
    occupancyPoints.length > 0
      ? occupancyPoints[occupancyPoints.length - 1].time
      : undefined;

  const demographics = demographicsState.data;
  const totalCrowd = demographics
    ? Math.round(
        demographics.total ?? demographics.totalMale + demographics.totalFemale,
      )
    : 0;
  const breakdownSum = demographics
    ? demographics.totalMale + demographics.totalFemale
    : 0;
  const malePct =
    breakdownSum > 0 && demographics
      ? Math.round((demographics.totalMale / breakdownSum) * 100)
      : 0;
  const femalePct = breakdownSum > 0 ? 100 - malePct : 0;

  const donutData: DemographicDonutSlice[] = [
    { name: "Males", value: demographics?.totalMale ?? 0, color: "#7aaeb0" },
    {
      name: "Females",
      value: demographics?.totalFemale ?? 0,
      color: "#bae0e0",
    },
  ];

  return (
    <AppShell
      sites={sites}
      selectedSite={selectedSite}
      onSelectSite={setSelectedSite}
    >
      <div className="mx-auto max-w-[1240px] space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[18px] font-semibold text-slate-900">Overview</h1>
          <button
            type="button"
            disabled={!selectedSite}
            onClick={() => {
              if (selectedSite) {
                void loadAll(selectedSite);
              }
            }}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
            </svg>
            <span>Today</span>
          </button>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-slate-700">Occupancy</h2>
          <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-3 md:divide-x md:divide-y-0">
            <MetricCard
              label="Live Occupancy"
              value={
                latestOccupancy !== null ? formatCount(latestOccupancy) : null
              }
              delta={occupancyState.delta}
              isLoading={occupancyState.isLoading}
              error={occupancyState.error}
              onRetry={() => {
                if (selectedSite) {
                  void loadOccupancy(selectedSite);
                }
              }}
              highlightPulse={livePulse}
              upIsGood={false}
            />
            <MetricCard
              label="Today's Footfall"
              value={
                footfallState.data
                  ? formatCount(footfallState.data.footfall)
                  : null
              }
              delta={footfallState.delta}
              isLoading={footfallState.isLoading}
              error={footfallState.error}
              onRetry={() => {
                if (selectedSite) {
                  void loadFootfall(selectedSite);
                }
              }}
              upIsGood
            />
            <MetricCard
              label="Avg Dwell Time"
              value={
                dwellState.data
                  ? formatDwellTime(dwellState.data.avgDwellMinutes)
                  : null
              }
              delta={dwellState.delta}
              isLoading={dwellState.isLoading}
              error={dwellState.error}
              onRetry={() => {
                if (selectedSite) {
                  void loadDwell(selectedSite);
                }
              }}
              upIsGood
            />
          </div>
        </section>

        <ChartCard
          title="Overall Occupancy"
          isLoading={occupancyState.isLoading}
          error={occupancyState.error}
          isEmpty={occupancyPoints.length === 0}
          onRetry={() => {
            if (selectedSite) {
              void loadOccupancy(selectedSite);
            }
          }}
          skeletonHeightClass="h-[260px]"
          legend={
            <span className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className="h-2 w-2 rounded-full bg-[#4d908e]" />
              Occupancy
            </span>
          }
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={occupancyPoints}
                margin={{ top: 20, right: 16, left: 8, bottom: 16 }}
              >
                <defs>
                  <linearGradient
                    id="occupancyFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#4d908e" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4d908e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={{ stroke: "#cbd5e1" }}
                  tickLine={false}
                  label={{
                    value: "Time",
                    position: "insideBottom",
                    offset: -10,
                    fontSize: 11,
                    fill: "#475569",
                  }}
                />
                <YAxis
                  domain={[0, 250]}
                  ticks={[0, 50, 100, 150, 200, 250]}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "Count",
                    angle: -90,
                    position: "insideLeft",
                    fontSize: 11,
                    fill: "#475569",
                  }}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#4d908e"
                  strokeWidth={2}
                  fill="url(#occupancyFill)"
                />
                {liveMarkerTime ? (
                  <ReferenceLine
                    x={liveMarkerTime}
                    stroke="#b91c1c"
                    strokeDasharray="4 4"
                    label={({
                      viewBox,
                    }: {
                      viewBox?: { x?: number; y?: number };
                    }) => {
                      const x = viewBox?.x ?? 0;
                      const y = viewBox?.y ?? 0;
                      return (
                        <g transform={`translate(${x - 16}, ${y - 18})`}>
                          <rect width="32" height="16" rx="3" fill="#b91c1c" />
                          <text
                            x="16"
                            y="11.5"
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="9"
                            fontWeight="700"
                          >
                            LIVE
                          </text>
                        </g>
                      );
                    }}
                  />
                ) : null}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <section className="space-y-3">
          <h2 className="text-sm font-medium text-slate-700">Demographics</h2>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <ChartCard
              title="Chart of Demographics"
              isLoading={demographicsState.isLoading}
              error={demographicsState.error}
              isEmpty={totalCrowd === 0}
              onRetry={() => {
                if (selectedSite) {
                  void loadDemographics(selectedSite);
                }
              }}
              skeletonHeightClass="h-[250px]"
            >
              <div className="relative flex h-[180px] w-full items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={72}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] text-slate-500">
                    Total Crowd
                  </span>
                  <span className="text-base font-semibold text-slate-900">
                    {formatCount(totalCrowd)}
                  </span>
                </div>
              </div>

              <div className="mt-2 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 text-[#7aaeb0]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="5" r="2.5" />
                    <path d="M9 9h6a2 2 0 0 1 2 2v5h-2v6h-2v-6h-2v6H9v-6H7v-5a2 2 0 0 1 2-2Z" />
                  </svg>
                  <span className="font-semibold text-slate-900">
                    {malePct}%
                  </span>
                  <span>Males</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4 text-[#bae0e0]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="5" r="2.5" />
                    <path d="M9.5 9h5l2.5 8h-3v5h-4v-5H7l2.5-8Z" />
                  </svg>
                  <span className="font-semibold text-slate-900">
                    {femalePct}%
                  </span>
                  <span>Females</span>
                </div>
              </div>
            </ChartCard>

            <div className="xl:col-span-2">
              <ChartCard
                title="Demographics Analysis"
                isLoading={demographicsState.isLoading}
                error={demographicsState.error}
                isEmpty={(demographics?.buckets.length ?? 0) === 0}
                onRetry={() => {
                  if (selectedSite) {
                    void loadDemographics(selectedSite);
                  }
                }}
                skeletonHeightClass="h-[250px]"
                legend={
                  <>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#4d908e]" />
                      Male
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#a8dadc]" />
                      Female
                    </span>
                  </>
                }
              >
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={demographics?.buckets ?? []}
                      margin={{ top: 12, right: 16, left: 8, bottom: 16 }}
                    >
                      <defs>
                        <linearGradient
                          id="maleFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#4d908e"
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="95%"
                            stopColor="#4d908e"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                        <linearGradient
                          id="femaleFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#a8dadc"
                            stopOpacity={0.22}
                          />
                          <stop
                            offset="95%"
                            stopColor="#a8dadc"
                            stopOpacity={0.02}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={{ stroke: "#cbd5e1" }}
                        tickLine={false}
                        label={{
                          value: "Time",
                          position: "insideBottom",
                          offset: -10,
                          fontSize: 11,
                          fill: "#475569",
                        }}
                      />
                      <YAxis
                        domain={[0, 330]}
                        ticks={[0, 50, 100, 150, 200, 250, 330]}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                        label={{
                          value: "Count",
                          angle: -90,
                          position: "insideLeft",
                          fontSize: 11,
                          fill: "#475569",
                        }}
                      />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="male"
                        name="Male"
                        stroke="#4d908e"
                        strokeWidth={1.8}
                        fill="url(#maleFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="female"
                        name="Female"
                        stroke="#8fc9ca"
                        strokeWidth={1.8}
                        fill="url(#femaleFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
