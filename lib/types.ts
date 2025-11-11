export interface User {
  id: string
  name: string
  email: string
  password: string
  role: "passenger" | "railway_master"
  station_code?: string // For railway masters
  language: string
  created_at: Date
}

export interface Station {
  station_code: string
  name: string
  latitude: number
  longitude: number
  state: string
}

export interface Announcement {
  id: string
  station_code: string
  train_number?: string
  message: string
  translated_messages: Record<string, string> // language -> translated text
  audio_files: Record<string, string> // language -> audio file path
  type: "arrival" | "delay" | "cancellation" | "platform_change" | "emergency"
  created_by: string // user id
  created_at: Date
  is_active: boolean
}

export interface TrainStatus {
  train_number: string
  train_name: string
  station_code: string
  scheduled_arrival?: string
  actual_arrival?: string
  scheduled_departure?: string
  actual_departure?: string
  platform?: string
  status: "on_time" | "delayed" | "cancelled" | "arrived" | "departed"
  delay_minutes?: number
}

export interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<boolean>
  register: (userData: Omit<User, "id" | "created_at">) => Promise<boolean>
  logout: () => void
  loading: boolean
  setLanguage: (language: string) => void
}
