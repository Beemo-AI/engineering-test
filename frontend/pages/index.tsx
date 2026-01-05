import { useState } from "react";
import Link from "next/link";

const API_BASE = "http://localhost:8000";

// Mock user IDs for testing multi-tenancy
const MOCK_USERS = [
    { id: "user-alice-123", name: "Alice" },
    { id: "user-bob-456", name: "Bob" },
    { id: "user-charlie-789", name: "Charlie" },
];

// Mock Slack messages for different users (for bonus challenge)
const MOCK_SLACK_MESSAGES = [
    {
        user_id: "user-alice-123",
        channel_id: "C001",
        channel_name: "general",
        message_ts: "1704067200.000001",
        text: "Hey team, the quarterly report is ready for review!",
        sender_name: "Alice",
        sender_id: "U001",
    },
    {
        user_id: "user-alice-123",
        channel_id: "C002",
        channel_name: "engineering",
        message_ts: "1704067300.000002",
        text: "The new API endpoint is deployed to staging.",
        sender_name: "DevBot",
        sender_id: "U002",
    },
    {
        user_id: "user-bob-456",
        channel_id: "C003",
        channel_name: "sales-private",
        message_ts: "1704067400.000003",
        text: "CONFIDENTIAL: Q4 revenue numbers are looking great!",
        sender_name: "Bob",
        sender_id: "U003",
    },
    {
        user_id: "user-bob-456",
        channel_id: "C003",
        channel_name: "sales-private",
        message_ts: "1704067500.000004",
        text: "The enterprise deal is worth $500k - keep this private.",
        sender_name: "Sales Manager",
        sender_id: "U004",
    },
    {
        user_id: "user-charlie-789",
        channel_id: "C004",
        channel_name: "hr-confidential",
        message_ts: "1704067600.000005",
        text: "Employee salary review data attached.",
        sender_name: "HR Admin",
        sender_id: "U005",
    },
];

