import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

import Container from "../components/ui/container";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

function shortId(id) {
  if (!id) return "-";
  return `${id.slice(0, 6)}...${id.slice(-4)}`;
}

export default function AdminReports() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // {type,text}
  const [actionId, setActionId] = useState(null);

  // reporter_id -> full_name
  const [nameMap, setNameMap] = useState({});

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [selectedReportId, setSelectedReportId] = useState(null);

  async function load() {
    setLoading(true);
    setNotice(null);

    const { data, error } = await supabase
      .from("reports")
      .select(
        `
        id,
        reporter_id,
        target_type,
        item_id,
        reason,
        details,
        status,
        created_at,
        items ( id, title )
      `,
      )
      .eq("status", "open")
      .order("created_at", { ascending: false });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setRows([]);
      setNameMap({});
      setLoading(false);
      return;
    }

    const open = data ?? [];
    setRows(open);

    // ambil nama reporter
    const ids = [...new Set(open.map((r) => r.reporter_id).filter(Boolean))];
    if (ids.length > 0) {
      const { data: names, error: nErr } = await supabase.rpc("get_public_profiles", {
        p_ids: ids,
      });
      if (!nErr) {
        const map = {};
        (names ?? []).forEach((p) => (map[p.id] = p.full_name || "(tanpa nama)"));
        setNameMap(map);
      } else {
        setNameMap({});
      }
    } else {
      setNameMap({});
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openResolveModal(reportId) {
    setSelectedReportId(reportId);
    setNoteText("");
    setNoteOpen(true);
  }

  async function confirmResolve() {
    if (!selectedReportId) return;

    setActionId(selectedReportId);
    setNotice(null);

    const { error } = await supabase.rpc("resolve_report", {
      p_report_id: selectedReportId,
      p_admin_note: noteText.trim() ? noteText.trim() : null,
    });

    if (error) {
      setNotice({ type: "error", text: error.message });
      setActionId(null);
      return;
    }

    setNotice({ type: "success", text: "Report ditandai resolved." });
    setNoteOpen(false);
    setSelectedReportId(null);
    setNoteText("");
    await load();
    setActionId(null);
  }

  return (
    <Container>
      <div className="mb-4">
        <Link to="/admin" className="text-sm font-semibold text-brand-primary hover:underline">
          ← Kembali ke Admin Dashboard
        </Link>
      </div>

      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-brand-primary">Reports</h1>
        <p className="mt-1 text-sm text-slate-700">Daftar laporan yang masih open.</p>
      </div>

      {notice ? <div className={`mb-4 rounded-lg border px-3 py-2 text-sm ${notice.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>{notice.text}</div> : null}

      {loading ? <p className="text-sm text-slate-700">Loading...</p> : null}

      <div className="grid gap-3">
        {rows.map((r) => (
          <Card key={r.id} className="bg-white">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-slate-900">{r.items?.title ?? "(item)"}</div>

                <div className="mt-1 text-xs text-slate-500">
                  item_id:{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5" title={r.item_id}>
                    {shortId(r.item_id)}
                  </code>
                </div>

                <div className="mt-3 text-sm text-slate-700">
                  <span className="font-semibold">Reason:</span> {r.reason}
                </div>

                {r.details ? (
                  <div className="mt-2 text-sm text-slate-700">
                    <span className="font-semibold">Details:</span> {r.details}
                  </div>
                ) : null}

                <div className="mt-3 text-xs text-slate-500">
                  Reporter: <span className="font-semibold text-slate-900">{nameMap[r.reporter_id] ?? r.reporter_id}</span>
                </div>
              </div>

              <Button variant="secondary" disabled={actionId === r.id} onClick={() => openResolveModal(r.id)}>
                {actionId === r.id ? "Memproses..." : "Resolve"}
              </Button>
            </div>
          </Card>
        ))}
        {noteOpen ? (
          <div className="fixed inset-0 z-[3000]">
            {/* backdrop */}
            <div className="absolute inset-0 bg-black/50" onClick={() => setNoteOpen(false)} />

            {/* modal */}
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
                <div className="border-b border-slate-200 p-4">
                  <div className="text-lg font-extrabold text-slate-900">Resolve Report</div>
                  <div className="mt-1 text-sm text-slate-600">Tulis catatan admin (opsional), lalu konfirmasi.</div>
                </div>

                <div className="p-4">
                  <label className="text-sm font-bold text-slate-800">
                    Admin note <span className="text-slate-500">(opsional)</span>
                  </label>

                  <textarea
                    rows={4}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-primary/20"
                    placeholder="Contoh: Item dinonaktifkan karena deskripsi tidak sesuai..."
                  />

                  <div className="mt-4 flex justify-end gap-2">
                    <button type="button" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50" onClick={() => setNoteOpen(false)} disabled={actionId === selectedReportId}>
                      Batal
                    </button>

                    <button type="button" className="rounded-lg bg-brand-secondary px-4 py-2 text-sm font-extrabold text-brand-base hover:brightness-95 disabled:opacity-60" onClick={confirmResolve} disabled={actionId === selectedReportId}>
                      {actionId === selectedReportId ? "Memproses..." : "Konfirmasi Resolve"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {!loading && rows.length === 0 ? (
          <Card className="bg-white">
            <p className="text-sm text-slate-700">Tidak ada report open.</p>
          </Card>
        ) : null}
      </div>
    </Container>
  );
}
