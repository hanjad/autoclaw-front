import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api";
import { setAuth } from "../authStorage";

const inputCls =
  "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

const AcceptInvite = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading"); // loading | valid | invalid
  const [checkedToken, setCheckedToken] = useState(null);
  const [email, setEmail] = useState("");
  const [existing, setExisting] = useState(false); // the invited person already has an account
  const [errors, setErrors] = useState({});
  const [responseError, setResponseError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    firstname: "",
    surname: "",
    phone: "",
    password: "",
    password_confirmation: "",
  });

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };
    api
      .get(`/api/admin/invites/check/${encodeURIComponent(token)}`)
      .then((res) => {
        if (!active) return;
        setEmail(res.data.email);
        setExisting(Boolean(res.data.existing_user));
        setCheckedToken(token);
        setStatus("valid");
      })
      .catch(() => {
        if (!active) return;
        setCheckedToken(token);
        setStatus("invalid");
      });
    return () => {
      active = false;
    };
  }, [token]);

  const onChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setResponseError("");
    try {
      // Someone with an account only confirms their password; a new person fills in the whole form
      const res = await api.post(
        "/api/admin/invites/accept",
        existing ? { token, password: form.password } : { token, ...form },
      );

      const authToken = res?.data?.token;
      const user = res?.data?.user;
      if (
        typeof authToken !== "string" ||
        authToken.trim() === "" ||
        !user ||
        typeof user !== "object" ||
        user.role !== "admin"
      ) {
        setResponseError(
          "The invite could not be completed because the server returned invalid account data."
        );
        return;
      }

      if (!setAuth(authToken, user)) {
        setResponseError("Could not save your login credentials on this device.");
        return;
      }
      toast.success(existing ? "You are now an admin" : "Admin account created");
      navigate("/admin/dashboard");
    } catch (err) {
      const data = err.response?.data;
      if (err.response?.status === 422) setErrors(data.errors || {});
      else toast.error(data?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  if (!token || status === "invalid") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-2 px-4 text-center">
        <h1 className="text-2xl font-semibold">Invite not valid</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          This link is invalid, expired, or already used. Ask an admin to send
          you a new one.
        </p>
      </div>
    );
  }

  if (status === "loading" || checkedToken !== token) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">
        Checking invite...
      </div>
    );
  }

  const fields = existing
    ? [{ name: "password", label: "Your current password", type: "password" }]
    : [
        { name: "firstname", label: "First name", type: "text" },
        { name: "surname", label: "Surname", type: "text" },
        { name: "phone", label: "Phone", type: "tel" },
        { name: "password", label: "Password", type: "password" },
        { name: "password_confirmation", label: "Confirm password", type: "password" },
      ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md space-y-4 rounded-3xl border-2 border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm"
      >
        <div>
          <h1 className="text-2xl font-semibold">Accept admin invite</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            {existing ? "Confirm with your password to make" : "Setting up the admin account for"}{" "}
            <span className="font-medium">{email}</span>
            {existing && " an admin"}
          </p>
        </div>

        {responseError && (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-sm text-rose-700 dark:text-rose-300"
          >
            {responseError}
          </p>
        )}

        {fields.map(({ name, label, type }) => (
          <div key={name}>
            <label htmlFor={name} className="mb-1 block text-sm font-medium">
              {label}
            </label>
            <input
              id={name}
              name={name}
              type={type}
              value={form[name]}
              onChange={onChange}
              required
              className={inputCls}
            />
            {errors[name] && (
              <p className="mt-1 text-xs text-rose-600">{errors[name][0]}</p>
            )}
          </div>
        ))}

        {!existing && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Password: 8+ characters with upper and lower case, a number and one of
            @$!%*?&
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2"
        >
          {busy ? "Working..." : existing ? "Become an admin" : "Create admin account"}
        </button>
      </form>
    </div>
  );
};

export default AcceptInvite;
