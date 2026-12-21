import type { ApiResponse } from "@/lib/api/response";

/** Call one of our API routes from the browser and return its data. */
export const callApi = async <T>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown
): Promise<T> => {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !payload?.data) {
    throw new Error(payload?.error?.message ?? "The server could not be reached.");
  }
  return payload.data;
};
