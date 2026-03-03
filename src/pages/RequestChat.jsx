import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../components/AuthProvider";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Textarea from "../components/ui/Textarea";

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function RequestChat() {
  const { requestId } = useParams();
  const { user } = useAuth();

  const [reqInfo, setReqInfo] = useState(null); // {id,status,start_date,end_date, items:{title}}
  const [messages, setMessages] = useState([]);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(true);
  const [sending, setSending] = useState(false);

  const [notice, setNotice] = useState(null); // {type:'error'|'success', text}
  const [body, setBody] = useState("");

  const bottomRef = useRef(null);

  const canSend = useMemo(() => {
    return !!user && body.trim().length > 0 && !sending;
  }, [user, body, sending]);

  async function loadRequestInfo() {
    setLoadingInfo(true);
    setNotice(null);

    const { data, error } = await supabase
      .from("borrow_requests")
      .select(
        `
        id,
        status,
        start_date,
        end_date,
        created_at,
        items (
          id,
          title
        )
      `
      )
      .eq("id", requestId)
      .single();

    if (error) {
      setNotice({ type: "error", text: error.message });
      setReqInfo(null);
    } else {
      setReqInfo(data);
    }

    setLoadingInfo(false);
  }

  async function loadMessages({ silent = false } = {}) {
    if (!silent) setLoadingMsgs(true);

    const { data, error } = await supabase
      .from("request_messages")
      .select("id, request_id, sender_id, body, created_at")
      .eq("request_id", requestId)
      .order("created_at", { ascending: true });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setMessages([]);
    } else {
      setMessages(data ?? []);
    }

    if (!silent) setLoadingMsgs(false);
  }

    useEffect(() => {
    loadRequestInfo();
    loadMessages();

    // tandai read saat buka halaman chat
    if (user) {
        supabase.rpc("mark_request_chat_read", { p_request_id: requestId });
    }

    const t = setInterval(() => {
        loadMessages({ silent: true });
    }, 5000);

    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestId, user]);

  // auto scroll ke bawah setiap messages berubah
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function sendMessage(e) {
    e.preventDefault();
    setNotice(null);

    const text = body.trim();
    if (!text) return;
    if (!user) {
      setNotice({ type: "error", text: "Silakan login terlebih dahulu." });
      return;
    }

    setSending(true);
    try {
      const { error } = await supabase.from("request_messages").insert({
        request_id: requestId,
        sender_id: user.id,
        body: text,
      });

      if (error) throw error;

      setBody("");
      await loadMessages({ silent: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }

    await supabase.rpc("mark_request_chat_read", { p_request_id: requestId });
  }


  return (
    <Container className="max-w-3xl">
      <div className="mb-4">
        <Link
          to="/requests"
          className="text-sm font-semibold text-brand-primary hover:underline"
        >
          ← Kembali
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Chat</h1>
        <p className="mt-1 text-sm text-slate-700">
          Koordinasi peminjaman untuk request:{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5">{requestId}</code>
        </p>
      </div>

      {notice ? (
        <div
          className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-green-200 bg-green-50 text-green-700"
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      <Card>
        {loadingInfo ? (
          <p className="text-sm text-slate-700">Loading request info...</p>
        ) : reqInfo ? (
          <div className="mb-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <div className="font-semibold text-slate-900">
              Item: {reqInfo.items?.title ?? "(item)"}
            </div>
            <div className="mt-1 text-slate-700">
              {reqInfo.start_date} → {reqInfo.end_date} • Status:{" "}
              <span className="font-semibold">{reqInfo.status}</span>
            </div>
          </div>
        ) : null}

        <div className="h-[420px] overflow-auto rounded-lg border border-slate-200 bg-white p-3">
          {loadingMsgs ? (
            <p className="text-sm text-slate-700">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-slate-700">
              Belum ada pesan. Mulai chat untuk koordinasi.
            </p>
          ) : (
            <div className="space-y-2">
              {messages.map((m) => {
                const mine = m.sender_id === user?.id;

                return (
                  <div
                    key={m.id}
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl border px-3 py-2 text-sm ${
                        mine
                          ? "border-brand-secondary/30 bg-brand-base/50 text-slate-900"
                          : "border-slate-200 bg-white text-slate-900"
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{m.body}</div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {mine ? "Anda" : "Lawan bicara"} • {formatTime(m.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <form onSubmit={sendMessage} className="mt-3 grid gap-2">
          <div className="text-xs text-slate-500">
            Tips: Enter untuk baris baru. Klik “Kirim” untuk mengirim.
          </div>

          <Textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Tulis pesan..."
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={!canSend} className="min-w-28">
              {sending ? "Mengirim..." : "Kirim"}
            </Button>
          </div>
        </form>
      </Card>

      <div className="mt-4 text-xs text-slate-500">
        Chat ini bersifat log sederhana (tanpa realtime).
      </div>
    </Container>
  );
}