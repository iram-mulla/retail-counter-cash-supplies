import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

interface NetworkContextValue {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  isOffline: boolean;
  connectionType: string;
  reconnectedTick: number;
  refreshNetwork: () => Promise<void>;
}

const NetworkContext = createContext<NetworkContextValue | undefined>(undefined);

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState<boolean | null>(true);
  const [connectionType, setConnectionType] = useState<string>('unknown');
  const [reconnectedTick, setReconnectedTick] = useState(0);
  const wasOfflineRef = useRef(false);

  const applyState = (state: NetInfoState) => {
    const connected = state.isConnected ?? true;
    const reachable = state.isInternetReachable;
    const offline = !connected || reachable === false;

    if (wasOfflineRef.current && !offline) {
      setReconnectedTick((tick) => tick + 1);
    }
    wasOfflineRef.current = offline;

    setIsConnected(connected);
    setIsInternetReachable(reachable);
    setConnectionType(state.type);
  };

  useEffect(() => {
    let mounted = true;
    NetInfo.fetch().then((state) => {
      if (mounted) applyState(state);
    });
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (mounted) applyState(state);
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const refreshNetwork = async () => {
    const state = await NetInfo.fetch();
    applyState(state);
  };

  const isOffline = !isConnected || isInternetReachable === false;

  return (
    <NetworkContext.Provider
      value={{
        isConnected,
        isInternetReachable,
        isOffline,
        connectionType,
        reconnectedTick,
        refreshNetwork,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider');
  return ctx;
}
