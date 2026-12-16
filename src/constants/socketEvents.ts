// Both event names must be confirmed against the server before submission.
export const SOCKET_EVENTS = {
  EVENT_ALERT: 'alert',
  EVENT_LIVE_OCCUPANCY: 'live occupancy',
  EVENT_LIVE_OCCUPANCY_CAMEL: 'liveOccupancy',
  EVENT_LIVE_OCCUPANCY_SNAKE: 'live_occupancy',
  EVENT_OCCUPANCY: 'occupancy',
} as const;
