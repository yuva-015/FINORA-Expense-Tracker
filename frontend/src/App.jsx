
import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import "./App.css";
import {
  registerUser,
  loginUser,
  getCurrentUser,
  getTransactions,
  createTransaction,
  deleteTransaction as deleteTransactionFromAPI,
  logoutUser
} from "./api";

const starterTransactions = [
  { id: "demo-1", name: "Monthly Salary", category: "Income", amount: 42000, date: "2026-10-22" },
  { id: "demo-2", name: "Groceries", category: "Food", amount: -2400, date: "2026-10-21" },
  { id: "demo-3", name: "Shopping", category: "Shopping", amount: -1800, date: "2026-10-20" },
  { id: "demo-4", name: "Transport", category: "Travel", amount: -650, date: "2026-10-19" }
];

const navigation = [
  ["▦", "Overview"],
  ["⇄", "Transactions"],
  ["◉", "Budgets"],
  ["⚑", "Savings Goals"],
  ["◷", "Analytics"],
  ["⚙", "Settings"]
];

const categories = [
  "Food",
  "Shopping",
  "Travel",
  "Bills",
  "Education",
  "Health",
  "Entertainment",
  "Other"
];

const colors = [
  "#13b99a",
  "#8294f4",
  "#f6b85b",
  "#e984aa",
  "#9174e7",
  "#58a6c7",
  "#e09b63",
  "#8795a8"
];

const money = value =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
};

function load(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
}

const sum = items =>
  items.reduce((total, item) => total + Number(item.amount || 0), 0);

const newId = () => crypto.randomUUID();

function mapBackendTransaction(item) {
  return {
    id: item.id,
    name: item.title,
    category: item.category,
    amount:
      item.transaction_type === "income"
        ? Number(item.amount)
        : -Number(item.amount),
    date: String(item.date).slice(0, 10)
  };
}

function Progress({ value, status = "safe" }) {
  return (
    <div className="progress">
      <div
        className={`progress-fill ${status}`}
        style={{
          width: `${Math.min(Math.max(value || 0, 0), 100)}%`
        }}
      />
    </div>
  );
}

