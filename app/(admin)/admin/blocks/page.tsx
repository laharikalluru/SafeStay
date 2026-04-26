"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Building2, Plus, Pencil, Trash2, Users } from "lucide-react";
import {
  fetchAllBlocks,
  insertBlock,
  updateBlock,
  deleteBlock,
  fetchWardenProfiles,
} from "@/lib/supabase-data";
import type { Block, Profile } from "@/lib/types";

const GENDER_OPTIONS = ["female", "male", "mixed"];

export default function AdminBlocksPage() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [wardens, setWardens] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editBlock, setEditBlock] = useState<Block | null>(null);

  const emptyForm = { name: "", capacity: "", floors: "", gender: "female", wardenId: "none" };
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const [b, w] = await Promise.all([fetchAllBlocks(), fetchWardenProfiles()]);
      setBlocks(b);
      setWardens(w);
      setLoading(false);
    };
    void load();
  }, []);

  const openAddForm = () => {
    setEditBlock(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (block: Block) => {
    setEditBlock(block);
    setForm({
      name: block.name,
      capacity: block.capacity?.toString() ?? "",
      floors: block.floors?.toString() ?? "",
      gender: block.gender,
      wardenId: block.wardenId ?? "none",
    });
    setError("");
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setError("Block name is required."); return; }
    setSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      capacity: form.capacity ? Number(form.capacity) : undefined,
      floors: form.floors ? Number(form.floors) : undefined,
      gender: form.gender,
      wardenId: form.wardenId && form.wardenId !== "none" ? form.wardenId : undefined,
    };

    let result: { ok: true; id?: string } | { ok: false; message: string };
    if (editBlock) {
      result = await updateBlock(editBlock.id, payload);
    } else {
      result = await insertBlock(payload);
    }

    setSaving(false);
    if (!result.ok) { setError(result.message); return; }

    const updated = await fetchAllBlocks();
    setBlocks(updated);
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    const result = await deleteBlock(id);
    if (result.ok) setBlocks((prev) => prev.filter((b) => b.id !== id));
    setDeleteId(null);
  };

  return (
    <div className="min-h-screen">
      <AdminHeader title="Block Management" subtitle="Manage hostel blocks and warden assignments" />
      <div className="p-4 lg:p-6 space-y-4">
        <div className="flex justify-end">
          <Button onClick={openAddForm} className="gap-2">
            <Plus className="h-4 w-4" /> Add Block
          </Button>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : blocks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Building2 className="h-12 w-12 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground">No blocks yet. Add your first hostel block.</p>
              <Button onClick={openAddForm} className="mt-4 gap-2">
                <Plus className="h-4 w-4" /> Add Block
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {blocks.map((block) => (
              <Card key={block.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base">{block.name}</CardTitle>
                      <CardDescription>
                        <Badge variant="outline" className="mt-1 capitalize">{block.gender}</Badge>
                      </CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditForm(block)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteId(block.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-muted-foreground">Capacity</div>
                    <div className="font-medium">{block.capacity ?? "—"}</div>
                    <div className="text-muted-foreground">Floors</div>
                    <div className="font-medium">{block.floors ?? "—"}</div>
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      {block.wardenName ? `Warden: ${block.wardenName}` : "No warden assigned"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={(o) => { if (!o) setShowForm(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editBlock ? "Edit Block" : "Add New Block"}</DialogTitle>
            <DialogDescription>Configure hostel block details</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="block-name">Block Name *</Label>
              <Input id="block-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Block A" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="block-capacity">Capacity</Label>
                <Input id="block-capacity" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} placeholder="e.g. 100" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="block-floors">Floors</Label>
                <Input id="block-floors" type="number" value={form.floors} onChange={(e) => setForm({ ...form, floors: e.target.value })} placeholder="e.g. 4" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g} value={g} className="capitalize">{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Assign Warden</Label>
              <Select value={form.wardenId} onValueChange={(v) => setForm({ ...form, wardenId: v })}>
                <SelectTrigger><SelectValue placeholder="Select warden (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {wardens.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : editBlock ? "Save Changes" : "Create Block"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteId} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Block</DialogTitle>
            <DialogDescription>This will delete the block and all associated rooms. This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && void handleDelete(deleteId)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
