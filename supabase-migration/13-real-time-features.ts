// Real-time Features for Supabase CRM
// Add these to enable live updates across your application

import { supabase } from './supabase-config'
import { RealtimeChannel } from '@supabase/supabase-js'

// Real-time subscription manager
class RealtimeManager {
  private channels: Map<string, RealtimeChannel> = new Map()

  // Subscribe to leads changes
  subscribeToLeads(callback: (payload: any) => void) {
    const channel = supabase
      .channel('leads-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leads'
        },
        (payload) => {
          console.log('Leads change received:', payload)
          callback(payload)
        }
      )
      .subscribe()

    this.channels.set('leads', channel)
    return channel
  }

  // Subscribe to customers changes
  subscribeToCustomers(callback: (payload: any) => void) {
    const channel = supabase
      .channel('customers-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'customers'
        },
        (payload) => {
          console.log('Customers change received:', payload)
          callback(payload)
        }
      )
      .subscribe()

    this.channels.set('customers', channel)
    return channel
  }

  // Subscribe to communications changes
  subscribeToCommunications(callback: (payload: any) => void) {
    const channel = supabase
      .channel('communications-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'communication_records'
        },
        (payload) => {
          console.log('Communications change received:', payload)
          callback(payload)
        }
      )
      .subscribe()

    this.channels.set('communications', channel)
    return channel
  }

  // Subscribe to follow-ups changes
  subscribeToFollowUps(callback: (payload: any) => void) {
    const channel = supabase
      .channel('followups-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'follow_ups'
        },
        (payload) => {
          console.log('Follow-ups change received:', payload)
          callback(payload)
        }
      )
      .subscribe()

    this.channels.set('followups', channel)
    return channel
  }

  // Subscribe to user presence (who's online)
  subscribeToPresence(userId: string, userInfo: any, callback: (payload: any) => void) {
    const channel = supabase
      .channel('online-users')
      .on('presence', { event: 'sync' }, () => {
        const newState = channel.presenceState()
        console.log('Presence sync:', newState)
        callback(newState)
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('User joined:', key, newPresences)
        callback({ event: 'join', key, newPresences })
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('User left:', key, leftPresences)
        callback({ event: 'leave', key, leftPresences })
      })
      .subscribe(async (status) => {
        if (status !== 'SUBSCRIBED') return

        const presenceTrackStatus = await channel.track({
          user_id: userId,
          ...userInfo,
          online_at: new Date().toISOString()
        })

        console.log('Presence track status:', presenceTrackStatus)
      })

    this.channels.set('presence', channel)
    return channel
  }

  // Subscribe to specific entity changes (lead or customer)
  subscribeToEntity(entityType: 'leads' | 'customers', entityId: string, callback: (payload: any) => void) {
    const channelName = `${entityType}-${entityId}`
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: entityType,
          filter: `id=eq.${entityId}`
        },
        (payload) => {
          console.log(`${entityType} ${entityId} change:`, payload)
          callback(payload)
        }
      )
      .subscribe()

    this.channels.set(channelName, channel)
    return channel
  }

  // Unsubscribe from a specific channel
  unsubscribe(channelName: string) {
    const channel = this.channels.get(channelName)
    if (channel) {
      supabase.removeChannel(channel)
      this.channels.delete(channelName)
    }
  }

  // Unsubscribe from all channels
  unsubscribeAll() {
    this.channels.forEach((channel, name) => {
      supabase.removeChannel(channel)
    })
    this.channels.clear()
  }

  // Get all active channels
  getActiveChannels() {
    return Array.from(this.channels.keys())
  }
}

// React hook for real-time leads
export const useRealtimeLeads = (initialLeads: any[] = []) => {
  const [leads, setLeads] = React.useState(initialLeads)
  const realtimeManager = React.useRef(new RealtimeManager())

  React.useEffect(() => {
    const channel = realtimeManager.current.subscribeToLeads((payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload

      setLeads(currentLeads => {
        switch (eventType) {
          case 'INSERT':
            return [...currentLeads, newRecord]
          
          case 'UPDATE':
            return currentLeads.map(lead => 
              lead.id === newRecord.id ? { ...lead, ...newRecord } : lead
            )
          
          case 'DELETE':
            return currentLeads.filter(lead => lead.id !== oldRecord.id)
          
          default:
            return currentLeads
        }
      })
    })

    return () => {
      realtimeManager.current.unsubscribe('leads')
    }
  }, [])

  return { leads, setLeads }
}

// React hook for real-time customers
export const useRealtimeCustomers = (initialCustomers: any[] = []) => {
  const [customers, setCustomers] = React.useState(initialCustomers)
  const realtimeManager = React.useRef(new RealtimeManager())

  React.useEffect(() => {
    const channel = realtimeManager.current.subscribeToCustomers((payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload

      setCustomers(currentCustomers => {
        switch (eventType) {
          case 'INSERT':
            return [...currentCustomers, newRecord]
          
          case 'UPDATE':
            return currentCustomers.map(customer => 
              customer.id === newRecord.id ? { ...customer, ...newRecord } : customer
            )
          
          case 'DELETE':
            return currentCustomers.filter(customer => customer.id !== oldRecord.id)
          
          default:
            return currentCustomers
        }
      })
    })

    return () => {
      realtimeManager.current.unsubscribe('customers')
    }
  }, [])

  return { customers, setCustomers }
}