function App() {
  const [page, setPage] = useState("Overview");

  // Authentication
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  // Theme
  const [dark, setDark] = useState(() =>
    load("finora_theme_dark", false) === true
  );

  // Transactions
  const [transactions, setTransactions] = useState(() => {
    const saved = load("finora_transactions", starterTransactions);
    return Array.isArray(saved) ? saved : starterTransactions;
  });

  // Check existing login session
  useEffect(() => {
    let active = true;

    async function checkSession() {
      const token = localStorage.getItem("finora_access_token");

      if (!token) {
        if (active) setAuthChecked(true);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        const data = await getTransactions();

        if (active) {
          setUser(currentUser);
          setTransactions(data.map(mapBackendTransaction));
        }
      } catch (error) {
        logoutUser();

        if (active) {
          setUser(null);
          setAuthError("Your session expired. Please sign in again.");
        }
      } finally {
        if (active) setAuthChecked(true);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  // Budget
  const [budget, setBudget] = useState(() => {
    const saved = Number(load("finora_monthly_budget", 30000));
    return Number.isFinite(saved) && saved > 0 ? saved : 30000;
  });

  const [budgetInput, setBudgetInput] = useState(() =>
    String(load("finora_monthly_budget", 30000))
  );

  // Savings goals
  const [goals, setGoals] = useState(() => {
    const saved = load("finora_savings_goals", []);
    return Array.isArray(saved) ? saved : [];
  });

  const [modal, setModal] = useState("");
  const [filter, setFilter] = useState("All");

  const [transactionForm, setTransactionForm] = useState({
    name: "",
    type: "Expense",
    amount: "",
    category: "Food"
  });

  const [goalForm, setGoalForm] = useState({
    title: "",
    target: "",
    deadline: ""
  });

  const [selectedGoal, setSelectedGoal] = useState(null);
  const [contribution, setContribution] = useState("");

  // Local preferences persistence
  useEffect(() => {
    localStorage.setItem(
      "finora_transactions",
      JSON.stringify(transactions)
    );
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(
      "finora_monthly_budget",
      JSON.stringify(budget)
    );
  }, [budget]);

  useEffect(() => {
    localStorage.setItem(
      "finora_savings_goals",
      JSON.stringify(goals)
    );
  }, [goals]);

  useEffect(() => {
    localStorage.setItem(
      "finora_theme_dark",
      JSON.stringify(dark)
    );
  }, [dark]);

  // Financial calculations
  const income = sum(transactions.filter(t => t.amount > 0));
  const expenses = -sum(transactions.filter(t => t.amount < 0));
  const balance = income - expenses;

  const month = today().slice(0, 7);

  const monthTransactions = transactions.filter(
    t => typeof t.date === "string" && t.date.startsWith(month)
  );

  const monthlyExpenses = -sum(
    monthTransactions.filter(t => t.amount < 0)
  );

  const budgetPercent = (monthlyExpenses / budget) * 100;
  const remainingBudget = Math.max(budget - monthlyExpenses, 0);

  const budgetStatus =
    budgetPercent >= 100
      ? "danger"
      : budgetPercent >= 80
      ? "warning"
      : "safe";

  const categoryData = categories
    .map(name => ({
      name,
      value: -sum(
        transactions.filter(
          t => t.amount < 0 && t.category === name
        )
      )
    }))
    .filter(item => item.value > 0);

  const monthlyCategories = categories
    .map(name => ({
      name,
      value: -sum(
        monthTransactions.filter(
          t => t.amount < 0 && t.category === name
        )
      )
    }))
    .filter(item => item.value > 0);

  const chartData = useMemo(() => {
    const now = new Date();

    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(
        now.getFullYear(),
        now.getMonth() - 5 + i,
        1
      );

      const key = `${d.getFullYear()}-${String(
        d.getMonth() + 1
      ).padStart(2, "0")}`;

      const rows = transactions.filter(
        t => typeof t.date === "string" && t.date.startsWith(key)
      );

      return {
        month: d.toLocaleDateString("en-IN", { month: "short" }),
        income: sum(rows.filter(t => t.amount > 0)),
        expenses: -sum(rows.filter(t => t.amount < 0))
      };
    });
  }, [transactions]);

  const totalSaved = goals.reduce(
    (total, goal) => total + Number(goal.saved || 0),
    0
  );

  const totalTarget = goals.reduce(
    (total, goal) => total + Number(goal.target || 0),
    0
  );

  const completedGoals = goals.filter(
    goal => Number(goal.saved) >= Number(goal.target)
  ).length;

  const cashFlowRate =
    income > 0 ? ((income - expenses) / income) * 100 : null;

  function closeModal() {
    setModal("");
    setSelectedGoal(null);
  }

  // Login and registration
  async function handleAuth(event) {
    event.preventDefault();
    setAuthError("");

    if (!authEmail.trim() || !authPassword) {
      setAuthError("Please enter your email and password.");
      return;
    }

    if (authMode === "register" && authPassword.length < 8) {
      setAuthError("Password must contain at least 8 characters.");
      return;
    }

    setAuthLoading(true);

    try {
      if (authMode === "login") {
        await loginUser(authEmail.trim(), authPassword);
      } else {
        await registerUser(authEmail.trim(), authPassword);
      }

      const currentUser = await getCurrentUser();
      const data = await getTransactions();

      setUser(currentUser);
      setTransactions(data.map(mapBackendTransaction));
      setAuthPassword("");
      setAuthError("");
      setPage("Overview");
    } catch (error) {
      logoutUser();
      setAuthError(error.message || "Authentication failed.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    logoutUser();
    setUser(null);
    setTransactions([]);
    setAuthEmail("");
    setAuthPassword("");
    setAuthError("");
    setAuthMode("login");
    setPage("Overview");
  }

  // Create transaction in backend
  async function addTransaction(event) {
    event.preventDefault();

    const amount = Number(transactionForm.amount);

    if (
      !transactionForm.name.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      alert("Please enter valid transaction details.");
      return;
    }

    try {
      const saved = await createTransaction({
        title: transactionForm.name.trim(),
        amount,
        category:
          transactionForm.type === "Income"
            ? "Income"
            : transactionForm.category,
        transaction_type:
          transactionForm.type === "Income"
            ? "income"
            : "expense",
        date: today(),
        description: null
      });

      setTransactions(previous => [
        mapBackendTransaction(saved),
        ...previous
      ]);

      setTransactionForm({
        name: "",
        type: "Expense",
        amount: "",
        category: "Food"
      });

      closeModal();
    } catch (error) {
      alert(error.message || "Could not save transaction.");
    }
  }

  // Delete transaction from backend
  async function deleteTransaction(id) {
    if (!window.confirm("Delete this transaction?")) return;

    try {
      await deleteTransactionFromAPI(id);

      setTransactions(previous =>
        previous.filter(item => item.id !== id)
      );
    } catch (error) {
      alert(error.message || "Could not delete transaction.");
    }
  }

  // Budget
  function saveBudget(event) {
    event.preventDefault();

    const amount = Number(budgetInput);

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Enter a valid monthly budget.");
      return;
    }

    setBudget(amount);
  }

  // Savings goals
  function createGoal(event) {
    event.preventDefault();

    const target = Number(goalForm.target);

    if (
      !goalForm.title.trim() ||
      !Number.isFinite(target) ||
      target <= 0
    ) return;

    if (goalForm.deadline && goalForm.deadline < today()) {
      alert("Choose today or a future date.");
      return;
    }

    setGoals(previous => [
      {
        id: newId(),
        title: goalForm.title.trim(),
        target,
        saved: 0,
        deadline: goalForm.deadline,
        createdAt: today(),
        contributions: []
      },
      ...previous
    ]);

    setGoalForm({
      title: "",
      target: "",
      deadline: ""
    });

    closeModal();
  }

  function addSavings(event) {
    event.preventDefault();

    const amount = Number(contribution);
    const goal = goals.find(item => item.id === selectedGoal);

    if (!goal || !Number.isFinite(amount) || amount <= 0) return;

    const remaining = Math.max(
      Number(goal.target) - Number(goal.saved),
      0
    );

    if (amount > remaining) {
      alert(`Maximum remaining amount: ${money(remaining)}`);
      return;
    }

    setGoals(previous =>
      previous.map(item =>
        item.id === selectedGoal
          ? {
              ...item,
              saved: Number(item.saved) + amount,
              contributions: [
                ...(item.contributions || []),
                {
                  id: newId(),
                  amount,
                  date: today()
                }
              ]
            }
          : item
      )
    );

    setContribution("");
    closeModal();
  }

  function deleteGoal(id) {
    if (!window.confirm("Delete this savings goal?")) return;

    setGoals(previous =>
      previous.filter(item => item.id !== id)
    );
  }

  // Transaction row
  function TransactionRow({ item, deletable = false }) {
    return (
      <div className="transaction-row">
        <span className="transaction-icon">
          {item.amount > 0 ? "↙" : "↗"}
        </span>

        <div className="transaction-info">
          <strong>{item.name}</strong>
          <small>{item.category} · {item.date}</small>
        </div>

        <strong
          className={
            item.amount > 0 ? "amount positive" : "amount"
          }
        >
          {item.amount > 0 ? "+" : "−"}
          {money(Math.abs(item.amount))}
        </strong>

        {deletable && (
          <button
            className="delete-button"
            onClick={() => deleteTransaction(item.id)}
            aria-label={`Delete ${item.name}`}
          >
            ✕
          </button>
        )}
      </div>
    );
  }

  // Spending chart
  function SpendingChart() {
    if (categoryData.length === 0) {
      return <p>No expenses recorded yet.</p>;
    }

    return (
      <>
        <div className="pie-container">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={82}
              >
                {categoryData.map((item, index) => (
                  <Cell
                    key={item.name}
                    fill={colors[index % colors.length]}
                  />
                ))}
              </Pie>
              <Tooltip formatter={value => money(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="category-list">
          {categoryData.map((item, index) => (
            <div key={item.name}>
              <span>
                <i
                  style={{
                    background: colors[index % colors.length]
                  }}
                />
                {item.name}
              </span>
              <strong>{money(item.value)}</strong>
            </div>
          ))}
        </div>
      </>
    );
  }

  // Cash flow chart
  function CashFlowChart() {
    return (
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e5eaf0"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={value => `${value / 1000}k`}
            />
            <Tooltip formatter={value => money(value)} />
            <Area
              dataKey="income"
              name="Income"
              type="monotone"
              stroke="#13b99a"
              strokeWidth={3}
              fill="#13b99a"
              fillOpacity={0.12}
            />
            <Area
              dataKey="expenses"
              name="Expenses"
              type="monotone"
              stroke="#8294f4"
              strokeWidth={2}
              fill="#8294f4"
              fillOpacity={0.05}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Authentication loading screen
  if (!authChecked) {
    return (
      <div className={`finora ${dark ? "dark" : ""}`}>
        <div className="auth-loading">
          Loading FINORA...
        </div>
      </div>
    );
  }

  // Login / Register screen
  if (!user) {
    return (
      <div className={`finora ${dark ? "dark" : ""}`}>
        <div className="auth-container">
          <form className="auth-card" onSubmit={handleAuth}>
            <div className="brand auth-brand">
              <span className="brand-icon">F</span>
              FINORA
            </div>

            <h1>
              {authMode === "login"
                ? "Welcome Back"
                : "Create Your Account"}
            </h1>

            <p className="auth-subtitle">
              Manage your money with confidence.
            </p>

            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={authEmail}
              onChange={event => setAuthEmail(event.target.value)}
              autoComplete="email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Minimum 8 characters"
              value={authPassword}
              onChange={event => setAuthPassword(event.target.value)}
              autoComplete={
                authMode === "login"
                  ? "current-password"
                  : "new-password"
              }
              minLength={8}
              required
            />

            {authError && (
              <p className="auth-error">{authError}</p>
            )}

            <button
              type="submit"
              className="primary-btn auth-submit"
              disabled={authLoading}
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                ? "Sign In"
                : "Create Account"}
            </button>

            <p className="auth-switch">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login"
                  );
                  setAuthError("");
                }}
              >
                {authMode === "login" ? " Register" : " Sign In"}
              </button>
            </p>
          </form>
        </div>
      </div>
    );
  }

  // Main dashboard
  return (
    <div className={`finora ${dark ? "dark" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">F</span>
          FINORA
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="nav-list">
          {navigation.map(([icon, name]) => (
            <button
              key={name}
              className={`nav-item ${
                page === name ? "selected" : ""
              }`}
              onClick={() => setPage(name)}
            >
              <span className="nav-icon">{icon}</span>
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {(user.email || "U").charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{user.email || "FINORA User"}</strong>
            <small>Personal account</small>
          </div>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <span>
            Workspace / <strong>{page}</strong>
          </span>

          <div className="topbar-actions">
            <button
              className="theme-toggle"
              onClick={() => setDark(!dark)}
            >
              {dark ? "☀ Light mode" : "☾ Dark mode"}
            </button>

            <button
              className="theme-toggle"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <h1>{page}</h1>
              <p>Manage your money with confidence.</p>
            </div>

            {["Overview", "Transactions"].includes(page) && (
              <button
                className="primary-btn"
                onClick={() => setModal("transaction")}
              >
                + Add transaction
              </button>
            )}

            {page === "Savings Goals" && (
              <button
                className="primary-btn"
                onClick={() => setModal("goal")}
              >
                + Create Goal
              </button>
            )}
          </div>

          {/* OVERVIEW */}
          {page === "Overview" && (
            <>
              <div className="stats">
                <div className="stat-card featured">
                  <span>Total balance</span>
                  <h2>{money(balance)}</h2>
                  <small>Income minus expenses</small>
                </div>

                <div className="stat-card">
                  <span>Total income</span>
                  <h2>{money(income)}</h2>
                  <small className="positive">
                    ↗ Recorded income
                  </small>
                </div>

                <div className="stat-card">
                  <span>Total expenses</span>
                  <h2>{money(expenses)}</h2>
                  <small>Recorded spending</small>
                </div>
              </div>

              <div className="dashboard-grid">
                <section className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Cash flow</h3>
                      <p>Actual transactions, last 6 months</p>
                    </div>
                    <span className="period">6 months</span>
                  </div>

                  <div className="legend">
                    <span>
                      <i className="legend-income" /> Income
                    </span>
                    <span>
                      <i className="legend-expense" /> Expenses
                    </span>
                  </div>

                  <CashFlowChart />
                </section>

                <section className="panel budget-panel">
                  <h3>Budget overview</h3>
                  <p>This month's spending</p>

                  <div className="budget-number">
                    <strong>{money(monthlyExpenses)}</strong>
                    <span>of {money(budget)}</span>
                  </div>

                  <Progress
                    value={budgetPercent}
                    status={budgetStatus}
                  />

                  <small>
                    {budgetPercent.toFixed(1)}% of budget used
                  </small>

                  <div className="budget-summary">
                    <span>Remaining budget</span>
                    <strong>{money(remainingBudget)}</strong>
                  </div>

                  <button
                    className="text-btn"
                    onClick={() => setPage("Budgets")}
                  >
                    Manage budget →
                  </button>
                </section>

                <section className="panel transactions-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent activity</h3>
                      <p>Your latest transactions</p>
                    </div>

                    <button
                      className="text-btn"
                      onClick={() => setPage("Transactions")}
                    >
                      View all
                    </button>
                  </div>

                  {transactions.length === 0 ? (
                    <p>No transactions yet.</p>
                  ) : (
                    transactions.slice(0, 5).map(item => (
                      <TransactionRow
                        key={item.id}
                        item={item}
                      />
                    ))
                  )}
                </section>

                <section className="panel spending-panel">
                  <h3>Spending breakdown</h3>
                  <p>Expenses by category</p>
                  <SpendingChart />
                </section>
              </div>
            </>
          )}

          {/* TRANSACTIONS */}
          {page === "Transactions" && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>All Transactions</h3>
                  <p>Track your income and expenses</p>
                </div>

                <select
                  className="filter-select"
                  value={filter}
                  onChange={event => setFilter(event.target.value)}
                >
                  <option>All</option>
                  <option>Income</option>
                  <option>Expenses</option>
                </select>
              </div>

              {transactions
                .filter(item =>
                  filter === "All" ||
                  (filter === "Income"
                    ? item.amount > 0
                    : item.amount < 0)
                )
                .map(item => (
                  <TransactionRow
                    key={item.id}
                    item={item}
                    deletable
                  />
                ))}

              {transactions.length === 0 && (
                <p>No transactions yet.</p>
              )}
            </section>
          )}

          {/* BUDGETS */}
          {page === "Budgets" && (
            <div className="budget-page">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Monthly Budget</h3>
                    <p>Track spending for the current month</p>
                  </div>
                  <span className="period">{month}</span>
                </div>

                <div className="budget-page-stats">
                  <div>
                    <span>Monthly limit</span>
                    <strong>{money(budget)}</strong>
                  </div>

                  <div>
                    <span>Spent this month</span>
                    <strong>{money(monthlyExpenses)}</strong>
                  </div>

                  <div>
                    <span>Remaining</span>
                    <strong>{money(remainingBudget)}</strong>
                  </div>
                </div>

                <div className="progress-header">
                  <strong>Budget usage</strong>
                  <span>{budgetPercent.toFixed(1)}%</span>
                </div>

                <Progress
                  value={budgetPercent}
                  status={budgetStatus}
                />

                <div className={`budget-alert ${budgetStatus}`}>
                  {budgetStatus === "danger"
                    ? "⚠ Monthly budget reached or exceeded."
                    : budgetStatus === "warning"
                    ? "⚠ You have used at least 80% of your monthly budget."
                    : "✓ Your spending is below the 80% alert threshold."}
                </div>
              </section>

              <section className="panel">
                <h3>Set Your Budget</h3>
                <p>Enter a monthly spending limit.</p>

                <form className="budget-form" onSubmit={saveBudget}>
                  <label htmlFor="budget-input">
                    Monthly budget (₹)
                  </label>

                  <input
                    id="budget-input"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={budgetInput}
                    onChange={event =>
                      setBudgetInput(event.target.value)
                    }
                  />

                  <button className="primary-btn" type="submit">
                    Save Budget
                  </button>
                </form>

                <p className="muted-note">
                  Saved in this browser after refresh.
                </p>
              </section>

              <section className="panel budget-categories">
                <h3>Category Spending</h3>
                <p>This month's expenses by category</p>

                {monthlyCategories.length === 0 ? (
                  <p>No expenses recorded this month.</p>
                ) : (
                  <div className="budget-category-list">
                    {monthlyCategories.map((item, index) => (
                      <div key={item.name}>
                        <div className="progress-header">
                          <span>
                            <i
                              className="dot"
                              style={{
                                background: colors[index % colors.length]
                              }}
                            />
                            {item.name}
                          </span>

                          <strong>{money(item.value)}</strong>
                        </div>

                        <Progress
                          value={(item.value / budget) * 100}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* SAVINGS GOALS */}
          {page === "Savings Goals" && (
            <div className="savings-page">
              <div className="savings-summary">
                <div className="panel">
                  <span>Total saved</span>
                  <h2>{money(totalSaved)}</h2>
                  <small>Across your savings goals</small>
                </div>

                <div className="panel">
                  <span>Total target</span>
                  <h2>{money(totalTarget)}</h2>
                  <small>Combined savings target</small>
                </div>

                <div className="panel">
                  <span>Goals completed</span>
                  <h2>{completedGoals} / {goals.length}</h2>
                  <small>Your progress</small>
                </div>
              </div>

              {goals.length === 0 ? (
                <section className="panel savings-empty">
                  <span className="empty-icon">◎</span>
                  <h3>Start your first savings goal</h3>
                  <p>
                    Save for a laptop, education, travel,
                    or an emergency fund.
                  </p>

                  <button
                    className="primary-btn"
                    onClick={() => setModal("goal")}
                  >
                    + Create Your First Goal
                  </button>
                </section>
              ) : (
                <div className="savings-goal-grid">
                  {goals.map(goal => {
                    const percent = Math.min(
                      100,
                      (Number(goal.saved) / Number(goal.target)) * 100
                    );

                    const completed = percent >= 100;

                    return (
                      <section
                        className="panel savings-goal-card"
                        key={goal.id}
                      >
                        <div className="goal-top">
                          <span className="goal-icon">◎</span>

                          <button
                            className="delete-button"
                            onClick={() => deleteGoal(goal.id)}
                            aria-label={`Delete ${goal.title}`}
                          >
                            ✕
                          </button>
                        </div>

                        <h3>{goal.title}</h3>
                        <p>
                          {goal.deadline
                            ? `Target date: ${goal.deadline}`
                            : "No deadline set"}
                        </p>

                        <div className="goal-amounts">
                          <div>
                            <span>Saved</span>
                            <strong>{money(goal.saved)}</strong>
                          </div>

                          <div>
                            <span>Target</span>
                            <strong>{money(goal.target)}</strong>
                          </div>
                        </div>

                        <div className="progress-header">
                          <span>Progress</span>
                          <strong>{percent.toFixed(1)}%</strong>
                        </div>

                        <Progress value={percent} />

                        <p className="goal-remaining">
                          {completed
                            ? "✓ Goal completed!"
                            : `${money(
                                Math.max(
                                  0,
                                  Number(goal.target) - Number(goal.saved)
                                )
                              )} remaining`}
                        </p>

                        <button
                          className="primary-btn full-btn"
                          disabled={completed}
                          onClick={() => {
                            setSelectedGoal(goal.id);
                            setContribution("");
                            setModal("contribution");
                          }}
                        >
                          {completed
                            ? "Goal Completed"
                            : "+ Add Savings"}
                        </button>

                        {goal.contributions?.length > 0 && (
                          <div className="goal-history">
                            <strong>Recent contributions</strong>

                            {goal.contributions
                              .slice(-3)
                              .reverse()
                              .map(item => (
                                <div key={item.id}>
                                  <span>{item.date}</span>
                                  <strong>
                                    +{money(item.amount)}
                                  </strong>
                                </div>
                              ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS */}
          {page === "Analytics" && (
            <div className="analytics-page">
              <div className="stats">
                <div className="stat-card">
                  <span>Total Income</span>
                  <h2>{money(income)}</h2>
                  <small className="positive">Money received</small>
                </div>

                <div className="stat-card">
                  <span>Total Expenses</span>
                  <h2>{money(expenses)}</h2>
                  <small>Money spent</small>
                </div>

                <div className="stat-card featured">
                  <span>Net Cash Flow Rate</span>
                  <h2>
                    {cashFlowRate === null
                      ? "N/A"
                      : `${cashFlowRate.toFixed(1)}%`}
                  </h2>
                  <small>
                    Net balance as a percentage of income
                  </small>
                </div>
              </div>

              <div className="analytics-grid">
                <section className="panel">
                  <h3>Income vs Expenses</h3>
                  <p>Last 6 months</p>

                  <div className="analytics-chart">
                    <CashFlowChart />
                  </div>
                </section>

                <section className="panel">
                  <h3>Category Spending</h3>
                  <p>All recorded expenses</p>
                  <SpendingChart />
                </section>
              </div>

              <section className="panel analytics-insights">
                <h3>Financial Insights</h3>

                <p>
                  {income === 0
                    ? "Add income transactions to calculate your net cash flow rate."
                    : balance >= 0
                    ? `Your recorded income exceeds expenses by ${money(balance)}.`
                    : `Your recorded expenses exceed income by ${money(Math.abs(balance))}.`}
                </p>

                <p>
                  {monthlyExpenses > budget
                    ? `This month's spending is ${money(monthlyExpenses - budget)} over your budget.`
                    : `You have ${money(remainingBudget)} remaining in this month's budget.`}
                </p>

                <p>
                  {budgetPercent >= 100
                    ? "Budget Alert: Your monthly budget has been reached or exceeded."
                    : budgetPercent >= 80
                    ? "Budget Alert: You have used at least 80% of your monthly budget."
                    : "Your monthly spending is below the 80% alert threshold."}
                </p>
              </section>
            </div>
          )}

          {/* SETTINGS */}
          {page === "Settings" && (
            <div className="settings-page">

              <section className="panel">
                <h3>Profile Settings</h3>
                <p>Manage your FINORA account information.</p>

                <div className="settings-info">
                  <strong>Email Address</strong>
                  <span>{user.email}</span>
                </div>

                <div className="settings-info">
                  <strong>Account Type</strong>
                  <span>Personal Account</span>
                </div>
              </section>

              <section className="panel">
                <h3>Appearance</h3>
                <p>Choose your preferred FINORA theme.</p>

                <button
                  className="primary-btn"
                  onClick={() => setDark(!dark)}
                >
                  {dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                </button>
              </section>

              <section className="panel">
                <h3>Budget Settings</h3>
                <p>Set your monthly spending limit.</p>

                <form className="budget-form" onSubmit={saveBudget}>
                  <label htmlFor="settings-budget">
                    Monthly Budget (₹)
                  </label>

                  <input
                    id="settings-budget"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={budgetInput}
                    onChange={event =>
                      setBudgetInput(event.target.value)
                    }
                  />

                  <button className="primary-btn" type="submit">
                    Update Budget
                  </button>
                </form>

                <p className="muted-note">
                  Current monthly budget: {money(budget)}
                </p>
              </section>

              <section className="panel">
                <h3>Currency</h3>
                <p>Your current FINORA currency preference.</p>

                <div className="settings-info">
                  <strong>Indian Rupee</strong>
                  <span>INR (₹)</span>
                </div>
              </section>

              <section className="panel">
                <h3>Security & Account</h3>
                <p>Manage your current account session.</p>

                <button
                  className="theme-toggle"
                  onClick={handleLogout}
                >
                  Logout from FINORA
                </button>
              </section>

              <section className="panel">
                <h3>About FINORA</h3>
                <p>
                  FINORA is a personal expense tracking and
                  financial management application.
                </p>

                <div className="settings-info">
                  <strong>Application</strong>
                  <span>FINORA Expense Tracker</span>
                </div>

                <div className="settings-info">
                  <strong>Version</strong>
                  <span>1.0.0</span>
                </div>
              </section>

            </div>
          )}

          {/* MODALS */}
          {modal && (
            <div
              className="modal-backdrop"
              onClick={closeModal}
            >
              <div
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-label={
                  modal === "transaction"
                    ? "Add transaction"
                    : modal === "goal"
                    ? "Create savings goal"
                    : "Add savings"
                }
                onClick={event => event.stopPropagation()}
              >
                <div className="modal-header">
                  <h2>
                    {modal === "transaction"
                      ? "Add Transaction"
                      : modal === "goal"
                      ? "Create Savings Goal"
                      : "Add Savings"}
                  </h2>

                  <button
                    className="close-button"
                    onClick={closeModal}
                  >
                    ✕
                  </button>
                </div>

                {modal === "transaction" && (
                  <form onSubmit={addTransaction}>
                    <label>Transaction type</label>

                    <select
                      value={transactionForm.type}
                      onChange={event =>
                        setTransactionForm({
                          ...transactionForm,
                          type: event.target.value
                        })
                      }
                    >
                      <option>Expense</option>
                      <option>Income</option>
                    </select>

                    <label>Description</label>

                    <input
                      required
                      maxLength={80}
                      placeholder="e.g. Groceries"
                      value={transactionForm.name}
                      onChange={event =>
                        setTransactionForm({
                          ...transactionForm,
                          name: event.target.value
                        })
                      }
                    />

                    <label>Amount (₹)</label>

                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={transactionForm.amount}
                      onChange={event =>
                        setTransactionForm({
                          ...transactionForm,
                          amount: event.target.value
                        })
                      }
                    />

                    {transactionForm.type === "Expense" && (
                      <>
                        <label>Category</label>

                        <select
                          value={transactionForm.category}
                          onChange={event =>
                            setTransactionForm({
                              ...transactionForm,
                              category: event.target.value
                            })
                          }
                        >
                          {categories.map(category => (
                            <option key={category}>{category}</option>
                          ))}
                        </select>
                      </>
                    )}

                    <button
                      type="submit"
                      className="primary-btn save-btn"
                    >
                      Save Transaction
                    </button>
                  </form>
                )}

                {modal === "goal" && (
                  <form onSubmit={createGoal}>
                    <label>Goal name</label>

                    <input
                      required
                      maxLength={60}
                      placeholder="e.g. New Laptop"
                      value={goalForm.title}
                      onChange={event =>
                        setGoalForm({
                          ...goalForm,
                          title: event.target.value
                        })
                      }
                    />

                    <label>Target amount (₹)</label>

                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={goalForm.target}
                      onChange={event =>
                        setGoalForm({
                          ...goalForm,
                          target: event.target.value
                        })
                      }
                    />

                    <label>Target date (optional)</label>

                    <input
                      type="date"
                      min={today()}
                      value={goalForm.deadline}
                      onChange={event =>
                        setGoalForm({
                          ...goalForm,
                          deadline: event.target.value
                        })
                      }
                    />

                    <button
                      type="submit"
                      className="primary-btn save-btn"
                    >
                      Create Goal
                    </button>
                  </form>
                )}

                {modal === "contribution" && (
                  <form onSubmit={addSavings}>
                    <label>Amount to add (₹)</label>

                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="e.g. 2000"
                      value={contribution}
                      onChange={event =>
                        setContribution(event.target.value)
                      }
                    />

                    <button
                      type="submit"
                      className="primary-btn save-btn"
                    >
                      Add to Goal
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
                <footer className="finora-footer">
          <div className="footer-brand">
            <strong>FINORA</strong>
            <p>Smart Expense Tracking Made Simple.</p>
          </div>

          <div className="footer-links">
            <strong>Quick Links</strong>
            <div>
              {["Overview", "Transactions", "Budgets", "Savings Goals", "Analytics", "Settings"].map(item => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="footer-bottom">
            <span>Manage your income, expenses and savings in one place.</span>
            <span>© 2026 FINORA. All rights reserved.</span>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;