export default function Home() {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [selectedUser, setSelectedUser] = useState(MOCK_USERS[0].id);
    const [searchQuery, setSearchQuery] = useState("");

    // ========================================
    // Task 1: Send 4 Webhook Streams
    // ========================================
    const sendWebhookStreams = async () => {
        setLoading(true);
        setResult(null);

        console.log("🚀 Sending 4 webhook streams simultaneously...");
        const startTime = Date.now();

        // Create 4 mock webhook payloads
        const payloads = [
            {
                stream_id: "stream-1",
                user_id: selectedUser,
                content:
                    "Meeting notes from the product sync: We discussed the Q1 roadmap and prioritized features for the next sprint. Key decisions include focusing on performance optimization.",
                metadata: { source: "meeting-bot", priority: "high" },
            },
            {
                stream_id: "stream-2",
                user_id: selectedUser,
                content:
                    "Customer feedback summary: Users are requesting better search functionality and faster load times. The mobile app needs attention.",
                metadata: { source: "feedback-system", priority: "medium" },
            },
            {
                stream_id: "stream-3",
                user_id: selectedUser,
                content:
                    "Weekly standup recap: Backend team completed the API refactor. Frontend is working on the new dashboard. DevOps deployed the monitoring stack.",
                metadata: { source: "standup-bot", priority: "normal" },
            },
            {
                stream_id: "stream-4",
                user_id: selectedUser,
                content:
                    "Incident report: Brief database slowdown detected at 14:00 UTC. Root cause was a missing index. Issue resolved within 15 minutes.",
                metadata: { source: "incident-tracker", priority: "high" },
            },
        ];

        try {
            const response = await fetch(`${API_BASE}/api/tasks/process`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payloads),
            });

            const data = await response.json();
            const totalTime = Date.now() - startTime;

            console.log(`✅ Completed in ${totalTime}ms`);
            console.log("Response:", data);

            setResult({
                type: "webhook",
                data,
                clientTime: totalTime,
            });
        } catch (error) {
            console.error("Error:", error);
            setResult({ type: "error", error: String(error) });
        } finally {
            setLoading(false);
        }
    };

    // ========================================
    // Task 2: Recall Items (Datetime Bug)
    // ========================================

    // Get user's timezone offset as a string (e.g., "+05:30", "-08:00")
    const getUserTimezoneOffset = (): string => {
        const offset = new Date().getTimezoneOffset(); // in minutes, inverted
        const sign = offset <= 0 ? "+" : "-";
        const absOffset = Math.abs(offset);
        const hours = Math.floor(absOffset / 60)
            .toString()
            .padStart(2, "0");
        const minutes = (absOffset % 60).toString().padStart(2, "0");
        return `${sign}${hours}:${minutes}`;
    };

    const recallItems = async () => {
        setLoading(true);
        setResult(null);

        const userTimezone = getUserTimezoneOffset();
        console.log(
            `🔍 Recalling items from last 5 days (user timezone: ${userTimezone})...`
        );

        try {
            const response = await fetch(`${API_BASE}/api/recall/items`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: selectedUser,
                    days_back: 5,
                    // Send user's timezone so server can properly filter
                    user_timezone: userTimezone,
                }),
            });

            const data = await response.json();
            console.log("Recall response:", data);

            setResult({
                type: "recall",
                data,
                userTimezone,
            });
        } catch (error) {
            console.error("Error:", error);
            setResult({ type: "error", error: String(error) });
        } finally {
            setLoading(false);
        }
    };

    // ========================================
    // Bonus: Ingest Slack Messages
    // ========================================
    const ingestSlackMessages = async () => {
        setLoading(true);
        setResult(null);

        console.log("📥 Ingesting Slack messages for all users...");

        try {
            const response = await fetch(`${API_BASE}/api/slack/ingest/batch`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(MOCK_SLACK_MESSAGES),
            });

            const data = await response.json();
            console.log("Ingest response:", data);

            setResult({
                type: "slack-ingest",
                data,
            });
        } catch (error) {
            console.error("Error:", error);
            setResult({ type: "error", error: String(error) });
        } finally {
            setLoading(false);
        }
    };

    // ========================================
    // Bonus: Search Slack Messages (Shows Bug)
    // ========================================
    const searchSlackMessages = async () => {
        setLoading(true);
        setResult(null);

        console.log(`🔍 Searching Slack messages as ${selectedUser}...`);

        try {
            const response = await fetch(`${API_BASE}/api/slack/search`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: selectedUser,
                    query: searchQuery || "report",
                    limit: 10,
                }),
            });

            const data = await response.json();
            console.log("Search response:", data);

            setResult({
                type: "slack-search",
                data,
                searchedAs: selectedUser,
            });
        } catch (error) {
            console.error("Error:", error);
            setResult({ type: "error", error: String(error) });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.container}>
            <h1 style={styles.title}>Hiring Test Dashboard</h1>

            <div style={styles.nav}>
                <Link href="/graph" style={styles.navLink}>
                    → Go to Graph Visualization (Task 3)
                </Link>
            </div>

            {/* User Selector */}
            <div style={styles.section}>
                <h2>Current User</h2>
                <select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    style={styles.select}
                >
                    {MOCK_USERS.map((user) => (
                        <option key={user.id} value={user.id}>
                            {user.name} ({user.id})
                        </option>
                    ))}
                </select>
            </div>

            {/* Task 1: Concurrent Processing */}
            <div style={styles.section}>
                <h2>Task 1: Concurrent Processing</h2>
                <p style={styles.description}>
                    Send 4 webhook streams simultaneously. Currently takes ~20
                    seconds but should take ~5 seconds if processed
                    concurrently.
                </p>
                <button
                    onClick={sendWebhookStreams}
                    disabled={loading}
                    style={styles.button}
                >
                    {loading ? "Processing..." : "Send 4 Webhook Streams"}
                </button>
            </div>

            {/* Task 2: Recall Items */}
            <div style={styles.section}>
                <h2>Task 2: Datetime/Timezone Bug</h2>
                <p style={styles.description}>
                    Recall items from the last 5 days. The date filtering is
                    buggy because:
                </p>
                <ul style={styles.description}>
                    <li>
                        Incoming data has timestamps from different timezones
                        (e.g., +05:30, -08:00, Z)
                    </li>
                    <li>Your browser sends your local timezone</li>
                    <li>The server compares them incorrectly</li>
                </ul>
                <p
                    style={{
                        ...styles.description,
                        fontWeight: 500,
                        color: "#1976d2",
                    }}
                >
                    Fix: Convert everything to UTC before comparing.
                </p>
                <button
                    onClick={recallItems}
                    disabled={loading}
                    style={styles.button}
                >
                    Recall Last 5 Days
                </button>
            </div>

            {/* Bonus: Slack Integration */}
            <div style={styles.section}>
                <h2>Bonus: Slack Integration (Security Bug)</h2>
                <p style={styles.description}>
                    Test multi-tenancy: Ingest messages from multiple users,
                    then search. Notice if you can see messages from other users
                    (you shouldn't!).
                </p>
                <div style={styles.buttonGroup}>
                    <button
                        onClick={ingestSlackMessages}
                        disabled={loading}
                        style={styles.button}
                    >
                        1. Ingest All Mock Messages
                    </button>
                    <div style={styles.searchRow}>
                        <input
                            type="text"
                            placeholder="Search query (e.g., 'confidential')"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={styles.input}
                        />
                        <button
                            onClick={searchSlackMessages}
                            disabled={loading}
                            style={styles.button}
                        >
                            2. Search as{" "}
                            {
                                MOCK_USERS.find((u) => u.id === selectedUser)
                                    ?.name
                            }
                        </button>
                    </div>
                </div>
            </div>

            {/* Results Display */}
            {result && (
                <div style={styles.resultSection}>
                    <h2>Results</h2>
                    {result.type === "webhook" && (
                        <div>
                            <p style={styles.timing}>
                                ⏱️ Server time:{" "}
                                <strong>{result.data.total_time_ms}ms</strong> |
                                Client time:{" "}
                                <strong>{result.clientTime}ms</strong>
                            </p>
                            {result.data.total_time_ms > 10000 && (
                                <p style={styles.warning}>
                                    ⚠️ This is too slow! Should be ~5 seconds,
                                    not{" "}
                                    {Math.round(
                                        result.data.total_time_ms / 1000
                                    )}{" "}
                                    seconds.
                                </p>
                            )}
                        </div>
                    )}
                    {result.type === "recall" && (
                        <div>
                            <p>
                                User timezone:{" "}
                                <strong>{result.userTimezone}</strong>
                            </p>
                            <p>
                                Records found:{" "}
                                <strong>
                                    {result.data.query_info?.filtered_count ||
                                        0}
                                </strong>{" "}
                                /{" "}
                                {result.data.query_info?.total_user_records ||
                                    0}
                            </p>
                            {result.data.query_info?.bug_hint && (
                                <p style={styles.warning}>
                                    ⚠️ {result.data.query_info.bug_hint}
                                </p>
                            )}
                            {result.data.query_info?.sample_record_timestamps
                                ?.length > 0 && (
                                <div
                                    style={{
                                        marginTop: 8,
                                        fontSize: 12,
                                        color: "#666",
                                    }}
                                >
                                    <p>
                                        Sample record timestamps (notice
                                        different timezones):
                                    </p>
                                    <ul>
                                        {result.data.query_info.sample_record_timestamps.map(
                                            (ts: string, i: number) => (
                                                <li key={i}>{ts}</li>
                                            )
                                        )}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                    {result.type === "slack-search" && (
                        <div>
                            <p>
                                Searched as:{" "}
                                <strong>{result.searchedAs}</strong>
                            </p>
                            {result.data.results?.some(
                                (r: any) => r.tenant_id !== result.searchedAs
                            ) && (
                                <p style={styles.warning}>
                                    🚨 SECURITY BUG: You can see messages from
                                    other users!
                                </p>
                            )}
                        </div>
                    )}
                    <pre style={styles.json}>
                        {JSON.stringify(result.data, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    );
}

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        maxWidth: 900,
        margin: "0 auto",
        padding: 24,
    },
    title: {
        fontSize: 28,
        marginBottom: 16,
    },
    nav: {
        marginBottom: 24,
        padding: 12,
        background: "#e3f2fd",
        borderRadius: 8,
    },
    navLink: {
        color: "#1976d2",
        fontWeight: 500,
    },
    section: {
        marginBottom: 24,
        padding: 20,
        background: "white",
        borderRadius: 8,
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    },
    description: {
        color: "#666",
        marginBottom: 12,
        fontSize: 14,
    },
    select: {
        padding: "8px 12px",
        fontSize: 14,
        borderRadius: 4,
        border: "1px solid #ddd",
        minWidth: 300,
    },
    button: {
        padding: "10px 20px",
        fontSize: 14,
        background: "#1976d2",
        color: "white",
        border: "none",
        borderRadius: 4,
        cursor: "pointer",
        marginRight: 8,
    },
    buttonGroup: {
        display: "flex",
        flexDirection: "column",
        gap: 12,
    },
    searchRow: {
        display: "flex",
        gap: 8,
        alignItems: "center",
    },
    input: {
        padding: "10px 12px",
        fontSize: 14,
        border: "1px solid #ddd",
        borderRadius: 4,
        flex: 1,
    },
    resultSection: {
        marginTop: 24,
        padding: 20,
        background: "white",
        borderRadius: 8,
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    },
    timing: {
        marginBottom: 8,
    },
    warning: {
        color: "#d32f2f",
        fontWeight: 500,
        marginBottom: 8,
    },
    json: {
        background: "#f5f5f5",
        padding: 16,
        borderRadius: 4,
        overflow: "auto",
        maxHeight: 400,
        fontSize: 12,
    },
};
