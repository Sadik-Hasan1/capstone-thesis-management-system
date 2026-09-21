import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./SupervisorDashboard.module.css";

type Message = {
  id: number;
  groupId: string;
  text: string;
  fileName: string;
};

export default function SupervisorChat() {
  const [groupId, setGroupId] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [fileKey, setFileKey] = useState(0);

  const visibleMessages = messages.filter(
    (message) => message.groupId === groupId,
  );

  function addMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!groupId || (!text.trim() && !file)) return;

    setMessages((previous) => [
      ...previous,
      {
        id: Math.max(0, ...previous.map((message) => message.id)) + 1,
        groupId,
        text: text.trim(),
        fileName: file?.name ?? "",
      },
    ]);

    setText("");
    setFile(null);
    setFileKey((previous) => previous + 1);
  }

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div className={styles.reviewField}>
        <label htmlFor="chat-group">Group conversation</label>
        <select
          id="chat-group"
          value={groupId}
          onChange={(event) => {
            setGroupId(event.target.value);
            setText("");
            setFile(null);
            setFileKey((previous) => previous + 1);
          }}
        >
          <option value="">Select a sample group</option>
          <option value="sample-a">Sample group A</option>
          <option value="sample-b">Sample group B</option>
        </select>
      </div>

      <small style={{ color: "var(--su-muted)", lineHeight: 1.5 }}>
        Preview only. Messages are not sent and files are not uploaded. Closing
        chat resets this conversation.
      </small>

      <div
        role="log"
        aria-label="Preview messages"
        aria-live="polite"
        style={{
          height: 200,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          padding: 12,
          border: "1px solid var(--su-border)",
          borderRadius: 12,
        }}
      >
        {visibleMessages.length === 0 ? (
          <p
            style={{
              color: "var(--su-muted)",
              margin: "auto",
              textAlign: "center",
            }}
          >
            {groupId
              ? "No preview messages yet."
              : "Select a group to preview its conversation."}
          </p>
        ) : (
          visibleMessages.map((message) => (
            <article
              key={message.id}
              style={{
                alignSelf: "flex-end",
                maxWidth: "90%",
                padding: 12,
                borderRadius: 12,
                background: "var(--su-glass)",
                border: "1px solid var(--su-border)",
                overflowWrap: "anywhere",
              }}
            >
              <small style={{ color: "var(--su-focus)" }}>You · Preview</small>

              {message.text && (
                <p style={{ margin: "6px 0", whiteSpace: "pre-wrap" }}>
                  {message.text}
                </p>
              )}

              {message.fileName && (
                <p style={{ margin: "6px 0", fontSize: 13 }}>
                  Attachment: {message.fileName} · Not uploaded
                </p>
              )}
            </article>
          ))
        )}
      </div>

      <form className={styles.reviewForm} onSubmit={addMessage}>
        <div className={styles.reviewField}>
          <label htmlFor="chat-message">Message</label>
          <textarea
            id="chat-message"
            rows={3}
            style={{ minHeight: 84 }}
            placeholder="Write a message to the group…"
            value={text}
            disabled={!groupId}
            onChange={(event) => setText(event.target.value)}
          />
        </div>

        <div className={styles.reviewField}>
          <label htmlFor="chat-file">Attachment · Optional</label>
          <input
            key={fileKey}
            id="chat-file"
            type="file"
            disabled={!groupId}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </div>

        <button
          type="submit"
          className={styles.primaryButton}
          disabled={!groupId || (!text.trim() && !file)}
        >
          Add preview message
        </button>
      </form>
    </div>
  );
}