// React hook for real-time communications
export const useRealtimeCommunications = (entityId: string, initialCommunications: any[] = []) => {
  const [communications, setCommunications] = React.useState(initialCommunications)
  const realtimeManager = React.useRef(new RealtimeManager())

  React.useEffect(() => {
    const channel = realtimeManager.current.subscribeToCommunications((payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload

      // Only update if the communication is related to our entity
      if (newRecord && (newRecord.lead_id === entityId || newRecord.customer_id === entityId)) {
        setCommunications(currentComms => {
          switch (eventType) {
            case 'INSERT':
              return [newRecord, ...currentComms]
            
            case 'UPDATE':
              return currentComms.map(comm => 
                comm.id === newRecord.id ? { ...comm, ...newRecord } : comm
              )
            
            case 'DELETE':
              return currentComms.filter(comm => comm.id !== oldRecord.id)
            
            default:
              return currentComms
          }
        })
      }
    })

    return () => {
      realtimeManager.current.unsubscribe('communications')
    }
  }, [entityId])

  return { communications, setCommunications }
}

// React hook for user presence
export const usePresence = (userId: string, userInfo: any) => {
  const [onlineUsers, setOnlineUsers] = React.useState<any>({})
  const realtimeManager = React.useRef(new RealtimeManager())

  React.useEffect(() => {
    if (!userId) return

    const channel = realtimeManager.current.subscribeToPresence(
      userId,
      userInfo,
      (payload) => {
        if (payload.event) {
          // Handle join/leave events
          console.log('Presence event:', payload)
        } else {
          // Handle sync event
          setOnlineUsers(payload)
        }
      }
    )

    return () => {
      realtimeManager.current.unsubscribe('presence')
    }
  }, [userId])

  return { onlineUsers }
}

// React hook for dashboard real-time updates
export const useRealtimeDashboard = () => {
  const [dashboardData, setDashboardData] = React.useState<any>(null)
  const [lastUpdated, setLastUpdated] = React.useState(new Date())
  const realtimeManager = React.useRef(new RealtimeManager())

  React.useEffect(() => {
    // Subscribe to all relevant changes that affect dashboard
    const updateDashboard = () => {
      setLastUpdated(new Date())
      // Trigger dashboard data refresh
      // You can call your dashboard API here
    }

    realtimeManager.current.subscribeToLeads(updateDashboard)
    realtimeManager.current.subscribeToCustomers(updateDashboard)
    realtimeManager.current.subscribeToFollowUps(updateDashboard)

    return () => {
      realtimeManager.current.unsubscribeAll()
    }
  }, [])

  return { dashboardData, lastUpdated, setDashboardData }
}

// Notification system for real-time updates
export class NotificationManager {
  private static instance: NotificationManager
  private notifications: any[] = []
  private listeners: ((notifications: any[]) => void)[] = []

  static getInstance() {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager()
    }
    return NotificationManager.instance
  }

  addNotification(notification: {
    id?: string
    type: 'info' | 'success' | 'warning' | 'error'
    title: string
    message: string
    timestamp?: Date
    autoHide?: boolean
    duration?: number
  }) {
    const newNotification = {
      id: notification.id || Date.now().toString(),
      timestamp: notification.timestamp || new Date(),
      autoHide: notification.autoHide !== false,
      duration: notification.duration || 5000,
      ...notification
    }

    this.notifications = [newNotification, ...this.notifications]
    this.notifyListeners()

    if (newNotification.autoHide) {
      setTimeout(() => {
        this.removeNotification(newNotification.id)
      }, newNotification.duration)
    }
  }

  removeNotification(id: string) {
    this.notifications = this.notifications.filter(n => n.id !== id)
    this.notifyListeners()
  }

  clearAll() {
    this.notifications = []
    this.notifyListeners()
  }

  subscribe(listener: (notifications: any[]) => void) {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener([...this.notifications]))
  }
}

// React hook for notifications
export const useNotifications = () => {
  const [notifications, setNotifications] = React.useState<any[]>([])
  const notificationManager = NotificationManager.getInstance()

  React.useEffect(() => {
    const unsubscribe = notificationManager.subscribe(setNotifications)
    return unsubscribe
  }, [])

  const addNotification = (notification: any) => {
    notificationManager.addNotification(notification)
  }

  const removeNotification = (id: string) => {
    notificationManager.removeNotification(id)
  }

  const clearAll = () => {
    notificationManager.clearAll()
  }

  return {
    notifications,
    addNotification,
    removeNotification,
    clearAll
  }
}

export const realtimeManager = new RealtimeManager()
export default realtimeManager
