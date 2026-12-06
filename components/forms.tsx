"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Trash2 } from "lucide-react";
export function Form({
  children,
  action,
  kind = "",
  id = "",
  label = "Save entry",
  className = "",
}: {
  children?: React.ReactNode;
  action: string;
  kind?: string;
  id?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className={"form " + className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (action === "save" && id && !confirm("Save changes to this entry?"))
          return;
        if (
          action === "delete" &&
          !confirm("Delete this entry and its linked history?")
        )
          return;
        setBusy(true);
        setError("");
        const data = new FormData(e.currentTarget);
        data.set("action", action);
        data.set("kind", kind);
        data.set("id", id);
        try {
          const res = await fetch("/api/action", {
            method: "POST",
            body: data,
          });
          const json = await res.json();
          if (!res.ok) {
            setError(json.error);
            return;
          }
          router.push(
            "/?view=" +
              encodeURIComponent(json.view) +
              "&saved=" +
              encodeURIComponent(action) +
              (json.day ? "&day=" + encodeURIComponent(json.day) : ""),
          );
          router.refresh();
        } catch {
          setError("Connection interrupted. Please try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className={
          action === "delete"
            ? "delete"
            : action === "logout"
              ? "secondary"
              : "primary"
        }
      >
        {action === "delete" && <Trash2 size={14} />} {busy ? "Saving…" : label}
        {["register", "login"].includes(action) && <ArrowUpRight size={17} />}
      </button>
    </form>
  );
}
