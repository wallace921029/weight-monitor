import { api } from "@/lib/api";
import { getLanguage } from "@/lib/i18n";

export const getMcpStatus = async () =>
  (await api.get<{ enabled: boolean }>("/mcp-token")).data;

// The token is only ever returned here; the server keeps a hash of it
export const createMcpToken = async () =>
  (await api.post<{ token: string }>("/mcp-token")).data.token;

export const deleteMcpToken = async () => {
  await api.delete("/mcp-token");
};

export const mcpConfig = (token: string) =>
  JSON.stringify(
    {
      mcpServers: {
        qingyu: {
          type: "http",
          url: `${location.origin}/api/mcp`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Accept-Language": getLanguage(),
          },
        },
      },
    },
    null,
    2,
  );
