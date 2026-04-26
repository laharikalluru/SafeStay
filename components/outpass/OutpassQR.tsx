"use client";

import { useRef } from "react";
import QRCode from "react-qr-code";
import { Shield, Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Outpass } from "@/lib/types";

interface OutpassQRProps {
  outpass: Outpass;
}

export function OutpassQR({ outpass }: OutpassQRProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const qrPayload = JSON.stringify({
    outpass_id: outpass.id,
    student_name: outpass.userName,
    destination: outpass.destination,
    from_date: outpass.departureDate.toISOString().split("T")[0],
    to_date: outpass.returnDate.toISOString().split("T")[0],
    approved_by: outpass.approvedBy ?? "—",
  });

  const handlePrint = () => {
    if (!cardRef.current) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Outpass QR — ${outpass.userName}</title>
          <style>
            body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #fff; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>${cardRef.current.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  return (
    <div className="space-y-4">
      {/* QR Card */}
      <div ref={cardRef} className="bg-white rounded-xl border-2 border-gray-200 p-6 max-w-xs mx-auto text-gray-900">
        {/* Header */}
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-sm">SafeStay Outpass</p>
            <p className="text-xs text-gray-500">Women Hostel Management</p>
          </div>
        </div>

        {/* QR Code */}
        <div className="flex justify-center mb-4">
          <div className="p-2 bg-white border rounded-lg">
            <QRCode value={qrPayload} size={140} />
          </div>
        </div>

        {/* Student Details */}
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Student</span>
            <span className="font-medium">{outpass.userName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Room</span>
            <span className="font-medium">{outpass.roomNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Destination</span>
            <span className="font-medium text-right max-w-[140px] truncate">{outpass.destination}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Departure</span>
            <span className="font-medium">
              {outpass.departureDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Return</span>
            <span className="font-medium">
              {outpass.returnDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Approved By</span>
            <span className="font-medium">{outpass.approvedBy ?? "—"}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-400">ID: {outpass.id.slice(0, 8).toUpperCase()}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Valid pass — carry this during leave
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 justify-center">
        <Button variant="outline" size="sm" className="gap-2" onClick={handlePrint}>
          <Printer className="h-3.5 w-3.5" />
          Print
        </Button>
      </div>
    </div>
  );
}
