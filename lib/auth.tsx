"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import type { User, AuthContextType } from "./types"

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Mock database - in production, this would be a real database
const mockUsers: User[] = [
  {
    id: "1",
    name: "John Passenger",
    email: "passenger@test.com",
    password: "password123",
    role: "passenger",
    language: "en",
    created_at: new Date(),
  },
  {
    id: "2",
    name: "Railway Master",
    email: "master@test.com",
    password: "password123",
    role: "railway_master",
    station_code: "MAS",
    language: "en",
    created_at: new Date(),
  },
]

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for stored user session
    const storedUser = localStorage.getItem("railway_user")
    if (storedUser) {
      setUser(JSON.parse(storedUser))
    }
    setLoading(false)
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    const foundUser = mockUsers.find((u) => u.email === email && u.password === password)

    if (foundUser) {
      const userWithoutPassword = { ...foundUser }
      delete (userWithoutPassword as any).password
      setUser(userWithoutPassword)
      localStorage.setItem("railway_user", JSON.stringify(userWithoutPassword))
      setLoading(false)
      return true
    }

    setLoading(false)
    return false
  }

  const register = async (userData: Omit<User, "id" | "created_at">): Promise<boolean> => {
    setLoading(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Check if user already exists
    const existingUser = mockUsers.find((u) => u.email === userData.email)
    if (existingUser) {
      setLoading(false)
      return false
    }

    const newUser: User = {
      ...userData,
      id: Date.now().toString(),
      created_at: new Date(),
    }

    mockUsers.push(newUser)

    const userWithoutPassword = { ...newUser }
    delete (userWithoutPassword as any).password
    setUser(userWithoutPassword)
    localStorage.setItem("railway_user", JSON.stringify(userWithoutPassword))

    setLoading(false)
    return true
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("railway_user")
  }

  const setLanguage = (language: string) => {
    setUser((prev) => {
      if (!prev) return prev
      const updated = { ...prev, language }
      localStorage.setItem("railway_user", JSON.stringify(updated))
      return updated
    })
  }

  return <AuthContext.Provider value={{ user, login, register, logout, loading, setLanguage }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
