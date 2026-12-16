import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchSites } from '../api/analytics';
import type { Site } from '../types/api';
import { useAuth } from './useAuth';

export interface SiteContextValue {
  sites: Site[];
  selectedSite: Site | null;
  setSelectedSite: (site: Site) => void;
  sitesError: string | null;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export interface SiteProviderProps {
  children: ReactNode;
}

export function SiteProvider({ children }: SiteProviderProps): JSX.Element {
  const { token } = useAuth();
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [sitesError, setSitesError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setSites([]);
      setSelectedSite(null);
      setSitesError(null);
      return;
    }

    let active = true;
    void fetchSites()
      .then((loadedSites) => {
        if (!active) {
          return;
        }
        setSites(loadedSites);
        setSitesError(loadedSites.length === 0 ? 'No sites available' : null);
        if (loadedSites.length > 0) {
          setSelectedSite((prev) =>
            prev && loadedSites.some((s) => s.id === prev.id) ? prev : loadedSites[0],
          );
        } else {
          setSelectedSite(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) {
          return;
        }
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'Failed to load sites';
        setSitesError(message);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const value = useMemo<SiteContextValue>(
    () => ({
      sites,
      selectedSite,
      setSelectedSite,
      sitesError,
    }),
    [selectedSite, sites, sitesError],
  );

  return createElement(SiteContext.Provider, { value }, children);
}

export function useSite(): SiteContextValue {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite must be used within a SiteProvider');
  }
  return context;
}
