import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Settings, Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export interface ChatConfig {
  userLoginId: string;
  orgId: string;
  filePaths: string[];
  token: string;
}

interface ConfigPanelProps {
  config: ChatConfig;
  onConfigChange: (config: ChatConfig) => void;
}

export const ConfigPanel = ({ config, onConfigChange }: ConfigPanelProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localConfig, setLocalConfig] = useState(config);
  const [newFilePath, setNewFilePath] = useState("");

  const handleSave = () => {
    onConfigChange(localConfig);
    setIsOpen(false);
    toast.success("Configuration updated successfully");
  };

  const addFilePath = () => {
    if (newFilePath.trim()) {
      setLocalConfig({
        ...localConfig,
        filePaths: [...localConfig.filePaths, newFilePath.trim()],
      });
      setNewFilePath("");
    }
  };

  const removeFilePath = (index: number) => {
    setLocalConfig({
      ...localConfig,
      filePaths: localConfig.filePaths.filter((_, i) => i !== index),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" className="rounded-full">
          <Settings className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chat Configuration</DialogTitle>
          <DialogDescription>
            Configure your API parameters and file paths
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="userLoginId">User Login ID</Label>
            <Input
              id="userLoginId"
              value={localConfig.userLoginId}
              onChange={(e) =>
                setLocalConfig({ ...localConfig, userLoginId: e.target.value })
              }
              placeholder="Enter your user login ID"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="orgId">Organization ID</Label>
            <Input
              id="orgId"
              value={localConfig.orgId}
              onChange={(e) =>
                setLocalConfig({ ...localConfig, orgId: e.target.value })
              }
              placeholder="Enter your organization ID"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="token">Authentication Token</Label>
            <Input
              id="token"
              type="password"
              value={localConfig.token}
              onChange={(e) =>
                setLocalConfig({ ...localConfig, token: e.target.value })
              }
              placeholder="Enter your authentication token"
            />
          </div>

          <div className="space-y-3">
            <Label>File Paths</Label>
            <div className="flex gap-2">
              <Input
                value={newFilePath}
                onChange={(e) => setNewFilePath(e.target.value)}
                placeholder="Enter file path (e.g., user_id/files/dataset.csv)"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addFilePath();
                  }
                }}
              />
              <Button onClick={addFilePath} size="icon" variant="secondary">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2">
              {localConfig.filePaths.map((path, index) => (
                <Card key={index} className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-mono flex-1 truncate">
                      {path}
                    </span>
                    <Button
                      onClick={() => removeFilePath(index)}
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 flex-shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))}

              {localConfig.filePaths.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No file paths added yet. Add a file path above.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Configuration</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
