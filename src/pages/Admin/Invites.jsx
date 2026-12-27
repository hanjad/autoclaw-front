import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import SidebarLayout from "../../components/SidebarLayout";
import api from "../../api";

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

// Turn an axios error into something readable
const errMsg = (err, fallback) => {
  console.error(fallback, err);
  if (!err.response) return `Can't reach the API at ${api.defaults.baseURL}`;
  const { status, data } = err.response;
  const detail =
    data?.errors?.email?.[0] ||
    (typeof data?.errors === "string" ? data.errors : "") ||
    data?.message ||
    fallback;
  return `${status}: ${detail}`;
};

const Invites = () => {
  const navigate = useNavigate();
  const [ok, setOk] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [invites, setInvites] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/admin/invites");
      setInvites(res.data.invites);
    } catch (err) {
      toast.error(errMsg(err, "Could not load invites"), { id: "load-invites" });
    }
  }, []);

  useEffect(() => {
    const user = getUser();
    if (!user || user.role !== "admin") {
      navigate("/login");
      return;
    }
    setOk(true);
    load();
  }, [navigate, load]);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post("/api/admin/invites", { email });
      toast.success(
        res.data.existing_user
          ? "Invite sent. They already have an account and will confirm with their password."
          : "Invite sent",
      );
      setEmail("");
      load();
    } catch (err) {
      toast.error(errMsg(err, "Could not send invite"));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id) => {
    try {
      await api.delete(`/api/admin/invites/${id}`);
      setInvites((list) => list.filter((i) => i.id !== id));
      toast.success("Invite revoked");
    } catch (err) {
      toast.error(errMsg(err, "Could not revoke invite"));
    }
  };

  if (!ok) return null;

  return (
    <>
      <SidebarLayout>
      <div className="max-w-2xl space-y-8">
        <section className="space-y-3">
          <h1 className="text-2xl font-semibold">Invite an admin</h1>
          <form onSubmit={send} className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              className="min-w-0 flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold px-4 py-2 text-sm"
            >
              {busy ? "Sending..." : "Send invite"}
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Pending invites</h2>
          {invites.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No pending invites.
            </p>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700 rounded-2xl border border-gray-300 dark:border-gray-700">
              {invites.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <div className="min-w-0 break-words">
                    <p className="font-medium">{i.email}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Expires {new Date(i.expires_at).toLocaleString()}
                      {i.inviter && ` · by ${i.inviter.firstname} ${i.inviter.surname}`}
                    </p>
                  </div>
                  <button
                    onClick={() => revoke(i.id)}
                    className="flex-none text-rose-600 hover:underline"
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      </SidebarLayout>
    </>
  );
};

export default Invites;
