import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { getMyGroup } from "./lib/groups";
import dashboardStyles from "./StudentDashboard.module.css";
import styles from "./GroupChatPanel.module.css";

type Message = {
  id: number;
  sender_name: string;
  sender_role: string;
  content: string | null;
  file_url: string | null;
  created_at: string;
};

type Props = {
  accessToken: string;
  onClose: () => void;
};

function isMessage(value: unknown): value is Message {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;

  return (
    typeof message.id === "number" &&
    typeof message.sender_name === "string" &&
    typeof message.sender_role === "string" &&
    (message.content === null || typeof message.content === "string") &&
    (message.file_url === null || typeof message.file_url === "string") &&
    typeof message.created_at === "string"
  );
}

function safeFileUrl(path: string, base: string): string | null {
  try {
    const url = new URL(path, `${base.replace(/\/+$/, "")}/`);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export default function GroupChatPanel({ accessToken, onClose }: Props) {
  const [groupId, setGroupId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [refresh, setRefresh] = useState(0);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  useEffect(() => {
    const controller = new AbortController();

    async function loadChat() {
      setStatus("loading");

      try {
        const group = await getMyGroup(accessToken, controller.signal);

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error("API address is missing");
        }

        const response = await fetch(
          `${baseUrl.replace(/\/+$/, "")}/groups/${group.id}/messages`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) throw new Error("Could not load messages");

        const result: unknown = await response.json();

        if (!Array.isArray(result) || !result.every(isMessage)) {
          throw new Error("Unexpected message response");
        }

        if (!controller.signal.aborted) {
          setGroupId(group.id);
          setMessages(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void loadChat();
    return () => controller.abort();
  }, [accessToken, baseUrl, refresh]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendError("");

    if (!draft.trim() && !file) {
      setSendError("Write a message or attach a file.");
      return;
    }

    if (groupId === null || typeof baseUrl !== "string" || !baseUrl.trim()) {
      setSendError("Chat is not available right now.");
      return;
    }

    const body = new FormData();
    if (draft.trim()) body.append("content", draft.trim());
    if (file) body.append("file", file);

    setSending(true);

    try {
      const response = await fetch(
        `${baseUrl.replace(/\/+$/, "")}/groups/${groupId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body,
        },
      );

      if (!response.ok) {
        let detail = "";

        try {
          const result: unknown = await response.json();
          if (
            typeof result === "object" &&
            result !== null &&
            "detail" in result &&
            typeof result.detail === "string"
          ) {
            detail = result.detail;
          }
        } catch {
          // Use the fallback message for a non-JSON response.
        }

        throw new Error(detail || "Message could not be sent.");
      }

      const result: unknown = await response.json();

      if (!isMessage(result)) {
        throw new Error("The server returned an unexpected message.");
      }

      setMessages((previous) => [...previous, result]);
      setDraft("");
      setFile(null);
      setFileKey((value) => value + 1);
    } catch (cause) {
      setSendError(
        cause instanceof Error ? cause.message : "Message could not be sent.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      className={dashboardStyles.chatPanel}
      aria-labelledby="chat-panel-title"
    >
      <div className={dashboardStyles.chatHeader}>
        <div>
          <h2 id="chat-panel-title">Group chat</h2>
          <p>Conversation with your group and supervisor</p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => setRefresh((value) => value + 1)}
            disabled={status === "loading"}
            aria-label="Refresh messages"
            title="Refresh messages"
          >
            ↻
          </button>

          <button
            type="button"
            className={dashboardStyles.chatCloseButton}
            onClick={onClose}
            aria-label="Close chat"
            title="Close chat"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6 18 18M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div className={styles.messages} ref={listRef}>
        {status === "loading" && (
          <p className={styles.info} role="status">
            Loading messages…
          </p>
        )}

        {status === "error" && (
          <p className={styles.info} role="alert">
            Conversation couldn’t be loaded. Try Refresh.
          </p>
        )}

        {status === "ready" && messages.length === 0 && (
          <p className={styles.info}>
            No messages yet. Start the group conversation below.
          </p>
        )}

        {status === "ready" &&
          messages.map((message) => {
            const fileUrl =
              message.file_url && typeof baseUrl === "string"
                ? safeFileUrl(message.file_url, baseUrl)
                : null;

            const created = new Date(message.created_at);
            const time = !Number.isNaN(created.getTime())
              ? new Intl.DateTimeFormat(undefined, {
                  hour: "numeric",
                  minute: "2-digit",
                }).format(created)
              : "";

            return (
              <div className={styles.message} key={message.id}>
                <div className={styles.messageMeta}>
                  <strong>{message.sender_name}</strong>
                  <span>{message.sender_role}</span>
                  {time && <time dateTime={message.created_at}>{time}</time>}
                </div>

                {message.content && <p>{message.content}</p>}

                {fileUrl && (
                  <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                    Open attachment ↗
                  </a>
                )}
              </div>
            );
          })}
      </div>

      <form
        className={styles.composer}
        onSubmit={(event) => void sendMessage(event)}
      >
        {file && <span className={styles.fileName}>{file.name}</span>}

        <div className={styles.composeRow}>
          <label className={styles.attach} title="Attach file">
            <span aria-hidden="true">＋</span>
            <span className={styles.srOnly}>Attach file</span>
            <input
              key={fileKey}
              type="file"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              disabled={status !== "ready" || sending}
            />
          </label>

          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Write a message…"
            aria-label="Write a message"
            disabled={status !== "ready" || sending}
          />

          <button
            type="submit"
            className={styles.sendButton}
            disabled={status !== "ready" || sending}
          >
            {sending ? "…" : "Send"}
          </button>
        </div>

        {sendError && (
          <p className={styles.error} role="alert">
            {sendError}
          </p>
        )}
      </form>
    </section>
  );
}
