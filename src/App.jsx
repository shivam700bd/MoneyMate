import { useState, useEffect } from "react";
import "./App.css";
import { supabase } from "./supabase";

function App() {
  const [session, setSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionType, setTransactionType] = useState("Lent");
  const [description, setDescription] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadRecords(userId) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setRecords(data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);

      if (data.session) {
        loadRecords(data.session.user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);

      if (newSession) {
        loadRecords(newSession.user.id);
      } else {
        setRecords([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    let result;

    if (isSignup) {
      result = await supabase.auth.signUp({
        email,
        password,
      });
    } else {
      result = await supabase.auth.signInWithPassword({
        email,
        password,
      });
    }

    if (result.error) {
      setMessage(result.error.message);
    } else if (isSignup && !result.data.session) {
      setMessage("Account created! Please confirm your email, then log in.");
    } else {
      setMessage("Success!");
    }

    setLoading(false);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    }
  }

  async function addRecord(e) {
    e.preventDefault();

    if (!personName.trim() || !amount || Number(amount) <= 0) {
      setMessage("Enter a name and a valid amount.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.from("transactions").insert([
      {
        user_id: session.user.id,
        person_name: personName.trim(),
        amount: Number(amount),
        transaction_type: transactionType,
        description: description.trim(),
      },
    ]);

    if (error) {
      setMessage(error.message);
    } else {
      setPersonName("");
      setAmount("");
      setDescription("");
      setMessage("Transaction added successfully!");
      await loadRecords(session.user.id);
    }

    setLoading(false);
  }

  async function deleteRecord(id) {
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", session.user.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Transaction deleted.");
      await loadRecords(session.user.id);
    }
  }

  const totalLent = records
    .filter((r) => r.transaction_type === "Lent")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  const totalBorrowed = records
    .filter((r) => r.transaction_type === "Borrowed")
    .reduce((sum, r) => sum + Number(r.amount), 0);

  if (!session) {
    return (
      <div style={styles.container}>
        <h1>MoneyMate</h1>
        <p>Money Borrow & Return Manager</p>

        <form onSubmit={handleAuth} style={styles.form}>
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={styles.input}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={styles.input}
          />

          <button type="submit" disabled={loading} style={styles.button}>
            {loading
              ? "Please wait..."
              : isSignup
              ? "Create Account"
              : "Login"}
          </button>
        </form>

        <p>{message}</p>

        <button
          onClick={() => {
            setIsSignup(!isSignup);
            setMessage("");
          }}
          style={styles.linkButton}
        >
          {isSignup
            ? "Already have an account? Login"
            : "New user? Create an account"}
        </button>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h1>MoneyMate</h1>
      <p>Money Borrow & Return Manager</p>

      <button onClick={handleLogout} style={styles.logout}>
        Logout
      </button>

      <h2>My Dashboard</h2>

      <div style={styles.summary}>
        <div style={styles.card}>
          <h3>Total Lent</h3>
          <h2>₹{totalLent.toFixed(2)}</h2>
        </div>

        <div style={styles.card}>
          <h3>Total Borrowed</h3>
          <h2>₹{totalBorrowed.toFixed(2)}</h2>
        </div>
      </div>

      <h2>Add Transaction</h2>

      <form onSubmit={addRecord} style={styles.form}>
        <input
          type="text"
          placeholder="Person Name"
          value={personName}
          onChange={(e) => setPersonName(e.target.value)}
          required
          style={styles.input}
        />

        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="0.01"
          step="0.01"
          required
          style={styles.input}
        />

        <select
          value={transactionType}
          onChange={(e) => setTransactionType(e.target.value)}
          style={styles.input}
        >
          <option value="Lent">Lent</option>
          <option value="Borrowed">Borrowed</option>
        </select>

        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={styles.input}
        />

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? "Please wait..." : "Add Transaction"}
        </button>
      </form>

      <p>{message}</p>

      <h2>Transaction History</h2>

      {records.length === 0 ? (
        <p>No transactions yet.</p>
      ) : (
        records.map((record) => (
          <div key={record.id} style={styles.record}>
            <strong>{record.person_name}</strong>
            <p>Amount: ₹{Number(record.amount).toFixed(2)}</p>
            <p>Type: {record.transaction_type}</p>
            <p>Description: {record.description || "None"}</p>
            <button
              onClick={() => deleteRecord(record.id)}
              style={styles.delete}
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "650px",
    margin: "30px auto",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
    color: "#222",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginBottom: "20px",
  },
  input: {
    padding: "12px",
    fontSize: "16px",
    border: "1px solid #ccc",
    borderRadius: "6px",
  },
  button: {
    padding: "12px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  linkButton: {
    background: "none",
    border: "none",
    color: "#2563eb",
    cursor: "pointer",
  },
  logout: {
    float: "right",
    padding: "8px 14px",
    cursor: "pointer",
  },
  summary: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  card: {
    flex: "1",
    minWidth: "130px",
    padding: "15px",
    background: "#eef2ff",
    borderRadius: "8px",
  },
  record: {
    padding: "12px",
    marginBottom: "12px",
    border: "1px solid #ddd",
    borderRadius: "8px",
  },
  delete: {
    padding: "7px 12px",
    background: "#dc2626",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
};

export default App;