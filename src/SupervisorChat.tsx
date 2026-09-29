import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";
import { safeSupervisorFileUrl, supervisorRequest } from "./lib/supervisorApi";

type Group = { id: number; name: string | null };
type Message = {
  id: number; group_id: number; sender_id: number; sender_name: string;
  sender_role: string; content: string | null; file_url: string | null; created_at: string;
};

export default function SupervisorChat({ accessToken }: { accessToken: string }) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadGroups() {
      try {
        const result = await supervisorRequest<Group[]>("/supervisors/me/groups", accessToken, {
          signal: controller.signal,
        });
        if (!Array.isArray(result)) throw new Error("Unexpected group list.");
        if (!controller.signal.aborted) {
          setGroups(result);
          setGroupId((previous) =>
            result.some((group) => String(group.id) === previous)
              ? previous : String(result[0]?.id ?? ""));
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load groups.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadGroups();
    return () => controller.abort();
  }, [accessToken]);

  useEffect(() => {
    if (!groupId) { setMessages([]); return; }
    const controller = new AbortController();
    setLoading(true); setError("");
    async function loadMessages() {
      try {
        const result = await supervisorRequest<Message[]>(`/groups/${groupId}/messages`, accessToken, {
          signal: controller.signal,
        });
        if (!Array.isArray(result)) throw new Error("Unexpected message list.");
        if (!controller.signal.aborted) setMessages(result);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load messages.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadMessages();
    return () => controller.abort();
  }, [groupId, accessToken, refresh]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupId || (!text.trim() && !file) || sending) return;
    const data = new FormData();
    if (text.trim()) data.append("content", text.trim());
    if (file) data.append("file", file);
    setSending(true); setError("");
    try {
      await supervisorRequest<Message>(`/groups/${groupId}/messages`, accessToken, {
        method: "POST", body: data,
      });
      setText(""); setFile(null); setFileKey((value) => value + 1);
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send message.");
    } finally { setSending(false); }
  }

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div className={styles.reviewField}>
        <label htmlFor="chat-group">Group conversation</label>
        <select id="chat-group" value={groupId} disabled={sending}
          onChange={(event) => { setGroupId(event.target.value); setText(""); setFile(null); }}>
          <option value="">Select an assigned group</option>
          {groups.map((group) => <option key={group.id} value={group.id}>
            {group.name || `Group #${group.id}`}</option>)}
        </select>
      </div>
      {error && <p className={styles.reviewError} role="alert">{error}</p>}
      <div role="log" aria-label="Group messages" aria-live="polite" style={{
        height: 200, overflowY: "auto", display: "flex", flexDirection: "column",
        gap: 12, padding: 12, border: "1px solid var(--su-border)", borderRadius: 12,
      }}>
        {loading ? <p>Loading messages…</p> :
          !groupId ? <p>Select a group to view messages.</p> :
          messages.length === 0 ? <p>No messages yet.</p> :
          messages.map((message) => (
            <article key={message.id} style={{
              maxWidth: "95%", padding: 12, borderRadius: 12,
              background: "var(--su-glass)", border: "1px solid var(--su-border)",
              overflowWrap: "anywhere",
            }}>
              <small style={{ color: "var(--su-focus)" }}>{message.sender_name} · {message.sender_role}</small>
              {message.content && <p style={{ margin: "6px 0", whiteSpace: "pre-wrap" }}>{message.content}</p>}
              {safeSupervisorFileUrl(message.file_url) && (
                <a href={safeSupervisorFileUrl(message.file_url) ?? undefined}
                  target="_blank" rel="noopener noreferrer">Open attachment</a>
              )}
              <small style={{ display: "block", color: "var(--su-muted)" }}>
                {new Date(message.created_at).toLocaleString()}</small>
            </article>
          ))}
      </div>
      <form className={styles.reviewForm} onSubmit={(event) => void send(event)}>
        <div className={styles.reviewField}>
          <label htmlFor="chat-message">Message</label>
          <textarea id="chat-message" rows={3} style={{ minHeight: 84 }}
            placeholder="Write a message to the group…" value={text}
            disabled={!groupId || sending} onChange={(event) => setText(event.target.value)} />
        </div>
        <div className={styles.reviewField}>
          <label htmlFor="chat-file">Attachment · Optional</label>
          <input key={fileKey} id="chat-file" type="file" disabled={!groupId || sending}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </div>
        <button type="submit" className={styles.primaryButton}
          disabled={!groupId || (!text.trim() && !file) || sending}>
          {sending ? "Sending…" : "Send message"}
        </button>
      </form>
    </div>
  );
}
