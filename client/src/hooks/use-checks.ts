import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type CheckInput, type CheckResponse } from "@shared/routes";
import { type Check } from "@shared/schema";

// Check names (batch or single)
export function useCheckNames() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: CheckInput) => {
      // Validate input using shared schema before sending
      const validated = api.checks.create.input.parse(data);
      
      const res = await fetch(api.checks.create.path, {
        method: api.checks.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.checks.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to check names");
      }

      const responseData = await res.json();
      return api.checks.create.responses[200].parse(responseData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.checks.history.path] });
    },
  });
}

// Get check history
export function useCheckHistory() {
  return useQuery({
    queryKey: [api.checks.history.path],
    queryFn: async () => {
      const res = await fetch(api.checks.history.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch history");
      return api.checks.history.responses[200].parse(await res.json());
    },
  });
}

// Get specific check result (for sharing)
export function useCheckResult(id: string) {
  return useQuery({
    queryKey: ["/api/checks", id],
    queryFn: async () => {
      // Note: This endpoint is defined manually in server/routes.ts, not in shared/routes currently
      // It returns the stored Check object
      const res = await fetch(`/api/checks/${id}`, { credentials: "include" });
      if (res.status === 404) throw new Error("Result not found");
      if (res.status === 410) throw new Error("This result link has expired (24h limit)");
      if (!res.ok) throw new Error("Failed to fetch result");
      
      return await res.json() as Check;
    },
    enabled: !!id && !isNaN(Number(id)),
    retry: false,
  });
}
