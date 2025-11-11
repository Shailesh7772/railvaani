"use client"

import { useAuth } from "@/lib/auth"

export default function HeaderUser() {
  const { logout, user } = useAuth()

  const handleLogout = () => {
    try {
      logout()
      if (typeof window !== "undefined") window.location.href = "/"
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex items-center gap-3">
      {user?.name && (
        <span className="text-sm text-gray-600 hidden sm:inline" title={user.email}>{user.name}</span>
      )}
      <button
        onClick={handleLogout}
        className="px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-gray-100 border border-gray-200"
        aria-label="Logout"
      >
        Logout
      </button>
    </div>
  )}


