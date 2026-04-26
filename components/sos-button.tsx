"use client";

import { useState } from "react";
import { AlertTriangle, Phone, Flame, Shield, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { getCurrentSessionUser } from "@/lib/supabase-auth";
import { insertStudentEmergencyAlert } from "@/lib/supabase-data";
import type { EmergencyType } from "@/lib/types";

const emergencyOptions: {
  type: EmergencyType;
  label: string;
  description: string;
  icon: typeof AlertTriangle;
  color: string;
}[] = [
  {
    type: "sos",
    label: "SOS Alert",
    description: "Send immediate help request",
    icon: AlertTriangle,
    color: "bg-destructive hover:bg-destructive/90",
  },
  {
    type: "fire",
    label: "Fire Emergency",
    description: "Report fire incident",
    icon: Flame,
    color: "bg-orange-500 hover:bg-orange-600",
  },
  {
    type: "security",
    label: "Security Issue",
    description: "Report security concern",
    icon: Shield,
    color: "bg-amber-500 hover:bg-amber-600",
  },
  {
    type: "medical",
    label: "Medical Emergency",
    description: "Request medical assistance",
    icon: Phone,
    color: "bg-blue-500 hover:bg-blue-600",
  },
];

export function SOSButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [alertSent, setAlertSent] = useState(false);
  const [selectedType, setSelectedType] = useState<EmergencyType | null>(null);
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);

  const handleEmergency = async (type: EmergencyType) => {
    setSendError("");
    setSending(true);
    setSelectedType(type);

    const session = await getCurrentSessionUser();
    if (!session || session.role !== "student") {
      setSendError("Sign in as a student to send an emergency alert.");
      setSending(false);
      setSelectedType(null);
      return;
    }

    const room = session.roomNumber?.trim() || null;

    const result = await insertStudentEmergencyAlert({
      type,
      userName: session.fullName,
      roomNumber: room,
    });

    setSending(false);

    if (!result.ok) {
      setSendError(result.message);
      setSelectedType(null);
      return;
    }

    setAlertSent(true);
    setTimeout(() => {
      setAlertSent(false);
      setSelectedType(null);
      setIsOpen(false);
    }, 3000);
  };

  return (
    <>
      <Button
        onClick={() => {
          setSendError("");
          setIsOpen(true);
        }}
        className="relative bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold px-4 animate-pulse"
        size="sm"
      >
        <AlertTriangle className="h-4 w-4 mr-2" />
        <span className="hidden sm:inline">SOS</span>
      </Button>

      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) {
            setSendError("");
            setAlertSent(false);
            setSelectedType(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Emergency Alert
            </DialogTitle>
            <DialogDescription>
              Select the type of emergency. Wardens are notified immediately in their dashboard.
            </DialogDescription>
          </DialogHeader>

          {sendError ? (
            <p className="text-sm text-destructive rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2">
              {sendError}
            </p>
          ) : null}

          {alertSent && selectedType ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="h-16 w-16 rounded-full bg-success/20 flex items-center justify-center mb-4">
                <AlertTriangle className="h-8 w-8 text-success animate-pulse" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Alert Sent!</h3>
              <p className="text-muted-foreground text-center mt-2">
                {selectedType === "sos" &&
                  "Emergency team has been notified. Stay calm, help is on the way."}
                {selectedType === "fire" &&
                  "Fire emergency reported. Evacuate immediately and wait for assistance."}
                {selectedType === "security" &&
                  "Security team has been alerted. Stay in a safe location."}
                {selectedType === "medical" &&
                  "Medical team is being notified. Stay where you are if safe."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 py-4">
              {emergencyOptions.map((option) => (
                <button
                  key={option.type}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleEmergency(option.type)}
                  className={cn(
                    "flex flex-col items-center justify-center p-4 rounded-lg text-primary-foreground transition-all hover:scale-105 active:scale-95 disabled:opacity-50",
                    option.color
                  )}
                >
                  <option.icon className="h-8 w-8 mb-2" />
                  <span className="font-semibold text-sm">{option.label}</span>
                  <span className="text-xs opacity-90 text-center mt-1">
                    {option.description}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-center">
            <Button
              variant="ghost"
              onClick={() => setIsOpen(false)}
              className="text-muted-foreground"
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
