"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, Eye, EyeOff, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { signInWithRole } from "@/lib/supabase-auth";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [studentIdentifier, setStudentIdentifier] = useState("lahari_kalluru@srmap.edu.in");
  const [studentPassword, setStudentPassword] = useState("password123");
  const [wardenIdentifier, setWardenIdentifier] = useState("priya.sharma@srmap.edu.in");
  const [wardenPassword, setWardenPassword] = useState("warden123");
  const [adminIdentifier, setAdminIdentifier] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [studentError, setStudentError] = useState("");
  const [wardenError, setWardenError] = useState("");
  const [adminError, setAdminError] = useState("");

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError("");
    setIsLoading(true);
    const result = await signInWithRole({
      role: "student",
      email: studentIdentifier,
      password: studentPassword,
    });

    if (!result.ok) {
      setStudentError(result.message);
      setIsLoading(false);
      return;
    }

    router.push("/dashboard");
  };

  const handleWardenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setWardenError("");
    setIsLoading(true);
    const result = await signInWithRole({
      role: "warden",
      email: wardenIdentifier,
      password: wardenPassword,
    });

    if (!result.ok) {
      setWardenError(result.message);
      setIsLoading(false);
      return;
    }

    router.push("/warden");
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError("");
    setIsLoading(true);
    const result = await signInWithRole({
      role: "admin",
      email: adminIdentifier,
      password: adminPassword,
    });
    if (!result.ok) {
      setAdminError(result.message);
      setIsLoading(false);
      return;
    }
    router.push("/admin");
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-sidebar relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20" />
        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <Shield className="h-7 w-7 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-sidebar-foreground">SafeStay</h1>
              <p className="text-sm text-sidebar-foreground/70">Women Hostel Management</p>
            </div>
          </div>
          
          <h2 className="text-4xl xl:text-5xl font-bold text-sidebar-foreground leading-tight mb-6">
            Safety at Every Step
          </h2>
          <p className="text-lg text-sidebar-foreground/80 leading-relaxed max-w-md">
            A secure, empowering platform designed to ensure safety, dignity, and transparent communication for women hostel residents.
          </p>

          <div className="mt-12 grid grid-cols-2 gap-6">
            {[
              { label: "Emergency SOS", desc: "Instant help alerts" },
              { label: "Anonymous Reports", desc: "Speak up safely" },
              { label: "Quick Outpass", desc: "Digital permissions" },
              { label: "Real-time Updates", desc: "Stay informed" },
            ].map((feature, i) => (
              <div key={i} className="bg-sidebar-accent/50 rounded-lg p-4">
                <h3 className="font-semibold text-sidebar-foreground">{feature.label}</h3>
                <p className="text-sm text-sidebar-foreground/70">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <Shield className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold">SafeStay</h1>
              <p className="text-xs text-muted-foreground">Women Hostel Management</p>
            </div>
          </div>

          <Card className="border-0 shadow-lg">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl font-bold">Welcome back</CardTitle>
              <CardDescription>
                Sign in to access your hostel portal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="student" className="w-full">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="student">Student</TabsTrigger>
                  <TabsTrigger value="warden">Warden</TabsTrigger>
                  <TabsTrigger value="admin">Admin</TabsTrigger>
                </TabsList>

                <TabsContent value="student">
                  <form onSubmit={handleStudentLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="student-email">Email</Label>
                      <Input
                        id="student-email"
                        type="email"
                        placeholder="lahari_kalluru@srmap.edu.in"
                        value={studentIdentifier}
                        onChange={(event) => setStudentIdentifier(event.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="student-password">Password</Label>
                        <Link
                          href="/forgot-password"
                          className="text-sm text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="relative">
                        <Input
                          id="student-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={studentPassword}
                          onChange={(event) => setStudentPassword(event.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          Signing in...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Sign In
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                    {studentError ? (
                      <p className="text-sm font-medium text-destructive">{studentError}</p>
                    ) : null}
                  </form>
                </TabsContent>

                <TabsContent value="warden">
                  <form onSubmit={handleWardenLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="warden-email">Email</Label>
                      <Input
                        id="warden-email"
                        type="email"
                        placeholder="priya.sharma@srmap.edu.in"
                        value={wardenIdentifier}
                        onChange={(event) => setWardenIdentifier(event.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="warden-password">Password</Label>
                        <Link
                          href="/forgot-password"
                          className="text-sm text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="relative">
                        <Input
                          id="warden-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={wardenPassword}
                          onChange={(event) => setWardenPassword(event.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          Signing in...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Sign In as Warden
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                    {wardenError ? (
                      <p className="text-sm font-medium text-destructive">{wardenError}</p>
                    ) : null}
                  </form>
                </TabsContent>

                <TabsContent value="admin">
                  <form onSubmit={handleAdminLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="admin-email">Admin Email</Label>
                      <Input
                        id="admin-email"
                        type="email"
                        placeholder="admin@srmap.edu.in"
                        value={adminIdentifier}
                        onChange={(event) => setAdminIdentifier(event.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="admin-password">Password</Label>
                      <div className="relative">
                        <Input
                          id="admin-password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter your password"
                          value={adminPassword}
                          onChange={(event) => setAdminPassword(event.target.value)}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          Signing in...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Sign In as Admin
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                    {adminError ? (
                      <p className="text-sm font-medium text-destructive">{adminError}</p>
                    ) : null}
                    <p className="text-xs text-muted-foreground text-center">
                      Admin accounts are created by the system administrator.
                    </p>
                  </form>
                </TabsContent>
              </Tabs>

              <div className="mt-6 text-center text-sm text-muted-foreground">
                {"Don't have an account? "}
                <Link href="/register" className="text-primary hover:underline font-medium">
                  Create a new account
                </Link>
              </div>
            </CardContent>
          </Card>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
