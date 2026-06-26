import { useState } from "react"
import { useSupabase, useUser } from "./hooks/useSupabaseUser"
import axios from "axios";

function App() {
  const supabase = useSupabase();
  const claims = useUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  }

  return (
    <>
      {!claims && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 320 }}>
          {/* Email / Password login */}
          <form onSubmit={handleEmailSignIn} style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            {error && <span style={{ color: "red", fontSize: "0.85rem" }}>{error}</span>}
            <button type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Sign In with Email"}
            </button>
          </form>

          {/* Solana login */}
          <button onClick={async () => {
            await supabase.auth.signInWithWeb3({
              chain: "solana",
              statement: "I confirm I want to sign in to prediction market",
              wallet: window.solflare
            })
          }}>
            Sign In With Solana
          </button>
        </div>
      )}

      {claims && (
        <button onClick={async () => { await supabase.auth.signOut() }}>
          Logout
        </button>
      )}

      {/* {JSON.stringify(claims)} */}

      <button onClick={async () => {
        await supabase.auth.getSession().then(r => {
          console.log(r)
          
          axios.post("http://localhost:3001/buy", {}, {
          headers: {
            Authorization: r.data.session.access_token
          }
        })
        })
        
      }}>
        Buy stocks
      </button>
    </>
  )
}

export default App
