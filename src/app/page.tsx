"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

type IconType = "emoji" | "external" | "none";

export default function Home() {
  const [token, setToken] = useState("");
  const [creating, setCreating] = useState(false);

  // Create Page state
  const [pageTitle, setPageTitle] = useState("Notion Studio Page");
  const [workspace, setWorkspace] = useState(true);
  const [parentPageId, setParentPageId] = useState("");
  const [iconType, setIconType] = useState<IconType>("none");
  const [iconValue, setIconValue] = useState("");

  // Database Entry state
  const [databaseId, setDatabaseId] = useState("");
  const [entryTitle, setEntryTitle] = useState("");
  const [schema, setSchema] = useState<Record<string, any> | null>(null);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, any>>({});

  const iconPayload = useMemo(() => {
    if (iconType === "emoji" && iconValue) return { type: "emoji", value: iconValue };
    if (iconType === "external" && iconValue) return { type: "external", value: iconValue };
    return undefined;
  }, [iconType, iconValue]);

  async function createPage() {
    if (!token) return toast.error("Add your Notion token first");
    setCreating(true);
    try {
      const res = await fetch("/api/notion/create-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, title: pageTitle, workspace, parentPageId: workspace ? undefined : parentPageId, icon: iconPayload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create page");
      toast.success("Page created");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCreating(false);
    }
  }

  // Auto-load schema when token and databaseId are present
  useEffect(() => {
    if (!token || !databaseId) {
      setSchema(null);
      setEnabled({});
      setValues({});
      return;
    }
    
    const id = setTimeout(async () => {
      try {
        const res = await fetch("/api/notion/get-database-schema", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, databaseId }),
        });
        const data = await res.json();
        
        if (!res.ok) {
          throw new Error(data.error || "Failed to load schema");
        }
        
        setSchema(data.schema);
        // Initialize enabled flags to false
        const flags: Record<string, boolean> = {};
        Object.keys(data.schema || {}).forEach((k) => (flags[k] = false));
        setEnabled(flags);
        setValues({});
        
      } catch (e: any) {
        setSchema(null);
        toast.error(`Schema load failed: ${e.message}`);
      }
    }, 400);
    
    return () => clearTimeout(id);
  }, [token, databaseId]);

  async function createEntry() {
    if (!token || !databaseId) {
      return toast.error("Token and Database ID are required");
    }
    
    setCreating(true);
    try {
      // Collect only enabled values
      const selectedValues: Record<string, any> = {};
      Object.entries(values).forEach(([key, value]) => {
        if (enabled[key] && value !== undefined && value !== '') {
          selectedValues[key] = value;
        }
      });

      const res = await fetch("/api/notion/create-database-entry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          databaseId,
          values: selectedValues,
          title: entryTitle || undefined,
          icon: iconPayload,
        }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
      }

      toast.success("Database entry created successfully!");
      
      // Clear form
      setValues({});
      setEntryTitle("");
      setEnabled({});
      
    } catch (error: any) {
      console.error("Entry creation failed:", error);
      toast.error(`Failed to create entry: ${error.message}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-zinc-100 p-6 text-zinc-900">
      <div className="mx-auto max-w-4xl">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-6 text-3xl font-bold"
        >
          Notion Studio
        </motion.h1>

        <Card className="p-4 mb-6">
          <div className="grid gap-2">
            <Label htmlFor="token">Notion Read/Write Token</Label>
            <Input
              id="token"
              placeholder="secret_..."
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <p className="text-sm text-zinc-500">Your token is only used in your browser to call the API routes of this local app.</p>
          </div>
        </Card>

        <Tabs defaultValue="page" className="w-full">
          <TabsList>
            <TabsTrigger value="page">Create Page</TabsTrigger>
            <TabsTrigger value="db">Database Entry</TabsTrigger>
          </TabsList>

          <TabsContent value="page">
            <Card className="p-4 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} />
              </div>

              <div className="grid gap-2">
                <Label>Parent</Label>
                <div className="flex gap-2">
                  <Button variant={workspace ? "default" : "secondary"} type="button" onClick={() => setWorkspace(true)}>
                    Workspace
                  </Button>
                  <Button variant={!workspace ? "default" : "secondary"} type="button" onClick={() => setWorkspace(false)}>
                    Page ID
                  </Button>
                </div>
                {!workspace && (
                  <Input placeholder="Parent Page ID" value={parentPageId} onChange={(e) => setParentPageId(e.target.value)} />
                )}
              </div>

              <div className="grid gap-2">
                <Label>Icon</Label>
                <div className="flex gap-2">
                  <Button variant={iconType === "none" ? "default" : "secondary"} onClick={() => setIconType("none")}>None</Button>
                  <Button variant={iconType === "emoji" ? "default" : "secondary"} onClick={() => setIconType("emoji")}>Emoji</Button>
                  <Button variant={iconType === "external" ? "default" : "secondary"} onClick={() => setIconType("external")}>External URL</Button>
                </div>
                {iconType !== "none" && (
                  <Input placeholder={iconType === "emoji" ? "e.g. 🚀" : "https://..."} value={iconValue} onChange={(e) => setIconValue(e.target.value)} />
                )}
              </div>

              <div className="flex justify-end">
                <Button onClick={createPage} disabled={creating}>Create Page</Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="db">
            <Card className="p-4 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="dbid">Database</Label>
                <Input id="dbid" placeholder="Paste Database URL or ID" value={databaseId} onChange={(e) => setDatabaseId(e.target.value)} />
                <p className="text-xs text-zinc-500">Schema loads automatically when token and database are set.</p>
              </div>



              <div className="grid gap-2">
                <Label htmlFor="entryTitle">Entry Title</Label>
                <Input id="entryTitle" placeholder="Optional entry title" value={entryTitle} onChange={(e) => setEntryTitle(e.target.value)} />
              </div>

              {schema && (
                <div className="grid gap-4">
                  <h3 className="text-sm font-medium">Properties</h3>
                  {Object.entries(schema).map(([name, prop]) => (
                    <div key={name} className="grid gap-1 border rounded-md p-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!enabled[name]}
                          onChange={(e) => setEnabled((prev) => ({ ...prev, [name]: e.target.checked }))}
                        />
                        <Label className="capitalize">
                          {name} <span className="text-xs text-zinc-500">({prop.type})</span>
                        </Label>
                      </div>
                      {enabled[name] && (
                        <div>
                          {prop.type === "title" || prop.type === "rich_text" || prop.type === "url" || prop.type === "email" || prop.type === "phone_number" ? (
                            <Input value={values[name] ?? ""} onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.value }))} />
                          ) : prop.type === "number" ? (
                            <Input type="number" value={values[name] ?? ""} onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.value }))} />
                          ) : prop.type === "checkbox" ? (
                            <div className="flex items-center gap-2">
                              <input type="checkbox" checked={!!values[name]} onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.checked }))} />
                              <span className="text-sm text-zinc-600">Checked</span>
                            </div>
                          ) : prop.type === "multi_select" ? (
                            <Textarea placeholder="comma,separated,tags" value={values[name] ?? ""} onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.value }))} />
                          ) : prop.type === "date" ? (
                            <Input type="date" value={values[name] ?? ""} onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.value }))} />
                          ) : prop.type === "select" ? (
                            <select
                              className="h-10 rounded-md border px-3 text-sm bg-white"
                              value={values[name] ?? ""}
                              onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.value }))}
                            >
                              <option value="">Select…</option>
                              {(prop?.select?.options || []).map((opt: any) => (
                                <option key={opt.id} value={opt.name}>{opt.name}</option>
                              ))}
                            </select>
                          ) : prop.type === "status" ? (
                            <select
                              className="h-10 rounded-md border px-3 text-sm bg-white"
                              value={values[name] ?? ""}
                              onChange={(e) => setValues((p) => ({ ...p, [name]: e.target.value }))}
                            >
                              <option value="">Select…</option>
                              {(prop?.status?.options || []).map((opt: any) => (
                                <option key={opt.id} value={opt.name}>{opt.name}</option>
                              ))}
                            </select>
                          ) : (
                            <Input disabled placeholder={`Unsupported type: ${prop.type}`} />
                          )}
                          {prop.type === "multi_select" && Array.isArray(prop?.multi_select?.options) && (
                            <p className="mt-1 text-xs text-zinc-500">Available: {(prop.multi_select.options || []).map((o: any) => o.name).join(", ")}</p>
                          )}
                          {prop.type === "status" && Array.isArray(prop?.status?.options) && (
                            <p className="mt-1 text-xs text-zinc-500">Statuses: {(prop.status.options || []).map((o: any) => o.name).join(", ")}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-2">
                <Label>Icon (optional)</Label>
                <div className="flex gap-2">
                  <Button variant={iconType === "none" ? "default" : "secondary"} onClick={() => setIconType("none")}>None</Button>
                  <Button variant={iconType === "emoji" ? "default" : "secondary"} onClick={() => setIconType("emoji")}>Emoji</Button>
                  <Button variant={iconType === "external" ? "default" : "secondary"} onClick={() => setIconType("external")}>External URL</Button>
                </div>
                {iconType !== "none" && (
                  <Input placeholder={iconType === "emoji" ? "e.g. ✅" : "https://..."} value={iconValue} onChange={(e) => setIconValue(e.target.value)} />
                )}
              </div>

              <div className="flex justify-end">
                <Button onClick={createEntry} disabled={creating || !schema}>Create Entry</Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
