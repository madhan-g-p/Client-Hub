import { useEffect, useRef, useState } from "react";
import { getListProjectMessagesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function useChatMessages(projectId: number, initialMessages: any[]) {
  const [messages, setMessages] = useState(initialMessages);
  const wsRef = useRef<WebSocket | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (!projectId) return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws?projectId=${projectId}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "message") {
        setMessages(prev => [...prev, msg.data]);
        queryClient.invalidateQueries({ queryKey: getListProjectMessagesQueryKey(projectId) });
      }
    };

    ws.onerror = (err) => console.error("WS error", err);

    return () => {
      ws.close();
    };
  }, [projectId, queryClient]);

  return { messages, setMessages };
}
