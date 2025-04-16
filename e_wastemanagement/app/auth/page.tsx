"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Leaf, Recycle, LogIn, UserPlus, Moon, Sun } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  // Initialize dark mode from localStorage if available
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
      setDarkMode(savedTheme === "dark");
    }
  }, []);

  // Toggle dark mode function
  const toggleDarkMode = () => {
    setDarkMode(prevMode => !prevMode);
    localStorage.setItem("theme", !darkMode ? "dark" : "light");
  };

  // Handle Input Change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
  
    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    const bodyData = isLogin ? { email: formData.email, password: formData.password } : formData;
  
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData),
        credentials: "include",  // ✅ Ensures cookies are sent & stored properly
      });
  
      const data = await response.json();
  
      if (!data.success) {
        setError(data.message || "Authentication failed");
        setLoading(false);
        return;
      }
  
      // Can still store in localStorage for non-sensitive operations if needed
      // if (data.token) {
      //   localStorage.setItem("token", data.token);
      // }
  
      if (data.user?.role) {
        localStorage.setItem('userRole', data.user.role);
      }

      // Navigate to dashboard
      router.replace("/dashboard");
    } catch (err) {
      setError("Something went wrong!");
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: "100vh",
      background: darkMode 
        ? "linear-gradient(to bottom right, #111827, #1f2937, #0f172a)" 
        : "linear-gradient(to bottom right, #f0fdf4, #e6fffa, #ebf8ff)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "1rem",
      transition: "background 0.3s ease"
    }}>
      {/* Nature-inspired decorative elements */}
      <div style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: "16rem",
        height: "16rem",
        background: darkMode ? "#065f46" : "#bbf7d0",
        borderBottomLeftRadius: "100%",
        opacity: 0.2
      }}></div>
      
      <div style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        width: "12rem",
        height: "12rem",
        background: darkMode ? "#0d766c" : "#99f6e4",
        borderTopRightRadius: "100%",
        opacity: 0.2
      }}></div>
      
      {/* Dark mode toggle */}
      <button 
        onClick={toggleDarkMode}
        style={{
          position: "absolute",
          top: "1rem",
          right: "1rem",
          background: darkMode ? "#1f2937" : "#ffffff",
          padding: "0.5rem",
          borderRadius: "50%",
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
          border: "none",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
        aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      >
        {darkMode ? (
          <Sun size={20} color="#fbbf24" />
        ) : (
          <Moon size={20} color="#4b5563" />
        )}
      </button>
      
      <div style={{ position: "relative", width: "100%", maxWidth: "28rem" }}>
        {/* Floating recycling icons */}
        <div style={{
          position: "absolute",
          top: "-2rem",
          left: "-2rem",
          color: darkMode ? "#065f46" : "#86efac",
          opacity: 0.3
        }}>
          <Recycle size={64} />
        </div>
        
        <div style={{
          position: "absolute",
          bottom: "-2rem",
          right: "-2rem",
          color: darkMode ? "#0d766c" : "#5eead4",
          opacity: 0.3
        }}>
          <Leaf size={64} />
        </div>

        <div style={{
          background: darkMode ? "rgba(31, 41, 55, 0.9)" : "rgba(255, 255, 255, 0.9)",
          backdropFilter: "blur(10px)",
          borderRadius: "1rem",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
          padding: "2rem",
          border: darkMode ? "1px solid #374151" : "1px solid #d1fae5",
          position: "relative",
          overflow: "hidden",
          transition: "background 0.3s ease, border 0.3s ease"
        }}>
          {/* Subtle wave pattern background */}
          <div style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: darkMode 
              ? "linear-gradient(to bottom, rgba(6, 95, 70, 0.05), transparent)" 
              : "linear-gradient(to bottom, rgba(240, 253, 244, 0.5), transparent)",
            opacity: 0.5,
            zIndex: 0
          }}></div>
          
          <div style={{
            textAlign: "center",
            marginBottom: "2rem",
            position: "relative",
            zIndex: 10
          }}>
            <div style={{
              height: "4rem",
              width: "4rem",
              background: darkMode 
                ? "linear-gradient(to right, #059669, #0d9488)" 
                : "linear-gradient(to right, #10b981, #14b8a6)",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)"
            }}>
              <Recycle color="#ffffff" size={32} />
            </div>
            <h2 style={{
              fontSize: "1.875rem",
              fontWeight: "bold",
              color: darkMode ? "#f9fafb" : "#1f2937",
              marginTop: "1rem"
            }}>
              {isLogin ? "Welcome to EcoWaste" : "Join EcoWaste Today"}
            </h2>
            <p style={{
              color: darkMode ? "#d1d5db" : "#4b5563",
              marginTop: "0.5rem",
              maxWidth: "20rem",
              margin: "0.5rem auto 0"
            }}>
              {isLogin 
                ? "Sign in to manage your e-waste recycling efforts" 
                : "Create an account to start your sustainable e-waste journey"}
            </p>
          </div>

          {error && (
            <div style={{
              background: darkMode ? "rgba(127, 29, 29, 0.2)" : "#fee2e2",
              color: darkMode ? "#fca5a5" : "#dc2626",
              padding: "1rem",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              border: darkMode ? "1px solid #7f1d1d" : "1px solid #fecaca",
              marginBottom: "1.5rem",
              position: "relative",
              zIndex: 10
            }}>
              <p style={{ fontWeight: "500" }}>Error</p>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ 
            position: "relative", 
            zIndex: 10,
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem"
          }}>
            {!isLogin && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <label 
                  htmlFor="name" 
                  style={{ 
                    fontSize: "0.875rem", 
                    fontWeight: "500", 
                    color: darkMode ? "#d1d5db" : "#374151",
                    display: "block"
                  }}
                >
                  Full Name
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="name"
                    type="text"
                    name="name"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleChange}
                    style={{
                      width: "100%",
                      paddingLeft: "1rem",
                      paddingRight: "2.5rem",
                      paddingTop: "0.75rem",
                      paddingBottom: "0.75rem",
                      borderRadius: "0.5rem",
                      border: darkMode ? "1px solid #374151" : "1px solid #d1d5db",
                      backgroundColor: darkMode ? "#374151" : "#ffffff",
                      color: darkMode ? "#f9fafb" : "#1f2937",
                      outline: "none",
                      transition: "border 0.2s, box-shadow 0.2s"
                    }}
                    required
                  />
                </div>
              </div>
            )}
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <label 
                htmlFor="email" 
                style={{ 
                  fontSize: "0.875rem", 
                  fontWeight: "500", 
                  color: darkMode ? "#d1d5db" : "#374151",
                  display: "block"
                }}
              >
                Email Address
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    paddingLeft: "1rem",
                    paddingRight: "2.5rem",
                    paddingTop: "0.75rem",
                    paddingBottom: "0.75rem",
                    borderRadius: "0.5rem",
                    border: darkMode ? "1px solid #374151" : "1px solid #d1d5db",
                    backgroundColor: darkMode ? "#374151" : "#ffffff",
                    color: darkMode ? "#f9fafb" : "#1f2937",
                    outline: "none",
                    transition: "border 0.2s, box-shadow 0.2s"
                  }}
                  required
                />
              </div>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <label 
                htmlFor="password" 
                style={{ 
                  fontSize: "0.875rem", 
                  fontWeight: "500", 
                  color: darkMode ? "#d1d5db" : "#374151",
                  display: "block"
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    paddingLeft: "1rem",
                    paddingRight: "2.5rem",
                    paddingTop: "0.75rem",
                    paddingBottom: "0.75rem",
                    borderRadius: "0.5rem",
                    border: darkMode ? "1px solid #374151" : "1px solid #d1d5db",
                    backgroundColor: darkMode ? "#374151" : "#ffffff",
                    color: darkMode ? "#f9fafb" : "#1f2937",
                    outline: "none",
                    transition: "border 0.2s, box-shadow 0.2s"
                  }}
                  required
                />
              </div>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                background: darkMode 
                  ? "linear-gradient(to right, #059669, #0d9488)" 
                  : "linear-gradient(to right, #10b981, #14b8a6)",
                color: "#ffffff",
                padding: "0.75rem 1rem",
                borderRadius: "0.5rem",
                border: "none",
                transition: "all 0.3s",
                transform: "scale(1)",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                fontWeight: "500",
                cursor: "pointer"
              }}
            >
              {loading ? (
                "Processing..."
              ) : isLogin ? (
                <>
                  <LogIn size={20} />
                  <span>Sign In</span>
                </>
              ) : (
                <>
                  <UserPlus size={20} />
                  <span>Create Account</span>
                </>
              )}
            </button>
          </form>

          <div style={{
            marginTop: "2rem",
            paddingTop: "1.5rem",
            borderTop: darkMode ? "1px solid #374151" : "1px solid #f3f4f6",
            textAlign: "center",
            position: "relative",
            zIndex: 10
          }}>
            <p style={{ color: darkMode ? "#d1d5db" : "#4b5563" }}>
              {isLogin ? "New to EcoWaste?" : "Already have an account?"}
              <button
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  marginLeft: "0.5rem",
                  color: darkMode ? "#34d399" : "#059669",
                  fontWeight: "500",
                  cursor: "pointer"
                }}
                onClick={() => setIsLogin(!isLogin)}
              >
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </p>
            
            <p style={{
              fontSize: "0.75rem",
              color: darkMode ? "#9ca3af" : "#6b7280",
              marginTop: "1rem"
            }}>
              Join the movement for responsible e-waste management
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}