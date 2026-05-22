"""
In-memory IP tracker for real-time request pattern analysis.
"""
import time
from collections import defaultdict

WINDOW_MS = 60000  # 1 minute


class IPTracker:
    def __init__(self):
        self.store: dict = {}

    def track(self, ip: str, method: str, endpoint: str) -> dict:
        now = time.time() * 1000  # ms

        if ip not in self.store:
            self.store[ip] = {
                "requests": [],
                "endpoints": defaultdict(int),
                "first_seen": now,
            }

        data = self.store[ip]
        data["requests"].append({"timestamp": now, "endpoint": endpoint, "method": method})
        data["endpoints"][endpoint] += 1

        # Clean old entries
        window_start = now - WINDOW_MS
        data["requests"] = [r for r in data["requests"] if r["timestamp"] >= window_start]

        reqs = data["requests"]
        total = len(reqs)

        # Unique endpoints in window
        eps_in_window = set(r["endpoint"] for r in reqs)

        # Endpoint concentration
        ep_counts = defaultdict(int)
        for r in reqs:
            ep_counts[r["endpoint"]] += 1
        max_hits = max(ep_counts.values()) if ep_counts else 1
        concentration = max_hits / max(total, 1)

        # Timing analysis
        avg_interval = 0.0
        timing_var = 1000.0
        if len(reqs) > 1:
            intervals = [reqs[i]["timestamp"] - reqs[i - 1]["timestamp"] for i in range(1, len(reqs))]
            avg_interval = sum(intervals) / len(intervals)
            mean = avg_interval
            timing_var = (sum((i - mean) ** 2 for i in intervals) / len(intervals)) ** 0.5

        return {
            "requests_in_window": total,
            "requests_per_minute": total,
            "total_requests": total,
            "unique_endpoints": len(eps_in_window),
            "endpoint_concentration": concentration,
            "avg_time_between_requests": avg_interval,
            "timing_variance": timing_var,
            "unique_user_agents": 1,
            "has_suspicious_headers": 0,
            "error_rate": 0,
        }

    def get_all_stats(self) -> list:
        now = time.time() * 1000
        window_start = now - WINDOW_MS
        stats = []
        for ip, data in self.store.items():
            recent = [r for r in data["requests"] if r["timestamp"] >= window_start]
            if recent:
                stats.append({
                    "ip": ip,
                    "requestsPerMinute": len(recent),
                    "firstSeen": data["first_seen"],
                    "uniqueEndpoints": len(set(r["endpoint"] for r in recent)),
                })
        return sorted(stats, key=lambda x: x["requestsPerMinute"], reverse=True)

    def cleanup(self):
        now = time.time() * 1000
        stale = now - 300000
        for ip in list(self.store.keys()):
            reqs = self.store[ip]["requests"]
            if not reqs or reqs[-1]["timestamp"] < stale:
                del self.store[ip]


# Singleton
ip_tracker = IPTracker()
