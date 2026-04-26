"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { signUpWithRole } from "@/lib/supabase-auth";

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [studentIdentifier, setStudentIdentifier] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [studentRoomNumber, setStudentRoomNumber] = useState("");
  const [studentRegNumber, setStudentRegNumber] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [studentStatus, setStudentStatus] = useState("");

  const [wardenName, setWardenName] = useState("");
  const [wardenIdentifier, setWardenIdentifier] = useState("");
  const [wardenPassword, setWardenPassword] = useState("");
  const [wardenPhone, setWardenPhone] = useState("");
  const [wardenStatus, setWardenStatus] = useState("");

  const [adminName, setAdminName] = useState("");
  const [adminIdentifier, setAdminIdentifier] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminStatus, setAdminStatus] = useState("");

  const handleStudentRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await signUpWithRole({
      role: "student",
      fullName: studentName.trim(),
      email: studentIdentifier.trim(),
      password: studentPassword,
      roomNumber: studentRoomNumber.trim(),
      registrationNumber: studentRegNumber.trim(),
      phone: studentPhone.trim(),
    });

    if (!result.ok) {
      setStudentStatus(result.message);
      return;
    }

    setStudentStatus(
      result.message || "Student account created successfully. You can sign in now."
    );
    setStudentName("");
    setStudentIdentifier("");
    setStudentPassword("");
    setStudentRoomNumber("");
    setStudentRegNumber("");
    setStudentPhone("");
  };

  const handleWardenRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await signUpWithRole({
      role: "warden",
      fullName: wardenName.trim(),
      email: wardenIdentifier.trim(),
      password: wardenPassword,
      phone: wardenPhone.trim(),
    });

    if (!result.ok) {
      setWardenStatus(result.message);
      return;
    }

    setWardenStatus(
      result.message || "Warden account created successfully. You can sign in now."
    );
    setWardenName("");
    setWardenIdentifier("");
    setWardenPassword("");
    setWardenPhone("");
  };

  const handleAdminRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    const result = await signUpWithRole({
      role: "admin",
      fullName: adminName.trim(),
      email: adminIdentifier.trim(),
      password: adminPassword,
      phone: adminPhone.trim(),
    });

    if (!result.ok) {
      setAdminStatus(result.message);
      return;
    }

    setAdminStatus(
      result.message || "Admin account created. You can now sign in using the Admin tab."
    );
    setAdminName("");
    setAdminIdentifier("");
    setAdminPassword("");
    setAdminPhone("");
  };

  return (
    <div className="min-h-screen bg-background p-4 lg:p-6">
      <div className="mx-auto max-w-xl">
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Create New Account</CardTitle>
            <CardDescription>
              Create a Student, Warden, or Admin account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs defaultValue="student" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="student">Student</TabsTrigger>
                <TabsTrigger value="warden">Warden</TabsTrigger>
                <TabsTrigger value="admin">Admin</TabsTrigger>
              </TabsList>

              <TabsContent value="student" className="pt-4">
                <form onSubmit={handleStudentRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="student-name">Full Name</Label>
                    <Input
                      id="student-name"
                      placeholder="Enter full name"
                      value={studentName}
                      onChange={(event) => setStudentName(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="student-id">Email</Label>
                    <Input
                      id="student-id"
                      type="email"
                      placeholder="name@college.edu"
                      value={studentIdentifier}
                      onChange={(event) => setStudentIdentifier(event.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="student-room">Room Number</Label>
                      <Input
                        id="student-room"
                        placeholder="A-204"
                        value={studentRoomNumber}
                        onChange={(event) => setStudentRoomNumber(event.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="student-reg">Registration Number</Label>
                      <Input
                        id="student-reg"
                        placeholder="REG12345"
                        value={studentRegNumber}
                        onChange={(event) => setStudentRegNumber(event.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="student-phone">Phone Number</Label>
                    <Input
                      id="student-phone"
                      type="tel"
                      placeholder="+91 9876543210"
                      value={studentPhone}
                      onChange={(event) => setStudentPhone(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="student-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="student-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create password"
                        value={studentPassword}
                        onChange={(event) => setStudentPassword(event.target.value)}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    Create Student Account
                  </Button>
                  {studentStatus ? (
                    <p className="text-sm font-medium text-primary">{studentStatus}</p>
                  ) : null}
                </form>
              </TabsContent>

              <TabsContent value="warden" className="pt-4">
                <form onSubmit={handleWardenRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="warden-name">Full Name</Label>
                    <Input
                      id="warden-name"
                      placeholder="Enter full name"
                      value={wardenName}
                      onChange={(event) => setWardenName(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="warden-id">Email</Label>
                    <Input
                      id="warden-id"
                      type="email"
                      placeholder="warden@college.edu"
                      value={wardenIdentifier}
                      onChange={(event) => setWardenIdentifier(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="warden-phone">Phone Number</Label>
                    <Input
                      id="warden-phone"
                      type="tel"
                      placeholder="+91 9876543210"
                      value={wardenPhone}
                      onChange={(event) => setWardenPhone(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="warden-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="warden-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create password"
                        value={wardenPassword}
                        onChange={(event) => setWardenPassword(event.target.value)}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    Create Warden Account
                  </Button>
                  {wardenStatus ? (
                    <p className="text-sm font-medium text-primary">{wardenStatus}</p>
                  ) : null}
                </form>
              </TabsContent>

              <TabsContent value="admin" className="pt-4">
                <form onSubmit={handleAdminRegister} className="space-y-4">
                  <div className="rounded-lg border border-yellow-300 bg-yellow-50 dark:bg-yellow-950/20 px-4 py-3 text-sm text-yellow-800 dark:text-yellow-300">
                    ⚠️ Admin accounts have full system access. Only create one if you are the system administrator.
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-name">Full Name</Label>
                    <input
                      id="admin-name"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder="Enter full name"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-email">Email</Label>
                    <input
                      id="admin-email"
                      type="email"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder="admin@college.edu"
                      value={adminIdentifier}
                      onChange={(e) => setAdminIdentifier(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-phone">Phone Number</Label>
                    <input
                      id="admin-phone"
                      type="tel"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder="+91 9876543210"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-password">Password</Label>
                    <div className="relative">
                      <input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring pr-10"
                        placeholder="Create password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    Create Admin Account
                  </Button>
                  {adminStatus ? (
                    <p className={`text-sm font-medium ${adminStatus.toLowerCase().includes("error") || adminStatus.toLowerCase().includes("fail") ? "text-destructive" : "text-primary"}`}>
                      {adminStatus}
                    </p>
                  ) : null}
                </form>
              </TabsContent>
            </Tabs>

            <div className="flex items-center justify-between border-t pt-4">
              <Link href="/" className="text-sm text-primary hover:underline">
                Back to login
              </Link>
              <Button variant="outline" size="sm" onClick={() => router.push("/")}>
                Go to Sign In
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
